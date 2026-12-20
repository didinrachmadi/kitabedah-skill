"""Ask the `agy` CLI (Google Antigravity running Gemini 3.8 Flash, which can hear audio and watch video).

No agy on this machine, or JUDGE=vertex? ask() sends the same prompt to a Gemini model on Vertex AI instead
(JUDGE_MODEL, e.g. a current Gemini Flash or Pro that accepts audio and video), attaching each @/path in the
prompt as inline data. See references/setup.md.

Use it as the judge and the critic instead of calling a judge model through Vertex. These flags are the
ones that work headless: --json-schema needs --output-format json, and without --sandbox, --mode plan and
the "do not run tools" line it starts running tools instead of listening.
"""
import base64
import hashlib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile

MODEL = "gemini-3.8-flash-high"
PREFIX = "Do not run any tools, commands or scripts; listen to and watch the attached files directly. "


# macOS keeps /private/tmp; on Linux the copies go to the system temp folder.
SMALL_DIR = os.environ.get("AGY_SMALL_DIR") or ("/private/tmp/agy-small" if os.path.isdir("/private/tmp") else os.path.join(tempfile.gettempdir(), "agy-small"))


def _small(path):
    """A 540-wide copy of a video for agy (audio kept at 128k). agy stores a copy of every attached file in
    ~/.gemini/antigravity-cli/brain, about 40-90 MB per call at full size, which filled the disk on 16 Oct 2026.
    The copy is cached by path, size and mtime, so the same cut is only shrunk once."""
    st = os.stat(path)
    key = hashlib.sha1(f"{path}|{st.st_size}|{st.st_mtime}".encode()).hexdigest()[:12]
    out = os.path.join(SMALL_DIR, f"{os.path.splitext(os.path.basename(path))[0]}-{key}.mp4")
    if not os.path.exists(out):
        os.makedirs(SMALL_DIR, exist_ok=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-vf", "scale=540:-2", "-c:v", "libx264", "-crf", "28",
                        "-preset", "veryfast", "-c:a", "aac", "-b:a", "128k", out], check=True)
    return out


def shrink_refs(prompt):
    """Swap every attached video bigger than 8 MB (@/path/x.mp4) for its small copy."""
    def swap(m):
        path = m.group(1)
        try:
            return "@" + (_small(path) if os.path.getsize(path) > 8_000_000 else path)
        except (OSError, subprocess.CalledProcessError):
            return m.group(0)
    return re.sub(r"@(/[^\s]+?\.(?:mp4|mov|m4v))", swap, prompt)


# agy runs from the home folder. On Linux it refused to read attachments when started from inside a hidden
# folder such as ~/.claude (the answer then comes back empty, with a denied read_file); from ~ it reads them.
AGY_CWD = os.environ.get("AGY_CWD") or os.path.expanduser("~")


def _absolute_refs(prompt):
    """Relative attachments (@voice/take.wav) made absolute, since agy no longer runs from the caller's folder."""
    def fix(m):
        path = m.group(1)
        return "@" + os.path.abspath(path) if os.path.exists(path) else m.group(0)
    return re.sub(r"@([^\s/][^\s]*?\.(?:mp4|mov|m4v|wav|mp3|m4a|png|jpe?g|webp))", fix, prompt)


def ask(prompt, schema, timeout=700, tries=2):
    if os.environ.get("JUDGE", "").lower() == "vertex" or not shutil.which("agy"):
        return ask_vertex(_absolute_refs(prompt), schema, timeout)
    prompt = shrink_refs(_absolute_refs(prompt))
    last = ""
    for _ in range(tries):
        run = subprocess.run(["agy", "-p", PREFIX + prompt, "--json-schema", json.dumps(schema), "--output-format", "json",
                              "--mode", "plan", "--sandbox", "--print-timeout", f"{timeout - 100}s", "--model", MODEL],
                             capture_output=True, text=True, timeout=timeout, cwd=AGY_CWD)
        last = run.stdout or run.stderr
        try:
            result = json.loads(run.stdout).get("structured_output")
        except ValueError:
            result = None
        if result:
            return result
    raise RuntimeError(last[-600:])


def ask_vertex(prompt, schema, timeout=700):
    """The same question to Gemini on Vertex AI. Files named @/abs/path in the prompt go along as inline data
    (a video over 18 MB is swapped for its -phone.mp4 sibling when there is one)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from vertex import call, token

    model = os.environ.get("JUDGE_MODEL")
    if not model:
        raise SystemExit("No `agy` CLI found. Install Google Antigravity's agy, or set JUDGE_MODEL to a current Gemini model "
                         "on Vertex AI that accepts audio and video (see references/setup.md).")
    parts = []
    text = prompt
    for i, ref in enumerate(re.findall(r"@(/\S+)", prompt)):
        path = ref.rstrip(".,;:)")
        if path.endswith(".mp4") and os.path.getsize(path) > 18e6 and os.path.exists(path[:-4] + "-phone.mp4"):
            path = path[:-4] + "-phone.mp4"
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(open(path, "rb").read()).decode()}})
        text = text.replace("@" + ref, f"[attached file {i + 1}: {os.path.basename(path)}]")
    text += "\n\nAnswer with one JSON object that follows this JSON Schema, and nothing else:\n" + json.dumps(schema)
    body = {"contents": [{"role": "user", "parts": [{"text": text}] + parts}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.4}}
    data = call(model, body, token(), timeout=timeout)
    answer = "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
    result = json.loads(answer[answer.find("{"): answer.rfind("}") + 1])
    missing = [k for k in schema.get("required", []) if k not in result]
    if missing:
        raise RuntimeError(f"{model} left out {missing}: {answer[:400]}")
    return result
