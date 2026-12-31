// The entrances in the playlist draft: how a song comes in before the bidding opens. The song is already playing.
// The good ones build up for a few beats, and then the song hits (bigstage.js). Those without a look of their own get a stage that fits their mood (q.m).
// Big songs (q.e) have their own, in three versions (q.v). All the others get one of ten scenes (q.w, spec.js). It's only a look, and says nothing about how good the song is.
import {DB,h,tone,paint} from "./core.js";
import {seatColor} from "./room.js";
import {sfx,score,stopScore,getScore} from "./sound.js";
import {film,ready,tuneOf} from "./reveals.js";
import {calm} from "./motion.js";
import {cosmos} from "./stage.js";
import {wave} from "./clips.js";
import {grand} from "./grand.js";
import {LIFT,builds} from "./mix.js";
import {bigStage,hitsOf} from "./bigstage.js";
import {PRE,cuesOf} from "./ourstage.js";
import {songOf} from "./quiz.js";
import {artOf,textureOf} from "./songcard.js";

// The bidding screen's color: the show's own, dark enough for white text. It stays the same until the next song.
const mix=(a,b,k)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
export const hueOf=q=>q.e==="rust"?"#1d130b":mix(/^#[0-9a-f]{6}$/i.test(DB.anime[songOf(q.s).id].col)?DB.anime[songOf(q.s).id].col:"#4a3aa8","#0b0914",.74);

const hidden={"aria-hidden":"true"};
export const names=l=>(l||[]).length>2?`${l.slice(0,-1).join(", ")} and ${l.at(-1)}`:(l||[]).join(" and ");
export function claim(q){
  if(q.g==="short"){const o=(q.vs||[]).at(-1)?.[0];return`${"10, ".repeat(Math.max(1,(q.vs||[]).length-1)).slice(0,-2)} and a 9 from ${o}`}if(q.r==="same")return`You all gave it ${q.n}`;if(q.r==="fan")return`${q.vs[0][0]} gave it ${q.vs[0][1]}/10. Nobody else is a fan`;if(q.r==="ours")return`You gave it ${(q.vs.reduce((a,x)=>a+x[1],0)/q.vs.length).toFixed(1)} on average`;
  if(!q.p&&q.g==="anthem")return`You gave it ${q.n} on average`;if(q.g==="banned")return`You gave it ${q.n} on average`;if(q.g==="split")return`${names(q.by)} gave it ${q.n}. ${names(q.lo)} gave it ${q.ln}.`;
  if(q.e==="rust")return`${names(q.by)} gave this show ${q.n}/10`;
  const own=q.o&&`${q.o}'s signature show`,rate=q.by?.length&&`${names(q.by)} gave ${q.n===10?"this 10/10":`it ${q.n}/10`}`;
  return q.p?`A 10 from all ${["","","two","three"][q.by.length]||q.by.length} of you`:q.e==="ten"?rate||own:q.e==="main"?rate:q.best?"":"Everybody knows this one"}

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
let heard="",lifted="",played=-1; // played: the last sound of this entrance, so a redraw goes on from there
/* age: milliseconds since it began. len, hit: how long it takes and when the song hits. key: one for each song. */
export function entrance({q,key,age,len,hit,players,later,skip,extra,redraw,straight,cfg}){
  if(!q.e)return scene({q,key,age,len,later,extra});const shown=q.f&&builds(q,cfg)&&reveal({q,key,age,len,hit,players,later,skip,extra,redraw,straight});if(shown)return shown;
  const song=songOf(q.s),a=DB.anime[song.id],top=q.t&&len>5000?q.t:"",build=builds(q,cfg),mood=q.r||q.m,quick=q.r&&len-hit<4000?1.9:1,kind0=q.e,kind=top?"grand":q.e,vote=q.g==="anthem",by=vote?[]:q.by||[],big=kind==="main"||kind==="ten",who=by[0]||q.o||"",colorOf=n=>{const p=Object.entries(players).find(([,x])=>x.name===n);return p?seatColor({uid:p[0],...p[1]}):DB.people.find(x=>x.user===n)?.color||"#ffd60a"},color=colorOf(who),k=len-hit>4000?1:.42,t0=Date.now()-age,at=()=>(Date.now()-t0-hit)/1000;
  // Sounds, each once. They're set up a moment early, so they land on time however busy the page is
  if(heard!==key){heard=key;played=-1}
  const beat=(q.u||750)/1000,cues=mood?[]:[[hit,()=>top?sfx.grand(top,q.p):sfx.entrance(kind,build)]];if(mood&&played<0){played=0;score("stage-"+mood,()=>at()+(PRE[mood]||0),2)}
  if(q.r)for(const [t,n,v,rate,pan] of cuesOf(q.r,beat,q.vs.length))cues.push([hit+t*1000/quick,s=>sfx.ours(n,s,v,rate,pan)]);
  if(build)hitsOf(hit/1000,beat).forEach((t,i)=>cues.push([hit-t*1000,s=>sfx.build(i,s,q.p)]));
  if(mood==="playful")for(let i=0;i<12;i++)cues.push([hit+(i+.5)*beat*500,s=>sfx.sticker(i,s)]);if(mood==="eerie")for(let i=1;i*2*beat<4.6;i++)cues.push([hit+i*2*beat*1000,s=>sfx.stood(i-1,s)]);
  for(const [ms,f] of cues)if(ms>played&&ms-age>-250){const due=t0+ms;later(setTimeout(()=>{played=Math.max(played,ms);f(Math.max(0,(due-Date.now())/1000))},Math.max(0,ms-age-(ms===hit&&!q.r?0:90))))}
  const stage=(mood||build)&&bigStage({mood,len:build?hit/1000:0,beat,a,song:song.n,by:song.by,line:claim(q),lc:color,lo:/--on:\s*([^;]+)/.exec(paint(color))?.[1]||"#0b0714",gold:q.p,since:at,quick,votes:q.vs?.map(([n,v])=>{const c=colorOf(n);return{n,v,c,on:/--on:\s*([^;]+)/.exec(paint(c))?.[1]||"#0b0714"}}),hi:q.by&&`${names(q.by)} love${q.by.length>1?"":"s"} it`,lo_:q.lo&&`${names(q.lo)} can't stand it`});
  if(build&&age<hit)later(setTimeout(()=>document.querySelector(".ent.bu")?.classList.remove("bu"),hit-age));
  const line=h("p.ent-line",{role:"status"},claim(q)),last=h("i.ent-wipe",{"aria-hidden":"true"}),foot=h("div.ent-foot",{},extra,skip&&h("button.ent-skip",{"data-quiet":"",onclick:skip},"Skip entrance"));
  const inside=mood?h("p.hush",{role:"status"},age>=hit?`${song.n}, ${song.by}. ${a.t}. ${claim(q)}`:""):top?grand(top,{song,title:a.t,claim:claim(q),since:at,tag:vote?"Group anthem":kind0==="main"?"Main event":kind0==="icon"?"Iconic":"You love this one",tens:q.p&&by.map(n=>[n,colorOf(n)])}):kind==="rust"?[h("div.ent-grime",{"aria-hidden":"true"}),h("div.ent-tape",{"aria-hidden":"true"},[0,1,2].map(i=>h("p",{style:`--i:${i}`},Array(8).fill(i%2?"KEEP AWAY":"DO NOT BID").join("  ✖  ")))),h("div.ent-mid",{},h("h1.ent-sign",{},"Nobody asked for this"),line)]
    :kind==="ten"?[h("div.ent-warp",{"aria-hidden":"true"},Array.from({length:36},(_,i)=>h("i",{style:`--a:${i*137.5%360}deg;--d:${(i*53%100)/100}`}))),cosmos(true),h("div.ent-mid",{},word(who),h("div.ent-badge",{},by.length?[h("b",{},`${q.n}`),"/10"]:h("b",{},"Signature")),by.length>1||!by.length?line:null)]
    :[kind==="main"&&cosmos(true),lights(),rows(kind==="main"&&who?who:"ICONIC"),wave(calm()),crowd(),pyro(at,kind==="main"?["#ffd60a","#ff4dd2","#2bd9ff","#ffffff"]:["#ffd60a","#ff9d2e","#fff3b0"],k),
      h("div.ent-mid",{},kind==="main"&&h("p.ent-band",{},"Main event"),word("ICONIC",kind==="main"?".first":""),kind==="main"&&who&&word(who,".then"),line)];
  return h("section.ent.e-"+(mood?"mood":kind)+(build&&age<hit?".bu":"")+(top?".g-"+top:"")+(top&&q.p?".all10":"")+"."+textureOf(a.id)+(big?".sky":"")+(k<1?".quick":""),{...tone(kind==="rust"?"#17100a":"#08060f"),style:`${tone(kind==="rust"?"#17100a":"#08060f").style};${paint(color)};--late:${-Math.max(0,Math.round(age))}ms;--hit:${hit}ms;--len-ms:${len}ms;--k:${k};--t:${-(Date.now()%60000)}ms;--next:${hueOf(q)};${vars(q,a)}`},
    h("div.ent-in",{},!top&&!mood&&backdrop(q),inside,!mood&&h("i.ent-grain",hidden),!top&&!mood&&h("p.ent-song",{},h("b",{},song.n),h("span",{},a.t))),stage||null,!build&&h("i.ent-black",{"aria-hidden":"true"}),!mood&&h("i.ent-flash",{"aria-hidden":"true"}),last,foot)}

// ---- the films. info: what a film shows about the song, and who's here
const infoOf=(q,players)=>{const song=songOf(q.s),a=DB.anime[song.id],colorOf=n=>{const p=Object.entries(players).find(([,x])=>x.name===n);return p?seatColor({uid:p[0],...p[1]}):DB.people.find(x=>x.user===n)?.color||"#ffd60a"},col=colorOf(q.by?.[0]||q.o||"");
  return{song:song.n,by:song.by,title:a.t,line:claim(q)||"Everybody knows this one",tens:q.p&&q.by,col,on:/--on:\s*([^;]+)/.exec(paint(col))?.[1]||"#0b0714",names:Object.values(players).filter(p=>p.online!==false).sort((x,y)=>(x.at||0)-(y.at||0)).map(p=>p.name)}};
const films=new Map();let reel=null; // films: how far each one is, 0 loading, 1 its pictures are there, 2 everything has been drawn once. reel: the one that's on
export function warmFilm(q,players){const k=q.s;if(!q.f||films.has(k))return;const tune=tuneOf(q.f,k);films.set(k,0);getScore(tune.score).catch(()=>{});ready(tune.film,infoOf(q,players),step=>step?films.set(k,1):reel?.q!==k).then(ok=>ok?films.set(k,2):films.delete(k)).catch(()=>films.delete(k))}
export const filmOn=()=>reel; // for tests
const PATIENCE=2500; // a film that isn't loaded after this long gives way to the usual entrance
function reveal({q,key,age,len,hit,players,later,skip,extra,redraw,straight}){
  if(reel?.key!==key)reel={key,asked:Date.now(),said:-1};const x=reel;if(x.old)return null;x.t0=Date.now()-age;
  if(!x.el){warmFilm(q,players);
    const far=films.get(q.s)||0,tune=tuneOf(q.f,q.s);if(far>1||far&&age>900){x.q=q.s;const secs=()=>(Date.now()-x.t0)/1000;x.f=tune.film;x.info=infoOf(q,players);x.el=film(x.f,x.info,secs,()=>{x.el=null;if(reel===x)stopScore()},straight?hit/1000:0);score(tune.score,secs,3,straight?7.7:0)}
    else if(age>PATIENCE&&Date.now()-x.asked>PATIENCE||!redraw){x.old=true;return null}else later(setTimeout(redraw,150))}
  if(x.el)for(const [s,f] of x.f.sounds?.(x.info)||[])if(s>x.said&&s*1000-age>-120)later(setTimeout(()=>{if(s>x.said){x.said=s;f(Math.max(0,s-(Date.now()-x.t0)/1000))}},Math.max(0,s*1000-age-80)));
  const about=()=>x.info?`${x.info.song}, ${x.info.by}. ${x.info.title}. ${x.info.line}`:"",say=h("p.hush",{role:"status"},age>=hit?about():"");if(age<hit)later(setTimeout(()=>say.textContent=about(),hit-age+300)); // nothing gives the name away before the drop
  return h("section.ent.e-film",{...tone("#000000"),style:`${tone("#000000").style};--late:${-Math.max(0,Math.round(age))}ms;--hit:${hit}ms;--len-ms:${len}ms;--next:${hueOf(q)}`},x.el,say,h("i.ent-wipe",{"aria-hidden":"true"}),h("div.ent-foot",{},extra,skip&&h("button.ent-skip",{"data-quiet":"",onclick:skip},"Skip entrance")))}

function scene({q,key,age,len,later,extra}){
  const song=songOf(q.s),a=DB.anime[song.id],lift=q.l&&len>4000?LIFT:0,main=len-lift,k=main/3400,x={q,a,src:artOf(a.id)};
  if(heard!==key){heard=key;if(age<900){const id=setTimeout(()=>sfx.arrive(q.w,2,q.k),Math.max(0,120-age));later(id)}lifted=""}
  // You gave it a 6 to 8: its card comes up, and a light runs around it once
  if(lift&&lifted!==key&&age<main+300)later(setTimeout(()=>{lifted=key;sfx.lift()},Math.max(0,main-age)));
  return h(`section.ent.scn.scn-${q.w}.lv3.${textureOf(a.id)}`+(len<2000?".quick":""),{...tone("#0b0914"),style:`${tone("#0b0914").style};--c:${a.col||"#7a6cff"};--on:#fff;--late:${-Math.max(0,Math.round(age))}ms;--hit:0ms;--len-ms:${Math.round(len)}ms;--k:${k.toFixed(3)};--t:${-(Date.now()%60000)}ms;--next:${hueOf(q)};${vars(q,a)}`},
    h("div.ent-in",{},SCENES[q.w](x),h("i.sn-sweep",hidden),h("i.ent-grain",hidden),
      lift?h("div.lift",{...hidden,style:`--up:${Math.round(main)}ms`},h("i"),h("div",{},h("img",{src:x.src,alt:""}),h("b"))):null,
      h("div.sn-title",{},h("h1",{role:"status",style:`--fit:${song.n.length>30?.55:song.n.length>18?.72:1}`},song.n),h("p",{},song.by),h("p.sn-show",{},a.t))),
    h("i.ent-flash",hidden),h("i.ent-wipe",hidden),h("div.ent-foot",{},extra))}
