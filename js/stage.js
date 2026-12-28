// The auction on screen: house rule, reveals, bidding for first pick, picking, halftime, votes and results.
import {DB,block,h,onColor,paint,person as member,pic,store,TONES} from "./core.js";
import {GENRES,GLITCH,RULES,SLOTS,STACKED,T,VARIANTS,autoPick,autoSlot,belongs,choices,clock,comboName,comboWith,drawRule,fairly,isStar,lostPrice,owes,read,ruleText,scoreBuild,slotName,steps,suggest,tagOf,teams,tenth} from "./auction.js";
import {list,ratingOf,worth} from "./market.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {arm,finale} from "./finale.js";

export const VERSION=11; // goes up when a draft from before an update can no longer be played or scored the same way
const ui={},title=id=>DB.anime[id].t,times=n=>"x"+n,ord=n=>["first","second","third","fourth","fifth","sixth"][n]||`${n+1}th`;
export const cut=p=>({slot:p.slot,id:p.id,c:p.c,...(p.ch!=null?{ch:p.ch}:{}),...(p.special?.kind?{sp:p.special}:{})});
const person=(s,uid)=>s.players?.[uid]||{name:"Someone"},color=(s,uid)=>seatColor({uid,...person(s,uid)});
const chars=(a,ch)=>[].concat(ch??[]).map(i=>a.ch?.[i]).filter(Boolean);
const once=(key,f)=>{ui.done??=new Set();if(!ui.done.has(key)){ui.done.add(key);f()}};

// A full-screen entrance for the big cards. Purely decoration.
function flash(kind,colors,text,ms=1500){
  if(calm())return;document.querySelector(".fx")?.remove();
  const e=h("div.fx."+kind,{"aria-hidden":"true",style:colors.map((c,i)=>`--c${i}:${c}`).join(";")},h("i"),h("i"),h("b",{},text));document.body.append(e);setTimeout(()=>e.remove(),ms)}
// A perfect 10 stops everything: lights out, stars rush in, one flash, and the card lands.
const LAND=T.slam;
export function takeover(sp,card){
  const twin=sp.by?.length>1,bad=isDoom(sp);bad?sfx.doom(twin):sfx.galaxy();if(sp.tens)sfx.heart();if(calm())return;document.querySelector(".fx")?.remove();
  const sky=h("canvas"),a=DB.anime[card],full=isArt(sp),src=a.l||a.c,small=sp.kind==="signature"?`${sp.ten}'s 10/10 signature`:`${label(sp)}${twin?`: ${names(sp.tens>1?sp.by.slice(0,sp.tens):sp.by)}`:""}`,shake=bad?"sucked":"quake";
  const e=h("div.fx.nova"+(full?".themed."+pack(sp,card):"")+(bad&&twin?".twin":""),{"aria-hidden":"true"},h("i.void"),bad?h("span.maw",{},(twin?sp.by.slice(0,2):[0]).map(()=>h("span",{},h("i.disk"),h("i.core")))):h("i.swirl"),full&&a.b&&h("i.scene",{style:`background-image:url("${a.b}")`}),sky,
    sp.tens&&beams(sp),h("i.flash"),h("i.ring"),h("i.ring"),bad&&h("i.shatter"),
    full?h("span.hero10"+look(sp,card),{style:frame(sp)},h("img",{src,alt:""}),layers(sp,src)):h("span.hero10"+galaxyClass,{},h("img",{src,alt:""}),cosmos(true)),full?h("b",fitted(a.t),a.t,h("small",{},small)):h("b",{},`${sp.ten}'s 10/10`));
  document.body.append(e);stars(sky,full&&pack(sp,card));document.body.classList.add(shake);setTimeout(()=>document.body.classList.remove(shake),LAND+650);setTimeout(()=>e.remove(),4000)}
const names=l=>l.length>2?`${l.slice(0,-1).join(", ")} and ${l.at(-1)}`:l.join(" and ");
// One beam of light for everyone who loves it, meeting in the middle.
const beams=sp=>sp.by.map((u,i)=>h("i.beam",{style:`--c:${listColor(u)};--r:${-90+i*360/sp.by.length}deg`}));
// Shorter ones: a show everyone loves, and the bottom of the barrel.
function pop(kind,sp,card,ms){
  if(calm())return;document.querySelector(".fx")?.remove();const a=DB.anime[card],src=a.l||a.c;
  const e=h(`div.fx.pop.${kind}.${pack(sp,card)}`,{"aria-hidden":"true"},sp.tens&&beams(sp),h("span.hero10"+look(sp,card),{style:frame(sp)},h("img",{src,alt:""}),layers(sp,src)),h("b",fitted(a.t),a.t,h("small",{},label(sp))));document.body.append(e);setTimeout(()=>e.remove(),ms)}
// A signature that isn't a 10/10: its wide picture sweeps across the screen.
export function unveil(sp,card){
  if(calm())return;document.querySelector(".fx")?.remove();const a=DB.anime[card],src=a.b||a.l||a.c;
  const e=h("div.fx.banner."+design(card),{"aria-hidden":"true",style:paint(listColor(sp.owner))},h("div.strip-art",{},h("i.scene",{style:`background-image:url("${src}")`}),h("i.etch"),h("i.foil")),h("b",{},a.t,h("small",{},`${sp.owner}'s signature`)));document.body.append(e);setTimeout(()=>e.remove(),1700)}
const galaxyClass=".galaxy";
// A spiral galaxy that spins faster as it falls in on itself, then bursts when the card lands.
const SKY={love:["#ffffff","#fff0c9","#ffd35a","#ff9ec4","#ff5c93","#ffe3ee","#ffc0d8"],doom:["#ffb98a","#ff7a2e","#ff3b1f","#c21407","#7a0a05","#ff5a36","#3a0502"],water:["#ffffff","#e3f7ff","#a9e2ff","#5dbbe4","#8fe3d0","#ffd3e2","#d9f4ff"],moon:["#ffffff","#fff6d8","#f3e3ae","#9db9d6","#4f7fa3","#dfe9f2","#ffd9c2"],steel:["#ffffff","#e8f0fa","#bbd6f1","#8aa3bd","#e0352f","#ff5a4d","#5f7187"],petals:["#ffffff","#ffe3ef","#ffb7d2","#ff8ab5","#ffe9a8","#9fdcf7","#ffd0e0"],glass:["#ffffff","#ffd9a0","#ff9a3d","#b06bff","#5d43e4","#3f7dff","#e3b8ff"]};
function stars(cv,own){
  const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext("2d"),R=Math.hypot(W,H)*.62,t0=performance.now(),tint=SKY[own]||["#ffffff","#ffb3e8","#ff5fcf","#a78bff","#6fb4ff","#7df3ff","#ffd08a"];
  const all=Array.from({length:Math.min(1500,Math.round(W*H/520)+350)},(_,i)=>{const d=Math.random()**.7,arm=i%4*Math.PI/2;return{d,a:arm+d*5.2+(Math.random()-.5)*(.95-d*.35),s:.8+Math.random()**3*3.4,v:.35+Math.random()*1.5,k:tint[Math.floor(d*4+Math.random()*3)]}});
  c.globalCompositeOperation="lighter";
  (function draw(){const t=performance.now()-t0;if(t>4000||!cv.isConnected)return;requestAnimationFrame(draw);
    c.globalCompositeOperation="source-over";c.fillStyle=t<LAND?"#05020f40":"#05020f30";c.fillRect(0,0,W,H);c.globalCompositeOperation="lighter";
    const x=Math.min(1,t/LAND),pull=1-x**3.2,spin=x*2.4+x**4*9,out=Math.max(0,t-LAND)/1000,grow=1-Math.exp(-2.6*out);
    c.globalAlpha=Math.min(1,t/450)*(t>3300?Math.max(0,(3900-t)/600):1);
    for(const p of all){const rr=t<LAND?R*p.d*pull+4:R*p.v*grow*1.25+4,a=p.a+(t<LAND?spin*(1.35-p.d*.6):spin*(1.35-p.d*.6)+out*.25),px=W/2+Math.cos(a)*rr,py=H/2+Math.sin(a)*rr*(t<LAND?.62+.38*x:1);
      c.fillStyle=p.k;if(t>LAND&&out<.7){const l=26+90*p.v*(1-out/.7);c.save();c.translate(px,py);c.rotate(a);c.fillRect(-l,-p.s/2,l,p.s);c.restore()}else c.fillRect(px-p.s/2,py-p.s/2,p.s,p.s)}})()}
const listColor=u=>member(u)?.color||"#2347ff",styleOf=u=>member(u)?.style||"";
// The pictures an entrance needs start loading while its card is still face down.
const warm=(s,id)=>{if(isArt(s)&&!calm())for(const u of [s.kind==="flop"&&s.score===2?0:DB.anime[id].b,...({love:["hearts"],doom:["hole","cracks","rust","wear","chip"],barrel:["scorch","rust","wear","chip"],plain:[]}[pack(s,id)]||[pack(s,id)]).map(k=>`img/foil/${k}.webp`)])if(u)new Image().src=u};
function entrance(sp,quiet,card){
  if(isStar(sp)&&!quiet)return takeover(sp,card);if(sp.ten)return sfx.lucky();
  if(quiet)return({signature:()=>sfx.sign(DB.people.findIndex(p=>p.user===sp.owner)),shared:sfx.heart,big:sfx.drum,flop:sfx.gross,silver:()=>sfx.shine(0),gold:()=>sfx.shine(1),prism:()=>sfx.shine(2),glitch:sfx.glitch}[sp.kind]||(()=>{}))();
  if(sp.kind==="signature"){sfx.sign(DB.people.findIndex(p=>p.user===sp.owner));unveil(sp,card)}
  else if(sp.tens){sfx.heart();pop("adore",sp,card,1900)}
  else if(sp.kind==="flop"){sfx.gross();pop("stamped",sp,card,1600)}
  else if(sp.kind==="shared"){sfx.heart();flash("clash",sp.by.slice(0,2).map(listColor),"Shared favorite")}
  else entrance(sp,true)}
const RIBBON={...Object.fromEntries(Object.entries(VARIANTS).map(([k,[t,,n]])=>[k,()=>n?`${t} +${n}`:`${t} x-1 to x3`])),signature:s=>`${s.owner}'s signature`,shared:()=>"Shared favorite",big:()=>"Big name",flop:s=>s.score===2?"Bottom of the barrel":s.by?.length>1?"Everyone hates it":`${s.owner}'s 1/10`};
const ribbonStyle=sp=>isArt(sp)?frame(sp):sp.kind==="shared"?`--c:${listColor(sp.by[0])};--d:${listColor(sp.by[1])}`:null;
const label=s=>s.tens?(s.tens>1?`${["Double","Triple"][s.tens-2]||s.tens+"x"} 10/10`:"Everyone loves it"):s.ten?`${s.ten}'s 10/10${s.kind==="signature"?s.owner===s.ten?" signature":`, ${s.owner}'s signature`:s.kind==="shared"?", shared favorite":""}`:RIBBON[s.kind](s);
// How a special card looks: galaxy for a perfect 10, moving foil for the good ones, grime for the bad ones. Every redraw picks it up where it was.
const own=s=>s?.kind==="signature"?styleOf(s.owner):"";
// Signature cards are full art, designed around their show: a foil pattern (tools/foils.py), a font and colors (style.css), and what drifts past when it's also a 10/10. A signature without a design gets plain foil.
const DESIGN={"A Silent Voice":"water","Dan Da Dan":"spiral","Bleach: Thousand-Year Blood War":"slash","Tsukigakirei":"moon","[Oshi No Ko]":"stars","Look Back":"hatch","86 Eighty-Six":"steel","Horimiya":"petals","Blast of Tempest":"glass"};
export const design=id=>DESIGN[DB.anime[id]?.t]||"plain";
// Shows everyone loves are full art too. Shows someone hates have a design of their own, but only inside the picture (.hated): full art is a reward.
const isDoom=s=>s?.kind==="flop"&&s.score===1,isFull=s=>s?.kind==="signature"||!!s?.tens,isArt=s=>isFull(s)||s?.kind==="flop",pack=(s,id)=>s.kind==="signature"?design(id):s.tens?"love":isDoom(s)?"doom":"barrel";
const frame=s=>{if(s.kind==="signature")return paint(listColor(s.owner));const c=(s.by||[s.owner]).map(listColor);
  return s.tens?`--c:#ff7fae;--on:#fff;--frame:linear-gradient(135deg,${[...c,c[0]].join(",#fff,")})`:isDoom(s)?`--c:#ff3b1f;--on:#fff${c.length>1?`;--ca:${c[0]};--cb:${c[1]}`:""}`:"--c:#5a4632;--on:#fff"};
// Long titles get smaller letters.
const fitted=t=>({style:`--fit:${t.length>46?.62:t.length>28?.78:1}`});
const look=(s,id)=>(isArt(s)?`.${isFull(s)?"full":"hated"}.${s.kind}.${pack(s,id)}${own(s)?"."+own(s):""}${s.ten||s.tens>1?".ten":""}${isDoom(s)&&s.by?.length>1?".twin":""}`:s?.ten?galaxyClass:s?.kind==="glitch"?".glitch":VARIANTS[s?.kind]?".metal."+s.kind:s?.kind?".shiny."+{shared:"shared",big:"famous"}[s.kind]:""),beat=()=>`--t:-${Date.now()%240000}ms`;
export const cosmos=big=>h("span.cosmos",{"aria-hidden":"true"},h("i"),h("i"),h("i"),big&&Array.from({length:12},(_,i)=>h("i.star",{style:`--s:${i};--x:${(i*61+7)%97}%;--y:${(i*37+11)%93}%`})));
// etch: the pattern, always faintly there. foil: light moving across it. drift: petals and sparks, 10/10s only. seal: whose card it is.
const layers=(s,src)=>s.kind==="flop"?(isDoom(s)?[
    // warp: rings of the picture, each turned a little further, so it looks dragged into the hole
    h("span.wells",{"aria-hidden":"true"},(s.by?.length>1?[0,1]:[0]).map(()=>h("span.well",{},[0,1,2,3].map(i=>h("i.warp",{style:`--k:${i};background-image:url("${src}")`})),h("i.disk"),h("i.core")))),h("i.etch",{"aria-hidden":"true"}),h("span.drift",{"aria-hidden":"true"},[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))),h("i.wear",{"aria-hidden":"true"})]
  :[h("i.etch",{"aria-hidden":"true"}),h("i.hazard",{"aria-hidden":"true"}),h("span.stamp",{"aria-hidden":"true"},"2/10",h("small",{},s.owner)),h("i.wear",{"aria-hidden":"true"})])
  :[h("i.etch",{"aria-hidden":"true"}),h("i.foil",{"aria-hidden":"true"}),(s.ten||s.tens>1)&&h("span.drift",{"aria-hidden":"true"},[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))),h("i.seal",{"aria-hidden":"true"})];
export const static_=src=>h("span.static",{"aria-hidden":"true"},h("i",{style:`background-image:url("${src}")`}),h("i",{style:`background-image:url("${src}")`}),h("i"));
const shine=(s,big,src)=>isArt(s)?layers(s,src):s?.ten?cosmos(big):s?.kind==="glitch"?static_(src):VARIANTS[s?.kind]?h("span.foil",{"aria-hidden":"true"}):s?.kind&&[h("span.foil",{"aria-hidden":"true"}),big&&s.kind==="shared"&&[0,1,2,3,4,5].map(i=>h("i.spark",{"aria-hidden":"true",style:`--s:${i}`}))];
// In Blind faith, anything that comes from a rating stays secret until the show is sold.
const visible=(g,sp,sold)=>g.rule==="blind"&&!sold?{kind:sp.kind==="big"||VARIANTS[sp.kind]?sp.kind:""}:sp;

function rates(g,id,user){
  const all=[...new Set(g.lists)].map(u=>[u,ratingOf(u,id)]),mine=user&&all.find(x=>x[0]===user)[1],rest=all.filter(x=>x[0]!==user&&x[1]);
  return[user&&h("span.rate",{},mine?[h("b",{},mine),h("span",{},"/10 from you"),fairly(user,mine)!==mine&&h("span.as",{},`counts as ${fairly(user,mine)}`)]:h("span",{},mine===0?"Not rated":"Not on your list")),rest.length>0&&h("span.rate",{},rest.map(([u,r])=>h("span.by",{},h("span.dot",{style:`--c:${listColor(u)}`}),`${u} ${r}`,fairly(u,r)!==r&&` (as ${fairly(u,r)})`)))]}
const fits=id=>h("span.fits",{},Object.keys(GENRES).filter(k=>belongs(id,k)).map(k=>h("span",{},GENRES[k][0])));
export function face(g,id,sp,user,{sold,since=9e9,age=9e9,big,back,tag,dear,hints}={}){
  const a=DB.anime[id],s=visible(g,sp,sold),blind=g.rule==="blind"&&!sold,price=tag&&!sold&&h("span.tag"+(dear?".dear":""),{},tag,dear&&h("small",{},"too much"));
  if(back)return h("div.lot.down",{},h("span.art",{},h("span",{},"?"),price));
  if(isFull(s))return h("div.lot"+look(s,id)+(big?".hero":"")+(age<1400?".in":""),{style:`${frame(s)};${beat()};--late:${-Math.max(0,Math.round(age))}ms`},
    h("span.art",{},h("img",{src:a.l||a.c,alt:""}),big&&a.b&&h("img.wide",{src:a.b,alt:""}),layers(s,a.l||a.c)),price,sold&&h("span.sold",{style:`--late:${-Math.max(0,Math.round(since))}ms`},sold),
    h("span.plate",{},h("span.whose",{},label(s)),h("b",fitted(a.t),a.t),blind?h("span.rate",{},"Ratings are hidden"):rates(g,id,user),hints));
  return h("div.lot"+look(s,id)+(big?".hero":"")+(age<1400?".in":""),{style:`${ribbonStyle(s)||""};${beat()};--late:${-Math.max(0,Math.round(age))}ms`},
    h("span.art",{},h("img",{src:a.l||a.c,alt:""}),shine(s,true,a.l||a.c),s.kind&&h("span.ribbon",{},label(s)),price,sold&&h("span.sold",{style:`--late:${-Math.max(0,Math.round(since))}ms`},sold)),
    h("b",{},a.t),h("span.small",{},[a.y,a.ty].filter(Boolean).join(", ")),fits(id),blind?h("span.rate",{},"Ratings are hidden"):rates(g,id,user),hints)}
// What a show would do for combos if it were taken now, for this player and for anyone who could still take it instead.
const nth=n=>n+(["th","st","nd","rd"][n%100>10&&n%100<14?0:n%10]||"th"),say=c=>`${nth(c.ids.length)} ${c.kind==="year"?`show ${comboName(c)}`:`${comboName(c)} show`}, x${c.n}`;
function hintsFor(s,g,me,id){
  const mine=g.order.includes(me)&&!g.got?.has(me)&&comboWith(g,me,id),theirs=g.order.filter(u=>u!==me&&!g.got?.has(u)).map(u=>[u,comboWith(g,u,id)]).filter(([,c])=>c&&c.n>=1.25&&(c.kind!=="genre"||c.n>=1.4));
  return[mine&&h("span.tie",{},say(mine)),theirs.map(([u,c])=>h("span.tie.rival",{style:paint(color(s,u))},`Helps ${person(s,u).name}, x${c.n}`))]}

// A build so far, or finished.
const comboList=l=>l?.length>0&&h("div.combos",{},l.map(c=>h("p",{},h("b",{},`x${c.n} `),`${c.kind==="year"?`From ${c.v}`:c.kind==="genre"?GENRES[c.v][0]:c.v}: ${c.ids.map(title).join(", ")}`)));
export function board({name,color:c,picks,genre,combos},extra){
  return h("div.poster",{style:paint(c)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid.eight",{},SLOTS.map(([k,,w])=>{
    const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],who=a?chars(a,p.ch):[],sp=a&&(p.special||p.sp);
    return h("figure",{},a?h("span.duo-pic"+look(sp,p.id),{style:sp?.kind?`${ribbonStyle(sp)||""};${beat()}`:null},(who.length?who:[null]).map(x=>pic(a,{src:x?x[1]:a.c})),shine(sp,false,a.c)):h("div.ph"),h("div",{style:"opacity:.85"},slotName(k,genre),a?` $${p.c}`:h("span.worth",{},times(w))),h("div",{},a?(who.length?`${who.map(x=>x[0]).join(" and ")} (${a.t})`:a.t):"Empty"))})),comboList(combos),extra)}

const atLeast=c=>c>1?`, $${c} or more`:"";
const sinceBid=(room,g)=>g.top?-Math.max(0,Math.round(room.now()-(g.top.at||room.now()))):-9999;
function status(room,g){const s=room.state;
  return h("div.purses",{},g.order.map(u=>h("div"+((g.top?.uid===u&&g.phase==="bid")||(g.uid===u&&g.phase!=="taken")?".now":"")+(g.top?.uid===u&&g.phase==="bid"?".lead":""),{style:`${paint(color(s,u))};--late:${sinceBid(room,g)}ms`},h("span",{},person(s,u).name,person(s,u).online?"":" (left)",h("span.small",{style:"display:block"},g.line&&!g.solo&&g.phase!=="taken"?(g.got.has(u)?"has a show":g.uid===u?(g.phase==="pick"?`picking${atLeast(g.c)}`:`picking, $${g.c}`):`picks ${ord(g.line.findIndex(l=>l.uid===u))}${atLeast(g.line.find(l=>l.uid===u).c)}`):`${g.builds[u].length} of 8`)),h("span.cash",{"data-u":u},`$${g.money[u]}`))))}
const route=g=>h("ol.route",{},g.cats.map((k,i)=>h("li"+(i<g.cat?".past":i===g.cat?".now":"")+(STACKED.includes(k)?".stacked":""),{"aria-current":i===g.cat?"step":null},slotName(k),h("span.worth",{},times(SLOTS.find(s=>s[0]===k)[2]),STACKED.includes(k)&&" ★ Stacked"))));
// How to treat the two stacked rounds, said at the start and again right before them.
const saveUp=rule=>`Animation and Story are stacked with great shows${rule==="mainfirst"?", and they come up third and fourth":""}. Save some money for them.`;
const nextUp=(g,me)=>{const k=g.cats[g.cat+1],left=g.money[me];return STACKED.includes(k)&&!STACKED.includes(g.catKey)?`Next is ${slotName(k)}, a stacked round.${left!=null?` You have $${left}.`:""}`:"Next round coming up."};
const ruleTag=g=>RULES[g.rule]&&h("p.rule",{},h("b",{},RULES[g.rule][0]),h("span",{},ruleText(g.rule,g.solo)));

// Things that must happen even if a player is asleep. The host does them; if the host doesn't, the others step in.
function duties(room,g){
  const now=room.now(),on=room.players().filter(p=>p.online).map(p=>p.uid),rank=room.isHost()?0:1+on.filter(u=>u!==room.state.meta.host).indexOf(room.uid);if(!room.me())return;
  const late=(ms,key,map)=>{if(now<ms+300+rank*1500||(ui.duty===key&&Date.now()-ui.dutyAt<3000))return;ui.duty=key;ui.dutyAt=Date.now();const m=map();room.put(m,Object.keys(m)).catch(()=>{})},at=room.stamp();
  if(g.phase==="bid"){const n=String(g.bids.length);if(g.settled){ui.quietSince=ui.quiet===g.key+n?ui.quietSince:now;ui.quiet=g.key+n}
    late(g.settled?Math.min(ui.quietSince,g.until):g.until,g.key+"sold"+n,()=>({[`lots/${g.key}/sold`]:{n,at}}))}
  else if(g.phase==="pick")late(g.until,g.key+"pick"+g.k,()=>({[`left/${g.key}_${g.k}`]:{uid:g.uid,id:autoPick(g,g.uid),at}}));
  else if(g.phase==="place")late(g.until,g.key+"place"+g.k,()=>{const slot=autoSlot(g,g.uid,g.catKey);return{[`left/${g.key}_${g.k}p`]:{id:g.id,slot,at,...(slot==="lead"&&DB.anime[g.id].ch?.length?{ch:[0]}:{})}}});
  else if(g.phase==="genre")late(g.until,"genre",()=>Object.fromEntries(g.order.filter(u=>!g.genres[u]).map(u=>[`genres/${u}`,{g:suggest(g,u)[0][0],at}])));
  else if(g.phase==="over"&&room.state.meta.phase==="play"&&room.isHost()&&!(ui.duty==="over"&&Date.now()-ui.dutyAt<3000)){ui.duty="over";ui.dutyAt=Date.now();room.put({"meta/phase":g.solo?"done":"vote"}).catch(()=>{})}}

// Which shows came up in this browser's last three games, so the next game can bring others.
function noteRecent(seed,ids){const l=store.get("club-recent",[]),now=l.find(x=>x.seed===seed)||{seed,f:[]};now.f=[...new Set([...now.f,...ids.map(id=>DB.anime[id].f)])];store.set("club-recent",[now,...l.filter(x=>x.seed!==seed)].slice(0,3))}
export const recent=()=>[...new Set(store.get("club-recent",[]).flatMap(x=>x.f))];
const dealAt=i=>120+i*95; // when each card lands on the table
// Sounds and entrances, each played once and only if it just happened.
function cues(room,g){
  const now=room.now(),fresh=t=>now-t<1300;
  if(g.phase==="reveal"){
    if(STACKED.includes(g.catKey))once(g.key+"stacked",()=>{if(!fresh(g.since))return;sfx.stacked();flash("stack",[],[h("small",{},"★ Stacked round ★"),slotName(g.catKey)],T.big+250)});
    once(g.key+"warm",()=>g.ids.forEach((id,i)=>warm(g.cards[i],id)));g.ids.forEach((_,i)=>{const t=g.dealt+dealAt(i);if(now>=t)once(`${g.key}deal${i}`,()=>now-t<250&&sfx.deal(i))});
    g.flips.forEach((f,i)=>{const t=f.star?f.at:f.up;if(f.hold&&now>=f.at)once(`${g.key}hold${i}`,()=>fresh(f.at)&&sfx.hold());if(now>=t)once(`${g.key}flip${i}`,()=>{if(fresh(t)){sfx.flip(i);entrance(visible(g,g.cards[i]),false,g.ids[i])}})})}
  if(g.phase==="mystery"){once(g.key+"warm"+g.k,()=>warm(g.special,g.id));once(g.key+"roll"+g.k,()=>fresh(g.since)&&sfx.roll());if(now>=g.turn)once(g.key+"turn"+g.k,()=>fresh(g.turn)&&entrance(visible(g,g.special,true),false,g.id))}
  if(g.phase==="bid"){if(g.top)once(g.key+"bid"+g.bids.length,()=>fresh(g.top.at||now)&&sfx.bid(g.bids.length));
    const n=Math.ceil((g.until-now)/1000);if(n>0&&n<4&&!g.settled)once(`${g.key}t${g.bids.length}_${n}`,sfx.beep)}
  if(g.line&&!g.solo)once(g.key+"sold",()=>fresh(g.soldAt)&&sfx.gavel());
  if(g.phase==="pick"&&g.uid===room.uid&&g.k)once(g.key+"mine",()=>fresh(g.since)&&sfx.turn());
  const l=g.log.at(-1);if(l)once(l.key+"took",()=>{if(!fresh(l.at))return;sfx.buy(l.c);
    if(l.special.kind==="signature"&&l.special.owner!==g.listOf(l.uid)){setTimeout(sfx.steal,450);flash("flood",[color(room.state,l.uid)],"Stolen!")}})
}

const pickCast=(a,room)=>h("div.cast",{"data-keep":"cast",role:"group","aria-label":"Character or duo"},(a.ch||[]).map(([n,img],i)=>h("button",{type:"button","aria-pressed":String(ui.ch.includes(i)),onclick:()=>{ui.ch=ui.ch.includes(i)?(ui.ch.length>1?ui.ch.filter(x=>x!==i):ui.ch):[...ui.ch,i].slice(-2);room.redraw()}},h("img",{src:img,alt:""}),n)));
// Choosing a slot fills the screen: the show on one side, all eight slots on the other. back: how to change your mind, if you still can.
function slotScreen(room,g,{id,special,price,blind,back,go,label,note}){
  const me=room.uid,open=g.open(me),genre=g.genres[me]?.g,late=`--late:-${Math.max(0,Math.round(performance.now()-ui.openAt))}ms`;
  const tile=([k,,w],i)=>{const p=g.builds[me].find(x=>x.slot===k),name=slotName(k,genre);
    if(p)return h("div.tile.full",{style:`--n:${i}`},h("img",{src:DB.anime[p.id].c,alt:""}),h("b",{},name),h("span.what",{},title(p.id)));
    if(!open.includes(k))return h("div.tile.full.shut",{style:`--n:${i}`},h("b",{},name),h("span.what",{},"Opens when you pick a genre"));
    return h("button.tile",{id:"slot-"+k,"data-slot":k,"data-quiet":"",style:`--n:${i}`,"aria-pressed":String(ui.slot===k),onclick:()=>{ui.slot=k;sfx.slot();room.redraw()}},h("b",{},name),h("span.x",{},times(w)),k===g.catKey&&h("span.here",{},"This round"))};
  const a=DB.anime[id];
  return h("div.placing",{id:"placing",role:"dialog","aria-modal":"true","aria-label":blind?"Take the mystery show":`Choose a slot for ${title(id)}`,tabindex:"-1","data-keep":"placing",style:paint(color(room.state,me))+";"+late},h("div.wrap.placer",{},
    h("div.place-top",{},back&&h("button",{id:"back","data-quiet":"",onclick:back},"Back"),h("h2",{},blind?"The mystery show":"Where does it go?"),g.until<Infinity&&h("div.count",{},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call"}))),
    h("div.place-card",{id:"place-card"},face(g,id,special,g.listOf(me),blind?{back:true,tag:price}:{big:true,tag:price,hints:hintsFor(room.state,g,me,id)})),
    h("div.place-side",{},blind?h("p.lead",{},"It turns over once you take it, and you have to keep it. Then you choose its slot."):h("div.tiles",{role:"group","aria-label":"Slots"},SLOTS.map(tile)),
      ui.slot==="lead"&&a.ch?.length>0&&!blind&&h("div.stack",{style:"gap:6px"},h("p.small",{},"Pick one character, or two for a duo."),pickCast(a,room)),
      note&&h("p",{},note),
      h("button.go.take",{id:"take","data-quiet":"",disabled:ui.busy||(!blind&&!ui.slot),onclick:go},label),ui.err&&h("p.err",{role:"alert"},ui.err))))}
// The chosen card glides from the table to the screen, and back again. Redraws pick it up where it was.
const GLIDE=460,cardOf=id=>document.querySelector(`.pickable[data-pick="${id}"]`)?.getBoundingClientRect();
function glide(){
  const e=document.getElementById("place-card"),f=ui.from,t=performance.now()-ui.openAt;if(!e||!f||calm()||t>GLIDE)return;const r=e.getBoundingClientRect();
  e.animate([{transform:`translate(${f.left-r.left}px,${f.top-r.top}px) scale(${f.width/r.width})`},{transform:"none"}],{duration:GLIDE,easing:"cubic-bezier(.22,1.1,.32,1)"}).currentTime=t}
function goBack(room,id){
  const e=document.getElementById("place-card"),box=document.getElementById("placing"),f=cardOf(id),done=()=>{if(ui.pick!==id||ui.busy)return;ui.pick=ui.slot=null;ui.closing=false;room.redraw();document.querySelector(`.pickable[data-pick="${id}"]`)?.focus({preventScroll:true})};
  if(ui.closing||ui.busy)return;sfx.back();if(calm()||!e||!f)return done();ui.closing=true;const r=e.getBoundingClientRect();
  e.animate([{transform:"none"},{transform:`translate(${f.left-r.left}px,${f.top-r.top}px) scale(${f.width/r.width})`}],{duration:240,easing:"cubic-bezier(.5,0,.3,1)",fill:"forwards"});box.classList.add("leaving");setTimeout(done,230)}
addEventListener("keydown",e=>{if(e.key==="Escape")document.getElementById("back")?.click()});
const withCast=(id,slot)=>slot==="lead"&&DB.anime[id].ch?.length?{ch:ui.ch}:{};
async function send(room,map){ui.busy=true;ui.err="";room.redraw();try{await room.put(map,Object.keys(map))}catch{ui.err="Someone was faster. Try again."}ui.busy=false;room.redraw()}

function bidPanel(room,g){
  const s=room.state,me=room.uid,n=g.bids.length,top=g.top,mine=top?.uid===me,seat=g.order.includes(me),open=g.phase==="bid",out=seat&&!!g.gaveUp[me],able=seat&&g.able(me),max=seat?g.max(me):0,inc=steps(g.rule),last=Math.max(0,...g.bids.filter(b=>b.uid===me).map(b=>b.c));
  const bid=c=>send(room,{[`lots/${g.key}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}}),offers=top?inc.map(x=>top.c+x):[1,1+inc[1]],lost=lostPrice(last),lose=`the show's price${lost>1?`, or $${lost} if that's more`:""}`;
  const note=!seat?"You're watching. You get a vote at the end.":mine?"You have the highest bid, so you'd pick first.":out?`You're out. You'll pick after the winner and pay ${lose}.`:!able?`You can't go higher. You'll pick after the winner and pay ${lose}.`:last?`Bid $${top.c+inc[0]} or more for first pick. Stop now and you'll pick ${g.order.length>2?"later":"second"} and pay ${lose}.`:`Win and you pay your bid or the show's price, whichever is higher. You can bid up to $${max}.`;
  return h("div.bidding",{},h("div",{},h("p.kick",{},top?`${mine?"You have":person(s,top.uid).name+" has"} first pick for`:"First pick"),h("div.now-bid"+(n?".hit":""),{style:`${top?paint(color(s,top.uid)):""};--late:${sinceBid(room,g)}ms`},`$${top?top.c:1}`)),
    h("div.stack.side-bid",{},h("div.stack",{style:"gap:8px"},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call",role:"status"},open?"":"Get ready")),
      h("div.who",{},g.order.map(u=>h("span"+(g.out(u)&&top?.uid!==u?".gone":""),{},h("span.dot",{style:paint(color(s,u))}),person(s,u).name,top?.uid===u?" leads":g.gaveUp[u]?" is out":!g.able(u)?" can't go higher":""))),
      seat&&h("div.bids",{},offers.map((c,i)=>h("button.go",{id:"bid"+i,"data-quiet":"",disabled:!open||mine||out||!able||c>max||ui.busy,onclick:()=>bid(c)},n?[h("span",{},`+$${inc[i]}`),h("small",{},`Bid $${c}`)]:[h("span",{},`$${c}`),h("small",{},i?"Jump in":"Open")])),
        h("button.pass",{id:"pass",disabled:!open||mine||out||!able||ui.busy,onclick:()=>send(room,{[`lots/${g.key}/out/${me}`]:true})},"I'm out")),
      ui.err&&h("p.err",{role:"alert"},ui.err),h("p",{},note)))}

// A face-down card keeps its front underneath, unseen, so nothing changes size when it turns over and the picture is ready.
// Every show in the round. Shows already picked say who has them. While cards are being dealt and turned over, each one works out how far along it is, so a redraw never starts it again.
export function tally(g,p,score,x={}){
  const a=DB.anime[p.id],s=p.special||p.sp||{kind:""},src=a.l||a.c,who=chars(a,p.ch).map(c=>c[0]).join(" and ");
  return h((x.tag||"div")+".lot.tally"+look(s,p.id)+(x.cls||""),{style:`${(s.kind&&ribbonStyle(s))||""};${beat()}`,...x.on},h("span.art",{},h("img",{src,alt:""}),shine(s,true,src)),
    h("span.plate",{},h("b",fitted(a.t),a.t),who&&h("span.role",{},who),h("strong"+(score<0?".minus":""),{},score.toFixed(1))))}
const glow=s=>s?.kind==="signature"?listColor(s.owner):s?.kind==="shared"?listColor(s.by[0]):isDoom(s)?"#ff3b1f":s?.kind==="flop"?"#8a6a3a":{gold:"#ffcf3f",prism:"#ff9be0",glitch:"#19f0ff"}[s?.kind]||"#fff";
function table(room,g,user,x={}){
  const s=room.state,now=room.now(),end=g.ids.length-1,mineToo=g.order.includes(room.uid)&&!g.got?.has(room.uid)&&["reveal","bid","pick","mystery","place"].includes(g.phase),can=mineToo&&choices(g,room.uid,g.ids.filter(id=>![...(g.got||[])].some(([,l])=>l.id===id)));
  return h("div.lots.small-lots",{style:`--k:${g.ids.length}`},g.ids.map((id,i)=>{
    const by=[...(g.got||[])].find(([,l])=>l.id===id),l=by?.[1],f=g.flips[i],age=now-(f?.up??0),shut=i<end?age<0:!l,sold=l&&`${person(s,by[0]).name} $${l.c}`,dear=can&&!l&&!can.includes(id),mine=x.pick&&!l&&!dear,tag=mine?`Pay $${owes(g,room.uid,g.c,id)}`:`$${tagOf(g,id)}`;
    const card=shut?face(g,id,g.cards[i],user,{back:true,tag:i===end&&tag,dear}):face(g,id,g.cards[i],user,{age,sold,since:now-(l?.at??0),tag,dear,hints:!l&&hintsFor(s,g,room.uid,id)});
    if(mine)return h("button.pickable",{id:"pick-"+i,"data-pick":id,"data-quiet":"","aria-label":`${i===end?"The mystery show":title(id)}, ${tag.toLowerCase()}`,onclick:e=>{Object.assign(ui,{pick:id,slot:null,ch:[0],closing:false,from:e.currentTarget.getBoundingClientRect(),openAt:performance.now(),focused:false});sfx.open();room.redraw()}},card);
    const late=t=>Math.round(t-now)+"ms",timing=g.phase==="reveal"?`--deal:${late(g.dealt+dealAt(i)-120)};--turn:${late((f?.up??9e9)-150)};--hold:${late(f?.at??0)};--glow:${glow(g.cards[i])};--rumble:${late(g.opens-T.settle+350)}`:null;
    return h("div.flip"+(shut&&i<end?".shut":"")+(g.phase==="reveal"&&shut?".dealing":"")+(f?.hold&&shut?".hold":"")+(l||(dear&&x.pick)?".picked":""),{"data-at":f?.up,style:timing},shut&&i<end&&h("div.under",{},face(g,id,g.cards[i],user,{tag,hints:hintsFor(s,g,room.uid,id)})),card)}))}
// Money counts down when it's spent, wherever the count had got to before a redraw.
function countCash(g){
  ui.cash??={};for(const e of document.querySelectorAll(".cash[data-u]")){const u=e.dataset.u,v=g.money[u],c=ui.cash[u];if(!c||c.room!==ui.room){ui.cash[u]={room:ui.room,from:v,to:v,at:-9e9};continue}
    if(c.to!==v)ui.cash[u]={room:ui.room,from:c.to,to:v,at:performance.now()};const k=ui.cash[u];if(calm()||performance.now()-k.at>700)continue;
    e.classList.add("spent");(function step(){const x=Math.min(1,(performance.now()-k.at)/700);if(!e.isConnected)return;e.textContent=`$${Math.round(k.from+(k.to-k.from)*(1-(1-x)**3))}`;if(x<1)requestAnimationFrame(step)})()}}
// The house rule wheel slows down until it lands on tonight's rule.
function spin(g,room,later){
  const w=document.getElementById("wheel"),names=Object.keys(RULES),end=g.until-4400,len=2900,steps=22,last=names.indexOf(g.rule);let shown=-1;if(!w||!RULES[g.rule])return;
  const land=()=>{if(w.dataset.set)return;w.dataset.set=1;w.textContent=RULES[g.rule][0];w.classList.add("landed");document.getElementById("wheel-text").textContent=ruleText(g.rule,g.solo);document.getElementById("wheel-note").classList.add("on");once("rule"+room.state.meta.seed,()=>room.now()-end<900&&sfx.ruled())};
  if(calm())return land();
  (function step(){if(!w.isConnected)return;const x=1-(end-room.now())/len;if(x>=1)return land();const n=Math.floor(steps*(1-(1-Math.max(0,x))**1.9));
    if(n!==shown){shown=n;w.textContent=RULES[names[(last-steps+n+names.length*9)%names.length]][0];w.animate([{transform:"translateY(-45%)",opacity:.15},{transform:"none",opacity:1}],{duration:110,easing:"ease-out"});sfx.tick(n/steps)}requestAnimationFrame(step)})()}

// One color per round, from the first card to the last pick. It only changes between rounds, and the whole page fades together (--page in style.css).
const SCENE={cast:"pink",world:"green",music:"cobalt",lead:"coral",end:"pink",genre:"green",anim:"yellow",story:"yellow"};
// Also runs the daily draft (g.solo), which has no bidding and no clock.
export function playing(room,later){
  const s=room.state,{meta}=s,g=read(s,room.now()),me=room.uid,seat=g.order.includes(me),user=seat?g.listOf(me):null,now=room.now();
  const key=x=>[x.phase,x.key,x.bids?.length,x.k,x.phase==="mystery"&&room.now()>=x.up].join();
  if(ui.lot!==g.key+g.phase+g.k)Object.assign(ui,{lot:g.key+g.phase+g.k,slot:null,pick:null,ch:[0],busy:false,err:"",closing:false,from:null,openAt:performance.now(),focused:false});
  const timed=g.until<Infinity,bar=()=>timed&&h("div.time",{},h("i",{id:"clock"}));let body,c="yellow",screen=null,hurry=null;
  if(g.phase==="rule"&&!RULES[g.rule]){c="cobalt";body=h("div.stack.center.ruling",{},h("p.kick",{},"No house rule this time"),h("h1",{"data-in":"pop"},"Get ready"),h("p.saveup.on",{},h("b",{},"★ "),saveUp(g.rule)))}
  else if(g.phase==="rule"){c="cobalt";body=h("div.stack.center.ruling",{},h("p.kick",{},meta.day?"Today's house rule":"Tonight's house rule"),h("h1",{id:"wheel"},""),h("p.lead",{id:"wheel-text",style:"min-height:3.2em"},""),h("p.saveup",{id:"wheel-note"},h("b",{},"★ "),saveUp(g.rule)))}
  else if(g.phase==="genre"){c="pink";const mineG=g.genres[me],opts=seat&&suggest(g,me),placed=seat&&g.builds[me].length;
    body=h("div.stack",{},h("div.row",{style:"justify-content:space-between"},h("h1",{},"What are you making?"),timed&&h("p.kick",{id:"call"})),bar(),h("p.lead",{},seat?(placed?"These genres fit your picks best. ":"These genres suit your list best. ")+"Yours gets its own slot, and shows that fit it earn a bonus."+(g.solo?"":" Everyone sees what you choose."):"Everyone is choosing a genre."),
      seat&&h("div.g3",{},opts.map(([k,,n])=>h("button.genre",{"aria-pressed":String(mineG?.g===k),disabled:!!mineG||ui.busy,onclick:()=>send(room,{[`genres/${me}`]:{g:k,at:room.stamp()}})},h("b",{},GENRES[k][0]),h("span",{},`Your slot: ${GENRES[k][1]}`),placed>0&&h("span",{},`${n} of ${placed} shows fit`)))),
      !g.solo&&h("div.who",{},g.order.map(u=>h("span",{},h("span.dot",{style:paint(color(s,u))}),`${person(s,u).name}: ${g.genres[u]?GENRES[g.genres[u].g][0]:"choosing"}`))))}
  else if(g.phase==="named"){c="pink";body=h("div.stack.center",{},h("h1",{},g.solo?"Your genre is in":"The genres are in"),h("div.g"+Math.min(3,g.order.length),{style:"width:100%"},g.order.map(u=>h("div.card-l",{style:paint(color(s,u))+";background:var(--c);color:var(--on)"},h("p.kick",{},person(s,u).name),h("h2",{},GENRES[g.genres[u].g][0]),h("p",{},GENRES[g.genres[u].g][1])))))}
  else if(g.phase==="reveal"){c=SCENE[g.catKey];
    const stacked=STACKED.includes(g.catKey),worth=`Worth ${times(SLOTS.find(x=>x[0]===g.catKey)[2])}.`;
    body=h("div.stack.round",{},h("div.turn",{},h("h2",{},slotName(g.catKey,g.solo?g.genres[me]?.g:null)),h("p",{},g.catKey==="genre"?(g.solo?worth:g.order.map(u=>`${person(s,u).name}: ${slotName("genre",g.genres[u].g)}`).join(". ")+"."):stacked?`Stacked with great shows. ${worth}`:`Shows known for this, plus a surprise. ${worth}`)),table(room,g,user))}
  else if(g.phase==="bid"){c=SCENE[g.catKey];body=h("div.stack.round",{},h("div.turn",{},h("h2",{},slotName(g.catKey)),h("p",{},"Bidding for first pick.")),table(room,g,user),bidPanel(room,g))}
  else if(g.phase==="mystery"){c=SCENE[g.catKey];const up=now>=g.up;body=h("div.stack.center.unveil",{},h("h1",{},up?title(g.id):"The mystery show"),h("p.lead",{},`${person(s,g.uid).name} took it for $${g.c}, whatever it is.`),
      h("div.flip"+(up?"":".shake"),{},face(g,g.id,g.special,user,up?{age:now-g.up,sold:`$${g.c}`}:{back:true})))}
  else if(g.phase==="over")body=h("h1",{},"That's a wrap");
  else if(g.phase==="place"){const mine=g.uid===me;c=SCENE[g.catKey];
    body=h("div.block-lot",{},face(g,g.id,g.special,user,{big:true,sold:`$${g.c}`,since:now-g.since}),h("div.stack",{style:"align-content:start"},h("h2",{},title(g.id)),h("div.stack",{style:"gap:8px"},h("p.kick",{},mine?"It's yours. Where does it go?":`${person(s,g.uid).name} is finding a place for it`),!mine&&bar(),!mine&&timed&&h("p.small",{id:"call"}))));
    if(mine){const put=()=>{sfx.lock();const slot=ui.slot||autoSlot(g,me,g.catKey);send(room,{[`left/${g.key}_${g.k}p`]:{id:g.id,slot,at:room.stamp(),...withCast(g.id,slot)}})};hurry=put;
      screen=slotScreen(room,g,{id:g.id,special:g.special,price:`$${g.c}`,go:put,label:ui.slot?`Put it in ${slotName(ui.slot,g.genres[me]?.g)}`:"Pick a slot"})}}
  else{const mine=g.phase==="pick"&&g.uid===me,who=person(s,g.uid).name,done=g.phase==="taken";c=SCENE[g.catKey];
    const chosen=mine&&ui.pick,blind=chosen===g.ids.at(-1),pay=chosen&&owes(g,me,g.c,chosen),full=chosen&&tagOf(g,chosen);
    body=h("div.stack.round",{},h("div.turn",{},h("h2",{},done?`${slotName(g.catKey)} is done`:g.solo?slotName(g.catKey,g.genres[me]?.g):mine?(g.k?"Your pick":"You get first pick"):`${who} ${g.k?"is picking":"gets first pick"}`),
        h("p",{},done?h("span",{},nextUp(g,me)):mine?`${g.k||g.solo?"":`You won with $${g.c}. `}Tap a show to take it.`:g.k?`${who} pays the show's price${g.c>1?`, or $${g.c} if that's more`:""}.`:`${who} won the bidding at $${g.c}.`)),
      table(room,g,user,{pick:mine}),!done&&timed&&!chosen&&h("div.stack.count",{},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call"})));
    if(chosen){const take=()=>{const at=room.stamp(),k=`left/${g.key}_${g.k}`,slot=ui.slot||autoSlot(g,me,g.catKey);sfx.lock();send(room,{[k]:{uid:me,id:chosen,at},...(blind?{}:{[k+"p"]:{id:chosen,slot,at,...withCast(chosen,slot)}})})};hurry=take;
      screen=slotScreen(room,g,{id:chosen,special:g.cards[g.ids.indexOf(chosen)],price:`Pay $${pay}`,blind,back:()=>goBack(room,chosen),go:take,label:blind?`Take the mystery show for $${pay}`:ui.slot?`Put it in ${slotName(ui.slot,g.genres[me]?.g)} for $${pay}`:"Pick a slot",note:pay<full&&`You can't afford any of these, so you get the cheapest for $${pay}.`})}}
  const k0=key(g),tick=()=>{const t=room.now(),x=read(room.state,t);cues(room,x);duties(room,x);
    if(key(x)!==k0)return room.redraw();
    if(x.phase==="reveal"&&document.querySelector(".flip.shut")&&+document.querySelector(".flip.shut").dataset.at<=t)return room.redraw();
    const bar=document.getElementById("clock"),call=document.getElementById("call"),left=Math.max(0,x.until-t),len=x.phase==="bid"?clock(x.rule,x.bids.length):x.solo&&["pick","place","genre"].includes(x.phase)?T.solo:x.phase==="pick"?T.pick+(x.k?0:T.sold):T[x.phase]||1;
    if(bar)bar.style.width=Math.min(1,left/len)*100+"%";
    if(call&&left<Infinity){const n=Math.ceil(Math.min(left,len)/1000),say=x.phase==="bid"?(x.settled?(x.top?"Sold!":"No bids"):!x.top?`${n}s to open`:left<1500?"Going twice…":left<3200?"Going once…":`${n}s`):n+"s";if(call.textContent!==say)call.textContent=say}
    // Out of time: whatever is chosen so far goes through, instead of a show picked by the game.
    if(hurry&&left<900&&!ui.busy&&!ui.closing)hurry()};
  later(setInterval(tick,100));
  if(g.ids&&ui.noted!==meta.seed+g.key){ui.noted=meta.seed+g.key;noteRecent(meta.seed,g.ids)}
  queueMicrotask(()=>{tick();countCash(g);if(g.phase==="rule")spin(g,room,later);
    const e=document.getElementById("placing");if(e){glide();if(!ui.focused){ui.focused=true;e.focus({preventScroll:true})}}});
  const quiet=["rule","over"].includes(g.phase);
  return[h("section.block.shift",{"data-tone":TONES[c]},h("div.wrap.stack.shop.auction",{style:"padding-block:4px 40px"},!quiet&&g.phase!=="genre"&&status(room,g),!quiet&&g.cat>=0&&g.phase!=="genre"&&route(g),body,!quiet&&ruleTag(g))),
    !quiet&&block("cream",h("div.g2.odd",{},g.order.map(u=>board({name:person(s,u).name,color:color(s,u),picks:g.builds[u],genre:g.genres[u]?.g,combos:teams(g.builds[u].map(p=>p.id))})))),screen];
}

// Final result: 60% score, 40% share of the votes. With two drafters only guests' votes count.
export function results(state){
  const g=read(state,Infinity),votes=Object.entries(state.votes||{}).filter(([v,t])=>v!==t&&g.order.includes(t)&&(g.order.length>2||!g.order.includes(v)));
  return{g,res:g.order.map(uid=>{const p=person(state,uid),s=scoreBuild(g,uid),n=votes.filter(v=>v[1]===uid).length;return{uid,p,s,votes:n,fans:votes.length?tenth(200/3*n/votes.length):0,final:tenth(s.total+(votes.length?tenth(200/3*n/votes.length):0)),name:state.builds?.[uid]||`${p.name}'s anime`}}).sort((a,b)=>b.final-a.final||b.s.total-a.s.total)}}
function moments(state,g,res){
  const out=[],name=u=>person(state,u).name,war=g.log.filter(l=>l.bids.length).sort((a,b)=>b.bids.length-a.bids.length||b.c-a.c)[0];
  if(war?.bids.length>2)out.push(["Biggest bidding war",`${slotName(war.catKey)}. ${war.bids.length} bids, and ${name(war.uid)} paid $${war.c} to pick first. They took ${title(war.id)}.`]);
  const all=res.flatMap(r=>r.s.rows.map(x=>({...x,uid:r.uid}))),stolen=all.filter(x=>x.p.special?.kind==="signature"&&x.p.special.owner!==g.listOf(x.uid)).sort((a,b)=>b.points-a.points)[0],deal=all.filter(x=>x.p.c>0).sort((a,b)=>(b.final-worth(b.p.c))-(a.final-worth(a.p.c)))[0];
  if(stolen)out.push(["Best steal",`${name(stolen.uid)} took ${title(stolen.p.id)} from ${stolen.p.special.owner}.`]);
  if(deal)out.push(["Best bargain",`${title(deal.p.id)}, $${deal.p.c} for ${deal.points.toFixed(1)} points.`]);
  const bug=all.filter(x=>x.p.special?.kind==="glitch").map(x=>({...x,n:x.times.find(t=>t[1]==="glitch")[0]})).sort((a,b)=>Math.abs(b.n-1)-Math.abs(a.n-1))[0],team=res.flatMap(r=>r.s.combos.map(c=>({...c,uid:r.uid}))).sort((a,b)=>b.n-a.n||b.ids.length-a.ids.length)[0];
  if(team)out.push(["Best combo",`${name(team.uid)}, x${team.n} for ${team.ids.length} ${team.kind==="year"?`shows from ${team.v}`:`${comboName(team)} shows`}.`]);
  if(bug&&bug.n!==1)out.push([bug.n>1?"Luckiest glitch":"Worst glitch",`${title(bug.p.id)} came out at x${bug.n} for ${name(bug.uid)}.`]);
  const top=[...all].sort((a,b)=>b.points-a.points)[0];if(top)out.push(["Best single pick",`${title(top.p.id)} as ${name(top.uid)}'s ${slotName(top.p.slot,g.genres[top.uid]?.g).toLowerCase()}, ${top.points.toFixed(1)} points.`]);
  return out}

export const outdated=()=>block("yellow",h("h1",{},"The draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished or scored."),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Start a new one")));
// Forget everything about the game before.
export const fresh=game=>{if(ui.room!==game)Object.assign(ui,{room:game,done:new Set(),lot:null,ch:[0],duty:"",saved:false,cheered:false,busy:false,err:""})};
export function auctionRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(meta.v!==VERSION)return outdated();
  fresh(room.code);
  if(!me)return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},"Anime auction"),h("p.lead",{},`${players.length} in the room`)),joinForm(room,{guestText:meta.phase==="done"?"This draft is over, but you can still look.":"No list here? Join as a guest to watch and vote."})));
  const house=meta.house||"random",drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return block("yellow",h("div.g2.wide",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span",{},p.list?"bidding":"voting")))),
    h("div.house",{},host?h("label",{for:"house"},h("b",{},"House rule")):h("b",{},"House rule"),host&&h("select",{id:"house",onchange:e=>room.put({"meta/house":e.target.value})},[["random","Random"],["none","Off"],...Object.entries(RULES).map(([k,[t]])=>[k,t])].map(([k,t])=>{const o=h("option",{value:k},t);o.selected=k===house;return o})),
      h("p",{},host?"":h("b",{},`${RULES[house]?.[0]||(house==="none"?"Off":"Random")}. `),RULES[house]?ruleText(house):house==="none"?"A plain draft, with no twist.":"One is drawn when the auction starts.")),
    h("p",{},"Expect about 7 minutes for two people, or 10 for three."),
    host?h("button.go",{disabled:drafters.length<2,onclick:()=>{const o=drafters.map(p=>p).sort(()=>Math.random()-.5);room.put({"meta/order":o.map(p=>p.uid),"meta/lists":o.map(p=>p.list),"meta/rule":house==="none"||RULES[house]?house:drawRule(list(meta.seen)),"meta/past":recent(),"meta/startedAt":room.stamp(),"meta/phase":"play"})}},drafters.length<2?"Needs 2 people with lists":"Start the auction"):h("p.kick",{},"Waiting for the host to start."))));
  if(meta.phase!=="done")arm(room.code);
  if(meta.phase==="play")return playing(room,later);

  const {g,res}=results(s),voted=s.votes?.[room.uid],look=r=>({name:r.name,color:color(s,r.uid),picks:g.builds[r.uid],genre:g.genres[r.uid]?.g,combos:r.s.combos});
  if(meta.phase==="vote"){
    const eligible=players.filter(p=>p.online&&(g.order.length>2||!g.order.includes(p.uid))),n=eligible.filter(p=>s.votes?.[p.uid]).length,can=eligible.some(p=>p.uid===room.uid);
    return block("pink",h("div.stack",{},h("h1",{},"Which one would you watch?"),h("p.lead",{},can?"Vote for the best build. You can't pick your own.":eligible.length?"Guests are voting.":"With two bidders, only guests can vote. Share the room link, or go straight to the scores."),
      g.order.includes(room.uid)&&h("form.row",{onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v)room.put({["builds/"+room.uid]:v})}},h("div",{style:"flex:1 1 220px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:s.builds?.[room.uid]||""})),h("button",{},"Save name")),
      h("div.g2.odd",{},g.order.map(u=>res.find(r=>r.uid===u)).map(r=>board(look(r),[h("p.kick",{},r.s.id.title),can&&r.uid!==room.uid&&h("button",{"aria-pressed":String(voted===r.uid),style:"background:var(--on);color:var(--c)",onclick:()=>room.put({["votes/"+room.uid]:r.uid})},voted===r.uid?"Your vote":"Vote for this")]))),
      eligible.length>0&&h("p.mute",{},`${n} of ${eligible.length} votes in`),host?h("button.go",{onclick:()=>room.put({"meta/phase":"done"})},"Reveal the winner"):h("p.mute",{},"The host reveals the winner.")));
  }
  const mine=res.find(r=>r.uid===room.uid);
  if(mine&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:mine.name,by:me.name,color:color(s,room.uid),theme:"auction",genre:g.genres[room.uid].g,title:mine.s.id.title,picks:g.builds[room.uid].map(cut),final:Math.round(mine.final*10)/10,won:res[0]===mine,at:room.now()})}
  const tie=res[1]&&res[0].final===res[1].final;
  return finale({key:room.code,draw:()=>room.redraw(),cheer:()=>{sfx.win();if(tie||res[0]===mine)confetti()},
    sides:g.order.map(u=>res.find(r=>r.uid===u)).map(r=>({who:r.p.name,name:r.name,color:color(s,r.uid),g,u:r.uid,s:r.s,final:r.final,plus:[...plus(g,r.uid,r.s),...(r.fans||s.votes?[[`${r.votes} ${r.votes===1?"vote":"votes"}`,r.fans]]:[])]})),
    head:tie?"It's a tie!":`${res[0].p.name} wins`,lead:RULES[g.rule]?`House rule: ${RULES[g.rule][0]}`:"No house rule",
    after:[h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const seen=[...new Set([...list(meta.seen),meta.rule])].filter(k=>RULES[k]),c=await createRoom("draft",{v:VERSION,house:meta.house||"random",seen:seen.length>=Object.keys(RULES).length?seen.slice(-1):seen});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery"))],
    below:block("cream",h("h2.title",{},"Moments"),h("div.g2",{},moments(s,g,res).map(([k,v])=>h("div.card-l",{},h("h3",{},k),h("p",{},v)))))});
}
// What a build gets on top of its cards.
export const plus=(g,u,s)=>[[`${GENRES[g.genres[u].g][0]} bonus`,s.id.bonus],...s.extra];

// Full art cards tilt toward the pointer, and the foil catches the light where it is.
if(matchMedia("(hover:hover)").matches){let on=null;addEventListener("pointermove",e=>{const c=e.target.closest?.(".lot.full,.sc.live");if(on&&on!==c){on.classList.remove("lit")}on=c;if(!c||calm())return;
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.classList.add("lit");for(const [k,v] of [["--mx",x],["--my",y]])c.style.setProperty(k,Math.max(0,Math.min(1,v)).toFixed(3))},{passive:true})}
