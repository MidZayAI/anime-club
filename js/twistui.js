// The surprise rounds on screen (twists.js has their rules). Each gets x: what playScreen in playlist.js worked out for this round.
import {DB,h,onColor,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {clock,sfx} from "./sound.js";
import {calm} from "./motion.js";
import {unlock} from "./clips.js";
import {songOf} from "./quiz.js";
import {hueOf} from "./entrance.js";
import {DARK,opening,warmOpening} from "./openings.js";
import {songCard} from "./songcard.js";
import {STEP,TWISTS,coin,dropLen,priceAt,sealed} from "./twists.js";
import {mark} from "./heard.js";
import {M,canBuy,dropFrom,lotOf,pace,potato,quality} from "./mix.js";

const HUES={potato:"#ff8a1f",blind:"#2447ff",doors:"#6b3bff",drop:"#d61f69",flip:"#b26a00",power:"#0f8a4b",swap:"#00808a"},hidden={"aria-hidden":"true"};
const hexOf=(s,u)=>{const c=seatColor({uid:u,...s.players[u]});return /^#[0-9a-f]{6}$/i.test(c)?c:"#2347ff"},color=(s,u)=>paint(hexOf(s,u)),nameOf=(s,u)=>s.players[u]?.name||"?";
const face=(cls,hue,...k)=>h("section.block.pl.tw"+cls,{...tone(hue),style:`${tone(hue).style};--t:${-(Date.now()%60000)}ms`},h("i.ent-grain",hidden),h("div.wrap.tw-in",{},...k));
const send=(room,m,f)=>room.put(m,f).catch(()=>{});

// How it comes in (openings.js): what its drawing needs from this round
const pics=q=>{const a=DB.anime[songOf(q.s).id];return a.l||a.c},small=q=>DB.anime[songOf(q.s).id].c;
function needs(room,t,z,q=list(room.state.meta.qs)[room.state.meta.round]){const s=room.state,{meta}=s,l=t.order.slice(0,5);
  return z==="potato"||z==="power"?{pics:[pics(q)]}:z==="blind"?{names:l.map(u=>nameOf(s,u)),cols:l.map(u=>hexOf(s,u))}:z==="drop"?{from:dropFrom(meta,t)}:{}}
export function splash({ui,room,t},z,begin){
  const s=room.state,{meta}=s,[name,line]=TWISTS[z],w=z==="swap"&&t.swaps.find(x=>x.r===meta.round),x=z==="swap"?trade(room,t,w):needs(room,t,z);
  return h("section.block.pl.tw.tw-splash.tw-"+z,tone(DARK),opening(z,{key:meta.seed+meta.round,name,x,since:()=>room.now()-begin,say:z!=="swap"?line:w?`${nameOf(s,w.a)} and ${nameOf(s,w.b)} trade songs.`:"Nobody has enough songs yet, so nothing changes."}))}
// A surprise is next: its sound and pictures are there in time
export const warmSplash=(room,t,q,draw=true)=>warmOpening(q.z,["potato","power"].includes(q.z)?[pics(q)]:[],draw?q.z==="swap"?trade(room,t):needs(room,t,q.z,q):null);

/* Keeps a bar and a clock going, and calls end once when time's up. len: how long the bar is. over: whether it can end early. */
function timer({room,later},bar,{ends,len,over,end,tick=true,key}){
  let sent=false;const go=()=>{const x=room.now(),left=Math.max(0,ends-x);bar.style.width=Math.min(100,100*left/len)+"%";bar.parentNode?.classList.toggle("last",left<3000);if(tick)clock(key,left,len,.7);
    if(!sent&&(x>=ends||over?.(x))&&(room.isHost()||x>ends+2000)){sent=true;end();setTimeout(()=>sent=false,1500)}};go();later(setInterval(go,80))}
// After the sale: wait, and then the next song
const leave=({room,later,next,redrawAt,dim},done)=>{const end=dim(done),id=setInterval(()=>{if(room.now()>=end+(room.isHost()?0:2500)){clearInterval(id);next()}},60);later(id)};

// Two cards change places. won is already how it is afterwards, so everybody still has the song they're about to give
function trade(room,t,w){
  const s=room.state,qs=list(s.meta.qs),us=w?[w.a,w.b]:t.order.slice(0,2),look={names:us.map(u=>nameOf(s,u)),cols:us.map(u=>hexOf(s,u)),on:us.map(u=>onColor(hexOf(s,u)))};if(!w)return{...look,rows:[["","",""],["","",""]],at:[1,1],pics:["",""]};
  const give=[w.x,w.y],got=[w.y,w.x],rows=us.map((u,i)=>{const l=(t.won[u]||[]).filter(x=>x.r!==got[i].r).slice(-4).map(x=>small(qs[x.r]||x));l.splice(l.length>>1,0,small(qs[give[i].r]||give[i]));return l});
  return{...look,rows,at:rows.map(l=>(l.length-1)>>1),pics:give.map(g=>small(qs[g.r]||g))}}

// ---- the price falls until somebody taps
export function dropRound(x){
  const {ui,room,t,key,album,shelves,tapFor}=x,s=room.state,{meta}=s,r=meta.round,q=list(meta.qs)[r],me=room.uid,cash=t.money[me]||0,can=canBuy(meta,t,me)&&t.order.includes(me),from=dropFrom(meta,t),now=()=>priceAt(from,room.now()-meta.roundAt),lot=x.lot,taken=lot.bids.length>0,bar=h("i"),num=h("strong",{},`$${taken?lot.c:now()}`),go=h("button.go.dr-go",{"data-quiet":"",onclick:()=>{const c=now();if(ui.took===r||c>cash)return;ui.took=r;unlock();sfx.gavel();send(room,{[`lots/${r}/bids/0`]:{uid:me,c,at:room.stamp()}},[`lots/${r}/bids/0`]).finally(()=>setTimeout(()=>{if(ui.took===r)ui.took=null},1500))}});
  let last=null;const show=()=>{const c=now();if(taken||c===last)return;if(last!=null&&c>1)sfx.tick(1-c/from);last=c;num.textContent="$"+c;go.disabled=c>cash;go.textContent=c>cash?`You have $${cash}`:`Take it for $${c}`};show();x.later(setInterval(show,40));
  const el=face(".dr",HUES.drop,h("div.bl-top",{},h("div.pb-card",{id:"mix-cover"},songCard(q,{big:true,late:meta.roundAt-room.now()})),h("div.bl-side",{},h("div.dr-price"+(taken?".hit":""),{},num),taken?h("p.pb-say",{role:"status"},`${nameOf(s,lot.uid)} takes it!`):can?go:h("p.pb-say",{role:"status"},t.order.includes(me)&&!cash?"You're out of money":"You're watching this one"),h("div.time",{},bar),tapFor(room))),h("div.pb-below",{},album(room,t),shelves(room,t)));
  timer(x,bar,{ends:taken?lot.ends:meta.roundAt+dropLen(from),len:from*STEP,key,tick:false,over:()=>taken||!t.order.some(u=>canBuy(meta,t,u)),end:()=>send(room,{[`lots/${r}/sold`]:{n:String(room.state.lots?.[r]?.bids?.[0]?1:0),at:room.stamp()}},[`lots/${r}/sold`])});return el}

// ---- double or nothing: whoever won the song decides, and then the coin is in the air
export function flipRound(x){
  const {ui,room,t,key,lot,album,shelves,tapFor}=x,s=room.state,{meta}=s,r=meta.round,q=list(meta.qs)[r],u=lot.uid,mine=u===room.uid,cash=t.money[u]||0,c=lot.c,twice=Math.min(cash,2*c),bar=h("i"),ends=meta.flip.at+M.flip,said=()=>room.state.answers?.[r]?.[u];
  const say=c=>{if(ui.chose===key)return;ui.chose=key;unlock();send(room,{[`answers/${r}/${u}`]:{c,at:room.stamp()}},[`answers/${r}/${u}`])};
  const el=face(".fl",HUES.flip,h("div.bl-top",{},h("div.pb-card",{id:"mix-cover"},songCard(q,{big:true})),h("div.bl-side",{style:color(s,u)},h("p.pb-say",{role:"status"},mine?`It's yours for $${c}. Flip for it?`:`${nameOf(s,u)} won it for $${c}. Will they flip?`),mine&&h("div.fl-go",{},h("button.go",{"data-quiet":"",onclick:()=>say(1)},h("b",{},"Flip the coin"),h("small",{},`Free or $${twice}`)),h("button.fl-keep",{"data-quiet":"",onclick:()=>say(0)},h("b",{},"No thanks"),h("small",{},`Pay $${c}`))),h("div.time",{},bar),tapFor(room))),h("div.pb-below",{},album(room,t),shelves(room,t,{lead:u})));
  timer(x,bar,{ends,len:M.flip,key,tick:mine,over:()=>said()!=null||s.players[u]?.online===false,end:()=>{const yes=said()?.c===1;send(room,{[`lots/${r}/sold`]:{n:String(lot.bids.length),at:room.stamp(),...(yes?{c:coin(meta,r)?0:twice,f:1}:{})}},[`lots/${r}/sold`])}});return el}
// The coin, which lands after LANDS ms. free: which side comes up
export const LANDS=2500;
export function coinShown({ui,later},r,free,c,age){
  if(ui.coin!==r){ui.coin=r;if(age<1200){for(let i=0;i<9;i++)later(setTimeout(()=>sfx.nudge(1),i*230));sfx.fight("leap");setTimeout(()=>free?sfx.stacked():sfx.fight("big"),Math.max(0,LANDS-age-(free?500:0)))}}
  return h("div.toss"+(free?".free":""),{style:`--late:${Math.round(-age)}ms`},h("div.toss-in",{},h("b",{},"Free"),h("b.back",{},c)))}

// ---- the hated song that goes around
export function potatoRound(x){
  const {ui,room,later,t,key,lot,album,shelves,tapFor}=x,s=room.state,{meta,players}=s,r=meta.round,q=list(meta.qs)[r],me=room.uid,now=room.now(),{holder,next}=potato(meta,s.lots,r),n=lot.bids.length,mine=holder===me,broke=(t.money[holder]||0)<next,love=quality(songOf(q.s),meta);
  const keep=u=>send(room,{[`lots/${r}/sold`]:{n:String(n),at:room.stamp(),u}},[`lots/${r}/sold`]),has=lot.sold?lot.uid:holder;
  const row=h("div.po",{style:`--k:${t.order.length}`},t.order.map(u=>h("div.po-p"+(u===has?".has":""),{style:color(s,u)},h("div.po-card",{},u===has&&h("div.po-hot"+(ui.hot===r+u+n?"":".in"),{},(ui.hot=r+u+n,songCard(q,{mini:true,love})))),h("b",{},nameOf(s,u)),h("span",{},`$${t.money[u]}`))));
  if(ui.bids!==r+"-"+n){if(n)sfx.steal();ui.bids=r+"-"+n}
  if(!lot.sold){
    const bar=h("i"),others=t.order.filter(u=>u!==me&&players[u]?.online!==false);
    const el=face("",HUES.potato,h("div.tw-top",{},h("h1",{},songOf(q.s).n),h("p.lead",{},DB.anime[songOf(q.s).id].t)),row,h("div.tw-act"+(mine?".hot":""),{},h("p.pb-say",{role:"status"},mine?broke?"You can't pay for a throw":"You have it! Throw it":`${nameOf(s,holder)} has it`),h("div.time",{},bar),
      mine&&h("div.po-go",{},!broke&&others.map(u=>h("button.po-throw",{"data-quiet":"",style:color(s,u),onclick:()=>{unlock();send(room,{[`lots/${r}/bids/${n}`]:{uid:me,c:next,to:u,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])}},h("b",{},`To ${nameOf(s,u)}`),h("small",{},`$${next}`))),h("button.po-keep",{"data-quiet":"",onclick:()=>keep(me)},h("b",{},"Keep it"),h("small",{},"-10 points"))),tapFor(room)));
    timer(x,bar,{ends:lot.ends,len:M.hold,key:key+n,tick:true,over:y=>broke&&y>=(lot.bids.at(-1)?.at||meta.roundAt)+2200||players[holder]?.online===false&&y>=meta.roundAt+M.settle,end:()=>keep(holder)});return el}
  leave(x,lot.sold.at+M.big);if(ui.shown!==r){ui.shown=r;if(now-lot.sold.at<1200)sfx.gross()}
  return face(".is-sold",HUES.potato,h("div.tw-top",{},h("h1",{},has===me?"You're stuck with it":`${nameOf(s,has)} is stuck with it`),h("p.lead",{role:"status"},"-10 points")),row,h("div.tw-act",{},tapFor(room)))}

// ---- one secret price each
export function blindRound(x){
  const {ui,room,later,t,key,here,album,shelves,tapFor}=x,s=room.state,{meta}=s,r=meta.round,q=list(meta.qs)[r],song=songOf(q.s),me=room.uid,cash=t.money[me]||0,bids=s.answers?.[r]||{},able=t.order.filter(u=>canBuy(meta,t,u)),can=able.includes(me),done=bids[me]!=null,now=room.now();
  if(ui.mine?.r!==r)ui.mine={r,c:Math.min(cash,5),moved:false};const m=ui.mine,put=c=>{unlock();if(done||m.sent)return;m.sent=true;send(room,{[`answers/${r}/${me}`]:{c,at:room.stamp()}},[`answers/${r}/${me}`])};
  const num=h("strong",{"aria-live":"polite"},`$${m.c}`),lock=h("button.go",{"data-quiet":"",onclick:()=>{sfx.heart?.();put(m.c)}},m.c?`Lock in $${m.c}`:"Pass"),step=d=>h("button.bl-step",{"data-quiet":"",onclick:()=>{m.c=Math.max(0,Math.min(cash,m.c+d));m.moved=true;num.textContent="$"+m.c;lock.textContent=m.c?`Lock in $${m.c}`:"Pass"}},(d>0?"+":"")+d),bar=h("i"),ends=meta.roundAt+M.blind;
  const settle=()=>{const b=sealed(room.state.answers?.[r]).filter(y=>able.includes(y.uid)&&y.c>0&&y.c<=t.money[y.uid])[0];send(room,{[`lots/${r}/sold`]:{n:"0",at:room.stamp(),...(b?{u:b.uid,c:b.c}:{})}},[`lots/${r}/sold`])};
  const el=face(".bl",hueOf(q),h("div.bl-top",{},h("div.pb-card",{id:"mix-cover"},songCard(q,{big:true,late:meta.roundAt-now})),h("div.bl-side",{},h("p.pb-say",{role:"status"},!can?"You're watching this one":done?`You locked in $${bids[me].c}`:"What's your secret price?"),can&&!done&&h("div.bl-pick",{},step(-5),step(-1),num,step(1),step(5)),can&&!done&&lock,h("div.time",{},bar),
      h("div.bl-who",{},able.map(u=>h("span"+(bids[u]!=null?".on":""),{style:color(s,u)},nameOf(s,u)))),tapFor(room))),h("div.pb-below",{},album(room,t),shelves(room,t)));
  if(can&&!done){const id=setInterval(()=>{if(room.now()>ends-450){clearInterval(id);if(m.moved)put(m.c)}},100);later(id)}
  timer(x,bar,{ends,len:M.blind,key,tick:can&&!done,over:()=>able.filter(u=>here.includes(u)).every(u=>room.state.answers?.[r]?.[u]!=null),end:settle});return el}
// Everyone's price, from low to high
export function pricesShown(s,r){
  const l=list(s.meta.order).map(u=>({u,c:Math.floor(+s.answers?.[r]?.[u]?.c||0),at:+s.answers?.[r]?.[u]?.at||0})).sort((a,b)=>a.c-b.c||b.at-a.at),now=s.lots[r].sold.at-Date.now();
  return h("div.bl-all",{},l.map((x,i)=>h("div"+(x.u===s.lots[r].sold.u?".won":""),{style:`${color(s,x.u)};--late:${Math.round(now+500+i*750)}ms`},h("b",{},nameOf(s,x.u)),h("strong",{},x.c?`$${x.c}`:"Pass"))))}

// ---- behind the doors: the card you bid on without knowing it
export function doorCard(song,a,r){
  const words=song.n.split(/\s+/).length,first=[...song.n].find(c=>/[\p{L}\p{N}]/u.test(c))||"?";
  return h("div.door",{id:"mix-cover"},h("i.door-l",hidden),h("i.door-r",hidden),h("ul",{},[[(a.g||[]).find(g=>g!=="Award Winning")||"Anime","Genre"],[a.y||"?","Year"],[`${first.toUpperCase()}…`,`${words} word${words===1?"":"s"}`]].map(([b,t],i)=>h("li",{style:`--i:${i};--fit:${Math.min(1,8/String(b).length).toFixed(2)}`},h("b",{},b),h("span",{},t)))))}
