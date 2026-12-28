// The end of a playlist draft, told as slides with music. wrapped.js plays them, this file says what's on them.
import {DB,h,paint} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {confetti} from "./motion.js";
import {songOf} from "./quiz.js";
import {djsOf,goalSays} from "./bonus.js";
import {CASH,mixMoments,rankMix,tableOf,valuesOf} from "./mix.js";
import {d,typeOf} from "./wrapped.js";

const art=s=>DB.anime[s.id].l||DB.anime[s.id].c,face=s=>h("img",{src:art(s),alt:""}),GAP={rate:620,goal:1500,dj:1500};
export const colorOf=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
// Everything the slides and the result page need: the ranking, and each player's songs in their own order
export function sumUp(room){
  const s=room.state,{meta,players}=s,rank=rankMix(meta,players,s.lots,s.votes,s.answers),t=tableOf(meta,s.lots),songs=Object.fromEntries(t.order.map(u=>{const v=valuesOf(u,t.won,players,meta);return[u,rank.l.find(x=>x.uid===u).songs.map(x=>v.find(y=>y.r===x.r)).filter(Boolean)]}));
  return{rank,order:t.order,songs,djs:djsOf(t.order.map(u=>({uid:u,me:{uid:u,list:players[u]?.list},l:songs[u],left:t.money[u]})))}}
export const won=(x,vote)=>vote&&x.votes?`${x.votes} ${x.votes===1?"vote":"votes"}`:`${x.total.toFixed(1)} points`;
export const why=(rank)=>{const a=rank.l[0];return rank.by==="votes"?`${a.votes} ${a.votes===1?"vote":"votes"} for the best playlist.`:rank.by==="ratings"?`Tied on votes, so the ratings decided: ${a.mean.toFixed(1)} out of 10.`:rank.by==="money"?"A dead heat, so the money left over decided.":rank.vote?`Tied on votes and ratings, so the points decided: ${a.total.toFixed(1)}.`:`${a.total.toFixed(1)} points for the best playlist.`};

export function slidesFor(room){
  const s=room.state,{meta,players}=s,all=sumUp(room),{rank,order,songs}=all,qs=list(meta.qs),sold=order.flatMap(u=>songs[u]),at=x=>Math.max(0,qs.findIndex(q=>q.s===x?.s)),first=u=>at(songs[u]?.[0]),facts=mixMoments(meta,players,s.lots).slice(0,3),marked=rank.l.filter(x=>x.marks.length).sort((a,b)=>a.mean-b.mean),goals=meta.goals?order.filter(u=>meta.goals[u]):[],n=order.length;
  const spent=order.reduce((x,u)=>x+CASH-rank.l.find(y=>y.uid===u).left,0),l=[{k:"mixopen",len:5200,song:first(order[0]),hue:"#ff4d5e",spent,sold}];
  if(facts.length)l.push({k:"money",len:2400+facts.length*2100,song:at({s:facts[0][2]}),hue:"#00d68f",facts});
  if(marked.length){const chips=marked.reduce((x,y)=>x+y.marks.length+1,0);l.push({k:"marks",len:3600+chips*GAP.rate,song:first(marked.at(-1).uid),hue:"#8b5cff",marked})}
  if(goals.length)l.push({k:"goals",len:3400+goals.length*GAP.goal,song:first(goals.at(-1)),hue:"#ff9be0",goals});
  l.push({k:"djs",len:4200+n*GAP.dj,song:first(rank.l.at(-1).uid),hue:"#1d1a8c"});
  l.push({k:"mixwin",len:1800+n*1700+6000,song:first(rank.l[0].uid),hue:"#ffd60a"});
  let t=0;for(const x of l){x.at=t;t+=x.len}return{l,end:t,qs,table:rank.l,...all}}

export function drawSlide(S,x,room){
  const s=room.state,{meta,players}=s,name=u=>players[u]?.name||"?",col=u=>colorOf(s,u),n=S.order.length;
  if(x.k==="mixopen"){const c=[...new Set(x.sold.map(y=>y.song))];return h("div.st.st-open",{},[0,1,2].map(r=>h("div.st-reel"+(r%2?".back":""),{"aria-hidden":"true"},h("div",{},[...c,...c,...c].slice(r*2).concat(c).map(face)))),h("div.st-mid",{},h("p.in-up",d(.3),`${n} playlists`),h("h1.in-big.sum",d(.7),`$${x.spent}`),h("p.in-up",d(1.3),"well spent?")))}
  if(x.k==="money")return h("div.st.st-room",{style:`--n:${x.facts.length}`},h("h1.in-up",d(.2),"The money"),h("div.st-facts",{},x.facts.map(([t,v,id],i)=>h("div.st-fact.in-up",d(1+i*2),face(songOf(id)),h("div",{},h("span",{},t),h("b",{},v))))));
  if(x.k==="marks"){let i=0;return h("div.st.st-marks",{style:`--n:${n}`},h("h1.in-up",d(.2),"What you gave each other"),h("div.mk-rows",{},x.marked.map(r=>h("div.mk-row",{style:col(r.uid)},h("h2",{},name(r.uid)),h("div.mk-chips",{},r.marks.slice().sort((a,b)=>a-b).map(m=>h("span.in-pop",d(1.4+i++*GAP.rate/1000),m))),h("b.in-pop",d(1.4+i++*GAP.rate/1000),r.mean.toFixed(1))))))}
  if(x.k==="goals")return h("div.st.st-goals",{style:`--n:${n}`},h("h1.in-up",d(.2),"The secret goals"),h("div.mk-rows",{},x.goals.map((u,i)=>{const g=meta.goals[u],ok=!!meta.final?.[u]?.goal;return h("div.mk-row.in-up",{style:`${col(u)};--d:${1+i*GAP.goal/1000}s`},h("div",{},h("h2",{},name(u)),h("p",{},goalSays(g))),h("b.in-pop"+(ok?"":".no"),d(1.8+i*GAP.goal/1000),ok?"+3":"Missed"))})));
  if(x.k==="djs")return h("div.st.st-djs",{style:`--k:${Math.min(4,n)}`},h("h1.in-up",d(.2),"Behind the decks"),h("div.dj-cards",{},S.order.map((u,i)=>h("div.dj.in-up",{style:`${col(u)};--d:${1+i*GAP.dj/1000}s`},S.songs[u][0]&&face(S.songs[u][0].song),h("div",{},h("span",{},name(u)),h("h2",{},S.djs[u][0]),h("p",{},S.djs[u][1]),S.songs[u].length>1&&h("p.small",{},typeOf(S.songs[u].map(y=>y.song))))))));
  const l=S.rank.l;return h("div.st.st-win",{},h("p.kick.in-up",d(.2),"Best playlist"),h("div.st-podium",{},l.map((t,i)=>h("div"+(i?"":".first")+".in-up",{style:`${col(t.uid)};--d:${1.2+(n-1-i)*1.7+(i?0:1.1)}s`},h("span",{},i+1),h("h2",{},t.p.name),h("b",{},won(t,S.rank.vote))))),h("p.lead.in-up",d(1.2+(n-1)*1.7+2.2),why(S.rank)))}

export function beat({S,x,t,room,once}){
  const n=S.order.length;
  if(x.k==="mixopen")once(t,"in",650,()=>sfx.drum());
  else if(x.k==="money")x.facts.forEach((_,i)=>once(t,"f"+i,1050+i*2000,()=>sfx.flip(i%4)));
  else if(x.k==="marks"){let i=0;for(const r of x.marked){for(const m of r.marks)once(t,"m"+i,1400+i++*GAP.rate,()=>sfx.slot());once(t,"m"+i,1400+i++*GAP.rate,()=>r.mean>=7?sfx.shine(1):sfx.flip(1))}}
  else if(x.k==="goals")x.goals.forEach((u,i)=>once(t,"g"+i,1800+i*GAP.goal,()=>room.state.meta.final?.[u]?.goal?sfx.combo():sfx.flip(2)));
  else if(x.k==="djs")S.order.forEach((_,i)=>once(t,"d"+i,1050+i*GAP.dj,()=>sfx.flip(i%4)));
  else if(x.k==="mixwin"){for(let i=1;i<n;i++)once(t,"p"+i,1200+(i-1)*1700,()=>sfx.flip(i%4));once(t,"win",2300+(n-1)*1700,()=>S.rank.l[0].uid===room.uid?(sfx.win(),confetti()):sfx.ruled())}}
export const finale={make:slidesFor,draw:drawSlide,beat};
