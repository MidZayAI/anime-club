import {mixer,quietWhen,volume,wake} from "./sound.js";
import {SONGS,TENS} from "./signature.js";
// Song clips: one player, unlocked by a tap. Links to clips run out after a while, so each song gets a fresh one from Deezer or Apple.
let stopAt=null,unlocked=false,loud=false,want=0; // want: counts what was asked for last, so a slow clip can't start over a newer one
// The clip goes through the page's mixer, for the volume slider (iPhones ignore audio.volume) and the sound wave. A browser that refuses that gets the plain player.
let audio=null,plain=false,source=null,gate=null,fade=null,ears=null,bins=null;
function make(){audio=new Audio();audio.preload="auto";if(!plain)audio.crossOrigin="anonymous";const a=audio;
  // Something outside the page stopped the song (a call, another app, headphones): try once to carry on, otherwise the next tap does it
  a.addEventListener("pause",()=>{if(a!==audio||!asked?.over||!asked.on||asked.mine!==want||stopAt==null||asked.off||a.ended)return;asked.off=true;setTimeout(revive,400)});
  a.addEventListener("timeupdate",()=>{if(a===audio&&!fade)a.volume=Math.min(1,loudness*volume("music"));if(a===audio&&stopAt!=null&&a.currentTime>=stopAt)a.pause();
    // A repeating clip fades out and back in where it starts over, so the join isn't a jump
    if(a===audio&&fade&&a.loop&&loud&&a.duration>5){const left=a.duration-a.currentTime;if(!seam&&left<.7){seam=1;level(.05*rest,Math.max(.05,left-.05))}else if(seam&&left>1){seam=0;level(rest,.5)}}})}
make();
quietWhen(()=>!loud&&(stopAt!=null&&!audio.paused||twisting())); // no sound effects over a clip while you're listening for it
function wire(){if(source||plain)return;const m=mixer();if(!m)return;
  try{source=m.ctx.createMediaElementSource(audio);fade=m.ctx.createGain();ears=m.ctx.createAnalyser();ears.fftSize=1024;ears.smoothingTimeConstant=.78;ears.minDecibels=-82;ears.maxDecibels=-18;bins=new Uint8Array(ears.frequencyBinCount);gate=m.ctx.createGain();open();source.connect(gate).connect(fade);fade.connect(ears);fade.connect(m.music);fade.gain.value=loudness;audio.volume=1}catch{source=null}}
let rest=1,seam=0; // rest: how loud the clip should be. seam: a repeating clip is fading over its end
let loudness=1; // the plain player has no mixer, so it follows the slider here
const level=(v,secs=0)=>{loudness=v;if(fade){const g=fade.gain,t=mixer().ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(secs?g.value:v,t);if(secs)g.linearRampToValueAtTime(v,t+secs)}else audio.volume=Math.min(1,v*volume("music"))};
const SILENCE="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
// The song that should be playing: what run() was asked for. off: it isn't, because the browser wants a tap first or something stopped it.
let asked=null;
// The first tap lets the page play sound. It never touches a song that's already there: a bid can be somebody's first tap.
export function unlock(){wake();wire();if(revive()||unlocked)return;unlocked=true;if(!audio.paused||stopAt!=null)return;const quick=!!audio.src;if(!quick)audio.src=SILENCE;audio.play().catch(()=>{});if(quick)audio.pause()}
// Brings the song back where everyone else is. Has to run inside a tap, so play() comes first.
function revive(){const l=asked;if(!l?.off||l.mine!==want||stopAt==null||!audio.src)return false;l.off=false;unlocked=true;
  const m=!plain&&source&&mixer(),p=audio.play();if(audio.readyState){const t=Math.max(0,l.at());try{audio.currentTime=l.secs?0:t%(audio.duration||30)}catch{}}level(l.v,.15);cover();rest=l.v;
  Promise.all([p,m&&m.ctx.state!=="running"?m.ctx.resume():0]).then(()=>{if(asked===l&&l.mine===want)l.on=true,cover(),together(l),dispatchEvent(new Event("club-sound"))}).catch(()=>{if(asked===l){l.on=false;l.off=true}});return true}
for(const e of["click","keydown","touchend"])addEventListener(e,()=>{if(asked?.off){wake();wire();revive()}},true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&asked?.off)revive()});
// Whether this browser still waits for a tap before it lets the page play anything
export const needsTap=()=>navigator.userActivation?!navigator.userActivation.hasBeenActive:false;
export const relock=()=>{unlocked=true;wake();wire()};
// Songs with a cut of their own, made from the whole song around its best moment (tools/songcut.py), which is CUT seconds in
export const CUT=10,CUTS={d1143848452:"kaikaikitan",d2665289662:"the-world",d976093942:"hikaru-nara",d1006876532:"tank",d1631576052:"the-rumbling",d1093334492:"gurenge",d121134202:"blue-bird",d2618011022:"kawaki",d3416112701:"kawaii-kaiwai",d4381161751:"ninety-nine",d1701852587:"mixed-nuts",d1212802752:"iro-kousui",d976086872:"love-dramatic",d975968052:"unravel",d976378422:"crossing-field",d2044744267:"seishun-complex",d1946911957:"kick-back",d2284928197:"fukashigi",d136341550:"my-generation",d1863872967:"night-dancer-big",d3024903811:"otonoke",d2449469235:"yuusha",d638083352:"running-in-the-90s",d976040302:"silhouette",d1100592452:"haruka-kanata",a489777848:"ask-dna",d1581982082:"koi-no-yukue",d3423410251:"ao-to-kirameki",d3902497081:"daddy",d2044744337:"karakara",d4381161651:"mob-99",d472698952:"guren-no-yumiya",d1236495642:"boku-no-sensou",d975905312:"kimi-no-sei",d3540533651:"iris-out"};
const links=new Map(),files=new Map();
export const cut=id=>!!CUTS[id];
export function link(id){const n=CUTS[id];if(!n)return preview(id);
  if(!files.has(id)){const f=n+".mp3",p=fetch(new URL("audio/"+f+(window.FILES?.[f]?"?v="+window.FILES[f]:""),document.baseURI)).then(r=>r.ok?r.blob():Promise.reject(Error("cut"))).then(b=>URL.createObjectURL(b));files.set(id,p);p.catch(()=>files.delete(id))}return files.get(id)}
function preview(id){const old=links.get(id);if(old&&Date.now()-old.t<6e5)return old.p;
  const deezer=id[0]==="d",n=id.slice(1),p=new Promise((ok,no)=>{const cb="clip"+n+Math.random().toString(36).slice(2,7),s=document.createElement("script"),end=()=>{clearTimeout(t);delete window[cb];s.remove()},t=setTimeout(()=>{end();window[cb]=()=>{};no(Error("slow"))},9000);
    window[cb]=d=>{end();const u=deezer?d.preview:d.results?.[0]?.previewUrl;u?ok(u):no(Error("no preview"))};s.onerror=()=>{end();no(Error("blocked"))};s.src=deezer?`https://api.deezer.com/track/${n}?output=jsonp&callback=${cb}`:`https://itunes.apple.com/lookup?id=${n}&country=jp&callback=${cb}`;document.head.append(s)});
  links.set(id,{t:Date.now(),p});p.catch(()=>links.delete(id));return p}
const stale=()=>Object.assign(Error("a newer clip took over"),{name:"AbortError"});
export async function cue(id){const url=await link(id);if(audio.src!==url){audio.src=url;audio.load()}}
// Starting takes a moment, more on a slow phone, so a song everyone shares can end up behind. Once it plays, move it to where the others are.
function together(l,tries=3){const near=l.left&&l.left()>.8?.06:.35;if(!l.shared||!tries)return;setTimeout(()=>{if(asked!==l||l.mine!==want||l.off||audio.paused||audio.seeking)return asked===l&&!l.off&&together(l,tries-1);
  const long=audio.duration||30,t=l.at()%long,off=t-audio.currentTime;if(Math.abs(off)>near&&Math.abs(off)<long-1){audio.currentTime=Math.min(long-.1,t+.05);together(l,tries-1)}setTimeout(()=>asked===l&&cover(),120)},500)}
// secs: stop after this many seconds, or 0 to repeat. at(): where to start. over: sound effects stay on. up: seconds to fade in.
async function run(id,{secs=0,at=()=>0,over=false,up=0,v=1,shared=false,left=null,drop=0,rise=null}){
  const mine=++want,me=asked={mine,id,at,over,v,secs,shared,left,drop,rise,off:false},url=await link(id);if(mine!==want)throw stale();
  const go=async()=>{dry();audio.playbackRate=1;audio.preservesPitch=audio.webkitPreservesPitch=true;wire();endPart(.5);calmDown();open();if(audio.src!==url){audio.src=url;audio.load()}loud=over;audio.loop=!secs;stopAt=secs||1e9;
    if(audio.readyState<1&&at())await new Promise((ok,no)=>{audio.addEventListener("loadedmetadata",ok,{once:true});audio.addEventListener("error",()=>no(Object.assign(Error("clip"),{name:"NotSupportedError"})),{once:true});setTimeout(()=>{if(mine===want&&audio.readyState<1){audio.load()}},3000);/* a clip that got stuck gets a second chance */setTimeout(()=>no(Error("slow")),9000)});if(mine!==want)throw stale();
    const t=Math.max(0,at());audio.currentTime=secs?t:t%(audio.duration||30);level(up?0:v);cover();await audio.play();me.on=true;cover();together(me);if(up)level(v,up);rest=v};
  try{await go()}catch(e){if(e.name==="NotAllowedError")me.off=true;if(plain||e.name!=="NotSupportedError"||mine!==want)throw e;plain=true;source=gate=fade=ears=null;make();await go()}
  // Playing into a mixer that's still asleep makes no sound, so ask for a tap.
  const m=!plain&&source&&mixer();if(m&&m.ctx.state!=="running"){await Promise.race([m.ctx.resume(),new Promise(r=>setTimeout(r,400))]).catch(()=>{});if(m.ctx.state!=="running"&&mine===want){me.off=true;me.on=false;audio.pause();throw Object.assign(Error("tap"),{name:"NotAllowedError"})}}}
export const play=(id,secs)=>run(id,{secs});

// ---- the build-up in the playlist draft: the song already runs behind closed doors, but without a sound, so nobody can tell what it is. All of it is there at the drop, exactly on time.
// left(): seconds until the drop. drop: where that is in the clip. Call cover again whenever something moved: it works everything out from the time.
let later=0;
function open(){clearTimeout(later);if(!gate)return;const t=mixer().ctx.currentTime;gate.gain.cancelScheduledValues(t);gate.gain.setValueAtTime(1,t)}
export function cover(){
  const l=asked;if(!l?.left||l.mine!==want)return;let n=l.left();const own=l.drop-audio.currentTime;if(Math.abs(own-n)<.4)n=own; // on the beat this page really hears
  if(l.rise&&gate&&!water){dry();swell=water=mixer().ctx.createBiquadFilter();water.type="lowpass";water.Q.value=.8;gate.disconnect();gate.connect(water).connect(fade)}const deep=l.rise&&water&&water===swell&&water.frequency;
  if(n<=.03){if(deep&&deep.value<19000){deep.cancelScheduledValues(0);deep.value=2e4}return open()}if(!gate){clearTimeout(later);level(0);later=setTimeout(()=>asked===l&&level(l.v),n*1000);return}
  const t=mixer().ctx.currentTime,g=gate.gain;clearTimeout(later);g.cancelScheduledValues(t);if(deep){ // out of nothing, first only the deep part of it, and then more and more
    const [long,v0,v1,hz0,hz1]=l.rise,w=Math.max(0,n-long),p=Math.max(0,1-n/long),end=t+n-.02;if(w){g.setValueAtTime(0,t);g.setValueAtTime(0,t+w);g.linearRampToValueAtTime(v0,t+w+.08)}else g.setValueAtTime(v0*(v1/v0)**p,t);g.exponentialRampToValueAtTime(v1,end);g.linearRampToValueAtTime(1,t+n);
    deep.cancelScheduledValues(t);deep.setValueAtTime(hz0*(hz1/hz0)**p,t);if(w)deep.setValueAtTime(hz0,t+w);deep.exponentialRampToValueAtTime(hz1,end);deep.exponentialRampToValueAtTime(2e4,t+n);return}
  g.setValueAtTime(0,t);g.setValueAtTime(0,t+n-.02);g.linearRampToValueAtTime(1,t+n)}
/* The best moment for a drop: where a clip gets loud and stays loud, right on a beat. pulse: seconds from one beat to the next, for the drums that lead up to it. Every page works it out for itself and gets the same.
   The songs from the draft have theirs picked by hand. */
export const LEADIN=6;
const known=Object.fromEntries([...Object.values(SONGS),...Object.values(TENS)].map(([id,at])=>[id,at])),drops=new Map(),usual={at:9,pulse:.5};
for(const id in CUTS)known[id]=CUT;
export function findDrop(b,at){
  const R=b.sampleRate,a=b.getChannelData(0),w=Math.floor(R*.02),n=Math.floor(a.length/w),all=new Float64Array(n+1),low=new Float64Array(n);let y=0;
  for(let i=0;i<n;i++){let s=0,k=0;for(let j=i*w;j<(i+1)*w;j+=3){y+=.06*(a[j]-y);s+=a[j]*a[j];k+=y*y}all[i+1]=all[i]+s;low[i]=k}
  const mean=(p,q)=>{const i=Math.max(0,Math.round(p/.02)),j=Math.min(n,Math.round(q/.02));return(all[j]-all[i])/Math.max(1,j-i)+1e-6},db=x=>10*Math.log10(x),end=n*.02;
  // The hardest hit near t: how much louder this moment is than the one before, mostly in the bass
  const hit=(t,r)=>{let best=0,out=t;for(let i=Math.max(4,Math.round((t-r)/.02));i<=Math.min(n-4,Math.round((t+r)/.02));i++){const x=(low[i]+low[i+1]+low[i+2])/(low[i-1]+low[i-2]+low[i-3]+1e-3)*Math.sqrt(low[i]+low[i+1]+1e-6);if(x>best){best=x;out=i*.02}}return out};
  if(!at){let best=-1e9;at=Math.min(usual.at,end/2);for(let t=LEADIN+.2;t<end-9;t+=.1){const now=db(mean(t,t+3.5)),x=now+.55*Math.min(10,Math.max(0,now-db(mean(t-2,t-.1))))-.06*t;if(x>best){best=x;at=t}}at=hit(at,.35)}
  // The time between beats: how far the clip has to be shifted to land on itself again, over eight beats, so it's exact
  const up=Array.from(low,(x,i)=>i?Math.max(0,Math.log(x+1e-3)-Math.log(low[i-1]+1e-3))+Math.max(0,Math.log(all[i+1]-all[i]+1e-2)-Math.log(all[i]-all[i-1]+1e-2)):0),mid=up.reduce((x,y)=>x+y,0)/n,same=Array.from({length:310},(_,k)=>{let x=0;for(let i=0;i+k<n;i++)x+=(up[i]-mid)*(up[i+k]-mid);return x/Math.max(1,n-k)}),near=x=>{const i=Math.floor(x);return same[i]+(same[i+1]-same[i])*(x-i)};
  let pulse=.5,most=-1e9;for(let bpm=84;bpm<=168;bpm+=.5){const k=3000/bpm;let x=0;for(let m=1;m<=8;m++)x+=near(k*m);x*=Math.exp(-.5*(Math.log2(bpm/120)/.9)**2);if(x>most){most=x;pulse=60/bpm}}
  return{at,pulse}}
export function dropOf(id){if(!drops.has(id))drops.set(id,{p:data(id).then(b=>{raw.delete(id);return drops.get(id).got=findDrop(b,known[id])}).catch(()=>{const x={...usual,at:known[id]||usual.at};setTimeout(()=>drops.delete(id),60000);return x})});return drops.get(id).p}
export const pulseOf=id=>drops.get(id)?.got?.pulse||usual.pulse;

// ---- the sound twists: the clip is loaded as data, so it can go backwards, run too fast, share the speakers or sit underwater
const raw=new Map();let odd=null; // odd: the twisted clip that's playing
function data(id){if(raw.has(id))return raw.get(id);const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const p=link(id).then(u=>fetch(u)).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error("clip"))).then(b=>new Promise((ok,no)=>new O(2,44100,44100).decodeAudioData(b,ok,no)));
  raw.set(id,p);p.catch(()=>raw.delete(id));while(raw.size>4)raw.delete(raw.keys().next().value);return p} // decoded clips are big, so only a few are kept
const idsOf=q=>[q.s,q.s2].filter(Boolean);
export const warm=q=>Promise.all(idsOf(q).map(data));
export const CLEAR=12; // seconds until an underwater song is clear
function flip(b,secs,c,off=0){const skip=Math.floor(off*b.sampleRate),n=Math.min(b.length-skip,Math.floor(secs*b.sampleRate)),o=c.createBuffer(b.numberOfChannels,n,b.sampleRate);for(let k=0;k<b.numberOfChannels;k++){const a=b.getChannelData(k),z=o.getChannelData(k);for(let i=0;i<n;i++)z[i]=a[skip+n-1-i]}return o}
function calmDown(out=.04){if(!odd)return;const{bus,from}=odd,c=mixer().ctx,t=c.currentTime;odd=null;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(0,t+out);for(const s of from)try{s.stop(t+out+.02)}catch{}}
// The first moment that's about as loud as the rest of the clip. Some fade in, and then a quarter of a second is silence.
const starts=new WeakMap();
export function loudAt(b){if(starts.has(b))return starts.get(b);const a=b.getChannelData(0),w=Math.floor(b.sampleRate*.05),l=[];for(let i=0;i+w<=a.length;i+=w){let s=0,n=0;for(let j=i;j<i+w;j+=6,n++)s+=a[j]*a[j];l.push(s/n)}
  const need=l.reduce((x,y)=>x+y,0)/(l.length||1),near=i=>(l[i]+l[i+1]+l[i+2]+l[i+3]+l[i+4])/5;let at=-1,top=0;
  for(let i=0;i<240&&i+5<l.length;i++){if(l[i]>.3*need&&near(i)>.6*need){at=i;break}if(l[i]>.5*near(i)&&near(i)>near(top))top=i}at=(at<0?top:at)*.05;starts.set(b,at);return at} // a slow build-up starts at its loudest early moment
export const twist=(q,secs)=>sound(q,secs);
// Bid on seconds: exactly this long, from a moment you can hear, and an underwater clip never clears up
export const snip=(q,secs,w)=>sound({s:q.s,q:w,v:q.v},secs,true);
async function sound(q,secs,exact){
  const mine=++want;audio.pause();calmDown();const bufs=await warm(q);if(mine!==want)throw stale();
  const m=mixer(),asleep=()=>Object.assign(Error("tap"),{name:"NotAllowedError"});if(!m)throw asleep();wire();const c=m.ctx;
  if(c.state!=="running"){await Promise.race([c.resume(),new Promise(r=>setTimeout(r,400))]).catch(()=>{});if(mine!==want)throw stale();if(c.state!=="running")throw asleep()}
  const bus=c.createGain(),t=c.currentTime+.03,end=t+secs,g=bus.gain,top=q.q==="two"?.75:1;let into=bus;
  if(q.q==="under"){into=c.createBiquadFilter();into.type="lowpass";into.Q.value=.7;into.frequency.setValueAtTime(exact?420:170,t);if(!exact){into.frequency.exponentialRampToValueAtTime(900,t+CLEAR*.6);into.frequency.exponentialRampToValueAtTime(18000,t+CLEAR)}into.connect(bus)}
  const from=bufs.map(b=>{const s=c.createBufferSource(),off=exact?loudAt(b):0;s.buffer=q.q==="back"?flip(b,secs,c,off):b;s.loop=true;s.playbackRate.value=q.q==="speed"?q.v:1;s.connect(into);s.start(t,q.q==="back"?0:off);s.stop(end+.05);return s});
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(top,t+(exact?.008:.03));g.setValueAtTime(top,end-(exact?.012:.1));g.linearRampToValueAtTime(0,end);if(ears)bus.connect(ears);bus.connect(m.music);odd={bus,from,end,kind:q.q||"snip",start:t};loud=false}
const twisting=()=>!!odd&&mixer().ctx.currentTime<odd.end;
// ---- the songs under the signature entrances. at: the second in the clip that should hit when the card lands. Loaded a round ahead, and only the part that's heard is kept, up to the end of the clip.
export const LEAD=2.7,TAIL=2.7; // the song builds up for as long as the card takes to land, and stays loud until the opening is over
const LONGEST=19,LOW=.5,FADE=4; // then it plays on quietly and fades out slowly. A clip that ends sooner skips the quiet part
const own=id=>id==="silent-voice.mp3"; // it has its own buildup, so it plays as it is
const intros=new Map();let intro_=null;
export function prepare(id,at,tail=TAIL){const old=intros.get(id);if(old){intros.delete(id);intros.set(id,old);return old.p}const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,x={got:null};
  x.p=(id.endsWith(".mp3")?Promise.resolve(new URL("../audio/"+id,import.meta.url)):preview(id)).then(u=>fetch(u)).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error("clip"))).then(b=>new Promise((ok,no)=>new O(2,1,32000).decodeAudioData(b,ok,no))).then(b=>{
    // Find the exact start of the beat near "at": browsers unpack a clip a few hundredths of a second apart
    const R=b.sampleRate,a=b.getChannelData(0),power=(t,s)=>{let y=0,n=0;for(let i=Math.floor(t*R),e=i+s*R;i<e;i+=3,n++)y+=(a[i]||0)**2;return y/n};let best=0,hit=at;
    for(let d=-.09;d<=.09;d+=.004){const y=power(at+d,.03)/(power(at+d-.03,.03)+1e-5);if(y>best){best=y;hit=at+d}}
    const from=Math.max(0,Math.floor((hit-LEAD)*R)),n=Math.min(b.length-from,Math.floor((LEAD+LONGEST)*R)),cut=new O(b.numberOfChannels,1,R).createBuffer(b.numberOfChannels,n,R);
    for(let c=0;c<b.numberOfChannels;c++)cut.getChannelData(c).set(b.getChannelData(c).subarray(from,from+n));let top=.01;for(let c=0;c<cut.numberOfChannels;c++)for(const y of cut.getChannelData(c).subarray(0,Math.floor((LEAD+tail)*R)))if(y>top)top=y;return x.got={cut,lead:hit-from/R,own:own(id),v:Math.min(3,.25/Math.sqrt(power(hit,2)+1e-6),(own(id)?.95:tail<TAIL?.75:.6)/top)}});
  intros.set(id,x);x.p.catch(()=>intros.delete(id));while(intros.size>9)intros.delete(intros.keys().next().value);return x.p}
// Muffled and quiet at first, opening up, a split second of nothing, and then all of it as the card lands. Gives how many seconds it plays after landing, or 0 if the song isn't ready. lead, tail: seconds before and after the landing. desk: another context, for tests.
export function intro(id,{lead=LEAD,tail=TAIL,desk}={}){
  const x=intros.get(id)?.got,m=desk||mixer();if(!x||!m||(!desk&&(m.ctx.state!=="running"||!volume("music"))))return 0;stopIntro(.5);
  const c=m.ctx,t=c.currentTime+.01,hit=t+lead,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),v=x.v,to=(y,at)=>g.gain.linearRampToValueAtTime(y,at);s.buffer=x.cut;f.type="lowpass";f.Q.value=.9;
  f.frequency.setValueAtTime(x.own?20000:320,t);if(!x.own){f.frequency.exponentialRampToValueAtTime(1500,hit-.16);f.frequency.setValueAtTime(20000,hit-.03)}
  g.gain.setValueAtTime(0,t);if(x.own)to(v,t+.1);else{to(.6*v,t+lead*.19);to(.8*v,hit-.2);to(0,hit-.13);g.gain.setValueAtTime(0,hit-.02);to(v,hit-.005)}const rest=x.cut.duration-x.lead,fade=Math.min(FADE,rest*.55),low=rest<tail+FADE?v:v*LOW,out=hit+rest-fade,down=Math.min(hit+tail+1.5,out);g.gain.setValueAtTime(v,Math.min(hit+tail,out-.5));to(low,down);g.gain.setValueAtTime(low,Math.max(down,out));to(0,hit+rest-.05);
  s.connect(f).connect(g).connect(m.music);s.start(t,Math.max(0,x.lead-lead));if(!desk)intro_={g,s,c};return rest}
export function stopIntro(secs=.15){if(!intro_)return;const{g,s,c}=intro_,t=c.currentTime;intro_=null;try{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+secs);s.stop(t+secs+.05)}catch{}}
addEventListener("hashchange",()=>stopIntro(.6));

// ---- the song fight changes songs on every knockout, so all of them are loaded ahead, and only the part that's heard is kept.
// l: [{id, secs}], the next one first. Three load at a time. Without a list everything is thrown away.
const reel=new Map();let reels=0,part=null;
export function stock(l){const mine=++reels;reel.clear();if(!l)return;const todo=[...l],start=x=>{let ok,no;const p=new Promise((a,b)=>{ok=a;no=b});p.catch(()=>{});reel.set(x.id,p);return{...x,ok,no}},jobs=todo.map(start);
  const work=async()=>{for(let x;mine===reels&&(x=jobs.shift());)try{const b=await data(x.id);raw.delete(x.id);const a=b.getChannelData(0);let e=0,n=0;for(let i=0;i<a.length;i+=7,n++)e+=a[i]**2;
    const {at,pulse}=findDrop(b,known[x.id]),secs=Math.min(b.duration,x.secs+.6),from=Math.floor(Math.max(0,Math.min(at-.25,b.duration-secs))*b.sampleRate),len=Math.min(b.length-from,Math.ceil(secs*b.sampleRate)),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,cut=new O(b.numberOfChannels,1,b.sampleRate).createBuffer(b.numberOfChannels,len,b.sampleRate);
    for(let c=0;c<b.numberOfChannels;c++)cut.getChannelData(c).set(b.getChannelData(c).subarray(from,from+len));x.ok({b:cut,pulse,v:Math.min(1.6,Math.max(.35,.17/Math.sqrt(e/n+1e-6)))})}catch(e){x.no(e)}};
  for(let i=0;i<3;i++)work()}
// Changes to a stocked song at once. The one before it plays on until this one is ready.
export async function swap(id,at){
  const mine=++want;asked=null;const x=await (reel.get(id)||Promise.reject(Error("not stocked")));if(mine!==want)throw stale();const m=mixer(),asleep=()=>Object.assign(Error("tap"),{name:"NotAllowedError"});if(!m)throw asleep();
  wire();calmDown();const c=m.ctx;if(c.state!=="running"){await Promise.race([c.resume(),new Promise(r=>setTimeout(r,400))]).catch(()=>{});if(mine!==want)throw stale();if(c.state!=="running")throw asleep()}
  if(!audio.paused){level(0,.25);setTimeout(()=>{if(mine===want||part)audio.pause()},250)}stopAt=null;endPart(.22);
  const s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+.02,from=Math.max(0,at());s.buffer=x.b;s.loop=true;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(x.v,t+.12);s.connect(g);if(ears)g.connect(ears);g.connect(m.music);s.start(t,from%x.b.duration);part={s,g,c,id,from:0,t,said:from};loud=true;return x}
function endPart(secs){if(!part)return;const{s,g,c}=part,t=c.currentTime;part=null;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+secs);try{s.stop(t+secs+.05)}catch{}}
// Which song is playing right now, and where in its clip
export const where=()=>part?{id:part.id,at:(part.said+part.c.currentTime-part.t)%part.s.buffer.duration}:playing()&&asked?{id:asked.id,at:audio.currentTime}:null;
export const flowing=()=>part&&{id:part.id,at:part.said+part.c.currentTime-part.t}; // for tests
addEventListener("hashchange",()=>endPart(.6));
// Joins a repeating clip where everyone else is, "at" seconds in.
export const join=(id,at,o={})=>run(id,{at,over:true,v:.75,shared:true,...o});
export const loop=(id,o={})=>run(id,{over:true,...o});
/* The song that's playing gets stuck, like on a computer that crashed. plan: [from, to, how long the piece is that repeats, how fast it runs], in seconds. load it with prime first: without that it only stutters.
   from(): seconds since it began. */
export const prime=()=>{const id=asked?.id;if(id)data(id).then(b=>{if(asked?.id===id)stuck={id,b}},()=>{})};
let stuck=null;
export function jam(plan,since,v=.8){
  const mine=want,m=mixer(),x=stuck?.id===asked?.id?stuck:null,here=audio.currentTime,live=()=>mine===want;stuck=null;if(!m||audio.paused||stopAt==null)return;const c=m.ctx,now=since();
  for(const [a,b,len,rate] of plan){if(b<=now)continue;const wait=s=>Math.max(0,s-now)*1000;setTimeout(()=>live()&&dip(0,.004),wait(a));setTimeout(()=>live()&&dip(v,.006),wait(b));
    if(!x)continue;const s=c.createBufferSource(),hot=c.createWaveShaper(),g=c.createGain(),t=c.currentTime+Math.max(0,a-now),end=c.currentTime+b-now;hot.curve=Float32Array.from({length:513},(_,i)=>Math.tanh((i/256-1)*3.2));s.buffer=x.b;s.loop=true;s.loopStart=(here+Math.max(0,a-now))%Math.max(1,x.b.duration-1);s.loopEnd=s.loopStart+len;s.playbackRate.value=rate;g.gain.setValueAtTime(v*.8,t);g.gain.setValueAtTime(v*.8,end-.004);g.gain.linearRampToValueAtTime(0,end);s.connect(hot).connect(g).connect(m.music);s.start(t,s.loopStart);s.stop(end+.01)}}
// Puts the song underwater: nothing above hz is left, within secs. The next song is dry again (go)
let water=null,swell=null;/* swell: the one that opens up into a drop */const dry=()=>{if(!water)return;gate.disconnect();water.disconnect();gate.connect(fade);water=null};
export function sink(hz,secs,late=0){if(!source||!gate||audio.paused)return;dry();const c=mixer().ctx,t=c.currentTime-late;water=c.createBiquadFilter();water.type="lowpass";water.Q.value=1.1;water.frequency.setValueAtTime(16000,Math.max(0,t));water.frequency.exponentialRampToValueAtTime(hz,Math.max(c.currentTime+.05,t+secs));gate.disconnect();gate.connect(water).connect(fade)}
// Holds the song underwater for so many secs, and then it bursts back
export function muffle(secs){if(!source||!gate||audio.paused||water)return;sink(240,.1);const w=water;if(!w)return;const f=w.frequency,t=mixer().ctx.currentTime;f.setValueAtTime(240,t+secs-.03);f.exponentialRampToValueAtTime(18000,t+secs+.02);setTimeout(()=>{if(water===w)dry()},secs*1000+300)}
// Slows the song down, like a record that's running out: to so many times its speed, within secs. The next song is back to normal (go)
export function bend(to,secs,late=0){const l=asked,from=performance.now()-late*1000;if(!l||audio.paused)return;audio.preservesPitch=audio.webkitPreservesPitch=false;const id=setInterval(()=>{const p=(performance.now()-from)/1000/secs;if(asked!==l||p>=1)clearInterval(id);if(asked===l)audio.playbackRate=1+(to-1)*Math.min(1,p)},40)}
// Turns the clip down or up without stopping it, for the hammer and the reveal
export const dip=(v,secs=.3)=>{if(stopAt!=null&&!audio.paused){rest=v;level(v,secs)}};
export function hush(out=0){want++;endPart(out||.15);stopAt=null;calmDown(out||.04);if(out&&fade&&!audio.paused){const mine=want;level(0,out);setTimeout(()=>{if(mine===want)audio.pause()},out*1000)}else audio.pause();loud=false}
export const playing=()=>stopAt!=null&&!audio.paused||twisting();
export const carryOn=()=>{loud=true;audio.loop=true;stopAt=1e9}; // the clip that's playing stops stopping
export const pause=()=>{asked=null;audio.paused?audio.play().catch(()=>{}):audio.pause();return audio.paused};
export const what=()=>({ready:audio.readyState,net:audio.networkState,failed:audio.error?.code||0,src:audio.src,at:audio.currentTime,playing:playing(),mixed:!!source,plain,twist:twisting()?odd.kind:""}); // for tests

// A sound wave that moves to the clip. One loop draws whichever canvas is on the page, so a redraw doesn't interrupt it.
const BARS=48,now=new Float32Array(BARS);let drawing=false;
function heights(){const on=playing();if(ears&&on)ears.getByteFrequencyData(bins);const t=performance.now()/1000;
  for(let i=0;i<BARS;i++){let v=.05;if(on){if(ears){const a=Math.floor(2*1.095**i)+i*.6|0,b=Math.max(a+1,Math.floor(2*1.095**(i+1))+(i+1)*.6|0);let m=0;for(let k=a;k<b&&k<bins.length;k++)m=Math.max(m,bins[k]);v=.05+.95*(m/255)**1.5}else v=.3+.28*Math.sin(t*5+i*.7)*Math.sin(t*2.3+i*.31)}
    now[i]+=(v-now[i])*(v>now[i]?.55:.16)}return now}
export function wave(calm){const c=document.createElement("canvas");c.className="wave";c.setAttribute("aria-hidden","true");if(calm)c.dataset.calm=1;if(!drawing){drawing=true;requestAnimationFrame(draw)}return c}
// How hard the song is hitting right now, 0 to 1
export const beat=()=>{const l=heights();return Math.min(1,(l[2]+l[4]+l[6]+l[8])/3)};
let idle=0;
function draw(){const c=document.querySelector("canvas.wave");if(!c){if(++idle>120){idle=0;drawing=false;return}return requestAnimationFrame(draw)}idle=0;
  const r=c.getBoundingClientRect(),w=Math.round(r.width),H=Math.round(r.height);if(w&&(c.width!==w||c.height!==H)){c.width=w;c.height=H;c.ink=getComputedStyle(c).color}
  const x=c.getContext("2d"),l=heights(),n=w<600?24:BARS,step=BARS/n,gap=Math.max(3,w/n*.16),bw=w/n-gap;x.clearRect(0,0,w,H);x.fillStyle=c.ink;x.beginPath();
  for(let i=0;i<n;i++){const k=Math.abs(i-(n-1)/2)*2/(n-1),v=c.dataset.calm?.22:l[Math.min(BARS-1,Math.floor(k*(BARS-1)*.8+(i%2)))],bh=Math.max(6,v*H);x.rect(gap/2+i*(bw+gap),H-bh,bw,bh)}x.fill();requestAnimationFrame(draw)}
