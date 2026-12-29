"""Posts finished videos to Instagram through Meta's official API, lowest verse first.
Needs IG_TOKEN (GitHub secret) and MEDIA_BASE (public folder holding the videos). Never prints the token."""
import json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from queue_gita import ROOT, STATE, left_today, pending, state, today
API = os.environ.get("IG_API", "https://graph.instagram.com"); V = "v27.0"; ACCOUNT = "palmleafgita"
POLL = float(os.environ.get("IG_POLL", 10)); ENC = ROOT / "state" / "token.enc"

class ApiError(Exception): pass
def call(method, path, **q):
    body = urllib.parse.urlencode(q)
    url = f"{API}/{path}" + (f"?{body}" if method == "GET" else "")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=body.encode() if method == "POST" else None, method=method), timeout=90) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        try: m = json.load(e).get("error", {}); raise ApiError(f"{e.code} {m.get('code')} {m.get('message')}")
        except ValueError: raise ApiError(f"HTTP {e.code}")
    except (urllib.error.URLError, TimeoutError, OSError) as e: raise ApiError(type(e).__name__)

def ssl(args, data):   # the refreshed token is kept encrypted, locked with the original secret
    return subprocess.run(["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-a", "-A", "-pass", "env:IG_TOKEN", *args], input=data.encode(), capture_output=True, check=True).stdout.decode()

def token():
    first = os.environ["IG_TOKEN"].strip(); cur = first
    if ENC.exists():
        try: cur = ssl(["-d"], ENC.read_text().strip())
        except (subprocess.CalledProcessError, UnicodeDecodeError): print("saved token does not match the secret; using the secret")
    try:               # keeps the 60-day token alive; Meta refuses in its first 24 hours, which is fine
        cur = call("GET", "refresh_access_token", grant_type="ig_refresh_token", access_token=cur)["access_token"]
        ENC.write_text(ssl([], cur))
    except ApiError as e: print("token not refreshed today:", e)
    return cur

def live(tok):
    r = call("GET", f"{V}/me/media", fields="caption,permalink", limit=100, access_token=tok)
    return {(m.get("caption") or "").split("\n")[0].strip().rsplit("| Bhagavad Gita ", 1)[-1]: m["permalink"] for m in r.get("data", [])}

def record(ref, url):
    s = state(); s["posted"].append({"ref": ref, "date": today(), "url": url}); s.pop("next", None)
    STATE.write_text(json.dumps(s, indent=1), encoding="utf-8")
    if os.environ.get("GITHUB_ACTIONS"):
        for c in (["git", "add", "state"], ["git", "commit", "-qm", f"Posted {ref}"], ["git", "pull", "-q", "--rebase"], ["git", "push", "-q"]): subprocess.run(c, cwd=ROOT, check=True)

def post(ref, spec, tok, uid):
    c = call("POST", f"{V}/{uid}/media", media_type="REELS", video_url=f"{os.environ['MEDIA_BASE']}/{spec['slug']}.mp4", caption=spec["caption"],
             is_ai_generated="true", share_to_feed="true", thumb_offset=int(spec.get("cover", 1.5) * 1000), access_token=tok)["id"]
    for _ in range(60):
        st = call("GET", f"{V}/{c}", fields="status_code,status", access_token=tok)
        if st["status_code"] == "FINISHED": break
        if st["status_code"] in ("ERROR", "EXPIRED"): raise ApiError(f"Instagram could not process the video: {st.get('status')}")
        time.sleep(POLL)
    else: raise ApiError("processing took too long")
    try: call("POST", f"{V}/{uid}/media_publish", creation_id=c, access_token=tok)
    except ApiError as e: print("publish answer unclear:", e)      # never send twice: look at the profile instead
    for _ in range(6):
        time.sleep(POLL); url = live(tok).get(ref)
        if url: return url
    raise ApiError("not visible on the profile after publishing")

def main():
    tok = token(); me = call("GET", f"{V}/me", fields="user_id,username", access_token=tok)
    if me["username"] != ACCOUNT: sys.exit("wrong Instagram account; nothing posted")
    n = min(left_today(), int(sys.argv[1]) if len(sys.argv) > 1 else 5); print("can post today:", n)
    for ref, p in pending()[:n]:
        spec = json.loads(p.read_text(encoding="utf-8")); have = live(tok).get(ref)
        if have: print(ref, "is already on the profile"); record(ref, have); continue
        if not (ROOT / "out" / f"{spec['slug']}.mp4").exists(): sys.exit(f"{ref} has no finished video; stopping to keep the order")
        try: url = post(ref, spec, tok, me["user_id"])
        except ApiError as e: sys.exit(f"{ref} not posted: {e}. Stopping.")
        record(ref, url); print("posted", ref, url)

if __name__ == "__main__": main()
