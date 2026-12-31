"""Finds the beat of every song in a hidden browser, the way the site plays it, and writes data/beats.json: {song: [seconds from beat to beat, where the first one is]}.
Only for songs where the beat is certain. For the others the light on the table moves with how hard the song hits. No audio is saved.
Run: python -X utf8 tools/beats.py (only new songs), --all (everything again) or --test (against the songs measured by hand in tempo.py)"""
import concurrent.futures as cf, functools, json, pathlib, re, sys, threading, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import check as C, tempo
OUT, ALL = C.ROOT / "data/beats.json", C.ROOT / "tools/song_beats.json"  # what the site needs, and every number with how certain it is
SURE = .045  # every song in tempo.py above this comes out right
JS = """const K=await import('/js/clips.js'),l=%s,out={};
for(const id of l){try{const u=await K.link(id),b=await fetch(u).then(r=>r.arrayBuffer()).then(x=>new OfflineAudioContext(1,22050,22050).decodeAudioData(x)),a=b.getChannelData(0),R=22050,h=220,n=Math.floor(a.length/h)-1,dt=h/R;
// How much louder each moment is than the one before, in the bass and over all of it
let y=0,z=0;const lo=new Float64Array(n),hi=new Float64Array(n);for(let i=0;i<n;i++){let p=0,q=0;for(let j=i*h;j<(i+2)*h;j++){const x=a[j]||0;if(j<(i+1)*h){y+=.035*(x-y);p+=y*y}q+=(x-z)**2;z=x}lo[i]=Math.log(p/h+1e-6);hi[i]=Math.log(q/h/2+1e-7)}
const rise=e=>e.map((x,i)=>i>1?Math.max(0,x-Math.max(e[i-1],e[i-2])):0),A=rise(lo),B=rise(hi),sum=e=>e.reduce((x,y)=>x+y,0)/n,ma=sum(A)+1e-9,mb=sum(B)+1e-9,f=Float64Array.from({length:n},(_,i)=>Math.min(9,A[i]/ma)+Math.min(9,B[i]/mb));const mf=sum(f);
// Which tempo lines the most of these up, over the whole clip, and exactly where
const wave=T=>{let c=0,s=0;const w=2*Math.PI*dt/T;for(let i=0;i<n;i++){const v=f[i]-mf;c+=v*Math.cos(w*i);s+=v*Math.sin(w*i)}return[c/n/mf,s/n/mf]},size=T=>Math.hypot(...wave(T));
let best=0,T=.5;for(let bpm=70;bpm<=190;bpm+=.4){const t=60/bpm,x=(size(t)+.5*size(t/2)+.25*size(t/4))*Math.exp(-.5*(Math.log2(bpm/125)/.8)**2);if(x>best){best=x;T=t}}
for(let step=.002;step>1e-5;step/=2)for(const d of[-step,step])while(size(T+d)+.5*size((T+d)/2)>size(T)+.5*size(T/2))T+=d;
// The first beat: where the hits really are, from all of them folded onto one beat
const M=48,fold=new Float64Array(M);for(let i=0;i<n;i++)fold[Math.floor((i*dt/T%%1)*M)]+=f[i];const s3=i=>fold[(i+M-1)%%M]+fold[i]+fold[(i+1)%%M],top=[...fold.keys()].sort((x,y)=>s3(y)-s3(x))[0],all=fold.reduce((x,y)=>x+y,0);
out[id]=[+T.toFixed(5),+(((top+.5)/M*T+dt)%%T).toFixed(3),+(s3(top)/all-3/M).toFixed(3),+size(T).toFixed(3)]}catch(e){out[id]=String(e).slice(0,60)}}return out"""


def main():
    songs = ["d" + str(s["dz"]) if "dz" in s else "a" + str(s["ap"]) for s in json.loads((C.ROOT / "data/songs.json").read_text("utf-8"))]
    test = "--test" in sys.argv; have = json.loads(ALL.read_text("utf-8")) if ALL.exists() and not test and "--all" not in sys.argv else {}
    srv = C.Server(("127.0.0.1", 0), functools.partial(C.Site, directory=str(C.ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    c = C.Chrome(); r = C.Run("beats", c, f"http://localhost:{srv.server_port}", 1); lock = threading.Lock(); bad = {}; tabs = []
    for _ in range(4): t = C.Tab(r, "", speed=1); t.go("draft"); tabs.append(t)
    cuts = tabs[0].js("const K=await import('/js/clips.js');return Object.fromEntries(%s.filter(K.cut).map(i=>[i,K.CUTS?.[i]||1]))" % json.dumps(songs))
    todo = [i for i in dict.fromkeys(songs) if i not in have and (not test or i in cuts)]; todo.sort(key=lambda i: i[0] == "a")
    parts = [todo[i:i + 6] for i in range(0, len(todo), 6)]
    def work(t):
        while True:
            with lock:
                if not parts: return
                p = parts.pop(0)
            try: got = t.js(JS % json.dumps(p), 120)
            except Exception as e: got = {i: str(e)[:60] for i in p}
            with lock:
                have.update({k: v for k, v in got.items() if isinstance(v, list)}); bad.update({k: v for k, v in got.items() if not isinstance(v, list)})
                if not test: ALL.write_text(json.dumps(have, separators=(",", ":")), "utf-8")
            if p[0] not in cuts and p[0][0] == "a": time.sleep(12)  # Apple allows about 20 a minute
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(work, tabs))
    c.close(); srv.shutdown(); print(f"{len(have)} measured, {len(bad)} failed", list(bad.items())[:5])
    if test:
        for i, v in have.items():
            name = cuts[i]; want = next((x for k, x in tempo.BEAT.items() if k == name), None); ratio = want and v[0] / want; off = (10 - v[1]) / v[0]; off = (off - round(off)) * v[0] * 1000
            print(f"{i:12} {str(name):22} {60 / v[0]:6.1f}/min first {v[1]:.3f} sure {v[2]:.3f}  drop {off:+5.0f} ms  {f'by hand {60 / want:6.1f} ratio {ratio:.3f}' if want else ''}")
        return
    slow = lambda t, first: [round(t * 2, 5) if t < .42 else t, round(first, 3)]  # the light breathes, so with a quick beat it takes every second one
    good = {k: slow(*v[:2]) for k, v in have.items() if v[2] >= SURE} | {k: slow(tempo.BEAT[n], 10 % (tempo.BEAT[n] * (2 if tempo.BEAT[n] < .42 else 1))) for k, n in cuts.items() if n in tempo.BEAT}  # these drop at 10 seconds, on a beat
    OUT.write_text(json.dumps(good, separators=(",", ":")), "utf-8"); print(f"{len(good)} of {len(have)} songs have a certain beat, {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__": main()
