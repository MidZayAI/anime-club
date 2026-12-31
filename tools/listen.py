"""Measure every song's clip in a hidden browser, the way the site plays it: tempo, loudness, brightness, how much hits, how much it changes, and major or minor.
Only the numbers are kept, in tools/song_sound.json. No audio is saved. Run: python -X utf8 tools/listen.py (only songs without numbers yet)"""
import concurrent.futures as cf, functools, json, pathlib, sys, threading, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import check as C
OUT = C.ROOT / "tools/song_sound.json"
JS = """const K=await import('/js/clips.js'),l=%s,out={};
const fft=(re,im)=>{const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len;for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){const c=Math.cos(a*k),s=Math.sin(a*k),p=i+k,q=p+len/2,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}};
const MA=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MI=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17],corr=(a,b)=>{const ma=a.reduce((x,y)=>x+y)/12,mb=b.reduce((x,y)=>x+y)/12;let p=0,q=0,r=0;for(let i=0;i<12;i++){p+=(a[i]-ma)*(b[i]-mb);q+=(a[i]-ma)**2;r+=(b[i]-mb)**2}return p/Math.sqrt(q*r+1e-9)};
for(const id of l){try{const u=await K.link(id),r=await fetch(u,{headers:{Range:'bytes=0-330000'}}).catch(()=>fetch(u)),buf=await r.arrayBuffer(),b=await new OfflineAudioContext(1,22050,22050).decodeAudioData(buf),a=b.getChannelData(0),R=22050,N=4096,win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),ch=Array(12).fill(0),db=[];let cen=0,tot=0,hi=0,all=0;
for(let s=0;s+N<=a.length;s+=N){const re=new Float64Array(N),im=new Float64Array(N);let e=0;for(let i=0;i<N;i++){re[i]=a[s+i]*win[i];e+=a[s+i]**2}db.push(10*Math.log10(e/N+1e-7));fft(re,im);let m=0,c=0;for(let k=4;k<N/2;k++){const p=Math.hypot(re[k],im[k]),f=k*R/N;m+=p;c+=p*f;all+=p*p;if(f>2500)hi+=p*p;if(f>60&&f<2000)ch[((Math.round(12*Math.log2(f/440))%%12)+12+9)%%12]+=p}if(e/N>1e-5){cen+=c/m;tot++}}
let mj=-1,mn=-1;for(let k=0;k<12;k++){const x=ch.map((_,i)=>ch[(i+k)%%12]);mj=Math.max(mj,corr(x,MA));mn=Math.max(mn,corr(x,MI))}
const h=441,env=[];for(let s=0;s+h<=a.length;s+=h){let e=0;for(let i=s;i<s+h;i++)e+=(a[i]-(a[i-1]||0))**2;env.push(Math.log(e/h+1e-7))}let on=0,cnt=0;const fl=env.map((x,i)=>i?Math.max(0,x-env[i-1]):0),mean=fl.reduce((x,y)=>x+y,0)/fl.length;for(let i=2;i<fl.length-2;i++)if(fl[i]>mean*2.2&&fl[i]>.35&&fl[i]>=fl[i-1]&&fl[i]>=fl[i+1]){on++}
const d=K.findDrop(b),srt=[...db].sort((x,y)=>x-y);out[id]=[Math.round(60/d.pulse),+(db.reduce((x,y)=>x+y,0)/db.length).toFixed(1),Math.round(cen/tot),+(on/(a.length/R)).toFixed(2),+(srt[Math.floor(srt.length*.9)]-srt[Math.floor(srt.length*.1)]).toFixed(1),+(mj-mn).toFixed(3),+(100*hi/all).toFixed(1)]}catch(e){out[id]=String(e).slice(0,60)}}return out"""
def main():
    have = json.loads(OUT.read_text("utf-8")) if OUT.exists() else {}
    ids = [("d" + str(s["dz"])) if "dz" in s else "a" + str(s["ap"]) for s in json.loads((C.ROOT / "data/songs.json").read_text("utf-8"))]
    todo = [i for i in dict.fromkeys(ids) if i not in have]; todo.sort(key=lambda i: i[0] == "a")
    if "--first" in sys.argv: todo = todo[:int(sys.argv[-1])]
    srv = C.Server(("127.0.0.1", 0), functools.partial(C.Site, directory=str(C.ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    c = C.Chrome(); r = C.Run("listen", c, f"http://localhost:{srv.server_port}", 1); lock = threading.Lock(); bad = {}
    parts = [todo[i:i + 6] for i in range(0, len(todo), 6)]; tabs = []
    for _ in range(4): t = C.Tab(r, "", speed=1); t.go("draft"); tabs.append(t)
    def work(t):
        while True:
            with lock:
                if not parts: return
                p = parts.pop(0)
            try: got = t.js(JS % json.dumps(p), 120)
            except Exception as e: got = {i: str(e)[:60] for i in p}
            with lock:
                have.update({k: v for k, v in got.items() if isinstance(v, list)}); bad.update({k: v for k, v in got.items() if not isinstance(v, list)}); OUT.write_text(json.dumps(have, separators=(",", ":")), "utf-8")
            if p[0][0] == "a": time.sleep(12)
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(work, tabs))
    c.close(); print(f"{len(have)} measured, {len(bad)} failed", list(bad.items())[:5])
if __name__ == "__main__": main()
