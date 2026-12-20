#!/bin/sh
# Mux film/video.mp4 with the mixed audio into the deliverables:
#   out/<name>.mp4 (CRF 16 master), out/<name>-phone.mp4 (CRF 21, under 30 MB for phone/web viewers),
#   out/<name>-nomusic.mp4 (for adding a trending sound in the app).
# No end card by default: a logo sting after the loop line stops the loop (the original author dropped it after galon v3, which
# agy also marked down for it); the brand goes on the product in the drawing instead. --outro FILE (or
# $ANATOMY_OUTRO) still appends one (1080x1920, 30 fps, with its own sound) after the film's last frame, for a cut
# that is not meant to loop; the film's sound is then cut at its last frame with a 0.25 s fade. --no-outro is
# accepted and does nothing.
# Usage: sh mux.sh PROJECT NAME [--outro FILE | --no-outro]
set -e
P="$1"
N="$2"
[ -n "$P" ] && [ -n "$N" ] || { echo "usage: sh mux.sh PROJECT NAME [--outro FILE | --no-outro]" >&2; exit 2; }
shift 2
OUTRO="${ANATOMY_OUTRO:-}"
NO_OUTRO=
while [ $# -gt 0 ]; do
  case "$1" in
    --outro) OUTRO="$2"; shift 2 ;;
    --no-outro) NO_OUTRO=1; shift ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
done
[ -n "$NO_OUTRO" ] && OUTRO=
mkdir -p "$P/out"
V=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/film/video.mp4")
A=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/film/audio.wav")
python3 -c "import sys; sys.exit(0 if float(sys.argv[1]) >= float(sys.argv[2]) - 1.0 else 1)" "$V" "$A" || {
  echo "film/video.mp4 ($V s) is shorter than film/audio.wav ($A s): a partial render? Run record.mjs without --from/--to." >&2
  exit 1
}
if [ -z "$OUTRO" ]; then
  ffmpeg -v error -y -i "$P/film/video.mp4" -i "$P/film/audio.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$P/out/$N.mp4"
  ffmpeg -v error -y -i "$P/film/video.mp4" -i "$P/film/audio-nomusic.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$P/out/$N-nomusic.mp4"
  ffmpeg -v error -y -i "$P/film/video.mp4" -i "$P/film/audio.wav" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 160k -shortest -movflags +faststart "$P/out/$N-phone.mp4"
else
  [ -f "$OUTRO" ] || { echo "no outro file: $OUTRO" >&2; exit 2; }
  echo "outro: $OUTRO"
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/film/video.mp4")
  FADE=$(awk "BEGIN { print $D - 0.25 }")
  # The film's frames are full-range JPEG renders; the sting is limited range: both go to limited yuv420p.
  join() { # AUDIO CRF AUDIO_RATE OUT
    ffmpeg -v error -y -i "$P/film/video.mp4" -i "$1" -i "$OUTRO" -filter_complex \
      "[0:v]scale=in_range=full:out_range=limited,format=yuv420p,setsar=1,fps=30[v0];[2:v]scale=1080:1920,format=yuv420p,setsar=1,fps=30[v1];[v0][v1]concat=n=2:v=1:a=0[v];[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=0:$D,afade=t=out:st=$FADE:d=0.25[a0];[2:a]aformat=sample_rates=48000:channel_layouts=stereo[a1];[a0][a1]concat=n=2:v=0:a=1[a]" \
      -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf "$2" -pix_fmt yuv420p -profile:v high -c:a aac -b:a "$3" -movflags +faststart "$4"
  }
  join "$P/film/audio.wav" 16 192k "$P/out/$N.mp4"
  join "$P/film/audio-nomusic.wav" 16 192k "$P/out/$N-nomusic.mp4"
  join "$P/film/audio.wav" 21 160k "$P/out/$N-phone.mp4"
fi
ls -la "$P/out/$N.mp4" "$P/out/$N-phone.mp4" "$P/out/$N-nomusic.mp4"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/out/$N.mp4"
