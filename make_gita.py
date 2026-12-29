"""Gita Shorts: voice, timings and music. Usage: py make_gita.py work/gita/2-47.json
Then: cd studio; npx.cmd remotion render src/index.ts Gita ../output/<slug>-hi.mp4 --props=../work/props/<slug>-hi.json"""
import asyncio, hashlib, json, sys, time, wave
from pathlib import Path
import numpy as np
from common import tts, run, duration, WORK, PUBLIC
SR = 44100

def pcm(path):
    out = Path(path).with_suffix(".wav")
    run("ffmpeg", "-y", "-i", str(path), "-ar", str(SR), "-ac", "1", str(out))
    with wave.open(str(out)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768

def speak(text, voice, rate, path):
    # cached by content, so re-runs only fetch lines that changed
    key = WORK / "tmp" / "tts" / hashlib.md5(f"{voice}|{rate}|{text}".encode()).hexdigest()
    key.parent.mkdir(parents=True, exist_ok=True)
    path, meta = key.with_suffix(".mp3"), key.with_suffix(".json")
    if meta.exists():
        ws = json.loads(meta.read_text(encoding="utf-8"))
    else: ws = fetch(text, voice, rate, path); meta.write_text(json.dumps(ws), encoding="utf-8")
    return trim(path, ws)

def fetch(text, voice, rate, path):
    for a in range(6):
        try:
            return asyncio.run(tts(text, voice, rate, path))
        except Exception as e:
            print("retry", type(e).__name__); time.sleep(4 * (a + 1))
    raise RuntimeError("TTS failed: " + text)

def trim(path, ws):
    x = pcm(path)
    loud = np.flatnonzero(np.abs(x) > 0.008)
    a, b = max(0, loud[0] - 1300), min(len(x), loud[-1] + 3500)
    return x[a:b], [{"w": w["w"], "s": w["s"] - a / SR, "e": w["e"] - a / SR} for w in ws]

def echo(x):
    """temple-like tail on the recitation"""
    y = np.concatenate([x, np.zeros(int(1.6 * SR))])
    rng = np.random.default_rng(1); n = int(1.5 * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 4.2)
    ir = np.convolve(ir, np.ones(12) / 12, "same"); ir /= np.sqrt((ir ** 2).sum())
    N = len(y) + n
    wet = np.fft.irfft(np.fft.rfft(y, N) * np.fft.rfft(ir, N), N)[:len(y)]
    return y + 0.22 * wet

def pluck(f, d, amp):
    t = np.arange(int(d * SR)) / SR
    return amp * sum(np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * (0.5 + 0.16 * k)) / k ** 1.1 for k in range(1, 12)) * np.minimum(1, t / 0.02)

def flute(f, d, amp):
    t = np.arange(int(d * SR)) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / 0.6)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    env = np.minimum(1, t / 0.18) * np.minimum(1, (d - t) / 0.35)
    return amp * env * (np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph))

def music(total, scenes):
    m = np.zeros(int((total + 6) * SR)); sa = 130.81
    def add(x, t):
        i = int(t * SR); m[i:i + len(x)] += x[:len(m) - i]
    t, i = 0.0, 0
    while t < total:
        add(pluck([sa * .75, sa, sa, sa / 2][i % 4], 4, .055), t); t += .85; i += 1
    st = {s["id"]: s["start"] for s in scenes}
    phrase = [(1.5, .9), (1.6667, .7), (2, 1.6), (1.875, .6), (1.6667, .7), (1.5, 1.8)]
    for at in (st["field"], st.get("archer1", st.get("mean")) - .6, st["end"] - .4):
        for r, d in phrase:
            add(flute(sa * 2 * r, d + .25, .05), at); at += d
    for k in ("field", "shlok", "archer1" if "archer1" in st else "mean", "end"):   # soft low drum on the big cuts
        x = np.arange(int(1.6 * SR)) / SR
        add(.42 * np.sin(2 * np.pi * (48 * x + 5 * (1 - np.exp(-x * 14)))) * np.exp(-x * 3.2), st[k])
    m = echo(m)[:int(total * SR)]
    n = int(1.6 * SR); m[-n:] *= np.linspace(1, 0, n); m[:SR // 2] *= np.linspace(0, 1, SR // 2)
    return m

def save(x, p):
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")); slug = spec["slug"]
tmp = WORK / "tmp" / slug; tmp.mkdir(parents=True, exist_ok=True)
pub = PUBLIC / slug; pub.mkdir(parents=True, exist_ok=True)
LANGS = [l for l in ("hi", "en") if l in spec]
padas = [speak(p["say"], "hi-IN-MadhurNeural", "-28%", tmp / f"p{i}.mp3")[0] for i, p in enumerate(spec["shlok"])]
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(3) as ex:   # warm the cache a few lines at a time
    list(ex.map(lambda j: speak(*j, None), [(x, spec[l]["voice"], spec[l]["rate"]) for l in LANGS for _, x, *_ in spec[l]["lines"] if x]))
for lang in LANGS:
    L = spec[lang]; t = .25; audio = [np.zeros(int(t * SR))]; words = []; scenes = []; shlok = []
    def put(x):
        global t
        audio.append(x); t += len(x) / SR
    for i, (sid, text, *art) in enumerate(L["lines"]):
        s0 = t
        if sid == "shlok":
            put(np.zeros(int(.5 * SR))); v = np.zeros(0); base = t
            for p, x in zip(spec["shlok"], padas):
                a = base + len(v) / SR; v = np.concatenate([v, x, np.zeros(int(.38 * SR))])
                shlok.append({"text": p["show"], "tr": p["tr"], "s": round(a, 3), "e": round(base + len(v) / SR, 3)})
            put(echo(v)[:len(v) + int(.7 * SR)])
        else:
            x, ws = speak(text, L["voice"], L["rate"], tmp / f"{lang}{i}.mp3")
            words += [{"w": w["w"], "s": round(t + w["s"], 3), "e": round(t + w["e"], 3), "l": i} for w in ws]
            put(x); put(np.zeros(int(.32 * SR)))
        scenes.append({"id": sid, "say": text, "start": round(s0, 3), "end": round(t, 3), **({"art": art[0]} if art else {}), **({"names": art[1]} if len(art) > 1 else {})})
    put(np.zeros(int(2.2 * SR)))
    v = np.concatenate(audio); v = v / np.abs(v).max() * .85
    save(v, pub / f"voice-{lang}.wav"); save(music(t, scenes), pub / f"music-{lang}.wav")
    props = dict(slug=slug, lang=lang, ref=spec["ref"], duration=round(t, 2), scenes=scenes, words=words, shlok=shlok)
    (WORK / "props" / f"{slug}-{lang}.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")
    print(lang, round(t, 1), [(s["id"], s["start"]) for s in scenes], [w["w"] for w in words][:14])
