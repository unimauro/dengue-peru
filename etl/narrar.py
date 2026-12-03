"""site/audio/index.mp3 con voz Emilia. Requiere ELEVENLABS_API_KEY. Guion: etl/guion.txt (revisarlo en cada corte)."""
import json, os, subprocess, urllib.request
from pathlib import Path
R = Path(__file__).resolve().parent.parent; t = (R/"etl"/"guion.txt").read_text(); C = R/"data"/"audio_crudo"; C.mkdir(parents=True, exist_ok=True); A = R/"site"/"audio"
N = json.load(open(R/"site"/"data"/"nacional.json")); se = N["corte"]["se"]; cor = N["corte"]["fin_se"]; raw = C/f"{cor}.mp3"
if not raw.exists():
    q = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/WrKMouCyVAmTemNLZkOw?output_format=mp3_44100_128", headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
        data=json.dumps({"text": t, "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": .55, "similarity_boost": .8, "style": .25, "use_speaker_boost": True, "speed": .95}}).encode())
    raw.write_bytes(urllib.request.urlopen(q, timeout=180).read())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "96k", "-metadata", "artist=Unimauro", A/"index.mp3"], check=True)
d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", A/"index.mp3"], capture_output=True, text=True, check=True).stdout)
json.dump({"index": round(d, 1), "corte": f"{int(cor[8:])}/{int(cor[5:7])}"}, open(A/"audios.json", "w")); print(len(t), "caracteres", d, "s")
