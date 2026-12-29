// What the Stats and Compare pages share: the cards that turn over, songs that play, panels that only change when their numbers do, and the numbers themselves.
import {DB,DONE,DROPPED,HOLD,PLAN,WATCHING,avg,folks,h,loadPast,loadRest,num,paint} from "./core.js";
import {special} from "./auction.js";
import {songOf} from "./quiz.js";
import {design,face} from "./stage.js";
import {songCard} from "./songcard.js";
import {ratings,watchRatings} from "./taste.js";
import {watchGallery} from "./room.js";
import {hush,play,unlock} from "./clips.js";
import {calm} from "./motion.js";
import {sfx} from "./sound.js";
import {profile} from "./stats.js";
import {lit,tell,untell} from "./charts.js";
import {buys,drafted,gather} from "./games.js";

const STATUS={[WATCHING]:"Watching",[DONE]:"Finished",[HOLD]:"On hold",[DROPPED]:"Dropped",[PLAN]:"Plans to watch"};
// user: whose cards are shown. past, gallery: finished games. loaded: the songs are there.
export const S={user:"",past:[],gallery:{},loaded:false};
const names=()=>folks().map(p=>p.user),who=u=>folks().find(p=>p.user===u),plural=(n,w)=>`${num(n)} ${w}${n===1?"":"s"}`,pct=x=>Math.round(x*100)+"%",one=x=>x.toFixed(1);
const color=u=>lit(who(u)?.color||"#8b8799"),dot=u=>h("span.dot",{style:paint(who(u)?.color)});

// ---- what the numbers are based on, worked out once until something changes
let memo=new Map();const once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
const prof=u=>once("p"+u,()=>profile(who(u))),games=()=>once("games",()=>gather(S.past,S.gallery,names()));
const loveOf=id=>{const v=Object.values(ratings()).map(l=>l[id]).filter(Boolean);return v.length?avg(v):null};
const songsOf=u=>once("s"+u,()=>Object.entries(ratings()[u]||{}).map(([id,n])=>({id,n,s:songOf(id)})).filter(x=>x.s&&DB.anime[x.s.id]).map(x=>({...x,a:DB.anime[x.s.id],rest:Object.entries(ratings()).filter(([v,l])=>v!==u&&l[x.id]).map(([v,l])=>[v,l[x.id]])})).sort((a,b)=>b.n-a.n));
const bought=()=>once("buys",()=>buys(games(),loveOf));
const showScore=u=>once("ss"+u,()=>{const m=new Map();for(const r of prof(u).rated)m.set(r.a.f,Math.max(m.get(r.a.f)||0,r.score));return m});

// ---- cards: the ones from the drafts, with their real designs. A tap turns them over.
const finish=(r,user)=>once(`f${user}/${r.a.id}/${r.score}`,()=>dressed(r,user));
function dressed(r,user){ // which card a show is on this person's page
  const x=special(r.a.id,names());if(x.kind==="signature"&&x.owner===user)return x;if(x.tens&&r.score>=8)return x;
  if(r.score===10)return{kind:"ten",owner:user,ten:user};if(r.score===1)return{kind:"flop",owner:user,score:1,by:[user]};if(r.score===2)return{kind:"flop",owner:user,score:2};
  return x.kind==="shared"&&r.score>=8?{...x,ten:undefined}:{kind:""}}
const G=u=>({rule:"none",plain:true,lists:[u,...names().filter(x=>x!==u)]});
function history(r,user){
  const others=folks().filter(p=>p.user!==user).map(p=>[p.user,p.rows.find(x=>x.a.id===r.a.id)]),d=drafted(games(),r.a.id),mine=d.filter(x=>x.by===user),line=(k,v)=>h("div",{},h("dt",{},k),h("dd",{},v)),a=r.a;
  return[h("dl.facts",{},line(h("span",{},dot(user),user),r.score?`${r.score}/10`:STATUS[r.status]||"Not rated"),others.map(([u,x])=>line(h("span",{},dot(u),u),x?x.score?`${x.score}/10`:STATUS[x.status]:"Hasn't seen it")),a.m?line("MyAnimeList",a.m.toFixed(1)):null,
      line("Watched",`${plural(r.eps,"episode")}, ${num(r.eps*(a.d||24)/60)} hours`),line("From",[a.y,a.s?.[0]].filter(Boolean).join(", ")||"Unknown")),
    d.length?h("p",{},`${plural(d.length,"time")} in an anime draft for $${Math.round(avg(d.map(x=>x.c)))} on average.`,mine.length?` ${user} took it ${mine.length===d.length?"every time":plural(mine.length,"time")}.`:""):h("p",{},"Never picked in an anime draft."),
    h("a",{href:`https://myanimelist.net/anime/${a.id}`,target:"_blank",rel:"noopener",onclick:e=>e.stopPropagation()},"MyAnimeList")]}
function showCard(r,user,props={}){
  let back=false,busy=false;const front=face(G(user),r.a.id,finish(r,user),user),behind=h("div.behind",{style:paint(who(user).color)},h("b",{},r.a.t)),e=h("div.flip",{role:"button",tabindex:0,"aria-label":`${r.a.t}. Turn over`,...props},front);
  const turn=()=>{if(busy)return;back=!back;if(back&&behind.childElementCount===1)behind.append(...history(r,user));const swap=()=>{e.replaceChildren(back?behind:front);e.classList.toggle("back",back)};sfx.flip();if(calm())return swap();
    busy=true;const P="perspective(1100px) ";e.animate([{transform:P+"rotateY(0)"},{transform:P+"translateY(-10px) rotateY(90deg)"}],{duration:150,easing:"ease-in"}).finished.then(()=>{swap();return e.animate([{transform:P+"translateY(-10px) rotateY(-90deg)"},{transform:P+"rotateY(9deg)",offset:.65},{transform:P+"rotateY(0)"}],{duration:380,easing:"ease-out"}).finished}).catch(()=>{}).then(()=>busy=false)};
  e.onclick=ev=>{if(ev.target.closest("a"))return;innerWidth<700&&e.closest(".hand")?openShow(r,user):turn()};e.onkeydown=ev=>{if(ev.target===e&&["Enter"," "].includes(ev.key)){ev.preventDefault();turn()}};return e}
// Cards that are off screen hold still, which keeps phones smooth
const shelf=(cls,...kids)=>{const e=h("div.shelf"+cls,{"data-keep":null},...kids);if("IntersectionObserver" in window)new IntersectionObserver(l=>e.classList.toggle("rest",!l.at(-1).isIntersecting),{rootMargin:"120px"}).observe(e);return e};
let dialog=null;
function openShow(r,user=S.user){
  untell();dialog?.remove();const close=()=>dialog.close();dialog=h("dialog.show-d",{"aria-label":r.a.t},h("div.show-in",{},h("div.show-card",{},face(G(user),r.a.id,finish(r,user),user)),h("div.behind",{style:paint(who(user).color)},h("b",{},r.a.t),history(r,user),h("button",{onclick:close},"Close"))));
  dialog.onclick=e=>{if(e.target===dialog)close()};const mine=dialog;dialog.onclose=()=>mine.remove();document.body.append(dialog);dialog.showModal();dialog.querySelector("button").focus();sfx.open()}

// ---- playing a song from the page. One at a time; a second tap stops it.
let song="",stopT=0;const mark=()=>{for(const e of document.querySelectorAll("[data-song]"))e.classList.toggle("playing",e.dataset.song===song)};
const stopSong=()=>{clearTimeout(stopT);if(song){song="";hush(.3);mark()}};
function tapSong(id,el){if(song===id)return stopSong();unlock();song=id;clearTimeout(stopT);mark();play(id,30).then(()=>{if(song===id)stopT=setTimeout(()=>{song="";mark()},30500)}).catch(()=>{if(song===id){song="";mark()}el?.classList.add("no-clip")})}
function track(x,user,props={}){
  const c=songCard({s:x.id,e:x.n<=3?"rust":""},{love:x.n}),l=c.querySelector(".sc-spec");l.replaceChildren(user?"Rated":"Group",h("b",{},Number.isInteger(x.n)?x.n:one(x.n)));
  return h("button.song-c",{type:"button","data-quiet":"","data-song":x.id,"aria-label":`Play ${x.s.n} by ${x.s.by}`,onclick:e=>tapSong(x.id,e.currentTarget),...props},c,x.note&&h("span.note",{},x.note))}
const cd=x=>h("button.cd",{type:"button","data-quiet":"","data-song":x.id,"aria-label":`Play ${x.s.n}`,onclick:e=>tapSong(x.id,e.currentTarget)},h("img",{src:x.a.c,alt:"",loading:"lazy"}));
const small=(r,user=S.user)=>h("button.cd",{type:"button","data-quiet":"","aria-label":r.a.t,onclick:()=>openShow(r,user)},h("img",{src:r.a.c,alt:"",loading:"lazy"}));

// ---- panels. sig says what a panel shows; it's only filled again when that changes.
function panel(title,cls,sig,fill){
  const sub=h("p.pn-sub"),body=h("div.pn-b"),t=h("h2",{},title),el=h("section.pn"+cls,{},h("div.pn-h",{},t,sub),body),mem={};let was;
  el.update=()=>{const k=JSON.stringify(sig());if(k===was)return;was=k;const o=fill(body,mem)||{};if(o.sub!=null)sub.textContent=o.sub;if(o.title)t.textContent=o.title;el.hidden=!!o.hide};return el}
const chart=(body,mem,make)=>mem.c??=(c=>{body.append(c);return c})(make());
const picks=(cls,opts,now,go)=>h("div.pills"+cls,{role:"group"},opts.map(([k,t])=>h("button",{type:"button","aria-pressed":String(k===now),onclick:()=>go(k)},t)));

function hoverSay(box){const show=e=>{const t=e.target.closest("[data-say]");if(!t)return untell();const r=t.getBoundingClientRect();tell(r.left+r.width/2,r.top,h("span",{},t.dataset.say))};box.addEventListener("pointerover",show);box.addEventListener("focusin",show);box.addEventListener("pointerleave",untell);box.addEventListener("focusout",untell)}

function count(el,to,dec=0,unit=""){const from=el._v??0;if(el._v===to)return;el._v=to;const say=v=>el.textContent=v.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec})+unit;if(calm()||document.hidden)return say(to);const t0=performance.now();(function go(t){if(el._v!==to)return;const k=Math.min(1,Math.max(0,(t-t0)/1100));say(from+(to-from)*(1-(1-k)**3));if(k<1)requestAnimationFrame(go)})(t0)}
// Their signatures first, then the best 10s, so everyone's hand looks like them
function hand(u){const l=prof(u).rated.filter(safe),sign=l.filter(r=>finish(r,u).kind==="signature").sort((a,b)=>(design(b.a.id)!=="plain")-(design(a.a.id)!=="plain")||b.score-a.score),used=new Set(sign.map(r=>r.a.f)),rest=l.filter(r=>r.score>=8).map(r=>[r.score*2+(finish(r,u).tens?1:0),r]).sort((a,b)=>b[0]-a[0]||b[1].a.p-a[1].a.p).map(x=>x[1]).filter(r=>!used.has(r.a.f)&&used.add(r.a.f)),s=[...new Map(sign.map(r=>[r.a.f,r])).values()].slice(0,3),x=rest.slice(0,5-s.length);
  return[x[0],s[1],s[0],s[2],x[1],...x.slice(2)].filter(Boolean)}
// Shows that can be pictured
const safe=r=>!r.a.x&&r.a.c;

// ---- keeps a page up to date: lists, ratings and finished games arrive here, and draw() runs once for each batch. Returns how to stop.
export const forget=()=>memo=new Map();
export function follow(draw){
  let gone=false,later=0;const stops=[],keep=f=>f.then(s=>gone?s():stops.push(s)).catch(()=>{}),fresh=()=>{if(gone)return;forget();clearTimeout(later);later=setTimeout(()=>{if(!gone)draw()},60)};
  forget();loadRest().then(()=>{S.loaded=true;fresh()}).catch(()=>{});loadPast().then(l=>{S.past=l;fresh()});
  keep(watchRatings(fresh));keep(watchGallery(g=>{if(gone)return;S.gallery=g||{};fresh()}));
  return()=>{gone=true;stops.forEach(f=>f());stopSong();untell();dialog?.close?.()}}

export {names,who,plural,pct,one,color,dot,once,prof,games,loveOf,songsOf,bought,showScore,finish,G,showCard,shelf,openShow,stopSong,mark,tapSong,track,cd,small,panel,chart,picks,hoverSay,count,hand,safe};
