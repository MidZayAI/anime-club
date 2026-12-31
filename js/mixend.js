// The end of a playlist draft: everyone's songs fight for points, and then the winner.
// Every screen works out where it is from meta/roundAt, so a refresh lands in the same place.
import {DB,h,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {stock,swap} from "./clips.js";
import {djsOf} from "./bonus.js";
import {artOf,songCard} from "./songcard.js";
import {songOf} from "./quiz.js";
import {KO,LAND,MOVES,WIN} from "./fight.js";
import {MOVE_COLOR,brawl} from "./brawl.js";
import {TWISTS} from "./twists.js";
import {DARK,opening} from "./openings.js";
import {M,fight,fightLen,rankMix} from "./mix.js";

export const colorOf=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
export function sumUp(room){
  const s=room.state,{meta,players}=s,rank=rankMix(meta,players,s.lots),songs=Object.fromEntries(rank.l.map(x=>[x.uid,x.songs]));
  return{rank,songs,djs:djsOf(rank.l.map(x=>({uid:x.uid,me:{uid:x.uid,list:players[x.uid]?.list},l:x.songs,left:x.left})))}}
export const why=rank=>{const [a,b]=rank.l;return b?`${a.total.toFixed(1)} points to ${b.total.toFixed(1)}${a.fight===1?"":", without winning the fight"}`:`${a.total.toFixed(1)} points`};
const once=(ui,k,f)=>{if(!ui.said.has(k)){ui.said.add(k);f()}},hidden={"aria-hidden":"true"};
const info=(meta,x)=>list(meta.qs)[x.r]||{s:x.s};
const advance=(room,ui,v)=>{if(ui.closing)return;ui.closing=true;room.put(v).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1200))};

// ---- the fight: one clash at a time on a canvas (js/brawl.js). Around it: everyone's points on top, and the two songs that are fighting below.
let made={};
function arena(room){
  const s=room.state,{meta,players}=s,f=fight(meta,players,s.lots),colors=f.teams.map(t=>seatColor({uid:t.uid,...players[t.uid]})),b=brawl(f,{colors,calm:calm(),art:x=>artOf(songOf(x.s).id)});
  // The song that's winning plays, from its best part. It changes on a knockout, under the boom. at: ms since the first clash began. Before the first knockout it's the better of the two that begin.
  // The same when two songs take each other out.
  const better=c=>[f.teams[c.a].songs[c.i],f.teams[c.b].songs[c.j]].sort((a,b)=>b.q-a.q)[0],songs=f.clashes.length?[{at:-f.intro,x:better(f.clashes[0])}]:[];
  for(const [n,c] of f.clashes.entries()){const l=b.tl.l.filter(x=>x.c===c),up=l.at(-1).on.findIndex(o=>o.to>0),ko=up>=0&&l.find(x=>x.k==="ko"&&x.hurt!==up);if(ko&&ko.on[up].s!==songs.at(-1).x)songs.push({at:ko.at+150,x:ko.on[up].s});if(up<0&&f.clashes[n+1])songs.push({at:l.at(-1).at+l.at(-1).len,x:better(f.clashes[n+1])})}
  songs.forEach((y,i)=>y.secs=((songs[i+1]?.at??b.tl.len+M.out)-y.at)/1000);
  // Every sound, and when it lands
  const cues=[];for(const x of b.tl.l){const add=(at,k,o={})=>cues.push({at,k,o:{n:x.n,...o}});
    if(x.k==="in")x.fresh.forEach((y,i)=>y&&add(x.at+x.len*.5,"in",{side:i}));
    if(x.k==="ko")add(x.at,x.last?"end":"ko",{side:x.hurt});
    if(x.k==="hit"){const k=x.h.k,m=k==="back"?"eerie":x.move,heavy=k!=="hit",o={side:x.hurt},cast=m==="chill"||m==="eerie"&&heavy;if(k==="heal"){add(x.at+x.len*.12,"mend",o);continue}
      if(k==="back")add(x.at,"breath",o);if(heavy&&k!=="miss")add(x.at+x.len*LAND*.05,cast||k==="crit"?"power":"leap",o);if(!cast)add(x.land-190,"whoosh",o);
      if(k==="miss"){add(x.land,"miss",o);continue}
      if(m==="chill")add(x.land-30,"ray",o);if(m==="sad"){add(x.land,"slash",o);if(heavy)add(x.land+80,"slash",{...o,n:x.n+1})}if(m==="eerie")add(x.land,"claw",o);add(x.land+(m==="sad"?25:0),heavy?"big":"hit",o)}}
  cues.sort((a,b)=>a.at-b.at);
  const own=t=>players[t.uid]?.name,base=t=>meta.final?.[t.uid]?.total-(f.points[f.teams.indexOf(t)]||0)||0;
  const chips=f.teams.map((t,i)=>{const pts=h("strong",{}),pips=t.songs.map(()=>h("i",{}));return{t,pts,pips,el:h("div.bw-p",{style:colorOf(s,t.uid)},h("b",{},own(t)),pts,h("span.bw-pips",hidden,pips),h("em",{},"Next"))}});
  const sides=[0,1].map(i=>{const name=h("b",{}),move=h("span",{}),bar=h("i",{}),lag=h("u",{});return{name,move,bar,lag,el:h("div.bw-s"+(i?".right":""),{},h("div.bw-n",{},name,move),h("div.bw-hp",{},lag,bar))}}),say=h("p.bw-say",{role:"status"});
  const el=h("div.bw",{},b.el,h("div.bw-top",{style:`--k:${f.teams.length}`},chips.map(c=>c.el)),say,h("div.bw-low",{},sides.map(x=>x.el)));
  const set=(e,k,v)=>{if(e[k]!==v)e[k]=v},css=(e,k,v)=>{if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v)};let last=null,next=0;
  // t: ms since the first clash began
  const draw=(t,loud=true)=>{b.frame(t);const over=t>=b.tl.len,x=b.tl.l.find(x=>t<x.at+x.len)||b.tl.l.at(-1);if(!x)return;const now=x.k==="hit"&&t<x.land;
    chips.forEach((c,i)=>{const at=x.on.find(o=>o.t===i),down=c.t.songs.filter((_,j)=>j<(at?at.j:downOf(b.tl.l,x,i))||at&&j===at.j&&at.to===0&&!now).length,won=over&&f.rank[0]===c.t.uid;
      set(c.pts,"textContent",(base(c.t)+x.pts[i]+(won?WIN:0)).toFixed(1));c.pips.forEach((p,j)=>set(p,"className",j<down?"off":""));c.el.classList.toggle("on",!!at&&!over);c.el.classList.toggle("next",x.c.wait===i&&!over);c.el.classList.toggle("out",down===c.t.songs.length);c.el.classList.toggle("won",won)});
    sides.forEach((p,i)=>{const o=x.on[i],song=songOf(o.s.s),v=100*(now?o.from:o.to)/o.s.max,hide=x.k==="in"&&x.fresh[i]&&t<x.at+x.len*.4;set(p.name,"textContent",song.n);set(p.move,"textContent",MOVES[o.s.move][0]);css(p.move,"--m",MOVE_COLOR[o.s.move]);css(p.el,"--c",colors[o.t]);css(p.bar,"width",v.toFixed(1)+"%");css(p.lag,"width",v.toFixed(1)+"%");p.bar.classList.toggle("low",v<30);p.el.classList.toggle("hide",hide||over&&i!==x.win)});
    set(say,"textContent",over?`${own(f.teams.find(t=>t.uid===f.rank[0]))} wins the fight. +${WIN}`:"");el.classList.toggle("done",over);
    if(!loud||last==null||t<last||t-last>400)next=cues.findIndex(c=>c.at>=t-30);else while(next>=0&&next<cues.length&&cues[next].at-260<=t){const c=cues[next++];sfx.fight(c.k,{...c.o,at:Math.max(0,c.at-t)/1000})}last=t};
  return{f,b,el,draw,songs}}
const downOf=(l,x,i)=>{for(const y of l.slice(0,x.n+1).reverse()){const o=y.on.find(o=>o.t===i);if(o)return o.j+(o.to===0?1:0)}return 0};

export function fightScreen(room,later,{ui,stream,tapFor}){
  const s=room.state,{meta,players}=s;if(made.k!==room.code+meta.seed)made={k:room.code+meta.seed,...arena(room)};
  const {f,el,draw,songs}=made,len=fightLen(f),host=room.isHost(),time=()=>room.now()-meta.roundAt,now=time(),blockOf=v=>Math.max(0,songs.findLastIndex(y=>y.at<=v-f.intro)),block=blockOf(now),k=f.teams.length;ui.said??=new Set();
  const id=setInterval(()=>{const v=time();if(v>=len){if(host||v>len+2500){clearInterval(id);advance(room,ui,{"meta/phase":"crown","meta/roundAt":room.now()})}}else if(blockOf(v)!==block||[f.intro-M.intro,f.intro].some(y=>now<y&&v>=y)){clearInterval(id);room.redraw()}},30);later(id);
  if(ui.stock!==made.k){ui.stock=made.k;stock(songs.slice(block).map(y=>({id:y.x.s,secs:y.secs})))}
  const song=songs[block];if(song)stream(room,"fight"+block+song.x.s,song.x.s,meta.roundAt+f.intro+song.at,swap);
  if(now>=f.intro-M.intro&&now<f.intro-M.intro+900)once(ui,"start",()=>sfx.fight("big"));
  if(f.bounty&&now<f.intro-M.intro){const t=f.teams[f.bounty.t],x=t.songs[f.bounty.i];const who=players[t.uid]?.name,all=f.teams.flatMap(t=>t.songs),cover=x=>DB.anime[songOf(x.s).id].l||DB.anime[songOf(x.s).id].c;
    return h("section.block.pl.tw.tw-splash.tw-bounty",tone(DARK),opening("bounty",{key:meta.seed+"bounty",name:TWISTS.bounty[0],say:`Knock out ${who}'s song for 10 extra points.`,since:time,x:{pics:all.map(cover),at:all.indexOf(x),cols:[seatColor({uid:t.uid,...players[t.uid]})]}}))}
  const pre=now-(f.intro-M.intro);if(now<f.intro)return h("section.block.pl.face.arena.ar-pre",{...tone("#17081c"),style:`${tone("#17081c").style};--late:${-pre}ms`},h("i.ent-grain",hidden),h("div.wrap.ar-in",{style:`--k:${k}`},h("h1.ar-t",{},"Fight!"),h("div.ar-teams",{},f.teams.map((t,i)=>h("div.ar-team",{style:`${colorOf(s,t.uid)};--i:${i}`},h("b",{},players[t.uid]?.name),h("div.ar-cards",{},t.songs.slice().reverse().map((x,j)=>h("span",{style:`--j:${j}`},songCard(info(meta,x),{mini:true,love:x.love}))))))),h("p.lead",{role:"status"},`${KO} points for every song you beat, ${WIN} for winning.`),tapFor(room)));
  const mine=made.run=(made.run||0)+1,go=()=>{if(mine!==made.run||!el.isConnected&&made.up)return;made.up=el.isConnected;draw(time()-f.intro);requestAnimationFrame(go)};made.up=false;requestAnimationFrame(go);
  return h("section.block.pl.face.arena.is-fight",{...tone("#0b0714"),style:tone("#0b0714").style},el,tapFor(room))}

// ---- the winner, in their color, with their songs
export function crownScreen(room,later,{ui,music,tapFor}){
  const s=room.state,{meta}=s,{rank,songs}=sumUp(room),top=rank.l[0],l=songs[top.uid],best=l[0],now=room.now()-meta.roundAt;ui.said??=new Set();if(ui.stock){ui.stock=null;stock()}
  if(best)music(room,"crown",best.s,meta.roundAt);once(ui,"crown",()=>{if(now<1500)setTimeout(()=>{top.uid===room.uid?(sfx.win(),confetti()):sfx.ruled()},Math.max(0,450-now))});
  const finish=()=>room.put({"meta/phase":"done"}).catch(()=>{}),id=setInterval(()=>{const x=room.now()-meta.roundAt;if(x>=M.crown&&(room.isHost()||x>M.crown+2500)){clearInterval(id);finish()}},100);later(id);
  return h("section.block.pl.face.crown",{...tone(seatColor({uid:top.uid,...top.p})),style:`${tone(seatColor({uid:top.uid,...top.p})).style};--late:${-now}ms;--t:${-(Date.now()%60000)}ms`},h("i.crown-rays",hidden),h("div.wrap.duel-in",{},
    h("h1",{style:`--fit:${Math.min(1,9/top.p.name.length).toFixed(2)}`},top.p.name),h("p.lead",{role:"status"},why(rank)),h("div.crown-fan",{...hidden,style:`--n:${l.length}`},l.map((x,i)=>h("div",{style:`--i:${i-(l.length-1)/2};--j:${i}`},songCard(info(meta,x),{mini:true,love:x.love})))),h("div.act",{},tapFor(room),room.isHost()&&h("button",{"data-quiet":"",onclick:finish},"Skip to the results"))))}
