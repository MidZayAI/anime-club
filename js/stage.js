// The auction on screen: house rule, reveals, bidding for first pick, picking, halftime, votes and results.
import {DB,block,h,paint,pic,tone} from "./core.js";
import {GENRES,RULES,SLOTS,T,autoPick,autoSlot,belongs,choices,clock,drawRule,fairly,homeBonus,lostPrice,owes,read,ruleText,scoreBuild,slotName,steps,suggest,tagOf} from "./auction.js";
import {list,ratingOf,worth} from "./market.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";

export const VERSION=8; // goes up when a draft from before an update can no longer be played or scored the same way
const ui={},title=id=>DB.anime[id].t,times=n=>"x"+n,ord=n=>["first","second","third","fourth","fifth","sixth"][n]||`${n+1}th`;
export const cut=p=>({slot:p.slot,id:p.id,c:p.c,...(p.ch!=null?{ch:p.ch}:{}),...(p.special?.kind?{sp:p.special}:{})});
const person=(s,uid)=>s.players?.[uid]||{name:"Someone"},color=(s,uid)=>seatColor({uid,...person(s,uid)});
const chars=(a,ch)=>[].concat(ch??[]).map(i=>a.ch?.[i]).filter(Boolean);
const once=(key,f)=>{ui.done??=new Set();if(!ui.done.has(key)){ui.done.add(key);f()}};

// A full-screen entrance for the big cards. Purely decoration.
function flash(kind,colors,text){
  if(calm())return;document.querySelector(".fx")?.remove();
  const e=h("div.fx."+kind,{"aria-hidden":"true",style:colors.map((c,i)=>`--c${i}:${c}`).join(";")},h("i"),h("i"),h("b",{},text));document.body.append(e);setTimeout(()=>e.remove(),1500)}
// A perfect 10 stops everything: lights out, stars rush in, one flash, and the card lands.
const LAND=T.slam;
export function takeover(sp,card){
  sfx.galaxy();if(calm())return;document.querySelector(".fx")?.remove();
  const sky=h("canvas");const src=DB.anime[card].l||DB.anime[card].c,e=h("div.fx.nova",{"aria-hidden":"true"},h("i.void"),h("i.swirl"),sky,h("i.flash"),h("i.ring"),h("i.ring"),h("span.hero10"+galaxyClass,{},h("img",{src,alt:""}),cosmos(true)),h("b",{},`${sp.ten}'s 10/10`));
  document.body.append(e);stars(sky);document.body.classList.add("quake");setTimeout(()=>document.body.classList.remove("quake"),LAND+650);setTimeout(()=>e.remove(),4000)}
const galaxyClass=".galaxy";
// A spiral galaxy that spins faster as it falls in on itself, then bursts when the card lands.
function stars(cv){
  const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext("2d"),R=Math.hypot(W,H)*.62,t0=performance.now(),tint=["#ffffff","#ffb3e8","#ff5fcf","#a78bff","#6fb4ff","#7df3ff","#ffd08a"];
  const all=Array.from({length:Math.min(1500,Math.round(W*H/520)+350)},(_,i)=>{const d=Math.random()**.7,arm=i%4*Math.PI/2;return{d,a:arm+d*5.2+(Math.random()-.5)*(.95-d*.35),s:.8+Math.random()**3*3.4,v:.35+Math.random()*1.5,k:tint[Math.floor(d*4+Math.random()*3)]}});
  c.globalCompositeOperation="lighter";
  (function draw(){const t=performance.now()-t0;if(t>4000||!cv.isConnected)return;requestAnimationFrame(draw);
    c.globalCompositeOperation="source-over";c.fillStyle=t<LAND?"#05020f40":"#05020f30";c.fillRect(0,0,W,H);c.globalCompositeOperation="lighter";
    const x=Math.min(1,t/LAND),pull=1-x**3.2,spin=x*2.4+x**4*9,out=Math.max(0,t-LAND)/1000,grow=1-Math.exp(-2.6*out);
    c.globalAlpha=Math.min(1,t/450)*(t>3300?Math.max(0,(3900-t)/600):1);
    for(const p of all){const rr=t<LAND?R*p.d*pull+4:R*p.v*grow*1.25+4,a=p.a+(t<LAND?spin*(1.35-p.d*.6):spin*(1.35-p.d*.6)+out*.25),px=W/2+Math.cos(a)*rr,py=H/2+Math.sin(a)*rr*(t<LAND?.62+.38*x:1);
      c.fillStyle=p.k;if(t>LAND&&out<.7){const l=26+90*p.v*(1-out/.7);c.save();c.translate(px,py);c.rotate(a);c.fillRect(-l,-p.s/2,l,p.s);c.restore()}else c.fillRect(px-p.s/2,py-p.s/2,p.s,p.s)}})()}
const listColor=u=>DB.people.find(p=>p.user===u)?.color||"#2347ff";
function entrance(sp,quiet,card){
  if(sp.ten)return quiet?sfx.lucky():takeover(sp,card);
  if(quiet)return({signature:()=>sfx.sign(DB.people.findIndex(p=>p.user===sp.owner)),shared:sfx.heart,big:sfx.drum,flop:sfx.gross}[sp.kind]||sfx.flip)();
  if(sp.kind==="signature"){sfx.sign(DB.people.findIndex(p=>p.user===sp.owner));flash("flood",[listColor(sp.owner)],`${sp.owner}'s signature`)}
  else if(sp.kind==="shared"){sfx.heart();flash("clash",sp.by.slice(0,2).map(listColor),"Shared favorite")}
  else entrance(sp,true)}
const RIBBON={signature:s=>`${s.owner}'s signature`,shared:()=>"Shared favorite",big:()=>"Big name",flop:s=>`${s.owner} gave it ${s.score}/10`};
const ribbonStyle=sp=>sp.kind==="signature"?paint(listColor(sp.owner)):sp.kind==="shared"?`--c:${listColor(sp.by[0])};--d:${listColor(sp.by[1])}`:null;
const label=s=>s.ten?`${s.ten}'s 10/10${s.kind==="signature"?s.owner===s.ten?" and signature":`, ${s.owner}'s signature`:s.kind==="shared"?", shared favorite":""}`:RIBBON[s.kind](s);
// How a special card looks: galaxy for a perfect 10, moving foil for the good ones, grime for the bad ones. Every redraw picks it up where it was.
const look=s=>s?.ten?galaxyClass:s?.kind==="flop"?".gross":s?.kind?".shiny."+{signature:"signature",shared:"shared",big:"famous"}[s.kind]:"",beat=()=>`--t:-${Date.now()%240000}ms`;
export const cosmos=big=>h("span.cosmos",{"aria-hidden":"true"},h("i"),h("i"),h("i"),big&&Array.from({length:12},(_,i)=>h("i.star",{style:`--s:${i};--x:${(i*61+7)%97}%;--y:${(i*37+11)%93}%`})));
const grime=big=>h("span.grime",{"aria-hidden":"true"},h("i.stain"),h("i.cracks"),big&&[h("i.drip",{style:"--s:0"}),h("i.drip",{style:"--s:1"}),h("i.drip",{style:"--s:2"}),h("i.tape"),h("i.fly")]);
const shine=(s,big)=>s?.ten?cosmos(big):s?.kind==="flop"?grime(big):s?.kind&&[h("span.foil",{"aria-hidden":"true"}),big&&["signature","shared"].includes(s.kind)&&[0,1,2,3,4,5].map(i=>h("i.spark",{"aria-hidden":"true",style:`--s:${i}`}))];
// In Blind faith, anything that comes from a rating stays secret until the show is sold.
const visible=(g,sp,sold)=>g.rule==="blind"&&!sold?{kind:sp.kind==="big"?"big":""}:sp;

function rates(g,id,user){
  const all=[...new Set(g.lists)].map(u=>[u,ratingOf(u,id)]),mine=user&&all.find(x=>x[0]===user)[1],rest=all.filter(x=>x[0]!==user&&x[1]);
  return[user&&h("span.rate",{},mine?[h("b",{},mine),h("span",{},"/10 from you"),fairly(user,mine)!==mine&&h("span.as",{},`counts as ${fairly(user,mine)}`)]:h("span",{},mine===0?"Not rated":"Not on your list")),rest.length>0&&h("span.rate",{},rest.map(([u,r])=>h("span.by",{},h("span.dot",{style:`--c:${listColor(u)}`}),`${u} ${r}`,fairly(u,r)!==r&&` (as ${fairly(u,r)})`)))]}
const fits=id=>h("span.fits",{},Object.keys(GENRES).filter(k=>belongs(id,k)).map(k=>h("span",{},GENRES[k][0])));
export function face(g,id,sp,user,{sold,age=9e9,big,back,tag,dear}={}){
  const a=DB.anime[id],s=visible(g,sp,sold),blind=g.rule==="blind"&&!sold,price=tag&&!sold&&h("span.tag"+(dear?".dear":""),{},tag,dear&&h("small",{},"too much"));
  if(back)return h("div.lot.down",{},h("span.art",{},h("span",{},"?"),price));
  return h("div.lot"+look(s)+(big?".hero":"")+(age<1400?".in":""),{style:`${ribbonStyle(s)||""};${beat()};--late:${-Math.max(0,Math.round(age))}ms`},
    h("span.art",{},h("img",{src:a.l||a.c,alt:""}),shine(s,true),s.kind&&h("span.ribbon",{},label(s)),price,sold&&h("span.sold",{},sold)),
    h("b",{},a.t),h("span.small",{},[a.y,a.ty].filter(Boolean).join(", ")),fits(id),blind?h("span.rate",{},"Ratings are hidden"):rates(g,id,user))}

// A build so far, or finished. rows: what each pick scored, for the reveal.
export function board({name,color:c,picks,genre},extra,rows,step=520){
  return h("div.poster"+(rows?".scored.tallied":""),{style:paint(c)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid.eight",{},SLOTS.map(([k,,w],i)=>{
    const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],who=a?chars(a,p.ch):[],sp=a&&(p.special||p.sp),r=rows?.find(x=>x.p.slot===k),wait=i*step;
    return h("figure",{},a?h("span.duo-pic"+look(sp),{style:sp?.kind?`${ribbonStyle(sp)||""};${beat()}`:null},(who.length?who:[null]).map(x=>pic(a,{src:x?x[1]:a.c})),shine(sp)):h("div.ph"),h("div",{style:"opacity:.85"},slotName(k,genre),a?` $${p.c}`:h("span.worth",{},times(w))),h("div",{},a?(who.length?`${who.map(x=>x[0]).join(" and ")} (${a.t})`:a.t):"Empty"),
      r&&h("div.got",{"data-in":"pop","data-sync":"","data-wait":wait},h("b",{"data-count":r.points.toFixed(1),"data-sync":"","data-wait":wait,"data-len":380,"data-tick":""},r.points.toFixed(1)),
        h("span",{},[r.base.toFixed(1),...r.notes.map(([n,why])=>`${n>0?"+":"-"}${Math.abs(n)} ${why}`)].join(", ")),h("span",{},[...r.times,r.worth].filter(x=>x!==1).map(times).join(" "))))})),extra)}

const atLeast=c=>c>1?`, $${c} or more`:"";
function status(room,g){const s=room.state;
  return h("div.purses",{},g.order.map(u=>h("div"+((g.top?.uid===u&&g.phase==="bid")||(g.uid===u&&g.phase!=="taken")?".now":""),{style:paint(color(s,u))},h("span",{},person(s,u).name,person(s,u).online?"":" (left)",h("span.small",{style:"display:block"},g.line&&!g.solo&&g.phase!=="taken"?(g.got.has(u)?"has a show":g.uid===u?(g.phase==="pick"?`picking${atLeast(g.c)}`:`picking, $${g.c}`):`picks ${ord(g.line.findIndex(l=>l.uid===u))}${atLeast(g.line.find(l=>l.uid===u).c)}`):`${g.builds[u].length} of 8`)),h("span.cash",{},`$${g.money[u]}`))))}
const route=g=>h("ol.route",{},g.cats.map((k,i)=>h("li"+(i<g.cat?".past":i===g.cat?".now":""),{"aria-current":i===g.cat?"step":null},slotName(k),h("span.worth",{},times(SLOTS.find(s=>s[0]===k)[2])))));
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
  else if(g.phase==="over"&&room.state.meta.phase==="play"&&room.isHost()&&ui.duty!=="over"){ui.duty="over";room.put({"meta/phase":g.solo?"done":"vote"}).catch(()=>ui.duty="")}}

// Sounds and entrances, each played once and only if it just happened.
function cues(room,g){
  const now=room.now(),fresh=t=>now-t<1300;
  if(g.phase==="reveal")g.flips.forEach((f,i)=>{const t=f.star?f.at:f.up;if(now>=t)once(`${g.key}flip${i}`,()=>fresh(t)&&entrance(visible(g,g.cards[i]),false,g.ids[i]))});
  if(g.phase==="mystery"){once(g.key+"roll"+g.k,()=>fresh(g.since)&&sfx.roll());if(now>=g.turn)once(g.key+"turn"+g.k,()=>fresh(g.turn)&&entrance(visible(g,g.special,true),false,g.id))}
  if(g.phase==="bid"){if(g.top)once(g.key+"bid"+g.bids.length,()=>fresh(g.top.at||now)&&sfx.bid(g.bids.length));
    const n=Math.ceil((g.until-now)/1000);if(n>0&&n<4&&!g.settled)once(`${g.key}t${g.bids.length}_${n}`,sfx.beep)}
  if(g.line&&!g.solo)once(g.key+"sold",()=>fresh(g.soldAt)&&sfx.gavel());
  if(g.phase==="pick"&&g.uid===room.uid&&g.k)once(g.key+"mine",()=>fresh(g.since)&&sfx.turn());
  const l=g.log.at(-1);if(l)once(l.key+"took",()=>{if(!fresh(l.at))return;sfx.buy(l.c);
    if(l.special.kind==="signature"&&l.special.owner!==g.listOf(l.uid)){setTimeout(sfx.steal,450);flash("flood",[color(room.state,l.uid)],"Stolen!")}})
}

const pickCast=(a,room)=>h("div.cast",{"data-keep":"cast",role:"group","aria-label":"Character or duo"},(a.ch||[]).map(([n,img],i)=>h("button",{type:"button","aria-pressed":String(ui.ch.includes(i)),onclick:()=>{ui.ch=ui.ch.includes(i)?(ui.ch.length>1?ui.ch.filter(x=>x!==i):ui.ch):[...ui.ch,i].slice(-2);room.redraw()}},h("img",{src:img,alt:""}),n)));
function slotPicker(room,g,id,catKey){
  const open=g.open(room.uid),a=DB.anime[id];if(!open.includes(ui.slot))ui.slot=autoSlot(g,room.uid,catKey);
  return[h("div.slots",{role:"group","aria-label":"Slot"},open.map(k=>h("button",{"aria-pressed":String(ui.slot===k),onclick:()=>{ui.slot=k;room.redraw()}},h("b",{},slotName(k,g.genres[room.uid]?.g)),h("span",{},`Worth ${times(SLOTS.find(s=>s[0]===k)[2])}`),k===catKey&&h("span.off",{},`${times(homeBonus(g.rule))} bonus`)))),
    ui.slot==="lead"&&a.ch?.length>0&&[h("p.small",{},"Pick one character, or two for a duo."),pickCast(a,room)]]}
const withCast=(id,slot)=>slot==="lead"&&DB.anime[id].ch?.length?{ch:ui.ch}:{};
async function send(room,map){ui.busy=true;ui.err="";room.redraw();try{await room.put(map,Object.keys(map))}catch{ui.err="Someone was faster. Try again."}ui.busy=false;room.redraw()}

function bidPanel(room,g){
  const s=room.state,me=room.uid,n=g.bids.length,top=g.top,mine=top?.uid===me,seat=g.order.includes(me),open=g.phase==="bid",out=seat&&!!g.gaveUp[me],able=seat&&g.able(me),max=seat?g.max(me):0,inc=steps(g.rule),last=Math.max(0,...g.bids.filter(b=>b.uid===me).map(b=>b.c));
  const bid=c=>send(room,{[`lots/${g.key}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}}),offers=top?inc.map(x=>top.c+x):[1,1+inc[1]],lost=lostPrice(last),lose=`the show's price${lost>1?`, or $${lost} if that's more`:""}`;
  const note=!seat?"You're watching. You get a vote at the end.":mine?"You have the highest bid, so you'd pick first.":out?`You're out. You'll pick after the winner and pay ${lose}.`:!able?`You can't go higher. You'll pick after the winner and pay ${lose}.`:last?`Bid $${top.c+inc[0]} or more for first pick. Stop now and you'll pick ${g.order.length>2?"later":"second"} and pay ${lose}.`:`Win and you pay your bid or the show's price, whichever is higher. You can bid up to $${max}.`;
  return h("div.bidding",{},h("div",{},h("p.kick",{},top?`${mine?"You have":person(s,top.uid).name+" has"} first pick for`:"First pick"),h("div.now-bid"+(n?".hit":""),{style:`--late:${top?-Math.max(0,Math.round(room.now()-(top.at||room.now()))):-9999}ms`},`$${top?top.c:1}`)),
    h("div.stack.side-bid",{},h("div.stack",{style:"gap:8px"},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call",role:"status"},open?"":"Get ready")),
      h("div.who",{},g.order.map(u=>h("span"+(g.out(u)&&top?.uid!==u?".gone":""),{},h("span.dot",{style:paint(color(s,u))}),person(s,u).name,top?.uid===u?" leads":g.gaveUp[u]?" is out":!g.able(u)?" can't go higher":""))),
      seat&&h("div.bids",{},offers.map((c,i)=>h("button.go",{id:"bid"+i,"data-quiet":"",disabled:!open||mine||out||!able||c>max||ui.busy,onclick:()=>bid(c)},n?[h("span",{},`+$${inc[i]}`),h("small",{},`Bid $${c}`)]:[h("span",{},`$${c}`),h("small",{},i?"Jump in":"Open")])),
        h("button.pass",{id:"pass",disabled:!open||mine||out||!able||ui.busy,onclick:()=>send(room,{[`lots/${g.key}/out/${me}`]:true})},"I'm out")),
      ui.err&&h("p.err",{role:"alert"},ui.err),h("p",{},note)))}

// Every show in the round. Shows already picked say who has them.
function table(room,g,user,x={}){
  const s=room.state,now=room.now(),end=g.ids.length-1,mineToo=g.order.includes(room.uid)&&!g.got?.has(room.uid)&&["reveal","bid","pick","mystery","place"].includes(g.phase),can=mineToo&&choices(g,room.uid,g.ids.filter(id=>![...(g.got||[])].some(([,l])=>l.id===id)));
  return h("div.lots"+(x.small?".small-lots":""),{style:`--k:${g.ids.length}`},g.ids.map((id,i)=>{
    const by=[...(g.got||[])].find(([,l])=>l.id===id),l=by?.[1],f=g.flips[i],age=now-(f?.up??0),shut=i<end?age<0:!l,sold=l&&`${person(s,by[0]).name} $${l.c}`,dear=can&&!l&&!can.includes(id),mine=x.pick&&!l&&!dear,tag=mine?`Pay $${owes(g,room.uid,g.c,id)}`:`$${tagOf(g,id)}`;
    const card=shut?face(g,id,g.cards[i],user,{back:true,tag:i===end&&tag,dear}):face(g,id,g.cards[i],user,{age,sold,tag,dear});
    if(mine)return h("button.pickable",{"data-pick":id,"data-quiet":"","aria-pressed":String(ui.pick===id),"aria-label":`${i===end?"The mystery show":title(id)}, ${tag.toLowerCase()}`,onclick:()=>{ui.pick=id;ui.ch=[0];sfx.tap();room.redraw()}},card);
    return h("div.flip"+(shut&&i<end?".shut":"")+(l||x.dim||(dear&&x.pick)?".picked":""),{"data-at":f?.up},card)}))}

// Also runs the daily draft (g.solo), which has no bidding and no clock.
export function playing(room,later){
  const s=room.state,{meta}=s,g=read(s,room.now()),me=room.uid,seat=g.order.includes(me),user=seat?g.listOf(me):null,now=room.now();
  const key=x=>[x.phase,x.key,x.bids?.length,x.k,x.phase==="mystery"&&room.now()>=x.up].join();
  if(ui.lot!==g.key+g.phase+g.k)Object.assign(ui,{lot:g.key+g.phase+g.k,slot:null,pick:null,ch:[0],busy:false,err:""});
  const timed=g.until<Infinity,bar=()=>timed&&h("div.time",{},h("i",{id:"clock"}));let body,c="yellow";const names=Object.keys(RULES);
  if(g.phase==="rule"){c="cobalt";body=h("div.stack.center.ruling",{},h("p.kick",{},meta.day?"Today's house rule":"Tonight's house rule"),h("h1",{id:"wheel"},""),h("p.lead",{id:"wheel-text",style:"min-height:3.2em"},""))}
  else if(g.phase==="genre"){c="pink";const mineG=g.genres[me],opts=seat&&suggest(g,me),placed=seat&&g.builds[me].length;
    body=h("div.stack",{},h("div.row",{style:"justify-content:space-between"},h("h1",{},"What are you making?"),timed&&h("p.kick",{id:"call"})),bar(),h("p.lead",{},seat?(placed?"These genres fit your picks best. ":"These genres suit your list best. ")+"Yours gets its own slot, and shows that fit it earn a bonus."+(g.solo?"":" Everyone sees what you choose."):"Everyone is choosing a genre."),
      seat&&h("div.g3",{},opts.map(([k,,n])=>h("button.genre",{"aria-pressed":String(mineG?.g===k),disabled:!!mineG||ui.busy,onclick:()=>send(room,{[`genres/${me}`]:{g:k,at:room.stamp()}})},h("b",{},GENRES[k][0]),h("span",{},`Your slot: ${GENRES[k][1]}`),placed>0&&h("span",{},`${n} of ${placed} shows fit`)))),
      !g.solo&&h("div.who",{},g.order.map(u=>h("span",{},h("span.dot",{style:paint(color(s,u))}),`${person(s,u).name}: ${g.genres[u]?GENRES[g.genres[u].g][0]:"choosing"}`))))}
  else if(g.phase==="named"){c="pink";body=h("div.stack.center",{},h("h1",{},g.solo?"Your genre is in":"The genres are in"),h("div.g"+Math.min(3,g.order.length),{style:"width:100%"},g.order.map(u=>h("div.card-l",{style:paint(color(s,u))+";background:var(--c);color:var(--on)"},h("p.kick",{},person(s,u).name),h("h2",{},GENRES[g.genres[u].g][0]),h("p",{},GENRES[g.genres[u].g][1])))))}
  else if(g.phase==="reveal"){c={cast:"pink",world:"green",music:"cobalt",lead:"coral",end:"pink",genre:"green",anim:"coral",story:"cobalt"}[g.catKey];
    body=h("div.stack.center",{},h("h1",{},g.catKey==="genre"?"Genre slots":slotName(g.catKey)),h("p.lead",{},g.catKey==="genre"?g.order.map(u=>`${person(s,u).name}: ${slotName("genre",g.genres[u].g)}`).join(". ")+".":["anim","story"].includes(g.catKey)?`Worth ${times(1.5)}. Two of these are great at it, and one could be the mystery show.`:`Worth ${times(SLOTS.find(x=>x[0]===g.catKey)[2])}. Fill it now for the ${times(homeBonus(g.rule))} bonus.`),table(room,g,user))}
  else if(g.phase==="bid"){c=g.top?color(s,g.top.uid):"yellow";body=h("div.stack.round",{},table(room,g,user,{small:true}),bidPanel(room,g))}
  else if(g.phase==="mystery"){c="cobalt";const up=now>=g.up;body=h("div.stack.center.unveil",{},h("h1",{},up?title(g.id):"The mystery show"),h("p.lead",{},`${person(s,g.uid).name} took it for $${g.c}, whatever it is.`),
      h("div.flip"+(up?"":".shake"),{},face(g,g.id,g.special,user,up?{age:now-g.up,sold:`$${g.c}`}:{back:true})))}
  else if(g.phase==="over")body=h("h1",{},"That's a wrap");
  else if(g.phase==="place"){const mine=g.uid===me;c=color(s,g.uid);
    body=h("div.block-lot",{},face(g,g.id,g.special,user,{big:true,sold:`$${g.c}`}),h("div.stack",{style:"align-content:start"},h("h2",{},title(g.id)),h("div.stack",{style:"gap:8px"},h("p.kick",{},mine?"It's yours. Where does it go?":`${person(s,g.uid).name} is finding a place for it`),bar(),timed&&h("p.small",{id:"call"})),
      mine&&slotPicker(room,g,g.id,g.catKey),mine&&h("button.go",{disabled:ui.busy,onclick:()=>{sfx.lock();send(room,{[`left/${g.key}_${g.k}p`]:{id:g.id,slot:ui.slot,at:room.stamp(),...withCast(g.id,ui.slot)}})}},`Put it in ${slotName(ui.slot,g.genres[me]?.g)}`),ui.err&&h("p.err",{role:"alert"},ui.err)))}
  else{const mine=g.phase==="pick"&&g.uid===me,who=person(s,g.uid).name,done=g.phase==="taken";c=done?"cream":color(s,g.uid);
    const chosen=mine&&ui.pick,blind=chosen===g.ids.at(-1),pay=chosen&&owes(g,me,g.c,chosen),full=chosen&&tagOf(g,chosen),take=()=>{sfx.lock();const at=room.stamp(),k=`left/${g.key}_${g.k}`;send(room,{[k]:{uid:me,id:chosen,at},...(blind?{}:{[k+"p"]:{id:chosen,slot:ui.slot,at,...withCast(chosen,ui.slot)}})})};
    body=h("div.stack.round",{},h("div.turn",{},h("h2",{},done?`${slotName(g.catKey)} is done`:g.solo?slotName(g.catKey,g.genres[me]?.g):mine?(g.k?"Your pick":"You get first pick"):`${who} ${g.k?"is picking":"gets first pick"}`),
        h("p",{},done?h("span",{},"Next round coming up."):mine?`${g.k||g.solo?"":`You won with $${g.c}. `}Each card says what you'd pay.`:g.k?`${who} pays the show's price${g.c>1?`, or $${g.c} if that's more`:""}.`:`${who} won the bidding at $${g.c}.`)),
      !done&&timed&&h("div.stack.count",{},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call"})),table(room,g,user,{pick:mine,small:true}),
      mine&&h("div.picker",{},chosen&&!blind&&slotPicker(room,g,chosen,g.catKey),blind&&h("p",{},"It turns over once you take it, and you have to keep it."),chosen&&pay<full&&h("p",{},`You can't afford any of these, so you get the cheapest for $${pay}.`),h("button.go.take",{id:"take","data-quiet":"",disabled:!chosen||ui.busy,onclick:take},!chosen?"Pick a show":blind?`Take the mystery show for $${pay}`:`Take it for ${slotName(ui.slot,g.genres[me]?.g)}, $${pay}`),ui.err&&h("p.err",{role:"alert"},ui.err)))}
  const k0=key(g),tick=()=>{const t=room.now(),x=read(room.state,t);cues(room,x);duties(room,x);
    if(key(x)!==k0)return room.redraw();
    if(x.phase==="reveal"&&document.querySelector(".flip.shut")&&+document.querySelector(".flip.shut").dataset.at<=t)return room.redraw();
    const bar=document.getElementById("clock"),call=document.getElementById("call"),left=Math.max(0,x.until-t),len=x.phase==="bid"?clock(x.rule,x.bids.length):x.solo&&["pick","place","genre"].includes(x.phase)?T.solo:x.phase==="pick"?T.pick+(x.k?0:T.sold):T[x.phase]||1;
    if(bar)bar.style.width=Math.min(1,left/len)*100+"%";
    if(call&&left<Infinity){const n=Math.ceil(Math.min(left,len)/1000),say=x.phase==="bid"?(x.settled?(x.top?"Sold!":"No bids"):!x.top?`${n}s to open`:left<1500?"Going twice…":left<3200?"Going once…":`${n}s`):n+"s";if(call.textContent!==say)call.textContent=say}
    if(x.phase==="rule"){const w=document.getElementById("wheel"),spin=x.until-4600-t,set=spin<=0;
      if(!w.dataset.set){w.textContent=set?RULES[x.rule][0]:RULES[names[Math.floor(t/190)%names.length]][0];if(set){w.dataset.set=1;w.classList.add("landed");document.getElementById("wheel-text").textContent=ruleText(x.rule,x.solo);once("rule"+meta.seed,sfx.win)}else sfx.tick(1-spin/2900)}}};
  later(setInterval(tick,150));queueMicrotask(tick);
  const quiet=["rule","over"].includes(g.phase);
  return[h("section.block",tone(c),h("div.wrap.stack.shop.auction",{style:"padding-block:4px 40px"},!quiet&&g.phase!=="genre"&&status(room,g),!quiet&&g.cat>=0&&g.phase!=="genre"&&route(g),body,!quiet&&ruleTag(g))),
    !quiet&&block("cream",h("div.g2.odd",{},g.order.map(u=>board({name:person(s,u).name,color:color(s,u),picks:g.builds[u],genre:g.genres[u]?.g}))))];
}

// Final result: 60% score, 40% share of the votes. With two drafters only guests' votes count.
export function results(state){
  const g=read(state,Infinity),votes=Object.entries(state.votes||{}).filter(([v,t])=>v!==t&&g.order.includes(t)&&(g.order.length>2||!g.order.includes(v)));
  return{g,res:g.order.map(uid=>{const p=person(state,uid),s=scoreBuild(g,uid),n=votes.filter(v=>v[1]===uid).length;return{uid,p,s,votes:n,final:votes.length?.6*s.total+40*n/votes.length:s.total,name:state.builds?.[uid]||`${p.name}'s anime`}}).sort((a,b)=>b.final-a.final||b.s.total-a.s.total)}}
function moments(state,g,res){
  const out=[],name=u=>person(state,u).name,war=g.log.filter(l=>l.bids.length).sort((a,b)=>b.bids.length-a.bids.length||b.c-a.c)[0];
  if(war?.bids.length>2)out.push(["Biggest bidding war",`${slotName(war.catKey)}. ${war.bids.length} bids, and ${name(war.uid)} paid $${war.c} to pick first. They took ${title(war.id)}.`]);
  const all=res.flatMap(r=>r.s.rows.map(x=>({...x,uid:r.uid}))),stolen=all.filter(x=>x.p.special?.kind==="signature"&&x.p.special.owner!==g.listOf(x.uid)).sort((a,b)=>b.points-a.points)[0],deal=all.filter(x=>x.p.c>0).sort((a,b)=>(b.final-worth(b.p.c))-(a.final-worth(a.p.c)))[0];
  if(stolen)out.push(["Best steal",`${name(stolen.uid)} took ${title(stolen.p.id)} from ${stolen.p.special.owner}.`]);
  if(deal)out.push(["Best bargain",`${title(deal.p.id)}, $${deal.p.c} for ${deal.points.toFixed(1)} points.`]);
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
  const drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return block("yellow",h("div.g2.wide",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span",{},p.list?"bidding":"voting")))),
    h("p",{},"A house rule is drawn when the auction starts. Expect about 7 minutes for two people, or 10 for three."),
    host?h("button.go",{disabled:drafters.length<2,onclick:()=>{const o=drafters.map(p=>p).sort(()=>Math.random()-.5);room.put({"meta/order":o.map(p=>p.uid),"meta/lists":o.map(p=>p.list),"meta/rule":drawRule(list(meta.seen)),"meta/startedAt":room.stamp(),"meta/phase":"play"})}},drafters.length<2?"Needs 2 people with lists":"Start the auction"):h("p.kick",{},"Waiting for the host to start."))));
  if(meta.phase==="play")return playing(room,later);

  const {g,res}=results(s),voted=s.votes?.[room.uid],look=r=>({name:r.name,color:color(s,r.uid),picks:g.builds[r.uid],genre:g.genres[r.uid]?.g});
  if(meta.phase==="vote"){
    const eligible=players.filter(p=>p.online&&(g.order.length>2||!g.order.includes(p.uid))),n=eligible.filter(p=>s.votes?.[p.uid]).length,can=eligible.some(p=>p.uid===room.uid);
    return block("pink",h("div.stack",{},h("h1",{},"Which one would you watch?"),h("p.lead",{},can?"Vote for the best build. You can't pick your own.":eligible.length?"Guests are voting.":"With two bidders, only guests can vote. Share the room link, or go straight to the scores."),
      g.order.includes(room.uid)&&h("form.row",{onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v)room.put({["builds/"+room.uid]:v})}},h("div",{style:"flex:1 1 220px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:s.builds?.[room.uid]||""})),h("button",{},"Save name")),
      h("div.g2.odd",{},g.order.map(u=>res.find(r=>r.uid===u)).map(r=>board(look(r),[h("p.kick",{},r.s.id.title),can&&r.uid!==room.uid&&h("button",{"aria-pressed":String(voted===r.uid),style:"background:var(--on);color:var(--c)",onclick:()=>room.put({["votes/"+room.uid]:r.uid})},voted===r.uid?"Your vote":"Vote for this")]))),
      eligible.length>0&&h("p.mute",{},`${n} of ${eligible.length} votes in`),host?h("button.go",{onclick:()=>room.put({"meta/phase":"done"})},"Reveal the winner"):h("p.mute",{},"The host reveals the winner.")));
  }
  const mine=res.find(r=>r.uid===room.uid);
  if(mine&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:mine.name,by:me.name,color:color(s,room.uid),theme:"auction",genre:g.genres[room.uid].g,title:mine.s.id.title,picks:g.builds[room.uid].map(cut),final:Math.round(mine.final*10)/10,won:res[0]===mine,at:room.now()})}
  const step=520,end=SLOTS.length*step,tie=res[1]&&Math.abs(res[0].final-res[1].final)<.05,f=n=>n.toFixed(1),w=(wait,x={})=>({"data-in":"pop","data-sync":"","data-wait":wait,...x});
  if(!ui.cheered){ui.cheered=true;setTimeout(()=>{sfx.win();if(tie||res[0]===mine)confetti()},calm()?300:end+2600)}
  return[block("yellow",h("div.stack",{},h("div.center",{},h("h1",w(end+2400),tie?"It's a tie!":`${res[0].p.name} wins`),RULES[g.rule]&&h("p.lead",{},`House rule: ${RULES[g.rule][0]}`)),
    h("div.g2.odd",{},res.map(r=>{const id=r.s.id,odd=id.odd&&title(id.odd.id);return board(look(r),h("div.stack",{style:"gap:12px"},
      h("div",w(end),h("p.kick",{style:"font-size:clamp(20px,2.4vw,26px);line-height:1.2"},id.title),h("p",{},id.line),id.best&&h("p.small",{},`Fits best: ${title(id.best.id)}.${odd?` Doesn't belong: ${odd}.`:""}`)),
      h("dl.sum",w(end+700),[["Slots",r.s.slots],[`${GENRES[g.genres[r.uid].g][0]} bonus, of 20`,id.bonus],...r.s.extra].map(([k,v])=>h("div",{},h("dt",{},k),h("dd",{},f(v))))),
      h("div",{},h("div.score",{"data-count":f(r.final),"data-sync":"","data-wait":end+1400,"data-len":1000,"data-tick":""},f(r.final)),h("p.small",{},r.final===r.s.total?`by ${r.p.name}`:`by ${r.p.name}. 60% of ${f(r.s.total)} points, plus ${r.votes} ${r.votes===1?"vote":"votes"}`))),r.s.rows,step)})),
    h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const seen=[...new Set([...list(meta.seen),meta.rule])],c=await createRoom("draft",{v:VERSION,seen:seen.length>=Object.keys(RULES).length?[meta.rule]:seen});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery")))),
    block("cream",h("h2.title",{},"Moments"),h("div.g2",{},moments(s,g,res).map(([k,v])=>h("div.card-l",{},h("h3",{},k),h("p",{},v)))))];
}
