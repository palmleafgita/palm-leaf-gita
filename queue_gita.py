"""Which verses are waiting, and are their scripts complete? Usage: python queue_gita.py [check]"""
import json, re, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).parent; IST = timezone(timedelta(hours=5, minutes=30)); PER_DAY = 5
STATE = ROOT / "state" / "posted.json"
today = lambda: datetime.now(IST).strftime("%Y-%m-%d")
state = lambda: json.loads(STATE.read_text(encoding="utf-8"))
key = lambda ref: tuple(int(x) for x in re.match(r"(\d+)\.(\d+)", ref).groups())
last = lambda ref: (key(ref)[0], int(re.split(r"[.-]", ref)[-1]))
LEN = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78]   # verses per chapter; editions number chapter 13 as 34 or 35, check before writing it

def after(ref):
    c, v = last(ref)
    return (c, v + 1) if v < LEN[c - 1] else (c + 1, 1)

def problems(p):
    s = json.loads(p.read_text(encoding="utf-8")); out = []
    arts = set(re.findall(r'case "(\w+)"', (ROOT / "studio/src/GitaLeaf.tsx").read_text(encoding="utf-8"))) | {"desk"}
    lines = s["en"]["lines"]; ids = [l[0] for l in lines]
    if ids != ["hook", "field", "shlok", "mean", "lesson", "end"]: out.append(f"line order {ids}")
    for l in lines:
        if len(l) < 3 or l[2] not in arts: out.append(f"unknown drawing in {l[0]}")
        elif l[2] == "heroes":
            n = l[3] if len(l) > 3 else []
            if len(n) not in (3, 6) or any(x.lower()[:4] not in l[1].lower() for x in n): out.append("heroes needs 3 or 6 names that are spoken")
    if s["slug"] != "gita-" + s["ref"].replace(".", "-"): out.append("slug does not match ref")
    if not s.get("caption", "").split("\n")[0].endswith(f"| Bhagavad Gita {s['ref']}"): out.append("caption title must end with '| Bhagavad Gita <ref>'")
    if not all(set(x) >= {"show", "say", "tr"} for x in s["shlok"]) or not 2 <= len(s["shlok"]) <= 5: out.append("shlok lines")
    if "\\" in s.get("caption", "") or len(s.get("caption", "")) > 2000: out.append("caption text")
    return out

def pending():
    """scripts that follow directly after the last posted verse, no gaps"""
    st = state(); done = {x["ref"] for x in st["posted"]}; nxt = after(st["posted"][-1]["ref"])
    specs = {key(r["ref"]): (r, p) for p in (ROOT / "work/gita").glob("*.json") for r in [json.loads(p.read_text(encoding="utf-8"))] if r["ref"] not in done}
    out = []
    while nxt in specs:
        r, p = specs[nxt]
        if problems(p): print("STOP", r["ref"], problems(p)); break
        out.append((r["ref"], p)); nxt = after(r["ref"])
    return out

def left_today():
    return max(0, PER_DAY - sum(x["date"] == today() for x in state()["posted"]))

if __name__ == "__main__":
    q = pending(); print("ready and unposted:", [r for r, _ in q], "| can post today:", left_today())
    if len(q) < 5: print("WARNING: fewer than five scripts are waiting")
