// The entrances in the playlist draft: how a song comes in before the bidding opens. The song is already playing.
// Big songs (q.e) have their own, in three versions (q.v). All the others come in the way their show earned it: one scene for each specialty in spec.js (q.w), longer and louder the better the show is at it (q.l).
import {DB,h,tone,paint} from "./core.js";
import {seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";
import {cosmos} from "./stage.js";
import {wave} from "./clips.js";
import {songOf} from "./quiz.js";
import {SPEC} from "./spec.js";
import {artOf,textureOf} from "./songcard.js";

// The bidding screen's color: the show's own, dark enough for white text. It stays the same until the next song.
const mix=(a,b,k)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
export const hueOf=q=>q.e==="rust"?"#1d130b":mix(/^#[0-9a-f]{6}$/i.test(DB.anime[songOf(q.s).id].col)?DB.anime[songOf(q.s).id].col:"#4a3aa8","#0b0914",.74);

const hidden={"aria-hidden":"true"};
export const names=l=>(l||[]).length>2?`${l.slice(0,-1).join(", ")} and ${l.at(-1)}`:(l||[]).join(" and ");
export function claim(q){
  if(q.g==="anthem")return`You gave it ${q.n} on average`;if(q.g==="banned")return`You gave it ${q.n} on average`;if(q.g==="split")return`${names(q.by)} gave it ${q.n}. ${names(q.lo)} gave it ${q.ln}.`;
  if(q.e==="rust")return`${names(q.by)} gave this show ${q.n}/10`;
  const own=q.o&&`${q.o}'s signature show`,rate=q.by?.length&&`${names(q.by)} gave it ${q.n}/10`;
  return q.e==="ten"?rate||own:q.e==="main"?rate:q.best?"The best-loved song left":"Everybody knows this one"}

// ---- the ten scenes. x: {q, a: the show, src: its cover, wide: its wide art}
const pane=(cls,...k)=>h("div.sn"+cls,hidden,...k),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)),i=(cls,style)=>h("i"+cls,style?{style}:{});
const SHARDS=["0 0,38% 0,50% 46%","38% 0,72% 0,50% 46%","72% 0,100% 0,100% 22%,50% 46%","100% 22%,100% 61%,50% 46%","100% 61%,100% 100%,78% 100%,50% 46%","78% 100%,44% 100%,50% 46%","44% 100%,12% 100%,50% 46%","12% 100%,0 100%,0 70%,50% 46%","0 70%,0 34%,50% 46%","0 34%,0 0,50% 46%"];
const SCENES={
  // in three pieces, faster than you can look
  anim:()=>[pane(".slice.s0"),pane(".slice.s1"),pane(".slice.s2"),pane(".tex.jump")],
  // painted on, one stroke after another
  art:()=>[pane(".sheet"),...many(5,n=>pane(".stroke.p"+n)),pane(".soft")],
  // pages turning, and the picture on the last one
  story:()=>[pane(".base"),h("div.sn-book",hidden,many(4,n=>h("i",{style:`--i:${n}`})))],
  // low over a map, down to the place
  world:()=>[h("div.sn-land",hidden,i("")),pane(".spot"),h("div.sn-pin",hidden)],
  // straight off a comic page
  lead:x=>[pane(".base.dim"),h("div.sn-burst",hidden),pane(".tex.dotty"),h("img.sn-hero",{src:x.src,alt:""})],
  // torn open
  rival:()=>[pane(".gash.g0"),pane(".gash.g1"),pane(".gash.g2"),pane(".torn"),h("div.sn-glow",hidden)],
  // stone by stone
  cast:()=>[pane(".base"),h("div.sn-tiles",hidden,many(48,n=>h("i",{style:`--d:${(n*37%48)/48}`}))),pane(".tex.mosaic-lines")],
  // the needle drops
  music:x=>[pane(".base.dim"),h("div.sn-record",hidden,i(""),h("img",{src:x.src,alt:""})),h("div.sn-arm",hidden)],
  // through a wall of glass
  fight:()=>[pane(".base"),h("div.sn-glass",hidden,SHARDS.map((p,n)=>h("i",{style:`clip-path:polygon(${p});--a:${n*36+18}deg;--i:${n}`}))),pane(".tex.crackle")],
  // the last sun
  end:()=>[h("div.sn-sky",hidden),h("div.sn-rays",hidden),h("div.sn-sun",hidden),pane(".rise"),h("div.sn-sea",hidden)]};
// Behind a big entrance: the show's art, moving slowly, in three slabs, or in a spotlight
const backdrop=q=>h("div.ent-art.v"+(q.v||0),hidden,many(q.v===1?3:1,n=>h("i",{style:`--i:${n}`})),h("i.tex"));
const vars=(q,a)=>`--img:url("${a.b||a.l||a.c}");--col:${a.col||"#7a6cff"};--tall:url("${artOf(a.id)}")`;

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
  if(!q.e)return scene({q,key,age,len,later,extra});
  const song=songOf(q.s),a=DB.anime[song.id],kind=q.e,vote=q.g==="anthem",by=vote?[]:q.by||[],big=kind==="main"||kind==="ten",who=by[0]||q.o||"",p=Object.entries(players).find(([,x])=>x.name===who),color=p?seatColor({uid:p[0],...p[1]}):DB.people.find(x=>x.user===who)?.color||"#ffd60a",k=len>4500?1:.42,t0=Date.now()-age,at=()=>(Date.now()-t0-hit)/1000;
  // Sounds: on the hit, once
  if(heard!==key){heard=key;const play=(f,ms)=>{if(ms>-250){const id=setTimeout(f,Math.max(0,ms));later(id)}};
    if(kind==="main"&&hit>2000)[0,1,2].forEach(i=>play(()=>sfx.count(i),200+i*800-age));play(()=>sfx.entrance(kind),hit-age)}
  const line=h("p.ent-line",{role:"status"},claim(q)),last=h("i.ent-wipe",{"aria-hidden":"true"}),foot=h("div.ent-foot",{},extra,skip&&h("button.ent-skip",{"data-quiet":"",onclick:skip},"Skip entrance"));
  const inside=kind==="rust"?[h("div.ent-grime",{"aria-hidden":"true"}),h("div.ent-tape",{"aria-hidden":"true"},[0,1,2].map(i=>h("p",{style:`--i:${i}`},Array(8).fill(q.g?"BANNED":i%2?"KEEP AWAY":"DO NOT BID").join("  ✖  ")))),h("div.ent-mid",{},h("h1.ent-sign",{},q.g?"The group voted. Banned.":"Nobody asked for this"),line)]
    :kind==="split"?[h("div.ent-halves",{},[["hi",q.by,q.n,"loves it"],["lo",q.lo,q.ln,"can't stand it"]].map(([c,l,n,t])=>{const u=l?.[0]||"",e=Object.entries(players).find(([,x])=>x.name===u);return h("div."+c,{style:paint(e?seatColor({uid:e[0],...e[1]}):DB.people.find(x=>x.user===u)?.color||(c==="hi"?"#ffd60a":"#14121f"))},h("b",{},n),h("p",{},`${names(l)} ${l?.length>1?t.replace("loves","love"):t}`))})),h("div.ent-mid",{},h("h1.ent-vs",{},"Splits the room"))]
    :kind==="ten"?[h("div.ent-warp",{"aria-hidden":"true"},Array.from({length:36},(_,i)=>h("i",{style:`--a:${i*137.5%360}deg;--d:${(i*53%100)/100}`}))),cosmos(true),h("div.ent-mid",{},word(who),h("div.ent-badge",{},by.length?[h("b",{},`${q.n}`),"/10"]:h("b",{},"Signature")),by.length>1||!by.length?line:null)]
    :[kind==="main"&&cosmos(true),lights(),rows(vote?"ANTHEM":kind==="main"?who:"ICONIC"),wave(calm()),crowd(),pyro(at,kind==="main"?["#ffd60a","#ff4dd2","#2bd9ff","#ffffff"]:["#ffd60a","#ff9d2e","#fff3b0"],k),
      h("div.ent-mid",{},kind==="main"&&h("p.ent-band",{},vote?"The group voted":"Main event"),word(vote?"GROUP":"ICONIC",kind==="main"?".first":""),kind==="main"&&word(vote?"ANTHEM":who,".then"),line)];
  return h("section.ent.e-"+kind+"."+textureOf(a.id)+(big?".sky":"")+(k<1?".quick":""),{...tone(kind==="rust"?"#17100a":"#08060f"),style:`${tone(kind==="rust"?"#17100a":"#08060f").style};${paint(color)};--late:${-Math.max(0,Math.round(age))}ms;--hit:${hit}ms;--len-ms:${len}ms;--k:${k};--t:${-(Date.now()%60000)}ms;--next:${hueOf(q)};${vars(q,a)}`},
    h("div.ent-in",{},backdrop(q),inside,h("i.ent-grain",hidden),h("p.ent-song",{},h("b",{},song.n),h("span",{},a.t))),h("i.ent-black",{"aria-hidden":"true"}),kind==="main"&&hit>2000&&h("div.ent-count",{"aria-hidden":"true"},[3,2,1].map((n,i)=>h("b",{style:`--i:${i}`},n))),h("i.ent-flash",{"aria-hidden":"true"}),last,foot)}

function scene({q,key,age,len,later,extra}){
  const song=songOf(q.s),a=DB.anime[song.id],k=len/3400,x={q,a,src:artOf(a.id)},[name]=SPEC[q.w];
  if(heard!==key){heard=key;if(age<900){const id=setTimeout(()=>sfx.arrive(q.w,q.l,q.k),Math.max(0,120-age));later(id)}}
  return h(`section.ent.scn.scn-${q.w}.lv${q.l}.${textureOf(a.id)}`+(len<2000?".quick":""),{...tone("#0b0914"),style:`${tone("#0b0914").style};--c:${a.col||"#7a6cff"};--on:#fff;--late:${-Math.max(0,Math.round(age))}ms;--hit:0ms;--len-ms:${Math.round(len)}ms;--k:${k.toFixed(3)};--t:${-(Date.now()%60000)}ms;--next:${hueOf(q)};${vars(q,a)}`},
    h("div.ent-in",{},SCENES[q.w](x),q.l>2&&h("i.sn-sweep",hidden),q.l>3&&h("span.drift",hidden,many(7,n=>h("i",{style:`--s:${n}`}))),h("i.ent-grain",hidden),
      h("div.sn-title",{},h("span.sc-spec",{},name,h("b",{},DB.scores.shows[a.id][DB.scores.slots.indexOf(q.w)].toFixed(1))),h("h1",{role:"status",style:`--fit:${song.n.length>30?.55:song.n.length>18?.72:1}`},song.n),h("p",{},song.by),h("p.sn-show",{},a.t))),
    q.l>2&&h("i.ent-flash",hidden),h("i.ent-wipe",hidden),h("div.ent-foot",{},extra))}
