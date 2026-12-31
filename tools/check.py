"""Plays the whole site by itself and reports anything broken:  python tools/check.py  [--only bids,solo] [--speed 8]
Uses the installed Chrome, out of sight, with a temporary profile. Rooms stay on this computer, so nothing reaches the online database.
Screenshots go to tools/.cache/shots, with all of them on one page in sheet.png."""
import tempo
import argparse, base64, concurrent.futures as cf, functools, http.server, json, os, pathlib, queue, re, shutil, socket, struct, subprocess, sys, tempfile, threading, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "tools/.cache/shots"
CHROME = [p for p in (os.environ.get("CHROME", ""), r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
          r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium") if p and os.path.exists(p)]


class Site(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] == "/js/config.js":  # rooms on this computer only
            body = b"export const firebaseConfig=null;"
            self.send_response(200); self.send_header("Content-Type", "text/javascript"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
        else:
            super().do_GET()
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # many tabs open at once
    daemon_threads = True
    def handle_error(self, *a): pass


class Chrome:
    """Just enough of the DevTools protocol, over a hand-made websocket."""
    def __init__(self, sound=True):  # sound=False: the browser's normal rule, nothing plays before a tap
        self.dir = tempfile.mkdtemp(prefix="club-check-")
        self.p = subprocess.Popen([CHROME[0], "--headless=new", "--remote-debugging-port=0", f"--user-data-dir={self.dir}", "--no-first-run", "--mute-audio", "--autoplay-policy=" + ("no-user-gesture-required" if sound else "document-user-activation-required"),
            "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--hide-scrollbars", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        f = pathlib.Path(self.dir, "DevToolsActivePort")
        for _ in range(200):
            try: port, path = f.read_text().split(); break
            except (OSError, ValueError): time.sleep(.1)
        else: self.p.kill(); raise RuntimeError("Chrome didn't start")
        s = self.s = socket.create_connection(("127.0.0.1", int(port)))
        s.sendall(f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        self.r = s.makefile("rb")
        while self.r.readline().strip(): pass
        self.n, self.lock, self.wait, self.on = 0, threading.Lock(), {}, {}
        threading.Thread(target=self.read, daemon=True).start()
    def read(self):
        buf = b""
        try:
            while True:
                a, b = self.r.read(2); n = b & 127
                if n == 126: n = struct.unpack(">H", self.r.read(2))[0]
                elif n == 127: n = struct.unpack(">Q", self.r.read(8))[0]
                buf += self.r.read(n)
                if not a & 128: continue
                m, buf = json.loads(buf) if a & 15 in (0, 1) else {}, b""
                if "id" in m: self.wait.pop(m["id"]).put(m)
                elif m.get("sessionId") in self.on: self.on[m["sessionId"]](m["method"], m["params"])
        except (ValueError, OSError):
            pass
    def send(self, method, session=None, timeout=60, **params):
        q = queue.Queue()
        with self.lock:
            self.n += 1; self.wait[self.n] = q
            d = json.dumps({"id": self.n, "method": method, "params": params, **({"sessionId": session} if session else {})}).encode()
            mask, n = os.urandom(4), len(d)
            head = bytes([129]) + (bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack(">H", n) if n < 65536 else bytes([255]) + struct.pack(">Q", n)) + mask
            self.s.sendall(head + bytes(c ^ mask[i & 3] for i, c in enumerate(d)))
        try: m = q.get(timeout=timeout)
        except queue.Empty: raise TimeoutError(method)
        if "error" in m: raise RuntimeError(method + ": " + m["error"]["message"])
        return m["result"]
    def close(self):
        try: self.send("Browser.close", timeout=5)
        except Exception: pass
        try: self.p.wait(8)
        except subprocess.TimeoutExpired: self.p.kill()
        shutil.rmtree(self.dir, ignore_errors=True)


PHONE, DESK = (375, 812), (1300, 850)
class Tab:
    def __init__(self, run, seat="", size=DESK, calm=False, block=(), fixed=False, speed=None):
        self.run, self.seat, self.size, self.errors, self.seen = run, seat, size, run.errors, set()
        c = self.c = run.c
        self.id = c.send("Target.createTarget", url="about:blank", browserContextId=run.ctx, newWindow=True)["targetId"]
        self.s = c.send("Target.attachToTarget", targetId=self.id, flatten=True)["sessionId"]
        c.on[self.s] = self.event
        for m in ("Runtime", "Page", "Log", "Network"): self.do(m + ".enable")
        self.do("Emulation.setDeviceMetricsOverride", width=size[0], height=size[1], deviceScaleFactor=1, mobile=size[0] < 768)
        self.do("Emulation.setFocusEmulationEnabled", enabled=True)
        if calm: self.do("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        self.do("Animation.enable"); self.do("Animation.setPlaybackRate", playbackRate=speed or run.speed)
        if block: self.do("Network.setBlockedURLs", urls=list(block))
        cfg = json.dumps({"speed": speed or run.speed, "start": run.start, "seat": seat, "fixed": fixed, "width": size[0]})
        self.do("Page.addScriptToEvaluateOnNewDocument", source=(ROOT / "tools/test/clock.js").read_text("utf-8").replace("__TEST__", "(" + cfg + ")"))
    def do(self, m, **k): return self.c.send(m, self.s, **k)
    def event(self, m, p):
        t = ""
        if m == "Runtime.exceptionThrown": d = p["exceptionDetails"]; t = "error: " + (d.get("exception", {}).get("description") or d["text"]).split("\n    at")[0]
        elif m == "Runtime.consoleAPICalled" and p["type"] == "error": t = " ".join(str(a.get("value", a.get("description", ""))) for a in p["args"]).replace("CHECK ", "")
        elif m == "Log.entryAdded" and p["entry"]["level"] == "error" and self.run.base in p["entry"].get("url", ""): t = "file: " + p["entry"]["text"] + " " + p["entry"]["url"]
        if t and (self.seat, t) not in self.errors: self.errors.append((self.seat, t))
    def js(self, code, timeout=90):
        r = self.c.send("Runtime.evaluate", self.s, timeout, expression=f"(async()=>{{{code}}})()", awaitPromise=True, returnByValue=True, userGesture=True)
        if "exceptionDetails" in r: raise RuntimeError(" < ".join(r["exceptionDetails"].get("exception", {}).get("description", "script failed").split("\n    at ")[:3])[:400])
        return r["result"].get("value")
    def go(self, hash):
        self.do("Page.navigate", url=self.run.base + "/?" + str(time.time_ns()) + "#" + hash); self.ready()
    def ready(self):
        for _ in range(200):
            try:
                if self.js("return !!window.T&&!!document.querySelector('#app')&&!/^(Loading|Connecting)/.test(document.querySelector('#app').innerText)", 20): return
            except RuntimeError: pass
            time.sleep(.05)
        try: at = self.js("return location.href+' player:'+!!window.T+' '+document.readyState+' '+document.querySelector('#app')?.innerText.slice(0,80)+' waiting for: '+[...document.querySelectorAll('link[href],script[src]')].map(e=>e.href||e.src).filter(u=>!performance.getEntriesByName(u).length).slice(0,4)", 5)
        except Exception as e: at = str(e)
        raise RuntimeError("page never loaded: " + at)
    def reload(self): self.do("Page.reload"); time.sleep(.3); self.ready()
    def shot(self, name):
        if name in self.seen: return
        self.seen.add(name)
        data = self.do("Page.captureScreenshot", format="jpeg", quality=70)["data"]
        (SHOTS / f"{self.run.name}-{self.seat or 'page'}-{name}.jpg").write_bytes(base64.b64decode(data))


class Run:
    """One game or page tour, with its own storage so games can't mix."""
    def __init__(self, name, c, base, speed): self.name, self.c, self.base, self.speed, self.start, self.errors, self.info, self.ctx = name, c, base, speed, int(time.time() * 1000), [], "", c.send("Target.createBrowserContext")["browserContextId"]
    def watch(self, tabs, done, on=lambda t: None, limit=150, stuck=9):
        """Follow a game until every tab reaches one of the done screens. A screen that stops changing is a problem."""
        last, end, begin = {}, time.time() + limit, time.time()
        while time.time() < end:
            on(time.time() - begin); states = {}
            for t in tabs:
                st = t.js("return T.state()"); ph = st.split("|")[0]; states[t] = ph
                if ph not in t.seen: t.shot(ph)
                if last.get(t, ("",))[0] != st: last[t] = (st, time.time())
                elif ph not in done and time.time() - last[t][1] > stuck: t.shot("stuck"); raise RuntimeError(f"{t.seat} stuck on '{ph}'")
            if all(p in done for p in states.values()): return
            time.sleep(.12)
        raise RuntimeError("game took too long: " + ", ".join(states.values()))


ROOM = "const k=Object.keys(localStorage).find(k=>k.startsWith('club:rooms/')),s=JSON.parse(localStorage[k]);"
def auction(r, seats, on=None, leaver=None, fixed=False, results=True, event="off"):
    """seats: [(id, list, mode, size)]. event: which random event has to come, or off"""
    tabs = []
    for i, (seat, who, mode, size) in enumerate(seats):
        t = Tab(r, seat, size, fixed=fixed); tabs.append(t); t.go("draft" if not i else "room-" + code)
        if not i: t.js("await T.tap('Draft with friends');await T.until(()=>/^#room-/.test(location.hash))"); code = t.js("return location.hash.slice(6)")
        t.js(f"await T.tap('{who}');T.mode='{mode}'"); t.shot("lobby")
    tabs[0].js(f"T.$('[data-events={'off' if event == 'off' else 'always'}]').click();await T.W(300)"); tabs[1].js("await T.until(()=>/%s/.test(T.$('.now-top').innerText))" % ("Off" if event == "off" else "Every game"))
    if event != "off":  # a seed that brings this event
        for _ in range(6):  # a save by the page at the same moment can undo the new seed, so look again after the reload
            tabs[0].js("const k=Object.keys(localStorage).find(k=>k.startsWith('club:rooms/')),s=JSON.parse(localStorage[k]),E=await import('/js/events.js');for(let i=0;;i++){s.meta.seed='event'+i+Math.random();if(E.eventOf(s.meta).kind==='%s')break}localStorage[k]=JSON.stringify(s)" % event)
            for t in tabs: t.reload(); t.js("await T.until(()=>T.$('.seat'))")
            if tabs[0].js(ROOM + "return (await import('/js/events.js')).eventOf(s.meta)?.kind") == event: break
    tabs[0].js("await T.tap('Start')")
    r.watch(tabs, ("vote",), (lambda s: on(tabs, s)) if on else lambda s: None)
    tabs = [t for t in tabs if t is not leaver]
    # The finished game has to add up, whatever anyone clicked
    out = tabs[0].js(ROOM + """const A=await import('/js/auction.js'),g=A.read(s,Date.now()),bad=[];if(g.phase!=='over')bad.push('not over: '+g.phase);for(const l of g.log){const mine=Math.max(0,...l.bids.filter(b=>b.uid===l.uid).map(b=>b.c));if(l.k===0&&l.c!==Math.max(1,mine))bad.push('the winner paid '+l.c+', not '+mine);}
      for(const u of g.order){const b=g.builds[u];if(b.length!==8||new Set(b.map(p=>p.slot)).size!==8)bad.push(u+' has '+b.length+' shows');if(g.money[u]<0)bad.push(u+' overspent');for(let c=0;c<8;c++)if(g.log.filter(l=>l.cat===c&&l.uid===u&&!l.gift).length!==1)bad.push(u+' round '+c);if(!s.genres?.[u])bad.push(u+' has no pitch')}
      const E=(await import('/js/events.js')).eventOf(s.meta);if((E?.kind||'off')!=='%s')bad.push('the event was '+E?.kind);const h=g.log.find(l=>l.heist);if(h&&!g.log.find(l=>l.gift&&l.uid===h.from))bad.push('nobody got a free show after the heist');
      return{bad,money:g.order.map(u=>u+' $'+g.money[u]),log:g.log.map(l=>[l.uid,l.id,l.c,g.builds[l.uid].find(p=>p.id===l.id)?.slot].join()),scores:g.order.map(u=>+A.scoreBuild(g,u).total.toFixed(2)),bids:g.log.reduce((n,l)=>n+l.bids.length,0),mystery:g.log.filter(l=>l.hidden).length}""" % event)
    for t in tabs:  # what each button said has to be what was paid
        for b in t.js("const L=" + json.dumps(out["log"]) + ".map(x=>x.split(',')),out=[];for(const [id,c] of JSON.parse(sessionStorage.t_paid||'[]')){const l=L.find(l=>l[0]===sessionStorage['club-uid']&&+l[1]===id);if(l&&+l[2]!==c)out.push('button said $'+c+' but '+l[2]+' was paid')}return out"): r.errors.append((t.seat, b))
    for b in out["bad"]: r.errors.append(("", "result: " + b))
    r.info = f"{event}, {out['bids']} bids, {out['mystery']} mystery picks, left {' '.join(out['money'])}"
    if results:
        host = next((t for t in tabs if t.js("return !!T.B('Reveal')")), None)
        if not host: raise RuntimeError("nobody can reveal the winner")
        for t in tabs: t.shot("vote")
        host.js("await T.tap('Reveal')"); r.watch(tabs, ("results",)); tabs[0].js("await testReal(1300)")
        for t in tabs: t.seen.discard("results"); t.shot("results")
        if event != "off":  # the next draft keeps the setting
            kept = host.js("T.mode='off';const at=location.hash;await T.tap('Draft again');await T.until(()=>location.hash!==at&&T.$('[data-events]'),9000);return T.$('[data-events][aria-pressed=true]').dataset.events")
            if kept != "always": r.errors.append(("", f"Draft again changed the events setting to {kept}"))
        t = tabs[0]; t.js("T.mode='off'"); t.go("gallery"); t.shot("gallery")
        if t.js("return document.querySelectorAll('#app img').length") < 8: r.errors.append(("", "gallery is missing the builds"))
    return out


def bids(r):  # two normal players; one refreshes twice mid-game
    done, tones = set(), {}
    def on(tabs, s):
        for t in tabs:  # one color for the whole draft, the same everywhere on the page
            tone, same = t.js("const e=T.$('.dg'),b=e&&getComputedStyle(e).backgroundColor;return[e?.dataset.tone,!e||b===getComputedStyle(document.body).backgroundColor]")
            if not same: r.errors.append((t.seat, "the header and the page have different colors"))
            if tone and tones.setdefault("tone", tone) != tone: r.errors.append((t.seat, "the color changed during the draft"))
        for i, at in enumerate((12, 30)):
            if s * r.speed / 8 > at and i not in done: done.add(i); tabs[1].reload()
    auction(r, [("a", "yMarsss", "normal", DESK), ("b", "sgout", "normal", PHONE)], on)
def nobids(r): auction(r, [("a", "JomDom", "low", PHONE), ("b", "yMarsss", "low", DESK)], event="payday")  # every round a tie at nothing
def odd(r): auction(r, [("a", "sgout", "rich", PHONE), ("b", "JomDom", "sleep", DESK), ("c", "yMarsss", "mystery", PHONE)], event="heist")  # broke, asleep, gambler
def surprise(kind): return lambda r: auction(r, [("a", "yMarsss", "normal", DESK), ("b", "JomDom", "normal", PHONE)], event=kind)
def leaves(r):  # the host closes the page in the middle of a heist
    gone = []
    def on(tabs, s):
        if not gone and any(t.js(ROOM + "const A=await import('/js/auction.js'),E=await import('/js/events.js'),g=A.read(s,Date.now());return g.cat===E.eventOf(s.meta)?.cat&&['open','event','pick'].includes(g.phase)") for t in tabs[:1]): gone.append(tabs.pop(0)); gone[0].do("Page.navigate", url="about:blank")
    auction(r, [("a", "yMarsss", "normal", DESK), ("b", "sgout", "normal", PHONE), ("c", "JomDom", "normal", DESK)], on, event="heist")
    if not gone: r.errors.append(("", "nobody left before the heist"))
def solo(r):  # the daily draft on two devices, practice in the middle of it, then the ranking and records
    err = lambda seat, ok, what: ok or r.errors.append((seat, what))
    state = lambda t, who, page="DAILY": t.js(f"return JSON.parse(localStorage['club:rooms/{page}-{who}']||'null')")
    a, b = Tab(r, "a", DESK), Tab(r, "b", PHONE)
    def play(t, seconds=60):
        end = time.time() + seconds
        while time.time() < end:
            ph = t.js("return T.phase()"); t.shot(ph)
            if t.js("return !!T.$('.total')"): t.js("await testReal(1400)"); t.shot("solo-done"); return
            time.sleep(.08)
        t.shot("stuck"); raise RuntimeError(f"{t.seat}: the daily draft never finished, on '{ph}'")
    a.go("draft"); a.shot("home"); a.js("await T.tap('Play daily draft');await T.until(()=>!T.B('Play daily draft'));await T.tap('yMarsss');await T.until(()=>/^#daily-/.test(location.hash));T.mode='normal'")
    b.go("daily"); b.js("await T.tap('sgout');T.mode='normal'"); ex = cf.ThreadPoolExecutor(1); later = ex.submit(play, b, 90)
    a.js("await T.until(()=>T.log.filter(x=>x==='pick').length>=3,90000);T.mode='off'"); time.sleep(.3)
    n = lambda s: len([k for k in s["left"] if k.endswith("p")])
    before = state(a, "yMarsss"); me = lambda t, who: t.js(f"localStorage['club-list']=JSON.stringify('{who}')"); me(a, "yMarsss"); a.go("draft"); err("a", a.js("return !!T.B('Continue daily draft')"), "the button doesn't say Continue daily draft")
    a.js("T.mode='normal';await T.tap('Practice')"); play(a); err("a", [state(a, "yMarsss")[k] for k in ("meta", "left")] == [before[k] for k in ("meta", "left")], "practice changed the daily draft")
    err("a", a.js("return !!T.B('Play again')"), "no Play again after practice")
    a.js("T.mode='off'"); a.go("daily-yMarsss"); err("a", n(state(a, "yMarsss")) >= n(before) and state(a, "yMarsss")["meta"] == before["meta"], "the daily draft didn't carry on")
    a.js("T.mode='normal'"); play(a); later.result(); ex.shutdown()
    da, db = state(a, "yMarsss"), state(b, "sgout")
    out = a.js("const A=await import('/js/auction.js'),S=await import('/js/solo.js'),[a,b]=" + json.dumps([da, db]) + """,o={bad:[]};for(const s of [a,b]){const g=A.read(s,Infinity),p=g.builds.me;if(g.phase!=='over'||p.length!==8||new Set(p.map(x=>x.slot)).size!==8)o.bad.push('unfinished build');if(g.money.me<0)o.bad.push('overspent');if(!g.pitch.me)o.bad.push('no pitch');for(const l of g.log)if(l.c>A.tagOf({...g,dark:false},l.id,g.packs[l.cat].ids)&&l.c>4)o.bad.push('paid too much')}
      const cards=s=>JSON.stringify(A.read(s,Infinity).packs.map(p=>p.ids));if(cards(a)!==cards(b))o.bad.push('different cards on the same day');
      const l=Object.entries(JSON.parse(localStorage['club:gallery']||'{}')).filter(([k])=>k.startsWith('day-'));o.days=new Set(l.map(([k])=>k.split('_')[0])).size;o.rank=S.scoresOf(S.today());return o""")
    for x in out["bad"]: r.errors.append(("", "result: " + x))
    err("", out["days"] == 2, f"{out['days']} daily scores saved, not 2"); err("", [x["place"] for x in out["rank"]["same"]] in ([1, 2], [1, 1]), "the ranking is wrong")
    a.js("T.mode='off'"); a.go("daily-yMarsss"); a.js("await testReal(300)"); err("a", a.js("return !!T.$('.total')") and a.js("const S=await import('/js/solo.js');return S.scoresOf(S.today()).same.map(x=>x.final)") == [x["final"] for x in out["rank"]["same"]], "playing twice counted twice")
    b.js("T.mode='off';localStorage.removeItem('club:rooms/DAILY-sgout')"); b.go("daily-sgout"); b.shot("other-device"); err("b", b.js("return T.$('#app').innerText.includes(\"You've played today\")"), "got a second try on another device")
    me(b, "sgout"); b.go("draft"); b.js("await testReal(500)"); b.shot("draft-page"); err("b", b.js("return !!T.B(\"See today's results\")&&T.$$('.ranking .points').length===2"), "the draft page doesn't show the results")
    b.go("gallery"); err("b", b.js("return T.$$('#app .poster').length") >= 2, "daily builds are missing from the Gallery")
    r.info = ", ".join(f"{x['by']} {x['final']}" for x in out["rank"]["same"])
SONG_SET = "const e=T.$('#song-rule');e.value='%s';e.dispatchEvent(new Event('change'));await T.W(300)"
def songs(r):  # three players, every kind of question, a house rule, clips that won't load for one, then rating
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE, block=("*deezer*", "*itunes*")), Tab(r, "c", PHONE); a.go("songs"); a.shot("home")
    a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
    for t, who in ((b, "sgout"), (c, "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
    a.js("await T.tap('Party');T.$('.custom').open=true;await T.W(200)"); a.shot("settings"); a.js(SONG_SET % "loaded")
    a.js("await T.tap('Start')"); [t.js("T.mode='normal'") for t in (a, b, c)]
    r.watch([a, b, c], ("results",), limit=200)
    for t in (a, b, c):
        if t.js("return T.log.filter(x=>x==='answer').length") < 13: r.errors.append((t.seat, "couldn't answer the songs"))
    b.js("T.mode='off';T.$('.rater button:nth-child(9)').click();await T.W(300)"); c.js("T.mode='off';await T.until(()=>/1 other has rated/.test(T.$('.rate-list').innerText));T.$('.rater button:nth-child(2)').click();await T.until(()=>/sgout 9/.test(T.$('.rate-row').innerText)&&/Splits the room/.test(T.$('.rate-row').innerText))")
    for t in (a, b, c): t.js("T.$('.rate-list').scrollIntoView()"); t.shot("rating")
    bad = a.js(ROOM + """const Q=await import('/js/quiz.js'),l=Q.standings(s.meta,s.players,s.answers),shown=[...document.querySelectorAll('.board b')].map(x=>+x.innerText.replace(/[^0-9-]/g,''));return l.map(x=>x.pts).join()===shown.join()?'':'board says '+shown+' but the answers give '+l.map(x=>x.pts)""")
    if bad: r.errors.append(("a", bad))
    c.go("stats-JomDom-songs"); c.js("await T.until(()=>/has rated 1 song so far/.test(T.$('.stat')?.innerText||''))")
    saved(r, [a], 3, "quiz")

def songsolo(r):  # alone with the wheel, one song at a time, and someone leaving mid-game
    a = Tab(r, "a", PHONE); a.go("songs"); a.js("await T.tap('Play alone');await T.until(()=>/^#room-/.test(location.hash));await T.tap('sgout');await T.tap('Quick play');T.$('.custom').open=true;await T.W(200)"); a.shot("settings"); a.js(SONG_SET % "wheel" + ";await T.tap('Start');T.mode='normal'")
    r.watch([a], ("results",))
def songleave(r):  # the host leaves and the other player carries on
    a, b = Tab(r, "a", DESK), Tab(r, "b", PHONE); a.go("songs"); a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); b.go("room-" + a.js("return location.hash.slice(6)")); b.js("await T.tap('JomDom')")
    a.js("await T.tap('Quick play');await T.tap('Start');T.mode='normal'"); b.js("T.mode='normal';await T.until(()=>T.log.filter(x=>x==='answer').length>=3,60000)"); a.go("stats"); r.watch([b], ("results",))
def songbid(leave):
    def f(r):  # bidding on seconds with three players. leave: the host closes the page mid-game
        a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE, block=("*deezer*", "*itunes*") if not leave else ()); a.go("songs")
        a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
        for t, who in ((b, "sgout"), (c, "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
        a.js("await T.until(()=>/JomDom/.test(T.$('.board').innerText)&&/sgout/.test(T.$('.board').innerText));await T.tap('Bid on seconds');T.$('.custom').open=true;await T.W(200)"); a.shot("settings"); a.js("await T.tap('Start')"); [t.js("T.mode='normal'") for t in (a, b, c)]; rest = [a, b, c]
        if leave: b.js("await T.until(()=>T.log.filter(x=>x==='bid').length>=3,150000)"); a.go("stats"); rest = [b, c]
        r.watch(rest, ("results",), limit=200)
        r.info = b.js(ROOM + "return Object.values(s.lots||{}).filter(Boolean).map(l=>{const n=+l.sold.n;const b=Object.values(l.bids||{})[n-1];return n?b.n+'s '+b.w:'open'}).join(', ')")
        bad = b.js(ROOM + """const Q=await import('/js/quiz.js'),l=Q.standings(s.meta,s.players,s.answers,s.lots),shown=[...document.querySelectorAll('.board b')].map(x=>+x.innerText.replace(/[^0-9-]/g,''));
          const wrong=Object.entries(s.answers||{}).some(([i,x])=>{const lot=Q.lotOf(s.meta,s.lots,i),qs=Object.values(s.meta.qs);return lot.uid&&Object.keys(x||{}).some(u=>u!==lot.uid)&&Q.rightOf(qs[i],x[lot.uid]?.o)});return wrong?'someone answered after the bidder got it right':l.map(x=>x.pts).join()===shown.join()?'':'board says '+shown+' but the bids give '+l.map(x=>x.pts)""")
        if bad: r.errors.append(("b", bad))
    return f
def songsteal(r):  # one game by hand, typing the shows: a twist bid, a miss and a steal, a steal nobody takes, a right answer, and a bidder who leaves
    r.speed = min(r.speed, 3)  # bids are made by hand here, so there has to be time for them
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE); err = lambda ok, what: ok or r.errors.append(("a", what)); a.go("songs"); a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
    for t, who in ((b, "sgout"), (c, "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
    a.js("await T.until(()=>/JomDom/.test(T.$('.board').innerText)&&/sgout/.test(T.$('.board').innerText));await T.tap('Bid on seconds');await T.until('Expert');await T.tap('Expert');T.$('.custom').open=true;await T.W(200);[...document.querySelectorAll('.custom button')].find(b=>b.textContent.trim()==='5').click();await T.W(400);const off=[...document.querySelectorAll('.set')].find(x=>x.textContent.startsWith('Special cards'));[...off.querySelectorAll('button')].find(b=>b.textContent.trim()==='Off').click();await T.W(300)"); a.shot("lobby")
    a.js("await T.tap('Start')"); show = lambda i: a.js(ROOM + "const C=await import('/js/core.js'),q=Object.values(s.meta.qs)[%d];return[C.DB.anime[q.a].t,q.a]" % i); pts = lambda: a.js("return [...document.querySelectorAll('.board>div')].map(x=>[x.innerText.match(/yMarsss|sgout|JomDom/)[0],+x.querySelector('b').innerText.replace(/[^0-9-]/g,'')]).sort().map(x=>x[1]).join()")
    bid = lambda t, n, w="": t.js(f"await T.until(()=>T.$('.sec-bid:not(:disabled)'),40000);" + (f"await T.tap('{w}');await T.W(150);" if w else "") + f"const b=[...document.querySelectorAll('.sec-bid')].find(x=>x.innerText.trim().startsWith('{n}s'));if(!b||b.disabled)return 'no {n}s button';b.click();await T.W(300);return ''")
    out = lambda *l: [t.js("await T.until(()=>T.$('.sec-out:not(:disabled)')||T.$('.ask .kind'),40000);T.$('.sec-out')?.click()") for t in l]
    typed = lambda t, text, right: t.js("await T.until(()=>T.$('#find-show:not(:disabled)'),40000);const i=T.$('#find-show');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}));await T.W(200);const l=[...document.querySelectorAll('.find-list button')];if(!l.length)return 'nothing found';%s" % (json.dumps(text), "return ''" if right is None else "l[0].click();return ''"))
    steal = lambda *l: [t.js("await T.until(()=>/missed it/.test(T.$('.who-bid')?.innerText||''),60000)") for t in l]; shown = lambda *l: [t.js("await T.until(()=>T.$('.ask.turned'),60000)") for t in l]; more = lambda: a.js("await T.tap('Next song')")
    # 1: a bids, b goes further, a goes further still, with a twist. a is wrong and b steals it.
    for x in (bid(a, 5), bid(b, "2.5"), bid(a, 3, "Backwards")): err(not x, x)
    b.js("await T.until(()=>/backwards/.test(T.$('.sec-now').innerText))"); b.shot("bids"); err(b.js("return [...document.querySelectorAll('.sec-bid:not(:disabled)')].length") == 1, "the wrong bids are left after 1,000 points"); a.shot("bids"); out(b, c); name, fam = show(0)
    a.js("await T.until(()=>T.$('#find-show:not(:disabled)'),40000);const C=await import('/js/clips.js');await T.until(()=>C.what().twist==='back',9000)"); err(b.js("return !T.$('#find-show')"), "someone else can answer the bid"); typed(a, "Pokemon" if "Pok" not in name else "Naruto", None); a.shot("typing"); typed(a, "Pokemon" if "Pok" not in name else "Naruto", True); steal(b, c)
    b.js("const C=await import('/js/clips.js');await T.until(()=>C.what().twist==='snip',30000)"); err(a.js("return !T.$('#find-show')"), "the bidder can steal their own song"); typed(b, name, None); b.shot("steal"); typed(b, name, True); shown(a, b, c); err(pts() == "0,1000,-1000", f"after a steal the board says {pts()}"); b.shot("stolen"); a.shot("stolen"); more()
    # 2: b misses by running out of time, and nobody risks it
    err(not bid(b, 1), "no 1-second bid"); out(a, c); steal(a, c); [t.js("await T.until(\"Don't risk it\",30000);await T.tap(\"Don't risk it\")") for t in (a, c)]; shown(a, b); err(pts() == "0,200,-1000", f"after a steal nobody took the board says {pts()}"); more()
    # 3: c gets it right with a quarter of a second, by a name in another language or its title
    err(not bid(c, ".25"), "no quarter-second bid"); out(a, b); typed(c, show(2)[0], True); shown(a, c); err(pts() == "1200,200,-1000", f"after a right answer the board says {pts()}"); more()
    # 4: c bids and leaves. The others still get to steal. 5: nobody bids.
    bid(c, 2, "Underwater"); out(a, b); a.js("await T.until(()=>T.$('.ask .kind'),30000)"); c.go("stats"); steal(a, b); typed(a, show(3)[0], True); shown(a, b); err(pts() == "480,200,-280", f"after the bidder left the board says {pts()}"); more(); out(a, b); a.js("await T.until(()=>/Nobody bid/.test(T.$('.who-bid')?.innerText||''),40000)"); typed(a, show(4)[0], True); typed(b, show(4)[0], True); shown(a, b); err(pts() == "480,400,-80", f"after a round without bids the board says {pts()}"); a.shot("open")
# A finished game to look at the ending with: three players, ten songs, every bonus
STORY = """const Q=await import('/js/quiz.js'),D=await import('/js/core.js');await D.loadRest();const names=['yMarsss','sgout','JomDom'],ids=['a','b','c'],players={};ids.forEach((u,i)=>players[u]={uid:u,name:names[i],list:names[i],online:true,at:i+1});
  const cfg={...Q.BASE,rounds:10,who:'any',tiers:[1,2,3]},qs=Q.buildRounds(Object.values(players),cfg,'none','story'),answers=qs.map((q,i)=>Object.fromEntries(ids.map((u,j)=>[u,{o:i===8||(i+j)%%3===0?(q.a+1)%%q.o.length:q.a,t:2+j*.6+i*.1,k:0}])));qs.forEach((q,i)=>{q.c=['','gold','prism','glitch'][i%%4]||null;q.x=[1,1.5,2,.5][i%%4]});
  localStorage['club:rooms/STRY']=JSON.stringify({meta:{game:'songs',phase:'done',seed:'story',cfg,rule:'none',qs,round:9,reveal:true,roundAt:Date.now()-9000,recap:{i:%d,at:Date.now()},host:'a',createdAt:1,at:1},players,answers});"""
def songstory(r):  # the ending: the host steps forward and back for everyone, it goes on by itself, survives a refresh and a leaving host, and respects reduced motion
    a, b = Tab(r, "a", DESK, speed=1), Tab(r, "b", PHONE, speed=1); err = lambda t, ok, what: ok or r.errors.append((t.seat, what)); at = "return JSON.parse(localStorage['club:rooms/STRY']).meta.recap.i"
    now = lambda t: t.js("return T.$('.story')?[...document.querySelectorAll('.st-segs>i>i')].findLastIndex(x=>!/scaleX\\(0\\)/.test(x.style.transform)):-1"); key = "dispatchEvent(new KeyboardEvent('keydown',{key:'%s',bubbles:true}));await testReal(500)"
    a.go("songs"); b.go("songs"); a.js(STORY % 0); a.go("room-STRY"); b.go("room-STRY"); a.js("await T.until(()=>T.$('.story'))"); b.js("await T.until(()=>T.$('.story'))")
    for _ in range(8):  # a slow start can be a few slides in: back to the first one, which also starts its time again
        first = now(a) == 0; a.js(key % "ArrowLeft")
        if first: break
    a.js(key % "ArrowRight"); err(a, now(a) == now(b) == 1, f"the right arrow led to {now(a)} and {now(b)}, not 1"); a.js("T.$('.story').dispatchEvent(new MouseEvent('click',{clientX:innerWidth*.8,bubbles:true}));await testReal(500)"); err(a, now(a) == now(b) == 2, f"a click led to {now(a)} and {now(b)}, not 2")
    a.js(key % "ArrowLeft"); err(a, now(a) == now(b) == 1, f"the left arrow led to {now(a)} and {now(b)}, not 1"); b.js(key % "ArrowRight"); err(b, now(a) == now(b) == 1, "someone who isn't the host moved the slides"); err(b, not b.js("return !!T.$('.story .skip')"), "someone who isn't the host can skip")
    b.reload(); b.js("await T.until(()=>T.$('.story'))"); x, y, z = now(a), now(b), now(a); err(b, x <= y <= z, "a refresh lost the place"); time.sleep(5.6); err(b, now(b) >= 2, "the slides don't move by themselves")
    a.go("stats"); err(a, a.js("return !T.$('.story')&&getComputedStyle(document.body).overflow!=='hidden'"), "leaving the ending leaves the page stuck"); n = now(b); time.sleep(5.8); err(b, now(b) > n, "the slides stop when the host leaves")
    a.go("room-STRY"); a.js("await T.until(()=>T.$('.story'))"); skips = [t for t in (a, b) if t.js("return !!T.$('.story .skip')")]; err(a, len(skips) == 1, f"{len(skips)} players can skip"); skips[0].js("T.$('.story .skip').click();await testReal(700)"); [err(t, t.js("return !T.$('.story')&&!!T.$('.rate-list')"), "Skip didn't lead to the results") for t in (a, b)]
    a.go("songs"); a.go("room-STRY"); err(a, a.js("return !T.$('.story')"), "opening a finished game plays the ending again")
    c = Tab(r, "c", PHONE, calm=True, speed=1); c.go("songs"); c.js(STORY % 13); c.go("room-STRY"); c.js("await T.until(()=>T.$('.story'));await testReal(500)"); err(c, c.js("return [...document.querySelectorAll('.st *')].every(e=>e.getAnimations().every(x=>x.playState!=='running'))"), "reduced motion still moves"); c.shot("calm")
def songfull(r):  # full clips: no replays, the song goes on through the reveal, Pause, the volume sliders, and a refresh in the middle
    a = Tab(r, "a", DESK); a.go("songs"); a.js("await T.tap('Play alone');await T.until(()=>/^#room-/.test(location.hash));await T.tap('sgout');await T.tap('Quick play');await T.until(()=>{T.$('.custom').open=true;return T.B('Full clip')});await T.tap('Full clip')"); a.shot("settings")
    err = lambda ok, what: ok or r.errors.append(("a", what)); err(not a.js("return /Time to answer/.test(T.$('.custom').innerText)"), "full clips still offer a time limit"); a.js("await T.tap('Start');await T.until(()=>T.$('.opts button:not(:disabled)'));const C=await import('/js/clips.js');await T.until(()=>C.what().playing)")
    err(not a.js("return !!(T.B('Replay')||T.B('Hear'))"), "full clips can be replayed"); a.shot("full"); p = a.js("const C=await import('/js/clips.js');T.$('.opts button').click();await T.until(()=>T.$('.ask.turned')&&T.B('Pause')&&C.what().mixed);const w=C.what(),x=T.B('Pause');await testReal(500);const y=C.what();x.click();await testReal(200);const z=C.what();return[w.playing,w.mixed,y.at>w.at,z.playing,x.innerText]"); err(p == [True, True, True, False, "Play"], f"the song at the reveal: {p}")
    v = a.js("T.$('#sound').click();const S=await import('/js/sound.js'),i=T.$('#vol-music');i.value=30;i.dispatchEvent(new Event('input',{bubbles:true}));await testReal(200);const one=S.mixer().music.gain.value,saved=JSON.parse(localStorage['club-volume']).music;T.$('#volume button').click();await testReal(300);const two=S.mixer().music.gain.value;T.$('#volume button').click();return[one>.05&&one<.3,saved,two<.01]"); err(v == [True, .3, True], f"the volume slider: {v}"); a.shot("volume")
    a.reload(); err(a.js("return JSON.parse(localStorage['club-volume']).music") == .3, "the volume is forgotten"); a.js("T.mode='normal'"); r.watch([a], ("results",))
def songkinds(r):  # every new kind of question: one player's clips are blocked, one refreshes in the middle
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE, block=("*deezer*", "*itunes*", "*dzcdn*", "*mzstatic*")); a.go("songs"); a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
    for t, who in ((b, "sgout"), (c, "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
    a.js("await T.until(()=>/JomDom/.test(T.$('.board').innerText)&&/sgout/.test(T.$('.board').innerText));await T.tap('Chaos');T.$('.custom').open=true;await T.W(200)"); a.shot("settings"); b.shot("lobby")
    a.js("for(const x of['Which character','What year','Who gave'])await T.tap(x);[...document.querySelectorAll('.custom button')].find(b=>b.innerText.trim()==='15').click();await T.W(300);await T.tap('Start')"); [t.js("T.mode='normal'") for t in (a, b, c)]; done = []
    def on(tabs):
        if not done and b.js("return T.log.filter(x=>x==='answer').length>=5"): done.append(1); b.reload()
        for t in tabs:
            q = t.js("const e=T.$('.ask');return e&&T.$('.opts')?(e.className.match(/is-(\\w+)/)||[])[1]+(e.classList.contains('turned')?'-out':''):''")
            if q and "k-" + q not in t.seen: time.sleep(.12); t.shot("k-" + q)
    r.watch([a, b, c], ("results",), on=lambda _: on([a, b, c]), limit=220)
    got = a.js(ROOM + "return[...new Set(s.meta.qs.map(q=>q.q))].sort().join(' ')"); r.info = got
    if len(got.split()) != 8: r.errors.append(("a", "missing question kinds: " + got))
    for t in (a, b, c):
        if t.js("return T.log.filter(x=>x==='answer').length") < 13: r.errors.append((t.seat, "couldn't answer the questions"))
    bad = a.js(ROOM + """const Q=await import('/js/quiz.js'),l=Q.standings(s.meta,s.players,s.answers),shown=[...document.querySelectorAll('.board b')].map(x=>+x.innerText.replace(/[^0-9-]/g,''));return l.map(x=>x.pts).join()===shown.join()?'':'board says '+shown+' but the answers give '+l.map(x=>x.pts)""")
    if bad: r.errors.append(("a", bad))
def songours(r):  # the questions about your song ratings: whoever it's about sits it out, and a rating during the game changes nothing
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE); a.go("songs"); a.js(SEED + "localStorage['club-songs-cfg2']=JSON.stringify({...Q.BASE,kinds:['one','duel','mean','anime'],who:'open',tiers:[1,2,3,4]});localStorage['club:ratings']=JSON.stringify(Object.fromEntries(DB.people.map((p,k)=>[p.user,Object.fromEntries(DB.songs.map((s,i)=>[Q.sid(s),1+(i*(k+3)+k*2)%10]))])))")
    a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
    for t, who in ((b, "sgout"), (c, "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
    a.js("await T.until(()=>/JomDom/.test(T.$('.board').innerText)&&/sgout/.test(T.$('.board').innerText));await T.tap('Start')"); [t.js("new MutationObserver(()=>{if(/about you/i.test(document.querySelector('.q-bids,.ask')?.innerText||''))window.satOut=1}).observe(document.querySelector('#app'),{childList:true,subtree:true,characterData:true});T.mode='normal'") for t in (a, b, c)]; sat = []
    def on(tabs):
        for t in tabs:
            q = t.js("const e=T.$('.ask'),k=T.$('.kind')?.innerText||'',o=T.$('.opts');return e&&o?(e.classList.contains('turned')?'out-'+(/sat this one out/i.test(e.innerText)?'sat':o.querySelector('.duo')?'duel':/What.s our/i.test(k)?'mean':(e.className.match(/is-(\\w+)/)||[])[1]):/rate higher/i.test(k)?(/about you/i.test(e.innerText)?'sit':'duel'):/our score/i.test(k)?'mean':/Who gave/i.test(k)?'one':''):''")
            if q == "sit": sat.append(t.seat)
            if q and "k-" + q not in t.seen: time.sleep(.12); t.shot("k-" + q)
    r.watch([a, b, c], ("results",), on=lambda _: on([a, b, c]), limit=200)
    bad = json.loads(a.js(ROOM + """const Q=await import('/js/quiz.js'),qs=Object.values(s.meta.qs),g=Q.scoreGame(s.meta,s.players,s.answers),bad=[],n={};qs.forEach((q,i)=>{n[q.q]=(n[q.q]||0)+1;if(q.q!=='duel')return;const u=Object.keys(s.players).find(x=>s.players[x].list===q.u),o=Object.keys(s.players).filter(x=>x!==u).map(x=>g[i][x].pts);if(s.answers?.[i]?.[u])bad.push('the person it is about answered');if(Math.abs(g[i][u].pts-o.reduce((a,b)=>a+b,0)/o.length)>5)bad.push(`sat out for ${g[i][u].pts}, the others made ${o}`)});
      for(const k of['one','duel','mean'])if(!n[k])bad.push('never asked '+k);return JSON.stringify([bad,JSON.stringify(n)])""")); r.info = bad[1]
    sat += [t.seat for t in (a, b, c) if t.js("return !!window.satOut")]
    if not sat: r.errors.append(("", "nobody was told to sit out"))
    for e in bad[0]: r.errors.append(("a", e))
def songlobby(r):  # picking a name once, switching, a taken name, a guest, and Start on screen without scrolling
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE); err = lambda s, ok, what: ok or r.errors.append((s, what))
    a.go("songs"); a.js("await T.tap('yMarsss');await T.W(200)"); err("a", a.js("return /Playing as/.test(T.$('.who-bar').innerText)"), "the picked name isn't shown")
    a.js("await T.tap('Start a room');await T.until(()=>T.$('.seat'))"); err("a", a.js("return /yMarsss/.test(T.$('.seats').innerText)&&!T.$('.who-btn')"), "asked for a name that was already picked"); a.shot("alone")
    visible = "const s=T.$('.lb-start .go').getBoundingClientRect();scrollTo(0,0);return s.top>0&&s.bottom<=innerHeight"
    a.js("await T.tap('Playlist draft');await T.W(200)"); err("a", a.js("return T.$('.lb-start .go').disabled&&/Waiting for one more/.test(T.$('.match').innerText)&&!T.$('.match.short')"), "no calm waiting line"); err("a", a.js(visible), "Start is off screen")
    code = a.js("return location.hash.slice(6)"); b.go("room-" + code); err("b", b.js("await T.until('sgout');return T.$$('.who-btn').find(x=>/yMarsss/.test(x.innerText)).disabled"), "a taken name can be picked"); b.shot("join")
    b.js("await T.tap('sgout');await T.until(()=>T.$('.seat'))"); err("b", b.js("return !T.$('.game')&&!T.$('.lb-start .go')&&/Waiting for yMarsss/.test(T.$('.match').innerText)"), "a guest sees the host's controls"); b.shot("guest")
    b.js("await T.tap('Switch');await T.tap('JomDom');await T.until(()=>/JomDom/.test(T.$('.seats')?.innerText||''))"); err("a", a.js("await T.until(()=>/JomDom/.test(T.$('.seats').innerText));return !/sgout/.test(T.$('.seats').innerText)&&!T.$('.lb-start .go').disabled"), "switching names didn't arrive")
    c.go("room-" + code); c.js("await T.until('Join as guest');T.$('#guest-name').value='Bartholomew the 3rd';await T.tap('Join as guest');await T.until(()=>T.$('.seat')&&T.$('.known'))"); a.js("await T.W(400)"); a.shot("full")
    c.go("songs"); err("c", c.js("return /Playing as\\s*Bartholomew/.test(T.$('.who-bar').innerText)"), "a guest's name isn't remembered"); c.js("await T.tap('Play alone');await T.until(()=>T.$('.seat'))"); err("c", c.js(visible), "Start is off screen on a phone"); c.shot("solo")
def songmemory(r):  # the All songs quiz twice in a row: the second game is all new, a refresh doesn't count twice, and the list can be cleared
    a, b = Tab(r, "a", DESK), Tab(r, "b", PHONE); err = lambda ok, what: ok or r.errors.append(("a", what)); a.go("songs"); a.js("await T.tap('Start a room');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
    b.go("room-" + code); b.js("await T.until('Join as guest');T.$('#guest-name').value='Bo';await T.tap('Join as guest');await T.until(()=>T.$('.seat'))")
    a.js("await T.tap('All songs');await T.until(()=>T.$('.now-top h1').innerText==='All songs');T.$('.custom').open=true;await T.W(200)"); err(a.js("return /1,\\d{3} songs|" + "songs from/.test(T.$('.match').innerText)&&T.$('.now-top h1').innerText==='All songs'"), "the All songs quiz isn't picked"); a.shot("all")
    ids = "const l=s.meta.qs.flatMap(q=>[q.s,q.s2]).filter(Boolean);"; five = "[...document.querySelectorAll('.custom button')].find(b=>b.innerText.trim()==='5').click();await T.W(300);"
    a.js(five); err(a.js("return T.$('.now-top h1').innerText") == "All songs", "fewer songs changes the name of the game"); a.js("await T.tap('Start')"); [t.js("T.mode='normal'") for t in (a, b)]; r.watch([a, b], ("results",))
    keep = "const h=JSON.parse(localStorage['club-heard']).t;"; one = json.loads(a.js(ROOM + ids + keep + "return JSON.stringify([l.sort().join(),h.split(',').sort().join(),h])")); err(one[0] == one[1], f"heard {one[1]} instead of {one[0]}")
    b.reload(); b.js("await T.W(400)"); err(b.js(keep + "return h") == one[2], "a refresh changes what you've heard")
    [t.js("T.mode='off'") for t in (a, b)]; a.js("await T.tap('Play again');await T.until(()=>/^#room-/.test(location.hash)&&location.hash.slice(6)!=='%s'&&T.$('.lb-start .go'));await T.until(()=>/are new to/.test(T.$('.match').innerText))" % code); a.shot("again")
    a.js("await T.until(()=>!T.$('.lb-start .go').disabled);await T.tap('Start');await T.until(()=>T.$('.ask'))"); two = a.js("const s=JSON.parse(localStorage[Object.keys(localStorage).find(k=>k==='club:rooms/'+location.hash.slice(6))]);" + ids + "return l.join()").split(","); err(not set(two) & set(one[0].split(",")), "the second game repeats a song")
    a.go("songs"); a.js("await T.tap('Play alone');await T.until(()=>T.$('.custom'));T.$('.custom').open=true;await T.tap('Forget what');await T.tap('Sure?');await T.until(()=>!T.$('.forget'))"); err(not a.js(keep + "return h"), "forgetting doesn't work")
def songtap(r):  # someone gets into a room without a tap (an invite link, or the page updated itself after Play again): the lobby asks for one, and a bid never stops the song
    c = Chrome(sound=False); q = Run("songtap", c, r.base, 1); err = lambda ok, what: ok or r.errors.append(("b", what))
    def js(t, x, tap=False):
        v = t.do("Runtime.evaluate", expression="(async()=>{%s})()" % x, awaitPromise=True, returnByValue=True, userGesture=tap)
        if "exceptionDetails" in v: raise RuntimeError(str(v["exceptionDetails"])[:400])
        return v["result"].get("value")
    def go(t, url):  # without the tap that Tab.go would count as
        t.do("Page.navigate", url=url); time.sleep(.5)
        for _ in range(150):
            try:
                if js(t, "return !!window.T&&!/^(Loading|Connecting|$)/.test(document.querySelector('#app')?.innerText||'')"): return
            except RuntimeError: pass
            time.sleep(.1)
    def click(t, sel):
        x, y = js(t, "const e=document.querySelector('%s');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]" % sel)
        for k in ("mousePressed", "mouseReleased"): t.do("Input.dispatchMouseEvent", type=k, x=x, y=y, button="left", clickCount=1)
    clip = "const C=await import([...performance.getEntriesByType('resource')].map(r=>r.name).find(n=>/js\\/clips\\.js/.test(n))),w=C.what();return [w.playing,w.src.startsWith('http'),w.at,!![...document.querySelectorAll('button')].find(b=>b.innerText.startsWith('Tap to turn')),`loaded ${w.ready} of 4, network ${w.net}, error ${w.failed}`,w.src]"
    try:
        a, b, d = Tab(q, "a", DESK), Tab(q, "b", PHONE), Tab(q, "c", PHONE); go(a, r.base + "/#songs")
        js(a, "await T.tap('yMarsss');await T.tap('Start a playlist draft');await T.until(()=>/^#room-/.test(location.hash)&&T.$('.seat'))", True); room = js(a, "return location.hash")
        for t, who in ((b, "sgout"), (d, "JomDom")): js(a, "localStorage['club-list']=JSON.stringify('%s')" % who); go(t, r.base + "/" + room); js(t, "await T.until(()=>T.$('.seat')&&T.$('.sound-on'),20000)")
        b.shot("lobby"); click(d, ".sound-on"); js(d, "await T.until(()=>!T.$('.sound-on'))")
        pick = "(await T.until(()=>T.$('.how-foot .go'))).click()"; js(a, "await T.tap('Start');" + pick, True); [js(t, pick) for t in (b, d)]; ready = "await T.until(()=>T.$('.mix-bid:not(:disabled)'),30000);await T.W(900);"
        js(d, ready); w = js(d, clip); err(w[0] and not w[3], f"no sound after the lobby's button: {w}")
        w = js(b, clip); err(not w[0] and w[3], f"without a tap there should be a button: {w}")
        for i in range(3):
            if i: js(a, "T.$('.mix-bid:not(:disabled)')?.click();await T.W(400)")
            click(b, ".mix-bid:not(:disabled)"); time.sleep(.8); js(b, "await T.until(()=>![...document.querySelectorAll('button')].some(x=>x.innerText.startsWith('Tap to turn')),3000).catch(()=>{})"); w = js(b, clip); w2 = js(d, clip); err(w[0] and w[1] and not w[3], f"bid {i + 1} stops the song: {w}"); err(w2[0] and abs(w[2] - w2[2]) < 1, f"not at the same spot: {w} {w2}")
        r.info = f"at {w[2]:.1f} s and {w2[2]:.1f} s"; r.errors += q.errors
    finally: c.close()
def draftlobby(r):  # the same lobby for the anime draft: straight in, the events setting, a guest who only watches, no controls for friends
    a, b, c = Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE); err = lambda s, ok, what: ok or r.errors.append((s, what))
    a.go("draft"); a.js("await T.tap('yMarsss');await T.W(200);await T.tap('Draft with friends');await T.until(()=>T.$('.seat'))"); err("a", a.js("return /yMarsss/.test(T.$('.seats').innerText)"), "asked for a name that was already picked")
    waits = "return T.$('.lb-start .go').disabled&&/Waiting for one more/.test(T.$('.match').innerText)"; err("a", a.js(waits), "one player can start"); err("a", a.js("scrollTo(0,0);const s=T.$('.lb-start .go').getBoundingClientRect();return s.top>0&&s.bottom<=innerHeight"), "Start is off screen"); a.shot("alone")
    code = a.js("return location.hash.slice(6)"); b.go("room-" + code); b.js("await T.until('Join as guest');T.$('#guest-name').value='Bartholomew the 3rd';await T.tap('Join as guest');await T.until(()=>T.$('.seat'))"); a.js("await T.until(()=>/Watching/.test(T.$('.seats').innerText))"); err("a", a.js(waits), "a draft can start with one list and a guest")
    a.js("T.$('[data-events=always]').click()"); err("b", b.js("await T.until(()=>/Every game/.test(T.$('.now-top').innerText));return !T.$('.game')&&!T.$('.lb-start .go')"), "a friend sees the host's controls"); b.shot("guest")
    c.go("room-" + code); err("c", c.js("await T.until('sgout');return T.$$('.who-btn').find(x=>/yMarsss/.test(x.innerText)).disabled"), "a taken name can be picked"); c.js("await T.tap('sgout');await T.until(()=>T.$('.seat'))"); err("a", a.js("await T.until(()=>/2 drafting, 1 watching/.test(T.$('.match').innerText));return !T.$('.lb-start .go').disabled"), "two lists can't start"); a.shot("full")
def songday(r):  # the daily quiz: a refresh keeps your place, one try a day, a friend gets the same songs
    a = Tab(r, "a", PHONE); a.go("songs"); a.shot("home"); a.js("await T.tap('yMarsss');await T.tap('Play daily quiz');await T.until('Start')"); a.shot("ready"); a.js("await T.tap('Start');T.mode='normal';await T.until(()=>T.log.filter(x=>x==='answer').length>=3)")
    a.go("songday-yMarsss"); r.watch([a], ("results",)); get = "const m=JSON.parse(localStorage.getItem('club:rooms/SONGDAY-%s')).meta;return JSON.stringify([m.qs,m.round,m.phase])"
    one = a.js(get % "yMarsss"); a.go("songday-yMarsss"); again = a.js(get % "yMarsss")
    if one != again or a.js("return T.phase()") != "results": r.errors.append(("a", "a finished daily quiz could be played again"))
    a.js("sessionStorage.t_log='[]';T.log.length=0;T.mode='off'"); a.go("songday-sgout"); a.js("await T.tap('Start')")
    if json.loads(a.js(get % "sgout"))[0] != json.loads(one)[0]: r.errors.append(("a", "two people got different songs"))
    a.js("T.mode='normal'"); r.watch([a], ("results",)); a.go("songs"); n = a.js("await T.until(()=>document.querySelectorAll('.ranking .points').length);return document.querySelectorAll('.ranking .points').length"); a.shot("ranking")
    if n != 2: r.errors.append(("a", f"the ranking shows {n} scores, not 2"))
def quiz(r):  # the rules, in thousands of games: one right answer, no repeats, settings respected, fair cards and rules
    t = Tab(r); t.go("songs"); out = t.js((ROOT / "tools/test/quiz.js").read_text("utf-8"), timeout=220); r.info = out["info"]
    for e in out["bad"]: r.errors.append(("", e))
def mix(part):  # the playlist draft's rules and formula: nobody ends up empty, and no way of spending wins by itself
    def f(r):
        t = Tab(r); t.go("songs"); out = t.js(f"const mixPart={part};" + (ROOT / "tools/test/mix.js").read_text("utf-8"), timeout=220); r.info = out["info"]
        for e in out["bad"]: r.errors.append(("", e))
    return f
def saved(r, tabs, n, kind):  # every player with a list leaves one record, a refresh adds none, and nothing else in the Gallery shows it
    a = tabs[0]; a.js(f"await T.until(()=>Object.keys(JSON.parse(localStorage['club:gallery']||'{{}}')).filter(k=>k.startsWith('song-')).length>={n},6000).catch(()=>{{}})")
    a.do("Page.reload"); time.sleep(2)
    for e in json.loads(a.js(ROOM + """const g=Object.entries(JSON.parse(localStorage['club:gallery']||'{}')).filter(([k])=>k.startsWith('song-')),v=g.map(x=>x[1]),bad=[],same=(a,b,t)=>a===b||bad.push(`saved results: ${t} is ${a}, should be ${b}`);
      same(g.length,%d,'how many');same(new Set(v.map(x=>x.by)).size,g.length,'how many people');same(v.every(x=>x.kind==='%s'&&x.game===s.meta.seed&&x.n===Object.keys(s.players).length),true,'the kind of game');same(v.filter(x=>x.place===1).length>0,true,'a winner');
      if(s.meta.final)for(const x of v){const u=Object.keys(s.players).find(u=>s.players[u].list===x.by),f=s.meta.final[u];same(x.total,f.total,x.by+' total');same(+Object.values(x.rows).reduce((a,b)=>a+b,0).toFixed(1),+f.total.toFixed(1),x.by+' parts');const threw=Object.values(s.meta.qs).reduce((a,q,r)=>a+(q.z==='potato'?Object.values(s.lots?.[r]?.bids||{}).slice(0,+s.lots[r].sold?.n||0).filter(b=>b.uid===u).reduce((n,b)=>n+b.c,0):0),0);same(x.left,100-threw-x.songs.reduce((a,y)=>a+y.c,0),x.by+' money')}
      else for(const x of v)same(Object.values(x.kinds).reduce((a,y)=>a+y[0],0),x.right,x.by+' right answers');
      return JSON.stringify(bad)""" % (n, kind))): r.errors.append(("a", e))
    a.go("gallery"); a.js("await T.until(()=>/Gallery/.test(document.querySelector('#app').innerText))"); r.errors += [("a", "a song game shows up in the Gallery")] if a.js("return /undefined|NaN/.test(document.querySelector('#app').innerText)||document.querySelectorAll('#app .poster,#app .board').length>0") else []


SEED = """const {DB}=await import('/js/core.js'),Q=await import('/js/quiz.js');await (await import('/js/core.js')).loadRest();const ids=DB.songs.slice(0,60).map(Q.sid),ra={};DB.people.forEach((p,k)=>ra[p.user]=Object.fromEntries(ids.map((id,i)=>[id,1+(i*(k+3)+k*2)%10])));localStorage['club:ratings']=JSON.stringify(ra);"""
def person(part):
    who = ("yMarsss", "sgout", "JomDom")[part]
    def f(r):  # Stats: every tab, with and without ratings, then a rating and a finished game arriving while it's open
        for seat, size, calm, full in (("a", DESK, False, True), ("b", PHONE, False, True), ("c", DESK, True, False)):
            t = Tab(r, seat, size, calm, speed=1); err = lambda ok, what: ok or r.errors.append((seat, what)); t.go("draft"); t.js("localStorage.removeItem('club:gallery')")
            if full: t.js(SEED)
            else: t.js("localStorage.removeItem('club:ratings')")
            for tab in ("anime", "songs", "games"):
                t.go(f"stats-{who}-{tab}"); t.js("await T.until(()=>T.$('.stat')&&!/Loading songs/.test(T.$('.stat').innerText));for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await T.W(90)}for(let i=0;i<80&&T.$$('.pn:not([hidden])').length<%d;i++)await T.W(100);await T.W(300)" % (5 if full or tab != "songs" else 1))
                x = json.loads(t.js("""const s=T.$('.stat');return JSON.stringify({bad:(s.innerText.match(/undefined|NaN|Infinity|\\[object/)||[''])[0],wide:document.documentElement.scrollWidth-innerWidth,n:T.$$('.pn:not([hidden])').length,name:T.$('.hero-c h1').innerText,hand:T.$$('.hand .lot').length,empty:T.$$('.pn:not([hidden]) .pn-b').filter(b=>!b.children.length).length,moves:document.getAnimations().length,tab:T.$('[role=tab][aria-selected=true]').innerText})"""))
                err(not x["bad"], f"{tab}: the page says {x['bad']}"); err(x["wide"] <= 0, f"{tab}: wider than the screen"); err(x["n"] >= (5 if full or tab != "songs" else 1), f"{tab}: only {x['n']} panels"); err(x["name"] == who and x["hand"] == 5, f"{tab}: the player card is wrong"); err(not x["empty"], f"{tab}: an empty panel"); err(x["tab"].lower() == tab, f"opened {x['tab']} instead of {tab}"); err(not calm or not x["moves"], "something moves with reduced motion")
                t.js("scrollTo(0,0)"); t.shot("stats-" + tab)
            # The numbers on the page against a plain count
            for e in json.loads(t.js("""const {DB,loadLive}=await import('/js/core.js');await loadLive();let was='';for(let i=0;i<20;i++){const now=T.$$('.hero-n b').map(b=>b.innerText).join();if(now===was)break;was=now;await testReal(400)}/* the numbers count up first */const p=DB.live.find(x=>x.user==='%s'),H=await(await fetch('data/history.json')).json(),bad=[],n=[...T.$$('.hero-n b')].map(b=>+b.innerText.replace(/,/g,'')),is=(a,b,t)=>Math.abs(a-b)<.06||bad.push(`${t}: the page says ${a}, it should be ${b}`);
              const sc=p.rows.filter(r=>r.score).map(r=>r.score);is(n[1],p.rows.filter(r=>r.status===2).length,'finished');is(n[2],sc.reduce((a,b)=>a+b,0)/sc.length,'average');is(n[4],H.filter(x=>x.by===p.user&&x.place===1).length,'wins');return JSON.stringify(bad)""" % who)): err(False, e)
            if not full: continue
            # Live: a song gets a rating and a game ends. The page changes in place.
            t.go(f"stats-{who}-songs"); t.js("await T.until(()=>T.$$('.scores b').length);scrollTo(0,700);await T.W(2200)")
            x = json.loads(t.js("""const y=scrollY,root=T.$('.stat'),n=+T.$$('.hero-n b')[3].innerText,l=JSON.parse(localStorage['club:ratings']),{DB}=await import('/js/core.js'),Q=await import('/js/quiz.js');const b=await(await import('/js/room.js')).backend(false);
              await b.put({['ratings/%s/'+Q.sid(DB.songs[200])]:10});await T.W(1500);const o={n,now:+T.$$('.hero-n b')[3].innerText,same:root===T.$('.stat'),y:scrollY-y,won:+T.$$('.hero-n b')[4].innerText};
              await b.put({'gallery/song-TEST-zz_me':{theme:'song',by:'%s',at:Date.now(),game:'zz',kind:'quiz',n:2,place:1,with:['Bo'],total:900,of:10,right:9,kinds:{anime:[9,10]}}});await T.W(1500);o.won2=+T.$$('.hero-n b')[4].innerText;return JSON.stringify(o)""" % (who, who)))
            err(x["now"] == x["n"] + 1, "a new rating doesn't show up"); err(x["same"] and abs(x["y"]) < 3, "the page jumps when a rating arrives"); err(x["won2"] == x["won"] + 1, "a finished game doesn't show up")
            # Songs they'd like: ten unrated songs. Only they can rate them, and the list stays where it is.
            t.go("draft"); t.js("localStorage['club-list']=JSON.stringify('%s')" % who); t.go(f"stats-{who}-songs"); t.js("await T.until(()=>T.$('.like .nums'))")
            x = json.loads(t.js("""const names=()=>T.$$('.like-t b').map(e=>e.innerText),was=names(),n=+T.$$('.hero-n b')[3].innerText;T.$$('.like')[1].querySelectorAll('.nums button')[2].click();await T.W(1500);const o={n:was.length,dup:new Set(was).size,stay:names().join()===was.join(),real:T.$$('.like')[1].querySelector('.real b')?.innerText,saved:JSON.parse(localStorage['club:ratings'])['%s'],guess:[...T.$$('.like-n:not(.real) b')].map(b=>+b.innerText)};o.saved=Object.keys(o.saved).length;T.$('.likes+.more').click();await T.W(300);o.again=names().filter(x=>was.includes(x)).length;return JSON.stringify(o)""" % who))
            err(x["n"] == 10 and x["stay"] and x["real"] == "3" and x["again"] == 0 and all(1 <= g <= 10 for g in x["guess"]) and x["guess"] == sorted(x["guess"], reverse=True), f"songs they'd like: {x}")
            other = "sgout" if who != "sgout" else "JomDom"; t.go(f"stats-{other}-songs"); err(t.js("await T.until(()=>T.$('.like'));return !T.$('.like .nums')"), "can rate songs for somebody else")
            # Turning a card, filtering by a genre, a song that plays, another player
            t.go("stats-" + who); t.js("T.$('.hand .flip').click();await T.W(800)"); err(t.js("return !!T.$('.hand .behind')||!!T.$('dialog[open]')"), "a card doesn't turn over")
            t.js("T.$('dialog[open] button')?.click();T.$('.wheel').scrollIntoView({block:'center'});await T.until(()=>T.$('.wheel.on'));const w=T.$('.wheel svg');w.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await T.until(()=>!T.$('.filter').hidden,6000)"); err(t.js("return T.$$('.dot-s.dim').length>5"), "the genre doesn't filter the dots"); t.shot("filter")
            t.js("T.$$('.dots').at(0).scrollIntoView({block:'center'});await T.W(1500)"); t.shot("years"); t.js("T.$('.filter button').click();await T.W(300)"); err(t.js("return T.$('.filter').hidden&&!T.$$('.dot-s.dim').length"), "the filter doesn't clear")
            other = [w for w in ("yMarsss", "sgout", "JomDom") if w != who][0]; t.js(f"T.$$('.who-t button').find(b=>b.innerText==='{other}').click();await T.W(900)"); err(t.js("return T.$('.hero-c h1').innerText+location.hash") == f"{other}#stats-{other}", "switching player doesn't work")
        r.errors = [e for e in r.errors if "deezer" not in str(e)]
    return f


def compare(part):
    def f(r):  # Compare: everyone and each pair, every tab, with and without ratings, then dragging, tapping, sorting and a rating arriving while it's open
        seat, size, calm, full = (("a", DESK, False, True), ("b", PHONE, False, True), ("c", DESK, True, False))[part]
        t = Tab(r, seat, size, calm, speed=1); err = lambda ok, what: ok or r.errors.append((seat, what)); t.go("draft"); t.js("localStorage.removeItem('club:gallery');localStorage.removeItem('club:ratings')")
        if full: t.js(SEED)
        U = ("yMarsss", "sgout", "JomDom"); pairs = [(U[0], U[1]), (U[0], U[2]), (U[1], U[2])]; who = [None, *pairs] if part == 0 else [None, pairs[part - 1]]
        for tab in ("shows", "songs", "games"):
            for p in who:
                at = f"{tab}{'-' + '--'.join(p) if p else ''}"; t.go("compare-" + at); t.js("await T.until(()=>T.$('.compare')&&!/Loading songs/.test(T.$('.compare').innerText));for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await T.W(90)}for(let i=0;i<80&&T.$$('.pn:not([hidden])').length<%d;i++)await T.W(100);await T.W(1000)" % (3 if full or tab != "songs" else 1))
                x = json.loads(t.js("""const s=T.$('.compare'),st=document.createElement('style');st.textContent='.ln-track span{transition:none!important}';document.head.append(st);return JSON.stringify({bad:(s.innerText.match(/undefined|NaN|Infinity|\\[object/)||[''])[0],wide:document.documentElement.scrollWidth-innerWidth,n:T.$$('.pn:not([hidden])').length,empty:T.$$('.pn:not([hidden]) .pn-b').filter(b=>!b.children.length).length,moves:document.getAnimations().length,off:T.$$('.mn.off').length,tab:T.$('[role=tab][aria-selected=true]').innerText,over:T.$$('.ln').filter(e=>(e.classList.add('on'),e.offsetParent)).filter(e=>{const l=[...e.querySelectorAll('.ln-track span')].map(m=>m.getBoundingClientRect()).sort((a,b)=>a.left-b.left);return l.some((b,i)=>i&&b.left<l[i-1].right-8)}).length})"""))
                err(not x["bad"], f"{at}: the page says {x['bad']}"); err(x["wide"] <= 0, f"{at}: wider than the screen"); err(x["n"] >= (3 if full or tab != "songs" else 1), f"{at}: only {x['n']} panels"); err(not x["empty"], f"{at}: an empty panel"); err(x["tab"].lower() == tab, f"{at}: opened {x['tab']}"); err(x["off"] == (1 if p else 0), f"{at}: the wrong people are in front"); err(not calm or not x["moves"], f"{at}: something moves with reduced motion"); err(not x["over"], f"{at}: {x['over']} lines have marks on top of each other")
                t.js("scrollTo(0,0)"); t.shot("compare-" + at)
        # The numbers against a plain count
        t.go("compare"); t.js("await T.until(()=>T.$$('.ml').length===3);await T.W(1300)")
        for e in json.loads(t.js("""const {DB}=await import('/js/core.js'),H=await(await fetch('data/history.json')).json(),bad=[],is=(a,b,t)=>a===b||bad.push(`${t}: the page says ${a}, it should be ${b}`),P=DB.live,done=P.map(p=>new Set(p.rows.filter(r=>r.status===2).map(r=>r.a.id)));
          const part=k=>+T.$$('.vn').find(e=>e.dataset.k===k)?.querySelector('text').textContent;is(part(P.map(p=>p.user).join('+')),[...done[0]].filter(i=>done[1].has(i)&&done[2].has(i)).length,'seen by all');is(part(P[0].user),[...done[0]].filter(i=>!done[1].has(i)&&!done[2].has(i)).length,'seen by one');
          const m=(a,b)=>{const y=new Map(b.rows.filter(r=>r.score).map(r=>[r.a.id,r.score])),l=a.rows.filter(r=>r.score&&y.has(r.a.id)).map(r=>[r.score,y.get(r.a.id)]),n=l.length,s=f=>l.reduce((t,x)=>t+f(x),0),X=s(x=>x[0]),Y=s(x=>x[1]);return Math.round(100*(n*s(x=>x[0]*x[1])-X*Y)/Math.sqrt((n*s(x=>x[0]**2)-X*X)*(n*s(x=>x[1]**2)-Y*Y)))+'%'};
          const say=(a,b)=>T.$$('.ml').find(e=>e.getAttribute('aria-label').startsWith(a.user+' and '+b.user))?.innerText;for(const [i,j] of [[0,1],[0,2],[1,2]])is(say(P[i],P[j]),m(P[i],P[j]),P[i].user+' and '+P[j].user);
          T.$$('.tabs button')[2].click();await T.W(1500);const g={};for(const x of H)(g[x.game]??={})[x.by]=x;const over=(a,b)=>Object.values(g).filter(x=>x[a]&&x[b]&&x[a].place<x[b].place).length;const rows=T.$('.tugs').querySelectorAll('.tug');[[0,1],[0,2],[1,2]].forEach(([i,j],k)=>{const s=rows[k].querySelectorAll('strong');is(+s[0].innerText,over(P[i].user,P[j].user),'games '+P[i].user);is(+s[1].innerText,over(P[j].user,P[i].user),'games '+P[j].user)});return JSON.stringify(bad)""")): err(False, e)
        # Two taps make a pair, a third goes back. A drag is not a tap, and the circle comes back.
        t.go("compare"); t.js("await T.until(()=>T.$$('.ml').length===3);await T.W(1300)"); x = t.js("""const m=T.$$('.mn'),at=e=>{const b=e.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2]},go=(e,k,x,y)=>e.dispatchEvent(new PointerEvent(k,{pointerId:1,clientX:x,clientY:y,bubbles:true,button:0})),a=at(m[1]);m[1].setPointerCapture=()=>{};go(m[1],'pointerdown',...a);go(m[1],'pointermove',a[0]-60,a[1]-30);await T.W(300);const b=at(m[1]);go(m[1],'pointerup',a[0]-60,a[1]-30);m[1].click();await T.W(400);for(let i=0;i<56&&Math.hypot(at(m[1])[0]-a[0],at(m[1])[1]-a[1])>=4;i++)await T.W(100);const c=at(m[1]),still=location.hash;m[0].click();await T.W(100);m[2].click();await T.W(400);const pair=location.hash;m[0].click();await T.W(400);return[Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-a[0],c[1]-a[1]),still,pair,location.hash]""")
        err(x[0] > 20, f"a circle can't be dragged: {x}"); err(x[1] < 4, f"a dragged circle doesn't come back: {x}"); err(x[2] == "#compare" and x[3] == "#compare-yMarsss--JomDom" and x[4] == "#compare", f"tapping the circles is wrong: {x[2:]}")
        t.go("versus-yMarsss--sgout"); err(t.js("await T.until(()=>T.$('.compare'));return location.hash") == "#compare-yMarsss--sgout", "an old Versus link doesn't work")
        err(t.js("await T.until(()=>T.$('.vn'));T.$('.vn').dispatchEvent(new MouseEvent('click',{bubbles:true}));await T.W(300);return /^Only yMarsss/.test(T.$('.tray-h').innerText)&&T.$$('.vn.sel').length===1"), "tapping the overlap does nothing")
        if full:
            t.go("compare-songs"); t.js("await T.until(()=>T.$$('.rk').length===10)")
            x = json.loads(t.js("""const o={},v=()=>T.$$('.rk>strong').map(e=>+e.innerText),tap=async s=>{T.$$('.wrap-p button').find(b=>b.innerText===s).click();await T.W(900)};o.best=v();T.$('.pn .more').click();await T.W(300);o.all=T.$$('.rk').length;await tap('Worst');o.worst=v();await tap('Biggest fights');o.fights=v();await tap('sgout');o.sgout=v();T.$('.rank').scrollIntoView({behavior:'instant'});await T.W(200);
              const root=T.$('.compare'),y=scrollY,{DB}=await import('/js/core.js'),Q=await import('/js/quiz.js'),b=await(await import('/js/room.js')).backend(false),n=+T.$('.hero-n b').innerText,id=Q.sid(DB.songs[200]);await b.put({['ratings/yMarsss/'+id]:10,['ratings/sgout/'+id]:10,['ratings/JomDom/'+id]:10});await T.W(1700);for(let i=0;i<63&&+T.$('.hero-n b').innerText===n;i++)await T.W(100);o.live=[+T.$('.hero-n b').innerText-n,root===T.$('.compare'),scrollY-y];return JSON.stringify(o)"""))
            down = lambda l: l == sorted(l, reverse=True); err(down(x["best"]) and down(x["fights"]) and down(x["sgout"]) and down(x["worst"][::-1]), f"the chart is in the wrong order: {x}"); err(x["all"] > 40 and len(x["worst"]) == 20, f"the chart has {x['all']} and {len(x['worst'])} songs"); err(x["live"][0] == 1 and x["live"][1] and abs(x["live"][2]) < 3, f"a new rating doesn't show up in place: {x['live']}"); t.shot("chart")
        # Two people, and four: every panel still works
        x = t.js("""const {DB}=await import('/js/core.js'),C=await import('/js/compare.js'),all=DB.live,bad=[];location.hash='#draft';await T.W(300);for(const l of [all.slice(0,2),[...all,{...all[0],user:'Fourth',color:'#ff9be0',rows:all[1].rows}]])for(const tab of ['shows','songs','games']){DB.live=l;const p=C.comparePage(tab);T.$('#app').replaceChildren(...p.nodes);await T.W(700);if(T.$$('.mn').length!==l.length||T.$$('.pn:not([hidden])').length<1||/undefined|NaN/.test(T.$('.compare').innerText))bad.push(tab+' with '+l.length);p.stop()}DB.live=all;return bad.join()"""); err(not x, f"breaks for {x}")
        r.errors = [e for e in r.errors if "deezer" not in str(e)]
    return f


def fresh(r):  # today's lists reach the Stats pages, also with a show the games don't have, and never the games
    t = Tab(r, "", DESK); t.go("stats-sgout")
    for e in json.loads(t.js("""const C=await import(T.src?.('core')||[...document.querySelectorAll('link[rel=modulepreload]')].map(l=>l.href).find(h=>h.includes('/js/core.js'))),bad=[];await C.loadLive();
      if(!C.DB.live)bad.push('the daily lists did not load');else{const f=await(await fetch('data/live.json')).json();for(const p of f.people){const q=C.DB.live.find(x=>x.user===p.user);if(q.rows.length!==p.list.length)bad.push(p.user+' is missing shows');if(q.rows.some(r=>!r.a.t||!r.a.id))bad.push(p.user+' has a show without a name')}
        if(C.DB.people===C.DB.live)bad.push('the games use the daily lists')}
      if(!document.getElementById('updated').innerText.includes(C.DB.updated))bad.push('the date is wrong');return JSON.stringify(bad)""")): r.errors.append(("", e))
    t.do("Network.enable"); t.do("Network.setBlockedURLs", urls=["*live.json*"]); t.go("stats-JomDom"); t.do("Page.reload"); time.sleep(1.5)
    if "JomDom" not in t.js("return document.querySelector('#app').innerText"): r.errors.append(("", "Stats is empty when the daily lists don't load"))
    r.errors = [e for e in r.errors if "live.json" not in str(e) and "ERR_BLOCKED" not in str(e)]


KINDS = dict(three=(["drop", "flip"], "{swap:0,bounty:1}"), two=(["flip", "power", "potato"], "{swap:0,bounty:0}"), none=(["drop", "doors", "blind"], "{swap:0,bounty:0}"), leave=(["flip", "potato"], "{swap:1,bounty:0}"), lazy=(["drop", "flip", "blind"], "{swap:0,bounty:0}"))
SHOWN = """const C=await import('/js/clips.js'),X=await import('/js/mix.js'),k=Object.keys(localStorage).find(k=>k.startsWith('club:rooms/'));let s;const read=()=>s=JSON.parse(localStorage[k]);read();"""
def songmix(how):
    def f(r):  # a whole playlist draft. three: one player's clips blocked. two: a refresh in the fight. leave: the host closes the page. none: nobody bids. lazy: nobody answers the potato or a secret price, and someone leaves in the middle
        n = 2 if how in ("two", "none") else 3
        tabs = [Tab(r, "a", DESK), Tab(r, "b", PHONE), Tab(r, "c", PHONE, how == "leave", block=("*deezer*", "*itunes*") if how == "three" else ())][:n]; a, b = tabs[:2]; a.go("songs")
        a.js("await T.tap('Start a playlist draft');await T.until(()=>/^#room-/.test(location.hash));await T.tap('yMarsss')"); code = a.js("return location.hash.slice(6)")
        for t, who in zip(tabs[1:], ("sgout", "JomDom")): t.go("room-" + code); t.js(f"await T.tap('{who}');await T.until(()=>T.$('.board')?.innerText.includes('{who}'))")
        a.js("await T.until(()=>T.$$('.board .name,.board p,.board li,.board>*').length>=%d&&/%s/.test(T.$('.board').innerText));T.$('.custom').open=true;await T.W(200)" % (n, "JomDom" if n == 3 else "sgout")); a.shot("settings"); a.js("const W=await import('/js/twists.js');W.ODDS.splice(0,3,0,0,1);W.POOL.splice(0,9,...%s);Object.assign(W.RARE,%s);await T.tap('Start')" % KINDS[how])  # always three surprises here, and between them these games have all nine
        # The rules first: nothing starts before the last one is ready
        for t in tabs: t.js("await T.until(()=>T.$('.how-foot .go'))")
        [t.shot("rules") for t in tabs[:2]]; b.js("T.$('.how-foot .go').click();await testReal(900)")
        if not a.js("return !!T.$('.how-foot .go')&&T.$$('.how-who .on').length===1"): r.errors.append(("a", "the draft started before everyone was ready, or doesn't show who is"))
        for t in tabs: t.js(f"T.mode='{dict(none='low', lazy='lazy').get(how, 'normal')}'")
        rest = tabs; end = "/^mix-(fight|crown)|results/.test(T.phase())"
        if how == "leave": b.js("await T.until(()=>T.log.filter(x=>x==='bid').length>=2,60000)"); a.go("stats"); rest = tabs[1:]
        if how == "lazy": b.js("await T.until(()=>/^mix-(sold|bid|enter)/.test(T.phase())&&T.log.filter(x=>x==='bid').length>=4,300000)"); tabs[2].go("stats"); rest = tabs[:2]
        if how in ("two", "none"):  # in the fight: a refresh lands in the same place, and it goes on when the host closes the page
            b.js(f"await T.until(()=>{end},300000)")
            if how == "two":  # the right song plays, from the right moment, and it's the same one after a refresh
                w = json.loads(b.js(SHOWN + """const bad=[],B=await import('/js/brawl.js');let seen=0;for(let i=0;i<100&&s.meta.phase==='fight';i++){await testReal(100);read();const f=C.flowing(),x=X.fight(s.meta,s.players,s.lots);if(!f||s.meta.phase!=='fight'||Date.now()-s.meta.roundAt<3000)continue;seen++;const t=Date.now()-s.meta.roundAt-x.intro,l=B.script(x).l,at=l.find(y=>t<y.at+y.len)||l.at(-1),ko=l.findLast(y=>y.k==='ko'&&y.at<=t);if((!ko||t-ko.at>700)&&!at.on.some(o=>o.s.s===f.id))bad.push('the fight plays '+f.id+', which is not fighting')}return JSON.stringify([seen,[...new Set(bad)]])""", timeout=60))
                for e in w[1][:3]: r.errors.append(("b", e))
                b.go("room-" + code); b.js(f"await T.until(()=>{end},9000)")
            else: a.go("stats"); rest = [b]
        r.watch(rest, ("results",), limit=320, stuck=16); [t.js("await testReal(900)") for t in rest]; [t.shot("end") for t in rest]
        out = json.loads(b.js(ROOM + """const X=await import('/js/mix.js'),W=await import('/js/twists.js'),l=X.rankMix(s.meta,s.players,s.lots),t=X.tableOf(s.meta,s.lots),shown=[...document.querySelectorAll('.ballot .ballot-top h2')].map(x=>x.innerText),qs=Object.values(s.meta.qs);
          const bad=[];if(shown.join()!==l.l.map(x=>x.p.name).join())bad.push('the page shows '+shown+' but the order is '+l.l.map(x=>x.p.name));if(Object.values(t.money).some(m=>m<0))bad.push('someone overspent');const none=%s;const again=X.scoreAll(s.meta,s.players,s.lots);
          for(const x of l.l){const n=x.songs.length;if(!none&&!n)bad.push('an empty team');if(none&&(n!==1||x.left!==100))bad.push('nobody bid, so everyone should have the one free song');if(n>X.OWN)bad.push('too many songs');
            if(Math.abs(again[x.uid].total-x.total)>.01||again[x.uid].fight!==x.fight)bad.push('the saved result is not what the songs give')}
          
          const z=qs.filter((q,r)=>q.z&&r<W.heardIn(s.meta)).map(q=>q.z);if(z.length>3)bad.push('too many surprise rounds');
          if(!document.querySelector('h1').innerText.startsWith(l.l[0].p.name))bad.push('wrong winner in the title');
          return JSON.stringify([bad,l.l.map(x=>x.p.name+' '+x.songs.length+' songs $'+(100-x.left)+' '+x.total).join(', ')+'; '+z.join(', ')])""" % ("true" if how == "none" else "false")))
        heard = json.loads(b.js(ROOM + "const h=(JSON.parse(localStorage['club-heard']||'{}').t||'').split('|').at(-1).split(',').sort(),W=await import('/js/twists.js'),l=s.meta.qs.slice(0,W.heardIn(s.meta)).map(q=>q.s).sort();return JSON.stringify(h.join()===l.join()?[]:['the draft remembers '+h.length+' songs of '+l.length])")); out[0] += heard
        r.info = out[1] + (f", heard the fight {w[0]} times" if how == "two" else "")
        for e in out[0]: r.errors.append(("b", e))
        titles = {t.js("return T.$('h1').innerText") for t in rest}
        if len(titles) > 1: r.errors.append(("", f"screens disagree on the winner: {titles}"))
        if how in ("three", "two"): saved(r, rest, n, "mix")
    return f
def drawn(r):  # the drawn scenes: every one paints something that moves, the same on every screen, on wide and tall screens, and holds still with reduced motion
    def one(x):
        seat, size, calm = x
        t = Tab(r, seat, size, calm, speed=1); t.go("stats")
        for e in json.loads(t.js("""await import('/js/stories.js');const S=await import('/js/scenes.js'),A=await import('/js/moments.js'),bad=[],w=innerWidth>700?480:240,h=innerWidth>700?270:420,pix=(o)=>{const c=S.still(w,h,{title:'A title',names:['yMarsss','sgout'],maker:'sgout',...o});return c.getContext('2d').getImageData(0,0,w,h).data},diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++;return n/(w*h)};
          for(const idea of Object.keys(A.IDEAS))for(const slot of ['op',...A.IDEAS[idea][1].map(m=>m[0]),'ed']){const own=S.hasScenes(idea);for(const v of own?[0,1,2,3,5,7]:[0]){const at=idea+' '+slot+' '+v;try{const a=pix({idea,slot,v,t:4}),b=pix({idea,slot,v,t:4}),c=pix({idea,slot,v,t:7.3}),e=pix({idea,slot,v,t:0});pix({idea,slot,v,t:17});if(diff(a,b)>0)bad.push(at+' is different every time');if(diff(a,c)<.003)bad.push(at+' stands still');let lo=765,hi=0;for(let k=0;k<e.length;k+=400){const x=e[k]+e[k+1]+e[k+2];lo=Math.min(lo,x);hi=Math.max(hi,x)}if(hi-lo<60)bad.push(at+' starts empty')}catch(x){bad.push(at+': '+x.message)}}
            if(own&&!['op','ed'].includes(slot)&&diff(pix({idea,slot,v:0,t:4}),pix({idea,slot,v:1,t:4}))<.3)bad.push(idea+' '+slot+' has the same scene twice')}
          const ui={},d=document.createElement('div');d.style='position:fixed;inset:0';document.body.append(d);let time=1000;const x=S.sceneOf(ui,{idea:'romance',slot:'meet',seed:'q',from:0,now:()=>time,pulse:()=>.5,title:'x',names:['a'],maker:'a'});x.style='width:100%%;height:100%%';d.append(x);await testReal(400);const g=()=>x.getContext('2d').getImageData(0,0,x.width,x.height).data,p=g();time=5000;await testReal(400);let moved=0;const q=g();for(let i=0;i<p.length;i+=40)if(Math.abs(p[i]-q[i])>12)moved++;if((moved>50)===%s)bad.push(moved>50?'moves with reduced motion':'the canvas on the page stands still');return JSON.stringify(bad)""" % ("true" if calm else "false"), timeout=120)): r.errors.append((seat, e))
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, (("a", DESK, False), ("b", PHONE, False), ("c", PHONE, True))))
def films(r):  # the reveal entrances, frame by frame: the same on every screen, nothing gives the name away before the drop, and all of it is said after
    def one(x):
        seat, size = x; t = Tab(r, seat, size, speed=1); t.go("stats")
        for e in json.loads(t.js("""const R=await import('/js/reveals.js'),V=await import('/js/reveal.js'),bad=[],W=innerWidth,H=innerHeight,info={song:'SONGNAME',by:'SINGERS',title:'SHOWNAME',names:['yMarsss','sgout','JomDom'],line:'WHO LOVES IT',col:'#ff4dd2',on:'#0b0714'};await document.fonts.load('800 60px Unbounded');
          const P=CanvasRenderingContext2D.prototype,text=P.fillText,draw=P.drawImage;let said=[],pics=new Set();const near={};
          for(const [k,f] of Object.entries(R.REVEALS)){await R.loaded(f.art);for(const n of f.art)if(!V.picture(n).naturalWidth)bad.push(k+': picture '+n+' is missing');for(const n of f.art)near[n]=V.picture(n);const logo=near[f.art.find(n=>/logo/.test(n))];
            P.fillText=function(s,...a){const m=this.getTransform(),w=this.measureText(s).width*m.a;said.push([s,m.e+a[0]*m.a,w,this.textAlign]);return text.call(this,s,...a)};P.drawImage=function(i,...a){if(i===logo)pics.add('logo');return draw.call(this,i,...a)};
            const shot=(t,x=info)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});said=[];pics.clear();f.draw(V.tools(g,W,H),t,t-f.hit,x);return g.getImageData(0,0,W,H).data},off=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=40)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++;return n/(a.length/40)};
            for(let t=.3;t<f.len;t+=t>f.hit-.6&&t<f.hit+1?.1:.7){try{shot(t)}catch(e){bad.push(k+' at '+t.toFixed(1)+': '+e.message);break}if(t<f.hit&&(pics.has('logo')||said.some(x=>/SONGNAME|SINGERS|SHOWNAME|WHO LOVES/.test(x[0]))))bad.push(k+' gives it away at '+t.toFixed(1))}
            shot(f.hit-.2);const quiet=shot(f.hit-.2);let light=0;for(let i=0;i<quiet.length;i+=40)light+=quiet[i]+quiet[i+1]+quiet[i+2];if(light/(quiet.length/40)>70)bad.push(k+' is not dark in the silence');if(off(quiet,shot(f.hit+.12))<.3)bad.push(k+': the drop hardly changes the picture');
            const a=shot(f.still);for(const w of['SONGNAME','SINGERS','WHO LOVES IT'])if(!said.some(x=>x[0]===w))bad.push(k+' never says '+w);if(!pics.has('logo'))bad.push(k+' has no logo at the end');for(const [s,x,w,al] of said)if(al==='left'&&(x<0||x+w>W+1))bad.push(k+': '+s+' runs off the screen');
            shot(f.still,{...info,song:'An extremely long name for a song that nobody can read',line:'yMarsss, sgout and JomDom gave it 10/10 on average'});for(const [s,x,w,al] of said)if(al==='left'&&(x<0||x+w>W+1))bad.push(k+': a long name runs off the screen');shot(f.still,{...info,tens:info.names});shot(3,{...info,names:[]});
            if(Math.random()<2&&off(shot(12),shot(12))>.02)bad.push(k+' is different every time');if(off(shot(11),shot(13.6))<.02)bad.push(k+' stands still');P.fillText=text;P.drawImage=draw}
          return JSON.stringify(bad)""", timeout=200)): r.errors.append((seat, e))
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, (("a", DESK), ("b", PHONE), ("c", (1280, 560)))))
    t = Tab(r, "d"); t.go("stats")  # only a show's best song gets its film: the group's favorite, or the most popular one
    for e in json.loads(t.js("""const X=await import('/js/mix.js'),Q=await import('/js/quiz.js'),{DB,loadRest}=await import('/js/core.js');await loadRest();const bad=[],[a,b,c]=DB.people.map(p=>p.user),kk='d1143848452',ao='a1692289314',eq=(x,y,m)=>x===y||bad.push(m+': '+x),top=t=>X.topSong('jujutsu',t);
      eq(top({}),ao,'nobody rated, so the most popular');eq(top({[a]:{[kk]:4}}),kk,'the only rated one');eq(top({[a]:{[kk]:10},[b]:{[kk]:7,[ao]:9},[c]:{[ao]:9}}),ao,'the highest average');eq(top({[a]:{[kk]:9,[ao]:9},[b]:{[kk]:9}}),kk,'rated by more people');
      const o='d3024903811',t2='d3017892051',dn=t=>X.topSong('dan',t);eq(dn({}),o,'made for this song');eq(dn({[a]:{[t2]:9}}),o,'still nobody rated it');eq(dn({[a]:{[t2]:9,[o]:6}}),t2,'rated, so the best one');eq(dn({[a]:{[t2]:6},[b]:{[o]:9}}),o,'rated the best');
      const players=DB.people.map((p,i)=>({uid:'u'+i,name:p.user,list:p.user})),cfg={...Q.BASE,...Q.PRESETS.mix[2]},taste={[a]:{[kk]:10},[b]:{[kk]:9},[c]:{[kk]:9}};let n=0;for(let i=0;i<150;i++)for(const q of X.buildMix(players,cfg,'film'+i,taste).qs){const id=Q.songOf(q.s).id;if(q.f){n++;if(!X.topSongs(q.f,taste).includes(q.s)||q.z&&q.z!=='doors')bad.push('a film for '+Q.songOf(q.s).n)}else if(q.s===kk&&q.e&&!q.z&&!['rust','split'].includes(q.e))bad.push('no film for the best song')}if(!n)bad.push('no films in 150 drafts');
      const bb='d121134202',si='d976040302',hk='d1100592452',nt={[a]:{[bb]:10,[si]:9,[hk]:7},[b]:{[bb]:9,[si]:9,[hk]:7}},all=()=>true;eq(X.topSongs('naruto',nt,all).sort().join(),[bb,si].sort().join(),'the loved ones');eq(X.topSongs('naruto',nt,()=>false).join(),bb,'without a cut only the best one');eq(X.topSongs('naruto',{[a]:{[bb]:10,[si]:9}},all).join(),bb,'one person is not enough');
      const got={};for(let i=0;i<150;i++){const f=X.buildMix(players,cfg,'two'+i,nt,undefined,all).qs.filter(q=>q.f==='naruto');if(f.length>1)bad.push('two films of one show in a game');for(const q of f)got[q.s]=(got[q.s]||0)+1}if(!(got[bb]&&got[si])||got[hk])bad.push('Naruto picks '+JSON.stringify(got));return JSON.stringify([...new Set(bad)])""")): r.errors.append(("d", e))
def live_films(r, seats):  # each one in a real room and in real time: the song hits when the picture does, also after a refresh, then the bidding opens. With reduced motion it's a still picture. Its files missing: the usual entrance
    def one(x):
        seat, film, song, size, calm, block = x; t = Tab(r, seat, size, calm, block=block, speed=1); t.go("songs"); code = "FLM" + seat.upper(); err = lambda ok, m: ok or r.errors.append((seat, film + ": " + m))
        got = json.loads(t.js("""const X=await import('/js/mix.js'),Q=await import('/js/quiz.js'),{loadRest}=await import('/js/core.js');await loadRest();const me='%s',players={[me]:{uid:me,name:'yMarsss',list:'yMarsss',online:true,at:1},z:{uid:'z',name:'sgout',list:'sgout',online:true,at:2}},cfg={...Q.BASE,...Q.PRESETS.mix[2]},b=X.buildMix(Object.values(players),cfg,'filmseed',{});
          const kind=X.filmOf(Q.songOf('%s').id),qs=[{s:'%s',e:'main',by:['sgout'],n:9,f:kind},...b.qs.filter(q=>!q.z&&!q.d&&q.s!=='%s')],begin=Date.now()+5000,{len,hit}=X.enter(qs[0],cfg);window.begin=begin;
          localStorage['club:rooms/%s']=JSON.stringify({meta:{game:'songs',phase:'play',seed:'filmseed',cfg,rule:'none',order:[me,'z'],qs,spare:b.spare,taste:{},group:{},mv:X.VERSION,round:0,startAt:begin,roundAt:begin+len,host:me,createdAt:1,at:1},players,lots:{},answers:{}});return JSON.stringify([kind,begin,len,hit,X.builds(qs[0],cfg)])""" % (seat, song, song, song, code)))
        kind, begin, length, hit, builds = got; err(kind == film and (length, hit, builds) == (18000, 8000, True), f"wrong entrance {got}"); t.go("room-" + code)
        wait = lambda s: time.sleep(max(0, begin / 1000 + s - time.time()))
        state = lambda: json.loads(t.js("const E=await import('/js/entrance.js'),C=await import('/js/clips.js'),S=await import('/js/sound.js'),x=E.filmOn(),c=C.what();return JSON.stringify({t:(Date.now()-%d)/1000,film:!!T.$('.e-film .rv-c'),ent:T.$('.ent')?.className||'',score:S.scoreAt(),at:c.at,on:c.playing,hush:T.$('.e-film .hush')?.innerText||'',tap:!!T.$('.tap,.pl-tap')})" % begin))
        near = lambda s, when: (err(s["film"], f"no film {when}: {s}"), err(s["on"] and abs(s["at"] - 10 - (s["t"] - 8)) < .1, f"the song is off {when}: {s}"), err(s["score"] is None or abs(s["score"] - s["t"]) < .12, f"the soundtrack is off {when}: {s}"))
        t.js("dispatchEvent(new Event('pointerup'));document.body.click();return 1")
        if block: wait(6); s = state(); err(not s["film"] and "e-" in s["ent"], f"the usual entrance doesn't take over: {s}"); return
        wait(4.5); s = state(); err(s["film"], f"no film: {s}"); err(not s["hush"].strip(), "the name is on the page before the drop"); t.shot("film-" + film + "-" + song)
        if calm: wait(9); s = state(); err(s["film"], "no still picture"); return
        wait(9.5); s = state(); near(s, "after the drop"); err(s["score"] is not None, "no soundtrack"); err(s["hush"].strip(), "the name is never said"); t.shot("drop-" + film + "-" + song)
        t.go("room-" + code); t.js("dispatchEvent(new Event('pointerup'));document.body.click();return 1"); wait(14.5); near(state(), "after a refresh"); wait(19); err(t.js("return !!T.$('.pb')&&!T.$('.ent')"), "the bidding doesn't open")
        r.info = (r.info or "") + f" {film}: {s['at'] - 10 - (s['t'] - 8):+.3f}s"
    with cf.ThreadPoolExecutor(5) as ex: list(ex.map(one, seats))
def dark_films(r, seats, n):  # before a film the lights go out and the old song dies away, after a sale. Not before a usual song, and not with short entrances
    def one(x):
        seat, name, size = x; event, _, kind = name.rpartition("+"); t = Tab(r, seat, size, speed=1); t.go("songs"); code = "DRK" + seat.upper(); err = lambda ok, m: ok or r.errors.append((seat, name + ": " + m)); own = {"titan": ("d1631576052", 6500, 4450), "death": ("d2665289662", 7000, 5100), "fri": ("d2449469235", 7700, 5600), "april": ("d976093942", 7400, 5600), "ini": ("d638083352", 7000, 5150), "dan": ("d3024903811", 7300, 5400), "voice": ("d136341550", 8000, 6000), "jujutsu": ("d1143848452", 6900, 4750), "naruto": ("d121134202", 7300, 5150), "slayer": ("d1093334492", 7100, 4950), "sao": ("d976378422", 6800, 4750), "bebop": ("d1006876532", 6900, 5020), "chain": ("d1946911957", 6700, 4620), "ghoul": ("d975968052", 7000, 4850), "mob": ("d4381161751", 7500, 5750), "spy": ("d1701852587", 7000, 4800), "kagu": ("d976086872", 6900, 4850), "bocchi": ("d2044744267", 6900, 4950), "mai": ("d2284928197", 7800, 5950), "girl": ("d2618011022", 7300, 5150), "doll": ("d3416112701", 6700, 4700), "hori": ("d1212802752", 7500, 5450), "smoke": ("d1863872967", 7200, 5350)}; key = "girl" if kind == "sale" else kind; own = own.get(key)
        got = json.loads(t.js("""const X=await import('/js/mix.js'),Q=await import('/js/quiz.js'),{loadRest}=await import('/js/core.js');await loadRest();const me='%s',kind='%s',s='%s',players={[me]:{uid:me,name:'yMarsss',list:'yMarsss',online:true,at:1},z:{uid:'z',name:'sgout',list:'sgout',online:true,at:2}},cfg={...Q.BASE,...Q.PRESETS.mix[2],...(kind==='short'?{show:'short'}:{})},b=X.buildMix(Object.values(players),cfg,'darkseed',{}),
          rest=b.qs.filter(q=>!q.z&&!q.f&&!q.e&&q.s!==s),big={s,e:'main',by:['sgout'],n:9,f:'%s'},at=Date.now()+6000,bid={bids:[{uid:'z',c:9,at:at-900}],sold:{n:'1',at}},ev='%s',qs=ev?[...rest.slice(0,4),{...rest[4],z:ev},big,...rest.slice(5)]:kind==='usual'?rest:[rest[0],big,...rest.slice(1)];
          localStorage['club:rooms/%s']=JSON.stringify({meta:{game:'songs',phase:'play',seed:'darkseed',cfg,rule:'none',order:[me,'z'],qs,spare:b.spare,taste:{},group:{},mv:X.VERSION,round:ev?4:0,...(ev==='flip'?{flip:{r:4,at:at-3000}}:{}),startAt:at-9000,roundAt:at-5000,host:me,createdAt:1,at:1},players,lots:ev?{...Object.fromEntries(['z','z',me,me].map((uid,i)=>[i,{bids:[{uid,c:5,at:at-60000}],sold:{n:'1',at:at-50000}}])),4:ev==='potato'?{bids:[{uid:me,c:2,to:'z',at:at-900}],sold:{n:'1',at,u:'z'}}:ev==='blind'?{sold:{n:'0',at,u:'z',c:9}}:{bids:bid.bids,sold:{n:'1',at,...(ev==='flip'?{c:0,f:1}:{})}}}:{0:bid},answers:ev==='blind'?{4:{z:{c:9,at:at-2000},[me]:{c:4,at:at-2500}}}:{}});return JSON.stringify([at,({potato:X.M.big,blind:X.M.prices,doors:X.M.open,flip:X.M.coin})[ev]||X.M.sold])""" % (seat, kind, own[0] if own else "d2618011022", key if own else "girl", event, code)))
        at, length = got; t.go("room-" + code); t.js("dispatchEvent(new Event('pointerup'));document.body.click();return 1"); end = at + length
        look = lambda ms: (time.sleep(max(0, (end + ms) / 1000 - time.time())), json.loads(t.js("const C=await import('/js/clips.js'),e=T.$('.lights-out'),m=JSON.parse(localStorage['club:rooms/%s']).meta;return JSON.stringify({took:+(T.$('.takeover')&&getComputedStyle(T.$('.takeover')).opacity)||0,torn:!!T.$('.crash-fx')&&+getComputedStyle(T.$('.crash-fx')).opacity>.5,dark:e?+getComputedStyle(e).opacity:0,on:C.what().playing,ent:T.$('.ent')?.className||'',round:m.round,start:m.startAt})" % code)))[1]
        a = look(-600); err(not a["dark"] and a["on"], f"it's dark or silent before the card has landed: {a}")
        if own:
            _, dim, black = own; b = look(2300); err(b["took"] == 1 and b["on"] and not b["dark"], f"the show doesn't take over the page: {b}"); t.shot("take-" + name.replace("+", "-"));
            want = tempo.load()[key]["drop"] * 1000 - 50  # black, and then right into the drop: no teaser
            c = look(black + 350); err(not c["took"] and (c["dark"] == 1 or not c["ent"]), f"it isn't black before the drop: {c}"); d = look(want + 900); drop = d["start"] + 8000 - end; now = json.loads(t.js("const E=await import('/js/entrance.js'),C=await import('/js/clips.js'),S=await import('/js/sound.js');return JSON.stringify([(Date.now()-%d)/1000,C.what().at,S.scoreAt()])" % d["start"]))
            err(not d["dark"] and "e-film" in d["ent"], f"the film isn't there at the drop: {d}"); err(abs(drop - want) < 30, f"the drop is {drop} ms after the sale, off the beat ({want:.0f})"); err(abs(now[1] - 10 - (now[0] - 8)) < .1, f"the song is off at the drop: {now}"); err(now[2] is None or abs(now[2] - now[0]) < .12, f"the soundtrack is off at the drop: {now}"); t.shot("straight-" + key); gap = round(drop)
        else: b = look(-100); c = look(900); err(not b["dark"] and not c["dark"] and c["round"] == 1, f"the lights go out for no reason: {b} {c}"); gap = c["start"] - end; err(gap < 600, f"a pause of {gap} ms for no reason")
        r.info = (r.info or "") + f" {kind}: {gap} ms"
    with cf.ThreadPoolExecutor(n) as ex: list(ex.map(one, seats))
def filmdark(r): dark_films(r, (("a", "sale", DESK), ("b", "usual", PHONE), ("c", "short", PHONE)), 3)
def filmdark2(r): dark_films(r, (("a", "titan", DESK), ("b", "death", PHONE), ("c", "fri", DESK)), 3)  # shows with a takeover of their own
def filmdark3(r): dark_films(r, (("a", "april", DESK), ("b", "ini", PHONE), ("c", "dan", DESK), ("d", "voice", PHONE)), 2)
def filmdark4(r): dark_films(r, (("a", "jujutsu", DESK), ("b", "naruto", PHONE), ("c", "slayer", DESK), ("d", "sao", PHONE)), 2)
def filmdark5(r): dark_films(r, (("a", "bebop", DESK), ("b", "chain", PHONE), ("c", "ghoul", DESK), ("d", "mob", PHONE)), 2)
def filmdark6(r): dark_films(r, (("a", "spy", DESK), ("b", "kagu", PHONE), ("c", "bocchi", DESK), ("d", "mai", PHONE)), 2)
def filmdark7(r): dark_films(r, (("a", "girl", DESK), ("b", "doll", PHONE), ("c", "hori", DESK), ("d", "smoke", PHONE)), 2)
def filmevents(r): dark_films(r, (("a", "potato+death", DESK), ("b", "blind+jujutsu", PHONE), ("c", "doors+slayer", DESK), ("d", "drop+naruto", PHONE)), 2)  # right after a surprise round
def filmevents2(r): dark_films(r, (("a", "flip+sao", DESK), ("b", "power+titan", PHONE), ("c", "swap+fri", DESK)), 2)
def filmlive(r): live_films(r, (("a", "jujutsu", "d1143848452", DESK, False, ()), ("b", "death", "d2665289662", PHONE, False, ()), ("c", "april", "d976093942", DESK, False, ()), ("d", "april", "d976093942", PHONE, True, ()), ("e", "death", "d2665289662", DESK, False, ("*img/reveal*",))))
def filmlive2(r): live_films(r, (("a", "bebop", "d1006876532", DESK, False, ()), ("b", "titan", "d1631576052", PHONE, False, ()), ("c", "slayer", "d1093334492", DESK, False, ()), ("d", "naruto", "d121134202", DESK, False, ())))
def filmlive3(r): live_films(r, (("a", "girl", "d2618011022", DESK, False, ()), ("b", "doll", "d3416112701", PHONE, False, ()), ("c", "mob", "d4381161751", DESK, False, ()), ("d", "spy", "d1701852587", DESK, False, ())))
def filmlive4(r): live_films(r, (("a", "hori", "d1212802752", DESK, False, ()), ("b", "kagu", "d976086872", DESK, False, ()), ("c", "ghoul", "d975968052", DESK, False, ()), ("d", "sao", "d976378422", PHONE, False, ())))
def filmlive5(r): live_films(r, (("a", "bocchi", "d2044744267", DESK, False, ()), ("b", "chain", "d1946911957", DESK, False, ()), ("c", "mai", "d2284928197", DESK, False, ()), ("d", "voice", "d136341550", PHONE, False, ())))
def filmlive6(r): live_films(r, (("a", "smoke", "d1863872967", DESK, False, ()), ("b", "dan", "d3024903811", DESK, False, ()), ("c", "fri", "d2449469235", DESK, False, ()), ("d", "ini", "d638083352", PHONE, False, ())))
# The other loved songs of a show, each with its own cut, beat and soundtrack
def filmlive7(r): live_films(r, (("a", "naruto", "d976040302", DESK, False, ()), ("b", "naruto", "d1100592452", PHONE, False, ()), ("c", "bebop", "a489777848", DESK, False, ()), ("d", "kagu", "d3902497081", DESK, False, ())))
def filmlive8(r): live_films(r, (("a", "doll", "d1581982082", DESK, False, ()), ("b", "doll", "d3423410251", PHONE, False, ()), ("c", "bocchi", "d2044744337", DESK, False, ()), ("d", "mob", "d4381161651", DESK, False, ())))
def filmlive9(r): live_films(r, (("a", "titan", "d472698952", DESK, False, ()), ("b", "titan", "d1236495642", PHONE, False, ()), ("c", "mai", "d975905312", DESK, False, ()), ("d", "chain", "d3540533651", DESK, False, ())))
def tablerules(r):  # the tug of war, the last call and the kinds of sale, as rules. And the time to bid is what it always was
    t = Tab(r, ""); t.go("draft")
    for e in json.loads(t.js("""const B=await import('/js/table.js'),X=await import('/js/mix.js'),A=await import('/js/auction.js'),bad=[],is=(a,b,m)=>JSON.stringify(a)===JSON.stringify(b)||bad.push(m+': '+JSON.stringify(a)+' instead of '+JSON.stringify(b));
        const run=s=>s.split(' ').map((x,i)=>({u:x[0],c:+x.slice(1),at:i*1000})),w=s=>{const x=B.warOf(run(s));return x&&[x.left,x.right,x.third,x.steps.length,x.since]},to=s=>B.warOf(run(s)).steps.at(-1).to;
        is(w('a1 b2 a3'),null,'three bids');is(w('a1 b2 a3 b4'),['a','b',null,1,3000],'four bids');is(w('c1 a2 b3 a4 b5'),['a','b',null,1,4000],'a third player first');is(w('a1 b2 a3 b4 c5'),['a','b','c',2,3000],'a third player breaks in');is(w('a1 b2 a3 b4 c5 b6 c7 a8'),['a','b','c',5,3000],'the fight goes on between three');is(w('a1 b2 c3 a4 b5'),null,'three who have not bid twice');is(w('a1 b2 c3 a4 b5 c6'),['a','b','c',1,5000],'three taking turns');
        is([to('a1 b2 a3 b4'),to('a1 b2 c3 a4 b5 c6')],[[0,0],[0,0]],'every fight starts in the middle');const base=to('a1 b2 a3 b4 c5'),dir=u=>{const p=to('a1 b2 a3 b4 c5 '+u+'9');return [Math.sign(+(p[0]-base[0]).toFixed(6)),Math.sign(+(p[1]-base[1]).toFixed(6))]};is([dir('a'),dir('b')],[[1,1],[-1,1]],'where a bid pushes');if(!(to('a1 b2 a3 b4 c5 a6 c9')[1]<to('a1 b2 a3 b4 c5 a6')[1]))bad.push('the third player does not push up');
        const big=B.warOf(run('a1 b2 a3 b4 a14')),small=B.warOf(run('a1 b2 a3 b4 a5'));if(!(big.steps.at(-1).to[0]>small.steps.at(-1).to[0]))bad.push('a bigger raise does not push harder');for(let i=0;i<200;i++){const l=Array.from({length:4+i%30},(_,k)=>({u:k<4||i%2?'ab'[k%2]:'abc'[(k*(1+i%2)+i)%3],c:k*(1+i%5)+1,at:k}));if(B.warOf(l)?.steps.some(s=>Math.abs(s.to[0])>.27||s.to[1]<-.24||s.to[1]>.2))bad.push('the line leaves the page')}
        is([5000,3001,2999,1501,1499,1,0].map(x=>B.callOf(x,5000)),[0,0,1,1,2,2,0],'the last call');is([3500,2101,2099,1049].map(x=>B.callOf(x,3500)),[0,0,1,2],'the last call in a fast game');
        is([[6,8,0],[8,7.5,0],[9,9,0],[25,6,0],[25,6,25],[24,6,0],[40,8,31],[15,4.9,0],[14,4.9,0],[60,4,0],[15,5,0]].map(x=>X.saleOf(...x)),['steal','steal','fair','dear','fair','fair','dear','over','fair','over','fair'],'the kind of sale');
        const meta=p=>({cfg:{pace:p},qs:[{s:1},{s:2}],roundAt:1e6,order:['a','b']}),ends=(p,b)=>{const m=meta(p);return X.lotOf(m,{0:{bids:b}},0).ends-(b.length?b.at(-1).at:m.roundAt)};is(['relaxed','normal','fast'].map(p=>[ends(p,[]),ends(p,[{uid:'a',c:1,at:1.001e6}])]),[[15000,8000],[10000,5000],[7000,3500]],'the time to bid');is([A.T.first,A.T.raise,A.T.rush],[14000,8000,3000],'the time to bid in the anime draft');
        is(X.dearestOf({...meta('normal'),qs:[{s:1},{s:2},{s:3}]},{0:{bids:[{uid:'a',c:31,at:1}],sold:{n:'1',at:2}},1:{bids:[{uid:'b',c:50,at:3}]}},2),31,'the highest price so far');return JSON.stringify(bad)""")): r.errors.append(("", e))
def table(r):  # the real thing in real time, in both drafts: every moment comes, nothing covers a bid button, a refresh lands in the middle of it, and it's smooth on a slow phone
    want = {"war": (5.6, "war"), "late": (6.1, "smash"), "calls": (5.4, "call0"), "all": (5.2, "heart"), "three": (9.9, "war"), "steal": (4.6, "snatch"), "dear": (4.2, "sold"), "over": (3.7, "crack")}
    want |= {"a" + k: want[k] for k in ("war", "dear", "three")} | {"acalls": (8.4, "call0"), "alate": (6.2, None), "aall": (5.6, "heart")}
    def one(x):
        k, size, slow = x; at, cue = want[k]; own = Run(r.name, r.c, r.base, 1); own.errors = r.errors; t = Tab(own, "a", size, speed=1); t.do("Page.navigate", url=r.base + "/tools/moments.html"); time.sleep(1.5);
        for _ in range(60):
            if t.js("return !!window.show"): break
            time.sleep(.2)
        t.js("document.querySelector('nav').style.display='none';window.opens=0;window.show('%s');return 1" % k, 60); o = 0
        while not o: o = t.js("return window.opens||0"); time.sleep(.05)
        if slow: t.do("Emulation.setCPUThrottlingRate", rate=4)
        wait = lambda s: time.sleep(max(0, o / 1000 + s - time.time())); inside = "const f=document.querySelector('iframe'),w=f.contentWindow,d=f.contentDocument;"
        look = lambda: json.loads(t.js(inside + "if(!w.shown){const x=d.createElement('script');x.type='module';x.textContent=\"import {shown} from '/js/table.js';window.shown=shown\";d.head.append(x);for(let i=0;i<60&&!w.shown;i++)await new Promise(ok=>setTimeout(ok,50))}return JSON.stringify(w.shown?.()||null)"))
        covered = lambda: t.js(inside + "return [...d.querySelectorAll('.mix-bid,.mix-out,.bids button')].filter(b=>{const q=b.getBoundingClientRect(),e=d.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return e&&!b.contains(e)}).length")
        if slow:
            wait(2.8); fps = t.js(inside + "return await new Promise(ok=>{let n=0;const a=performance.now(),go=()=>{n++;performance.now()-a<4500?w.requestAnimationFrame(go):ok(n/4.5)};go()})", 20); r.info += f" {k} on a slow phone: {fps:.0f} pictures a second;"
            if fps < 28: r.errors.append((k, f"only {fps:.0f} pictures a second on a slow phone"))
        wait(at); s = look(); t.shot(k + ("-slow" if slow else ""))
        if not s: r.errors.append((k, "the table is gone: " + t.js(inside + "return w.location.href+' '+d.body.innerText.slice(0,200)"))); return
        if covered(): r.errors.append((k, "something covers a bid button"))
        if cue and not any(c.startswith(cue) for c in s["heard"]): r.errors.append((k, f"never heard {cue}: {s}"))
        if k.endswith(("war", "three")):
            if k.endswith("three") and not s["war"]["third"]: r.errors.append((k, "only two fight"))
            t.js(inside + "w.location.reload();return 1"); time.sleep(1.6); again = look()
            if not again or not again["war"] or again["war"]["n"] < s["war"]["n"] or any(again["war"][z] != s["war"][z] for z in ("left", "third")): r.errors.append((k, f"a refresh loses the tug of war: {s} then {again}"))
        for z in ("steal", "dear", "over"):
            if k.endswith(z) and s["kind"] != z: r.errors.append((k, f"the sale is {s['kind']}, not {z}"))
        r.c.send("Target.disposeBrowserContext", browserContextId=own.ctx)
    jobs = [("war", DESK, 0), ("calls", PHONE, 0), ("late", DESK, 0), ("all", PHONE, 0), ("steal", DESK, 0), ("dear", PHONE, 0), ("over", DESK, 0), ("awar", PHONE, 0), ("acalls", DESK, 0), ("aall", DESK, 0), ("adear", PHONE, 0), ("three", PHONE, 0), ("athree", DESK, 0)]
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, jobs))
    for k in ("war", "awar", "three", "all", "aall"): one((k, PHONE, 1))
def stagerules(r):  # which big song gets which stage, and how long it builds up. The host works it out once
    t = Tab(r, ""); t.go("draft")
    for e in json.loads(t.js("""const X=await import('/js/mix.js'),Q=await import('/js/quiz.js'),B=await import('/js/bigstage.js'),T=await import('/js/beats.js'),{DB,loadRest}=await import('/js/core.js');await loadRest();await T.loadBeats();const bad=[],n={},say=m=>bad.length<8&&bad.push(m);
        for(const s of DB.songs){const m=X.moodOf(s);n[m]=(n[m]||0)+1;const {b,u}=X.buildOf(Q.sid(s)),h=B.hitsOf(b/1000,u/1000);if(!(b>=2400&&b<=4000))say(s.n+' builds up for '+b);if(h.length!==8||h[0]>b/1000+.01||h.some((x,i)=>i&&x>=h[i-1])||h.at(-1)<.2)say(s.n+' has wrong hits: '+h);const k=T.beatsNow()[Q.sid(s)]?.[0];if(k&&Math.abs(b/1000/k-Math.round(b/1000/k))>.02)say(s.n+' is not on its beat')}
        for(const m of X.MOODS)if(!(n[m]>25))say('hardly anything is '+m+': '+n[m]);
        const players=DB.people.map((p,i)=>({uid:'u'+i,name:p.user,list:p.user})),cfg={...Q.BASE,...Q.PRESETS.mix[2]};let twice=0,big=0;
        for(let i=0;i<120;i++){const {qs}=X.buildMix(players,cfg,'stage'+i,{}),had=[];for(const q of qs){const w=['main','icon','ten'].includes(q.e)&&(!q.z||q.z==='doors')&&!q.f,q2=X.behind(q,cfg)||q;if(!!q.b!==w||!!q.m!==(w&&!q.t&&!q.p&&!q.r))say('wrong intro: '+JSON.stringify(q));if(q.m){had.push(q.m);big++}const {len,hit}=X.enter(q2,cfg);if(w&&(hit!==q.b||len-hit<5000||!X.builds(q2,cfg)))say('wrong time: '+JSON.stringify([q,len,hit]))}twice+=had.length-new Set(had).size}
        for(const k of Object.values((await import('/js/spec.js')).SPEC).map(x=>x[1])){const e=document.createElement('section');e.className='block pl '+k;e.append(document.createElement('i'));document.body.append(e);const c=getComputedStyle(e),d=getComputedStyle(e.firstChild);if(c.position==='fixed'||c.pointerEvents==='none'||c.animationName!=='none'||d.position==='fixed')say('the texture '+k+' has the same name as an effect');e.remove()}if(!big)say('no stages at all');if(twice>big*.3)say('the same stage too often: '+twice+' of '+big);return JSON.stringify(bad)""", 60)): r.errors.append(("", e))
def ratingrules(r):  # what your ratings do to a song's intro: each kind when it should, in the right order, once a game, and never over a film
    t = Tab(r, ""); t.go("draft")
    for e in json.loads(t.js("""const X=await import('/js/mix.js'),Q=await import('/js/quiz.js'),B=await import('/js/bonus.js'),{DB,loadRest}=await import('/js/core.js');await loadRest();const bad=[],say=m=>bad.length<10&&bad.push(m),us=DB.people.map(p=>p.user),rate=(...v)=>Object.fromEntries(us.map((u,i)=>[u,v[i]?{x:v[i]}:{}]));
        for(const [v,pop,k] of [[[10,10,9],9,'short'],[[9,10,10],2,'short'],[[10,10,10],9,'anthem'],[[9,9,9],9,'anthem'],[[9,9,10],3,'anthem'],[[8,9,9],3,'anthem'],[[8,8,8],3,'same'],[[7,7,7],5,'same'],[[4,4,4],5,'same'],[[3,3,3],5,'banned'],[[1,2,4],5,'banned'],[[10,5,7],5,'split'],[[10,1],5,'split'],[[8,8],5,'ours'],[[8,8],5.1,''],[[7,8,9],5,'ours'],[[7,7],5,''],[[0,9],5,''],[[10],9,''],[[8],2,''],[[6,9,5],5,'fan'],[[1,2,10],9,'fan'],[[10,6,6],2,'fan'],[[10,7,6],5,''],[[9,10,2],5,'split'],[[10,9],5,'anthem'],[[],5,''],[[6,7,8],5,'']]){const got=B.introOf(rate(...v),'x',pop)?.k||'';if(got!==k)say(v+' with '+pop+' outside is '+(got||'nothing')+', not '+(k||'nothing'))}
        const players=DB.people.map((p,i)=>({uid:'u'+i,name:'N'+i,list:p.user})),cfg={...Q.BASE,...Q.PRESETS.mix[2]},n={},R=Q=>{let s=Q;return()=>(s=(s*16807)%2147483647)/2147483647};let lifts=0,films=0;
        for(let g=0;g<90;g++){const r=R(g+7),taste=Object.fromEntries(us.map(u=>[u,{}]));for(const s of DB.songs){if(r()<.55)continue;const id=Q.sid(s),a=r(),base=1+Math.floor(r()*10);for(const u of us)if(a<.75||r()<.4)taste[u][id]=a<.2?base:a<.3?(r()<.3?9:10):Math.max(1,Math.min(10,base+Math.floor(r()*5)-2));if(a>.7&&a<.75){taste[us[0]][id]=Math.min(4,taste[us[0]][id]||4);taste[us[1]][id]=8;taste[us.at(-1)][id]=10}else if(a>.68&&a<.7)us.forEach((u,i)=>taste[u][id]=i===1?10:5)}
          const {qs}=X.buildMix(players,cfg,'rate'+g,taste),had=new Set();for(const [i,q] of qs.entries()){const v=us.map(u=>taste[u][q.s]).filter(Boolean),avg=v.reduce((a,b)=>a+b,0)/v.length,{len,hit}=X.enter(X.behind(q,cfg)||q,cfg);
            if(q.f)films++;if(q.r){if(had.has(q.r))say('twice in a game: '+q.r);had.add(q.r);n[q.r]=(n[q.r]||0)+1;const want=B.introOf(taste,q.s,X.popularity(Q.songOf(q.s)))?.k;if(want!==q.r)say('wrong intro: '+q.r+' for '+v);if(q.f||q.m||q.t||q.p||q.z&&q.z!=='doors')say('two intros at once: '+JSON.stringify(q));if(!q.vs?.length||q.vs.some(([w])=>!/^N/.test(w)))say('wrong names: '+JSON.stringify(q.vs));const early=['same','split','banned'].includes(q.r);if(early!==(hit<2000)||len-hit<4400||early===!!q.b)say('wrong time: '+JSON.stringify([q,len,hit]));if(i&&qs[i-1].e)say('two big ones in a row')}
            if(q.l){lifts++;if(q.e||q.z||!(avg>=6&&avg<8))say('a pop-up for '+v+' '+JSON.stringify(q))}else if(!q.e&&!q.z&&v.length&&avg>=6&&avg<8)say('no pop-up for '+v);if((q.e==='same'||q.g==='banned'||q.g==='split')&&!q.r&&!q.z)say('an intro without its drawing: '+JSON.stringify(q));if(q.b&&!q.m&&!q.t&&!q.p&&!q.r)say('no stage: '+JSON.stringify(q))}}
        for(const k of ['short','anthem','ours','fan','same','split','banned'])if(!n[k])say('never '+k);if(!lifts||!films)say('no pop-ups or films at all');const l=X.enter({e:'',l:1},cfg).len-X.enter({e:''},cfg).len;if(l!==X.LIFT||X.enter({e:'',l:1},{...cfg,show:'short'}).len!==X.enter({e:''},{...cfg,show:'short'}).len)say('the pop-up has the wrong length');return JSON.stringify([...bad,...(bad.length?[JSON.stringify(n)]:[])])""", 90)): r.errors.append(("", e))
def ourstages(r): stages(r, ("short", "anthem", "fan", "ours", "same", "split", "banned"))
def stages(r, only=None):  # the real thing in real time: it builds up without a sound, the song comes out at the drop, the stage stands, a refresh lands in it, and it's smooth on a slow phone
    def one(x):
        m, size, slow = x; own = Run(r.name, r.c, r.base, 1); own.errors = r.errors; t = Tab(own, "a", size, speed=1); t.do("Page.navigate", url=r.base + "/tools/stages.html"); time.sleep(1.5)
        for _ in range(60):
            if t.js("return !!window.show"): break
            time.sleep(.2)
        t.js("document.querySelector('nav').style.display='none';document.getElementById('before').checked=false;window.hits=0;window.show('%s');return 1" % m, 60); o = 0
        while not o: o = t.js("return window.hits||0"); time.sleep(.05)
        wait = lambda s: time.sleep(max(0, o / 1000 + s - time.time())); inside = "const f=document.querySelector('iframe'),w=f.contentWindow,d=f.contentDocument;"
        look = lambda: json.loads(t.js(inside + "return JSON.stringify({bu:!!d.querySelector('.ent.bu'),card:d.querySelector('.bs-card')?.style.opacity,haze:+(d.querySelector('.bs-haze')?.style.opacity||0),stage:!!d.querySelector('.bs-c'),bids:!!d.querySelector('.mix-bid'),grand:!!d.querySelector('.g-name'),late:Math.round(Date.now()-hits)})"))
        if slow: t.do("Emulation.setCPUThrottlingRate", rate=4)
        name = m + (" on a slow phone" if slow else "")
        if not slow and m not in ("same", "split", "banned"):
            wait(-1.2); s = look(); t.shot(m + "-build")
            if s["late"] < -200 and not (s["bu"] and s.get("card") == "1" and s["haze"] > 0 and s["stage"]): r.errors.append((name, f"no build-up: {s}"))
        wait(.7); s = look()
        if s["bu"] or "card" in s or s["haze"] or not (s["grand"] if m in ("grand", "perfect") else s["stage"]): r.errors.append((name, f"no drop: {s}"))
        if slow:
            fps = t.js(inside + "return await new Promise(ok=>{let n=0;const a=performance.now(),go=()=>{n++;performance.now()-a<3500?w.requestAnimationFrame(go):ok(n/3.5)};go()})", 20); r.info += f" {m} {fps:.0f};"
            if fps < 26: r.errors.append((name, f"only {fps:.0f} pictures a second"))
        elif m in ("eerie", "soft", "ours", "split"):
            t.js(inside + "w.location.reload();return 1"); wait(3.4); s = look()
            if not s["stage"] or s["bu"]: r.errors.append((name, f"a refresh loses the stage: {s}"))
        t.shot(m + ("-slow" if slow else "")); wait(0 if slow else 8.4 if only else 6.3 if m not in ("grand", "perfect") else 12.2); s = look()
        if not slow and not s["bids"]: r.errors.append((name, f"the bidding doesn't open: {s}"))
        r.c.send("Target.disposeBrowserContext", browserContextId=own.ctx)
    def lights():  # after a sale the lights go down, and the build-up takes over from the dark without a gap
        own = Run(r.name, r.c, r.base, 1); own.errors = r.errors; t = Tab(own, "a", DESK, speed=1); t.do("Page.navigate", url=r.base + "/tools/stages.html"); time.sleep(2.5)
        x = json.loads(t.js("""window.show('sad');const f=()=>document.querySelector('iframe')?.contentDocument,a=Date.now(),W=ms=>new Promise(k=>setTimeout(k,ms));while(Date.now()-a<30000&&!f()?.querySelector('.lights-down'))await W(8);
            const o={began:Date.now()-a<30000,sold:!!f()?.querySelector('.is-sold')},b=Date.now();while(Date.now()-b<6000&&!f().querySelector('.ent.bu')){if(!f().querySelector('.lights-down'))o.gap=true;await W(4)}o.ms=Date.now()-b;await W(400);o.left=!!f().querySelector('.lights-down');return JSON.stringify(o)""", 45))
        if not x["began"] or not x["sold"] or x.get("gap") or x["left"] or not 900 < x["ms"] < 2000: r.errors.append(("", f"the lights don't go down into the build-up: {x}"))
        r.c.send("Target.disposeBrowserContext", browserContextId=own.ctx)
    if not only: lights()
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, [(m, (DESK, PHONE)[i % 2], 0) for i, m in enumerate(only or ("hype", "sad", "eerie", "playful", "epic", "soft", "grand", "perfect"))]))
    r.info += " pictures a second on a slow phone:"
    for m in only or ("hype", "sad", "eerie", "playful", "epic", "soft"): one((m, PHONE, 1))
OPEN_LEN = {"swap": 5.2, "bounty": 3.8}
def openings(r): opens(r, (("potato", PHONE, ""), ("blind", DESK, "again"), ("doors", PHONE, ""), ("drop", DESK, ""), ("flip", PHONE, "again"), ("power", DESK, ""), ("swap", PHONE, ""), ("bounty", DESK, "again")))
def openings2(r): opens(r, (("heist", PHONE, ""), ("payday", DESK, "again"), ("blackout", PHONE, ""), ("rush", DESK, ""), ("allstars", PHONE, "again"), ("dumpster", (1024, 560), ""), ("double", PHONE, ""), ("golden", DESK, "")))
def openings3(r): opens(r, [(m, PHONE, "slow") for m in ("potato", "swap", "payday", "allstars")])
def opens(r, what):  # the real thing in real time: every surprise and event opens its own way, the words fit and can be read, a refresh lands in the middle of it, the round starts when it should, and it's smooth on a slow phone
    def one(x):
        m, size, how = x; own = Run(r.name, r.c, r.base, 1); own.errors = r.errors; t = Tab(own, "a", size, speed=1); t.do("Page.addScriptToEvaluateOnNewDocument", source="{const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.duration>2.9&&this.buffer.numberOfChannels===2)window.scored=(window.scored||0)+1;return s.apply(this,a)}}"); t.do("Page.navigate", url=r.base + "/tools/openings.html"); name = m + (" " + how if how else "") + ("" if size == DESK else f" at {size[0]}")
        for _ in range(90):
            if t.js("return !!window.show"): break
            time.sleep(.2)
        # the page watches itself, picture by picture. So a busy computer can't make us look too late
        t.js("""document.querySelector('nav').style.display='none';window.begins=0;window.straight=1;window.still=1;window.lead=4500;const W=window.seen={n:0,gaps:[]};let last=0;const op=e=>{let o=1;for(;e&&e.nodeType===1;e=e.parentElement)o*=+e.ownerDocument.defaultView.getComputedStyle(e).opacity;return o};
          const go=()=>{const f=document.querySelector('iframe'),d=f?.contentDocument,c=d?.querySelector('.op-c'),now=(Date.now()-window.begins)/1000;if(window.begins&&d){if(c){W.first??=now;W.lastSeen=now;delete W.gone;W.n++;if(last)W.gaps.push(performance.now()-last);last=performance.now();const h=d.querySelector('.op-say h1'),p=d.querySelector('.op-say p'),V=f.contentWindow;
            if(op(h)>.9)W.name??=now;if(op(p)>.9)W.rule??=now;if(now>2.2&&!W.fit){W.text=h.textContent+': '+p.textContent;W.fit=[h,p].map(e=>{const R=d.createRange();R.selectNodeContents(e);const b=R.getBoundingClientRect();return b.left>=0&&b.right<=V.innerWidth+1&&b.top>=0&&b.bottom<=V.innerHeight+1&&b.height>8});W.wide=c.getBoundingClientRect().width>=V.innerWidth-20;W.hid=h.getBoundingClientRect().bottom>p.getBoundingClientRect().top+4;W.scroll=d.documentElement.scrollHeight-V.innerHeight}}
            else{last=0;if(W.first!=null)W.gone??=now}}requestAnimationFrame(go)};go();window.show('%s');return 1""" % m, 60); o = 0
        while not o: o = t.js("return window.begins||0"); time.sleep(.05)
        long = OPEN_LEN.get(m, 3.2); wait = lambda s: time.sleep(max(0, o / 1000 + s - time.time()))
        if how == "slow": wait(-.15); t.do("Emulation.setCPUThrottlingRate", rate=4)
        if how == "again": wait(1); t.js("document.querySelector('iframe').contentWindow.location.reload();return 1")
        wait(2.3); t.shot("open-" + name.replace(" ", "-")); wait(long + .9); w = json.loads(t.js("return JSON.stringify({...seen,sound:document.querySelector('iframe').contentWindow.scored||0})")); bad = lambda e: r.errors.append((name, e))
        if w.get("first") is None: return bad("never opens")
        if not w.get("fit") or not all(w["fit"]) or not w.get("wide") or w.get("hid") or (w.get("scroll") or 0) > 2: bad(f"the words or the picture don't fit: {({k: w.get(k) for k in ('fit', 'wide', 'hid', 'scroll')})}")
        if w.get("gone") is None or abs(w["lastSeen"] - long) > (.5 if how == "slow" else .3): bad(f"the round starts at {w.get('gone')} instead of {long}")
        if not how and not w["sound"]: bad("makes no sound")
        if how != "slow" and w["first"] > .35: bad(f"opens {w['first']:.2f} s late")
        if not how and (w.get("rule") is None or w["lastSeen"] - w["rule"] < 1.5): bad(f"the rule can be read from {w.get('rule')} to {w['lastSeen']}")
        if how == "slow":
            g = sorted(w["gaps"]); fps = 1000 * len(g) / max(1, sum(g)); r.info += f" {m} {fps:.0f};"
            if fps < 26: bad(f"only {fps:.0f} pictures a second")
        elif not how: r.info += f" {m} {w['lastSeen'] - (w.get('rule') or 9):.1f}s;"
    with cf.ThreadPoolExecutor(2) as ex: list(ex.map(one, [x for x in what if x[2] != "slow"]))
    for x in what:
        if x[2] == "slow": one(x)  # alone, or they slow each other down
# ---- secrets: rounds that show something only after the bid is won, played for real on the try-out page
HANDS = """const F=document.querySelector('iframe').contentDocument,q=s=>[...F.querySelectorAll(s)].filter(b=>!b.disabled&&b.offsetWidth),c=e=>e&&e.click();window.L=[];window.D=[];window.V=[];let last='',lastAt=0;
  window.id=setInterval(()=>{const F=document.querySelector('iframe')?.contentDocument;if(!F?.querySelector('#app section'))return;const q=s=>[...F.querySelectorAll(s)].filter(b=>!b.disabled&&b.offsetWidth),st=JSON.parse(localStorage[roomKey]),now=Date.now(),e=F.querySelector('#app section'),txt=F.querySelector('#app').innerText,op=x=>x&&+F.defaultView.getComputedStyle(x).opacity;
    const row={t:now,round:st.meta.round??0,cls:e.className,sold:!!st.lots?.[st.meta.round]?.sold,film:!!q('.ent.e-film')[0],ent:!!q('.ent')[0],take:!!F.querySelector('.takeover')&&op(F.querySelector('.takeover'))>.5,shut:!!q('.pb.shut')[0],toss:!!q('.toss')[0],twice:!!q('.ending.twice')[0],rule:q('.g-round b')[0]?.innerText||'',open:!!q('.op-c')[0],steal:!!q('#steal')[0],unveil:!!q('.unveil .flip')[0],txt:txt.slice(0,900),spill:F.documentElement.scrollWidth-F.defaultView.innerWidth};
    const w=F.defaultView;if(!w.MX){w.MX=1;w.eval("import('/js/sound.js').then(m=>window.MX=m)")}if(/^block pl pb/.test(row.cls)&&!row.sold&&w.MX.mixer?.())V.push(w.MX.mixer().music.gain.value);const key=JSON.stringify([row.round,row.cls,row.sold,row.film,row.ent,row.take,row.shut,row.toss,row.twice,row.rule,row.open,row.steal,row.unveil,row.txt]);if(key!==last){last=key;L.push(row)}
    if(now-lastAt<350)return;lastAt=now;const g=q('#bid0')[0]||q('.mix-bid')[0]||q('.fl-go .go')[0]||q('#'+window.want)[0]||(q('.placing').length?(F.querySelector('.casting')&&!q('.star[aria-pressed=true]').length?q('.placing .star')[0]:q('#take')[0]||q('.placing .ls.can')[0]):q(window.want==='face'?'.pickable:last-child':'.pickable')[0])||q('#reveal')[0];if(g){D.push((g.id||g.className)+' '+g.innerText.slice(0,20));g.click()}},60);return 1"""
def secret(r, what):  # what: name on the page, size, what to choose, seconds
    def one(x):
        m, size, want, secs = x; own = Run(r.name, r.c, r.base, 1); own.errors = r.errors; t = Tab(own, "a", size, speed=1); t.do("Page.navigate", url=r.base + "/tools/openings.html"); name = f"{m} {want}".strip(); err = lambda ok, e: ok or r.errors.append((name, e))
        for _ in range(90):
            if t.js("return !!window.show"): break
            time.sleep(.2)
        t.js("document.querySelector('nav').style.display='none';window.want='%s';await show('%s');for(let i=0;i<100&&!document.querySelector('iframe')?.contentDocument?.querySelector('#app section');i++)await new Promise(k=>setTimeout(k,50));%s" % (want or "none", m, HANDS), 60); end = time.time() + secs
        done = {"doors": "return L.some(x=>x.round>8)", "flip": "return L.some(x=>x.round>8)", "end": "return L.some(x=>x.twice)&&!L.at(-1).twice"}.get(m.split(":")[0], "return D.some(x=>x.startsWith('take'))" if want != "face" else "return L.some(x=>/lit/.test(x.cls))")
        while time.time() < end and not t.js(done): time.sleep(.4)
        t.shot("secret-" + name.replace(":", "-").replace(" ", "-")); l, did = json.loads(t.js("return JSON.stringify([L,D])")); at = lambda f: next((x["t"] for x in l if f(x)), None); first = l[0]["round"]
        err(max(x["spill"] for x in l) <= 1, "sticks out to the side"); err(not any(re.search(r"\bundefined\b|\bNaN\b", x["txt"]) for x in l), "broken text")
        loud = t.js("return V.length?[Math.min(...V),Math.max(...V),V.length]:null") if not m.startswith(("end", "heist")) else None  # the song keeps its volume while people bid
        if loud and loud[2] > 9: err(loud[0] > .93 * loud[1], f"the song gets quieter during the bidding: {loud}")
        elif m == "flip": err(False, f"never heard the song during the bidding: {loud}")
        if m.startswith("doors"):
            song = json.loads(t.js("const C=await import('/js/core.js'),Q=await import('/js/quiz.js');await C.loadRest();const q=JSON.parse(localStorage[roomKey]).meta.qs[%d],s=Q.songOf(q.s);return JSON.stringify([s.n,C.DB.anime[s.id].t,q.f||''])" % first)); here = [x for x in l if x["round"] == first]
            before = [x for x in here if not x["sold"] and not x["open"]]; err(before, "no bidding"); err(not any(w and len(w) > 3 and w in x["txt"] for x in before for w in song[:2]), "the song's name shows during the bidding"); err(not any("foul" in x["cls"] or x["ent"] or x["take"] for x in before), "the doors give away what it is")
            sold = at(lambda x: x["sold"] and x["round"] == first); ent = at(lambda x: x["ent"] and x["round"] == first); err(sold, "never sold"); big = m != "doors"
            if sold: after = [x for x in here if x["t"] >= sold]; err(any(x["shut"] for x in after[:3]) == big, "the doors don't stay shut after the hammer" if big else "the doors stay shut"); err(bool(ent) == big, "no entrance after the sale" if big else "an entrance for an ordinary song"); err(any(song[0] in x["txt"] and not x["shut"] and not x["ent"] for x in after), "the song never shows")
            if big and ent and sold: err(ent - sold >= 1900, f"the entrance comes {ent - sold} ms after the hammer"); r.info = (r.info or "") + f" {m} {ent - sold} ms;"
            if m == "doors:film": k = at(lambda x: x["take"]); err(any(x["film"] for x in here), "no film"); err(k and sold and k - sold < 3500, "no takeover after the win")
            err(any(x["round"] > first for x in l), "the next song never comes")
        elif m == "flip": a = at(lambda x: x["toss"]); b = max((x["t"] for x in l if x["toss"]), default=0); c = at(lambda x: a and x["t"] > a and not x["toss"]); err(a, f"no coin after Double or nothing: {did}"); err(not a or c and c - a > 2000, "the coin is gone too soon")
        elif m == "end":
            err(any(x["twice"] for x in l), "the worst show is never doubled")
        elif m == "blackout": err(any("in-dark" in x["cls"] and "lit" not in x["cls"].split() and x["unveil"] for x in l) and any("lit" in x["cls"].split() for x in l), "the card just appears")
        else:
            won = at(lambda x: "at-open" in x["cls"]); say = {"heist": "Heist", "allstars": "All-stars", "dumpster": "Dumpster", "double": "Double", "golden": "Golden"}[m]; early = [x for x in l if won and x["t"] < won and "at-taken" not in x["cls"]]; err(won and early, "nobody won the bid")
            leak = [x["rule"] or [y for y in x["txt"].split("\n") if say.lower() in y.lower()] or "the opening" for x in early if x["rule"] or x["open"] or say in x["txt"]]; err(not leak, f"the surprise shows before the bid is won: {leak[:2]}"); op = at(lambda x: x["open"]); err(op and won and op > won, "no opening after the bid is won"); err(any(x["rule"] for x in l if op and x["t"] > op), "its name isn't there afterwards")
            if m == "heist":
                err(any(x["steal"] for x in l), "the winner isn't asked"); g = json.loads(t.js("const A=await import('/js/auction.js');await new Promise(k=>setTimeout(k,500));const g=A.read(JSON.parse(localStorage[roomKey]),Date.now());return JSON.stringify([!!g.log.find(x=>x.heist),g.uid,g.phase])")); err(g[0] == (want == "steal"), f"chose {want}, but the heist {'happened' if g[0] else 'did not happen'}")
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, what))
def clashes():  # animations that share a name: only the last one counts, so the other quietly breaks. Inside @media it's on purpose
    s, d, names = (ROOT / "style.css").read_text("utf-8"), 0, []
    for m in re.finditer(r"@keyframes ([\w-]+)|[{}]", s):
        if m[1]: names += [m[1]] if not d else []
        else: d += 1 if m[0] == "{" else -1
    return sorted({n for n in names if names.count(n) > 1})
def secrets(r):
    for n in clashes(): r.errors.append(("", f"two animations are called {n}"))
    secret(r, (("doors:film", DESK, "", 45), ("doors:big", PHONE, "", 40), ("doors:rust", PHONE, "", 32), ("doors", DESK, "", 32), ("flip", PHONE, "", 32), ("end", PHONE, "", 14)))
def secrets2(r): secret(r, (("heist", DESK, "steal", 34), ("heist", PHONE, "table", 34), ("allstars", PHONE, "", 40), ("dumpster", DESK, "", 34), ("double", PHONE, "", 34), ("golden", DESK, "", 34), ("blackout", PHONE, "face", 32)))
def pages(r):
    for seat, size, calm in (("a", DESK, False), ("b", PHONE, False), ("c", DESK, True)):
        t = Tab(r, seat, size, calm, speed=1)
        for p in ("home", "stats", "stats-yMarsss", "compare", "draft", "songs", "gallery", "room-ZZZZ"):
            if p == "gallery" and not calm:  # a build saved by the version before galaxy cards
                t.js("""const A=await import('/js/auction.js'),{DB}=await import('/js/core.js'),ids=Object.keys(DB.anime).filter(i=>DB.anime[i].ch?.length>1).slice(0,8);
                  const old={name:'Old one',by:'sgout',color:'#ff4d5e',theme:'best',final:57.3,at:1,picks:[{slot:'story',id:+ids[0],c:3}]};localStorage['club-solo']=JSON.stringify([{...old,id:'x'}]);localStorage['club:gallery']=JSON.stringify({OLD0:old,OLD1:{name:"yMarsss's anime",by:'yMarsss',color:'#2347ff',theme:'auction',genre:'romance',title:'A test build',final:90.1,won:true,at:1,
                    picks:A.OLD_SLOTS.map((slot,i)=>({slot,id:+ids[i],c:i+1,...(slot==='lead'?{ch:[0,1]}:{}),...(i===1?{sp:{kind:'flop',owner:'sgout',score:1}}:i===2?{sp:{kind:'signature',owner:'sgout'}}:{})}))}})""")
            t.go(p); t.js("await testReal(150)"); t.shot("page-" + p)
            if p == "gallery" and not calm and t.js("return T.$$('#app .poster').length") != 3: r.errors.append((seat, "an old build is missing from the Gallery"))
            if len(t.js("return T.$('#app').innerText")) < 40: r.errors.append((seat, "empty page: " + p))
        if calm:  # reduced motion: nothing may move, and no full-screen reveal
            n = t.js("location.hash='#draft';await T.W(300);const m=await import('/js/stage.js');m.perfect({kind:'ten',ten:'yMarsss',owner:'yMarsss'},Object.keys((await import('/js/core.js')).DB.anime)[0]);return document.getAnimations().length+(T.$('.fx')?100:0)")
            if n: r.errors.append((seat, "something moves with reduced motion"))
def update(r):  # a new version comes out while the site is open
    t = Tab(r, "a"); t.go("draft")
    new = """window.old=1;const f=window.fetch;window.asks=0;window.fetch=(u,x)=>String(u).startsWith(location.pathname+'?')?(window.asks++,Promise.resolve(new Response('<meta name="build" content="fffffff111">'))):f(u,x);await T.W(21000);"""
    old = "return window.old===1"
    t.js(new + "location.hash='#stats'")
    for _ in range(60):  # until the new page is really there: a busy computer takes longer than a second
        time.sleep(.2)
        try:
            if not t.js(old): break
        except RuntimeError: pass
    t.ready()
    if t.js(old): r.errors.append(("", "didn't move to the new version"))
    if t.js("return location.hash") != "#stats": r.errors.append(("", "lost its place when updating"))
    t.js(new + "location.hash='#draft'"); time.sleep(1)
    if not t.js(old): r.errors.append(("", "refreshes again and again"))
    t.js("await T.tap('Practice');await T.until(()=>!T.B('Practice alone'));await T.tap('sgout');await T.until(()=>/^#practice-/.test(location.hash)&&T.$('.dg'));await T.W(21000);sessionStorage.removeItem('club-build');window.asks=0;document.dispatchEvent(new Event('visibilitychange'))"); time.sleep(1)
    if not t.js(old) or t.js("return window.asks"): r.errors.append(("", "refreshed in the middle of a game"))
def cards(r):  # every special card, side by side
    for seat, size in (("a", DESK), ("b", PHONE)):
        t = Tab(r, seat, size, speed=1); t.go("draft")
        t.js("""const {DB}=await import('/js/core.js'),{face}=await import('/js/stage.js'),find=t=>+Object.keys(DB.anime).find(i=>DB.anime[i].t===t),d=document.createElement('section');d.className='round';d.style='padding:44px 20px;background:#ffd60a;--ink:#121216';
          const K=[['86 Eighty-Six',{kind:'signature',owner:'JomDom',ten:'JomDom'}],['OreImo',{kind:'split',owner:'sgout',foe:'JomDom'}],['AHO-GIRL',{kind:'flop',owner:'JomDom',score:2}],['Princess Mononoke',{kind:'big'}],['Horimiya',{kind:'signature',owner:'JomDom'}],['Spy x Family',{kind:'shared',by:['yMarsss','sgout']}],['Howl\\'s Moving Castle',{kind:'shared',by:['yMarsss','sgout','JomDom']}],['Cowboy Bebop',{kind:'shared',by:['yMarsss','JomDom','sgout'],tens:2}],['Rent-a-Girlfriend',{kind:'flop',owner:'JomDom',score:1,by:['JomDom']}],['Absolute Duo',{kind:'flop',owner:'yMarsss',score:1,by:['yMarsss','JomDom']}],['Hyouka',{kind:'silver'}],['A Silent Voice',{kind:'signature',owner:'yMarsss'}],['Dan Da Dan',{kind:'signature',owner:'yMarsss',ten:'yMarsss'}],['Tsukigakirei',{kind:'signature',owner:'sgout'}],['[Oshi No Ko]',{kind:'signature',owner:'sgout',ten:'sgout'}],['Spirited Away',{kind:'glitch'}],['Your Name.',{kind:'gold'}],['Erased',{kind:'prism'}],['Horimiya',{kind:'signature',owner:'someone new'}]].filter(([t])=>find(t)),w=document.createElement('div');w.className='lots small-lots';w.style='--k:6';
          const G={rule:'none',lists:['yMarsss','sgout','JomDom']},add=(...a)=>{const x=document.createElement('div');x.append(face(G,...a));w.append(x)};K.forEach(([t,s],i)=>add(find(t),s,'sgout',{tag:['$10','$1','Pay $12'][i%3],dear:i%3===0}));add(0,null,'sgout',{back:true,tag:'Pay $4'});add(0,null,'sgout',{back:true,tag:'$4',dear:true});for(const x of w.querySelectorAll('.tag')){const a=x.getBoundingClientRect(),b=x.closest('.lot').getBoundingClientRect();if(a.left<b.left-12||a.right>b.right+12||x.scrollWidth>x.clientWidth+1)console.error('price tag is cut off: '+x.innerText)}d.append(w);T.$('#app').replaceChildren(d);scrollTo(0,0);await testReal(1500)"""); t.shot("all")
def scenes(r):  # every moment of a draft at the sizes people have, with every event: nothing may scroll, be covered or be cut off
    ev = [(k, p) for k in ("heist", "payday", "blackout", "rush", "allstars", "dumpster", "double", "golden") for p in ("event", "bid", "pick")]
    todo = [{"phase": p} for p in ("pitch", "pitched", "bid", "open", "pick", "place", "taken", "mystery")] + [{"phase": p, "opts": {"n": 2}} for p in ("bid", "pick", "taken")] + [{"phase": p, "opts": {"solo": True}} for p in ("pitch", "pick", "taken")] + [{"event": k, "phase": p} for k, p in ev]
    def one(size):
        t = Tab(r, f"{size[0]}x{size[1]}", size, speed=1); t.go("gallery")
        for i, s in enumerate(todo):
            s = {**s, "after": 2400 if s["phase"] in ("taken", "open", "mystery", "event") else 700}
            for mine in ((0, 1, 2) if s["phase"] == "place" else (0,)):
                bad = t.js("const X=await import('/tools/test/scene.js');window.frozen=" + json.dumps(s["phase"] == "event") + ";X.scene(" + json.dumps({**s, "me": mine}) + """);document.querySelector('.fx')?.remove();await testReal(260);for(let i=0;i<20&&T.$('.g-mid')?.getAnimations({subtree:true}).some(x=>x.playState==='running'&&x.effect.getTiming().iterations!==Infinity);i++)await testReal(100);const o=[],d=document.documentElement,P=T.$('.placing'),box=P||T.$('.dg'),in_=(e,m=3)=>{const r=e.getBoundingClientRect();return!r.width||(r.left>=-m&&r.right<=innerWidth+m&&r.top>=-m&&r.bottom<=innerHeight+m)};
                  if(d.scrollHeight>innerHeight+1||box.scrollHeight>box.clientHeight+1)o.push('scrolls');for(const e of box.querySelectorAll('button,.chip-p,.g-say,.now-bid,.ls'))if(!e.closest('.cast')&&!in_(e))o.push('off screen: '+(e.id||e.className));
                  if(!P){const m=T.$('.g-mid').getBoundingClientRect();for(const e of T.$$('.g-mid .lot,.g-mid .pitch,.g-mid .rival,.g-mid h1')){if(e.closest('.under')||(""" + json.dumps(s["phase"] == "open") + """&&e.matches('.down')))continue;const r=e.getBoundingClientRect();if(r.top<m.top-14||r.bottom>m.bottom+14||r.left<-6||r.right>innerWidth+6){o.push('does not fit: '+e.className+' '+[r.left,r.top-m.top,r.right-innerWidth,m.bottom-r.bottom].map(Math.round));break}}}
                  for(const e of T.$$('.who-is,.bids button,.g-say,.ls-name,.fit'))if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'&&e.clientWidth)o.push('text sticks out: '+e.innerText);return[...new Set(o)].slice(0,3)""")
                for x in bad: r.errors.append((t.seat, f"{s.get('event', '')} {s['phase']}{' ' + str(s['opts']) if 'opts' in s else ''}: {x}"))
                if i < 14 and size in ((1366, 768), PHONE) and not mine: t.shot(f"{s['phase']}{i}")
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(one, ((1366, 768), PHONE, (375, 667), (1280, 620))))
def balance(part):
    def f(r):
        t = Tab(r, "", speed=1); t.go("draft"); err = lambda ok, what: ok or r.errors.append(("", what))
        sim = "const S=await import('/tools/test/sim.js');"
        if part == 0:  # with and without events: whole builds, sums that add up, and somebody has to bid
            o = t.js(sim + "return{off:S.run(150,{events:'off'}),always:S.run(250,{events:'always'}),never:S.duel('never','smart',150),random:S.duel('smart','random',60)}", 170)
            for k in ("off", "always"): err(not o[k]["bad"], f"{k}: {o[k]['bad']}"); err(o[k]["unevenFits"] == 0, f"{k}: players get different numbers of shows that fit")
            err(o["never"] < 45, f"never bidding wins {o['never']}%"); err(o["random"] > 85, "choosing at random wins too often"); err(o["off"]["events"] == 0 and o["always"]["events"] == 1, "the events setting is ignored")
            r.info = f"{o['off']['total']} without events, {o['always']['total']} with, never bidding wins {o['never']}%, winners' share {o['always']['eventWinner']}"
        elif part == 1:  # what wins: shows that are good and fit the pitch
            o = t.js(sim + "const o={};for(const [k,n] of [['quality',500],['fits',400],['famous',80]])o[k]=S.duel('smart',k,n);return o", 170)
            r.info = "good shows that fit win " + ", ".join(f"{v}% against {k}" for k, v in o.items())
            err(o["quality"] >= 53, f"ignoring the pitch wins {100 - o['quality']}%"); err(o["fits"] >= 52, f"ignoring quality wins {100 - o['fits']}%"); err(o["famous"] >= 60, f"taking the best-known show wins {100 - o['famous']}%")
        elif part == 2:  # money
            o = t.js(sim + "const o={};for(const k of ['early','pusher','flat'])o[k]=S.duel(k,'smart',240);return o", 170)
            r.info = ", ".join(f"{k} wins {v}%" for k, v in o.items())
            for k, v in o.items(): err(v <= 60, f"{k} wins {v}%")
        else:  # nobody and nothing has an edge
            o = t.js(sim + "return S.run(1500)", 170)
            r.info = f"scores {o['total']}, lists {o['lists']}, types {o['types']}, events in {o['events']:.0%}, first card kept {o['keptFirst']:.0%}, big slots {o['bigShare']:.0%}"
            err(not o["bad"], o["bad"]); err(o["none"] < 1, "nobody bids"); err(o["realBids"] > .8, "only one player wants the best show"); err(.65 < o["keptFirst"] < .95, "the best show is always or never kept"); err(.2 < o["events"] < .3, f"events in {o['events']:.0%} of games"); err(o["bigShare"] < .48, "the two big slots decide everything")
            # sgout's favorites are often someone else's too, so that list really wins about .85
            for k, v in o["lists"].items(): err(.74 < v[0] < 1.25, f"{k}'s list wins {v[0]} times its share")
            for w in ("types", "places"):
                for k, v in o[w].items(): err(v[1] < 120 or .72 < v[0] < 1.3, f"{k} wins {v[0]} times its share")
    return f
def balance_solo(r):
    t = Tab(r, "", speed=1); t.go("draft"); o = t.js("const S=await import('/tools/test/sim.js');return S.soloStats(150)", 170)
    r.info = f"random {o['random']}, quality only {o['quality']}, smart {o['smart']}, building for the pitch wins {o['smartBeatsQuality']}%, first place {o['wins']}, ${o['left']} left"
    if o["bad"]: r.errors.append(("", o["bad"]))
    if o["smartBeatsQuality"] < 60: r.errors.append(("", "building for the pitch doesn't pay off alone"))
    if max(o["wins"].values()) > 50: r.errors.append(("", f"one list wins too often: {o['wins']}"))

def variety(n, games):  # games have to feel different: other shows, other pitches, and a little-known show can be somebody's best card
    def f(r):
        t = Tab(r, "", speed=1); t.go("draft")
        x, up = t.js(f"const S=await import('/tools/test/sim.js');return[S.variety({games},{n}),{n}<2?S.upsets(120):null]", 170)
        if x["top"][0] > 45: r.errors.append(("", f"{x['top'][1]} is in {x['top'][0]}% of games with {n}"))
        if x["samePitch"]: r.errors.append(("", f"last game's pitches are offered again with {n}"))
        if x["again"] > 60: r.errors.append(("", f"{x['again']}% of shows were in one of the last 5 games with {n}"))
        if up is not None and up < 8: r.errors.append(("", f"only {up}% of the best cards are little-known shows"))
        r.info = f"{n} playing: most repeated {x['top'][0]}%, back within 5 games {x['again']}%" + (f", {up}% of best cards are little-known" if up is not None else "")
    return f
def ending(r):  # the big ending: skipping, coming back later, a tie, a card below zero, and one player alone
    err = lambda seat, ok, what: ok or r.errors.append((seat, what))
    setup = """const {finale,arm}=await import('/js/finale.js'),S=await import('/tools/test/sim.js'),A=await import('/js/auction.js');let g,bad=()=>g.order.some(u=>A.scoreBuild(g,u).rows.some(x=>x.points<0));for(let i=0;i<900;i++){g=S.game({n:%d,events:'off',seed:'end'+i,strat:Array(%d).fill('random')}).g;if(bad())break}
      const C=['#2347ff','#ff4d5e','#00d68f'],sides=g.order.map((u,i)=>{const s=A.scoreBuild(g,u);return{who:'P'+i,color:C[i],g,u,s,final:Math.round(10*s.total+100*i)/10,plus:i?[['2 votes',10*i]]:[]}});window.cheers=0;window.finale=finale;window.sides=sides;let key='k1';window.show=(k,o={})=>{key=k;if(!o.late)arm(k);draw(o)};
      const draw=(o={})=>T.$('#app').replaceChildren(...finaleOf(o)),finaleOf=o=>[finale({key,draw:()=>draw(o),cheer:()=>window.cheers++,sides:o.solo?sides.slice(0,1):sides,best:o.solo?90:0,head:'x wins',lead:'',after:[]})].flat();window.redraw=draw;"""
    for seat, size, n in (("a", DESK, 3), ("b", PHONE, 2)):
        t = Tab(r, seat, size, speed=1); t.go("draft"); t.js(setup % (n, n) + "show('one');await testReal(2500)")
        err(seat, t.js("return !T.$('.end-card.on .tally:not(.down)')&&T.$$('.race strong').every(x=>x.innerText==='0.0')"), "the ending starts before anyone presses"); t.shot("unseen"); t.js("T.$('#reveal').click()")
        seen = []
        for i in range(3):
            time.sleep(.7); seen.append(t.js("return T.phase()")); t.shot(f"duel{i}")
        wide = t.js("return document.documentElement.scrollWidth-innerWidth"); err(seat, wide <= 0, f"the showdown is {wide}px too wide"); err(seat, set(seen) == {"showdown"}, f"no showdown: {seen}")
        err(seat, not t.js("return document.body.innerText.includes('x wins')"), "the winner is given away early")
        mid = t.js("const k=()=>T.$$('.end-card.on').length;const a=k();redraw();await testReal(200);return[a,k()]"); err(seat, bool(mid[1]), "a redraw broke the showdown")  # someone leaving redraws the page
        t.js("T.$('.skip').click();await testReal(500)"); err(seat, t.js("return !!T.$('.result')&&!T.$('.showdown')&&cheers===1"), "Skip didn't go to the result"); t.shot("result")
        err(seat, t.js("return document.querySelectorAll('.result .tally').length") == 8 * n, "cards are missing"); err(seat, t.js("return !!T.$('.tally .minus')||[...document.querySelectorAll('.tally strong')].some(x=>x.innerText.startsWith('-'))"), "no card below zero")
        wide = t.js("return document.documentElement.scrollWidth-innerWidth"); err(seat, wide <= 0, f"the result is {wide}px too wide")
        t.js("[...document.querySelectorAll('.result .tally')].find(x=>x.querySelector('strong').innerText.startsWith('-')).click();await testReal(400)"); t.shot("math")
        d = t.js("const n=s=>+s.replace(/[^\\d.-]/g,''),l=[...document.querySelectorAll('dialog.math dd')].map(x=>n(x.innerText));T.$('dialog.math .go').click();await testReal(100);return[Math.round(l.slice(0,-1).reduce((a,b)=>a+b,0)*10),Math.round(l.at(-1)*10),!!T.$('dialog.math')]"); err(seat, d[0] == d[1] and not d[2], f"the list doesn't add up or close: {d}")
        t.js("show('late',{late:true});await testReal(200)"); err(seat, t.js("return !!T.$('.result')"), "opening a finished game replays the showdown")
        t.js("show('alone',{solo:true});await testReal(1200)"); err(seat, t.js("return document.querySelectorAll('.race').length===1&&!!T.$('.race em')"), "the solo showdown is wrong"); t.shot("alone")
        # With friends: only the host can press, everyone else sees the same beat, and coming back in the middle gives nothing away
        x = t.js("""const bad=[],room={n:0,at:0},st=host=>({n:room.n,at:room.at,now:()=>performance.now(),host:'P0',next:host?async n=>{room.n=n;room.at=performance.now();app(host)}:null}),app=(host,k=host?'h':'g')=>T.$('#app').replaceChildren(...[finale({key:'live'+k,stage:st(host),sides,head:'x wins',lead:'',after:[],draw:()=>app(host,k),cheer(){}})].flat());
          app(false);if(T.$('#reveal')||T.$('.skip'))bad.push('a guest can move the ending');app(true);if(T.$('.skip'))bad.push('the host can skip for one screen only');
          for(let i=0;i<9;i++){const b=T.$('#reveal');if(!b)break;b.click();b.click();await testReal(120);if(room.n!==i+1)bad.push('press '+(i+1)+' led to '+room.n);if(i===3){const l=T.$$('.race strong').length;app(false,'back');if(!T.$('.showdown')||T.$$('.race').length!==l||T.$('.result'))bad.push('coming back shows the result');app(true)}if(T.$('.result'))bad.push('the result shows too early');room.at-=5000;app(true);await testReal(120)}
          await testReal(400);if(!T.$('.result'))bad.push('the ending never ends');app(false,'late');if(!T.$('.result'))bad.push('a finished game starts again');return bad.join('; ')""", 60); err(seat, not x, x)
    t.do("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}]); t.js("show('calm');await testReal(200)"); err("b", t.js("return !!T.$('.result')"), "reduced motion still gets the showdown")
def sums(r):  # points shown have to add up, labels have to follow the ratings, and glitched cards have to be a fair gamble
    t = Tab(r, "", speed=1); t.go("draft")
    s, l = t.js("const S=await import('/tools/test/sim.js');return[S.run(200),S.labels()]", 170)
    for x in (s["bad"], l["bad"]):
        if x: r.errors.append(("", x))
    fair = t.js("const A=await import('/js/auction.js');const Q=await import('/js/quiz.js');return [A,Q].map(m=>[m.GLITCH.reduce((a,b)=>a+b,0)/m.GLITCH.length,m.GLITCH.filter(x=>x>1).length-m.GLITCH.filter(x=>x<1).length])", 20)
    odd = t.js("""const P=await import('/js/pitch.js'),A=await import('/js/auction.js'),{DB,loadRest}=await import('/js/core.js');await loadRest();const bad=new Set();
      for(const id in DB.scores.shows){const l=P.mainsOf(id),ch=DB.anime[id].ch||[];if(ch.length&&!l.length)bad.add('no main character: '+DB.anime[id].t);if(l.length>6||l.some(c=>!ch[c[0]]||(ch.some(x=>x[4])&&!ch[c[0]][4])))bad.add('not a main character: '+DB.anime[id].t);
        for(const p of P.PITCHES)for(const k of ['anim','music'])if(P.fitOf(p,id,k)!==0)bad.add('a stamp on '+k)}
      const g={seed:'x',listOf:()=>'sgout',pitch:{a:'harem-classroom'}},s=(id,slot,ch)=>A.scorePick(g,'a',{id,slot,ch});
      if(s(52211,'laughs').fit<1)bad.add('Mashle is not funny');const d=s(4224,'lead',[0,1]),bench=s(4224,'lead',[0]).points-s(4224,'lead',[4]).points;if(!d.duo)bad.add('Taiga and Ryuuji are no duo');if(bench<2)bad.add('it does not matter who you cast');
      let n=0;for(const id in DB.scores.shows){const x=s(id,'story');if(x.fit<0){n++;if(x.plus[0][0]>=0)bad.add('a clash adds points')}}if(!n)bad.add('nothing ever clashes');return[...bad].slice(0,6).join('; ')""", 60)
    if odd: r.errors.append(("", odd))
    for where, (avg, tilt) in zip(("draft", "songs quiz"), fair):
        if abs(avg - 1) > .001 or tilt: r.errors.append(("", f"glitched cards in the {where} average x{avg}, with {tilt} more ups than downs"))
    r.info = f"cards {s['card']}, totals {s['total']}; {l['by']}"

ALL = {"tablerules": tablerules, "table": table, "stagerules": stagerules, "stages": stages, "ratingrules": ratingrules, "ourstages": ourstages, "openings": openings, "openings2": openings2, "openings3": openings3, "secrets": secrets, "secrets2": secrets2, "variety1": variety(1, 150), "variety2": variety(2, 200), "variety3": variety(3, 350), "sums": sums, "ending": ending, "odd": odd, "leaves": leaves, "pages": pages, "bids": bids, "nobids": nobids, "solo": solo, "songs": songs, "songsolo": songsolo, "songleave": songleave, "songbid": songbid(False), "songbidleave": songbid(True), "songsteal": songsteal, "songlobby": songlobby, "songmemory": songmemory, "songtap": songtap, "draftlobby": draftlobby, "songday": songday, "songstory": songstory, "songkinds": songkinds, "songours": songours, "songfull": songfull, "quiz": quiz, **{f"mix{i + 1}": mix(i) for i in range(3)}, "songmix": songmix("three"), "songmixtwo": songmix("two"), "songmixleave": songmix("leave"), "songmixnone": songmix("none"), "songmixlazy": songmix("lazy"), "films": films, "filmdark": filmdark, "filmdark2": filmdark2, "filmdark3": filmdark3, "filmdark4": filmdark4, "filmdark5": filmdark5, "filmdark6": filmdark6, "filmdark7": filmdark7, "filmevents": filmevents, "filmevents2": filmevents2, "filmlive": filmlive, "filmlive2": filmlive2, "filmlive3": filmlive3, "filmlive4": filmlive4, "filmlive5": filmlive5, "filmlive6": filmlive6, "filmlive7": filmlive7, "filmlive8": filmlive8, "filmlive9": filmlive9, "drawn": drawn, "fresh": fresh, **{f"person{i + 1}": person(i) for i in range(3)}, **{f"compare{i + 1}": compare(i) for i in range(3)}, "update": update, "cards": cards, "scenes": scenes, **{f"event_{k}": surprise(k) for k in ("blackout", "rush", "allstars", "dumpster", "double", "golden")}, **{f"balance{i + 1}": balance(i) for i in range(4)}, "balance_solo": balance_solo}


def clock(c, base):
    """The same fixed choices at normal speed and sped up have to end the same way."""
    def one(speed):
        r = Run(f"clock{speed}", c, base, speed)
        return auction(r, [("a", "yMarsss", "script", DESK), ("b", "sgout", "script", DESK)], fixed=True, results=False) if speed > 1 else slow(r)
    def slow(r):
        w = r.watch; r.watch = lambda t, d, on, **k: w(t, d, on, limit=900, stuck=60)
        return auction(r, [("a", "yMarsss", "script", DESK), ("b", "sgout", "script", DESK)], fixed=True, results=False)
    with cf.ThreadPoolExecutor() as ex: a, b = ex.map(one, (1, 8))
    print("same" if (a["log"], a["scores"]) == (b["log"], b["scores"]) else "DIFFERENT", json.dumps([a, b])[:3000])


def sheet(c, base):
    pics = sorted(p.name for p in SHOTS.glob("*.jpg"))
    (SHOTS / "sheet.html").write_text("<body style='margin:8px;background:#222;color:#fff;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:8px'>" + "".join(f"<div>{p[:-4]}<br><img src='{p}' style='height:210px'></div>" for p in pics), "utf-8")
    r = Run("sheet", c, base, 1); t = Tab(r, "", (1800, 1000))
    t.do("Page.navigate", url=base + "/tools/.cache/shots/sheet.html"); time.sleep(1.5)
    t.do("Emulation.setDeviceMetricsOverride", width=1800, height=int(t.js("return document.body.scrollHeight")) + 16, deviceScaleFactor=1, mobile=False)
    (SHOTS / "sheet.png").write_bytes(base64.b64decode(t.do("Page.captureScreenshot", format="png")["data"]))


CLOCKED = ("table", "stages", "ourstages", "openings", "openings2", "openings3", "secrets", "secrets2", *(f"filmlive{i}" for i in ("", *range(2, 10))), "filmdark", "filmdark2", "filmdark3", "filmdark4", "filmdark5", "filmdark6", "filmdark7", "filmevents", "filmevents2", "scenes", "drawn", "compare1", "compare2")  # these look at exact moments, and a busy computer makes them look too late. So they go last, one at a time
def main(only=None, speed=8, compare=False, workers=6):
    t0 = time.time(); shutil.rmtree(SHOTS, ignore_errors=True); SHOTS.mkdir(parents=True)
    srv = Server(("127.0.0.1", 0), functools.partial(Site, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base, c, failed = f"http://localhost:{srv.server_port}", Chrome(), 0
    try:
        if compare: clock(c, base); return 0
        def one(name, fresh=False):  # fresh: a browser of its own. One that has been open for long gets slow, and then exact moments look late
            t, b = time.time(), Chrome() if fresh else c
            try:
                r = Run(name, b, base, speed)
                try: ALL[name](r)
                except Exception as e: r.errors.append(("", str(e)))
                try: b.send("Target.disposeBrowserContext", browserContextId=r.ctx)
                except Exception: pass
            finally:
                if fresh: b.close()
            return r, time.time() - t
        def tell(r, s, word=None):
            print(f"{word or ('FAIL' if r.errors else 'ok  ')} {r.name:9} {s:5.0f}s  {r.info}", flush=True)
            for seat, e in list(dict.fromkeys(r.errors))[:12]: print(f"       {seat}: {e}" if seat else f"       {e}", flush=True)
        again = []
        todo = [n for n in ALL if not only or n in only]
        for names, many in ([n for n in todo if n not in CLOCKED], workers), ([n for n in todo if n in CLOCKED], 1):
          names, alone = list(names), many == 1
          with cf.ThreadPoolExecutor(many) as ex:
            for f in cf.as_completed([ex.submit(one, n, alone) for n in names]):
                r, s = f.result(); tell(r, s)
                if r.errors: again.append(r.name)
        for n in again:  # once more with nothing else running. What fails twice is broken, what passes now only had a busy computer
            r, s = one(n, True); tell(r, s, "STILL FAILS" if r.errors else "passed alone"); failed += bool(r.errors)
        sheet(c, base)
    finally:
        c.close(); srv.shutdown()
    print(f"{'PROBLEMS in ' + str(failed) if failed else 'All good'}, {time.time() - t0:.0f} seconds. Screenshots: tools/.cache/shots/sheet.png")
    return failed


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--only", help="names, separated by commas: " + ", ".join(ALL)); p.add_argument("--speed", type=float, default=8); p.add_argument("--clock", action="store_true", help="compare one game at normal speed and sped up (about 7 minutes)")
    a = p.parse_args()
    if not CHROME: sys.exit("Chrome isn't installed. Set CHROME to its path.")
    sys.exit(1 if main(a.only and a.only.split(","), a.speed, a.clock) else 0)
