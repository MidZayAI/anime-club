"""Preview the site locally without caching:  python tools/serve.py  then open http://127.0.0.1:8123
--alone uses port 8124 and keeps rooms and scores on this computer, to try things without touching the online Gallery."""
import functools, http.server, pathlib, sys

ALONE = "--alone" in sys.argv

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if not ALONE or self.path.split("?")[0] != "/js/config.js": return super().do_GET()
        body = b"export const firebaseConfig=null;"
        self.send_response(200); self.send_header("Content-Type", "text/javascript"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

root = pathlib.Path(__file__).resolve().parent.parent
class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # a page asks for 40 files at once; the usual 5 gets some of them refused

Server(("127.0.0.1", 8124 if ALONE else 8123), functools.partial(Handler, directory=str(root))).serve_forever()
