// The rules of the playlist draft: which songs come up and how big their entrance is, money, who won which song, and the formula. No screens here.
import {DB,avg,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";
import {cardOf} from "./auction.js";
import {fam,poolOf,sid,songOf} from "./quiz.js";

export const CASH=100,VERSION=2; // VERSION goes up when a draft from before an update can't be finished
// Milliseconds. crack: it's sold and breaks open. show, big, none: the song is out. each: one playlist's turn at the end.
export const M={lead:1500,settle:900,crack:1300,show:4600,big:7600,none:3200,each:11000,vote:60000};
const PACE={relaxed:[15000,8000],normal:[10000,5000],fast:[7000,3500]};
export const pace=cfg=>{const [first,next]=PACE[cfg?.pace]||PACE.normal;return{first,next}};

/* Entrances: how long, and when the song hits. The song starts there and plays on until the next one.
   main: iconic and somebody's favorite. icon. ten: somebody's 10/10 or signature show. rust: hated. card: any other special card. */
export const ENTER={main:[9000,2700],icon:[7000,1200],ten:[6000,900],rust:[5000,700],card:[3000,0],"":[2000,0]};
export const isBig=q=>["main","icon","ten","rust"].includes(q.e);
export function enter(q,cfg){const [len,hit]=ENTER[q.e||(q.k?"card":"")];return cfg?.show==="off"?{len:1500,hit:0}:cfg?.show==="short"?isBig(q)?{len:3200,hit:Math.min(hit,500)}:{len:1800,hit:0}:{len,hit}}
// When the current song's bidding opens, and when its music starts
export const songAt=(meta,cfg)=>Math.min(meta.roundAt,(meta.startAt||meta.roundAt)+enter(list(meta.qs)[meta.round],cfg).hit);

// ---- special songs
// What a card is worth on top of the song. A glitched one keeps its number in q.x, and it's never below zero.
export const CARD={silver:["Silver",.5],gold:["Gold",1],prism:["Prismatic",2],glitch:["Glitched",0],shared:["Shared favorite",2],ten:["10/10",2],signature:["Signature",2],rust:["Hated",-2]};
export const STOLEN=3,GLITCH=[0,.5,1,1.5,2,3],CARD_MAX=6,FORGIVE=7; // a 7 from you means a hated song costs you nothing
const PLAIN={silver:.15,gold:.08,prism:.04,glitch:.09};
export function bonusOf(q,uid,players,taste){
  if(!q.k)return 0;if(q.k==="glitch")return Math.max(0,+q.x||0);if(q.k==="signature"&&players[uid]?.list!==q.o)return STOLEN;
  if(q.k==="rust"&&(opinion(uid,players[uid],songOf(q.s),taste)??0)>=FORGIVE)return 0;return CARD[q.k]?.[1]||0}

const listsOf=players=>[...new Set(players.map(p=>p.list).filter(Boolean))];
/* One song for each show, with a few spares so nobody ends up with an empty playlist. The host decides everything here, once.
   Every round: s song, e entrance, k card, by whose rating it is, n that rating, o whose signature show, x what a glitch is worth. */
export function buildMix(players,cfg,seed,taste){
  const r=rng(seed),lists=listsOf(players),names=Object.fromEntries(players.filter(p=>p.list).map(p=>[p.list,p.name])),g={lists,seed},say=l=>l.map(u=>names[u]||u);
  const all=shuffle(poolOf(players,cfg),r),n=players.length*cfg.each,used=new Set(),info=new Map();
  const rate=(u,s)=>Math.max(ratingOf(u,s.id)||0,taste?.[u]?.[sid(s)]||0);
  const about=s=>{const at=info.get(s);if(at)return at;const c=cardOf(g,s.id),low=lists.map(u=>[u,ratingOf(u,s.id)||0]).filter(x=>x[1]&&x[1]<=3).sort((a,b)=>a[1]-b[1]),tens=lists.filter(u=>rate(u,s)===10),fans=tens.length?tens:lists.filter(u=>rate(u,s)===9),sign=c.kind==="signature"?c.owner:"";
    const x={icon:!!s.lb?.includes("iconic"),fans,tens,sign,low,love:c.kind==="shared"};info.set(s,x);return x};
  const free=s=>!used.has(fam(s)),take=f=>{const s=all.find(s=>free(s)&&f(about(s),s));if(s)used.add(fam(s));return s};
  const row=(s,e)=>{const x=about(s),q={s:sid(s),e};if(e==="rust"){const n=x.low[0][1],by=x.low.filter(y=>y[1]===n).map(y=>y[0]);return{...q,...(cfg.cards?{k:"rust"}:{}),by:say(by),n}}
    if(x.fans.length&&(e==="main"||e&&x.tens.length))Object.assign(q,{by:say(x.fans),n:x.tens.length?10:9});if(e&&x.sign)q.o=x.sign;if(e&&cfg.cards){const k=x.sign?"signature":x.tens.length?"ten":x.love?"shared":"";if(k)q.k=k}return q};
  // The special ones first. At least one iconic song, a main event if there is one, and then somebody's favorites.
  const big=Math.max(2,Math.round(n*(cfg.big==="stacked"?.36:.18))),bad=cfg.hate?(n>=15?2:1):0,special=[];
  const main=()=>{const s=take(x=>x.icon&&x.fans.length);return s&&row(s,"main")},icon=()=>{const s=take(x=>x.icon);return s&&row(s,about(s).fans.length?"main":"icon")},ten=()=>{const s=take(x=>!x.icon&&(x.tens.length||x.sign));return s&&row(s,"ten")};
  // Nothing iconic left: the best-loved song gets the entrance
  const best=()=>{const s=all.filter(free).sort((a,b)=>b.love-a.love)[0];if(!s)return;used.add(fam(s));return{...row(s,about(s).fans.length?"main":"icon"),best:true}};
  for(let i=0;i<big;i++){const q=i===0?main()||icon()||best():i%2?ten()||icon():icon()||ten();if(q)special.push(q)}
  for(let i=0;i<bad;i++){const s=take(x=>x.low.length&&!x.icon&&!x.tens.length&&!x.sign);if(s)special.push(row(s,"rust"))}
  // The rest: songs that aren't big, unless there's nothing else. Some of them turn up as a card.
  const normal=()=>take(x=>!x.icon&&!x.tens.length&&!x.sign&&!x.low.length)||take(()=>true),rest=[];let loved=0;
  while(special.length+rest.length<n){const s=normal();if(!s)break;const q={s:sid(s),e:""};if(cfg.cards){if(about(s).love&&loved<Math.ceil(n/8)){loved++;q.k="shared";q.by=say(lists.filter(u=>rate(u,s)>=8))}else{let x=r();for(const k in PLAIN)if(!q.k&&(x-=PLAIN[k])<0)q.k=k;if(q.k==="glitch")q.x=GLITCH[Math.floor(r()*GLITCH.length)]}}rest.push(q)}
  // Never two special ones in a row, and never first
  const total=special.length+rest.length,many=Math.min(special.length,Math.floor(total/2)),spots=shuffle(Array.from({length:total-many},(_,i)=>i),r).slice(0,many).sort((a,b)=>a-b).map((x,i)=>x+i+1),qs=Array(total),mixed=shuffle(special,r);
  spots.forEach((at,i)=>qs[at]=mixed[i]);const left=[...rest,...mixed.slice(many).map(q=>({s:q.s,e:""}))];for(let i=0;i<total;i++)qs[i]??=left.shift();
  const spare=[];while(spare.length<players.length){const s=normal();if(!s)break;spare.push({s:sid(s)})}
  return{qs,spare}}
// The song ratings that count in this game: what everyone thought before it started
export const freeze=(players,q,taste)=>Object.fromEntries(players.map(p=>[p.uid,Object.fromEntries(q.map(x=>[x.s,(p.list&&taste?.[p.list]?.[x.s])||p.rates?.[x.s]||0]).filter(x=>x[1]))]));

export function lotOf(meta,lots,r){
  const l=lots?.[r]||{},bids=list(l.bids).slice(0,l.sold?+l.sold.n||0:999),top=bids.at(-1),p=pace(meta.cfg);
  return{bids,uid:top?.uid,c:top?.c||0,out:Object.keys(l.out||{}),sold:l.sold,ends:top?top.at+p.next:meta.roundAt+p.first}}
const eachOf=meta=>meta.cfg?.each||4;
export const most=meta=>eachOf(meta)+2; // how many songs one player can own
// Who has what so far. Every screen works this out from the bids, so they always agree.
export function tableOf(meta,lots){
  const order=list(meta.order),qs=list(meta.qs),money=Object.fromEntries(order.map(u=>[u,CASH])),won=Object.fromEntries(order.map(u=>[u,[]])),unsold=[];
  qs.forEach((q,r)=>{const l=lotOf(meta,lots,r);if(!l.sold)return;if(l.uid&&won[l.uid]){money[l.uid]-=l.c;won[l.uid].push({s:q.s,c:l.c,r})}else unsold.push({s:q.s,c:0,r})});
  const over=meta.phase!=="play",free=[...unsold,...list(meta.spare).map(x=>({s:x.s,c:0,r:99}))];
  if(over)for(const u of order)if(!won[u].length&&free.length)won[u].push({...free.shift(),free:true});
  return{order,money,won,unsold}}
export const canBuy=(meta,t,u)=>t.money[u]>0&&t.won[u].length<most(meta);
// Players who could still outbid
export const rivals=(meta,lot,t,here)=>here.filter(u=>u!==lot.uid&&!lot.out.includes(u)&&t.money[u]>lot.c&&canBuy(meta,t,u));

// ---- the formula
let ranks=null,from=null;
// 0 to 10: how loved a song is next to all the others. Songs without much evidence land in the middle.
export function quality(s){if(from!==DB.songs){from=DB.songs;ranks=DB.songs.map(x=>x.love).sort((a,b)=>a-b)}
  let lo=0,hi=0;for(const x of ranks){if(x<s.love)lo++;if(x<=s.love)hi++}return 10*(lo+hi)/2/ranks.length}
// What someone thinks of a song: their rating of it, or of its show if they haven't rated the song.
export const opinion=(uid,p,s,taste)=>taste?.[uid]?.[sid(s)]||(p?.list&&ratingOf(p.list,s.id))||null;
export const tune={quality:40,own:25,room:15,curve:1.8}; // curve: above 1, one great song is worth more than two middling ones
const mid=x=>x??6,liked=x=>Math.min(1,Math.max(0,(x-4)/6)); // a 4 or lower is worth nothing, a 10 everything
// The best songs count, as many as everyone was meant to get. Each is worth the same share, and an empty spot is worth nothing.
export function scoreMix(uid,won,players,meta){
  const n=eachOf(meta),taste=meta.taste,qs=list(meta.qs),others=list(meta.order).filter(u=>u!==uid),r1=x=>Math.round(x*10)/10;
  const each=(won[uid]||[]).map(x=>{const s=songOf(x.s);if(!s)return;const heard=others.map(u=>opinion(u,players[u],s,taste)).filter(Boolean),q=quality(s)/10*tune.quality/n,own=liked(mid(opinion(uid,players[uid],s,taste)))*tune.own/n,room=liked(heard.length?avg(heard):6)*tune.room/n,card=qs[x.r]?bonusOf(qs[x.r],uid,players,taste):0;const all=(tune.quality+tune.own+tune.room)/n,k=((q+own+room)/all)**(tune.curve-1);return{s:x.s,q:q*k,own:own*k,room:room*k,card,all:(q+own+room)*k+card}}).filter(Boolean).sort((a,b)=>b.all-a.all).slice(0,n);
  const sum=k=>r1(each.reduce((s,x)=>s+x[k],0)),rows=[["Song quality",sum("q")],["Your own taste",sum("own")],["The room's taste",sum("room")],["Special cards",Math.max(-CARD_MAX,Math.min(CARD_MAX,sum("card")))]];
  return{rows,best:each.map(x=>x.s),total:r1(rows.reduce((s,x)=>s+x[1],0))}}
export const scoreAll=(meta,players,lots)=>{const m={...meta,phase:"done"},t=tableOf(m,lots);return Object.fromEntries(t.order.map(u=>[u,scoreMix(u,t.won,players,m)]))};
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
