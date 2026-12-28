"""Preview the site locally without caching:  python tools/serve.py  then open http://127.0.0.1:8123"""
import functools, http.server, pathlib

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

root = pathlib.Path(__file__).resolve().parent.parent
class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # a page asks for 40 files at once; the usual 5 gets some of them refused

Server(("127.0.0.1", 8123), functools.partial(Handler, directory=str(root))).serve_forever()
