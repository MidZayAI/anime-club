// The entrances in the playlist draft: what happens on screen between the record landing and the bidding. The song is already playing.
import {DB,h,tone,paint} from "./core.js";
import {seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";
import {cosmos} from "./stage.js";
import {wave} from "./clips.js";

// The color a special song keeps from its entrance until it's sold. The others take turns.
const SPECIAL={main:["#3a0a78","rings"],icon:["yellow","rings"],ten:["#24106b","haze"],rust:["#3b2a1c","slabs"],split:["#e0195f","slabs"]};
const CARDS={silver:["#cfd8e6","rings"],gold:["#ffc21a","rings"],prism:["#ffd4f1","rings"],glitch:["#14121f","slabs"],shared:["#ff5f9e","trio"]};
const REST=[["coral","rings"],["cobalt","slabs"],["pink","blobs"],["green","trio"],["#ff7a2f","lines"],["#0a55c4","bubbles"],["#8b5cff","rings"],["#1fc8c8","blobs"]];
export const styleOf=(q,r,seed="")=>SPECIAL[q.e]||CARDS[q.k]||REST[(r+[...seed].reduce((s,c)=>s+c.charCodeAt(0),0))%REST.length];

const names=l=>(l||[]).length>2?`${l.slice(0,-1).join(", ")} and ${l.at(-1)}`:(l||[]).join(" and ");
export function claim(q){
  if(q.g==="anthem")return`You gave it ${q.n} on average`;if(q.g==="banned")return`You gave it ${q.n} on average`;if(q.g==="split")return`${names(q.by)} gave it ${q.n}. ${names(q.lo)} gave it ${q.ln}.`;
  if(q.e==="rust")return`${names(q.by)} gave this show ${q.n}/10`;
  const own=q.o&&`${q.o}'s signature show`,rate=q.by?.length&&`${names(q.by)} gave it ${q.n}/10`;
  return q.e==="ten"?rate||own:q.e==="main"?rate:q.best?"The best-loved song left":"Everybody knows this one"}

// Sparks, worked out from the time alone, so a redraw carries on where it was. at(): seconds since the song hit.
const seeded=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const JETS=[[0,.06],[0,.94],[0,.22],[0,.78],[1.15,.12],[1.15,.88],[2.05,.06],[2.05,.94],[2.05,.34],[2.05,.66],[3.4,.18],[3.4,.82]];
function pyro(at,colors,k){
  const c=h("canvas.ent-pyro",{"aria-hidden":"true"}),x=c.getContext("2d"),N=innerWidth<700?46:90;
  const draw=()=>{if(!c.isConnected)return;const w=innerWidth,H=innerHeight,q=Math.min(1.5,devicePixelRatio||1);if(c.width!==Math.round(w*q)){c.width=Math.round(w*q);c.height=Math.round(H*q)}
    x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,H);x.globalCompositeOperation="lighter";x.lineCap="round";const t=at();
    JETS.forEach(([t0,px],j)=>{for(let i=0;i<N;i++){const s=j*97+i,born=t0*k+seeded(s)*.42,a=t-born,life=.8+seeded(s+.3)*.9;if(a<0||a>life)continue;
      const out=(seeded(s+.7)-.5)*.62+(px<.5?.1:-.1),v=H*(1.7+seeded(s+.5)*1.5),drag=(1-Math.exp(-2.1*a))/2.1,X=px*w+Math.sin(out)*v*drag,Y=H+8-Math.cos(out)*v*drag+H*.62*a*a,d2=Math.max(0,a-.035),g2=(1-Math.exp(-2.1*d2))/2.1;
      x.globalAlpha=Math.min(1,2.2*(1-a/life));x.strokeStyle=colors[s%colors.length];x.lineWidth=1.5+2.6*(1-a/life);x.beginPath();x.moveTo(px*w+Math.sin(out)*v*g2,H+8-Math.cos(out)*v*g2+H*.62*d2*d2);x.lineTo(X,Y);x.stroke()}});
    x.globalAlpha=1;requestAnimationFrame(draw)};
  if(!calm())requestAnimationFrame(draw);return c}

// How wide a word is in the headline font, so names of any length fill the screen without touching its edges
let ruler=null;const wide=t=>{ruler??=document.createElement("canvas").getContext("2d");ruler.font='800 100px Unbounded, sans-serif';return Math.max(2.2,ruler.measureText(t).width/100-.05*t.length+.1)};
const word=(t,cls="")=>h("h1.ent-word"+cls,{"aria-label":t,style:`--em:${wide(t).toFixed(2)}`},[...t].map((c,i)=>h("span",{"aria-hidden":"true",style:`--i:${i}`},c===" "?"\u00a0":c)));
const rows=t=>h("div.ent-rows",{"aria-hidden":"true"},[0,1,2,3,4,5,6].map(i=>h("p",{style:`--i:${i}`},Array(6).fill(t).join(" "))));
const lights=()=>h("div.ent-lights",{"aria-hidden":"true"},[0,1,2,3,4].map(i=>h("i",{style:`--i:${i}`})));
const crowd=()=>h("div.ent-crowd",{"aria-hidden":"true"},h("i"),h("i"),h("i"));
let heard="";
/* age: milliseconds since it began. len, hit: how long it takes and when the song hits. key: one for each song. */
export function entrance({q,key,age,len,hit,players,later,skip,extra}){
  const kind=q.e,vote=q.g==="anthem",by=vote?[]:q.by||[],big=kind==="main"||kind==="ten",who=by[0]||q.o||"",p=Object.entries(players).find(([,x])=>x.name===who),color=p?seatColor({uid:p[0],...p[1]}):DB.people.find(x=>x.user===who)?.color||"#ffd60a",k=len>4500?1:.42,t0=Date.now()-age,at=()=>(Date.now()-t0-hit)/1000;
  // Sounds: on the hit, once
  if(heard!==key){heard=key;const play=(f,ms)=>{if(ms>-250){const id=setTimeout(f,Math.max(0,ms));later(id)}};
    if(kind==="main"&&hit>2000)[0,1,2].forEach(i=>play(()=>sfx.count(i),200+i*800-age));play(()=>sfx.entrance(kind),hit-age)}
  const line=h("p.ent-line",{role:"status"},claim(q)),last=h("i.ent-wipe",{"aria-hidden":"true"}),foot=h("div.ent-foot",{},extra,skip&&h("button.ent-skip",{"data-quiet":"",onclick:skip},"Skip entrance"));
  const inside=kind==="rust"?[h("div.ent-grime",{"aria-hidden":"true"}),h("div.ent-tape",{"aria-hidden":"true"},[0,1,2].map(i=>h("p",{style:`--i:${i}`},Array(8).fill(q.g?"BANNED":i%2?"KEEP AWAY":"DO NOT BID").join("  ✖  ")))),h("div.ent-mid",{},h("h1.ent-sign",{},q.g?"The group voted. Banned.":"Nobody asked for this"),line)]
    :kind==="split"?[h("div.ent-halves",{},[["hi",q.by,q.n,"loves it"],["lo",q.lo,q.ln,"can't stand it"]].map(([c,l,n,t])=>{const u=l?.[0]||"",e=Object.entries(players).find(([,x])=>x.name===u);return h("div."+c,{style:paint(e?seatColor({uid:e[0],...e[1]}):DB.people.find(x=>x.user===u)?.color||(c==="hi"?"#ffd60a":"#14121f"))},h("b",{},n),h("p",{},`${names(l)} ${l?.length>1?t.replace("loves","love"):t}`))})),h("div.ent-mid",{},h("h1.ent-vs",{},"Splits the room"))]
    :kind==="ten"?[h("div.ent-warp",{"aria-hidden":"true"},Array.from({length:36},(_,i)=>h("i",{style:`--a:${i*137.5%360}deg;--d:${(i*53%100)/100}`}))),cosmos(true),h("div.ent-mid",{},word(who),h("div.ent-badge",{},by.length?[h("b",{},`${q.n}`),"/10"]:h("b",{},"Signature")),by.length>1||!by.length?line:null)]
    :[kind==="main"&&cosmos(true),lights(),rows(vote?"ANTHEM":kind==="main"?who:"ICONIC"),wave(calm()),crowd(),pyro(at,kind==="main"?["#ffd60a","#ff4dd2","#2bd9ff","#ffffff"]:["#ffd60a","#ff9d2e","#fff3b0"],k),
      h("div.ent-mid",{},kind==="main"&&h("p.ent-band",{},vote?"The group voted":"Main event"),word(vote?"GROUP":"ICONIC",kind==="main"?".first":""),kind==="main"&&word(vote?"ANTHEM":who,".then"),line)];
  return h("section.ent.e-"+kind+(big?".sky":"")+(k<1?".quick":""),{...tone(kind==="rust"?"#17100a":"#08060f"),style:`${tone(kind==="rust"?"#17100a":"#08060f").style};${paint(color)};--late:${-Math.max(0,Math.round(age))}ms;--hit:${hit}ms;--len-ms:${len}ms;--k:${k};--t:${-(Date.now()%60000)}ms;--next:${SPECIAL[kind][0]==="yellow"?"#ffd60a":SPECIAL[kind][0]}`},
    h("div.ent-in",{},inside),h("i.ent-black",{"aria-hidden":"true"}),kind==="main"&&hit>2000&&h("div.ent-count",{"aria-hidden":"true"},[3,2,1].map((n,i)=>h("b",{style:`--i:${i}`},n))),h("i.ent-flash",{"aria-hidden":"true"}),last,foot)}
