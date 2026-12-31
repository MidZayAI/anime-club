// The draft on screen: pitches, reveals, bidding for first pick, picking, everyone's lineup, votes and results.
import {ALLIN,table as tabletop} from "./table.js";
import {DB,block,h,onColor,rng,paint,person as member,pic,store} from "./core.js";
import {special,GLITCH,OLD_SLOTS,STEPS,T,VARIANTS,autoPick,autoPitch,autoSlot,choices,fairly,isStar,lostPrice,offersFor,owes,read,scoreBuild,slotName,tagOf,tenth,tune} from "./auction.js";
import {bigOf,boardOf,isPitch,mainsOf,pictureOf,pitchName,pitchShort,stampOf} from "./pitch.js";
import {EVENTS,eventOf,eventSay} from "./events.js";
import {cueOpening,lightsOn,opening,warmOpening} from "./openings.js";
import {fame,guessOf,list,poolFor,ratingOf} from "./market.js";
import {ART,DESIGN,SONGS,TENS,idle,show,styleFor} from "./signature.js";
import {createRoom,joinForm,seatColor} from "./room.js";
import {sfx,clock,getScore} from "./sound.js";
import {LEAD,TAIL,intro,prepare} from "./clips.js";
import {keep,under} from "./bgm.js";
import {calm,confetti} from "./motion.js";
import {arm,finale} from "./finale.js";

export const VERSION=16; // goes up when a draft from before an update can no longer be played or scored the same way
const ui={},title=id=>DB.anime[id].t;
export const cut=p=>({slot:p.slot,id:p.id,c:p.c,...(p.ch!=null?{ch:p.ch}:{}),...(p.special?.kind?{sp:p.special}:{})});
const person=(s,uid)=>s.players?.[uid]||{name:"Someone"},color=(s,uid)=>seatColor({uid,...person(s,uid)});
const chars=(a,ch)=>[].concat(ch??[]).map(i=>a.ch?.[i]).filter(Boolean);
const large=src=>src.replace("/medium/","/large/");
const once=(key,f)=>{ui.done??=new Set();if(!ui.done.has(key)){ui.done.add(key);f()}};

// A full-screen entrance for the big cards. Purely decoration.
function flash(kind,colors,text,ms=1500){
  if(calm())return;document.querySelector(".fx")?.remove();
  const e=h("div.fx."+kind,{"aria-hidden":"true",style:colors.map((c,i)=>`--c${i}:${c}`).join(";")},h("i"),h("i"),h("b",{},text));document.body.append(e);setTimeout(()=>e.remove(),ms)}
// A 10/10 that isn't a signature: a golden 10 slams down, breaks open and leaves the card. About three seconds, the same for every show, in its fans' colors.
export function perfect(sp,card){
  const x=TENS[card],lead=1.3,tail=T.star/1000-lead,rest=x?intro(x[0],{lead,tail}):0;under(lead,rest||tail);sfx.perfect(!!rest);if(calm())return;document.querySelector(".fx")?.remove();const a=DB.anime[card];
  const e=h("div.fx.big10",{...hide,style:frame(sp)},a.b&&h("i.b-wide",{style:`background-image:url("${a.b}")`}),h("i.b-rays"),h("i.b-side"),h("i.b-side"),h("b.b-ten",{},"10"),h("span.b-bits",{},Array.from({length:26},(_,i)=>h("i",{style:`--a:${(i*137.5%360).toFixed(1)}deg;--d:${30+i*17%46}vmax;--z:${(.5+i*7%10/8).toFixed(2)}`}))),
    h("div.b-card",{},h("div.lot"+look(sp,card),{style:`${frame(sp)};${beat()}`},h("span.art",{},picture(sp,a),layers(sp,artOf(sp,a))))),h("i.b-flash"),h("div.b-name",{},h("strong",fitted(a.t),a.t),h("span",{},label(sp))));
  document.body.append(e);setTimeout(()=>e.remove(),T.star)}
const listColor=u=>member(u)?.color||"#2347ff",styleOf=u=>member(u)?.style||"";
// Pictures are loaded and unpacked a round ahead, so a card or an entrance never has to wait for one while it moves.
const ready=new Map(),fetchArt=src=>{if(!src||ready.has(src))return;const i=new Image();i.src=src;ready.set(src,i);i.decode?.().catch(()=>{});while(ready.size>60)ready.delete(ready.keys().next().value)};
const warm=(s,id)=>{const a=DB.anime[id];fetchArt(artOf(s,a));if(isStar(s)&&!calm())fetchArt(a.b);if(s?.kind==="signature"){const k=styleFor(a);if(k!=="plain")fetchArt(`img/foil/${k}.webp`)}};
const ahead=(g,c)=>g.packs?.[c]?.ids.forEach((id,i,l)=>{const s=special(id,g.lists),k=s.kind==="signature"&&styleFor(id);if(i<l.length-1)warm(s,id);const x=k?SONGS[k]:isTen(s)&&TENS[id];if(x)prepare(...x).catch(()=>{})});
function signature(sp,card){
  const k=styleFor(card),a=DB.anime[card];const rest=SONGS[k]?intro(SONGS[k][0]):0;under(LEAD,rest||TAIL);sfx.signature(k,!!rest);if(calm())return;document.querySelector(".fx")?.remove();
  const e=show(k,{title:a.t,small:label(sp),wide:a.b,style:frame(sp),card:h("div.lot"+look(sp,card),{style:`${frame(sp)};${beat()}`},h("span.art",{},picture(sp,a),layers(sp,artOf(sp,a))))});
  document.body.append(e);setTimeout(()=>e.remove(),T.signature)}
export function entrance(sp,quiet,card){
  if(sp.kind==="signature"&&!quiet)return signature(sp,card);if(isTen(sp))return quiet?sfx.lucky():perfect(sp,card);
  if(quiet)return({signature:()=>sfx.sign(DB.people.findIndex(p=>p.user===sp.owner)),shared:sfx.heart,nine:()=>{sfx.sign(DB.people.findIndex(p=>p.user===sp.owner));sfx.shine(1)},big:sfx.drum,flop:sfx.dud,split:sfx.rip,silver:()=>sfx.shine(0),gold:()=>sfx.shine(1),prism:()=>sfx.shine(2),glitch:sfx.glitch}[sp.kind]||(()=>{}))();
  if(sp.kind==="shared"){sfx.heart();flash("clash",sp.by.slice(0,2).map(listColor),"Shared favorite")}
  else if(sp.kind==="nine"){entrance(sp,true);flash("flood",[listColor(sp.owner)],`${sp.owner} gave it a 9`)}
  else entrance(sp,true)}
const RIBBON={...Object.fromEntries(Object.entries(VARIANTS).map(([k,[t,,n]])=>[k,()=>n?`${t} +${n}`:`${t} x-1 to x3`])),signature:s=>`${s.owner}'s signature`,nine:s=>`${s.owner}'s 9/10 +${tune.nine}`,shared:()=>"Shared favorite",big:()=>"Big name",split:()=>"Split opinions",flop:s=>s.score===2?"Bottom of the barrel":s.by?.length>1?"Everyone hates it":`${s.owner}'s 1/10`};
const ribbonStyle=sp=>isFull(sp)?frame(sp):null;
const label=s=>s.tens?(s.tens>1?`${["Double","Triple"][s.tens-2]||s.tens+"x"} 10/10`:`${s.by[0]}'s 10/10`):s.ten?`${s.ten}'s 10/10${s.kind==="signature"?s.owner===s.ten?" signature":`, ${s.owner}'s signature`:""}`:RIBBON[s.kind](s);
// How a special card looks. Every redraw picks its animations up where they were.
const own=s=>s?.kind==="signature"?styleOf(s.owner):"";
export const design=id=>DESIGN[DB.anime[id]?.t]||"plain";
// From the top: signatures (js/signature.js), 10/10s (.perfect), simple full art for shared favorites and 9/10s (.mid), glitched (.broken) and split shows (.rift), then normal cards, and faded ones for shows someone hates.
const isTen=s=>s?.kind!=="signature"&&!!(s?.ten||s?.tens),isSplit=s=>s?.kind==="split",isMid=s=>s?.kind==="nine"||(s?.kind==="shared"&&!s.tens&&!s.ten),isGlitch=s=>s?.kind==="glitch",isFull=s=>s?.kind==="signature"||isTen(s)||isMid(s)||isGlitch(s)||isSplit(s),pack=(s,id)=>s.kind==="signature"?styleFor(id):isTen(s)?"perfect":isGlitch(s)?"broken":isSplit(s)?"rift":"mid";
const artOf=(s,a)=>s?.kind==="signature"&&ART[styleFor(a)]||a.l||a.c;
const frame=s=>{if(s.kind==="signature")return paint(listColor(s.owner));if(isGlitch(s))return"--c:#19f0ff;--on:#121216;--frame:#3a3a46";if(isSplit(s))return`--c:${listColor(s.owner)};--on:#fff;--frame:linear-gradient(98deg,${listColor(s.owner)} 47%,#fff 47% 51%,#6f6c66 51%)`;const c=(s.by||[s.owner||s.ten]).map(listColor),n=Math.min(3,c.length);
  return isTen(s)?`--c:${c[0]};--c2:${c[1]||c[0]};--on:#fff;--frame:linear-gradient(115deg,${[...c,c[0]].join(",#fff6cf,#ffc93c,")})`:`--c:${c[0]};--on:#fff;--frame:linear-gradient(115deg,${c.slice(0,3).map((x,i)=>`${x} ${100*i/n}% ${100*(i+1)/n}%`).join(",")})`};
// Long titles get smaller letters.
const fitted=t=>({style:`--fit:${t.length>46?.62:t.length>28?.78:1}`});
const look=(s,id)=>(isFull(s)?`.full.${s.kind}.${pack(s,id)}${own(s)?"."+own(s):""}${s.kind==="signature"&&s.ten?".ten":""}`:s?.kind==="flop"?".faded":VARIANTS[s?.kind]?".metal."+s.kind:s?.kind?".shiny.famous":""),beat=()=>`--t:-${Date.now()%240000}ms`;
const hide={"aria-hidden":"true"};
export const cosmos=big=>h("span.cosmos",{"aria-hidden":"true"},h("i"),h("i"),h("i"),big&&Array.from({length:12},(_,i)=>h("i.star",{style:`--s:${i};--x:${(i*61+7)%97}%;--y:${(i*37+11)%93}%`})));
// What moves on each kind of card. seal: whose signature it is. rip: the gray half of a torn card, and shred the paper edge between the halves.
const layers=(s,src,still)=>isMid(s)?h("i.gleam",hide):isGlitch(s)?[h("i.blocks",{...hide,style:`background-image:url("${src}")`}),h("i.blocks",{...hide,style:`background-image:url("${src}")`}),!still&&h("span.rolls",hide,h("span",{},GLITCH.map(n=>h("b",{},"x"+n))))]
  :s.kind==="signature"?[idle(src),h("i.etch",hide),h("i.foil",hide),h("i.seal",hide)]
  :isSplit(s)?[h("i.rip",hide,h("i",{style:`background-image:url("${src}")`})),h("i.shred",hide)]
  :[h("i.rays",hide),h("i.gleam",hide),h("span.rise",hide,[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))),h("b.coin",hide,"10")];
export const static_=src=>h("span.static",{"aria-hidden":"true"},h("i",{style:`background-image:url("${src}")`}),h("i",{style:`background-image:url("${src}")`}),h("i"));
const shine=(s,big,src)=>isFull(s)?layers(s,src,true):s?.kind&&s.kind!=="flop"&&h("span.foil",hide);
function rates(g,id,user){
  const all=[...new Set(g.lists)].map(u=>[u,ratingOf(u,id)]),mine=user&&all.find(x=>x[0]===user)[1],rest=all.filter(x=>x[0]!==user&&x[1]);
  if(g.plain)return h("span.rate",{},all.map(([u,r])=>r?h("span.by",{},h("span.dot",{style:`--c:${listColor(u)}`}),`${u} ${r}`):null)); // the Stats page
  return[user&&h("span.rate",{},mine?[h("b",{},mine),h("span",{},"/10 from you")]:guessOf(id)?[h("b.guess",{},guessOf(id)),h("span",{},"/10 guess")]:h("span",{},"Not rated")),rest.length>0&&h("span.rate",{},rest.map(([u,r])=>h("span.by",{},h("span.dot",{style:`--c:${listColor(u)}`}),h("span.by-name",{},u+" "),String(r))))]}
// A split show: who likes it on the left, who doesn't on the right.
function sides(g,id,user){const l=[...new Set(g.lists)].map(u=>[u,ratingOf(u,id)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),half=(cls,l)=>h("span"+cls,{},l.map(([u,r])=>h("span",{"aria-label":`${u} ${r}`},h("b",{},r),h("span.dot",{style:`--c:${listColor(u)}`}))));
  return[h("span.sides",{},half(".for",l.filter(x=>x[1]>=6)),half(".not",l.filter(x=>x[1]<6))),user&&!g.plain&&!ratingOf(user,id)&&guessOf(id)&&h("span.rate",{},h("b.guess",{},guessOf(id)),h("span",{},"/10 guess"))]}
// The new signature posters come from another site than the covers. If one doesn't load, the cover takes its place.
const picture=(s,a)=>h("img",{src:artOf(s,a),alt:"",onerror:e=>{const c=a.l||a.c;if(e.target.src!==c)e.target.src=c}});
export function face(g,id,sp,user,{sold,since=9e9,age=9e9,big,back,tag,dear}={}){
  const a=DB.anime[id],s=sp,price=tag&&!sold&&h("span.tag"+(dear?".dear":""),{},tag,dear&&h("small",{},"too much"));
  if(back)return h("div.lot.down"+(back==="plain"?".plain":""),{},h("span.art",{},back!=="plain"&&h("span",{},"?"),price));
  if(isFull(s))return h("div.lot"+look(s,id)+(big?".hero":"")+(age<1400?".in":""),{style:`${frame(s)};${beat()};--late:${-Math.round(age)}ms`},
    h("span.art",{},picture(s,a),big&&a.b&&h("img.wide",{src:a.b,alt:""}),layers(s,artOf(s,a))),price,sold&&h("span.sold",{style:`--late:${-Math.max(0,Math.round(since))}ms`},sold),
    h("span.plate",{},h("span.whose",{},label(s)),h("b",fitted(a.t),a.t),isSplit(s)?sides(g,id,user):rates(g,id,user)));
  return h("div.lot"+look(s,id)+(big?".hero":"")+(age<1400?".in":""),{style:`${ribbonStyle(s)||""};${beat()};--late:${-Math.round(age)}ms`},
    h("span.art",{},h("img",{src:a.l||a.c,alt:""}),shine(s,true,a.l||a.c),s.kind&&s.kind!=="flop"&&h("span.ribbon",{},label(s)),price,sold&&h("span.sold",{style:`--late:${-Math.max(0,Math.round(since))}ms`},sold)),
    h("b",{},a.t),h("span.small",{},[a.y,a.ty].filter(Boolean).join(", ")),rates(g,id,user))}
// The small picture of a show on a board, with the same special look as its card.
export function thumb(p){const a=DB.anime[p.id],who=chars(a,p.ch),sp=p.special||p.sp;
  return h("span.duo-pic"+look(sp,p.id),{style:sp?.kind?`${ribbonStyle(sp)||""};${beat()}`:null},(who.length?who:[null]).map(x=>h("span.pic",{},x?h("img",{src:large(x[1]),alt:""}):sp?.kind==="signature"?picture(sp,a):h("img",{src:a.c,alt:""}))),shine(sp,false,a.c))}
// Someone's anime: the two big slots on top, the other six below. cell(slot, pick) adds to a tile: {cls, kids, tag, title, ...attributes}, and makes it a button if it has an onclick.
export function lineup({pitch,picks,cell,cls=""}){
  const big=bigOf(pitch);return h("div.lineup"+cls,{},boardOf(pitch).map(k=>{const p=picks.find(x=>x.slot===k),{cls:c="",kids,tag=big.includes(k)?`x${tune.big}`:null,title:t,...x}=cell?.(k,p)||{};
    return h((x.onclick?"button":"div")+".ls"+(big.includes(k)?".big":"")+(p?".has":"")+c,{"aria-label":`${slotName(k)}: ${p?title(p.id):"open"}`,...x},p&&thumb(p),h("span.ls-name",{},slotName(k),tag&&h("b",{},tag)),t!==false&&p&&h("span.ls-title",{},h("span",{},title(p.id))),kids)}))}
// A finished build. Ones from before the pitches had other slots and are shown as they were.
export function board({name,color:c,picks,genre,pitch},extra){
  return h("div.poster",{style:paint(c)},h("h3",{style:"font-size:24px;font-weight:800"},name),isPitch(pitch)?[h("p.pitch-of",{},pitchName(pitch)),lineup({pitch,picks})]
    :h("div.grid.eight",{},OLD_SLOTS.map(k=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],who=a?chars(a,p.ch):[],sp=a&&(p.special||p.sp);
      return h("figure",{},a?h("span.duo-pic"+look(sp,p.id),{style:sp?.kind?`${ribbonStyle(sp)||""};${beat()}`:null},(who.length?who:[null]).map(x=>pic(a,{src:x?x[1]:a.c})),shine(sp,false,a.c)):h("div.ph"),h("div",{style:"opacity:.85"},slotName(k,genre),a&&` $${p.c}`),h("div",{},a?(who.length?`${who.map(x=>x[0]).join(" and ")} (${a.t})`:a.t):"Empty"))})),extra)}

const sinceBid=(room,g)=>g.top?-Math.max(0,Math.round(room.now()-(g.top.at||room.now()))):-9999;
// Everyone at the top: their money, what they're making and a small map of their slots. Tap one to see the whole lineup.
const seated=g=>!["pitch","pitched","event","over"].includes(g.phase);
function people(room,g){const s=room.state;
  return h("div.chips",{},g.order.map(u=>{const lead=g.phase==="bid"&&g.top?.uid===u,on=lead||(["pick","place","mystery"].includes(g.phase)&&g.uid===u);
    return h("button.chip-p"+(on?".now":"")+(lead?".lead":"")+(g.phase==="bid"&&!lead&&g.out(u)?".gone":""),{style:`${paint(color(s,u))};--late:${sinceBid(room,g)}ms`,"data-quiet":"","data-row":u,"aria-label":`${person(s,u).name}: $${g.money[u]}. See their lineup`,onclick:()=>{ui.peek=u;sfx.open();room.redraw()}},
      h("b.who-is",{},person(s,u).name,!person(s,u).online&&!g.solo&&h("small",{}," (left)")),h("span.cash",{"data-u":u},`$${g.money[u]}`),(u!==room.uid||!seated(g))&&h("span.making",{},pitchShort(g.pitch[u])),
      h("span.map",{"aria-hidden":"true"},boardOf(g.pitch[u]).map(k=>h("i"+(bigOf(g.pitch[u]).includes(k)?".big":"")+(g.builds[u].some(p=>p.slot===k)?".on":"")))))}))}
function peek(room,g){
  const u=ui.peek;if(!g.order.includes(u))return null;const close=()=>{ui.peek=null;sfx.back();room.redraw()};
  return h("div.peek",{role:"dialog","aria-modal":"true","aria-label":`${person(room.state,u).name}'s lineup`,style:paint(color(room.state,u)),onclick:e=>e.target===e.currentTarget&&close()},h("div.peek-in",{},h("div.peek-top",{},h("h2",{},person(room.state,u).name),h("button",{id:"back","data-quiet":"",onclick:close},"Close")),h("p",{},pitchName(g.pitch[u])),lineup({pitch:g.pitch[u],picks:g.builds[u]})))}

// What the drawing of an event shows (openings.js): shows you know, but never one of this round's
const known=(g,ids,ok,n=5)=>{const no=new Set((ids||[]).map(id=>DB.anime[id].f)),r=rng(g.seed+"shown"),l=[];for(const u of new Set(g.lists.flat()))for(const x of poolFor(u))if(ok(x.score)&&x.a.c&&!no.has(x.a.f)){no.add(x.a.f);l.push([r(),x.a.l||x.a.c,x.score])}return l.sort((a,b)=>a[0]-b[0]).slice(0,n)};
const EVENT_X={allstars:v=>v>=9,dumpster:v=>v>0&&v<=4,blackout:v=>v>=7,heist:v=>v>=8},shownFor={};
function eventNeeds(s,g,k,ids){
  if(k==="payday"){const l=g.order.slice(0,5);return{names:l.map(u=>person(s,u).name),cols:l.map(u=>color(s,u)),on:l.map(u=>onColor(color(s,u)))}}if(!EVENT_X[k])return{};
  const key=g.seed+k;if(shownFor.key!==key){const l=known(g,ids,EVENT_X[k]),own=k==="heist"?g.order.flatMap(u=>g.builds[u].map(p=>DB.anime[p.id])).filter(a=>a.c).map(a=>a.l||a.c).slice(-5):[];Object.assign(shownFor,{key,pics:[...own,...l.map(x=>x[1])].slice(0,5),nums:l.map(x=>x[2])})}return{pics:shownFor.pics,nums:shownFor.nums}}

// The winner of a heist chooses first: two piles, everyone else's shows and the cards on the table
function heistAsk(g,side){const fan=l=>h("span.fan",{style:`--n:${l.length}`,"aria-hidden":"true"},l.map((src,i)=>src?h("img",{src,alt:"",style:`--i:${i}`}):h("i",{style:`--i:${i}`},"?"))),art=id=>DB.anime[id].l||DB.anime[id].c,theirs=g.order.filter(u=>u!==g.uid).map(u=>g.builds[u].map(p=>p.id)),mix=[];
  for(let i=0;mix.length<4&&i<8;i++)for(const l of theirs)if(l[i]&&mix.length<4)mix.push(l[i]);
  return h("div.heist-ask",{},h("button.heist-side.steal",{id:"steal","data-quiet":"",onclick:side("steal")},fan(mix.map(art)),h("b",{},"Steal a show")),h("button.heist-side",{id:"table","data-quiet":"",onclick:side("table")},fan([...g.table.filter(id=>id!==g.ids.at(-1)).slice(0,3).map(art),null]),h("b",{},"Take one from the table")))}

// Things that must happen even if a player is asleep. The host does them; if the host doesn't, the others step in.
function duties(room,g){
  const now=room.now(),on=room.players().filter(p=>p.online).map(p=>p.uid),rank=room.isHost()?0:1+on.filter(u=>u!==room.state.meta.host).indexOf(room.uid);if(!room.me())return;
  const late=(ms,key,map)=>{if(now<ms+300+rank*1500||(ui.duty===key&&Date.now()-ui.dutyAt<3000))return;ui.duty=key;ui.dutyAt=Date.now();const m=map();room.put(m,Object.keys(m)).catch(()=>{})},at=room.stamp();
  if(g.phase==="bid"){const n=String(g.bids.length);if(g.settled){ui.quietSince=ui.quiet===g.key+n?ui.quietSince:now;ui.quiet=g.key+n}
    late(g.settled?Math.min(ui.quietSince+(g.top&&g.top.c>=ALLIN&&g.top.c===g.max(g.top.uid)?2000:0),g.until):g.until,g.key+"sold"+n,()=>({[`lots/${g.key}/sold`]:{n,at}}))}
  else if(g.phase==="pick")late(g.until,g.key+"pick"+g.k,()=>({[`left/${g.key}_${g.k}`]:{uid:g.uid,id:autoPick(g,g.uid),at}}));
  else if(g.phase==="place")late(g.until,g.key+"place"+g.k,()=>{const slot=autoSlot(g,g.uid);return{[`left/${g.key}_${g.k}p`]:{id:g.id,slot,at,...(slot==="lead"&&mainsOf(g.id).length?{ch:[mainsOf(g.id)[0][0]]}:{})}}});
  else if(g.phase==="pitch")late(g.until,"pitch",()=>Object.fromEntries(g.order.filter(u=>!g.pitch[u]).map(u=>[`genres/${u}`,{g:autoPitch(g,u),at}])));
  else if(g.phase==="over"&&room.state.meta.phase==="play"&&now-(ui.overAt??=now)>=rank*2500&&!(ui.duty==="over"&&Date.now()-ui.dutyAt<3000)){ui.duty="over";ui.dutyAt=Date.now();room.put({"meta/phase":g.solo?"done":"vote"}).catch(()=>{})}}

// Which shows and pitches came up in this browser's last games, so the next one can bring others.
function noteRecent(seed,ids,pitches){const l=store.get("club-recent",[]),now=l.find(x=>x.seed===seed)||{seed,f:[]};now.f=[...new Set([...now.f,...ids.map(id=>DB.anime[id].f)])];now.p=pitches;store.set("club-recent",[now,...l.filter(x=>x.seed!==seed)].slice(0,3))}
export const recent=()=>[...new Set(store.get("club-recent",[]).flatMap(x=>x.f))],recentPitches=()=>store.get("club-recent",[])[0]?.p||[];
const dealAt=i=>100+i*80; // when each card lands on the table
// Sounds and entrances, each played once and only if it just happened.
function cues(room,g){
  const now=room.now(),fresh=t=>now-t<1300;
  if(g.due&&now>g.due.at-900)cueOpening(g.due.kind,room.state.meta.seed+"c"+g.due.cat,()=>room.now()-g.due.at);
  if(g.packs&&g.cat>=0&&g.phase!=="event")once("ahead"+g.key,()=>{const e=eventOf(room.state.meta);if(e?.cat===g.cat+1){if(e.kind==="blackout")getScore("open-lights").catch(()=>{});const x=eventNeeds(room.state,g,e.kind,g.packs[e.cat]?.ids);warmOpening(e.kind,x.pics,x)}ahead(g,g.cat);setTimeout(()=>ahead(g,g.cat+1),1500)});
  if(g.phase==="reveal"||g.phase==="open"){
    if(g.phase==="reveal"){g.ids.forEach((_,i)=>{const t=g.dealt+dealAt(i);if(now>=t)once(`${g.key}deal${i}`,()=>now-t<250&&sfx.deal(i%5))})}
    g.flips.forEach((f,i)=>{const t=f.star?f.at:f.up;if(f.hold&&now>=f.at)once(`${g.key}hold${i}`,()=>fresh(f.at)&&sfx.hold());if(now>=t)once(`${g.key}flip${i}`,()=>{if(fresh(t)){sfx.flip(i);entrance(g.cards[i],false,g.ids[i])}})})}
  if(g.phase==="mystery"){once(g.key+"warm"+g.k,()=>warm(g.special,g.id));if(!g.dark)once(g.key+"roll"+g.k,()=>fresh(g.since)&&sfx.roll());const t=g.turn+(g.dark&&!g.star?850:g.dark?250:0);if(now>=t)once(g.key+"turn"+g.k,()=>fresh(t)&&entrance(g.special,false,g.id))}
  if(g.phase==="bid"){if(g.top)once(g.key+"bid"+g.bids.length,()=>fresh(g.top.at||now)&&sfx.bid(g.bids.length));}
  if(g.line&&!g.solo&&!(g.top&&g.phase==="open"))once(g.key+"sold",()=>fresh(g.soldAt)&&sfx.gavel());
  if(g.phase==="pick"&&g.uid===room.uid&&g.k)once(g.key+"mine"+g.k,()=>fresh(g.since)&&sfx.turn());
  const l=g.log.at(-1);if(l)once(l.key+"took",()=>{if(!fresh(l.at))return;sfx.buy(l.c);
    if(l.heist||(l.special.kind==="signature"&&l.special.owner!==g.listOf(l.uid))){setTimeout(sfx.steal,450);flash("flood",[color(room.state,l.uid)],l.heist?`${person(room.state,l.uid).name} stole ${title(l.id)}!`:"Stolen!")}});
  // The stamps come down one player at a time
  if(g.phase==="taken")newest(g).forEach((r,i)=>{const t=g.since+STAMP(i);if(now>=t)once(`${g.key}stamp${i}`,()=>now-t<400&&(r.fit>1?(sfx.slam(1),sfx.combo()):r.fit>0?sfx.slam():r.fit?sfx.gross():sfx.nudge(1),r.duo&&setTimeout(sfx.heart,350),r.p.steal&&setTimeout(sfx.steal,200)))})}
// The highest price so far, and a big one
const recordOf=g=>g.line?.[0].c>=25&&g.line[0].c>Math.max(0,...g.log.filter(l=>!l.k&&!l.gift).map(l=>l.c));
const STAMP=i=>650+i*650;
// What everyone took this round, scored, in the order of the table.
const newest=g=>g.order.map(u=>g.log.filter(l=>l.uid===u&&l.cat===g.cat).at(-1)).filter(l=>l&&g.builds[l.uid].some(p=>p.id===l.id)).map(l=>({uid:l.uid,...scoreBuild(g,l.uid).rows.find(r=>r.p.id===l.id)}));
export const stampOn=(row,late)=>[row.fit&&h("span.fit"+(row.fit>1?".perfect":row.fit<0?".clash":""),{style:late!=null?`--late:${late}ms`:null},row.fit>1?"Perfect fit!":row.fit>0?"Fits!":"Clashes!",h("b",{},`${row.fit>0?"+":""}${row.plus[0][0]}`)),
  row.p.steal&&h("span.fit.steal",{style:late!=null?`--late:${late}ms`:null},"Stolen!",h("b",{},`+${row.p.steal.n}`)),
  row.duo&&h("span.fit.duo",{style:late!=null?`--late:${late+350}ms`:null},"Iconic duo!"),
  row.twice&&h("span.fit.twice",{},"Double!",h("b",{},`+${row.twice.toFixed(1)}`))].filter(Boolean);

// Casting: one main character of the show, or two as a duo. A show with only one doesn't ask.
const casting=id=>ui.slot==="lead"&&mainsOf(id).length>1;
const pickCast=(id,room)=>{const l=mainsOf(id),a=DB.anime[id];return h("div.casting",{role:"group","aria-label":"Pick one character, or two for a duo"},h("p.cast-ask",{},"Who's the star? ",h("span",{},"Pick one, or two for a duo")),
  h("div.cast"+(l.length>4?".two":l.length>3?".four":""),{style:`--n:${l.length>4?3:l.length}`},l.map(([i])=>{const [n,img]=a.ch[i],on=ui.ch.includes(i);return h("button.star",{id:"cast-"+i,type:"button","data-quiet":"","aria-pressed":String(on),onclick:()=>{ui.ch=on?ui.ch.filter(x=>x!==i):[...ui.ch,i].slice(-2);sfx.slot();room.redraw()}},h("img",{src:large(img),alt:""}),h("b",{style:`--w:${Math.max(...n.split(/[\s-]/).map(w=>w.length))}`},n))})))};
const starring=id=>ui.ch.map(i=>DB.anime[id].ch[i][0]).join(" and ");
// Choosing a slot fills the screen: the show on one side, your lineup on the other. back: how to change your mind, if you still can.
function slotScreen(room,g,{id,special,price,blind,back,go,label}){
  const me=room.uid,late=`--late:-${Math.max(0,Math.round(performance.now()-ui.openAt))}ms`,cast=!blind&&casting(id);
  const cell=(k,p)=>({cls:(p?"":".can")+(ui.slot===k?".on":""),...(p?{}:{id:"slot-"+k,"data-slot":k,"data-quiet":"","aria-pressed":String(ui.slot===k),onclick:()=>{ui.slot=k;ui.ch=[];sfx.slot();room.redraw()}})});
  return h("div.placing",{id:"placing",role:"dialog","aria-modal":"true","aria-label":blind?"Take a face-down show":`Choose a slot for ${title(id)}`,tabindex:"-1","data-keep":"placing",style:paint(STAGE)+";"+late},h("div.wrap.placer"+(blind?".blind":""),{},
    h("div.place-top",{},(back||cast)&&h("button",{id:"back","data-quiet":"",onclick:cast?()=>{ui.slot=null;ui.ch=[];sfx.back();room.redraw()}:back},"Back"),h("div.making-big",{},h("p",{},blind?"Take it face down for":"You're making"),h("h1",{},pitchName(g.pitch[me]))),g.until<Infinity&&h("div.count",{},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call"}))),
    h("div.place-card",{id:"place-card"},face(g,id,special,g.listOf(me),blind?{back:true,tag:price}:{big:true,tag:price})),
    h("div.place-side"+(cast?".is-cast":""),{},cast?pickCast(id,room):!blind&&lineup({pitch:g.pitch[me],picks:g.builds[me],cell}),
      h("button.go.take",{id:"take","data-quiet":"",disabled:ui.busy||(!blind&&!ui.slot)||(cast&&!ui.ch.length),onclick:go},cast?ui.ch.length?`Cast ${starring(id)}${label.match(/ for \$\d+$/)?.[0]||""}`:"Pick a character":label),ui.err&&h("p.err",{role:"alert"},ui.err))))}
const goLabel=pay=>ui.slot?`Put it in ${slotName(ui.slot)}${pay?` for $${pay}`:""}`:"Pick a slot";
// The chosen card glides from the table to the screen, and back again. Redraws pick it up where it was.
const GLIDE=460,cardAt=id=>document.querySelector(`.pickable[data-pick="${id}"]`)?.getBoundingClientRect();
function glide(){
  const e=document.getElementById("place-card"),f=ui.from,t=performance.now()-ui.openAt;if(!e||!f||calm()||t>GLIDE)return;const r=e.getBoundingClientRect();
  e.animate([{transform:`translate(${f.left-r.left}px,${f.top-r.top}px) scale(${f.width/r.width})`},{transform:"none"}],{duration:GLIDE,easing:"cubic-bezier(.22,1.1,.32,1)"}).currentTime=t}
function goBack(room,id){
  const e=document.getElementById("place-card"),box=document.getElementById("placing"),f=cardAt(id),done=()=>{if(ui.pick!==id||ui.busy)return;ui.pick=ui.slot=null;ui.closing=false;room.redraw();document.querySelector(`.pickable[data-pick="${id}"]`)?.focus({preventScroll:true})};
  if(ui.closing||ui.busy)return;sfx.back();if(calm()||!e||!f)return done();ui.closing=true;const r=e.getBoundingClientRect();
  e.animate([{transform:"none"},{transform:`translate(${f.left-r.left}px,${f.top-r.top}px) scale(${f.width/r.width})`}],{duration:240,easing:"cubic-bezier(.5,0,.3,1)",fill:"forwards"});box.classList.add("leaving");setTimeout(done,230)}
addEventListener("keydown",e=>{if(e.key==="Escape")document.getElementById("back")?.click()});
const withCast=(id,slot)=>slot==="lead"&&mainsOf(id).length?{ch:ui.ch.length?ui.ch:[mainsOf(id)[0][0]]}:{};
async function send(room,map){ui.busy=true;ui.err="";room.redraw();try{await room.put(map,Object.keys(map))}catch{ui.err="Someone was faster. Try again."}ui.busy=false;room.redraw()}
const choose=(room,id,e)=>{Object.assign(ui,{pick:id,slot:null,ch:[],closing:false,from:e.currentTarget.getBoundingClientRect(),openAt:performance.now(),focused:false});sfx.open();room.redraw()};

const clockBar=(timed=true)=>timed&&h("div.g-clock",{},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call",role:"status"}));
function bidPanel(room,g){
  const s=room.state,me=room.uid,n=g.bids.length,top=g.top,mine=top?.uid===me,seat=g.order.includes(me),open=g.phase==="bid",out=seat&&!!g.gaveUp[me],able=seat&&g.able(me),max=seat?g.max(me):0,last=Math.max(0,...g.bids.filter(b=>b.uid===me).map(b=>b.c)),done=!open||mine||out||!able||ui.busy;
  const bid=c=>send(room,{[`lots/${g.key}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}}),offers=top?STEPS.map(x=>top.c+x):[1,1+STEPS[1]];
  return h("div.bidding",{},h("div.bid-now",{},h("p",{},top?mine?"You lead":`${person(s,top.uid).name} leads`:"First pick"),h("div.now-bid"+(n?".hit":""),{style:`${top?paint(color(s,top.uid)):""};--late:${sinceBid(room,g)}ms`},`$${top?top.c:0}`)),
    seat&&h("div.bids",{},offers.map((c,i)=>h("button.go",{id:"bid"+i,"data-quiet":"",disabled:done||c>max,onclick:()=>bid(c)},`$${c}`)),
      h("button.pass",{id:"pass",disabled:done,onclick:()=>send(room,{[`lots/${g.key}/out/${me}`]:true})},out||!able?`Out for $${lostPrice(last)}`:[h("span",{},"I'm out"),h("small",{},`Pay $${lostPrice(last)}`)])),
    ui.err&&h("p.err",{role:"alert"},ui.err))}
// Every score card: the picture, the title and one number.
export function tally(g,p,score,x={}){
  const a=DB.anime[p.id],s=p.special||p.sp||{kind:""},src=artOf(s,a),who=chars(a,p.ch).map(c=>c[0]).join(" and ");
  return h((x.tag||"div")+".lot.tally"+look(s,p.id)+(x.cls||""),{style:`${(s.kind&&ribbonStyle(s))||""};${beat()}`,...x.on},h("span.art",{},picture(s,a),shine(s,true,src)),
    h("span.plate",{},h("b",fitted(a.t),a.t),who&&h("span.role",{},who),score!=null&&h("strong"+(score<0?".minus":""),{},score.toFixed(1))))}
const glow=s=>s?.kind==="signature"||s?.kind==="nine"?listColor(s.owner):s?.kind==="shared"?listColor(s.by[0]):s?.kind==="split"?listColor(s.owner):s?.kind==="flop"?"#77736a":{gold:"#ffcf3f",prism:"#ff9be0",glitch:"#19f0ff"}[s?.kind]||"#fff";
// Every card in the round. The best show sits in the middle. Shows already picked say who has them. While cards are being dealt and turned over, each one works out how far along it is, so a redraw never starts it again.
// A card turns over in one movement (.spin): both sides are there from the start and CSS turns them at the right moment, so nothing is rebuilt halfway. wait: ms until it shows its front.
const turning=(front,back,wait)=>h("div.spin",{style:`--over:${Math.round(wait-230)}ms`},h("div.under",{"aria-hidden":wait>0?"true":null},front),back);
function table(room,g,user,x={}){
  const s=room.state,now=room.now(),end=g.ids.length-1,can=x.pick&&choices(g,room.uid),order=g.solo?g.ids.map((_,i)=>i):[1,2,0,...g.ids.map((_,i)=>i).slice(3)],one=!g.solo&&["reveal","bid"].includes(g.phase)&&!g.dark;
  return h("div.lots.small-lots"+(one?".one":""),{style:`--k:${g.ids.length}`},order.map(i=>{const id=g.ids[i];
    const l=g.got?.get(id),f=g.flips[i],age=now-(f?.up??0),hidden=g.dark||i===end,shut=hidden?!l:!f||age<0,spins=!hidden&&f&&age<900&&["reveal","open"].includes(g.phase)&&!calm(),sold=l&&`${person(s,l.uid).name} $${l.c}`,dear=can&&!l&&!can.includes(id),mine=x.pick&&!l&&!dear,pay=mine&&g.solo?owes(g,room.uid,g.c,id):0,tag=!g.solo?null:mine?`Pay $${pay}`:`$${tagOf(g,id)}`;
    const card=shut?face(g,id,g.cards[i],user,{back:hidden?true:"plain",tag:hidden&&tag,dear}):face(g,id,g.cards[i],user,{age,sold,since:now-(l?.at??0),tag,dear}),place=!g.solo&&i<3?".at"+i:"";
    if(mine)return h("button.pickable"+place,{id:"pick-"+i,"data-pick":id,"data-quiet":"","aria-label":`${hidden?"A face-down show":title(id)}${pay?`, pay $${pay}`:""}`,onclick:e=>choose(room,id,e)},card);
    const late=t=>Math.round(t-now)+"ms",moving=["reveal","open"].includes(g.phase),timing=moving?`--deal:${late(g.dealt+dealAt(i)-120)};--hold:${late(f?.at??9e12)};--glow:${glow(g.cards[i])};--rumble:0ms`:null;
    return h("div.flip"+place+(shut&&!hidden?".shut":"")+(g.phase==="reveal"&&shut?".dealing":"")+(f?.hold&&shut?".hold":"")+(l||(dear&&x.pick)?".picked":""),{"data-at":calm()?f?.up:null,style:timing},spins?turning(face(g,id,g.cards[i],user,{age,tag,dear}),face(g,id,null,user,{back:"plain",tag:hidden&&tag}),-age):[shut&&!hidden&&h("div.under",{"aria-hidden":"true"},face(g,id,g.cards[i],user,{tag})),card])}))}
// Money counts down when it's spent, wherever the count had got to before a redraw.
function countCash(g){
  ui.cash??={};for(const e of document.querySelectorAll(".cash[data-u]")){const u=e.dataset.u,v=g.money[u],c=ui.cash[u];if(!c||c.room!==ui.room){ui.cash[u]={room:ui.room,from:v,to:v,at:-9e9};continue}
    if(c.to!==v)ui.cash[u]={room:ui.room,from:c.to,to:v,at:performance.now()};const k=ui.cash[u];if(calm()||performance.now()-k.at>700)continue;
    e.classList.add("spent");(function step(){const x=Math.min(1,(performance.now()-k.at)/700);if(!e.isConnected)return;e.textContent=`$${Math.round(k.from+(k.to-k.from)*(1-(1-x)**3))}`;if(x<1)requestAnimationFrame(step)})()}}
// Shrinks whatever is in the middle until it fits between the top and the bottom, so a round never scrolls.
export function fitIn(box=document.querySelector(".g-mid")){
  const e=box?.firstElementChild;if(!e)return;e.style.scale="";const room=box.clientHeight,k=Math.min(1,room/e.offsetHeight,box.clientWidth/e.offsetWidth);e.style.scale=k<1?k.toFixed(3):""}
addEventListener("resize",()=>fitIn());

// One color for the whole draft, from the pitches to the final score.
export const STAGE="#17142b";
const pitchCard=(p,x={})=>h((x.onclick?"button":"div")+".pitch",{style:`--img:url("${pictureOf(p).b||pictureOf(p).l}");${x.paint||""}`,...x,paint:null},x.who&&h("span.pitch-who",{},x.who),h("b",{},pitchName(p).replace("-","-\u2060")),h("span.pitch-big",{},bigOf(p).map(k=>h("span",{},slotName(k),h("b",{},`x${tune.big}`))),h("span.bonus",{},"Perfect fit",h("b",{},`+${2*stampOf(p)}`))));
// Also runs the daily draft (g.solo), which has no bidding and no clock.
export function playing(room,later){
  const s=room.state,{meta}=s,g=read(s,room.now()),me=room.uid,seat=g.order.includes(me),user=seat?g.listOf(me):null,now=room.now(),name=u=>person(s,u).name;
  const key=x=>[x.phase,x.key,x.bids?.length,x.k,x.phase==="mystery"&&room.now()>=x.up].join();
  if(ui.lot!==g.key+g.phase+g.k)Object.assign(ui,{lot:g.key+g.phase+g.k,slot:null,pick:null,side:null,ch:[],busy:false,err:"",closing:false,from:null,openAt:performance.now(),focused:false});
  const timed=g.until<Infinity;let mid,first=null,foot=null,screen=null,hurry=null,cls=".at-"+g.phase;
  const say=(big,small)=>h("p.g-say",{},big,small!=null&&h("b",{},small));
  if(g.phase==="pitch"){const mine=g.pitch[me];
    mid=h("div.pitches",{},h("h1",{},mine||!seat?"Waiting for the others":"What are you making?"),seat?h("div.pitch-row",{},offersFor(g,me).map(p=>pitchCard(p,{"data-pitch":p,"data-quiet":"","aria-pressed":String(mine===p),disabled:!!mine||ui.busy,onclick:()=>{sfx.lock();send(room,{[`genres/${me}`]:{g:p,at:room.stamp()}})}}))):null);
    foot=clockBar(timed)}
  else if(g.phase==="pitched")mid=h("div.pitches",{},h("div.pitch-row",{},g.order.map((u,i)=>pitchCard(g.pitch[u],{who:name(u),paint:paint(color(s,u))+`;--late:${Math.round(g.since+i*350-now)}ms`}))));
  else if(g.phase==="event"){cls+=".ev-"+g.event;mid=null;first=opening(g.event,{key:meta.seed+g.key,name:EVENTS[g.event][0],say:eventSay(g.event,g.solo),since:()=>room.now()-g.since,x:eventNeeds(s,g,g.event,g.ids)})}
  else if(g.phase==="reveal"||g.phase==="bid"){mid=table(room,g,user,{});foot=g.solo?say("Tap a show to take it"):[clockBar(),bidPanel(room,g)]}
  else if(g.phase==="open"){mid=table(room,g,user);foot=say(g.line[0].uid===me?"You pick first":`${name(g.line[0].uid)} picks first`,`$${g.line[0].c}`)}
  else if(g.phase==="taken"){const l=newest(g);mid=h("div.takes",{style:`--n:${l.length}`},l.map((x,i)=>h("div.take-of",{style:paint(color(s,x.uid))},h("p",{},h("b",{},name(x.uid)),h("span",{},slotName(x.p.slot),x.times.some(t=>t[1]!=="Glitch")&&h("b",{},`x${x.times[0][0]}`))),h("div.take-card",{},tally(g,x.p,null),stampOn(x,Math.round(g.since+STAMP(i)-now))))))}
  else if(g.phase==="mystery"){const up=now>=g.up;if(g.dark){cls+=".in-dark"+(now>=g.turn?".lit":"");first=lightsOn(meta.seed+g.key+"lights"+g.k,()=>room.now()-g.since)}mid=h("div.unveil",{},h("div.flip"+(up||g.dark?"":".shake"),{},calm()?face(g,g.id,g.special,user,up?{}:{back:true}):turning(face(g,g.id,g.special,user,{age:now-g.up}),face(g,g.id,null,user,{back:true}),g.up-now+(g.dark?330:0))));foot=g.dark&&up?say(title(g.id)):say(g.uid===me?"It's yours now":`${name(g.uid)} takes it face down`)}
  else if(g.phase==="over")mid=h("h1",{},"That's a wrap");
  else if(g.phase==="place"){const mine=g.uid===me;mid=h("div.unveil",{},h("div.flip",{},face(g,g.id,g.special,user)));foot=[clockBar(timed&&!mine),say(mine?"Where does it go?":`${name(g.uid)} is placing it`)];
    if(mine){const put=()=>{sfx.lock();const slot=ui.slot||autoSlot(g,me);send(room,{[`left/${g.key}_${g.k}p`]:{id:g.id,slot,at:room.stamp(),...withCast(g.id,slot)}})};hurry=put;screen=slotScreen(room,g,{id:g.id,special:g.special,go:put,label:goLabel()})}}
  else{const mine=g.uid===me,chosen=mine&&ui.pick,rob=chosen&&!g.ids.includes(chosen),blind=chosen&&(g.dark||chosen===g.ids.at(-1)),pay=chosen&&!g.gift?owes(g,me,g.c,chosen):0,who=name(g.uid);
    // A heist: steal from someone, or take one from the table like in any other round
    const side=x=>()=>{ui.side=x;sfx.open();room.redraw()},robbing=g.heist&&(!mine||ui.side==="steal");
    mid=g.heist&&mine&&!ui.side?heistAsk(g,side):robbing?h("div.rivals",{style:`--n:${g.order.length-1}`},g.order.filter(u=>u!==g.uid).map(u=>h("div.rival",{style:paint(color(s,u))},h("h3",{},name(u)),lineup({pitch:g.pitch[u],picks:g.builds[u],cell:(k,p)=>mine&&p?{id:"pick-"+p.id,"data-pick":p.id,"data-quiet":"",cls:".pickable","aria-label":`Steal ${title(p.id)}`,onclick:e=>choose(room,p.id,e)}:{}}))))
      :table(room,g,user,{pick:mine});
    foot=[clockBar(timed&&!chosen),g.solo?say("Tap a show to take it"):g.heist?mine?ui.side?h("div.g-say.heist-say",{},ui.side==="steal"?"Steal any show":"Take any card",h("button",{id:"other","data-quiet":"",onclick:side(ui.side==="steal"?"table":"steal")},ui.side==="steal"?"Take one from the table instead":"Steal a show instead")):say("Your call",`$${g.c}`):say(`${who} can steal a show`,`$${g.c}`):g.gift?say(mine?"Your show was stolen. Take one free":`${who} gets a free one`):say(mine?g.k?"Your pick":"You pick first":`${who} is picking`,`$${g.c}`)];
    if(chosen){const take=()=>{const at=room.stamp(),k=`left/${g.key}_${g.k}`,slot=ui.slot||autoSlot(g,me);sfx.lock();send(room,{[k]:{uid:me,id:chosen,at},...(blind?{}:{[k+"p"]:{id:chosen,slot,at,...withCast(chosen,slot)}})})};hurry=take;
      const special=rob?g.order.flatMap(u=>g.builds[u]).find(p=>p.id===chosen).special:g.cards[g.ids.indexOf(chosen)];
      screen=slotScreen(room,g,{id:chosen,special,price:g.solo?`$${pay}`:null,blind,back:()=>goBack(room,chosen),go:take,label:blind?`Take it${pay?` for $${pay}`:""}`:goLabel(pay)})}}
  // Two layers for the bidding: behind everything, and in front of the price but behind the buttons (table.js). They stay for a moment after the sale
  let layers=first;if(!g.solo&&(g.phase==="bid"||g.phase==="reveal"||g.phase==="open")&&g.bids){const most=u=>g.max(u);
    layers=tabletop({key:meta.seed+g.key,bids:g.bids.map(b=>({u:b.uid,c:b.c,at:b.at||0,all:b.c>=ALLIN&&b.c===most(b.uid)})),colors:Object.fromEntries(g.order.map(u=>[u,color(s,u)])),now:()=>room.now(),next:g.event==="rush"?T.rush:T.raise,ends:g.phase==="bid"&&!g.settled?g.until:Infinity,out:Object.keys(g.gaveUp||{}),alone:!!g.settled,sold:g.line&&g.top?{at:g.soldAt,u:g.line[0].uid,kind:recordOf(g)?"dear":"fair"}:null,price:g.line?".g-say b":".now-bid",row:u=>document.querySelector(`.chip-p[data-row="${u}"]`)})}
  const k0=key(g),tick=()=>{const t=room.now(),x=read(room.state,t);keep();cues(room,x);duties(room,x);
    if(key(x)!==k0)return room.redraw();
    const shut=[...document.querySelectorAll(".flip.shut[data-at]")].some(e=>+e.dataset.at<=t);if(["reveal","open"].includes(x.phase)&&shut)return room.redraw();
    const bar=document.getElementById("clock"),call=document.getElementById("call"),left=Math.max(0,x.until-t),len=x.len||T[x.phase]||1;
    if(bar)bar.style.width=Math.min(1,left/len)*100+"%";
    if(x.phase==="bid"?!x.settled:x.phase==="pitch"?seat&&!x.pitch?.[me]:["pick","place"].includes(x.phase)&&x.uid===me&&!ui.busy)clock(key(x)+(x.bids?.length||0),left,len);
    if(call&&left<Infinity){const n=Math.ceil(Math.min(left,len)/1000),say=x.phase==="reveal"?"":x.phase==="bid"?(x.settled?(x.top?"Sold!":"No bids"):`${n}s`):n+"s";if(call.textContent!==say)call.textContent=say}
    // Out of time: whatever is chosen so far goes through, instead of a show picked by the game.
    if(hurry&&left<900&&!ui.busy&&!ui.closing)hurry()};
  later(setInterval(tick,100));if(g.due||g.phase==="event")later(setTimeout(tick,Math.max(0,g.until-room.now()+4)));
  if(g.ids&&ui.noted!==meta.seed+g.key){ui.noted=meta.seed+g.key;noteRecent(meta.seed,g.ids,Object.values(g.pitch))}
  queueMicrotask(()=>{fitIn();tick();countCash(g);const e=document.getElementById("placing");if(e){glide();if(!ui.focused){ui.focused=true;e.focus({preventScroll:true})}}});
  const early=["pitch","pitched","over"].includes(g.phase);
  return[h("section.dg.tone.shift"+cls+(g.phase==="open"&&g.top&&recordOf(g)?".sale-dear":""),{"data-tone":STAGE,style:g.soldAt?`--late:${Math.round(g.soldAt-now)}ms`:null},layers,h("p.g-round",{},early?"":h("span",{},`Round ${g.cat+1} of 8`),g.event&&g.phase!=="event"&&h("b",{},EVENTS[g.event][0])),!early&&h("div.g-top",{},seat&&seated(g)&&h("h1.g-pitch",{},pitchName(g.pitch[me])),people(room,g)),h("div.g-mid",{},mid),h("div.g-foot",{},foot)),screen||(ui.peek&&!early?peek(room,g):null)]}

// Final result: the score plus a share of the votes, worth about 40% of a normal score. With two drafters only guests' votes count.
export const VOTES=55;
export function results(state){
  const g=read(state,Infinity),votes=Object.entries(state.votes||{}).filter(([v,t])=>v!==t&&g.order.includes(t)&&(g.order.length>2||!g.order.includes(v)));
  return{g,res:g.order.map(uid=>{const p=person(state,uid),s=scoreBuild(g,uid),n=votes.filter(v=>v[1]===uid).length,fans=votes.length?tenth(VOTES*n/votes.length):0;return{uid,p,s,votes:n,fans,final:tenth(s.total+fans)}}).sort((a,b)=>b.final-a.final||b.s.total-a.s.total)}}
// The best show most people haven't heard of.
export const gemOf=rows=>rows.filter(x=>x.base>=7.5&&fame(x.p.id)<.55).sort((a,b)=>b.base-a.base||fame(a.p.id)-fame(b.p.id))[0];
function moments(state,g,res){
  const out=[],name=u=>person(state,u).name,war=g.log.filter(l=>l.bids.length).sort((a,b)=>b.bids.length-a.bids.length||b.c-a.c)[0];
  const all=res.flatMap(r=>r.s.rows.map(x=>({...x,uid:r.uid}))),heist=g.log.find(l=>l.heist),stolen=all.filter(x=>x.p.special?.kind==="signature"&&x.p.special.owner!==g.listOf(x.uid)).sort((a,b)=>b.points-a.points)[0],deal=all.filter(x=>x.p.c<=3).sort((a,b)=>b.points-a.points)[0];
  const top=[...all].sort((a,b)=>b.points-a.points)[0];if(top)out.push(["Best pick",`${title(top.p.id)} got ${name(top.uid)} ${top.points.toFixed(1)} points for ${slotName(top.p.slot)}.`]);
  const two=all.find(x=>x.twice);if(two)out.push(["Double",`${title(two.p.id)} was ${name(two.uid)}'s worst show, and it went from ${two.twice.toFixed(1)} to ${two.points.toFixed(1)} points.`]);
  if(heist)out.push(["The heist",`${name(heist.uid)} stole ${title(heist.id)} from ${name(heist.from)}.`]);
  if(war?.bids.length>2)out.push(["Biggest bidding war",`${name(war.uid)} paid $${war.c} and took ${title(war.id)}.`]);
  if(stolen)out.push(["Best steal",`${name(stolen.uid)} took ${title(stolen.p.id)} from ${stolen.p.special.owner}.`]);
  if(deal)out.push(["Best bargain",`${title(deal.p.id)}, $${deal.p.c} for ${deal.points.toFixed(1)} points.`]);
  const bug=all.filter(x=>x.p.special?.kind==="glitch").map(x=>({...x,n:x.times.find(t=>t[1]==="Glitch")[0]})).sort((a,b)=>Math.abs(b.n-1)-Math.abs(a.n-1))[0];
  if(bug&&bug.n!==1)out.push([bug.n>1?"Luckiest glitch":"Worst glitch",`${title(bug.p.id)} came out at x${bug.n} for ${name(bug.uid)}.`]);
  return out.slice(0,4)}

export const outdated=()=>block("yellow",h("h1",{},"The draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished or scored."),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Start a new one")));
// Forget everything about the game before.
export const fresh=game=>{if(ui.room!==game)Object.assign(ui,{room:game,overAt:undefined,done:new Set(),lot:null,peek:null,ch:[],duty:"",saved:false,busy:false,err:""})};
export function auctionRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(meta.v!==VERSION)return outdated();
  fresh(room.code);
  if(!me)return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},"Anime draft"),h("p.lead",{},`${players.length} in the room`)),joinForm(room,{guestText:meta.phase==="done"?"This draft is over, but you can still look.":"No list here? Join as a guest to watch and vote."})));
  if(meta.phase!=="done")arm(room.code);
  if(meta.phase==="play")return playing(room,later);
  keep();later(setInterval(keep,500));

  const {g,res}=results(s),voted=s.votes?.[room.uid];
  if(meta.phase==="vote"){
    const eligible=players.filter(p=>p.online&&(g.order.length>2||!g.order.includes(p.uid))),n=eligible.filter(p=>s.votes?.[p.uid]).length,can=eligible.some(p=>p.uid===room.uid);
    return block(STAGE,h("div.stack.voting",{},h("div.center",{},h("h1",{},"Which one would you watch?"),eligible.length===0&&h("p.lead",{},"Only guests can vote when two people play.")),
      h("div.vote-row",{style:`--n:${g.order.length}`},g.order.map(u=>res.find(r=>r.uid===u)).map(r=>board({name:r.p.name,color:color(s,r.uid),picks:g.builds[r.uid],pitch:g.pitch[r.uid]},
        can&&r.uid!==room.uid&&h("button",{"aria-pressed":String(voted===r.uid),style:"background:var(--on);color:var(--c)",onclick:()=>room.put({["votes/"+room.uid]:r.uid})},voted===r.uid?"Your vote":"Vote for this")))),
      h("div.row.center",{},eligible.length>0&&h("p",{},`${n} of ${eligible.length} votes in`),host?h("button.go",{onclick:()=>room.put({"meta/phase":"done"})},"Reveal the winner"):h("p",{},"The host reveals the winner."))));
  }
  const mine=res.find(r=>r.uid===room.uid);
  if(mine&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:`${me.name}'s anime`,by:me.name,color:color(s,room.uid),theme:"auction",v:VERSION,pitch:g.pitch[room.uid],title:mine.s.title,picks:g.builds[room.uid].map(cut),final:Math.round(mine.final*10)/10,won:res[0]===mine,at:room.now()})}
  const tie=res[1]&&res[0].final===res[1].final;
  const v=meta.reveal||{n:0,at:0};
  return finale({key:room.code,stage:{n:v.n,at:v.at,now:room.now,next:host?n=>room.put({"meta/reveal":{n,at:room.stamp()}}):null,host:person(s,meta.host).name},draw:()=>room.redraw(),cheer:()=>{sfx.win();if(tie||res[0]===mine)confetti()},
    sides:g.order.map(u=>res.find(r=>r.uid===u)).map(r=>({who:r.p.name,color:color(s,r.uid),g,u:r.uid,s:r.s,final:r.final,plus:s.votes?[[`${r.votes} ${r.votes===1?"vote":"votes"}`,r.fans]]:[]})),
    head:tie?"It's a tie!":`${res[0].p.name} wins`,
    after:h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("draft",{v:VERSION,...(meta.events?{events:meta.events}:{})});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery")),
    below:block("cream",h("h2.title",{},"Moments"),h("div.g2",{},moments(s,g,res).map(([k,v])=>h("div.card-l",{},h("h3",{},k),h("p",{},v)))))});
}
// Full art cards tilt toward the pointer, and the foil catches the light where it is.
if(matchMedia("(hover:hover)").matches){let on=null;addEventListener("pointermove",e=>{const c=e.target.closest?.(".lot.full,.sc.live");if(on&&on!==c){on.classList.remove("lit")}on=c;if(!c||calm())return;
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.classList.add("lit");for(const [k,v] of [["--mx",x],["--my",y]])c.style.setProperty(k,Math.max(0,Math.min(1,v)).toFixed(3))},{passive:true})}
