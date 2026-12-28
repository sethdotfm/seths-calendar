"""Share the review app on your own network, so you can pick pictures on a phone.

    python serve.py 192.168.1.20 [port] [picks file]

Give the address of this computer. Only the page, the picture list and the pictures in it are served.
Picks from every device are merged into one file.
"""
import json, os, re, shutil, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = sys.argv[1] if len(sys.argv) > 1 else "127.0.0.1"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8027
PICKS = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else ROOT / "picks-live.json"
ORIGIN = f"http://{HOST}:{PORT}"
TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webp": "image/webp", ".jpg": "image/jpeg"}
LOCK, EMPTY = threading.Lock(), {"decisions": {}, "crops": {}, "notes": {}, "repeats": {}, "pages": {}, "fable": {}, "text": {}, "letter": {}}


def allowed():
    """The page, the list, and exactly the pictures that the list names."""
    listed = re.findall(r'"src":"([^"]+)"', (ROOT / "pool.js").read_text("utf-8"))
    if (ROOT / "year.js").is_file():
        listed += re.findall(r'"(?:src|thumb)": "([^"]+)"', (ROOT / "year.js").read_text("utf-8"))
    pages = {"index.html", "pool.js", "sky.js", "repeats.html", "repeats.js", "year.html", "year.js", "pages.html", "notes.js", "days.js", "credits.js", "fable.html", "fable.js", "words.html", "words.js", "letter.html"}
    return pages | {s for s in listed if s.startswith(("pool/", "photos/", "year/")) and ".." not in s}


def good(kind, v):
    if v is None:
        return True
    if kind == "decisions":
        return v in ("yes", "maybe", "no")
    if kind == "fable":  # a picture Fable did not like
        return v in ("keep", "replace")
    if kind == "text":  # one day's words, as edited in the list
        return isinstance(v, dict) and all(isinstance(t, bool) if k in ("ok", "swap") else k in ("front", "source", "ask", "credit", "note", "gloss") and isinstance(t, str) and len(t) <= 600 for k, t in v.items())
    if kind == "letter":  # title, body and name of the opening letter
        return isinstance(v, str) and len(v) <= 6000
    if kind == "notes":
        return isinstance(v, str) and len(v) <= 1000
    if kind == "repeats":  # a group of lookalikes, and the ones to keep
        return isinstance(v, list) and len(v) <= 12 and all(isinstance(i, str) and re.fullmatch(r"[\w.-]{1,120}", i) for i in v)
    if kind == "pages":  # one day: checked or not, a note, and lines drawn on the page
        return (isinstance(v, dict) and set(v) <= {"ok", "note", "ink", "id", "v"} and isinstance(v.get("ok", False), bool) and isinstance(v.get("note", ""), str) and len(v.get("note", "")) <= 2000
                and all(isinstance(v.get(k, ""), str) and re.fullmatch(r"[\w.-]{0,120}", v.get(k, "")) for k in ("id", "v"))
                and isinstance(v.get("ink", []), list) and len(v.get("ink", [])) <= 200 and sum(len(s) if isinstance(s, list) else 10**6 for s in v.get("ink", [])) <= 12000
                and all(type(n) in (int, float) and 0 <= n <= 296 for s in v.get("ink", []) for n in s))
    return isinstance(v, list) and len(v) == 3 and all(type(n) in (int, float) and 0 <= n <= 1 for n in v)


def load():
    return {**EMPTY, **json.loads(PICKS.read_text("utf-8"))} if PICKS.exists() else json.loads(json.dumps(EMPTY))


def merge(change):
    for kind in EMPTY:
        part = change.get(kind, {})
        if not isinstance(part, dict) or not all(re.fullmatch(r"[\w.-]{1,120}", k) and good(kind, v) for k, v in part.items()):
            raise ValueError(kind)
    with LOCK:
        state, changed = load(), False
        for kind in EMPTY:
            for k, v in change.get(kind, {}).items():
                changed = True
                if v is None:
                    state[kind].pop(k, None)
                else:
                    state[kind][k] = v
        if changed:
            new = PICKS.with_suffix(".tmp")
            new.write_text(json.dumps(state, indent=1), "utf-8")
            if PICKS.exists():
                shutil.copy2(PICKS, PICKS.with_suffix(".previous.json"))
            os.replace(new, PICKS)
        return state


class App(BaseHTTPRequestHandler):
    protocol_version, timeout = "HTTP/1.1", 30

    def send(self, code, body=b"", kind="text/plain; charset=utf-8", cache="no-store"):
        self.send_response(code)
        for k, v in {"Content-Type": kind, "Content-Length": len(body), "Cache-Control": cache, "X-Content-Type-Options": "nosniff"}.items():
            self.send_header(k, str(v))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def ours(self):  # refuse other names for this address, so that a web page elsewhere cannot reach the app
        if self.headers.get("Host") == f"{HOST}:{PORT}":
            return True
        self.close_connection = True
        self.send(403, b"Use the address that serve.py printed.")

    def do_GET(self):
        if not self.ours():
            return
        name = self.path.split("?")[0].lstrip("/") or "index.html"
        if name == "pick":  # short, so that it fits a small QR code
            name = "repeats.html"
        if name == "year":
            name = "year.html"
        if name == "words":
            name = "words.html"
        if name == "letter":
            name = "letter.html"
        if name == "fable":
            name = "fable.html"
        if name not in allowed():
            return self.send(404, b"Not here.")
        if not (ROOT / name).is_file():
            return self.send(404, b"Not made yet.")
        self.send(200, (ROOT / name).read_bytes(), TYPES[Path(name).suffix], "max-age=86400" if "/" in name else "no-cache")

    do_HEAD = do_GET

    def do_PUT(self):
        if not self.ours():
            return
        size = int(self.headers.get("Content-Length") or 0)
        if self.path != "/picks" or self.headers.get("Origin") != ORIGIN or not 0 < size <= 2_000_000:
            self.close_connection = True
            return self.send(403, b"Refused.")
        try:
            state = merge(json.loads(self.rfile.read(size)))
        except (ValueError, AttributeError):
            return self.send(400, b"Not understood.")
        self.send(200, json.dumps(state).encode(), "application/json")

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print(f"Review app: {ORIGIN}\nPicks: {PICKS}", flush=True)
    server = ThreadingHTTPServer((HOST, PORT), App)
    server.daemon_threads = True
    server.serve_forever()
