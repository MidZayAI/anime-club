// Every finished song game leaves one record for each player with a list, in the online gallery next to the drafts. The Stats and Compare pages read them.
// kind: mix, quiz or bid. place: 1 is the winner, and n how many played. Written once: the database never lets a record change.
import {DB,store} from "./core.js";
import {list} from "./market.js";
import {THEME} from "./theme.js";
import {cfgOf,scoreGame,standings} from "./quiz.js";
import {heardIn} from "./twists.js";
import {rankMix,tableOf} from "./mix.js";

const r1=x=>Math.round(x*10)/10,named=o=>Object.keys(o).length?o:null;
// Everything worth keeping about how one player did, worked out from the room alone. null: nothing to save.
export function recordOf(state,uid,at){
  const {meta,players,lots,answers}=state,p=players?.[uid],qs=list(meta.qs);if(meta.phase!=="done"||!p?.list||!DB.people.some(x=>x.user===p.list)||meta.day)return null;
  const base={theme:THEME,by:p.list,at,game:meta.seed};
  if(meta.cfg?.mode==="mix"){
    if(!list(meta.order).includes(uid)||!meta.final?.[uid])return null;
    const {l}=rankMix(meta,players,lots),i=l.findIndex(x=>x.uid===uid),x=l[i],t=tableOf(meta,lots);if(l.length<2)return null;
    return{...base,kind:"mix",n:l.length,place:i+1,with:l.filter(y=>y.uid!==uid).map(y=>y.p.name),total:x.total,left:t.money[uid],each:6,gap:meta.cfg.gap,fight:x.fight,
      // fight: their place in the fight. s song, c price, r round, k its card, z the surprise round it came from, sw it came from a swap, so its price was someone else's
      songs:x.songs.map(y=>({s:y.s,c:y.sw?0:y.c,r:y.r,...(y.sw?{sw:1}:{}),...(qs[y.r]?.k?{k:qs[y.r].k}:{}),...(qs[y.r]?.z?{z:qs[y.r].z}:{})})),of:qs.length,heard:qs.slice(0,heardIn(meta)).map(q=>q.s).join(","),rows:Object.fromEntries(x.rows),
      // whom this player outbid on the last bid, and who outbid them
      beat:named(duels(state,uid,1)),lost:named(duels(state,uid,-1))}}
  const table=standings(meta,players,answers,lots).filter(x=>DB.people.some(y=>y.user===players[x.uid]?.list)||Object.values(answers||{}).some(a=>a?.[x.uid])),i=table.findIndex(x=>x.uid===uid),bid=cfgOf(meta).mode==="bid";if(table.length<2||i<0)return null;
  const kinds={};let time=0,timed=0;scoreGame(meta,players,answers,lots).forEach((r,k)=>{const x=r[uid];if(!x||x.sat)return;const q=qs[k].q;kinds[q]??=[0,0];kinds[q][1]++;if(x.ok)kinds[q][0]++;if(x.answered){time+=x.t;timed++}});
  const place=1+table.filter(x=>x.pts>table[i].pts).length;
  return{...base,kind:bid?"bid":"quiz",n:table.length,place,with:table.filter(y=>y.uid!==uid).map(y=>players[y.uid].name),total:table[i].pts,of:qs.length,heard:qs.slice(0,meta.round+1).flatMap(q=>[q.s,q.s2]).filter(Boolean).join(","),right:table[i].right,kinds,time:timed?r1(time/timed):0,
    // each bid this player won: seconds, twist, and whether they got it. For pricing the twists by how hard they really are.
    ...(bid?{hints:cfgOf(meta).hints,bids:scoreGame(meta,players,answers,lots).map(r=>r[uid]).filter(x=>x?.secs).map(x=>({n:x.secs,w:x.w,ok:x.ok?1:0}))}:{})}}
// dir 1: {list, or name without one: how often this player won against their last bid}. dir -1: the other way around.
function duels({meta,players,lots},uid,dir){
  const out={},qs=list(meta.qs);for(const [r,l] of Object.entries(lots||{})){if(!l?.sold||qs[r]?.z==="potato")continue; // throwing the potato isn't outbidding anyone
    const b=list(l.bids).slice(0,+l.sold.n||0),w=b.at(-1)?.uid,second=b.filter(x=>x.uid!==w).at(-1)?.uid;if(!second)continue;
    const other=dir>0?w===uid&&second:second===uid&&w;if(other&&players[other]){const k=players[other].list||players[other].name;out[k]=(out[k]||0)+1}}return out}

// Called on every redraw of a finished game. Only somebody who played it saves, and once.
const sent=new Set();
export function saveResult(room){
  const {meta}=room.state,key=`song-${room.code}-${meta.seed}`;if(room.solo||sent.has(key))return;
  const old=store.get("club-sent",[]);if(old.includes(key))return;const x=recordOf(room.state,room.uid,room.now());if(!x)return;sent.add(key);
  room.gallery(`${key}_${room.uid}`,JSON.parse(JSON.stringify(x))).then(ok=>ok?store.set("club-sent",[...store.get("club-sent",[]),key].slice(-40)):sent.delete(key))}
