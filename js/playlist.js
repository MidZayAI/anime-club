// The playlist draft on screen: a song comes in, everyone bids on it, the winner puts their songs in order, and the result. The end in between is in mixend.js, the rules are in mix.js.
import {DB,block,h,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {dip,hush,join,link,loop,relock,unlock,wave} from "./clips.js";
import {LABELS,TIERS,songOf} from "./quiz.js";
import {shapes} from "./ask.js";
import {claim,entrance,hueOf} from "./entrance.js";
import {songCard,textureOf} from "./songcard.js";
import {ratings} from "./taste.js";
import {BONUS_MAX,bonuses,goalOf,goalSays} from "./bonus.js";
import {crownScreen,duelScreen,pickScreen,sumUp,why} from "./mixend.js";
import {CARD,M,VERSION,arrange,bonusOf,buildMix,canBuy,enter,freeze,isBig,lotOf,lovers,mixMoments,most,pace,quality,rivals,scoreAll,setOf,songAt,tableOf,valuesOf} from "./mix.js";

const NIGHT="#14121f",ui={};
// When a song's entrance starts and its bidding opens
const turn=(room,q,cfg,wait)=>{const at=room.now()+wait;return{"meta/startAt":at,"meta/roundAt":at+enter(q,cfg).len}};
export function startPlaylist(room,players,cfg){
  const order=players.map(p=>p.uid),now=ratings(),{qs,spare,goals}=buildMix(players,cfg,room.state.meta.seed,now);
  room.put({"meta/order":order,"meta/qs":qs,"meta/spare":spare,"meta/taste":freeze(players,[...qs,...spare],now),"meta/mv":VERSION,"meta/goals":goals,"meta/rule":"none","meta/round":0,...turn(room,qs[0],cfg,M.lead),"meta/phase":"play"}).catch(()=>{})}
const show=s=>DB.anime[s.id],plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const color=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
const VOL=.8;
// Everyone hears the same moment of the clip. from: when it started.
function music(room,key,id,from){if(ui.song===key)return;ui.song=key;ui.bad=ui.tap=false;join(id,()=>Math.max(0,room.now()-from)/1000).then(()=>{if(ui.song===key&&!ui.low)dip(VOL,.1)},e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
const quiet=(key,out=0)=>{if(ui.song!==key){ui.song=key;hush(out)}};
const tapFor=room=>ui.tap&&h("button.go",{onclick:()=>{relock();ui.song=null;room.redraw()}},"Tap to turn on sound");

// Everyone's money, songs and open places. landing: the song flying in right now stays hidden until it arrives.
function shelves(room,t,{lead,out=[],landing}={}){
  const s=room.state,qs=list(s.meta.qs),n=s.meta.cfg?.each||6;return h("div.pb-players",{style:`--k:${Math.min(4,t.order.length)}`},t.order.map(u=>{const p=s.players[u]||{name:"?"},full=t.won[u].length>=most(s.meta),open=Math.max(0,n-t.won[u].length);
    return h("div.pb-player"+(u===lead?".top":"")+(out.includes(u)?".out":""),{style:color(s,u)},h("div.pb-who",{},h("b",{},p.name),h("strong",{},`$${t.money[u]}`)),
      h("div.minis",{},t.won[u].map(x=>{const song=songOf(x.s);return h("span.mini"+(landing===x.r?".landing":""),{id:`mini-${u}-${x.r}`,title:`${song.n}, $${x.c}`},songCard(qs[x.r]||{s:x.s},{mini:true}))}),Array.from({length:open},()=>h("i.mini.open",{"aria-hidden":"true"}))),
      h("span.small",{},p.online===false?"Left":u===lead?(landing===undefined?"Highest bid":"Won it"):full?"Full":out.includes(u)?"Out":open?`${open} to go`:`${t.won[u].length} songs`))}))}
const sign=n=>`${n>0?"+":""}${n}`;

const tagOf=q=>q.g?{anthem:"Group anthem",split:"Splits the room",banned:"Banned"}[q.g]:q.e==="main"?"Iconic favorite":q.e==="icon"?"Iconic":q.e==="ten"?(q.k==="signature"?"Signature show":"10/10"):q.e==="rust"?"Hated":q.k?CARD[q.k][0]:"";
export const tagFor=q=>{const t=tagOf(q),p=q.k&&q.k!=="glitch"?CARD[q.k][1]:0;return t&&(q.k==="glitch"?`${t}, +0 to +3`:p?`${t}, ${sign(p)}`:t)};
const joke=(name,c,q,love)=>q.e==="rust"&&c>=15?`${name} paid $${c} for that.`:c>=40?`${name} really wanted it. $${c}!`:love>=7&&c<=5?`${name} steals it for $${c}!`:`${name} gets it for $${c}`;

function playScreen(room,later){
  const s=room.state,{meta,players}=s,cfg=meta.cfg||{},r=meta.round,qs=list(meta.qs),q=qs[r],song=songOf(q.s),a=show(song),lot=lotOf(meta,s.lots,r),t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),now=room.now(),here=t.order.filter(u=>players[u]?.online),host=room.isHost(),key=meta.seed+r;
  if(ui.pre!==r){ui.pre=r;const n=qs[r+1];if(n)link(n.s).catch(()=>{});for(const x of [q,n])if(x){const b=show(songOf(x.s));for(const u of [b.l||b.c,b.b,`img/foil/${textureOf(b.id)}.webp`])if(u)new Image().src=u}}
  const next=()=>{const more=r+1<qs.length&&t.order.some(u=>canBuy(meta,t,u));return room.put(more?{"meta/round":r+1,...turn(room,qs[r+1],cfg,150)}:{"meta/phase":"order","meta/roundAt":room.now()}).catch(()=>{})};
  const redrawAt=at=>{const id=setInterval(()=>{if(room.now()>=at){clearInterval(id);room.redraw()}},60);later(id)};
  const {len,hit}=enter(q,cfg),begin=meta.startAt??meta.roundAt-len,from=songAt(meta,cfg);
  // The song starts with the entrance and nothing below stops it: bids redraw the page, but the key stays the same
  if(now>=from)music(room,key,q.s,from);else{quiet("wait"+key,.35);const id=setInterval(()=>{if(room.now()>=from){clearInterval(id);music(room,key,q.s,from);if(!lot.sold)room.redraw()}},40);later(id)}
  const wait=meta.roundAt-now;
  if(!lot.sold&&wait>0){redrawAt(meta.roundAt);
    if(cfg.show!=="off")return entrance({q,key,age:now-begin,len:meta.roundAt-begin,hit,players,later,skip:host&&wait>1200?()=>room.put({"meta/roundAt":room.now()+350}).catch(()=>{}):null,extra:tapFor(room)})}
  // One layout for the whole round: the song on the left, the money on the right, everyone below. Its color belongs to the show and never changes with a bid.
  const labels=(song.lb||[]).filter(l=>l!=="iconic"||!["icon","main"].includes(q.e)),genres=(a.g||[]).filter(g=>g!=="Award Winning").slice(0,3),out=lot.out.includes(me),hue=hueOf(q);
  const facts=h("div.pb-facts",{},h("b",{},`Song ${r+1} of ${qs.length}`),h("span",{},[a.y,...genres].filter(Boolean).join(", ")),labels.map(l=>h("span.lab."+l,{},LABELS[l])),ui.bad&&h("span",{},TIERS[song.lv]));
  const shell=(cls,late,card,side,below)=>h("section.block.pl.pb."+textureOf(a.id)+(q.e==="rust"?".foul":"")+cls,{...tone(hue),style:`${tone(hue).style};--late:${Math.round(late)}ms;--t:${-(now%60000)}ms;--img:url("${a.b||a.l||a.c}")`},h("div.pb-back",{"aria-hidden":"true"},h("i"),h("i.tex"),h("i.ent-grain")),h("div.wrap.pb-in",{},h("div.pb-card",{},card),h("div.pb-side",{},facts,side),h("div.pb-below",{},below)));
  const price=(c,u,label)=>h("div.pb-price",{style:u?color(s,u):null},h("strong"+(ui.price===r+"-"+c?"":".new"),{},(ui.price=r+"-"+c,`$${c}`)),u?h("span.pb-lead",{},players[u]?.name):h("span.pb-lead.none",{},label));

  if(!lot.sold){
    const n=lot.bids.length,top=lot.uid,mine=top===me,cash=t.money[me]||0,full=inIt&&t.won[me].length>=most(meta),open=()=>room.now()>=meta.roundAt,can=()=>inIt&&!mine&&!out&&!full&&cash>lot.c&&open(),P=pace(cfg);
    if(ui.bids!==r+"-"+n){if(n&&ui.bids===r+"-"+(n-1)&&!mine)sfx.nudge();ui.bids=r+"-"+n}
    const send=(m,f)=>room.put(m,f).catch(()=>{}),offers=[...new Set((n?[1,2,5,10].map(x=>lot.c+x):[1,3,5,10]).filter(x=>x<=cash))];if(cash>lot.c&&offers.length<4&&!offers.includes(cash))offers.push(cash);
    const bid=c=>{unlock();sfx.nudge();send({[`lots/${r}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
    const buttons=offers.map(c=>h("button.mix-bid",{"data-quiet":"",disabled:!can(),onclick:()=>bid(c)},c===cash?h("small",{},"All in"):null,`$${c}`)),pass=h("button.mix-out",{"data-quiet":"",disabled:!can(),onclick:()=>send({[`lots/${r}/out/${me}`]:true})},out?"You're out":"I'm out"),bar=h("i"),who=players[top]?.name;
    const say=!open()?"Get ready":!inIt?"You're watching this one":mine?`You're winning at $${lot.c}`:full?`Your playlist is full, ${most(meta)} songs`:out?(top?`You're out. ${who} leads.`:"You're out of this one"):cash<=lot.c?`${who} leads, and you only have $${cash}`:n?`${who} leads. Bid $${lot.c+1} or more?`:"What's it worth to you?";
    const over=()=>{const x=room.now(),left=rivals(meta,lot,t,here);return x>=lot.ends||(!left.length&&(n?x>=lot.bids.at(-1).at+M.settle:x>=meta.roundAt+M.settle))};
    let sent=false;const tick=()=>{const x=room.now(),before=meta.roundAt-x,left=Math.max(0,lot.ends-x),len=n?P.next:P.first;bar.style.width=before>0?"100%":100*left/len+"%";
      const c=Math.ceil(left/1000);bar.parentNode?.classList.toggle("last",before<=0&&c<4);if(before<=0&&left>0&&c<4&&ui.beep!==r+"-"+n+c){ui.beep=r+"-"+n+c;if(!mine)sfx.nudge(1)}
      if(before<=0&&!sent&&over()&&(host||x>lot.ends+2000)){sent=true;send({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
    const act=h("div.pb-act"+(mine?".winning":""),{},h("p.pb-say",{role:"status"},say),h("div.time",{},bar),inIt?h("div.pb-bids",{style:`--k:${buttons.length+1}`},buttons,pass):null);tick();later(setInterval(tick,80));
    return shell(open()?"":".pre-bid",meta.roundAt-now,songCard(q,{tag:tagFor(q),big:true,id:"mix-cover",late:meta.roundAt-now}),[isBig(q)&&h("p.pb-claim",{},claim(q)),price(lot.c,top,"No bids yet"),act,tapFor(room)],
      [shelves(room,t,{lead:top,out:lot.out}),inIt&&goalLine(meta,me,setOf(me,t.won,players,meta),players[me]?.list),cfg.bonus!==false&&h("details.pl-help",{open:!!ui.help,ontoggle:e=>{ui.help=e.target.open}},h("summary",{},"Bonuses you can earn"),bonusCards(bonuses([],most(meta)-2)))])}

  // Sold: the hammer, a stamp across the card, and it flies to its new owner. The song plays on.
  const age=now-lot.sold.at,win=lot.uid,name=players[win]?.name,love=quality(song),stay=!win?M.none:isBig(q)?M.big:M.sold,end=lot.sold.at+stay,pts=win?bonusOf(q,win,players,meta.taste):0;
  if(host||now>end+2500){const id=setInterval(()=>{if(room.now()>=end+(room.isHost()?0:2500)){clearInterval(id);next()}},60);later(id)}else redrawAt(end+2600);
  if(ui.shown!==r){ui.shown=r;if(age<1200){sfx.gavel();if(win)setTimeout(()=>q.e==="rust"?sfx.gross():q.k==="glitch"?sfx.rolled(1+(+q.x||0)):love>=8||isBig(q)?sfx.combo():0,420);if(win===me&&["main","icon"].includes(q.e)&&!calm())confetti()}}
  const flyAt=lot.sold.at+stay-1150,landed=now>=flyAt+700;
  if(win&&!landed){const id=setInterval(()=>{if(room.now()<flyAt)return;clearInterval(id);if(ui.flown!==r){ui.flown=r;fly(win,r)}},50);later(id)}
  return shell(".is-sold",lot.sold.at-now,h("div.pb-hold"+(landed?".gone":""),{id:"mix-cover"},songCard(q,{tag:tagFor(q),stamp:win?"Sold":"No bids",late:lot.sold.at-now})),
    [price(lot.c,win,"Nobody wanted it"),h("div.pb-act.done",{},h("p.pb-say",{role:"status"},win?joke(name,lot.c,q,love):love>=7?"Nobody took it. Ouch.":"Nobody took it."),q.k&&win&&h("p.pb-pts",{},q.k==="signature"&&pts===3?`Stolen from ${q.o}, +3`:(q.k==="rust"||q.k==="banned")&&!pts?`${CARD[q.k][0]}, but ${name} likes it. No penalty`:`${CARD[q.k][0]}, ${pts?sign(pts):"nothing"}`)),tapFor(room)],
    [shelves(room,t,{lead:win,landing:win&&!landed?r:null}),inIt&&goalLine(meta,me,setOf(me,t.won,players,meta),players[me]?.list)])}
// The cover flies from the stage into the winner's playlist.
function fly(u,r){
  const from=document.getElementById("mix-cover")?.querySelector("img"),mini=document.getElementById(`mini-${u}-${r}`);if(!mini)return;const land=()=>{mini.classList.remove("landing");mini.classList.add("landed");sfx.buy(6)};
  if(!from||calm())return land();const a=from.getBoundingClientRect(),b=mini.getBoundingClientRect(),c=from.cloneNode();c.className="flyer";c.style.cssText=`left:${a.left}px;top:${a.top+scrollY}px;width:${a.width}px;height:${a.height}px`;document.body.append(c);from.closest("#mix-cover").style.visibility="hidden";
  const x=b.left-a.left,y=b.top-a.top;c.animate([{transform:"none"},{transform:`translate(${x*.35}px,${y*.35-90}px) rotate(-9deg) scale(.7)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(${b.width/a.width},${b.height/a.height})`}],{duration:680,easing:"cubic-bezier(.5,0,.4,1)"}).finished.then(()=>{c.remove();land()},()=>c.remove())}

// Listening to one song, away from what the room hears
const hear=(key,id)=>{unlock();ui.song=key;loop(id,{up:.3,v:.7}).catch(()=>{})};
const tracks=(l,playable,count=99)=>h("ol.tracks",{},l.map((x,i)=>{const s=songOf(x.s);return h("li"+(i>=count?".rest":""),{},h("i",{},i<count?i+1:"–"),playable&&h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:()=>hear("pick"+x.s,x.s)},"▶"),h("div",{},h("b",{},s.n),h("span",{},`${s.by}. ${show(s).t}`)),h("strong",{},x.free?"Free":`$${x.c}`))}));
const full=(hue,kind,late,...k)=>h("section.block.ask.pl.pl-end.is-"+kind,{...tone(hue),style:`${tone(hue).style};--late:${-Math.round(late)}ms;--t:${-(Date.now()%60000)}ms`},shapes(),wave(calm()),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap.pl-page",{},...k));

// ---- putting it in order
const goalLine=(meta,uid,l,list)=>{const g=meta.goals?.[uid];if(!g)return null;const x=goalOf(g,l,{uid,list});return h("p.pl-goal"+(x.ok?".on":""),{},h("b",{},"Secret goal"),h("span",{},`${goalSays(g)}${x.n>1&&!x.ok?` (${x.has} of ${x.n})`:""}`),h("strong",{},x.ok?"✓ +3":"+3"))};
const bonusCards=l=>h("div.pl-bonus",{},l.map(b=>h("div"+(b.on?".on":""),{},h("b",{},b.t),h("span",{},b.d),h("strong",{},`${b.on?"✓ ":""}+${b.pts}`))));
const locked=(s,u)=>String(s.builds?.[u]||"").endsWith("!");
let drag=null; // the song being dragged. It outlives a redraw, because the page is rebuilt whenever somebody else locks in.
function orderScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),n=meta.cfg?.each||4,mine=inIt?valuesOf(me,t.won,players,meta):[],lists=players[me]?.list,at=meta.roundAt,done=locked(s,me)||mine.length<2,wait=u=>t.won[u].length>1&&players[u]?.online&&!locked(s,u),ready=t.order.filter(u=>!wait(u)).length;
  if(ui.ordering!==meta.seed){ui.ordering=meta.seed;ui.order=arrange(mine,n,s.builds?.[me]).map(x=>x.r);ui.mine=null;quiet("order",.8);sfx.turn();for(const u of t.order)for(const x of t.won[u])link(x.s).catch(()=>{})}
  const of=r=>mine.find(x=>x.r===r),save=lock=>room.put({[`builds/${me}`]:ui.order.join(",")+(lock?"!":"")}).catch(()=>{});
  const sing=()=>{const x=of(ui.order[0]);if(!ui.mine&&x&&ui.song!=="open"+x.s&&ui.song!=="tap"){const key=ui.song="open"+x.s;loop(x.s,{up:.6,v:.55}).catch(e=>{if(e.name==="NotAllowedError"&&ui.song===key){ui.song="tap";ui.tap=true;room.redraw()}})}};
  const listEl=h("ol.pl-order",{id:"pl-order"}),side=h("div.stack",{id:"pl-side"}),bar=h("i");
  // fresh: into the page that's being built. Otherwise into the one on screen, which can be newer than this one.
  const paintIn=fresh=>{const box=!fresh&&document.getElementById("pl-order")||listEl,aside=!fresh&&document.getElementById("pl-side")||side,was=new Map([...box.querySelectorAll("[data-r]")].map(e=>[e.dataset.r,e.getBoundingClientRect().top]));
    const row=(r,i)=>{const x=of(r),move=(e,k)=>{const j=i+k;if(j<0||j>=ui.order.length)return;ui.order.splice(j,0,ui.order.splice(i,1)[0]);sfx.slot();paintIn();save();document.querySelector(`#pl-order [data-r="${r}"] .${k<0?"up":"down"}`)?.focus()};
      return h("li"+(i>=n?".rest":"")+(drag===r?".held":""),{"data-r":r},h("i",{},i<n?i+1:"–"),songCard(x.info||{s:x.s},{mini:true}),h("div",{},h("b",{},x.song.n),h("span",{},`${x.show.t}${x.show.y?`, ${x.show.y}`:""}`),tagOf(x.info||{})&&h("em",{},tagOf(x.info))),h("strong",{title:"What it's worth to you"},x.all.toFixed(1)),
        h("button.hear",{"data-quiet":"","aria-label":"Play "+x.song.n,onclick:()=>{ui.mine=r;hear("mine"+r,x.s)}},"▶"),!done&&h("button.up",{"data-quiet":"",disabled:!i,"aria-label":`Move ${x.song.n} up`,onclick:e=>move(e,-1)},"↑"),!done&&h("button.down",{"data-quiet":"",disabled:i===ui.order.length-1,"aria-label":`Move ${x.song.n} down`,onclick:e=>move(e,1)},"↓"))};
    box.replaceChildren(...ui.order.filter(of).flatMap((r,i)=>[i===n&&h("li.cut",{},"Left out"),row(r,i)]).filter(Boolean));
    if(!calm())for(const e of box.querySelectorAll("[data-r]")){const a=was.get(e.dataset.r),b=e.getBoundingClientRect().top;if(a!=null&&Math.abs(a-b)>2&&+e.dataset.r!==drag)e.animate([{transform:`translateY(${a-b}px)`},{transform:"none"}],{duration:180,easing:"ease-out"})}
    const l=ui.order.map(of).filter(Boolean).slice(0,n),b=meta.cfg?.bonus===false?null:bonuses(l,n,lovers(meta,players)),sum=b&&Math.min(BONUS_MAX,b.reduce((a,x)=>a+(x.on?x.pts:0),0));
    aside.replaceChildren(...[goalLine(meta,me,l,lists),b&&h("h2",{},`Bonuses: +${sum}${sum===BONUS_MAX?", the most you can get":""}`),b&&bonusCards(b)].filter(Boolean));sing()};
  // Dragging: the song under the finger changes places as soon as it passes the middle of another
  listEl.onpointerdown=e=>{const li=e.target.closest("[data-r]");if(done||!li||e.target.closest("button")||e.button)return;if(e.pointerType!=="mouse"&&!e.target.closest(".sc,i"))return;e.preventDefault();drag=+li.dataset.r;li.classList.add("held");
    const step=e=>{const box=document.getElementById("pl-order");if(!box||drag==null)return;if(e.clientY>innerHeight-50)scrollBy(0,9);else if(e.clientY<60)scrollBy(0,-9);const others=[...box.querySelectorAll("[data-r]")].filter(x=>+x.dataset.r!==drag),to=others.filter(x=>{const b=x.getBoundingClientRect();return b.top+b.height/2<e.clientY}).length;if(ui.order.indexOf(drag)!==to){ui.order.splice(ui.order.indexOf(drag),1);ui.order.splice(to,0,drag);sfx.slot();paintIn()}},
      end=()=>{removeEventListener("pointermove",step);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);drag=null;if(room.state.meta.phase!=="order")return;save();paintIn()};addEventListener("pointermove",step);addEventListener("pointerup",end);addEventListener("pointercancel",end)};
  const tick=()=>{const left=at+M.order-room.now();bar.style.width=Math.max(0,Math.min(100,100*left/M.order))+"%";const c=Math.ceil(left/1000);if(!done&&left>0&&c<6&&ui.beep!=="o"+c){ui.beep="o"+c;sfx.nudge(1)}
    const all=t.order.every(u=>!(t.won[u].length>1&&room.state.players[u]?.online&&!locked(room.state,u)));if((left<0||all)&&!ui.closing&&(room.isHost()||left<-2500)){ui.closing=true;setTimeout(()=>{const x=room.state;room.put({"meta/phase":"duel","meta/roundAt":room.now()+400,"meta/final":scoreAll(x.meta,x.players,x.lots,x.builds)}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500))},all?700:500)}};
  if(mine.length)paintIn(true);tick();later(setInterval(tick,200));
  return full("#0a55c4","lines",room.now()-at,h("div.pl-top",{},h("h1",{},!inIt?"Putting it in order":mine.length>n?"Pick your "+n:"Put it in order"),h("p.lead",{role:"status"},!inIt?`${ready} of ${t.order.length} are ready.`:done?`You're set. ${ready} of ${t.order.length} are ready.`:mine.length>n?`Drag them into order. The first ${n} count, and each one faces everyone else's song in the same place.`:"Drag them into order. Each song faces everyone else's in the same place, and the better one takes a point.")),h("div.time",{},bar),
    inIt&&h("div.pl-cols",{},listEl,side),h("div.act.pl-lock",{},tapFor(room),inIt&&!done&&h("button.go",{"data-quiet":"",onclick:()=>{unlock();sfx.lock();save(true)}},"Lock it in")))}

// ---- the result
const seen=new Map(),armed=new Set();
function doneScreen(room,later,{songList,again,onRated}){
  const s=room.state,{meta}=s,key=meta.seed,{rank,djs}=sumUp(room),top=rank.l[0],won=top.uid===room.uid,qs=list(meta.qs);
  if(!seen.has(key)){seen.set(key,1);hush(armed.has(key)?1.2:0);ui.song="end"}
  onRated(()=>document.querySelector(".rate-list")&&room.redraw());const mo=mixMoments(meta,s.players,s.lots),n=meta.cfg?.each||4;
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},`${top.p.name} takes it`),h("p.lead",{},why(rank)+"."),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    block(NIGHT,h("h2.title",{},"The playlists"),h("div.ballots",{style:`--k:${Math.min(3,rank.l.length)}`},rank.l.map((x,i)=>h("div.ballot",{style:color(s,x.uid)},h("div.ballot-top",{},h("div",{},h("h2",{},x.p.name),h("p",{},djs[x.uid][0])),h("strong",{},rank.vote?plural(x.votes,"vote"):x.total.toFixed(1))),
      h("div.ballot-cards",{style:`--n:${Math.min(n,Math.max(4,x.songs.length))}`},x.songs.map(y=>songCard(qs[y.r]||{s:y.s},{mini:true}))),tracks([...x.songs,...x.all.filter(y=>!x.songs.includes(y))],true,Math.min(n,x.songs.length)),
      h("div.adds",{},x.rows.filter(([t])=>(t!=="Playlist bonuses"||meta.cfg?.bonus!==false)&&(t!=="Secret goal"||x.goal)&&(t!=="Special cards"||meta.cfg?.cards!==false)).map(([t,v])=>[h("p",{},h("span",{},t),h("b",{},`${v<0?"":"+"}${v}`)),t==="Playlist bonuses"&&x.got.length>0&&h("p.small.sub",{},x.got.map(([g,m])=>`${g} ${m}`).join(", ")),t==="Secret goal"&&h("p.small.sub",{},goalSays(x.goal))]),h("p.sum",{},h("span",{},"Points"),h("b",{},x.total.toFixed(1))),h("p.small.sub",{},`$${x.left} left`)))))),
    mo.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},mo.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),songList()]}

const ctx={ui,music,quiet,tapFor};
export function playlistRoom(room,later,x){
  const {meta}=room.state;if(meta.mv!==VERSION)return block("yellow",h("h1",{},"The playlist draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished."),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Start a new one")));
  if(ui.room!==room.code+meta.seed)for(const k of Object.keys(ui))delete ui[k];ui.room=room.code+meta.seed;x.watch();
  if(ui.at!==meta.phase){if(ui.at)scrollTo(0,0);ui.at=meta.phase}
  if(meta.phase==="done")return doneScreen(room,later,x);armed.add(meta.seed);
  return meta.phase==="order"?orderScreen(room,later):({duel:duelScreen,pick:pickScreen,crown:crownScreen}[meta.phase]||playScreen)(room,later,ctx)}
