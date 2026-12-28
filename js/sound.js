// Sound effects. The recordings are in one file, audio/sounds.mp3, made by tools/sounds.py. Nothing plays before the first tap, while muted, or over a song clip.
import {store} from "./core.js";
const AT={"slide0":[0.09,0.22],"slide1":[0.4,0.22],"slide2":[0.71,0.22],"slide3":[1.02,0.22],"flip0":[1.33,0.3],"flip1":[1.72,0.3],"flip2":[2.11,0.3],"flip3":[2.5,0.3],"fan":[2.89,0.6],"shove":[3.58,0.3],"chip0":[3.97,0.16],"chip1":[4.22,0.16],"chip2":[4.47,0.16],"chips":[4.72,0.298],"wood":[5.108,0.1],"knock":[5.298,0.16],"plank":[5.548,0.3],"thud":[5.938,0.4],"punch":[6.428,0.35],"crack":[6.868,0.5],"pop":[7.458,0.09],"chime":[7.638,0.95],"bell":[8.678,1.9],"swell":[10.668,1.75],"boom":[12.508,1.5],"shimmer":[14.098,2.6]};
// Two volumes, 0 to 1, and one mute for everything. The old speaker button only turned the effects off.
const vols={music:.85,fx:store.get("club-mute",false)?0:.85,off:false,...store.get("club-volume",{})};
let ctx=null,bus=null,echo=null,out=null,music=null,clips=null,busy=()=>false;
export const quietWhen=f=>busy=f;
export const isMuted=()=>vols.off;
export const volume=k=>vols.off?0:vols[k],slider=k=>vols[k];
const spread=()=>{if(ctx){const t=ctx.currentTime;music.gain.setTargetAtTime(volume("music")**1.6,t,.03);out.gain.setTargetAtTime(volume("fx")**1.6,t,.03)}};
export function setVolume(k,v){vols[k]=v;if(k!=="off"&&v>0)vols.off=false;store.set("club-volume",vols);spread();wake()}
// What the song player plugs into. It only exists after the first tap.
export const mixer=()=>ctx&&{ctx,music};
// Everything goes through one limiter, so sounds that land together never distort. Some of it also goes through a small room.
export function setup(c){
  const end=c.createDynamicsCompressor(),out=c.createGain(),tone=c.createBiquadFilter(),wet=c.createGain(),hall=c.createConvolver(),n=Math.floor(c.sampleRate*1.1),b=c.createBuffer(2,n,c.sampleRate);
  Object.entries({threshold:-14,knee:10,ratio:14,attack:.002,release:.16}).forEach(([k,v])=>end[k].value=v);out.gain.value=.85;tone.type="highshelf";tone.frequency.value=6000;tone.gain.value=-4;
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){y+=.32*((Math.random()*2-1)-y);d[i]=y*Math.exp(-5*i/n)}}
  hall.buffer=b;wet.gain.value=.55;wet.connect(hall).connect(tone);tone.connect(end).connect(out).connect(c.destination);return{bus:tone,echo:wet,out}}
const load=c=>fetch(new URL("audio/sounds.mp3"+(window.FILES?.["sounds.mp3"]?"?v="+window.FILES["sounds.mp3"]:""),document.baseURI)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no)));
let trying=false;
export function wake(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!ctx){ctx=new A();({bus,echo,out}=setup(ctx));music=ctx.createGain();music.connect(ctx.destination);spread()}
  if(!clips&&!trying){trying=true;load(ctx).then(b=>clips=b).catch(()=>{}).finally(()=>trying=false)} // no file, no sound: the next tap tries again
  if(ctx.state!=="running")ctx.resume().catch(()=>{})}
// v: how loud. at: seconds from now. rate: speed and pitch. pan: -1 left to 1 right. wet: how much room. len: cut it short.
let desk=null;
export const playOn=d=>desk=d; // for tests: play into another context
function play(name,{v=1,at=0,rate=1,pan=0,wet=.12,len}={}){
  const d=desk||(ctx&&clips&&volume("fx")&&!busy()?{ctx,bus,echo,clips}:null),a=AT[name];if(!d||!a)return;const c=d.ctx,t=c.currentTime+at,s=c.createBufferSource(),g=c.createGain(),long=len??a[1]/rate;
  s.buffer=d.clips;s.playbackRate.value=rate;g.gain.setValueAtTime(v,t);if(len){g.gain.setValueAtTime(v,t+len*.6);g.gain.linearRampToValueAtTime(0,t+len)}
  let last=s.connect(g);if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;last=last.connect(p)}
  last.connect(d.bus);if(wet){const w=c.createGain();w.gain.value=wet;last.connect(w).connect(d.echo)}
  s.start(t,a[0],long*rate)}
// Notes are counted in half steps from C. Everything stays in one key, so sounds that overlap still fit together.
const note=(n,o={})=>play(o.on||"chime",{v:.7,wet:.3,...o,rate:2**(n/12)}),tune=(ns,step,o={})=>ns.forEach((n,i)=>note(n,{...o,at:(o.at||0)+i*step,v:(o.v||.7)*(1-.04*i)}));
const PENTA=[0,2,4,7,9],up=i=>PENTA[i%5]+12*Math.floor(i/5),any=n=>Math.floor(Math.random()*n),vary=(x=.05)=>1+(Math.random()*2-1)*x;
export const sfx={
  tap:()=>play("wood",{v:.3,rate:1.25*vary(),wet:0}),
  go:()=>{play("wood",{v:.35,wet:0});tune([7,12],.07,{v:.32})},
  // Cards
  deal:i=>play("slide"+i%4,{v:.55,rate:vary(.07),pan:-.4+i*.17}),
  flip:(i=any(4))=>{play("flip"+i%4,{v:.75,rate:1+i*.025,pan:-.36+i*.17});note(up(i),{v:.2,at:.09})},
  hold:()=>play("swell",{v:.5,rate:2.3,wet:.2}),
  open:()=>{play("fan",{v:.55,rate:1.25});note(7,{v:.16,at:.12})},
  back:()=>play("shove",{v:.5,rate:1.1}),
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
  shine:(i=0)=>{tune([[7,12],[4,9,16],[0,4,9,14,19]][i],.075,{v:.36+i*.06,wet:.4});if(i)play("shimmer",{v:.12+i*.1,at:.12})},
  glitch:()=>{[0,.07,.11,.2,.24,.33].forEach((at,i)=>{play("crack",{v:.28,at,len:.05,rate:1.5+i%3*.5,pan:i%2?.4:-.4});note([12,3,15,1,10,6][i],{v:.3,at,len:.06,wet:0})});play("punch",{v:.35,at:.4,rate:.8})},
  rolled:n=>n>1?(tune(n>2?[7,12,16,19]:[7,12],.07,{v:.5}),n>2&&play("shimmer",{v:.3,at:.1})):n<0?(play("crack",{v:.7,rate:.7}),play("boom",{v:.5,rate:.8}),tune([-6,-9,-14],.1,{v:.5})):n<1?(note(-6,{v:.45}),play("punch",{v:.3,rate:.8})):note(4,{v:.35}),
  combo:()=>{[0,7].forEach((n,i)=>note(n,{v:.42,at:i*.07,wet:.3}));note(12,{on:"bell",v:.26,at:.14,wet:.4})},
  lucky:()=>{tune([0,4,7,12,16,19],.07,{v:.5,wet:.4});play("shimmer",{v:.45,at:.2})},
  galaxy:()=>{play("swell",{v:1,wet:.4});for(let i=0;i<14;i++)play("thud",{v:.18+i*.045,at:.2+1.45*(1-(1-i/14)**1.7),rate:.8+i*.03});tune([0,2,4,7,9,12,14,16,19,21],.13,{v:.2,at:.35,wet:.6});
    play("boom",{v:1.2,at:1.7});play("crack",{v:.45,at:1.7,rate:.7});[-12,-5,0,4,7,12,16].forEach((n,i)=>note(n,{on:"bell",v:.42,at:1.72+i*.035,wet:.7}));play("shimmer",{v:.7,at:1.85,wet:.5});tune([19,24,28,31],.16,{v:.22,at:2.3,wet:.7})},
  roll:()=>{for(let i=0;i<24;i++)play("knock",{v:.1+i*.018,at:1.78*(1-(1-i/24)**1.5),rate:.75+i*.012,pan:i%2?.2:-.2});play("swell",{v:.5,at:.1})},
  stacked:()=>{play("swell",{v:.6,rate:3});play("boom",{v:1,at:.5});[-12,-5,0,4,7].forEach((n,i)=>note(n,{on:"bell",v:.42,at:.52+i*.03,wet:.5}));tune([7,12,16],.13,{v:.5,at:.8,wet:.4});play("shimmer",{v:.35,at:1})},
  // Entrances. again: the shorter hit when the song comes out.
  count:i=>{play("boom",{v:.7,rate:.9+i*.08});note(i*2-12,{on:"bell",v:.4,wet:.5})},
  entrance:(kind,again)=>{const v=again?.7:1;if(kind==="rust"){play("crack",{v:.7*v,rate:.55});play("punch",{v:.8*v,rate:.6});play("boom",{v:.6*v,rate:.6,at:.05});if(!again){[.5,.62,.95].forEach((at,i)=>play("knock",{v:.5,at,rate:.6+i*.08,pan:i%2?.4:-.4}))}return}
    play("boom",{v:1.2*v,rate:.85});play("crack",{v:.55*v,rate:.75});play("punch",{v:.6*v});[-12,-5,0,7].forEach((n,i)=>note(n,{on:"bell",v:.3*v,at:i*.02,wet:.6}));play("shimmer",{v:.4*v,at:.1,wet:.4});
    if(kind==="split"&&!again){play("shove",{v:.6});note(1,{on:"bell",v:.3,at:.3,wet:.6});play("crack",{v:.6,at:.32,rate:.8})}if(again||kind==="ten"||kind==="split")return;[[1.15,.5],[2.05,.75],[3.4,.5]].forEach(([at,x])=>{play("boom",{v:x,at,rate:1.15});play("crack",{v:x*.6,at,rate:1.3,pan:-.4});play("crack",{v:x*.6,at:at+.05,rate:1.4,pan:.4})})},
  // One for each specialty. l: 1 to 4, how big. Special cards add their own on top.
  arrive:(w,l=1,card)=>{const v=.55+l*.12;({anim:()=>{[0,.07,.14].forEach((at,i)=>play("slide"+i,{v:.9*v,at,rate:1.5+i*.15,pan:i%2?.5:-.5}));play("punch",{v:.6*v,at:.24})},art:()=>{[0,.2,.4,.6].forEach((at,i)=>play("slide"+i%4,{v:.7*v,at,rate:.7+i*.08,pan:-.4+i*.27}));note(9,{v:.3*v,at:.6})},
      story:()=>{[0,.2,.4,.62].forEach((at,i)=>play("flip"+i%4,{v:.8*v,at,rate:.85+i*.05}));note(4,{v:.3*v,at:.7})},world:()=>{play("swell",{v:.5*v,rate:2});play("knock",{v:.8*v,at:.85});note(7,{on:"bell",v:.25*v,at:.87,wet:.5})},lead:()=>{play("pop",{v:.8*v});play("punch",{v:.8*v,at:.1});tune([0,7,12],.06,{v:.35*v,at:.12})},
      rival:()=>[0,.16,.32].forEach((at,i)=>{play("crack",{v:.6*v,at,rate:1.3-i*.15,pan:i%2?.4:-.4});play("shove",{v:.5*v,at,rate:1.4})}),cast:()=>{for(let i=0;i<12;i++)play("wood",{v:.35*v,at:i*.055,rate:.8+i%5*.12,pan:i%2?.4:-.4})},music:()=>{play("shove",{v:.6*v,rate:.8});play("thud",{v:.7*v,at:.4});play("crack",{v:.16*v,at:.45,rate:1.8,len:.12})},
      fight:()=>{play("crack",{v:.9*v,at:.12,rate:.8});play("punch",{v:v,at:.1});play("shimmer",{v:.25*v,at:.16,rate:1.5})},end:()=>{[-12,-5,4].forEach((n,i)=>note(n,{on:"bell",v:.35*v,at:i*.12,wet:.6}));play("swell",{v:.4*v,rate:1.6})}})[w]?.();
    if(l>2)play("boom",{v:.35+l*.12,at:.14});if(l>3)play("shimmer",{v:.4,at:.3,wet:.4});if(card==="glitch")setTimeout(sfx.glitch,500);else if(card==="prism"||card==="gold"||card==="silver")setTimeout(()=>sfx.shine(card==="prism"?2:1),500);else if(card==="shared")setTimeout(sfx.heart,500)},
  slam:(big=0)=>{play("punch",{v:.9});play("thud",{v:.9});play("crack",{v:.3+big*.3,at:.02,rate:.8});[0,7,12].forEach((n,i)=>note(n,{v:.35,at:.03+i*.05,wet:.3}))},
  nudge:(soft=0)=>play("pop",{v:soft?.16:.3,rate:soft?1.5:vary(.04),wet:0}),
  // Bidding
  bid:n=>{play("chip"+n%3,{v:.6,rate:vary()});play("chip"+(n+1)%3,{v:.35,at:.05});note(up(Math.min(n-1,11)),{v:.45})},
  gavel:()=>[0,.17].forEach((at,i)=>{play("plank",{v:.8+.2*i,at,rate:.9});play("knock",{v:.5,at})}),
  turn:()=>tune([7,12],.12,{v:.5}),
  steal:()=>{play("shove",{v:.7});tune([12,11,7,3],.075,{v:.42});play("punch",{v:.45,at:.3})},
  beep:()=>note(9,{v:.35,wet:.05,len:.16}),
  // Wheel, scores and scenes
  tick:(x=0)=>play("wood",{v:.26,rate:1+x*.45,wet:.05}),
  ruled:()=>{play("boom",{v:.7});[0,4,7,12].forEach((n,i)=>note(n,{v:.5,at:i*.045,wet:.4}));note(12,{on:"bell",v:.35,at:.2,wet:.4})},
  scene:i=>note(up(i%10),{v:.4,wet:.4}),
  right:(streak=1)=>{const k=Math.min(streak-1,6);tune([0,4,7].map(n=>n+up(k)),.075,{v:.55})},
  wrong:()=>{tune([-5,-8],.15,{v:.6});play("knock",{v:.35,rate:.7})},
  win:()=>{play("boom",{v:.6,at:.54});tune([-5,0,4,7],.13,{v:.6});[0,4,7,12].forEach(n=>{note(n,{v:.42,at:.54,wet:.5});note(n,{on:"bell",v:.2,at:.56,wet:.5})});tune([16,19,24],.12,{v:.4,at:.78,wet:.5});play("shimmer",{v:.45,at:.62})},
  lose:()=>{tune([7,4,2],.17,{v:.5});note(0,{v:.5,at:.55,wet:.4});note(-5,{v:.3,at:.55})}};
for(const e of ["pointerup","touchend","keydown","click"])addEventListener(e,wake,{capture:true,passive:true});
addEventListener("click",e=>{const b=e.target.closest?.("button,a,label,select");if(b&&!b.disabled&&!b.dataset.quiet)b.classList.contains("go")?sfx.go():sfx.tap()},{capture:true});
