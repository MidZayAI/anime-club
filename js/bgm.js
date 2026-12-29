// Quiet background music for the draft and every lobby, from audio/draft.mp3 (tools/bgm.py). It has its own volume, fades away under a show's own song and comes back as that one ends.
import {mixer,volume} from "./sound.js";
const LEVEL=.42,EDGE=.25; // EDGE: how much of its other end the file repeats at both ends, so the loop has no gap wherever a browser starts it
let file="draft.mp3",buf=null,busy=false,on=null,alive=0,watch=0;
function load(){if(buf||busy)return;busy=true;const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,v=window.FILES?.[file],mine=file;
  fetch(new URL(mine.includes("/")?mine:"audio/"+mine+(v?"?v="+v:""),document.baseURI)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>new O(2,1,32000).decodeAudioData(b,ok,no))).then(b=>{if(mine===file)buf=b}).catch(()=>{}).finally(()=>setTimeout(()=>busy=false,buf?0:5000))}
const ramp=(g,v,secs,c)=>{const t=c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+secs)};
function start(m){const c=m.ctx,src=c.createBufferSource(),fade=c.createGain(),duck=c.createGain();src.buffer=buf;src.loop=true;src.loopStart=EDGE;src.loopEnd=buf.duration-EDGE;fade.gain.value=0;src.connect(fade).connect(duck).connect(m.back);src.start(0,EDGE);ramp(fade.gain,LEVEL,2.5,c);on={src,fade,duck,c}}
export function quiet(secs=.8){if(!on)return;const{src,fade,c}=on;on=null;ramp(fade.gain,0,secs,c);try{src.stop(c.currentTime+secs+.05)}catch{}}
// Called again and again by the screens that want music. When they stop asking, it fades out.
export function keep(){
  alive=performance.now();load();const m=mixer();if(!on&&buf&&m&&m.ctx.state==="running"&&volume("back"))start(m);
  watch||=setInterval(()=>{if(performance.now()-alive>2600){quiet();clearInterval(watch);watch=0}},400)}
// Under a show's song: gone before it hits, back while it fades. lead: seconds until the landing. rest: how long the song plays after it.
export function under(lead,rest){if(!on)return;const g=on.duck.gain,t=on.c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+lead*.65);g.setValueAtTime(0,t+lead+Math.max(.5,rest-3));g.linearRampToValueAtTime(1,t+lead+rest+1.5)}
export function swap(f){quiet(.5);file=f;buf=null;busy=false} // to compare songs
export const state=()=>({on:!!on,loaded:!!buf,fade:on?.fade.gain.value??0,duck:on?.duck.gain.value??1}); // for tests
addEventListener("hashchange",()=>quiet());
