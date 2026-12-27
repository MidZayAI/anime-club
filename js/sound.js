// Sound effects, made on the fly. Nothing plays before the first tap, while muted, or over a song clip.
import {store} from "./core.js";
let ctx=null,out=null,muted=store.get("club-mute",false),busy=()=>false;
export const quietWhen=f=>busy=f;
export const isMuted=()=>muted;
export function setMuted(v){muted=v;store.set("club-mute",v);if(v)ctx?.suspend();else wake()}
function wake(){if(muted)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!ctx){ctx=new A();out=ctx.createGain();out.gain.value=.22;out.connect(ctx.destination)}
  if(ctx.state!=="running")ctx.resume().catch(()=>{})}
function note(f,at=0,len=.12,type="triangle",vol=1,to=f){
  if(!ctx||muted||busy())return;const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(out);o.start(t);o.stop(t+len+.02)}
function hiss(len,from,to,vol){
  if(!ctx||muted||busy())return;const t=ctx.currentTime,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type="bandpass";f.Q.value=.8;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(out);s.start(t)}
const run=(fs,step,len,type,vol)=>fs.forEach((f,i)=>note(f,i*step,len,type,vol));
export const sfx={
  tap:()=>note(520,0,.06,"sine",.55,720),
  go:()=>run([392,587],.06,.12,"triangle",.8),
  flip:()=>hiss(.28,500,2600,.7),
  beep:()=>note(660,0,.09,"square",.3),
  right:(streak=1)=>{const up=2**(Math.min(streak-1,7)/12);run([523,659,784].map(f=>f*up),.07,.2,"triangle",.9)},
  wrong:()=>{note(220,0,.22,"sawtooth",.35,150);note(165,.12,.28,"sawtooth",.3,104)},
  lock:()=>{note(160,0,.14,"sine",1.4,70);note(880,.05,.16,"triangle",.6)},
  buy:(c=5)=>{note(160,0,.12,"sine",1.2,70);const n=c>=18?4:c>=8?3:2;for(let i=0;i<n;i++)note(1320*2**(i*2/12),.05+i*.055,.14,"triangle",.5)},
  lucky:()=>{hiss(.7,900,7000,.35);run([523,659,784,1047,1319,1568],.075,.5,"triangle",.7);run([2093,2637,3136],.1,.6,"sine",.25)},
  take:()=>note(700,0,.2,"triangle",.6,260),
  turn:()=>run([659,988],.1,.22,"sine",.8),
  bid:n=>{note(440*2**(Math.min(n,18)/12),0,.1,"square",.35);note(660*2**(Math.min(n,18)/12),.05,.12,"triangle",.8)},
  gavel:()=>[0,.16].forEach(t=>{note(190,t,.09,"square",.7,80);note(900,t,.03,"square",.3,300)}),
  heart:()=>[0,.55].forEach(t=>{note(74,t,.16,"sine",1.8,46);note(66,t+.17,.18,"sine",1.5,40)}),
  drum:()=>{[0,.07,.14,.21,.28].forEach((t,i)=>note(120,t,.06,"triangle",.4+i*.15,90));note(95,.38,.4,"sine",1.8,42);hiss(.5,3000,700,.4)},
  galaxy:()=>{note(38,0,1.7,"sine",2,62);note(57,0,1.7,"sawtooth",.35,110);hiss(1.7,120,5200,.5);for(let i=0;i<22;i++)note(300*2**(i/8),.25+i*.062,.09,"sine",.12+i*.02);
    note(48,1.7,1.5,"sine",2.6,26);note(130,1.7,.5,"square",.9,40);[523,784,1047,1319,1568,2093].forEach((f,i)=>note(f,1.78+i*.05,1.9,"triangle",.5));[2637,3136,4186,3520,5274].forEach((f,i)=>note(f,2.1+i*.17,.7,"sine",.22))},
  gross:()=>{note(150,0,.16,"sine",1.6,45);hiss(.34,900,160,.9);for(let i=0;i<9;i++)note(92+i*7,.36+i*.06,.07,"sawtooth",.24,78+i*9);note(196,.98,.5,"sawtooth",.26,120);for(let i=0;i<14;i++)note(228+(i%2)*22,1+i*.035,.04,"sawtooth",.1)},
  sad:()=>[311,294,277].forEach((f,i)=>note(f,i*.24,.22,"sawtooth",.3,f*.97))||note(261,.72,.6,"sawtooth",.32,220),
  sign:(i=0)=>{hiss(.5,400,5000,.4);const t=[[523,784,1047,1319],[659,523,784,1175],[392,587,698,988]][Math.max(0,i)%3];run(t,.13,.34,"triangle",.95);run(t.map(f=>f/2),.13,.34,"sine",.6);note(t[3],.55,.7,"sine",.7)},
  roll:()=>{for(let i=0;i<26;i++)note(105+i*1.5,i*.068,.06,"triangle",.25+i*.035,85);note(70,1.8,.5,"sine",1.8,38);hiss(.6,5000,900,.4)},
  steal:()=>{run([988,831,740,988],.08,.16,"square",.35);note(196,.32,.4,"sawtooth",.3,392)},
  tick:(x=0)=>note(420+x*500,0,.04,"square",.18),
  scene:i=>note(330*2**([0,2,4,7,9,12,14,16][i%8]/12),0,.25,"sine",.6),
  win:()=>{run([523,659,784,1047],.1,.32,"triangle",.9);run([262,392],.2,.5,"sine",.7)},
  lose:()=>run([392,370,349,330],.14,.26,"triangle",.7)};
for(const e of ["pointerup","touchend","keydown","click"])addEventListener(e,wake,{capture:true,passive:true});
addEventListener("click",e=>{const b=e.target.closest?.("button,a,label,select");if(b&&!b.disabled&&!b.dataset.quiet)b.classList.contains("go")?sfx.go():sfx.tap()},{capture:true});
