"""Voices, render, loudness and checks for today's verses. Finished videos go to out/ in posting order."""
import json, os, re, subprocess, sys
from pathlib import Path
from queue_gita import ROOT, left_today, pending
OUT = ROOT / "out"; OUT.mkdir(exist_ok=True)
NPX = "npx.cmd" if sys.platform == "win32" else "npx"
def sh(*a, cwd=ROOT): print("$", *a, flush=True); subprocess.run([str(x) for x in a], cwd=cwd, check=True)

def check(f, want):
    p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(f)], capture_output=True, text=True, check=True).stdout)["streams"]
    v = next(s for s in p if s["codec_type"] == "video"); assert (v["width"], v["height"]) == (1080, 1920), "size"
    assert any(s["codec_type"] == "audio" for s in p), "no sound"
    d = float(v["duration"]); assert abs(d - want) < 0.3 and 25 < d < 80, f"length {d}"
    e = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "ebur128,silencedetect=n=-45dB:d=2", "-vf", "blackdetect=d=0.4:pix_th=0.05", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    loud = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]); assert -19 < loud < -11, f"loudness {loud}"
    assert "silence_start" not in e, "silent gap"
    assert all(float(x) > d - 1.2 for x in re.findall(r"black_start:([\d.]+)", e)), "black picture"
    print(f"checked {f.name}: {d:.1f}s {loud} LUFS")

def main(limit, verse=""):
    # a named verse (e.g. 1-5) is only remade for a test; publish.py never posts a verse twice
    q = [(verse, ROOT / f"work/gita/{verse}.json")] if verse else pending()[:limit]
    print("making", [r for r, _ in q])
    if not q: return
    ok = []
    for ref, p in q:           # every voice first: the bundle copies the audio
        try: sh(sys.executable, "make_gita.py", p)
        except subprocess.CalledProcessError: print("VOICE FAILED", ref); sys.exit(1) if verse or not ok else None; break
        ok.append((ref, p))
    sh(NPX, "remotion", "bundle", "src/index.ts", "--out-dir=../work/bundle", cwd=ROOT / "studio")
    for ref, p in ok:
        slug = json.loads(p.read_text(encoding="utf-8"))["slug"]; props = ROOT / f"work/props/{slug}-en.json"; raw = OUT / f"raw-{slug}.mp4"; tmp = OUT / f"tmp-{slug}.mp4"
        try:
            sh(NPX, "remotion", "render", "../work/bundle", "GitaLeaf", raw, f"--props={props}", "--log=error", cwd=ROOT / "studio")
            sh("ffmpeg", "-y", "-v", "error", "-i", raw, "-c:v", "copy", "-af", "volume=4dB,alimiter=limit=0.84:level=false", "-ar", 48000, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp)
            check(tmp, json.loads(props.read_text(encoding="utf-8"))["duration"])
        except (subprocess.CalledProcessError, AssertionError) as e:
            print("HELD", ref, e, "- later verses wait")
            if verse: sys.exit(1)
            break
        tmp.replace(OUT / f"{slug}.mp4"); raw.unlink()

if __name__ == "__main__": main(int(sys.argv[1]) if len(sys.argv) > 1 else left_today(), os.environ.get("VERSE", "").strip())
