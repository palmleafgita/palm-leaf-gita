"""Shared helpers: free Microsoft voices and ffmpeg."""
import subprocess
from pathlib import Path
import edge_tts
ROOT = Path(__file__).parent; WORK = ROOT / "work"; PUBLIC = ROOT / "studio" / "public"
(WORK / "props").mkdir(parents=True, exist_ok=True)

def run(*args): subprocess.run(args, check=True, capture_output=True)

def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True).stdout)

async def tts(text, voice, rate, path):
    words = []
    with open(path, "wb") as f:
        async for ch in edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary").stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                s = ch["offset"] / 1e7
                words.append({"w": ch["text"], "s": s, "e": s + ch["duration"] / 1e7})
    return words
