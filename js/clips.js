import {mixer,quietWhen,volume,wake} from "./sound.js";
// Song clips: one player, unlocked by a tap. Links to clips run out after a while, so each song gets a fresh one from Deezer or Apple.
let stopAt=null,unlocked=false,loud=false,want=0; // want: counts what was asked for last, so a slow clip can't start over a newer one
// The clip goes through the page's mixer, for the volume slider (iPhones ignore audio.volume) and the sound wave. A browser that refuses that gets the plain player.
let audio=null,plain=false,source=null,fade=null,ears=null,bins=null;
function make(){audio=new Audio();audio.preload="auto";if(!plain)audio.crossOrigin="anonymous";const a=audio;
  // Something outside the page stopped the song (a call, another app, headphones): try once to carry on, otherwise the next tap does it
  a.addEventListener("pause",()=>{if(a!==audio||!asked?.over||!asked.on||asked.mine!==want||stopAt==null||asked.off||a.ended)return;asked.off=true;setTimeout(revive,400)});
  a.addEventListener("timeupdate",()=>{if(a===audio&&!fade)a.volume=Math.min(1,loudness*volume("music"));if(a===audio&&stopAt!=null&&a.currentTime>=stopAt)a.pause();
    // A repeating clip fades out and back in where it starts over, so the join isn't a jump
    if(a===audio&&fade&&a.loop&&loud&&a.duration>5){const left=a.duration-a.currentTime;if(!seam&&left<.7){seam=1;level(.05*rest,Math.max(.05,left-.05))}else if(seam&&left>1){seam=0;level(rest,.5)}}})}
make();
quietWhen(()=>!loud&&(stopAt!=null&&!audio.paused||twisting())); // no sound effects over a clip while you're listening for it
function wire(){if(source||plain)return;const m=mixer();if(!m)return;
  try{source=m.ctx.createMediaElementSource(audio);fade=m.ctx.createGain();ears=m.ctx.createAnalyser();ears.fftSize=1024;ears.smoothingTimeConstant=.78;ears.minDecibels=-82;ears.maxDecibels=-18;bins=new Uint8Array(ears.frequencyBinCount);source.connect(fade);fade.connect(ears);fade.connect(m.music);fade.gain.value=loudness;audio.volume=1}catch{source=null}}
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
  const m=!plain&&source&&mixer(),p=audio.play();if(audio.readyState){const t=Math.max(0,l.at());try{audio.currentTime=l.secs?0:t%(audio.duration||30)}catch{}}level(l.v,.15);rest=l.v;
  Promise.all([p,m&&m.ctx.state!=="running"?m.ctx.resume():0]).then(()=>{if(asked===l&&l.mine===want)l.on=true,together(l),dispatchEvent(new Event("club-sound"))}).catch(()=>{if(asked===l){l.on=false;l.off=true}});return true}
for(const e of["click","keydown","touchend"])addEventListener(e,()=>{if(asked?.off){wake();wire();revive()}},true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&asked?.off)revive()});
// Whether this browser still waits for a tap before it lets the page play anything
export const needsTap=()=>navigator.userActivation?!navigator.userActivation.hasBeenActive:false;
export const relock=()=>{unlocked=true;wake();wire()};
const links=new Map();
export function link(id){const old=links.get(id);if(old&&Date.now()-old.t<6e5)return old.p;
  const deezer=id[0]==="d",n=id.slice(1),p=new Promise((ok,no)=>{const cb="clip"+n+Math.random().toString(36).slice(2,7),s=document.createElement("script"),end=()=>{clearTimeout(t);delete window[cb];s.remove()},t=setTimeout(()=>{end();window[cb]=()=>{};no(Error("slow"))},9000);
    window[cb]=d=>{end();const u=deezer?d.preview:d.results?.[0]?.previewUrl;u?ok(u):no(Error("no preview"))};s.onerror=()=>{end();no(Error("blocked"))};s.src=deezer?`https://api.deezer.com/track/${n}?output=jsonp&callback=${cb}`:`https://itunes.apple.com/lookup?id=${n}&country=jp&callback=${cb}`;document.head.append(s)});
  links.set(id,{t:Date.now(),p});p.catch(()=>links.delete(id));return p}
const stale=()=>Object.assign(Error("a newer clip took over"),{name:"AbortError"});
export async function cue(id){const url=await link(id);if(audio.src!==url){audio.src=url;audio.load()}}
// Starting takes a moment, more on a slow phone, so a song everyone shares can end up behind. Once it plays, move it to where the others are.
function together(l,tries=3){if(!l.shared||!tries)return;setTimeout(()=>{if(asked!==l||l.mine!==want||l.off||audio.paused||audio.seeking)return asked===l&&!l.off&&together(l,tries-1);
  const long=audio.duration||30,t=l.at()%long,off=t-audio.currentTime;if(Math.abs(off)>.35&&Math.abs(off)<long-1){audio.currentTime=Math.min(long-.1,t+.08);together(l,tries-1)}},500)}
// secs: stop after this many seconds, or 0 to repeat. at(): where to start. over: sound effects stay on. up: seconds to fade in.
async function run(id,{secs=0,at=()=>0,over=false,up=0,v=1,shared=false}){
  const mine=++want,me=asked={mine,at,over,v,secs,shared,off:false},url=await link(id);if(mine!==want)throw stale();
  const go=async()=>{wire();calmDown();if(audio.src!==url){audio.src=url;audio.load()}loud=over;audio.loop=!secs;stopAt=secs||1e9;
    if(audio.readyState<1&&at())await new Promise((ok,no)=>{audio.addEventListener("loadedmetadata",ok,{once:true});audio.addEventListener("error",()=>no(Object.assign(Error("clip"),{name:"NotSupportedError"})),{once:true});setTimeout(()=>{if(mine===want&&audio.readyState<1){audio.load()}},3000);/* a clip that got stuck gets a second chance */setTimeout(()=>no(Error("slow")),9000)});if(mine!==want)throw stale();
    const t=Math.max(0,at());audio.currentTime=secs?t:t%(audio.duration||30);level(up?0:v);await audio.play();me.on=true;together(me);if(up)level(v,up);rest=v};
  try{await go()}catch(e){if(e.name==="NotAllowedError")me.off=true;if(plain||e.name!=="NotSupportedError"||mine!==want)throw e;plain=true;source=fade=ears=null;make();await go()}
  // Playing into a mixer that's still asleep makes no sound, so ask for a tap.
  const m=!plain&&source&&mixer();if(m&&m.ctx.state!=="running"){await Promise.race([m.ctx.resume(),new Promise(r=>setTimeout(r,400))]).catch(()=>{});if(m.ctx.state!=="running"&&mine===want){me.off=true;me.on=false;audio.pause();throw Object.assign(Error("tap"),{name:"NotAllowedError"})}}}
export const play=(id,secs)=>run(id,{secs});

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
  x.p=(id.endsWith(".mp3")?Promise.resolve(new URL("../audio/"+id,import.meta.url)):link(id)).then(u=>fetch(u)).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error("clip"))).then(b=>new Promise((ok,no)=>new O(2,1,32000).decodeAudioData(b,ok,no))).then(b=>{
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
// Joins a repeating clip where everyone else is, "at" seconds in.
export const join=(id,at)=>run(id,{at,over:true,v:.75,shared:true});
export const loop=(id,o={})=>run(id,{over:true,...o});
// Turns the clip down or up without stopping it, for the hammer and the reveal
export const dip=(v,secs=.3)=>{if(stopAt!=null&&!audio.paused){rest=v;level(v,secs)}};
export function hush(out=0){want++;stopAt=null;calmDown(out||.04);if(out&&fade&&!audio.paused){const mine=want;level(0,out);setTimeout(()=>{if(mine===want)audio.pause()},out*1000)}else audio.pause();loud=false}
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
let idle=0;
function draw(){const c=document.querySelector("canvas.wave");if(!c){if(++idle>120){idle=0;drawing=false;return}return requestAnimationFrame(draw)}idle=0;
  const r=c.getBoundingClientRect(),w=Math.round(r.width),H=Math.round(r.height);if(w&&(c.width!==w||c.height!==H)){c.width=w;c.height=H;c.ink=getComputedStyle(c).color}
  const x=c.getContext("2d"),l=heights(),n=w<600?24:BARS,step=BARS/n,gap=Math.max(3,w/n*.16),bw=w/n-gap;x.clearRect(0,0,w,H);x.fillStyle=c.ink;x.beginPath();
  for(let i=0;i<n;i++){const k=Math.abs(i-(n-1)/2)*2/(n-1),v=c.dataset.calm?.22:l[Math.min(BARS-1,Math.floor(k*(BARS-1)*.8+(i%2)))],bh=Math.max(6,v*H);x.rect(gap/2+i*(bw+gap),H-bh,bw,bh)}x.fill();requestAnimationFrame(draw)}
