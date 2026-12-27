// The auction on screen: house rule, reveals, bidding, placing, halftime, votes and results.
import {DB,block,h,paint,pic,tone} from "./core.js";
import {GENRES,RULES,SLOTS,T,autoSlot,belongs,clock,drawRule,fairly,homeBonus,read,scoreBuild,slotName,special,startBid,steps,suggest,tune} from "./auction.js";
import {list,ratingOf,worth} from "./market.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";

export const VERSION=5; // goes up when a draft from before an update can no longer be played or scored the same way
const ui={},title=id=>DB.anime[id].t,times=n=>"x"+n,cut=p=>({slot:p.slot,id:p.id,c:p.c,...(p.ch!=null?{ch:p.ch}:{}),...(p.special?.kind?{sp:p.special}:{})});
const person=(s,uid)=>s.players?.[uid]||{name:"Someone"},color=(s,uid)=>seatColor({uid,...person(s,uid)});
const chars=(a,ch)=>[].concat(ch??[]).map(i=>a.ch?.[i]).filter(Boolean);
const once=(key,f)=>{ui.done??=new Set();if(!ui.done.has(key)){ui.done.add(key);f()}};

// A full-screen entrance for the big cards. Purely decoration.
function flash(kind,colors,text){
  if(calm())return;document.querySelector(".fx")?.remove();
  const e=h("div.fx."+kind,{"aria-hidden":"true",style:colors.map((c,i)=>`--c${i}:${c}`).join(";")},h("i"),h("i"),h("b",{},text));document.body.append(e);setTimeout(()=>e.remove(),1500)}
const listColor=u=>DB.people.find(p=>p.user===u)?.color||"#2347ff";
function entrance(sp,quiet){
  if(quiet)return({signature:()=>sfx.sign(DB.people.findIndex(p=>p.user===sp.owner)),shared:sfx.heart,ten:sfx.lucky,big:sfx.drum,flop:sfx.sad}[sp.kind]||sfx.flip)();
  if(sp.kind==="signature"){sfx.sign(DB.people.findIndex(p=>p.user===sp.owner));flash("flood",[listColor(sp.owner)],`${sp.owner}'s signature`)}
  else if(sp.kind==="shared"){sfx.heart();flash("clash",sp.by.slice(0,2).map(listColor),"Shared favorite")}
  else entrance(sp,true)}
const RIBBON={signature:s=>`${s.owner}'s signature`,shared:()=>"Shared favorite",ten:s=>`${s.owner}'s 10/10`,big:()=>"Big name",flop:s=>`${s.owner} gave it ${s.score}/10`};
const ribbonStyle=sp=>sp.kind==="signature"?paint(listColor(sp.owner)):sp.kind==="shared"?`--c:${listColor(sp.by[0])};--d:${listColor(sp.by[1])}`:null;
// The moving foil on special cards. Every redraw picks it up where it was.
const FOIL={signature:"signature",shared:"shared",ten:"ten",big:"famous",flop:"flop"},beat=()=>`--t:-${Date.now()%240000}ms`;
const shine=(s,sparks)=>s?.kind&&[h("span.foil",{"aria-hidden":"true"}),sparks&&["signature","shared","ten"].includes(s.kind)&&[0,1,2,3,4,5].map(i=>h("i.spark",{"aria-hidden":"true",style:`--s:${i}`}))];
// In Blind faith, anything that comes from a rating stays secret until the show is sold.
const visible=(g,sp,sold)=>g.rule==="blind"&&!sold&&sp.kind!=="big"?{kind:""}:sp;

function rates(g,id,user){
  const all=[...new Set(g.lists)].map(u=>[u,ratingOf(u,id)]),mine=user&&all.find(x=>x[0]===user)[1],rest=all.filter(x=>x[0]!==user&&x[1]);
  return[user&&h("span.rate",{},mine?[h("b",{},mine),h("span",{},"/10 from you"),fairly(user,mine)!==mine&&h("span.as",{},`counts as ${fairly(user,mine)}`)]:h("span",{},mine===0?"Not rated":"Not on your list")),rest.length>0&&h("span.rate",{},rest.map(([u,r])=>h("span.by",{},h("span.dot",{style:`--c:${listColor(u)}`}),`${u} ${r}`,fairly(u,r)!==r&&` (as ${fairly(u,r)})`)))]}
const fits=id=>h("span.fits",{},Object.keys(GENRES).filter(k=>belongs(id,k)).map(k=>h("span",{},GENRES[k][0])));
function face(g,id,sp,user,{sold,age=9e9,big,back}={}){
  const a=DB.anime[id],s=visible(g,sp,sold),blind=g.rule==="blind"&&!sold;
  if(back)return h("div.lot.down",{},h("span.art",{},h("span",{},"?")));
  return h("div.lot"+(s.kind?".shiny."+FOIL[s.kind]:"")+(big?".hero":"")+(age<1400?".in":""),{style:`${ribbonStyle(s)||""};${beat()};--late:${-Math.max(0,Math.round(age))}ms`},
    h("span.art",{},h("img",{src:a.l||a.c,alt:""}),shine(s,true),s.kind&&h("span.ribbon",{},RIBBON[s.kind](s)),sold&&h("span.sold",{},sold)),
    h("b",{},a.t),h("span.small",{},[a.y,a.ty].filter(Boolean).join(", ")),fits(id),blind?h("span.rate",{},"Ratings are hidden"):rates(g,id,user))}

// A build so far, or finished. rows: what each pick scored, for the reveal.
export function board({name,color:c,picks,genre},extra,rows,step=520){
  return h("div.poster"+(rows?".scored.tallied":""),{style:paint(c)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid.eight",{},SLOTS.map(([k,,w],i)=>{
    const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],who=a?chars(a,p.ch):[],sp=a&&(p.special||p.sp),r=rows?.find(x=>x.p.slot===k),wait=i*step;
    return h("figure",{},a?h("span.duo-pic"+(sp?.kind&&FOIL[sp.kind]?".shiny."+FOIL[sp.kind]:""),{style:sp?.kind?`${ribbonStyle(sp)||""};${beat()}`:null},(who.length?who:[null]).map(x=>pic(a,{src:x?x[1]:a.c})),shine(sp)):h("div.ph"),h("div",{style:"opacity:.85"},slotName(k,genre),a?` $${p.c}`:h("span.worth",{},times(w))),h("div",{},a?(who.length?`${who.map(x=>x[0]).join(" and ")} (${a.t})`:a.t):"Empty"),
      r&&h("div.got",{"data-in":"pop","data-sync":"","data-wait":wait},h("b",{"data-count":r.points.toFixed(1),"data-sync":"","data-wait":wait,"data-len":380,"data-tick":""},r.points.toFixed(1)),
        h("span",{},[r.base.toFixed(1),...r.notes.map(([n,why])=>`${n>0?"+":"-"}${Math.abs(n)} ${why}`)].join(", ")),h("span",{},[...r.times,r.worth].filter(x=>x!==1).map(times).join(" "))))})),extra)}

function status(room,g){const s=room.state;
  return h("div.purses",{},g.order.map(u=>h("div"+((g.top?.uid===u&&g.phase==="bid")||g.uid===u?".now":""),{style:paint(color(s,u))},h("span",{},person(s,u).name,person(s,u).online?"":" (left)",h("span.small",{style:"display:block"},g.got?(g.got.has(u)||g.uid===u?"has a show":"needs a show"):`${g.builds[u].length} of 8`)),h("span.cash",{},`$${g.money[u]}`))))}
const route=g=>h("ol.route",{},g.cats.map((k,i)=>h("li"+(i<g.cat?".past":i===g.cat?".now":""),{"aria-current":i===g.cat?"step":null},slotName(k),h("span.worth",{},times(SLOTS.find(s=>s[0]===k)[2])))));
const ruleTag=g=>RULES[g.rule]&&h("p.rule",{},h("b",{},RULES[g.rule][0]),h("span",{},RULES[g.rule][1]));

// Things that must happen even if a player is asleep. The host does them; if the host doesn't, the others step in.
function duties(room,g){
  const now=room.now(),on=room.players().filter(p=>p.online).map(p=>p.uid),rank=room.isHost()?0:1+on.filter(u=>u!==room.state.meta.host).indexOf(room.uid);if(!room.me())return;
  const late=(ms,key,map)=>{if(now<ms+300+rank*1500||(ui.duty===key&&Date.now()-ui.dutyAt<3000))return;ui.duty=key;ui.dutyAt=Date.now();const m=map();room.put(m,Object.keys(m)).catch(()=>{})},at=room.stamp();
  if(g.phase==="bid"){const n=String(g.bids.length);if(g.settled){ui.quietSince=ui.quiet===g.key+n?ui.quietSince:now;ui.quiet=g.key+n}
    late(g.settled?Math.min(ui.quietSince+(g.forced&&g.alone?1800:0),g.until):g.until,g.key+"sold"+n,()=>({[`lots/${g.key}/sold`]:{n,at}}))}
  else if(g.phase==="place")late(g.until,g.key+"place",()=>{const slot=autoSlot(g,g.uid,g.catKey);return{[`lots/${g.key}/place`]:{slot,at,...(slot==="lead"&&DB.anime[g.id].ch?.length?{ch:[0]}:{})}}});
  else if(g.phase==="genre")late(g.until,"genre",()=>Object.fromEntries(g.order.filter(u=>!g.genres[u]).map(u=>[`genres/${u}`,{g:suggest(g,u)[0][0],at}])));
  else if(g.phase==="over"&&room.state.meta.phase==="play"&&room.isHost()&&ui.duty!=="over"){ui.duty="over";room.put({"meta/phase":"vote"}).catch(()=>ui.duty="")}}

// Sounds and entrances, each played once and only if it just happened.
function cues(room,g){
  const now=room.now(),fresh=t=>now-t<1300;
  if(g.phase==="reveal"&&now>=g.since)g.ids.slice(0,-1).forEach((id,i)=>{const t=g.since+i*T.flip+250;if(now>=t)once(`${g.key}flip${i}`,()=>fresh(t)&&entrance(visible(g,special(id,g.lists)),false))});
  if(g.phase==="mystery"){once(g.key+"roll",()=>fresh(g.since)&&sfx.roll());if(!g.veiled)once(g.key+"turn",()=>fresh(g.since+T.turn)&&entrance(visible(g,g.special)))}
  if(g.phase==="bid"){once(g.key+"up",()=>fresh(g.opens)&&g.j&&!g.hidden&&entrance(visible(g,g.special),true));
    if(g.top)once(g.key+"bid"+g.bids.length,()=>fresh(g.top.at||now)&&sfx.bid(g.bids.length));
    const n=Math.ceil((g.until-now)/1000);if(n>0&&n<4&&!g.settled)once(`${g.key}t${g.bids.length}_${n}`,sfx.beep)}
  if(g.lastSold){const l=g.lastSold,at=l.at||now;once(l.key+"sold",()=>{if(!fresh(at))return;if(!l.uid)return sfx.take();sfx.gavel();
    if(l.special.kind==="signature"&&l.special.owner!==g.listOf(l.uid)){setTimeout(sfx.steal,450);flash("flood",[color(room.state,l.uid)],"Stolen!")}})}
}

const pickCast=(a,room)=>h("div.cast",{"data-keep":"cast",role:"group","aria-label":"Character or duo"},(a.ch||[]).map(([n,img],i)=>h("button",{type:"button","aria-pressed":String(ui.ch.includes(i)),onclick:()=>{ui.ch=ui.ch.includes(i)?(ui.ch.length>1?ui.ch.filter(x=>x!==i):ui.ch):[...ui.ch,i].slice(-2);room.redraw()}},h("img",{src:img,alt:""}),n)));
function slotPicker(room,g,id,catKey){
  const open=g.open(room.uid),a=DB.anime[id];if(!open.includes(ui.slot))ui.slot=autoSlot(g,room.uid,catKey);
  return[h("div.slots",{role:"group","aria-label":"Slot"},open.map(k=>h("button",{"aria-pressed":String(ui.slot===k),onclick:()=>{ui.slot=k;room.redraw()}},h("b",{},slotName(k,g.genres[room.uid]?.g)),h("span",{},`Worth ${times(SLOTS.find(s=>s[0]===k)[2])}`),k===catKey&&h("span.off",{},`${times(homeBonus(g.rule))} bonus`)))),
    ui.slot==="lead"&&a.ch?.length>0&&[h("p.small",{},"Pick one character, or two for a duo."),pickCast(a,room)]]}
const withCast=(id,slot)=>slot==="lead"&&DB.anime[id].ch?.length?{ch:ui.ch}:{};
async function send(room,map){ui.busy=true;ui.err="";room.redraw();try{await room.put(map,Object.keys(map))}catch{ui.err="Someone was faster. Try again."}ui.busy=false;room.redraw()}

function bidPanel(room,g,meta){
  const s=room.state,me=room.uid,n=g.bids.length,top=g.top,solo=g.alone&&!top,has=g.got.has(me),mine=top?.uid===me,seat=g.order.includes(me),open=g.phase==="bid",out=seat&&!!g.gaveUp[me],able=seat&&g.able(me),max=seat?g.max(me):0,inc=steps(g.rule);
  const bid=c=>send(room,{[`lots/${g.key}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}}),offers=top?inc.map(x=>top.c+x):solo?[g.start]:[g.start,g.start+inc[1]],taker=person(s,g.rich).name;
  const note=!seat?"You're watching. You get a vote at the end.":mine?"You have the highest bid.":has?"You have your show for this round.":g.forced&&g.alone?"This was the last one, so it's yours.":solo?`Everyone else has a show, so you pay double. ${g.j===g.ids.length-2?"Skip it and you get the mystery show.":"Skip it and it's gone."}`:out?"You're out of this one.":!able?`Too expensive. You can bid up to $${Math.max(0,max)}.`:g.forced?`Someone has to take this one. With no bids, it goes to whoever has the most money: ${g.rich===me?"you":taker}.`:`You can bid up to $${max}.`;
  return h("div.bidding",{},h("div",{},h("p.kick",{},top?`${mine?"You have":person(s,top.uid).name+" has"} it for`:solo?"Price":"Starting bid"),h("div.now-bid"+(n?".hit":""),{style:`--late:${top?-Math.max(0,Math.round(room.now()-(top.at||room.now()))):-9999}ms`},`$${top?top.c:g.start}`)),
    h("div.stack",{style:"gap:8px"},h("div.time",{},h("i",{id:"clock"})),h("p.kick",{id:"call",role:"status"},open?"":"Next up")),
    h("div.who",{},g.order.map(u=>h("span"+(g.out(u)&&top?.uid!==u&&!g.got.has(u)?".gone":""),{},h("span.dot",{style:paint(color(s,u))}),person(s,u).name,g.got.has(u)?" has a show":top?.uid===u?" leads":g.gaveUp[u]?(n?" is out":" wants to skip"):!g.able(u)?" can't afford it":""))),
    seat&&!has&&!(g.forced&&g.alone)&&h("div.bids"+(solo?".one":""),{},offers.map((c,i)=>h("button.go",{id:"bid"+i,"data-quiet":"",disabled:!open||mine||out||!able||c>max||ui.busy,onclick:()=>bid(c)},n?[h("span",{},`+$${inc[i]}`),h("small",{},`Bid $${c}`)]:[h("span",{},`$${c}`),h("small",{},solo?"Take it":i?"Jump in":"Open")])),
      !g.forced&&h("button.pass",{id:"pass",disabled:!open||mine||out||!able||ui.busy,onclick:()=>send(room,{[`lots/${g.key}/out/${me}`]:true})},n?"I'm out":"Skip")),
    ui.err&&h("p.err",{role:"alert"},ui.err),h("p.small",{},note))}

function playing(room,later){
  const s=room.state,{meta}=s,g=read(s,room.now()),me=room.uid,seat=g.order.includes(me),user=seat?g.listOf(me):null,now=room.now();
  const key=x=>[x.phase,x.key,x.bids?.length,x.veiled].join();
  if(ui.lot!==g.key+g.phase)Object.assign(ui,{lot:g.key+g.phase,slot:null,ch:[0],busy:false,err:""});
  let body,c="yellow";const names=Object.keys(RULES);
  if(g.phase==="rule"){c="cobalt";body=h("div.stack.center.ruling",{},h("p.kick",{},"Tonight's house rule"),h("h1",{id:"wheel"},""),h("p.lead",{id:"wheel-text",style:"min-height:3.2em"},""))}
  else if(g.phase==="genre"){c="pink";const mineG=g.genres[me],opts=seat&&suggest(g,me),placed=seat&&g.builds[me].length;
    body=h("div.stack",{},h("div.row",{style:"justify-content:space-between"},h("h1",{},"What are you making?"),h("p.kick",{id:"call"})),h("div.time",{},h("i",{id:"clock"})),h("p.lead",{},seat?(placed?"These genres fit your picks best. ":"These genres suit your list best. ")+"Yours gets its own slot, and shows that fit it earn a bonus. Everyone sees what you choose.":"Everyone is choosing a genre."),
      seat&&h("div.g3",{},opts.map(([k,,n])=>h("button.genre",{"aria-pressed":String(mineG?.g===k),disabled:!!mineG||ui.busy,onclick:()=>send(room,{[`genres/${me}`]:{g:k,at:room.stamp()}})},h("b",{},GENRES[k][0]),h("span",{},`Your slot: ${GENRES[k][1]}`),placed>0&&h("span",{},`${n} of ${placed} shows fit`)))),
      h("div.who",{},g.order.map(u=>h("span",{},h("span.dot",{style:paint(color(s,u))}),`${person(s,u).name}: ${g.genres[u]?GENRES[g.genres[u].g][0]:"choosing"}`))))}
  else if(g.phase==="named"){c="pink";body=h("div.stack.center",{},h("h1",{},"The genres are in"),h("div.g"+Math.min(3,g.order.length),{style:"width:100%"},g.order.map(u=>h("div.card-l",{style:paint(color(s,u))+";background:var(--c);color:var(--on)"},h("p.kick",{},person(s,u).name),h("h2",{},GENRES[g.genres[u].g][0]),h("p",{},GENRES[g.genres[u].g][1])))))}
  else if(g.phase==="reveal"){c={cast:"pink",world:"green",music:"cobalt",lead:"coral",end:"pink",genre:"green",anim:"coral",story:"cobalt"}[g.catKey];
    body=h("div.stack.center",{},h("h1",{},g.catKey==="genre"?"Genre slots":slotName(g.catKey)),h("p.lead",{},g.catKey==="genre"?g.order.map(u=>`${person(s,u).name}: ${slotName("genre",g.genres[u].g)}`).join(". ")+".":["anim","story"].includes(g.catKey)?`Worth ${times(1.5)}. Two of these are great at it, and one could be the mystery show.`:`Worth ${times(SLOTS.find(x=>x[0]===g.catKey)[2])}. Fill it now for the ${times(homeBonus(g.rule))} bonus.`),
      h("div.lots",{style:`--k:${g.ids.length}`},g.ids.map((id,i)=>{const last=i===g.ids.length-1,age=last?-1:now-g.since-i*T.flip-250;return h("div.flip"+(age>=0||last?"":".shut"),{"data-at":g.since+i*T.flip+250},face(g,id,special(id,g.lists),user,age>=0?{age}:{back:true}))})))}
  else if(g.phase==="mystery"){c="cobalt";body=h("div.stack.center.unveil",{},h("h1",{},g.veiled?"The mystery show":title(g.id)),h("p.lead",{},g.alone?`${person(s,g.need[0]).name} gets this one, whatever it is.`:"Nobody can skip this one."),
      h("div.flip"+(g.veiled?".shake":""),{},face(g,g.id,g.special,user,g.veiled?{back:true}:{age:now-g.since-T.turn})))}
  else if(g.phase==="over")body=h("h1",{},"That's a wrap");
  else{const sold=g.phase==="place",mine=g.uid===me;c=sold?color(s,g.uid):g.top?color(s,g.top.uid):"yellow";const age=now-(sold||g.hidden?-9e9:g.opens-600);
    body=h("div.block-lot",{},face(g,g.id,g.special,user,{big:true,age,sold:sold&&`Sold! $${g.c}`}),
      h("div.stack",{style:"align-content:start"},h("div",{},h("p.kick",{},`${slotName(g.catKey)}, show ${g.j+1} of ${g.ids.length}`),h("h2",{},title(g.id))),
        sold?[h("div.stack",{style:"gap:8px"},h("p.kick",{},mine?"It's yours. Where does it go?":`${person(s,g.uid).name} is finding a place for it`),h("div.time",{},h("i",{id:"clock"})),h("p.small",{id:"call"})),
          mine&&slotPicker(room,g,g.id,g.catKey),mine&&h("button.go",{disabled:ui.busy,onclick:()=>{sfx.lock();send(room,{[`lots/${g.key}/place`]:{slot:ui.slot,at:room.stamp(),...withCast(g.id,ui.slot)}})}},`Put it in ${slotName(ui.slot,g.genres[me]?.g)}`),ui.err&&h("p.err",{role:"alert"},ui.err)]:bidPanel(room,g,meta),
        h("div.strip",{},g.ids.map((id,i)=>{if(i===g.ids.length-1&&i!==g.j)return h("figure",{},h("span.mini-back",{role:"img","aria-label":"Mystery show"},"?"),h("figcaption",{},"Mystery"));
          const l=g.log.find(x=>x.id===id),st=i===g.j?"now":l?"gone":"",sp=visible(g,special(id,g.lists),l||(sold&&i===g.j));return h("figure"+(st?"."+st:""),{},h("span.mini"+(sp.kind&&st!=="gone"?".shiny."+FOIL[sp.kind]:""),{style:`${ribbonStyle(sp)||""};${beat()}`},h("img",{src:DB.anime[id].c,alt:title(id)}),st!=="gone"&&shine(sp)),h("figcaption",{},i===g.j?"Now":l?(l.uid?`${person(s,l.uid).name} $${l.c}`:"No sale"):`From $${startBid(id)*(g.alone?tune.last:1)}`))}))))}
  const k0=key(g),tick=()=>{const t=room.now(),x=read(room.state,t);cues(room,x);duties(room,x);
    if(key(x)!==k0)return room.redraw();
    if(x.phase==="reveal"&&document.querySelector(".flip.shut")&&+document.querySelector(".flip.shut").dataset.at<=t)return room.redraw();
    const bar=document.getElementById("clock"),call=document.getElementById("call"),left=Math.max(0,x.until-t),len=x.phase==="bid"?clock(x.rule,x.bids.length):x.phase==="place"?T.place+T.sold:T[x.phase]||1;
    if(bar)bar.style.width=Math.min(1,left/len)*100+"%";
    if(call){const n=Math.ceil(Math.min(left,len)/1000),say=x.phase==="bid"?(x.settled?(x.top?"Sold!":x.forced?"It's yours":"No takers"):!x.top?(x.alone?`${n}s to decide`:`${n}s to open`):left<1500?"Going twice…":left<3200?"Going once…":`${n}s`):x.phase==="next"?"Next up":n+"s";if(call.textContent!==say)call.textContent=say}
    if(x.phase==="rule"){const w=document.getElementById("wheel"),spin=x.until-4600-t,set=spin<=0;
      if(!w.dataset.set){w.textContent=set?RULES[x.rule][0]:RULES[names[Math.floor(t/190)%names.length]][0];if(set){w.dataset.set=1;w.classList.add("landed");document.getElementById("wheel-text").textContent=RULES[x.rule][1];once("rule"+meta.seed,sfx.win)}else sfx.tick(1-spin/2900)}}};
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
  const out=[],name=u=>person(state,u).name,war=g.log.filter(l=>l.uid).sort((a,b)=>b.bids.length-a.bids.length||b.c-a.c)[0];
  if(war?.bids.length>2)out.push(["Biggest bidding war",`${title(war.id)}. ${war.bids.length} bids, and ${name(war.uid)} paid $${war.c}.`]);
  const all=res.flatMap(r=>r.s.rows.map(x=>({...x,uid:r.uid}))),stolen=all.filter(x=>x.p.special?.kind==="signature"&&x.p.special.owner!==g.listOf(x.uid)).sort((a,b)=>b.points-a.points)[0],deal=all.filter(x=>x.p.c>0).sort((a,b)=>(b.final-worth(b.p.c))-(a.final-worth(a.p.c)))[0];
  if(stolen)out.push(["Best steal",`${name(stolen.uid)} took ${title(stolen.p.id)} from ${stolen.p.special.owner}.`]);
  if(deal)out.push(["Best bargain",`${title(deal.p.id)}, $${deal.p.c} for ${deal.points.toFixed(1)} points.`]);
  const top=[...all].sort((a,b)=>b.points-a.points)[0];if(top)out.push(["Best single pick",`${title(top.p.id)} as ${name(top.uid)}'s ${slotName(top.p.slot,g.genres[top.uid]?.g).toLowerCase()}, ${top.points.toFixed(1)} points.`]);
  return out}

export const outdated=()=>block("yellow",h("h1",{},"The draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished or scored."),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Start a new one")));
export function auctionRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(meta.v!==VERSION)return outdated();
  if(ui.room!==room.code)Object.assign(ui,{room:room.code,done:new Set(),lot:null,ch:[0],duty:"",saved:false,cheered:false,busy:false,err:""});
  if(!me)return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},"Anime auction"),h("p.lead",{},`${players.length} in the room`)),joinForm(room,{guestText:meta.phase==="done"?"This draft is over, but you can still look.":"No list here? Join as a guest to watch and vote."})));
  const drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return block("yellow",h("div.g2.wide",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span",{},p.list?"bidding":"voting")))),
    h("p",{},"A house rule is drawn when the auction starts. Expect about 8 minutes for two people, or 12 for three."),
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
