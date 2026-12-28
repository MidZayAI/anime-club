// The end of a playlist draft: the face-off, song against song in the order everyone chose, then the pick for the best playlist (three or more players) and the winner.
// Every screen works out where it is from meta/roundAt, so a refresh lands in the same place.
import {h,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {wave} from "./clips.js";
import {songOf} from "./quiz.js";
import {djsOf,goalSays} from "./bonus.js";
import {songCard} from "./songcard.js";
import {M,byVotes,duelOf,duels,finalSet,rankMix,tableOf,valuesOf} from "./mix.js";

export const colorOf=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
// The ranking, and each player's songs in their own order
export function sumUp(room){
  const s=room.state,{meta,players}=s,rank=rankMix(meta,players,s.lots,s.votes),t=tableOf(meta,s.lots),songs=Object.fromEntries(t.order.map(u=>{const v=valuesOf(u,t.won,players,meta);return[u,rank.l.find(x=>x.uid===u).songs.map(x=>v.find(y=>y.r===x.r)).filter(Boolean)]}));
  return{rank,order:t.order,songs,djs:djsOf(t.order.map(u=>({uid:u,me:{uid:u,list:players[u]?.list},l:songs[u],left:t.money[u]})))}}
export const why=rank=>{const a=rank.l[0],b=rank.l[1],n=a.total.toFixed(1);return rank.by==="votes"?`${a.votes} ${a.votes===1?"vote":"votes"} for the best playlist`:rank.by==="money"?"A dead heat, so the money left over decided":rank.vote?`Tied on votes, so the points decided: ${n}`:b?`${n} points to ${b.total.toFixed(1)}`:`${n} points`};

const once=(ui,k,at,now,f)=>{if(now>=at&&!ui.said.has(k)){ui.said.add(k);if(now<at+900)f()}};
const page=(cls,...k)=>h("section.block.pl.face"+cls,{...tone("#100d1c"),style:`${tone("#100d1c").style};--t:${-(Date.now()%60000)}ms`},wave(calm()),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap.duel-in",{},...k));
const info=(meta,x)=>list(meta.qs)[x.r]||{s:x.s};

// ---- song against song
export function duelScreen(room,later,{ui,music,quiet,tapFor}){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),order=t.order,vote=byVotes(meta),sets=Object.fromEntries(order.map(u=>[u,finalSet(meta,t,u)])),wins=duels(order,meta.final),D=duelOf(meta,wins.length),now=room.now()-meta.roundAt,host=room.isHost(),val=(u,i)=>Object.values(meta.final[u]?.vals||{})[i];
  ui.said??=new Set();const begin=i=>D.lead+i*D.per,sumAt=begin(wins.length);
  // stage: -1 the title, then two for each round (before and after the hit), then the bonuses
  const stageOf=x=>x<D.lead?-1:x>=sumAt?wins.length*2:Math.floor((x-D.lead)/D.per)*2+((x-D.lead)%D.per>=D.hit?1:0),stage=stageOf(now),i=Math.min(wins.length-1,stage>>1),hit=stage%2===1,sum=stage===wins.length*2;
  const next=()=>{if(ui.closing)return;ui.closing=true;room.put({"meta/phase":vote?"pick":"crown","meta/roundAt":room.now()}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500))};
  const id=setInterval(()=>{const x=room.now()-meta.roundAt;if(x>=D.len){if(host||x>D.len+2500)next()}else if(stageOf(x)!==stage){clearInterval(id);room.redraw()}},40);later(id);
  // Music: the priciest song under the title, then whichever song takes the round
  const star=order.flatMap(u=>sets[u]).sort((a,b)=>b.c-a.c)[0],at=k=>{const u=wins[k]||order.find(u=>sets[u][k]);return sets[u]?.[k]};
  const k=sum?wins.length-1:hit?i:i-1,x=stage<0||k<0?star:at(k);if(x)music(room,"duel"+(stage<0||k<0?"s":k),x.s,meta.roundAt+(stage<0||k<0?0:begin(k)+D.hit));
  if(stage<0)once(ui,"title",0,now,()=>sfx.drum());else if(sum)once(ui,"sum",sumAt,now,()=>sfx.combo());else{once(ui,"in"+i,begin(i),now,()=>{sfx.deal(0);setTimeout(()=>sfx.deal(3),90)});if(hit)once(ui,"hit"+i,begin(i)+D.hit,now,()=>wins[i]?(sfx.slam(i===wins.length-1?1:0),wins[i]===room.uid&&setTimeout(()=>sfx.buy(8),180)):sfx.hold())}
  const done=sum?wins.length:hit?i+1:Math.max(0,i),won=u=>wins.slice(0,done).filter(w=>w===u).length,f=u=>meta.final[u]||{},soFar=u=>sum?f(u).total:Object.values(f(u).vals||{}).slice(0,done).reduce((a,b)=>a+b,0)+won(u);
  const skip=host&&h("button",{"data-quiet":"",onclick:()=>room.put(vote?{"meta/phase":"pick","meta/roundAt":room.now()}:{"meta/phase":"done"}).catch(()=>{})},vote?"Skip to the vote":"Skip to the results");
  const score=h("div.duel-score",{style:`--k:${order.length}`},order.map(u=>h("div",{style:colorOf(s,u)},h("b",{},players[u]?.name),h("span.wins",{role:"img","aria-label":`${won(u)} rounds won`},wins.map((w,j)=>h("i"+(j<done&&w===u?".on":"")+(j===done-1&&w===u&&hit?".new":"")))),!vote&&h("strong",{},soFar(u).toFixed(1)))));
  if(stage<0)return page(".intro",h("div.duel-title",{style:`--late:${-now}ms`},h("h1",{},"Face-off"),h("p.lead",{},`Song by song. The better one takes the point.`),h("div.duel-names",{},order.map(u=>h("span.q-in",{style:colorOf(s,u)},players[u]?.name)))),h("div.act",{},tapFor(room),skip));
  if(sum)return page(".addup",score,h("div.duel-row",{style:`--k:${order.length};--late:${sumAt-now}ms`},order.map((u,n)=>{const got=list(f(u).got).map(x=>Object.values(x)),g=meta.goals?.[u];
      return h("div.duel-sum",{style:`${colorOf(s,u)};--i:${n}`},h("h2",{},players[u]?.name),meta.cfg?.bonus!==false&&(got.length?h("ul",{},got.map(([t,p])=>h("li",{},h("span",{},t),h("b",{},"+"+p)))):h("p",{},"No bonuses")),g&&h("p.goal"+(f(u).goal?".on":""),{},h("span",{},goalSays(g)),h("b",{},f(u).goal?"+3":"Missed")))})),h("div.act",{},tapFor(room),skip));
  return page(hit?".hit":"",score,h("div.duel-row"+(hit?".hit":""),{style:`--k:${order.length};--late:${begin(i)-now}ms;--hit:${D.hit}ms`},order.map((u,n)=>{const x=sets[u][i],v=val(u,i);
      return h("div.duel-side"+(hit?(wins[i]===u?".wins-it":wins[i]?".lost":".tied"):""),{style:`${colorOf(s,u)};--i:${n};--from:${order.length===2?(n?1:-1):0}`},x?songCard(info(meta,x)):h("div.sc-none",{},"No song left"),h("div.duel-val",{},v!=null?v.toFixed(1):"–",hit&&wins[i]===u&&h("em",{},"+1")))}),order.length===2&&h("b.duel-vs",{"aria-hidden":"true"},hit&&!wins[i]?"Tie":"vs")),
    h("p.duel-say",{role:"status"},h("b",{},`Round ${i+1} of ${wins.length}`),hit&&h("span",{},wins[i]?`${songOf(at(i).s).n} takes it for ${players[wins[i]]?.name}`:"A tie. Nobody gets the point.")),h("div.act",{},tapFor(room),skip))}

// ---- three or more players: one tap for the best playlist
export function pickScreen(room,later,{ui,tapFor}){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),mine=s.votes?.[me],voters=t.order.filter(u=>players[u]?.online),given=voters.filter(u=>s.votes?.[u]).length,bar=h("i");
  if(ui.picking!==meta.seed){ui.picking=meta.seed;sfx.turn()}
  const tick=()=>{const left=meta.roundAt+M.pick-room.now(),all=voters.length>0&&voters.every(u=>room.state.votes?.[u]);bar.style.width=Math.max(0,100*left/M.pick)+"%";
    if((left<0||all)&&!ui.closing&&(room.isHost()||left<-2500)){ui.closing=true;setTimeout(()=>room.put({"meta/phase":"crown","meta/roundAt":room.now()}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500)),all?500:0)}};tick();later(setInterval(tick,150));
  return page(".picking",h("div.pl-top",{},h("h1",{},"Best playlist?"),h("p.lead",{role:"status"},!inIt?`The players are deciding. ${given} of ${voters.length} have picked.`:mine?`You picked ${players[mine]?.name}. ${given} of ${voters.length} have picked.`:"Tap your favorite. The most picks wins, and points break a tie.")),h("div.time",{},bar),
    h("div.pick-sets",{},t.order.map(u=>{const own=u===me,l=finalSet(meta,t,u),name=players[u]?.name||"?";return h("button.pick-set"+(mine===u?".on":""),{"data-quiet":"",style:colorOf(s,u),disabled:!inIt||own||!!mine,"aria-pressed":String(mine===u),"aria-label":own?`${name}, your own playlist`:`Pick ${name}`,onclick:()=>{sfx.heart();room.put({[`votes/${me}`]:u}).catch(()=>{})}},
      h("b",{},name,h("small",{},own?"Yours":mine===u?"★ Your pick":"")),h("span.pick-cards",{},l.map(x=>songCard(info(meta,x),{mini:true}))))})),h("div.act",{},tapFor(room)))}

// ---- the winner
export function crownScreen(room,later,{ui,music,tapFor}){
  const s=room.state,{meta}=s,{rank,songs,djs}=sumUp(room),top=rank.l[0],l=songs[top.uid],now=room.now()-meta.roundAt,best=l.slice().sort((a,b)=>b.base-a.base)[0];ui.said??=new Set();
  if(best)music(room,"crown",best.s,meta.roundAt);once(ui,"crown",450,Math.max(now,450),()=>setTimeout(()=>{top.uid===room.uid?(sfx.win(),confetti()):sfx.ruled()},Math.max(0,450-now)));
  const finish=()=>room.put({"meta/phase":"done"}).catch(()=>{}),id=setInterval(()=>{const x=room.now()-meta.roundAt;if(x>=M.crown&&(room.isHost()||x>M.crown+2500)){clearInterval(id);finish()}},100);later(id);
  return h("section.block.pl.face.crown",{...tone(seatColor({uid:top.uid,...top.p})),style:`${tone(seatColor({uid:top.uid,...top.p})).style};--late:${-now}ms;--t:${-(Date.now()%60000)}ms`},h("i.crown-rays",{"aria-hidden":"true"}),wave(calm()),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap.duel-in",{},
    h("div.crown-fan",{"aria-hidden":"true",style:`--n:${l.length}`},l.map((x,i)=>h("div",{style:`--i:${i-(l.length-1)/2};--j:${i}`},songCard(info(meta,x),{mini:true})))),h("h1",{style:`--fit:${Math.min(1,9/top.p.name.length).toFixed(2)}`},top.p.name),h("p.lead",{role:"status"},why(rank)),h("p.kick",{},djs[top.uid][0]),h("div.act",{},tapFor(room),room.isHost()&&h("button",{"data-quiet":"",onclick:finish},"Skip to the results"))))}
