"""Réduit le poids des narrations : MP3 mono à 32 kbit/s, suffisant pour une voix seule.

Usage : python scripts/compress-audio.py   (ffmpeg requis), à relancer après generate-audio.py ou generate-audio-en.py.
Les fichiers déjà à ce débit sont laissés tels quels : une voix n'est jamais recompressée deux fois.
"""
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AUDIO = Path(__file__).resolve().parent.parent / "public" / "audio"
KBPS = 32


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration,bit_rate", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    duration, rate = out.strip().split(",")
    return float(duration), int(rate)


def compress(path):
    duration, rate = probe(path)
    if rate <= KBPS * 1100:
        return 0
    tmp = path.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-ac", "1", "-c:a", "libmp3lame", "-b:a", f"{KBPS}k", "-compression_level", "0", str(tmp)], check=True)
    if abs(probe(tmp)[0] - duration) > 0.3:
        tmp.unlink()
        raise SystemExit(f"Durée modifiée : {path.name}")
    tmp.replace(path)
    return 1


if __name__ == "__main__":
    files = sorted(AUDIO.rglob("*.mp3"))
    before = sum(f.stat().st_size for f in files)
    with ThreadPoolExecutor(3) as pool:
        done = sum(pool.map(compress, files))
    print(f"{done}/{len(files)} fichiers, {before / 1e6:.1f} -> {sum(f.stat().st_size for f in files) / 1e6:.1f} Mo")
