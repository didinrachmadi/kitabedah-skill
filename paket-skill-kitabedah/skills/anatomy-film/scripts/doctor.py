"""Check a machine for everything the film skills need, and say how to fix what is missing.

  python3 doctor.py           checks tools, Chrome, the anatomy skill, gcloud and the judge (no paid calls)
  python3 doctor.py --ping    also makes one tiny Gemini TTS call and one transcription (costs a fraction of a cent)
"""
import os
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
SKILL = HERE.parent
ok = True


def report(good, what, fix=""):
    global ok
    ok = ok and good
    print(f"{'ok ' if good else 'NO '} {what}" + ("" if good or not fix else f"\n      -> {fix}"))


def run(cmd):
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        return out.returncode, (out.stdout + out.stderr).strip()
    except (FileNotFoundError, subprocess.TimeoutExpired) as error:
        return 127, str(error)


code, out = run(["node", "--version"])
major = int(out.lstrip("v").split(".")[0]) if code == 0 and out.startswith("v") else 0
report(major >= 22, f"Node.js {out if code == 0 else 'missing'}", "install Node 22 or newer (brew install node); the recorder uses Node's built-in WebSocket")
if major >= 22:
    code, out = run(["node", "-e", "process.stdout.write(typeof WebSocket)"])
    report(out == "function", "Node built-in WebSocket", "run Node 22+ without --no-experimental-websocket")

report(sys.version_info >= (3, 10), f"Python {sys.version.split()[0]} ({sys.executable})", "install Python 3.10+")
# the scripts run as `python3 -I`, which ignores user site-packages: test numpy the same way
code, out = run([sys.executable, "-I", "-c", "import numpy; print(numpy.__version__)"])
report(code == 0, f"numpy for `python3 -I` {out if code == 0 else ''}".strip(),
       "Homebrew Python: brew install numpy. Otherwise make a virtual env (python3 -m venv ~/.venvs/film && ~/.venvs/film/bin/pip install numpy) "
       "and activate it (source ~/.venvs/film/bin/activate) before running the scripts. `pip install --user` does not work: -I ignores user site-packages")

code, out = run(["ffmpeg", "-hide_banner", "-encoders"])
report(code == 0 and "libx264" in out, "ffmpeg with libx264", "brew install ffmpeg")

chromes = [os.environ.get("CHROME_PATH"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
           "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
           "/usr/bin/chromium", "/usr/bin/chromium-browser", r"C:\Program Files\Google\Chrome\Application\chrome.exe"]
chrome = next((c for c in chromes if c and os.path.exists(c)), None)
report(bool(chrome), f"Chrome {chrome or 'not found'}", "install Google Chrome or set CHROME_PATH")

anatomy = next((p for p in [os.environ.get("ANATOMY_SKILL"), SKILL.parent / "anatomy", pathlib.Path.home() / ".claude/skills/anatomy"]
                if p and (pathlib.Path(p) / "kit" / "iso-kit.mjs").exists()), None)
report(bool(anatomy), f"anatomy skill {anatomy or 'not found'}", "install the anatomy skill next to anatomy-film, or set ANATOMY_SKILL")

code, out = run(["gcloud", "--version"])
report(code == 0, "gcloud CLI", "install the Google Cloud CLI (brew install --cask google-cloud-sdk)")
if code == 0:
    project = os.environ.get("VERTEX_PROJECT") or (run(["gcloud", "config", "get-value", "project"])[1].splitlines() or [""])[-1].strip()
    report(bool(project) and project != "(unset)", f"Google Cloud project: {project or 'unset'}", "gcloud config set project YOUR_PROJECT_ID")
    code, out = run(["gcloud", "auth", "print-access-token"])
    report(code == 0 and len(out) > 20, "gcloud access token", "gcloud auth login")

if shutil.which("agy"):
    report(True, "judge: agy CLI on PATH")
elif os.environ.get("JUDGE_MODEL"):
    report(True, f"judge: Gemini on Vertex ({os.environ['JUDGE_MODEL']})")
else:
    print("--  judge: none (optional). Install agy, or set JUDGE_MODEL to a Gemini model on Vertex that accepts audio and video.")

if "--ping" in sys.argv and ok:
    sys.path.insert(0, str(HERE))
    import tempfile
    from vertex import TRANSCRIBE_MODEL, TTS_MODEL, speak, token, transcribe
    bearer = token()
    wav = os.path.join(tempfile.mkdtemp(), "ping.wav")
    try:
        speak("Halo, tes satu dua.", wav, bearer, voice="Aoede")
        report(os.path.getsize(wav) > 1000, f"TTS {TTS_MODEL}")
        text, words = transcribe(wav, bearer)
        report(bool(words), f"transcription {TRANSCRIBE_MODEL}: {text!r}")
    except Exception as error:  # a renamed model or a missing permission: say which
        report(False, f"Vertex call failed: {str(error)[:300]}", "check the model names in Google's docs (TTS_MODEL, TRANSCRIBE_MODEL) and that the Vertex AI API is enabled")

print("\nall set" if ok else "\nfix the NO lines above, then run this again")
sys.exit(0 if ok else 1)
