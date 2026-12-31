// The rules of the playlist draft: which songs come up and how big their entrance is, money, who won which song, and the formula. No screens here.
import {cut} from "./clips.js";
import {DB,avg,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";
import {cardOf} from "./auction.js";
import {GAPS,SCORES,fam,poolOf,showsIn,sid,songOf,songsUp} from "./quiz.js";
import {groupOf,introOf} from "./bonus.js";
import {COST,HIGH,dropLen,mark,potatoOf} from "./twists.js";
import {fightOf,moveOf,timeline} from "./fight.js";
import {grandOf} from "./grand.js";
import {beatsNow} from "./beats.js";
import {specOf} from "./spec.js";

export const CASH=100,OWN=8,VERSION=16; // OWN: how many songs one player can own. // VERSION goes up when a draft from before an update can't be finished
/* Milliseconds. all: how long an all in stays on the table when nobody can answer it. sold: from the hammer to the next song. none: when nobody bid.
   splash: the name of a surprise round. blind: the time for a secret price, and prices: showing them. hold: how long you can hold the potato. open: a song from behind the doors shows itself, and shut: before a big one does. trade: the two songs that change places. flip: the time to choose, and coin: the flip itself.
   intro: before the first hit of the fight, and bounty: the wanted song before that. crown: the winner. */
export const M={lead:1500,settle:900,all:2200,sold:2600,big:3400,none:1700,splash:3200,blind:14000,prices:5200,hold:5000,open:4200,shut:2100,trade:5200,flip:7000,coin:5600,intro:4500,bounty:3800,out:3200,crown:9000};
const PACE={relaxed:[15000,8000],normal:[10000,5000],fast:[7000,3500]};
export const pace=cfg=>{const [first,next]=PACE[cfg?.pace]||PACE.normal;return{first,next}};

/* Entrances: how long, and when the song hits. The song starts there and plays on until the next one.
   The good ones build up first (bigstage.js), for a few beats of the song, about three seconds: q.b milliseconds, and q.u from beat to beat. The host works that out once.
   main: iconic and somebody's favorite, or loved by the whole group. icon. ten: somebody's 10/10 or signature show. grand: a big song from a show with an entrance of its own (q.t, grand.js). perfect: a song every one of you gave a 10 (q.p). It gets its show's entrance, and then your 10s. split: the group can't agree. rust: hated.
   The rest get one of ten scenes, q.w (spec.js). It's only a look: it says nothing about how good the song is. */
// A show with a film of its own (q.f, reveals.js) gets that instead, but only for its best song, or one of its best (topSongs): a teaser, the drop at 8 seconds, and then the character.
export const FILMS={40748:"jujutsu",48561:"jujutsu",51009:"jujutsu",57658:"jujutsu",1535:"death",23273:"april",1:"bebop",16498:"titan",38000:"slayer",20:"naruto",37982:"girl",48736:"doll",32182:"mob",50265:"spy",42897:"hori",37999:"kagu",22319:"ghoul",11757:"sao",47917:"bocchi",44511:"chain",37450:"mai",28851:"voice",62076:"smoke",57334:"dan",52991:"fri",185:"ini"},FILM=[18000,8000];
// Milliseconds after the drop, and before it, if there's no build-up
const AFTER={main:5600,icon:5600,ten:5600,grand:7400,perfect:11500,short:7600,anthem:6800,ours:7000,fan:6400},ENTER={split:[6600,900],same:[6600,1500],banned:[5900,1400],rust:[5000,700]};
// How long the build-up is: 4, 6 or 8 beats, whichever is about three seconds. A song whose beat isn't known gets a usual one
export const buildOf=id=>{const b=beatsNow()[id]?.[0]||.75,n=b<.46?8:b<.66?6:4;return{b:Math.round(n*b*1000),u:Math.round(b*1000)}};
/* The stage for a big song: the mood it has more of than other songs do. md in data/songs.json: hype, somber, romantic, eerie, playful, epic, dreamy */
export const MOODS=["hype","sad","eerie","playful","epic","soft"];
let ranks=null,ranked=null;const moodsOf=s=>{if(ranked!==DB.songs){ranked=DB.songs;ranks=Array.from({length:7},(_,j)=>new Map([...DB.songs].sort((a,b)=>(a.md?.[j]??40)-(b.md?.[j]??40)).map((x,i)=>[x,100*i/DB.songs.length])))}
  const v=j=>.6*(ranks[j].get(s)||0)+.4*(s.md?.[j]??40);return{hype:v(0),sad:v(1),eerie:v(3),playful:v(4),epic:v(5),soft:.96*Math.max(v(2),v(6))}};
// had: how often each stage was used in this game. A song that fits another one nearly as well gets that instead
export const moodOf=(s,had={})=>{const v=moodsOf(s);return MOODS.reduce((a,b)=>v[b]-14*(had[b]||0)>v[a]-14*(had[a]||0)?b:a)};
export const LIFT=1500;const SCENE=2800; // every other song, and what one you gave a 6 to 8 gets on top (q.l)
export const isBig=q=>["main","icon","ten","split","same","rust"].includes(q.e);
export function enter(q,cfg){if(q.z)return{len:q.z==="swap"?M.trade:M.splash,hit:0};const after=AFTER[q.p?"perfect":q.r||(q.t?"grand":q.e)],[len,hit]=q.f?FILM:after?[(q.b||3000)+after,q.b||3000]:ENTER[q.r]||ENTER[q.e]||[SCENE+(q.l?LIFT:0),0];return cfg?.show==="off"?{len:1300,hit:0}:cfg?.show==="short"?isBig(q)?{len:3200,hit:Math.min(hit,500)}:{len:1700,hit:0}:{len,hit}}
// A big song behind the doors comes in once somebody has won it. This is that song as if nothing were in front of it, or null
export const behind=(q,cfg)=>q?.z==="doors"&&q.e&&cfg?.show!=="off"?{...q,z:""}:null;
export const builds=(q,cfg)=>enter(q,cfg).hit>=2000;
// After a takeover it's black, and then the song hits: everybody joins its film JOIN milliseconds in. Without a takeover before it (the first song), it still builds up by itself.
export const JOIN=7000;
export const joins=(q,cfg)=>q?.f&&builds(q,cfg)?JOIN:0;
// When the current song hits: the drop, or the start of its music
export const songAt=(meta,cfg)=>Math.min(meta.roundAt,(meta.startAt||meta.roundAt)+enter(list(meta.qs)[meta.round],cfg).hit);

// ---- which songs
export const SAME=2,REST=10,PERFECT=.5; // PERFECT: how often a draft goes and gets a song you all rated 10, even one from an earlier draft
const listsOf=players=>[...new Set(players.map(p=>p.list).filter(Boolean))];
/* Up to two songs from a show (SAME), never back to back, with a few spares so nobody ends up with an empty playlist. The host decides everything here, once.
   Every round: s song, e entrance, t whose giant entrance it gets (grand.js), k how its card looks, by whose rating it is, n that rating, o whose signature show,
   w which scene and texture it gets, v which version of a big entrance, m the stage of a big song, b and u its build-up, g what the group's ratings made of it. For a song that splits the room: by and n who loves it, lo and ln who doesn't.
   r the intro its ratings give it (introOf in bonus.js, each one once a game), and vs who gave it what. l: you gave it a 6 to 8, so its card gets a light around it. */
/* heard: {song: games ago}, see heard.js. Only songs nobody in the room has heard, for as long as there are any: the big entrances run out of iconic songs first, then of 9s and 10s,
   and then go to the best-loved song that's still new. After that it's random again, but never from the last REST games unless there's nothing else.
   Hated songs are few, so they get there first: every draft has them, even while other songs are still new. */
// At least two of you rated it, and gave it an 8 or more on average
export const lovedBy=(taste,id)=>{const v=DB.people.map(p=>+taste?.[p.user]?.[id]).filter(Boolean);return v.length>1&&avg(v)>=8};
function deckOf(players,cfg,seed,taste,heard=new Map()){
  const r=rng(seed),lists=listsOf(players),names=Object.fromEntries(players.filter(p=>p.list).map(p=>[p.list,p.name])),g={lists,seed},say=l=>l.map(u=>names[u]||u);
  const all=shuffle(poolOf(players,cfg),r),n=songsUp(cfg,players.length,showsIn(all)),used={},gone=new Set(),info=new Map();
  const rate=(u,s)=>Math.max(ratingOf(u,s.id)||0,taste?.[u]?.[sid(s)]||0);
  const about=s=>{const at=info.get(s);if(at)return at;const kind_=groupOf(taste,sid(s)),c=cardOf(g,s.id),low=lists.map(u=>[u,ratingOf(u,s.id)||0]).filter(x=>x[1]&&x[1]<=3).sort((a,b)=>a[1]-b[1]),tens=lists.filter(u=>rate(u,s)===10),fans=tens.length?tens:lists.filter(u=>rate(u,s)===9),sign=c.kind==="signature"?c.owner:"";
    const x={icon:!!s.lb?.includes("iconic"),perfect:DB.people.length>1&&DB.people.every(p=>+taste?.[p.user]?.[sid(s)]===10),fans,tens,sign,low,love:c.kind==="shared",g:kind_,r:introOf(taste,sid(s),popularity(s))?.k};info.set(s,x);return x};
  const free=s=>!gone.has(s)&&(used[fam(s)]||0)<SAME,use=s=>{if(s){gone.add(s);used[fam(s)]=(used[fam(s)]||0)+1}return s},since=new Map(heard.size?all.map(s=>[s,heard.get(sid(s))??Infinity]):[]),ago=s=>since.get(s)??Infinity;
  let step=0;const late=[...all].sort((a,b)=>ago(a)===ago(b)?0:ago(b)-ago(a)),line=()=>step>1?late:all,ripe=s=>free(s)&&(ago(s)===Infinity?true:step===1?ago(s)>=REST:step>1),take=f=>use(line().find(s=>ripe(s)&&f(about(s),s)));
  // Tries everything with new songs first, then with any that have rested, then with the ones heard longest ago
  const deal=f=>{for(step=0;step<3;step++){const x=f();if(x){step=0;return x}}step=0};
  const row=(s,e)=>{const x=about(s),q={s:sid(s),e},g=x.g;
    if(e&&e!=="rust"&&x.perfect)return{...q,e:"main",k:"ten",p:true,t:grandOf(s.id)||"nova",by:say(DB.people.map(p=>p.user)),n:10};
    // A big song: iconic, or one the group loves
    if(e&&e!=="rust"&&(x.icon||g?.k==="anthem"||lovedBy(taste,sid(s)))&&grandOf(s.id))q.t=grandOf(s.id);
    if(g&&(g.k==="anthem"?e==="main"||e==="icon":g.k==="banned"?e==="rust":e==="split"))return{...q,...(g.k==="anthem"?{e:"main"}:{}),g:g.k,by:say(g.by||g.hi),n:g.n||g.hn,...(g.lo?{lo:say(g.lo),ln:g.ln}:{}),k:g.k};
    if(e==="same")return{...q,g:"same",by:say(DB.people.map(p=>p.user)),n:+taste[DB.people[0].user][sid(s)]};
    if(e==="rust"){const n=x.low[0][1],by=x.low.filter(y=>y[1]===n).map(y=>y[0]);return{...q,k:"rust",by:say(by),n}}
    if(x.fans.length&&(e==="main"||e==="ten"||e&&x.tens.length))Object.assign(q,{by:say(x.fans),n:x.tens.length?10:9});else if(e&&x.r==="fan"){const[u,n]=introOf(taste,sid(s),popularity(s)).l[0];Object.assign(q,{by:say([u]),n})}if(e&&x.sign)q.o=x.sign;if(e){const k=x.sign?"signature":x.tens.length?"ten":x.love?"shared":"";if(k)q.k=k}return q};
  // The special ones first. At least one iconic song, a main event if there is one, and then somebody's favorites.
  const big=Math.max(2,Math.round(n*(cfg.big==="stacked"?.36:.18))),bad=cfg.hate?(n>=15?2:1):0,special=[];
  const fine=x=>!x.g||x.g.k==="anthem",told=new Set(),club=()=>{for(const k of shuffle(["short","anthem","split","same","ours","fan"].filter(k=>!told.has(k)),r)){const s=take(x=>x.r===k);if(s){told.add(k);return row(s,{split:"split",same:"same",fan:"ten"}[k]||"main")}}};
  const main=()=>{const s=take(x=>x.icon&&x.fans.length&&fine(x));return s&&row(s,"main")},icon=()=>{const s=take(x=>x.icon&&fine(x));return s&&row(s,about(s).fans.length?"main":"icon")},ten=()=>{const s=take(x=>!x.icon&&!x.g&&(x.tens.length||x.sign));return s&&row(s,"ten")},nine=()=>{const s=take(x=>!x.icon&&!x.g&&x.fans.length);return s&&row(s,"ten")};
  // Nothing iconic left: the best-loved song gets the entrance. Not one somebody hates.
  const best=()=>{const left=line().filter(s=>ripe(s)&&fine(about(s))&&!about(s).low.length).sort((a,b)=>b.love-a.love),s=left[step?Math.floor(r()*Math.min(40,left.length)):0];if(!s)return;use(s);return{...row(s,about(s).fans.length?"main":"icon"),best:true}};
  // A perfect 10 is worth hearing again, so it may have been in a draft before, only not lately
  if(r()<PERFECT){step=1;const s=take(x=>x.perfect);step=0;if(s)special.push(row(s,"main"))}
  for(let i=0,left=big-special.length;i<left;i++){const q=deal(()=>i===0?main()||icon()||best():(i===1||i===3)&&club()||(i%3===1?icon()||ten()||nine():i%3===2?ten()||nine():nine()||ten())||best());if(q)special.push(q)}
  for(let i=0;i<bad;i++){const s=deal(()=>i===0&&take(x=>x.g?.k==="banned")||take(x=>x.low.length&&!x.icon&&!x.tens.length&&!x.sign&&!x.g));if(s)special.push(row(s,"rust"))}
  // The rest: songs that aren't big, unless there's nothing else.
  // Of the next few that fit, the one whose show is best at something that hasn't come up much, so the entrances differ.
  const had={},kind=s=>specOf(s.id).k,vary=f=>{const l=[];for(const s of line()){if(ripe(s)&&f(about(s),s))l.push(s);if(l.length===12)break}const s=l.sort((a,b)=>(had[kind(a)]||0)-(had[kind(b)]||0))[0];if(s)had[kind(s)]=(had[kind(s)]||0)+1;return use(s)};
  const calm=(x,s)=>!x.icon&&!x.tens.length&&!x.sign&&!x.low.length&&!x.g;
  const normal=()=>deal(()=>vary((x,s)=>calm(x,s)&&!x.fans.length)||vary(calm)||take(x=>x.g?.k!=="banned")||take(()=>true)),rest=[];
  while(special.length+rest.length<n){const s=normal();if(!s)break;rest.push({s:sid(s),e:""})}
  // Never two special ones in a row, and never first
  const total=special.length+rest.length,many=Math.min(special.length,Math.floor(total/2)),spots=shuffle(Array.from({length:total-many},(_,i)=>i),r).slice(0,many).sort((a,b)=>a-b).map((x,i)=>x+i+1),qs=Array(total),mixed=shuffle(special,r);
  spots.forEach((at,i)=>qs[at]=mixed[i]);const left=[...rest,...mixed.slice(many).map(q=>({s:q.s,e:""}))];for(let i=0;i<total;i++)qs[i]??=left.shift();
  // Looks: what each show is best at, never the same scene or show twice in a row, and a new version of a big entrance each time
  const seen={};for(const q of qs){const x=specOf(songOf(q.s).id);q.w=x.k;if(q.e)q.v=(seen[q.e]=(seen[q.e]??Math.floor(r()*3))+1)%3}
  const same=i=>i>0&&i<total&&!qs[i].e&&!qs[i-1].e&&qs[i].w===qs[i-1].w,show=i=>fam(songOf(qs[i].s)),twin=i=>i>0&&i<total&&show(i)===show(i-1),clash=()=>qs.reduce((n,_,i)=>n+same(i)+100*twin(i),0);
  for(let go=0;go<4&&clash();go++)for(let k=1;k<total;k++)for(const i of[k,k-1])if((same(k)||twin(k))&&!qs[i].e){let best=[clash(),-1];for(let j=0;j<total;j++)if(j!==i&&!qs[j].e){[qs[i],qs[j]]=[qs[j],qs[i]];const n=clash();if(n<best[0])best=[n,j];[qs[i],qs[j]]=[qs[j],qs[i]]}if(best[1]>=0)[qs[i],qs[best[1]]]=[qs[best[1]],qs[i]]}
  const spare=[];while(spare.length<players.length){const s=normal();if(!s)break;spare.push({s:sid(s)})}
  return{qs,spare}}
export function buildMix(players,cfg,seed,taste,heard,has){const d=deckOf(players,cfg,seed,taste,heard);mark(d.qs,rng(seed+"twists"));const may={};const bare=q=>!q.z||q.z==="doors";for(const q of d.qs){const f=bare(q)&&["main","icon","ten"].includes(q.e)&&filmOf(songOf(q.s)?.id);if(f&&topSongs(f,taste,has).includes(q.s))(may[f]??=[]).push(q)}const r=rng(seed+"films");for(const f in may)may[f][Math.floor(r()*may[f].length)].f=f;
  // What your ratings say about a big song comes before its stage, but not before a film: that one only shows the scores on its nameplate
  const names=Object.fromEntries(players.filter(p=>p.list).map(p=>[p.list,p.name])),told=new Set(),rates=q=>DB.people.map(p=>+taste?.[p.user]?.[q.s]).filter(Boolean);
  for(const q of [...d.qs].sort((a,b)=>(b.e==="same")-(a.e==="same"))){if(!bare(q)||q.p)continue;if(!q.e){const v=rates(q);if(!q.z&&v.length&&avg(v)>=6&&avg(v)<8)q.l=1;continue}
    const x=introOf(taste,q.s,popularity(songOf(q.s)));if(!x||told.has(x.k)||!(x.k==="split"||x.k==="banned"?q.g===x.k:AFTER[q.e]||q.e===x.k))continue;const vs=x.l.map(([u,n])=>[names[u]||u,n]);
    if(q.f){if(x.k==="short")Object.assign(q,{g:"short",vs});continue}told.add(x.k);Object.assign(q,{r:x.k,vs});delete q.t;if(x.k==="same")Object.assign(q,{e:"same",g:"same"});if(x.k==="short")q.g="short"}
  const had={};for(const q of d.qs)if(bare(q)&&!q.f&&AFTER[q.e]){Object.assign(q,buildOf(q.s));if(!q.t&&!q.p&&!q.r){q.m=moodOf(songOf(q.s),had);had[q.m]=(had[q.m]||0)+1}}return d}
// Every season of a show has the same film. Its best song is the one the group rates highest. Between equals, the one more of you rated, then the more popular one, which also decides when nobody rated any.
export const filmOf=id=>FILMS[id]||FILMS[DB.anime[id]?.f]||"";
// Some films are made for a song nobody rated yet. It keeps its film until somebody does, and from then on the best song gets it, like everywhere else.
const MADE={smoke:"d1863872967",dan:"d3024903811",fri:"d2449469235",ini:"d638083352"};
export function topSong(film,taste){const own=MADE[film];if(own&&!DB.people.some(p=>+taste?.[p.user]?.[own]))return own;let best="",top=[];for(const s of DB.songs){if(filmOf(s.id)!==film)continue;const k=sid(s),v=DB.people.map(p=>+taste?.[p.user]?.[k]).filter(Boolean),x=[avg(v)||0,v.length,s.love||0],i=x.findIndex((n,i)=>n!==(top[i]??-1));if(!best||i>=0&&x[i]>top[i]){best=k;top=x}}return best}
// A show with more songs you all love: any of them can get the film, but only one in each game. The others need a cut of the full song (clips.js), or the drop would miss the picture.
export function topSongs(film,taste,has=cut){const best=topSong(film,taste);return[best,...DB.songs.filter(s=>filmOf(s.id)===film).map(sid).filter(k=>k!==best&&has(k)&&lovedBy(taste,k))]}
// The song ratings that count in this game: what everyone thought before it started
export const freeze=(players,q,taste)=>Object.fromEntries(players.map(p=>[p.uid,Object.fromEntries(q.map(x=>[x.s,(p.list&&taste?.[p.list]?.[x.s])||p.rates?.[x.s]||0]).filter(x=>x[1]))]));

/* One round's bids. Whoever writes sold ends it. sold.u: who gets it when the bids don't say so by themselves: the winner of a blind bid (with sold.c, the price), or whoever kept the potato. */
export function lotOf(meta,lots,r){
  const l=lots?.[r]||{},bids=list(l.bids).slice(0,l.sold?+l.sold.n||0:999),top=bids.at(-1),p=pace(meta.cfg),z=list(meta.qs)[r]?.z,last=top?.at||0,ends=z==="blind"?meta.roundAt+M.blind:z==="potato"?(top?top.at:meta.roundAt+2000)+M.hold:z==="drop"?top?top.at:meta.roundAt+dropLen(HIGH):last?last+p.next:meta.roundAt+p.first;
  return{bids,uid:l.sold?.u||(z==="potato"||z==="blind"?undefined:top?.uid),c:l.sold?.c??(z==="potato"?0:top?.c||0),out:Object.keys(l.out||{}),sold:l.sold,ends}}
export const most=()=>OWN;
/* How a sale looks. c: the price, love: how good the song is, dearest: the highest price before it. over: too much money for a weak song. dear: a new record. steal: a great song for very little */
export const saleOf=(c,love,dearest=0)=>love<5&&c>=15?"over":c>=25&&c>dearest?"dear":love>=7.5&&c<=8?"steal":"fair";
export const dearestOf=(meta,lots,r)=>Math.max(0,...list(meta.qs).slice(0,r).map((_,i)=>lots?.[i]?.sold?lotOf(meta,lots,i).c:0));
// Who has what so far. Every screen works this out from the bids, so they always agree. upto: only the rounds before that one. stuck: who kept a potato.
export function tableOf(meta,lots,upto=1e9){
  const order=list(meta.order),qs=list(meta.qs),money=Object.fromEntries(order.map(u=>[u,CASH])),won=Object.fromEntries(order.map(u=>[u,[]])),stuck=Object.fromEntries(order.map(u=>[u,[]])),unsold=[],swaps=[];
  qs.forEach((q,r)=>{if(q.z==="swap"&&r<=upto&&(meta.phase!=="play"||r<=(+meta.round||0)))trade(meta,order,won,r,swaps);if(r>=upto)return;const l=lotOf(meta,lots,r);
    if(q.z==="potato"){for(const b of l.bids)if(b.uid in money)money[b.uid]=Math.max(0,money[b.uid]-b.c);if(l.sold&&stuck[l.uid])stuck[l.uid].push({s:q.s,r});return}
    if(!l.sold)return;if(l.uid&&won[l.uid]){money[l.uid]-=l.c;won[l.uid].push({s:q.s,c:l.c,r})}else unsold.push({s:q.s,c:0,r})});
  const over=meta.phase!=="play",free=[...unsold,...list(meta.spare).map(x=>({s:x.s,c:0,r:99}))];
  if(over)for(const u of order)if(!won[u].length&&free.length)won[u].push({...free.shift(),free:true});
  return{order,money,won,unsold,stuck,swaps}}
// Two players give each other a random song, but never their best one. swaps: [{r, a, b, x: what a gave, y: what b gave}]. Nothing happens when fewer than two people have two songs.
function trade(meta,order,won,r,swaps){
  const pick=rng(meta.seed+"swap"),[a,b]=shuffle(order.filter(u=>won[u].length>1),pick);if(!b)return;
  const give=u=>{const l=won[u].map((x,i)=>[quality(songOf(x.s),meta),i]).sort((a,b)=>b[0]-a[0]).slice(1);return l[Math.floor(pick()*l.length)][1]},i=give(a),j=give(b),x=won[a][i],y=won[b][j];won[a][i]={...y,sw:b};won[b][j]={...x,sw:a};swaps.push({r,a,b,x,y})}
// The most anyone who can still buy has: a price drop doesn't start above that
export const dropFrom=(meta,t)=>Math.min(HIGH,Math.max(1,...t.order.filter(u=>canBuy(meta,t,u)).map(u=>t.money[u])));
export const canBuy=(meta,t,u)=>t.money[u]>0&&t.won[u].length<most(meta);
// The potato goes to whoever has the most money first
export const potato=(meta,lots,r)=>{const t=tableOf(meta,lots,r);return potatoOf(lotOf(meta,lots,r),t.order.slice().sort((a,b)=>t.money[b]-t.money[a])[0])};
// Players who could still outbid
export const rivals=(meta,lot,t,here)=>here.filter(u=>u!==lot.uid&&!lot.out.includes(u)&&t.money[u]>lot.c&&canBuy(meta,t,u));

// ---- the formula
// How loved a song is outside the group, 0 to 10. love is 38 to 88 (tools/songs.py): an ordinary song is a 5, and only about one in fifty is a 9.
const SCALE=[[38,1.5],[46,4],[50,5],[55,6],[60,7],[70,8.5],[80,9.5],[88,10]];
export function popularity(s){const x=Math.min(88,Math.max(38,s.love)),i=SCALE.findIndex(([a])=>x<=a)||1,[[a,p],[b,q]]=[SCALE[i-1],SCALE[i]];return p+(q-p)*(x-a)/(b-a)}
// The group's average for every song in ids: {song: {a: average, n: how many rated it}}. Everyone with a list counts, also when they aren't playing, and the guests in this room.
export function averages(taste,players,ids){
  const guests=players.filter(p=>!p.list).map(p=>p.rates||{}),out={};for(const id of ids){const v=[...DB.people.map(p=>taste?.[p.user]?.[id]),...guests.map(x=>x[id])].map(Number).filter(Boolean);if(v.length)out[id]={a:avg(v),n:v.length}}return out}
export const TRUST=[0,.6,.8,.9]; // how much the group's average counts with 0, 1, 2 and 3 or more ratings. The rest is popularity.
export const TOP=40; // points for a 10
export {GAPS,SCORES};
export const pointsOf=(q,gap=1.8)=>TOP*gap**(q-10);
// How good a song is, 0 to 10, the same for everyone
export function quality(s,meta){const p=popularity(s),g=meta?.cfg?.score==="pop"?null:meta?.group?.[sid(s)],w=g?TRUST[Math.min(3,g.n)]:0;return g?p*(1-w)+g.a*w:p}
// What someone thinks of a song: their rating of it, or of its show if they haven't rated the song.
export const opinion=(uid,p,s,taste)=>taste?.[uid]?.[sid(s)]||(p?.list&&ratingOf(p.list,s.id))||null;
const tensOf=song=>DB.people.map(p=>p.user).filter(u=>ratingOf(u,song.id)===10);
const choice=(meta,p,k)=>p?.[k]?.g===meta.seed?p[k]:null;
// Everything a player owns, strongest first. love: its quality. q: what it counts as under this game's scoring. pts: how much it adds to their team. move: what it can do in the fight.
export function setOf(uid,won,players,meta){
  const p=players[uid],{score="song",gap=1.8}=meta.cfg||{},qs=list(meta.qs);
  return(won[uid]||[]).map(x=>{const song=songOf(x.s);if(!song)return;const like=opinion(uid,p,song,meta.taste),love=quality(song,meta),q=score==="taste"?(love+(like??love))/2:love;return{...x,song,show:DB.anime[song.id],info:qs[x.r],love,like,q,tens:tensOf(song),pts:pointsOf(q,gap),move:moveOf(song)}}).filter(Boolean).sort((a,b)=>b.q-a.q||a.r-b.r)}
// The fight between everyone's songs (fight.js). bounty: {t, i}, which song has one. intro: ms before the first clash.
export function fight(meta,players,lots){const m={...meta,phase:"done"},t=tableOf(m,lots);const qs=list(meta.qs),teams=t.order.map(uid=>({uid,songs:setOf(uid,t.won,players,m).map(x=>({r:x.r,s:x.s,q:x.q,love:x.love,move:x.move,...(qs[x.r]?.z==="power"?{boost:true}:{})}))}));
  // One of the better half of all songs is wanted
  if(qs[0]?.bounty){const l=teams.flatMap(t=>t.songs).sort((a,b)=>b.q-a.q||(a.s<b.s?-1:1)),x=l[Math.floor(rng(meta.seed+"bounty")()*Math.ceil(l.length/2))];if(x)x.bounty=true}
  const f=fightOf(teams,meta.seed,meta.cfg?.gap),at=f.teams.map((t,k)=>[k,t.songs.findIndex(x=>x.bounty)]).find(x=>x[1]>=0);return{...f,bounty:at?{t:at[0],i:at[1]}:null,intro:M.intro+(at?M.bounty:0)}}
export const fightLen=f=>f.intro+timeline(f).len+M.out;
export function scoreAll(meta,players,lots){
  const m={...meta,phase:"done"},t=tableOf(m,lots),r1=x=>Math.round(x*10)/10,f=fight(meta,players,lots);
  return Object.fromEntries(t.order.map(u=>{const set=setOf(u,t.won,players,m);const i=f.teams.findIndex(y=>y.uid===u),rows=[["Songs",r1(set.reduce((s,x)=>s+x.pts,0))],["Fight",f.points[i]],...(t.stuck[u].length?[["Hot potato",-COST*t.stuck[u].length]]:[])];return[u,{rows,order:set.map(x=>x.r),fight:f.rank.indexOf(u)+1,total:r1(rows.reduce((s,x)=>s+x[1],0))}]}))}
// The same game under other settings. group: other ratings than the ones it started with.
export const rescore=(meta,players,lots,cfg,group)=>scoreAll({...meta,cfg:{...meta.cfg,...cfg},...(group?{group}:{})},players,lots);

// Who won: the points, then the fight, then the money left over
export function rankMix(meta,players,lots){
  const t=tableOf(meta,lots),final=meta.final||{};
  return{l:t.order.map(u=>({uid:u,p:players[u]||{name:"?"},songs:setOf(u,t.won,players,meta),left:t.money[u],stuck:t.stuck[u],fight:final[u]?.fight||9,total:final[u]?.total||0,rows:list(final[u]?.rows).map(x=>Object.values(x))})).sort((a,b)=>b.total-a.total||a.fight-b.fight||b.left-a.left)}}
export function mixMoments(meta,players,lots){
  const t=tableOf(meta,lots),all=t.order.flatMap(u=>t.won[u].filter(x=>!x.free).map(x=>({...x,u:x.sw||u,song:songOf(x.s)}))) /* whoever paid for it, also when it was swapped */,name=u=>players[u]?.name,out=[],good=x=>quality(x,meta),top=all.slice().sort((a,b)=>b.c-a.c)[0],deal=all.filter(x=>x.c<=10).sort((a,b)=>good(b.song)-good(a.song))[0],worst=all.filter(x=>x.c>=10).sort((a,b)=>good(a.song)-good(b.song))[0],gone=t.unsold.map(x=>songOf(x.s)).sort((a,b)=>good(b)-good(a))[0];
  if(top)out.push(["Biggest splurge",`${name(top.u)} paid $${top.c} for ${top.song.n}.`,top.s]);
  if(deal&&good(deal.song)>=6)out.push(["Best bargain",`${name(deal.u)} got ${deal.song.n} for $${deal.c}.`,deal.s]);
  if(worst&&worst!==top&&good(worst.song)<=4)out.push(["Buyer's remorse",`${name(worst.u)} paid $${worst.c} for ${worst.song.n}.`,worst.s]);
  // From the fight: who took down the most, and the weakest song that beat a much stronger one
  const f=fight(meta,players,lots),kos={},upset=[];for(const c of f.clashes)for(const x of c.hits)if(x.ko){const one=x.by===c.a,by=one?[c.a,c.i]:[c.b,c.j],on=one?[c.b,c.j]:[c.a,c.i],a=f.teams[by[0]].songs[by[1]],b=f.teams[on[0]].songs[on[1]],k=by.join("_");kos[k]=(kos[k]||0)+1;if(b.q-a.q>=1.5)upset.push([b.q-a.q,by[0],a,b])}
  const [k,n]=Object.entries(kos).sort((a,b)=>b[1]-a[1])[0]||[],up=upset.sort((a,b)=>b[0]-a[0])[0];if(n>1){const [a,i]=k.split("_"),s=f.teams[a].songs[i];out.unshift(["Star of the fight",`${songOf(s.s).n} took down ${n} songs for ${name(f.teams[a].uid)}.`,s.s])}
  if(up)out.splice(1,0,["Biggest upset",`${name(f.teams[up[1]].uid)}'s ${songOf(up[2].s).n} beat ${songOf(up[3].s).n}.`,up[2].s]);
  if(f.bounty){const {t:bt,i:bi}=f.bounty,by=f.clashes.flatMap(c=>c.hits.filter(x=>x.ko&&(x.by===c.a?c.b===bt&&c.j===bi:c.a===bt&&c.i===bi)))[0],b=f.teams[bt].songs[bi];out.splice(1,0,by?["Bounty",`${name(f.teams[by.by].uid)} took down ${songOf(b.s).n} for 10 points.`,b.s]:["Never caught",`${songOf(b.s).n} had a bounty on it, and nobody took it down.`,b.s])}
  for(const w of t.swaps)out.push(["Swap",`${name(w.a)}'s ${songOf(w.x.s).n} for ${name(w.b)}'s ${songOf(w.y.s).n}.`,w.x.s]);
  const kept=t.order.find(u=>t.stuck[u].length);if(kept)out.push(["Stuck with it",`${name(kept)} kept ${songOf(t.stuck[kept][0].s).n}.`,t.stuck[kept][0].s]);
  if(gone)out.push(["Nobody took it",`${gone.n} from ${DB.anime[gone.id].t}.`,sid(gone)]);return out}
