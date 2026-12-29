"""Checks the site, publishes it and waits until it's live:  python tools/publish.py "What changed"
--stamp only refreshes the fingerprints in index.html. --unchecked publishes without playing the site first."""
import concurrent.futures as cf, hashlib, json, pathlib, re, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIVE = "https://midzayai.github.io/anime-club/"
FIRST = ("people", "anime", "scores", "signatures")  # what load() in js/core.js asks for before the first page
sys.path.insert(0, str(ROOT / "tools"))


def body(p): return p.read_bytes().replace(b"\r\n", b"\n")
def git(*a): return subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True, encoding="utf-8").stdout.strip()


def stamp():
    """Gives every file an address that changes when the file does, so old and new code can't mix.
    Not live.json: a job replaces it every day, so the site always asks for the newest one."""
    files = [*sorted((ROOT / "js").glob("*.js")), *(p for p in sorted((ROOT / "data").glob("*.json")) if p.name != "live.json"), *sorted((ROOT / "audio").glob("*.mp3")), ROOT / "style.css"]
    v = {p.relative_to(ROOT).as_posix(): hashlib.sha256(body(p)).hexdigest()[:10] for p in files}
    js, data = [f for f in v if f.startswith("js/")], [f for f in v if f.startswith("data/")]
    page = ROOT / "index.html"
    html = body(page).decode("utf-8")
    rest = re.sub(r"<!-- build -->.*<!-- /build -->", "", html, flags=re.S)
    build = hashlib.sha256((json.dumps(v) + rest).encode()).hexdigest()[:10]
    block = "\n".join([
        "<!-- build -->", "<!-- Written by tools/publish.py -->", f'<meta name="build" content="{build}">',
        '<script type="importmap">' + json.dumps({"imports": {"./" + f: f"./{f}?v={v[f]}" for f in js}}, separators=(",", ":")) + "</script>",
        "<script>window.FILES=" + json.dumps({f.split("/")[1]: v[f] for f in v if f.startswith(("data/", "audio/"))}, separators=(",", ":")) + "</script>",
        f'<link rel="stylesheet" href="style.css?v={v["style.css"]}">',
        *(f'<link rel="modulepreload" href="{f}?v={v[f]}">' for f in js),
        *(f'<link rel="preload" as="fetch" crossorigin href="data/{f}.json?v={v[f"data/{f}.json"]}">' for f in FIRST), "<!-- /build -->"])
    html = re.sub(r"<!-- build -->.*<!-- /build -->", lambda _: block, html, flags=re.S)
    html = re.sub(r'src="js/app\.js[^"]*"', f'src="js/app.js?v={v["js/app.js"]}"', html)
    page.write_bytes(html.encode("utf-8"))
    return build


def fetch(path, tries=5):
    for k in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(f"{LIVE}{path}?{time.time_ns()}", headers={"Cache-Control": "no-cache"}), timeout=20).read()
        except OSError:  # GitHub is sometimes busy for a moment
            if k == tries - 1: raise
            time.sleep(2 + 2 * k)


def live(build, limit=300):
    t = time.time()
    while time.time() - t < limit:
        try:
            if f'content="{build}"'.encode() in fetch(""): break
        except OSError: pass
        time.sleep(3)
    else: return f"still the old version after {limit} seconds"
    files = [f for f in git("ls-files", "js", "data", "style.css", "index.html").splitlines()]
    with cf.ThreadPoolExecutor(8) as ex: wrong = [f for f, b in zip(files, ex.map(fetch, files)) if b.replace(b"\r\n", b"\n") != body(ROOT / f)]
    return "these differ: " + ", ".join(wrong) if wrong else ""


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    build = stamp()
    if "--stamp" in sys.argv: return print("stamped", build)
    if not args: sys.exit(__doc__)
    if not git("config", "user.email").endswith("@users.noreply.github.com"): sys.exit("Set a GitHub noreply address first: the project is public.")
    git("add", "-A")
    if re.search(r"^\+.*[\w.]+@(gmail|hotmail|outlook|yahoo|icloud)\.", git("diff", "--cached"), re.M): sys.exit("An email address is about to be published. Nothing was sent.")
    if "--unchecked" not in sys.argv:
        import check
        if check.main(): sys.exit("Not published.")
    t = time.time()
    if git("status", "--porcelain"): git("commit", "-m", args[0])
    branch = git("branch", "--show-current")
    git("fetch", "origin", "main"); git("rebase", "origin/main")  # the daily lists may have been published since
    if branch != "main": git("switch", "main"); git("merge", "--ff-only", "origin/main"); git("merge", "--ff-only", branch)
    git("push", "origin", "main")
    bad = live(build)
    print(f"Published, but {bad}" if bad else f"Live after {time.time() - t:.0f} seconds: {LIVE}")
    sys.exit(bool(bad))


if __name__ == "__main__": main()
