"""Preview the site locally without caching:  python tools/serve.py  then open http://127.0.0.1:8123"""
import functools, http.server, pathlib

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

root = pathlib.Path(__file__).resolve().parent.parent
http.server.ThreadingHTTPServer(("127.0.0.1", 8123), functools.partial(Handler, directory=str(root))).serve_forever()
