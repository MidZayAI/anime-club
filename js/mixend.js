// The end of a playlist draft: the countdown, where every playlist fills up from its weakest song to its best, then the winner. If the host chose votes and there are three or more players, they pick the best playlist in between.
// Every screen works out where it is from meta/roundAt, so a refresh lands in the same place.
import {h,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx,clock} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {wave} from "./clips.js";
import {djsOf,goalSays} from "./bonus.js";
import {songCard} from "./songcard.js";
import {M,byVotes,countOf,finalSet,rankMix,tableOf,valuesOf} from "./mix.js";

export const colorOf=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
// The ranking, and each player's songs in their own order
export function sumUp(room){
  const s=room.state,{meta,players}=s,rank=rankMix(meta,players,s.lots,s.votes),t=tableOf(meta,s.lots),songs=Object.fromEntries(t.order.map(u=>{const v=valuesOf(u,t.won,players,meta);return[u,rank.l.find(x=>x.uid===u).songs.map(x=>v.find(y=>y.r===x.r)).filter(Boolean)]}));
  return{rank,order:t.order,songs,djs:djsOf(t.order.map(u=>({uid:u,me:{uid:u,list:players[u]?.list},l:songs[u],left:t.money[u]})))}}
export const why=rank=>{const a=rank.l[0],b=rank.l[1],n=a.total.toFixed(1);return rank.by==="votes"?`${a.votes} ${a.votes===1?"vote":"votes"} for the best playlist`:rank.by==="money"?"A dead heat, so the money left over decided":rank.vote?`Tied on votes, so the points decided: ${n}`:b?`${n} points to ${b.total.toFixed(1)}`:`${n} points`};

const once=(ui,k,at,now,f)=>{if(now>=at&&!ui.said.has(k)){ui.said.add(k);if(now<at+900)f()}};
const page=(cls,...k)=>h("section.block.pl.face"+cls,{...tone("#100d1c"),style:`${tone("#100d1c").style};--t:${-(Date.now()%60000)}ms`},wave(calm()),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap.duel-in",{},...k));
const info=(meta,x)=>list(meta.qs)[x.r]||{s:x.s};

// ---- the countdown: step by step from everyone's weakest song to their best. Whoever has fewer songs comes in later, so the best ones land together.
export function countScreen(room,later,{ui,music,tapFor}){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),order=t.order,vote=byVotes(meta),{songs}=sumUp(room),n=Math.max(1,...order.map(u=>songs[u].length)),C=countOf(n),now=room.now()-meta.roundAt,host=room.isHost(),f=u=>meta.final[u]||{},val=(u,p)=>+Object.values(f(u).vals||{})[p]||0;
  ui.said??=new Set();
  // stage: -1 the title, 0 to n-1 the songs, n the bonuses. p: the place that's landing, 0 is the best song.
  const stageOf=x=>x<C.lead?-1:x>=C.sumAt?n:Math.min(n-1,[...Array(n).keys()].filter(i=>x>=C.at(i)).length-1),stage=stageOf(now),sum=stage===n,p=n-1-stage,last=p===0;
  const next=()=>{if(ui.closing)return;ui.closing=true;room.put({"meta/phase":vote?"pick":"crown","meta/roundAt":room.now()}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500))};
  const id=setInterval(()=>{const x=room.now()-meta.roundAt;if(x>=C.len){if(host||x>C.len+2500)next()}else if(stageOf(x)!==stage){clearInterval(id);room.redraw()}},40);later(id);
  // Music: the priciest song on the way, then the best song of the night
  const every=order.flatMap(u=>songs[u].map((x,i)=>({...x,v:val(u,i)}))),star=every.slice().sort((a,b)=>b.c-a.c)[0],best=every.slice().sort((a,b)=>b.v-a.v)[0],play=last||sum?best:star;if(play)music(room,"count"+play.s,play.s,meta.roundAt+(play===star?0:C.at(n-1)));
  if(stage<0)once(ui,"title",0,now,()=>sfx.drum());else if(sum)once(ui,"sum",C.sumAt,now,()=>sfx.combo());else once(ui,"in"+stage,C.at(stage),now,()=>last?sfx.slam(1):sfx.deal(stage%4));
  const soFar=u=>sum?f(u).total:songs[u].reduce((a,_,i)=>a+(stage>=0&&i>=p?val(u,i):0),0);
  const skip=host&&h("button",{"data-quiet":"",onclick:()=>room.put(vote?{"meta/phase":"pick","meta/roundAt":room.now()}:{"meta/phase":"done"}).catch(()=>{})},vote?"Skip to the vote":"Skip to the results");
  const card=(u,x,o)=>songCard(info(meta,x),{love:x.love,...o}),score=h("div.duel-score",{style:`--k:${order.length}`},order.map(u=>h("div",{style:colorOf(s,u)},h("b",{},players[u]?.name),!vote&&h("strong",{},(soFar(u)||0).toFixed(1)),h("span.so-far",{"aria-hidden":"true"},songs[u].map((x,i)=>i>p||sum?card(u,x,{mini:true}):h("i"+(i===p?".now":""))).reverse()))));
  if(stage<0)return page(".intro",h("div.duel-title",{style:`--late:${-now}ms`},h("h1",{},"Countdown"),h("p.lead",{},"From everyone's weakest song to their best."),h("div.duel-names",{},order.map(u=>h("span.q-in",{style:colorOf(s,u)},players[u]?.name)))),h("div.act",{},tapFor(room),skip));
  if(sum)return page(".addup",score,h("div.duel-row",{style:`--k:${order.length};--late:${C.sumAt-now}ms`},order.map((u,i)=>{const got=list(f(u).got).map(x=>Object.values(x)),g=meta.goals?.[u],cards=(list(f(u).rows).map(x=>Object.values(x)).find(([t])=>t==="Special cards")||[])[1];
      return h("div.duel-sum",{style:`${colorOf(s,u)};--i:${i}`},h("h2",{},players[u]?.name),h("ul",{},cards?h("li",{},h("span",{},"Special cards"),h("b",{},(cards>0?"+":"")+cards)):null,meta.cfg?.bonus!==false&&got.map(([t,x])=>h("li",{},h("span",{},t),h("b",{},"+"+x))),!cards&&!got.length&&h("li",{},"Only the songs")),g&&h("p.goal"+(f(u).goal?".on":""),{},h("span",{},goalSays(g)),h("b",{},f(u).goal?`+${(list(f(u).rows).map(x=>Object.values(x)).find(([t])=>t==="Secret goal")||[])[1]}`:"Missed")))})),h("div.act",{},tapFor(room),skip));
  const top=last?best:null;
  return page(last?".finish":"",score,h("div.duel-row",{style:`--k:${order.length};--late:${C.at(stage)-now}ms;--hit:350ms`},order.map((u,i)=>{const x=songs[u][p];
      return h("div.duel-side"+(top&&x&&x.r===top.r?".wins-it":""),{style:`${colorOf(s,u)};--i:${i};--from:${order.length===2?(i?1:-1):0}`},x?card(u,x,{big:last}):h("div.sc-none",{},songs[u].length===1?"One song only":`Only ${songs[u].length} songs`),h("div.duel-val",{},x?`+${val(u,p).toFixed(1)}`:"–"))})),
    h("p.duel-say",{role:"status"},h("span",{},last?(order.length===2?"Their best songs":"Everyone's best song"):`Number ${p+1}`)),h("div.act",{},tapFor(room),skip))}

// ---- three or more players: one tap for the best playlist
export function pickScreen(room,later,{ui,tapFor}){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),mine=s.votes?.[me],voters=t.order.filter(u=>players[u]?.online),given=voters.filter(u=>s.votes?.[u]).length,bar=h("i");
  if(ui.picking!==meta.seed){ui.picking=meta.seed;sfx.turn()}
  const tick=()=>{const left=meta.roundAt+M.pick-room.now(),all=voters.length>0&&voters.every(u=>room.state.votes?.[u]);bar.style.width=Math.max(0,100*left/M.pick)+"%";if(inIt&&!mine)clock("best",left,M.pick);
    if((left<0||all)&&!ui.closing&&(room.isHost()||left<-2500)){ui.closing=true;setTimeout(()=>room.put({"meta/phase":"crown","meta/roundAt":room.now()}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500)),all?500:0)}};tick();later(setInterval(tick,100));
  return page(".picking",h("div.pl-top",{},h("h1",{},"Best playlist?"),h("p.lead",{role:"status"},!inIt?`The players are deciding. ${given} of ${voters.length} have picked.`:mine?`You picked ${players[mine]?.name}. ${given} of ${voters.length} have picked.`:"Tap your favorite. The most picks wins, and points break a tie.")),h("div.time",{},bar),
    h("div.pick-sets",{},t.order.map(u=>{const own=u===me,l=finalSet(meta,t,u),name=players[u]?.name||"?";return h("button.pick-set"+(mine===u?".on":""),{"data-quiet":"",style:colorOf(s,u),disabled:!inIt||own||!!mine,"aria-pressed":String(mine===u),"aria-label":own?`${name}, your own playlist`:`Pick ${name}`,onclick:()=>{sfx.heart();room.put({[`votes/${me}`]:u}).catch(()=>{})}},
      h("b",{},name,h("small",{},own?"Yours":mine===u?"★ Your pick":"")),h("span.pick-cards",{},l.map(x=>songCard(info(meta,x),{mini:true}))))})),h("div.act",{},tapFor(room)))}

// ---- the winner
export function crownScreen(room,later,{ui,music,tapFor}){
  const s=room.state,{meta}=s,{rank,songs,djs}=sumUp(room),top=rank.l[0],l=songs[top.uid],now=room.now()-meta.roundAt,best=l[0];ui.said??=new Set();
  if(best)music(room,"crown",best.s,meta.roundAt);once(ui,"crown",450,Math.max(now,450),()=>setTimeout(()=>{top.uid===room.uid?(sfx.win(),confetti()):sfx.ruled()},Math.max(0,450-now)));
  const finish=()=>room.put({"meta/phase":"done"}).catch(()=>{}),id=setInterval(()=>{const x=room.now()-meta.roundAt;if(x>=M.crown&&(room.isHost()||x>M.crown+2500)){clearInterval(id);finish()}},100);later(id);
  return h("section.block.pl.face.crown",{...tone(seatColor({uid:top.uid,...top.p})),style:`${tone(seatColor({uid:top.uid,...top.p})).style};--late:${-now}ms;--t:${-(Date.now()%60000)}ms`},h("i.crown-rays",{"aria-hidden":"true"}),wave(calm()),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap.duel-in",{},
    h("div.crown-fan",{"aria-hidden":"true",style:`--n:${l.length}`},l.map((x,i)=>h("div",{style:`--i:${i-(l.length-1)/2};--j:${i}`},songCard(info(meta,x),{mini:true,love:x.love})))),h("h1",{style:`--fit:${Math.min(1,9/top.p.name.length).toFixed(2)}`},top.p.name),h("p.lead",{role:"status"},why(rank)),h("p.kick",{},djs[top.uid][0]),h("div.act",{},tapFor(room),room.isHost()&&h("button",{"data-quiet":"",onclick:finish},"Skip to the results"))))}
