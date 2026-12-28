// The rules of the playlist draft: money, who won which song, and the formula. No screens here.
import {DB,avg,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";
import {fam,hatedBy,poolOf,sid,songOf,tenOf} from "./quiz.js";

export const CASH=100;
// Milliseconds. drop: the record falls in. crack: it's sold and breaks open. show: the song is out.
export const M={drop:3600,first:14000,next:6000,settle:1300,crack:1700,show:7600,big:9600,none:5600,each:11000,vote:60000};

// One song for each show. There are a few spares, so nobody ends up with an empty playlist.
export function buildMix(players,cfg,seed){
  const r=rng(seed),shows=new Map();for(const s of shuffle(poolOf(players,cfg),r))if(!shows.has(fam(s)))shows.set(fam(s),s);
  const all=shuffle([...shows.values()],r).map(s=>({s:sid(s)})),n=players.length*cfg.each;return{qs:all.slice(0,n),spare:all.slice(n,n+players.length)}}

export function lotOf(meta,lots,r){
  const l=lots?.[r]||{},bids=list(l.bids).slice(0,l.sold?+l.sold.n||0:999),top=bids.at(-1);
  return{bids,uid:top?.uid,c:top?.c||0,out:Object.keys(l.out||{}),sold:l.sold,ends:top?top.at+M.next:meta.roundAt+M.first}}
// Who has what so far. Every screen works this out from the bids, so they always agree.
export function tableOf(meta,lots){
  const order=list(meta.order),qs=list(meta.qs),money=Object.fromEntries(order.map(u=>[u,CASH])),won=Object.fromEntries(order.map(u=>[u,[]])),unsold=[];
  qs.forEach((q,r)=>{const l=lotOf(meta,lots,r);if(!l.sold)return;if(l.uid&&won[l.uid]){money[l.uid]-=l.c;won[l.uid].push({s:q.s,c:l.c,r})}else unsold.push({s:q.s,c:0,r})});
  const over=meta.phase!=="play",free=[...unsold,...list(meta.spare).map(x=>({s:x.s,c:0,r:99}))];
  if(over)for(const u of order)if(!won[u].length&&free.length)won[u].push({...free.shift(),free:true});
  return{order,money,won,unsold}}
// Players who could still outbid
export const rivals=(lot,money,here)=>here.filter(u=>u!==lot.uid&&!lot.out.includes(u)&&money[u]>lot.c);

// How big an entrance a song gets
export function kindOf(song,players,uid){
  const all=Object.values(players),tens=tenOf(all,song.id);
  if(tens.length)return{kind:"ten",by:tens};
  if(song.lb?.includes("hated")||hatedBy(uid?[players[uid]]:all,song.id).length)return{kind:"rust",by:hatedBy(uid?[players[uid]]:all,song.id)};
  return{kind:song.lb?.includes("iconic")?"icon":""}}

// ---- the formula
let ranks=null,from=null;
// 0 to 10: how loved a song is next to all the others. Songs without much evidence land in the middle.
export function quality(s){if(from!==DB.songs){from=DB.songs;ranks=DB.songs.map(x=>x.love).sort((a,b)=>a-b)}
  let lo=0,hi=0;for(const x of ranks){if(x<s.love)lo++;if(x<=s.love)hi++}return 10*(lo+hi)/2/ranks.length}
// What someone thinks of a song: their rating of it, or of its show if they haven't rated the song.
export const opinion=(p,s,taste)=>(p.list&&taste?.[p.list]?.[sid(s)])||p.rates?.[sid(s)]||(p.list&&ratingOf(p.list,s.id))||null;
export const LENGTH=[0,18,23,27,30,32,34,35,36,37];
export const tune={quality:4,own:25,room:15,bad:4.5,minus:3,flow:8,finds:9,cheap:12,good:6.5};
const mid=x=>x??6,liked=x=>Math.min(1,Math.max(0,(x-4)/6)); // a 4 or lower is worth nothing, a 10 everything
export function scoreMix(uid,won,players,order,taste){
  const mine=won[uid]||[],songs=mine.map(x=>songOf(x.s)).filter(Boolean),others=order.filter(u=>u!==uid);if(!songs.length)return{rows:[],total:0};
  const each=songs.map((s,i)=>{const q=quality(s),own=mid(opinion(players[uid],s,taste)),heard=others.map(u=>opinion(players[u],s,taste)).filter(Boolean),room=heard.length?avg(heard):6;return{s,c:mine[i].c,free:mine[i].free,q,own,room,all:.33*q+.39*own+.28*room}});
  const good=each.filter(x=>x.all>=tune.bad).length,bad=each.length-good,r1=x=>Math.round(x*10)/10;
  // Flow: how many of the songs share an artist, a genre or an era. One song alone has none.
  const share=f=>{const m=new Map();for(const x of each)for(const k of new Set(f(x.s)))m.set(k,(m.get(k)||0)+1);return Math.max(0,...m.values())},g=share(s=>DB.anime[s.id].g),a=share(s=>[s.by]),y=share(s=>[Math.floor((DB.anime[s.id].y||0)/5)]);
  const flow=each.length<2?0:Math.min(tune.flow,Math.max(0,g-1)*1.1+Math.max(0,a-1)*3+Math.max(0,y-1)*.8);
  const finds=Math.min(tune.finds,each.reduce((s,x)=>s+(!x.free&&x.q>=tune.good&&x.c<=tune.cheap?3:0)+(others.some(u=>players[u].list&&ratingOf(players[u].list,x.s.id)===10)&&players[uid].list!==undefined&&ratingOf(players[uid].list,x.s.id)!==10?3:0),0));
  const rows=[["Song quality",r1(avg(each.map(x=>x.q))*tune.quality)],["Your own taste",r1(avg(each.map(x=>liked(x.own)))*tune.own)],["The room's taste",r1(avg(each.map(x=>liked(x.room)))*tune.room)],["Length",LENGTH[Math.min(9,good)]-bad*tune.minus],["Flow",r1(flow)],["Finds",finds]];
  return{rows,total:r1(rows.reduce((s,x)=>s+x[1],0))}}
export const scoreAll=(meta,players,lots,taste)=>{const t=tableOf({...meta,phase:"done"},lots);return Object.fromEntries(t.order.map(u=>[u,scoreMix(u,t.won,players,t.order,taste)]))};
// Votes first, then the formula, then money left.
export function rankMix(meta,players,lots,votes){
  const t=tableOf(meta,lots),final=meta.final||{},count=u=>t.order.filter(v=>votes?.[v]===u&&v!==u).length,vote=t.order.length>2;
  const l=t.order.map(u=>({uid:u,p:players[u]||{name:"?"},songs:t.won[u],left:t.money[u],votes:vote?count(u):0,total:final[u]?.total||0,rows:list(final[u]?.rows).map(x=>Object.values(x))})).sort((a,b)=>b.votes-a.votes||b.total-a.total||b.left-a.left||(a.uid<b.uid?-1:1));
  const cast=t.order.filter(v=>votes?.[v]&&votes[v]!==v&&t.order.includes(votes[v])).map(v=>votes[v]);
  return{l,cast,tied:vote&&l[1]&&l[0].votes===l[1].votes,vote}}
export function mixMoments(meta,players,lots){
  const t=tableOf(meta,lots),all=t.order.flatMap(u=>t.won[u].filter(x=>!x.free).map(x=>({...x,u,song:songOf(x.s)}))),name=u=>players[u]?.name,out=[],top=all.slice().sort((a,b)=>b.c-a.c)[0],deal=all.filter(x=>x.c<=10).sort((a,b)=>quality(b.song)-quality(a.song))[0],worst=all.filter(x=>x.c>=10).sort((a,b)=>quality(a.song)-quality(b.song))[0],gone=t.unsold.map(x=>songOf(x.s)).sort((a,b)=>quality(b)-quality(a))[0];
  if(top)out.push(["Biggest splurge",`${name(top.u)} paid $${top.c} for ${top.song.n}.`]);
  if(deal&&quality(deal.song)>=6)out.push(["Best bargain",`${name(deal.u)} got ${deal.song.n} for $${deal.c}.`]);
  if(worst&&worst!==top&&quality(worst.song)<=4)out.push(["Buyer's remorse",`${name(worst.u)} paid $${worst.c} for ${worst.song.n}.`]);
  if(gone)out.push(["Nobody took it",`${gone.n} from ${DB.anime[gone.id].t}.`]);return out}
