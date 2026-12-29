// The rules of the playlist draft: which songs come up and how big their entrance is, money, who won which song, and the formula. No screens here.
import {DB,avg,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";
import {cardOf} from "./auction.js";
import {GAPS,SCORES,fam,poolOf,showsIn,sid,songOf,songsUp} from "./quiz.js";
import {BONUS,BONUS_TOP,GOAL,bonuses,dealGoals,goalOf,groupOf} from "./bonus.js";
import {specOf} from "./spec.js";

export const CASH=100,VERSION=6; // VERSION goes up when a draft from before an update can't be finished
// Milliseconds. sold: from the hammer to the next song. none: when nobody bid. pick: choosing the best playlist. crown: the winner.
export const M={lead:1500,settle:900,sold:2600,big:3400,none:1700,pick:15000,crown:4600};
// The countdown: every playlist fills up from its weakest song to its best. n: how many songs the longest one has. at(i): when step i lands. sum: bonuses and secret goals, all at once.
export const countOf=n=>{const lead=1200,per=n>6?1450:1750,last=2900,sumAt=lead+Math.max(0,n-1)*per+(n?last:0);return{lead,at:i=>lead+i*per,sumAt,len:sumAt+3200}};
const PACE={relaxed:[15000,8000],normal:[10000,5000],fast:[7000,3500]};
export const pace=cfg=>{const [first,next]=PACE[cfg?.pace]||PACE.normal;return{first,next}};

/* Entrances: how long, and when the song hits. The song starts there and plays on until the next one.
   main: iconic and somebody's favorite, or loved by the whole group. icon. ten: somebody's 10/10 or signature show. split: the group can't agree. rust: hated.
   The rest get one of ten scenes, q.w (spec.js). It's only a look: it says nothing about how good the song is. */
export const ENTER={main:[9000,2700],icon:[7000,1200],ten:[6000,900],split:[6000,900],rust:[5000,700]};
const SCENE=2800; // every other song
export const isBig=q=>["main","icon","ten","split","rust"].includes(q.e);
export function enter(q,cfg){const [len,hit]=ENTER[q.e]||[SCENE,0];return cfg?.show==="off"?{len:1300,hit:0}:cfg?.show==="short"?isBig(q)?{len:3200,hit:Math.min(hit,500)}:{len:1700,hit:0}:{len,hit}}
// When the current song's bidding opens, and when its music starts
export const songAt=(meta,cfg)=>Math.min(meta.roundAt,(meta.startAt||meta.roundAt)+enter(list(meta.qs)[meta.round],cfg).hit);

// ---- special songs
// What a card is worth on top of the song. A glitched one keeps its number in q.x, and it's never below zero.
export const CARD={silver:["Silver",.5],gold:["Gold",1],prism:["Prismatic",2],glitch:["Glitched",0],shared:["Shared favorite",2],ten:["10/10",2],signature:["Signature",2],rust:["Hated",-2],anthem:["Group anthem",2],split:["Splits the room",2],banned:["Banned",-2]};
export const STOLEN=3,GLITCH=[0,.5,1,1.5,2,3],CARD_MAX=6,FORGIVE=7; // a 7 from you means a hated song costs you nothing
const PLAIN={silver:.15,gold:.08,prism:.04,glitch:.09};
export function bonusOf(q,uid,players,taste){
  if(!q.k)return 0;if(q.k==="glitch")return Math.max(0,+q.x||0);if(q.k==="signature"&&players[uid]?.list!==q.o)return STOLEN;
  const likes=(opinion(uid,players[uid],songOf(q.s),taste)??0)>=FORGIVE;if((q.k==="rust"||q.k==="banned")&&likes||q.k==="split"&&!likes)return 0;return CARD[q.k]?.[1]||0}

export const SAME=2,REST=10;
const listsOf=players=>[...new Set(players.map(p=>p.list).filter(Boolean))];
/* Up to two songs from a show (SAME), never back to back, with a few spares so nobody ends up with an empty playlist. The host decides everything here, once.
   Every round: s song, e entrance, k card, by whose rating it is, n that rating, o whose signature show, x what a glitch is worth,
   w which scene and texture it gets, v which version of a big entrance, g what the group's ratings made of it. For a song that splits the room: by and n who loves it, lo and ln who doesn't. */
/* heard: {song: games ago}, see heard.js. Only songs nobody in the room has heard, for as long as there are any: the big entrances run out of iconic songs first, then of 9s and 10s,
   and then go to the best-loved song that's still new. After that it's random again, but never from the last REST games unless there's nothing else.
   Hated songs are few, so they get there first: every draft has them, even while other songs are still new. */
export function buildMix(players,cfg,seed,taste,heard=new Map()){
  const r=rng(seed),lists=listsOf(players),names=Object.fromEntries(players.filter(p=>p.list).map(p=>[p.list,p.name])),g={lists,seed},say=l=>l.map(u=>names[u]||u);
  const all=shuffle(poolOf(players,cfg),r),n=songsUp(cfg,players.length,showsIn(all)),used={},gone=new Set(),info=new Map();
  const rate=(u,s)=>Math.max(ratingOf(u,s.id)||0,taste?.[u]?.[sid(s)]||0);
  const about=s=>{const at=info.get(s);if(at)return at;const c=cardOf(g,s.id),low=lists.map(u=>[u,ratingOf(u,s.id)||0]).filter(x=>x[1]&&x[1]<=3).sort((a,b)=>a[1]-b[1]),tens=lists.filter(u=>rate(u,s)===10),fans=tens.length?tens:lists.filter(u=>rate(u,s)===9),sign=c.kind==="signature"?c.owner:"";
    const x={icon:!!s.lb?.includes("iconic"),fans,tens,sign,low,love:c.kind==="shared",g:groupOf(taste,sid(s))};info.set(s,x);return x};
  const free=s=>!gone.has(s)&&(used[fam(s)]||0)<SAME,use=s=>{if(s){gone.add(s);used[fam(s)]=(used[fam(s)]||0)+1}return s},since=new Map(heard.size?all.map(s=>[s,heard.get(sid(s))??Infinity]):[]),ago=s=>since.get(s)??Infinity;
  let step=0;const late=[...all].sort((a,b)=>ago(a)===ago(b)?0:ago(b)-ago(a)),line=()=>step>1?late:all,ripe=s=>free(s)&&(ago(s)===Infinity?true:step===1?ago(s)>=REST:step>1),take=f=>use(line().find(s=>ripe(s)&&f(about(s),s)));
  // Tries everything with new songs first, then with any that have rested, then with the ones heard longest ago
  const deal=f=>{for(step=0;step<3;step++){const x=f();if(x){step=0;return x}}step=0};
  const row=(s,e)=>{const x=about(s),q={s:sid(s),e},g=x.g;
    if(g&&(g.k==="anthem"?e==="main"||e==="icon":g.k==="banned"?e==="rust":e==="split"))return{...q,...(g.k==="anthem"?{e:"main"}:{}),g:g.k,by:say(g.by||g.hi),n:g.n||g.hn,...(g.lo?{lo:say(g.lo),ln:g.ln}:{}),...(cfg.cards?{k:g.k}:{})};
    if(e==="rust"){const n=x.low[0][1],by=x.low.filter(y=>y[1]===n).map(y=>y[0]);return{...q,...(cfg.cards?{k:"rust"}:{}),by:say(by),n}}
    if(x.fans.length&&(e==="main"||e==="ten"||e&&x.tens.length))Object.assign(q,{by:say(x.fans),n:x.tens.length?10:9});if(e&&x.sign)q.o=x.sign;if(e&&cfg.cards){const k=x.sign?"signature":x.tens.length?"ten":x.love?"shared":"";if(k)q.k=k}return q};
  // The special ones first. At least one iconic song, a main event if there is one, and then somebody's favorites.
  const big=Math.max(2,Math.round(n*(cfg.big==="stacked"?.36:.18))),bad=cfg.hate?(n>=15?2:1):0,special=[];
  const fine=x=>!x.g||x.g.k==="anthem",club=()=>{const s=take(x=>x.g&&x.g.k!=="banned");return s&&row(s,about(s).g.k==="split"?"split":"main")};
  const main=()=>{const s=take(x=>x.icon&&x.fans.length&&fine(x));return s&&row(s,"main")},icon=()=>{const s=take(x=>x.icon&&fine(x));return s&&row(s,about(s).fans.length?"main":"icon")},ten=()=>{const s=take(x=>!x.icon&&!x.g&&(x.tens.length||x.sign));return s&&row(s,"ten")},nine=()=>{const s=take(x=>!x.icon&&!x.g&&x.fans.length);return s&&row(s,"ten")};
  // Nothing iconic left: the best-loved song gets the entrance. Not one somebody hates.
  const best=()=>{const left=line().filter(s=>ripe(s)&&fine(about(s))&&!about(s).low.length).sort((a,b)=>b.love-a.love),s=left[step?Math.floor(r()*Math.min(40,left.length)):0];if(!s)return;use(s);return{...row(s,about(s).fans.length?"main":"icon"),best:true}};
  for(let i=0;i<big;i++){const q=deal(()=>i===0?main()||icon()||best():(i===1||i===3)&&club()||(i%3===1?icon()||ten()||nine():i%3===2?ten()||nine():nine()||ten())||best());if(q)special.push(q)}
  for(let i=0;i<bad;i++){const s=deal(()=>i===0&&take(x=>x.g?.k==="banned")||take(x=>x.low.length&&!x.icon&&!x.tens.length&&!x.sign&&!x.g));if(s)special.push(row(s,"rust"))}
  // The rest: songs that aren't big, unless there's nothing else. Some of them turn up as a card.
  // Of the next few that fit, the one whose show is best at something that hasn't come up much, so the entrances differ.
  const had={},kind=s=>specOf(s.id).k,vary=f=>{const l=[];for(const s of line()){if(ripe(s)&&f(about(s),s))l.push(s);if(l.length===12)break}const s=l.sort((a,b)=>(had[kind(a)]||0)-(had[kind(b)]||0))[0];if(s)had[kind(s)]=(had[kind(s)]||0)+1;return use(s)};
  const calm=(x,s)=>!x.icon&&!x.tens.length&&!x.sign&&!x.low.length&&!x.g;
  const normal=()=>deal(()=>vary((x,s)=>calm(x,s)&&!x.fans.length)||vary(calm)||take(x=>x.g?.k!=="banned")||take(()=>true)),rest=[];let loved=0;
  while(special.length+rest.length<n){const s=normal();if(!s)break;const q={s:sid(s),e:""};if(cfg.cards){if(about(s).love&&loved<Math.ceil(n/8)){loved++;q.k="shared";q.by=say(lists.filter(u=>rate(u,s)>=8))}else{let x=r();for(const k in PLAIN)if(!q.k&&(x-=PLAIN[k])<0)q.k=k;if(q.k==="glitch")q.x=GLITCH[Math.floor(r()*GLITCH.length)]}}rest.push(q)}
  // Never two special ones in a row, and never first
  const total=special.length+rest.length,many=Math.min(special.length,Math.floor(total/2)),spots=shuffle(Array.from({length:total-many},(_,i)=>i),r).slice(0,many).sort((a,b)=>a-b).map((x,i)=>x+i+1),qs=Array(total),mixed=shuffle(special,r);
  spots.forEach((at,i)=>qs[at]=mixed[i]);const left=[...rest,...mixed.slice(many).map(q=>({s:q.s,e:""}))];for(let i=0;i<total;i++)qs[i]??=left.shift();
  // Looks: what each show is best at, never the same scene or show twice in a row, and a new version of a big entrance each time
  const seen={};for(const q of qs){const x=specOf(songOf(q.s).id);q.w=x.k;if(q.e)q.v=(seen[q.e]=(seen[q.e]??Math.floor(r()*3))+1)%3}
  const same=i=>i>0&&i<total&&!qs[i].e&&!qs[i-1].e&&qs[i].w===qs[i-1].w,show=i=>fam(songOf(qs[i].s)),twin=i=>i>0&&i<total&&show(i)===show(i-1),clash=()=>qs.reduce((n,_,i)=>n+same(i)+100*twin(i),0);
  for(let go=0;go<4&&clash();go++)for(let k=1;k<total;k++)for(const i of[k,k-1])if((same(k)||twin(k))&&!qs[i].e){let best=[clash(),-1];for(let j=0;j<total;j++)if(j!==i&&!qs[j].e){[qs[i],qs[j]]=[qs[j],qs[i]];const n=clash();if(n<best[0])best=[n,j];[qs[i],qs[j]]=[qs[j],qs[i]]}if(best[1]>=0)[qs[i],qs[best[1]]]=[qs[best[1]],qs[i]]}
  const spare=[];while(spare.length<players.length){const s=normal();if(!s)break;spare.push({s:sid(s)})}
  const songs=qs.map(q=>{const song=songOf(q.s);return{song,show:DB.anime[song.id],info:q,tens:tensOf(song)}});
  return{qs,spare,goals:cfg.goals===false?null:dealGoals(players,songs,l=>shuffle(l,r))}}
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
// How loved a song is outside the group, 0 to 10. love is 38 to 88 (tools/songs.py): an ordinary song is a 5, and only about one in fifty is a 9.
const SCALE=[[38,1.5],[46,4],[50,5],[55,6],[60,7],[70,8.5],[80,9.5],[88,10]];
export function popularity(s){const x=Math.min(88,Math.max(38,s.love)),i=SCALE.findIndex(([a])=>x<=a)||1,[[a,p],[b,q]]=[SCALE[i-1],SCALE[i]];return p+(q-p)*(x-a)/(b-a)}
// The old formula's: its place among all the other songs
function place(s){if(from!==DB.songs){from=DB.songs;ranks=DB.songs.map(x=>x.love).sort((a,b)=>a-b)}
  let lo=0,hi=0;for(const x of ranks){if(x<s.love)lo++;if(x<=s.love)hi++}return 10*(lo+hi)/2/ranks.length}
// The group's average for every song in ids: {song: {a: average, n: how many rated it}}. Everyone with a list counts, also when they aren't playing, and the guests in this room.
export function averages(taste,players,ids){
  const guests=players.filter(p=>!p.list).map(p=>p.rates||{}),out={};for(const id of ids){const v=[...DB.people.map(p=>taste?.[p.user]?.[id]),...guests.map(x=>x[id])].map(Number).filter(Boolean);if(v.length)out[id]={a:avg(v),n:v.length}}return out}
export const TRUST=[0,.6,.8,.9]; // how much the group's average counts with 0, 1, 2 and 3 or more ratings. The rest is popularity.
export const TOP=40; // points for a 10
export {GAPS,SCORES};
export const pointsOf=(q,gap=1.8)=>TOP*gap**(q-10);
// How good a song is, 0 to 10, the same for everyone
export function quality(s,meta){if(meta?.cfg?.score==="old")return place(s);const p=popularity(s),g=meta?.cfg?.score==="pop"?null:meta?.group?.[sid(s)],w=g?TRUST[Math.min(3,g.n)]:0;return g?p*(1-w)+g.a*w:p}
// What someone thinks of a song: their rating of it, or of its show if they haven't rated the song.
export const opinion=(uid,p,s,taste)=>taste?.[uid]?.[sid(s)]||(p?.list&&ratingOf(p.list,s.id))||null;
// The old formula: three parts for each song, and
export const tune={quality:40,own:25,room:15,curve:1.8}; // curve: above 1, one great song is worth more than two middling ones
const mid=x=>x??6,liked=x=>Math.min(1,Math.max(0,(x-4)/6)); // a 4 or lower is worth nothing, a 10 everything
const tensOf=song=>DB.people.map(p=>p.user).filter(u=>ratingOf(u,song.id)===10);
// Every song a player owns, with what it's worth to them, most points first. love: its quality. pts: what the song earns, card: on top of that.
export function valuesOf(uid,won,players,meta){
  const n=eachOf(meta),taste=meta.taste,qs=list(meta.qs),others=list(meta.order).filter(u=>u!==uid),{score="song",gap=1.8}=meta.cfg||{},all=(tune.quality+tune.own+tune.room)/n;
  return(won[uid]||[]).map(x=>{const song=songOf(x.s);if(!song)return;const like=opinion(uid,players[uid],song,taste),love=quality(song,meta),card=qs[x.r]?bonusOf(qs[x.r],uid,players,taste):0,parts={};let pts;
    if(score==="old"){const heard=others.map(u=>opinion(u,players[u],song,taste)).filter(Boolean),q=love/10*tune.quality/n,own=liked(mid(like))*tune.own/n,room=liked(heard.length?avg(heard):6)*tune.room/n,k=((q+own+room)/all)**(tune.curve-1);Object.assign(parts,{q:q*k,own:own*k,room:room*k});pts=(q+own+room)*k}
    else pts=pointsOf(score==="taste"?(love+(like??love))/2:love,gap);
    return{...x,song,show:DB.anime[song.id],info:qs[x.r],love,like,tens:tensOf(song),...parts,pts,card,all:pts+card}}).filter(Boolean).sort((a,b)=>b.all-a.all||a.r-b.r)}
export const lovers=(meta,players)=>list(meta.order).filter(u=>players[u]?.list).map(u=>x=>(opinion(u,players[u],x.song,meta.taste)||0)>=8);
export const setOf=(uid,won,players,meta)=>valuesOf(uid,won,players,meta).slice(0,eachOf(meta)).sort((a,b)=>b.pts-a.pts||a.r-b.r); // the ones that count, best song first
export function scoreMix(uid,won,players,meta){
  const cfg=meta.cfg||{},own=valuesOf(uid,won,players,meta),l=setOf(uid,won,players,meta),r1=x=>Math.round(x*10)/10,sum=k=>r1(l.reduce((s,x)=>s+x[k],0)),goal=meta.goals?.[uid],songs=sum("pts");
  // Bonuses and the goal are a part of what the songs earn, so they matter as much at every gap
  const got=cfg.bonus===false?[]:bonuses(l,eachOf(meta),lovers(meta,players)).filter(b=>b.on).slice(0,BONUS_TOP).map(b=>({...b,pts:r1(songs*BONUS)})),done=goal&&goalOf(goal,own,{uid,list:players[uid]?.list}).ok;
  const rows=[...(cfg.score==="old"?[["Popularity",sum("q")],["Your own taste",sum("own")],["The room's taste",sum("room")]]:[["Songs",songs]]),["Special cards",Math.max(-CARD_MAX,Math.min(CARD_MAX,sum("card")))],["Playlist bonuses",r1(got.reduce((s,b)=>s+b.pts,0))],["Secret goal",done?r1(songs*GOAL):0]];
  return{rows,order:l.map(x=>x.r),vals:l.map(x=>r1(x.pts)),got:got.map(b=>[b.t,b.pts]),goal:!!done,total:r1(rows.reduce((s,x)=>s+x[1],0))}}
export const scoreAll=(meta,players,lots)=>{const m={...meta,phase:"done"},t=tableOf(m,lots);return Object.fromEntries(t.order.map(u=>[u,scoreMix(u,t.won,players,m)]))};
// The same game under other settings. group: other ratings than the ones it started with.
export const rescore=(meta,players,lots,cfg,group)=>scoreAll({...meta,cfg:{...meta.cfg,...cfg},...(group?{group}:{})},players,lots);
// A playlist once the points are final, best song first
export const finalSet=(meta,t,u)=>{const l=Object.values(meta.final?.[u]?.order||{}).map(r=>t.won[u].find(x=>x.r===r)).filter(Boolean);return l.length?l:t.won[u]};

/* Who won. The points decide. If the host chose votes and there are three or more players, the picks decide first. by: what settled it. */
export const byVotes=meta=>list(meta.order).length>2&&meta.cfg?.win==="votes";
export function rankMix(meta,players,lots,votes){
  const t=tableOf(meta,lots),final=meta.final||{},vote=byVotes(meta),picked=v=>t.order.includes(votes?.[v])&&votes[v]!==v?votes[v]:"";
  const l=t.order.map(u=>({uid:u,p:players[u]||{name:"?"},songs:finalSet(meta,t,u),all:t.won[u],left:t.money[u],votes:vote?t.order.filter(v=>picked(v)===u).length:0,total:final[u]?.total||0,rows:list(final[u]?.rows).map(x=>Object.values(x)),got:list(final[u]?.got).map(x=>Object.values(x)),goal:meta.goals?.[u],done:!!final[u]?.goal}));
  l.sort((a,b)=>(vote?b.votes-a.votes:0)||b.total-a.total||b.left-a.left||(a.uid<b.uid?-1:1));const[a,b]=l;
  return{l,vote,by:!b?"points":vote&&a.votes!==b.votes?"votes":a.total!==b.total?"points":"money"}}
export function mixMoments(meta,players,lots){
  const t=tableOf(meta,lots),all=t.order.flatMap(u=>t.won[u].filter(x=>!x.free).map(x=>({...x,u,song:songOf(x.s)}))),name=u=>players[u]?.name,out=[],good=x=>quality(x,meta),top=all.slice().sort((a,b)=>b.c-a.c)[0],deal=all.filter(x=>x.c<=10).sort((a,b)=>good(b.song)-good(a.song))[0],worst=all.filter(x=>x.c>=10).sort((a,b)=>good(a.song)-good(b.song))[0],gone=t.unsold.map(x=>songOf(x.s)).sort((a,b)=>good(b)-good(a))[0];
  if(top)out.push(["Biggest splurge",`${name(top.u)} paid $${top.c} for ${top.song.n}.`,top.s]);
  if(deal&&good(deal.song)>=6)out.push(["Best bargain",`${name(deal.u)} got ${deal.song.n} for $${deal.c}.`,deal.s]);
  if(worst&&worst!==top&&good(worst.song)<=4)out.push(["Buyer's remorse",`${name(worst.u)} paid $${worst.c} for ${worst.song.n}.`,worst.s]);
  if(gone)out.push(["Nobody took it",`${gone.n} from ${DB.anime[gone.id].t}.`,sid(gone)]);return out}
