// Sound effects. The recordings are in one file, audio/sounds.mp3, made by tools/sounds.py. Nothing plays before the first tap, while muted, or over a song clip.
import {store} from "./core.js";
const AT={"slide0":[0.09,0.22],"slide1":[0.4,0.22],"slide2":[0.71,0.22],"slide3":[1.02,0.22],"flip0":[1.33,0.3],"flip1":[1.72,0.3],"flip2":[2.11,0.3],"flip3":[2.5,0.3],"fan":[2.89,0.6],"shove":[3.58,0.3],"chip0":[3.97,0.16],"chip1":[4.22,0.16],"chip2":[4.47,0.16],"chips":[4.72,0.298],"wood":[5.108,0.1],"knock":[5.298,0.16],"plank":[5.548,0.3],"thud":[5.938,0.4],"punch":[6.428,0.35],"crack":[6.868,0.5],"pop":[7.458,0.09],"draw":[7.638,0.868],"cut":[8.596,0.55],"clash":[9.236,0.6],"charge":[9.926,1.3],"shot":[11.316,0.5],"blast":[11.906,1.3],"beam":[13.296,0.383],"ufo":[13.769,2.9],"alien":[16.759,1.5],"rain":[18.349,3.0],"stream":[21.439,3.0],"dive":[24.529,1.1],"plunge":[25.719,0.8],"bubble":[26.609,0.45],"wind":[27.149,2.2],"gust":[29.439,0.9],"paper0":[30.429,0.4],"paper1":[30.919,0.5],"paper2":[31.509,0.5],"gate":[32.099,0.5],"glass0":[32.689,0.35],"glass1":[33.129,0.6],"glass2":[33.819,0.6],"glass3":[34.509,0.5],"gong":[35.099,1.3],"radio":[36.489,0.3],"chime":[36.879,0.95],"bell":[37.919,1.9],"swell":[39.909,1.75],"boom":[41.749,1.5],"shimmer":[43.339,2.6],"f-hit0":[46.029,0.42],"f-hit1":[46.539,0.42],"f-hit2":[47.049,0.42],"f-hit3":[47.559,0.42],"f-smash0":[48.069,0.95],"f-smash1":[49.109,0.95],"f-ko":[50.149,1.7],"f-final":[51.939,3.1],"f-whoosh0":[55.129,0.34],"f-whoosh1":[55.559,0.3],"f-whoosh2":[55.949,0.42],"f-leap":[56.459,0.6],"f-slash0":[57.149,0.6],"f-slash1":[57.839,0.6],"f-power":[58.529,0.62],"f-ray":[59.239,1.0],"f-claw":[60.329,0.62],"f-breath":[61.039,1.05],"f-mend":[62.179,1.2],"pen":[63.469,1.1],"b-hit":[64.659,0.7],"b-snap":[65.449,0.3],"b-down":[65.839,1.15],"b-pop":[67.079,0.16],"b-cut":[67.329,1.1],"n-ten":[68.519,0.8],"n-crack":[69.409,1.9],"n-fuse":[71.399,2.2],"n-fill":[73.689,2.6],"n-lift":[76.379,1.5],"t-split":[77.969,1.0],"t-shove":[79.059,0.5],"t-once":[79.649,0.55],"t-twice":[80.289,0.8],"t-smash":[81.179,0.75],"t-break":[82.019,1.2],"t-heart":[83.309,0.5],"t-all":[83.899,2.6],"t-hammer":[86.589,0.6],"t-hold":[87.279,0.5],"t-slam":[87.869,1.7],"t-crack":[89.659,1.15],"t-snatch":[90.899,0.5],"t-flood":[91.489,1.1]};
// Three volumes, 0 to 1 (back: background music), and one mute for everything. The old speaker button only turned the effects off.
const vols={music:.85,back:.5,fx:store.get("club-mute",false)?0:.85,off:false,...store.get("club-volume",{})};
let ctx=null,bus=null,echo=null,out=null,music=null,back=null,clips=null,busy=()=>false;
export const quietWhen=f=>busy=f;
export const isMuted=()=>vols.off;
export const volume=k=>vols.off?0:vols[k],slider=k=>vols[k];
const spread=()=>{if(ctx){const t=ctx.currentTime;music.gain.setTargetAtTime(volume("music")**1.6,t,.03);back.gain.setTargetAtTime(volume("back")**1.6,t,.03);out.gain.setTargetAtTime(volume("fx")**1.6,t,.03)}};
export function setVolume(k,v){vols[k]=v;if(k!=="off"&&v>0)vols.off=false;store.set("club-volume",vols);spread();wake()}
// The song goes down to "to" for "secs" and comes back
const duck=(at,to,secs)=>{if(!ctx||desk||!volume("fx"))return;const v=volume("music")**1.6,t=ctx.currentTime+Math.max(0,at),g=music.gain;g.setTargetAtTime(v*to,t,.03);g.setTargetAtTime(v,t+secs,.16)};
export const awake=()=>ctx?.state==="running";
// What the song player plugs into. It only exists after the first tap.
export const mixer=()=>ctx&&{ctx,music,back};
// Everything goes through one limiter, so sounds that land together never distort. Some of it also goes through a small room.
export function setup(c,to=c.destination){
  const end=c.createDynamicsCompressor(),out=c.createGain(),tone=c.createBiquadFilter(),wet=c.createGain(),hall=c.createConvolver(),n=Math.floor(c.sampleRate*1.1),b=c.createBuffer(2,n,c.sampleRate);
  Object.entries({threshold:-14,knee:10,ratio:14,attack:.002,release:.16}).forEach(([k,v])=>end[k].value=v);out.gain.value=.85;tone.type="highshelf";tone.frequency.value=6000;tone.gain.value=-4;
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){y+=.32*((Math.random()*2-1)-y);d[i]=y*Math.exp(-5*i/n)}}
  hall.buffer=b;wet.gain.value=.55;wet.connect(hall).connect(tone);tone.connect(end).connect(out).connect(to);return{bus:tone,echo:wet,out}}
const load=c=>fetch(new URL("audio/sounds.mp3"+(window.FILES?.["sounds.mp3"]?"?v="+window.FILES["sounds.mp3"]:""),document.baseURI)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no)));
// Songs already fill the whole volume, so with a sound on top they'd crackle. This only holds down what's too loud, and the gain takes back what the limiter adds by itself
function roof(c){const l=c.createDynamicsCompressor(),g=c.createGain();Object.entries({threshold:-3,knee:0,ratio:20,attack:.001,release:.12}).forEach(([k,v])=>l[k].value=v);g.gain.value=10**(-3*.95*.6/20);l.connect(g).connect(c.destination);return l}
let trying=false;
export function wake(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!ctx){ctx=new A({latencyHint:"balanced"});const to=roof(ctx);({bus,echo,out}=setup(ctx,to));music=ctx.createGain();music.connect(to);back=ctx.createGain();back.connect(to);spread()}
  if(!clips&&!trying){trying=true;load(ctx).then(b=>clips=b).catch(()=>{}).finally(()=>trying=false)} // no file, no sound: the next tap tries again
  if(ctx.state!=="running")ctx.resume().catch(()=>{})}
// v: how loud. up: seconds to fade in. at: seconds from now. rate: speed and pitch. pan: -1 left to 1 right. wet: how much room. len: cut it short.
let desk=null;
export const playOn=d=>desk=d; // for tests: play into another context
const voice=()=>desk||(ctx&&clips&&volume("fx")&&!busy()?{ctx,bus,echo,clips}:null);
function play(name,{v=1,at=0,rate=1,pan=0,wet=.12,len,up=0}={}){
  const d=voice(),a=AT[name];if(!d||!a)return;const c=d.ctx,t=c.currentTime+at,s=c.createBufferSource(),g=c.createGain(),long=len??a[1]/rate;
  s.buffer=d.clips;s.playbackRate.value=rate;if(up){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+up)}else g.gain.setValueAtTime(v,t);if(len){g.gain.setValueAtTime(v,t+len*.6);g.gain.linearRampToValueAtTime(0,t+len)}
  let last=s.connect(g);if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;last=last.connect(p)}
  last.connect(d.bus);if(wet){const w=c.createGain();w.gain.value=wet;last.connect(w).connect(d.echo)}
  s.start(t,a[0],long*rate)}
// Notes are counted in half steps from C. Everything stays in one key, so sounds that overlap still fit together.
const note=(n,o={})=>play(o.on||"chime",{v:.7,wet:.3,...o,rate:2**(n/12)}),tune=(ns,step,o={})=>ns.forEach((n,i)=>note(n,{...o,at:(o.at||0)+i*step,v:(o.v||.7)*(1-.04*i)}));
const PENTA=[0,2,4,7,9],up=i=>PENTA[i%5]+12*Math.floor(i/5),any=n=>Math.floor(Math.random()*n),vary=(x=.05)=>1+(Math.random()*2-1)*x;
// The soundtrack of a reveal entrance (tools/filmscore.py), from any moment on. It's loaded a song ahead.
const scores=new Map();let score_=null;
export function getScore(n){if(!scores.has(n)){const f=`reveal-${n}.mp3`,O=window.OfflineAudioContext||window.webkitOfflineAudioContext,p=fetch(new URL("audio/"+f+(window.FILES?.[f]?"?v="+window.FILES[f]:""),document.baseURI)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>new O(2,44100,44100).decodeAudioData(b,ok,no)));scores.set(n,p);p.catch(()=>scores.delete(n))}return scores.get(n)}
// at(): seconds into the film, less than 0 when it hasn't started. A sound card that's just waking up runs late, so it checks itself. from: silent until then, and what played before fades out slowly
export function score(n,at,again=3,from=0,slack=.06){if(from&&score_?.n==="take-voice")score_=null;/* its heart beats on until the drop */stopScore(from&&again>2?.8:.05);const mine=score_={n};getScore(n).then(b=>{if(score_!==mine||!ctx||ctx.state!=="running")return;const s=ctx.createBufferSource(),g=ctx.createGain(),t=at(),now=ctx.currentTime;if(t>b.duration)return;s.buffer=b;s.connect(g).connect(bus);const go=Math.max(0,t,from);if(go>.02){g.gain.setValueAtTime(0,now+go-t);g.gain.linearRampToValueAtTime(1,now+go-t+.04)}s.start(now+go-t,go);Object.assign(mine,{s,g,from:now-t});if(again)setTimeout(()=>{if(score_===mine&&Math.abs(at()-scoreAt())>slack)score(n,at,again-1,from,slack)},700)}).catch(()=>{});return mine}
export function stopScore(secs=.35){const x=score_;score_=null;if(!x?.s)return;const t=ctx.currentTime;x.g.gain.setTargetAtTime(0,t,secs/3);try{x.s.stop(t+secs+.2)}catch{}}
export const scoreAt=()=>score_?.s?ctx.currentTime-score_.from:null; // for tests
export const sfx={
  // A name being written, secs long
  pen:(secs,at=0)=>{let left=secs,t=at;while(left>.1){const l=Math.min(1.05,left);play("pen",{v:.55,at:t,len:l,pan:-.1,rate:vary(.08),wet:.08});t+=l;left-=l}},
  tap:()=>play("wood",{v:.3,rate:1.25*vary(),wet:0}),
  go:()=>{play("wood",{v:.35,wet:0});tune([7,12],.07,{v:.32})},
  // Cards
  deal:i=>play("slide"+i%4,{v:.55,rate:vary(.07),pan:-.4+i*.17}),
  flip:(i=any(4))=>{play("flip"+i%4,{v:.75,rate:1+i*.025,pan:-.36+i*.17});note(up(i),{v:.2,at:.09})},
  hold:()=>play("swell",{v:.5,rate:2.3,wet:.2}),
  open:()=>{play("fan",{v:.55,rate:1.25});note(7,{v:.16,at:.12})},
  back:()=>play("shove",{v:.5,rate:1.1}),
  place:great=>{play("thud",{v:.9});tune(great?[0,7,12,19]:[0,7],.07,{v:great?.5:.4,at:.04,wet:.3});if(great)play("shimmer",{v:.25,at:.15})},
  slot:()=>{play("pop",{v:.55,rate:vary(.04)});play("wood",{v:.2,wet:0})},
  lock:()=>{play("thud",{v:.9});play("plank",{v:.4,at:.01});tune([7,12],.08,{v:.35,at:.05})},
  buy:(c=5)=>{const n=c>=25?6:c>=12?4:c>=5?3:2;for(let i=0;i<n;i++)play("chip"+i%3,{v:.95-.05*i,at:.02+i*.065,rate:vary(.06),pan:-.15+i*.06});if(c>=12)play("chips",{v:.85,at:.03+n*.065})},
  // Special cards
  sign:(i=0)=>{play("boom",{v:.55});const t=[[0,7,12,16],[4,0,7,14],[-5,2,7,11]][Math.max(0,i)%3];tune(t,.105,{v:.62,wet:.4});tune(t.map(x=>x-12),.105,{v:.3});note(t[3],{on:"bell",v:.4,at:.42,wet:.4});play("shimmer",{v:.22,at:.35})},
  heart:()=>{[0,.34].forEach((at,i)=>{play("thud",{v:.75,at});[[0,4],[7,12]][i].forEach(n=>note(n,{v:.5,at:at+.02,wet:.4}))});note(16,{on:"bell",v:.3,at:.7,wet:.5})},
  drum:()=>{play("boom",{v:.8});play("punch",{v:.5});[-12,-5,0,7].forEach((n,i)=>note(n,{on:"bell",v:.36,at:.02*i,wet:.5}))},
  gross:()=>{play("punch",{v:.8,rate:.72});play("crack",{v:.5,rate:.8,at:.05});[4,3,2].forEach((n,i)=>note(n-12,{v:.5,at:.42+i*.2}));note(1-12,{v:.55,at:1.02});note(-5-12,{v:.4,at:1.02});play("knock",{v:.35,at:1.3,rate:.7})},
  // Everything falls in, the bottom drops out, and one low broken chord is left. Twice as heavy when two people hate it.
  doom:twin=>{play("swell",{v:1,wet:.4,rate:.8});for(let i=0;i<12;i++)play("thud",{v:.2+i*.045,at:.15+1.5*(1-(1-i/12)**1.7),rate:.72-i*.025});[12,11,8,6,3,1,0,-4,-6,-11].forEach((n,i)=>note(n-5,{v:.24,at:.2+i*.14,wet:.5}));
    play("boom",{v:1.2,at:1.7,rate:.7});play("crack",{v:.8,at:1.7,rate:.6});[-17,-12,-11,-6].forEach((n,i)=>note(n,{on:"bell",v:.45,at:1.72+i*.02,wet:.6}));if(twin){play("boom",{v:.9,at:2,rate:.6});play("crack",{v:.7,at:2.02,rate:.8})}},
  // A hated show gets no fanfare.
  dud:()=>{play("shove",{v:.45,rate:.7});play("thud",{v:.5,rate:.7,at:.05});note(-11,{v:.28,at:.1,wet:.05})},
  // One for each signature show: real recordings, placed on what happens on screen. The card lands after 2.7 seconds. song: the show's own song is playing (intro in clips.js). Without it, chords and melodies take its place.
  signature:(k,song)=>{const L=2.7,q=song?.68:1,at=(name,t,v=.6,o={})=>play(name,{at:t,v:v*q,...o}),land=(v=1,rate=.9)=>{at("boom",L,1.1*v,{rate});at("blast",L,.5*v,{wet:.3})};
    const chord=(ns,t=L,v=.38)=>song||ns.forEach((n,i)=>note(n,{on:"bell",v,at:t+i*.04,wet:.7})),tones=(ns,step,o)=>song||tune(ns,step,o),shine=(t=L+.05,v=.4)=>play("shimmer",{v:v*q,at:t,wet:.5}),rise=(v=.5,rate=1)=>song||play("swell",{v,at:L-1.48/rate,rate,wet:.4});
    (({
      // Drawn slowly, one cut, silence, and both halves slam together
      slash:()=>{at("draw",.45,.7,{wet:.5});at("wind",.1,.25,{len:1.4,up:.4});at("cut",1.42,1.1,{wet:.4});at("clash",1.62,.6,{wet:.6,rate:.9});at("gate",L,.8,{rate:.7});land(1.1);at("clash",L,.5,{rate:.7,wet:.5});rise();chord([-12,-5,0,3,7])},
      // Radio, a railgun charging, the shot, and its blast
      steel:()=>{[.22,.65,1.08,1.5].forEach((t,i)=>at("radio",t,.45,{pan:i%2?.5:-.5}));at("charge",1.42,.8,{wet:.3});at("shot",2.17,1);at("blast",2.18,.9,{rate:1.25,wet:.4});land(.9,.7);at("gust",L,.35);chord([-12,-7,0,5,9])},
      // Under water: every X pops, and one falls in
      water:()=>{at("stream",0,song?.18:.4,{len:2.9,up:.5,rate:.7});[.35,.72,1.15,1.6,1.95].forEach((t,i)=>at("bubble",t,song?.22:.55,{rate:.8+i%3*.25,pan:i%2?.4:-.4}));at("plunge",2.46,.45);at("dive",L,.55,{wet:.5});song||at("boom",L,.7,{rate:.8});at("bubble",3.3,song?.15:.4,{rate:1.3});at("bubble",3.75,song?.12:.3,{rate:1.6,pan:.4});tones([0,4,2,7],.48,{v:.35,wet:.9});chord([0,4,7,11,16],L,.4)},
      // A quiet night: wind, a gong when the moon lights them up
      moon:()=>{at("wind",0,.3,{len:2.2,up:.8,rate:.8});at("wind",2,.22,{len:2.2,up:.6,rate:.75,pan:.3});at("gong",L,.5,{rate:.8,wet:.7});shine(L,.3);tones([0,7,9,16],.42,{v:.36,at:.2,wet:.9});chord([-12,0,4,7,14],L,.36)},
      // Two eyes light up, blink, and the stage goes off
      stars:()=>{play("chime",{v:.5*q,at:.4,rate:2,pan:-.4,wet:.6});play("chime",{v:.5*q,at:.55,rate:2.52,pan:.4,wet:.6});at("pop",1.32,.4);play("chime",{v:.4*q,at:1.5,rate:3,wet:.6});at("gust",2.05,.45,{rate:.8});land(.8,1.1);at("gust",L,.7);at("gust",L+.45,.4,{pan:.4,rate:1.1});shine(L,.75);tones([0,4,7,12,16,19],.3,{v:.4,at:.3});chord([0,4,7,12,16])},
      // Pages in the rain, then the pencil
      hatch:()=>{at("rain",0,.2,{len:3,up:.6});[.2,.42,.62,.85].forEach((t,i)=>at("paper"+i%3,t,.75,{pan:i%2?.45:-.45,rate:1+i*.05}));[1.3,1.52,1.7].forEach((t,i)=>at("paper0",t,.3,{rate:1.7+i*.2}));at("paper1",2.1,.9,{wet:.3});at("thud",L,.7);at("paper2",L+.12,.4,{rate:1.3});at("paper0",L+.42,.35,{rate:1.6});chord([0,7,12,16],L,.3);tones([12,11,7,4,0],.26,{v:.3,at:L+.4,wet:.6})},
      // Two doors slide shut, a heart beats twice, and they fly open
      petals:()=>{at("shove",.1,.6,{pan:-.6,rate:.7});at("shove",.14,.6,{pan:.6,rate:.75});at("gate",1.04,.8);[1.42,1.86].forEach(t=>{at("thud",t,.9,{rate:.8});at("thud",t+.16,.55,{rate:.7})});at("shove",L,.8,{rate:.9});at("gust",L,.6);at("boom",L,.6,{rate:1.2});shine(L,.55);tones([0,4,7,4,9,7],.18,{v:.4,at:.2});chord([0,4,7,12,16])},
      // Shards fly in faster and faster, and all of it shatters
      glass:()=>{for(let i=0;i<13;i++)at("glass"+i%4,.25+2.2*(1-(1-i/13)**1.8),.22+i*.025,{rate:1.5-i%4*.13,pan:i%2?.55:-.55,wet:.5});at("cut",2.5,.35,{rate:1.2});land(.8);[0,.03,.07,.13].forEach((t,i)=>at("glass"+(3-i),L+t,.9-i*.12,{pan:i%2?.5:-.5,rate:.85+i*.1,wet:.35}));shine(L+.1,.45);rise(.6);chord([-9,0,3,7,10])},
      // It hovers in, the beam comes on, and up you go
      spiral:()=>{at("ufo",0,.45,{len:2.6,up:.7,wet:.3});at("beam",1.18,.8,{wet:.4});at("beam",1.34,.4,{rate:1.4});at("charge",1.9,.7,{rate:1.15});land(1,1);at("alien",L+.05,.5,{wet:.3});rise(.5,1.3);chord([0,1,6,12],L,.4)}})[k]||(()=>{rise(.8);land();chord([0,4,7,12]);shine()}))()},
  shine:(i=0)=>{tune([[7,12],[4,9,16],[0,4,9,14,19]][i],.075,{v:.36+i*.06,wet:.4});if(i)play("shimmer",{v:.12+i*.1,at:.12})},
  glitch:()=>{[0,.07,.11,.2,.24,.33].forEach((at,i)=>{play("crack",{v:.28,at,len:.05,rate:1.5+i%3*.5,pan:i%2?.4:-.4});note([12,3,15,1,10,6][i],{v:.3,at,len:.06,wet:0})});play("punch",{v:.35,at:.4,rate:.8})},
  rolled:n=>n>1?(tune(n>2?[7,12,16,19]:[7,12],.07,{v:.5}),n>2&&play("shimmer",{v:.3,at:.1})):n<0?(play("crack",{v:.7,rate:.7}),play("boom",{v:.5,rate:.8}),tune([-6,-9,-14],.1,{v:.5})):n<1?(note(-6,{v:.45}),play("punch",{v:.3,rate:.8})):note(4,{v:.35}),
  combo:()=>{[0,7].forEach((n,i)=>note(n,{v:.42,at:i*.07,wet:.3}));note(12,{on:"bell",v:.26,at:.14,wet:.4})},
  lucky:()=>{tune([0,4,7,12,16,19],.07,{v:.5,wet:.4});play("shimmer",{v:.45,at:.2})},
  // A 10/10: the 10 slams at half a second and breaks open into the card after 1.3. song: its song is playing, so no melodies.
  perfect:song=>{const q=song?.42:1;song||play("swell",{v:.8,rate:1.6});play("boom",{v:.9*q,at:.5,rate:1.15});play("punch",{v:.7*q,at:.5});play("shot",{v:.35*q,at:.5,rate:.8});
    play("crack",{v:.45*q,at:1.3,rate:.8});play("boom",{v:song?.5:1.2,at:1.3});play("blast",{v:.45*q,at:1.3,wet:.3});play("shimmer",{v:.7*q,at:1.4,wet:.5});if(song)return;
    note(-12,{on:"bell",v:.4,at:.5,wet:.5});tune([0,4,7,12,16,19,24],.09,{v:.32,at:.62,wet:.4});[-12,-5,0,4,7,12,16].forEach((n,i)=>note(n,{on:"bell",v:.42,at:1.32+i*.03,wet:.7}));tune([19,24,28],.14,{v:.22,at:1.8,wet:.7})},
  // A torn card: paper ripping, then two notes that don't agree.
  rip:()=>{[0,.05,.1,.16,.22].forEach((at,i)=>play("slide"+i%4,{v:.5,at:.12+at,rate:2.2-i*.2}));play("crack",{v:.4,at:.34,rate:1.6});note(7,{v:.4,at:.4,pan:-.4});note(1,{v:.4,at:.52,pan:.4})},
  roll:()=>{for(let i=0;i<24;i++)play("knock",{v:.1+i*.018,at:1.78*(1-(1-i/24)**1.5),rate:.75+i*.012,pan:i%2?.2:-.2});play("swell",{v:.5,at:.1})},
  stacked:()=>{play("swell",{v:.6,rate:3});play("boom",{v:1,at:.5});[-12,-5,0,4,7].forEach((n,i)=>note(n,{on:"bell",v:.42,at:.52+i*.03,wet:.5}));tune([7,12,16],.13,{v:.5,at:.8,wet:.4});play("shimmer",{v:.35,at:1})},
  // Entrances. again: the shorter hit when the song comes out.
  count:i=>{play("boom",{v:.7,rate:.9+i*.08});note(i*2-12,{on:"bell",v:.4,wet:.5})},
  entrance:(kind,again)=>{const v=again?.7:1;if(kind==="rust"){play("crack",{v:.7*v,rate:.55});play("punch",{v:.8*v,rate:.6});play("boom",{v:.6*v,rate:.6,at:.05});if(!again){[.5,.62,.95].forEach((at,i)=>play("knock",{v:.5,at,rate:.6+i*.08,pan:i%2?.4:-.4}))}return}
    play("boom",{v:1.2*v,rate:.85});play("crack",{v:.55*v,rate:.75});play("punch",{v:.6*v});[-12,-5,0,7].forEach((n,i)=>note(n,{on:"bell",v:.3*v,at:i*.02,wet:.6}));play("shimmer",{v:.4*v,at:.1,wet:.4});
    if(kind==="split"&&!again){play("shove",{v:.6});note(1,{on:"bell",v:.3,at:.3,wet:.6});play("crack",{v:.6,at:.32,rate:.8})}if(again||kind==="ten"||kind==="split")return;[[1.15,.5],[2.05,.75],[3.4,.5]].forEach(([at,x])=>{play("boom",{v:x,at,rate:1.15});play("crack",{v:x*.6,at,rate:1.3,pan:-.4});play("crack",{v:x*.6,at:at+.05,rate:1.4,pan:.4})})},
  // The build-up of a big song: eight hits, each higher and harder than the one before. at: seconds from now
  build:(i,at=0,gold)=>{const v=.4+.075*i;play("b-hit",{v,at,rate:.78+i*.055,pan:i%2?.12:-.12,wet:.2});if(i>3)play("b-snap",{v:v*.55,at,rate:.9+i*.05,pan:i%2?-.3:.3,wet:.25});if(gold)note([0,2,4,7,9,12,14,16][i],{on:"bell",v:.16+.02*i,at,wet:.6})},
  // The moments of a stage that comes from your ratings (cuesOf in ourstage.js)
  ours:(n,at,v,rate,pan)=>{play(n,{v,at,rate,pan,wet:.2});if(n!=="n-ten")duck(at,.4,n==="n-crack"?.45:.3)},
  lift:()=>play("n-lift",{v:.5,wet:.2}),
  // The lights go down before it
  dusk:()=>play("b-down",{v:.24,wet:.3}),
  // What a stage does on the beat: a sticker pops in, a shadow stands somewhere else
  sticker:(i,at=0)=>play("b-pop",{v:.32,at,rate:[1,1.12,1.26,1.5,1.33,1.68][i%6],pan:(i%2?.5:-.5)*(1-i%3*.3),wet:.1}),
  stood:(i,at=0)=>play("b-cut",{v:.3+.04*i,at,rate:1-.05*i,pan:[.4,-.5,.5,0][i%4],wet:.4}),
  pound:(kind,v,at=0)=>{if(kind==="heart")play("thud",{v:v*1.5,at,rate:.55,wet:.15});else{play("thud",{v:v*1.2,at,rate:.8,wet:.25});play("punch",{v:v*(kind==="roll"?.75:.6),at,rate:kind==="roll"?.75+v*.25:.62,wet:.3})}},
  // The giant entrances. The song itself is dropping, so these are only accents on what happens on screen.
  grand:(k,ten)=>{if(ten){[3,3.7,4.4].forEach((at,i)=>{play("boom",{v:.8,at,rate:.9+i*.1});play("punch",{v:.6,at,rate:.8+i*.1,pan:(i-1)*.5});note(i*4,{on:"bell",v:.35,at,wet:.5})});play("swell",{v:.4,at:4.6});play("blast",{v:.7,at:5.6});play("boom",{v:1.1,at:5.6,rate:.7});[-12,0,4,7,12,16].forEach((n,i)=>note(n,{on:"bell",v:.3,at:5.6+i*.05,wet:.7}));play("shimmer",{v:.5,at:5.7,wet:.5})}play("gate",{v:.7,rate:.8});play("boom",{v:.85,rate:.85});play("blast",{v:.35,wet:.3});({
    bebop:()=>[.42,.84,1.26,1.68].forEach((at,i)=>play("cut",{v:.22,at,rate:1.5+i*.1,pan:i%2?.5:-.5,len:.2})),
    april:()=>[0,4,7,11,14,16,19,23,24].forEach((n,i)=>note(n,{v:.2,at:.1+i*.09,pan:-.6+i*.15,wet:.7})),
    dress:()=>{play("cut",{v:.5,at:.1,rate:1.2});[.9,1.35,1.8,2.25].forEach((at,i)=>play("pop",{v:.5,at,rate:1.6,pan:i%2?.5:-.5}));play("shimmer",{v:.3,at:.4,wet:.5})},
    spy:()=>{play("shot",{v:.6});play("thud",{v:.6,at:1.45});play("plank",{v:.5,at:2.3})},
    smoke:()=>{play("gust",{v:.6,rate:.8});[.85,1.25].forEach(at=>play("crack",{v:.16,at,rate:2,len:.08}));play("wind",{v:.25,at:.5,len:3,up:.5})},
    steel:()=>{play("shot",{v:.7,rate:.8});play("blast",{v:.4,at:.95});play("gust",{v:.35,at:1.1})},
    glass:()=>{for(let i=0;i<9;i++)play("glass"+i%4,{v:.16,at:.15+i*.14,rate:1.6-i%4*.12,pan:i%2?.55:-.55,wet:.5});play("shimmer",{v:.3,at:1.6,wet:.5})},
    water:()=>{play("dive",{v:.5,wet:.5});[.5,.75,1,1.25,1.5,1.75].forEach((at,i)=>play("bubble",{v:.25,at,rate:.8+i*.12,pan:i%2?.4:-.4}));[2.5,3.1,3.9].forEach((at,i)=>play("blast",{v:.16,at,rate:1.4,pan:i%2?.5:-.5,wet:.6}))},
    moon:()=>{play("gong",{v:.45,rate:.8,wet:.7});play("wind",{v:.25,at:.4,len:2.2,up:.5,rate:.8})},
    petals:()=>{play("shove",{v:.6,pan:-.6});play("shove",{v:.6,pan:.6,at:.03});[.35,.7,1.05].forEach(at=>play("thud",{v:.6,at,rate:.8}));play("shimmer",{v:.3,at:.4,wet:.4})},
    slayer:()=>{play("draw",{v:.5});play("dive",{v:.35,wet:.4});play("cut",{v:.45,at:1.35});play("gust",{v:.5,at:1.4})},curse:()=>{play("charge",{v:.5});play("boom",{v:.9,at:1.15,rate:.6});play("blast",{v:.4,at:1.15,rate:.7})},ninja:()=>{for(let i=0;i<7;i++)play("cut",{v:.2,at:.08+i*.16,rate:1.7,pan:i%2?.6:-.6,len:.18});play("gust",{v:.35,at:1})},night:()=>{for(let i=0;i<10;i++)play("wood",{v:.14,at:.2+i*.17,rate:1.5+i%4*.2,pan:i%2?.5:-.5});play("gust",{v:.3,at:1.2,rate:1.3})},
    band:()=>[.42,.84,1.26].forEach(at=>play("punch",{v:.45,at})),blade:()=>{play("shot",{v:.5});[.6,.85,1.1].forEach((at,i)=>play("clash",{v:.3,at,rate:1+i*.12,pan:i%2?.5:-.5}))},boot:()=>{[0,4,7,12].forEach((n,i)=>note(n,{v:.28,at:.2+i*.3}));play("shimmer",{v:.3,at:1.4,wet:.5})},rain:()=>{play("rain",{v:.35,up:.1});play("blast",{v:.4,rate:.7,wet:.6})},shrine:()=>{for(let i=0;i<8;i++)play("plank",{v:.3,at:.05+i*.24,rate:.7+i*.04,wet:.4});play("gong",{v:.3,at:2,wet:.6})},
    psycho:()=>{play("charge",{v:.45});[.3,.6,.9,1.2,1.6].forEach((at,i)=>play("knock",{v:.3+i*.05,at,rate:.8+i*.12}));play("blast",{v:.5,at:2.1})},snow:()=>{[12,16,19,24].forEach((n,i)=>note(n,{v:.2,at:.1+i*.16,wet:.7}));note(12,{on:"bell",v:.35,at:1.15,wet:.7})},court:()=>{for(let i=0;i<9;i++)play("flip"+i%4,{v:.35,at:.15+i*.1,pan:-.5+i*.12});play("plank",{v:.5,at:1.3})},link:()=>{play("ufo",{v:.3,len:1.8,rate:1.4});play("beam",{v:.45,at:1.85});play("glass1",{v:.25,at:1.9,wet:.5})},
    note:()=>{play("shot",{v:.35,at:.75,rate:1.4});play("pop",{v:.5,at:1});play("shimmer",{v:.3,at:1.05,wet:.4})},ghoul:()=>{play("crack",{v:.6,rate:.6});[.2,.45,.7,.95].forEach((at,i)=>play("shove",{v:.4,at,rate:.6+i*.08,pan:i%2?.5:-.5}));play("glass2",{v:.3,at:.1})},nova:()=>{[1.4,2.95].forEach(at=>play("blast",{v:.35,at,rate:1.1}));play("shimmer",{v:.4,at:.2,wet:.5})}})[k]?.()},
  // One for each specialty. l: 1 to 4, how big. Special cards add their own on top.
  arrive:(w,l=1,card)=>{const v=.55+l*.12;({anim:()=>{[0,.07,.14].forEach((at,i)=>play("slide"+i,{v:.9*v,at,rate:1.5+i*.15,pan:i%2?.5:-.5}));play("punch",{v:.6*v,at:.24})},art:()=>{[0,.2,.4,.6].forEach((at,i)=>play("slide"+i%4,{v:.7*v,at,rate:.7+i*.08,pan:-.4+i*.27}));note(9,{v:.3*v,at:.6})},
      story:()=>{[0,.2,.4,.62].forEach((at,i)=>play("flip"+i%4,{v:.8*v,at,rate:.85+i*.05}));note(4,{v:.3*v,at:.7})},world:()=>{play("swell",{v:.5*v,rate:2});play("knock",{v:.8*v,at:.85});note(7,{on:"bell",v:.25*v,at:.87,wet:.5})},lead:()=>{play("pop",{v:.8*v});play("punch",{v:.8*v,at:.1});tune([0,7,12],.06,{v:.35*v,at:.12})},
      rival:()=>[0,.16,.32].forEach((at,i)=>{play("crack",{v:.6*v,at,rate:1.3-i*.15,pan:i%2?.4:-.4});play("shove",{v:.5*v,at,rate:1.4})}),cast:()=>{for(let i=0;i<12;i++)play("wood",{v:.35*v,at:i*.055,rate:.8+i%5*.12,pan:i%2?.4:-.4})},music:()=>{play("shove",{v:.6*v,rate:.8});play("thud",{v:.7*v,at:.4});play("crack",{v:.16*v,at:.45,rate:1.8,len:.12})},
      fight:()=>{play("crack",{v:.9*v,at:.12,rate:.8});play("punch",{v:v,at:.1});play("shimmer",{v:.25*v,at:.16,rate:1.5})},end:()=>{[-12,-5,4].forEach((n,i)=>note(n,{on:"bell",v:.35*v,at:i*.12,wet:.6}));play("swell",{v:.4*v,rate:1.6})}})[w]?.();
    if(l>2)play("boom",{v:.35+l*.12,at:.14});if(l>3)play("shimmer",{v:.4,at:.3,wet:.4});if(card==="glitch")setTimeout(sfx.glitch,500);else if(card==="prism"||card==="gold"||card==="silver")setTimeout(()=>sfx.shine(card==="prism"?2:1),500);else if(card==="shared")setTimeout(sfx.heart,500)},
  slam:(big=0)=>{play("punch",{v:.9});play("thud",{v:.9});play("crack",{v:.3+big*.3,at:.02,rate:.8});[0,7,12].forEach((n,i)=>note(n,{v:.35,at:.03+i*.05,wet:.3}))},
  nudge:(soft=0)=>play("pop",{v:soft?.16:.3,rate:soft?1.5:vary(.04),wet:0}),
  // The song fight. at: seconds until it lands. side: 0 left, 1 right. The song goes down for a moment under the heavy ones (duck).
  // The bidding: the tug of war, the last call, all in and the sales. The song never gets quieter for them: it plays all the time while people bid, so every dip sounds like a fault. Only all in, once in a while, holds it down
  table:(k,{hard=.5,side=0}={})=>{const v={split:.68,shove:.35+.38*hard,once:.6,twice:.75,smash:.65,all:2.1,heart:.5+.4*hard,break:.85,hammer:.68,hold:.6,slam:1.05,crack:.85,snatch:.8,flood:.55}[k];
    play("t-"+k,{v,wet:0,rate:k==="shove"?1.12-.24*hard:1,pan:side*.35});if(k==="all")duck(.5,.3,.45)},
  fight:(k,{at=0,side=0,n=0}={})=>{const pan=side?.32:-.32,f=(name,o={})=>play("f-"+name,{wet:0,pan,...o,at:Math.max(0,at+(o.at||0))}),r=vary(.06);
    (({hit:()=>{f("hit"+n%4,{v:1,rate:r});duck(at,.55,.12)},big:()=>{f("smash"+n%2,{v:1.9,rate:r});duck(at,.3,.35)},slash:()=>{f("slash"+n%2,{v:1.35,rate:r});duck(at,.55,.12)},ray:()=>{f("ray",{v:1.3,rate:1.25*r});duck(at,.55,.12)},claw:()=>{f("claw",{v:1.4,rate:r});duck(at,.5,.15)},
      whoosh:()=>f("whoosh"+n%3,{v:.75,rate:r,pan:-pan}),leap:()=>f("leap",{v:.9,rate:r,pan:-pan}),power:()=>f("power",{v:.75,rate:r,pan:-pan}),breath:()=>f("breath",{v:1.1,pan:-pan}),miss:()=>f("whoosh1",{v:.8,rate:1.35*r}),mend:()=>f("mend",{v:.7}),
      in:()=>{f("whoosh2",{v:.55,at:-.2});f("hit3",{v:.8,rate:.75})},ko:()=>{f("ko",{v:2,pan:pan*.5,rate:r});duck(at,.18,.6)},end:()=>{f("final",{v:2.3,pan:0});duck(at,.05,1.5)}})[k])?.()},
  // Bidding
  bid:n=>{play("chip"+n%3,{v:.6,rate:vary()});play("chip"+(n+1)%3,{v:.35,at:.05});note(up(Math.min(n-1,11)),{v:.45})},
  gavel:()=>[0,.17].forEach((at,i)=>{play("plank",{v:.8+.2*i,at,rate:.9});play("knock",{v:.5,at})}),
  turn:()=>tune([7,12],.12,{v:.5}),
  steal:()=>{play("shove",{v:.7});tune([12,11,7,3],.075,{v:.42});play("punch",{v:.45,at:.3})},
  beep:()=>note(9,{v:.35,wet:.05,len:.16}),
  // Wheel, scores and scenes
  tick:(x=0)=>play("wood",{v:.26,rate:1+x*.45,wet:.05}),
  clock:(i,p,at,v=1)=>play("wood",{v:(.3+.3*p)*v,rate:(i%2?1.45:1.9)*(1+p*.2),wet:.08,at}),
  ruled:()=>{play("boom",{v:.7});[0,4,7,12].forEach((n,i)=>note(n,{v:.5,at:i*.045,wet:.4}));note(12,{on:"bell",v:.35,at:.2,wet:.4})},
  scene:i=>note(up(i%10),{v:.4,wet:.4}),
  right:(streak=1)=>{const k=Math.min(streak-1,6);tune([0,4,7].map(n=>n+up(k)),.075,{v:.55})},
  wrong:()=>{tune([-5,-8],.15,{v:.6});play("knock",{v:.35,rate:.7})},
  win:()=>{play("boom",{v:.6,at:.54});tune([-5,0,4,7],.13,{v:.6});[0,4,7,12].forEach(n=>{note(n,{v:.42,at:.54,wet:.5});note(n,{on:"bell",v:.2,at:.56,wet:.5})});tune([16,19,24],.12,{v:.4,at:.78,wet:.5});play("shimmer",{v:.45,at:.62})},
  lose:()=>{tune([7,4,2],.17,{v:.5});note(0,{v:.5,at:.55,wet:.4});note(-5,{v:.3,at:.55})}};
for(const e of ["pointerup","touchend","keydown","click"])addEventListener(e,wake,{capture:true,passive:true});
addEventListener("click",e=>{const b=e.target.closest?.("button,a,label,select");if(b&&!b.disabled&&!b.dataset.quiet)b.classList.contains("go")?sfx.go():sfx.tap()},{capture:true});
// The clock ticks once a second, then twice, then four times as time runs out. Call it often, with the ms left. It starts at 10 seconds, or halfway if there's less time.
export const paceOf=left=>left>5000?1000:left>2000?500:250;
let ticked="";
export function clock(key,left,len,v=1){
  const from=Math.min(10000,len/2);if(!(left>0)||left>from+150)return;const step=paceOf(left-1),n=Math.ceil(left/step)-1,at=n*step,k=key+"@"+at;
  if(at<=0||at>from||left-at>140||k===ticked)return;ticked=k;sfx.clock(at/step,1-at/10000,(left-at)/1000,v)}
