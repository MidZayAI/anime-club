// The draft's shared table, prices and budgets. Everything is worked out from the room's seed and picks, so every screen agrees.
import {DB,DONE,person,rng,shuffle} from "./core.js";

export const SLOTS=[["story","Story"],["lead","Main character",1],["rival","Villain or rival",1],["cast","Side cast"],["anim","Animation"],["art","Art style"],["world","World"],["music","Soundtrack"],["fight","Big moments"],["end","Ending"]];
const QUICK=["story","lead","rival","anim","music","end"];
export const slotsFor=m=>m.quick?SLOTS.filter(s=>QUICK.includes(s[0])):SLOTS;
export const list=o=>Object.values(o||{}).filter(Boolean);
export const budgetOf=m=>m.quick?60:100;
export const TOP=9.6; // slot scores from here up count as the best of the best

// Finished shows, one per franchise, using the season this person scored highest.
const pools=new Map();
export function poolFor(user){if(pools.has(user))return pools.get(user);const best=new Map();for(const r of person(user)?.rows||[]){if(r.status!==DONE||r.a.x||!r.a.c)continue;const o=best.get(r.a.f);
  if(!o||r.score>o.score||(r.score===o.score&&(r.a.p||0)>(o.a.p||0)))best.set(r.a.f,r)}
  const out=[...best.values()].sort((x,y)=>y.score-x.score||x.a.t.localeCompare(y.a.t));pools.set(user,out);return out}

export const slotScore=(id,slot)=>DB.scores.shows[id]?.[1][DB.scores.slots.indexOf(slot)]??4;
// Your own rating moves a score by up to 1 point, by where it sits among all your ratings.
export function nudge(user,id){const rows=person(user)?.rows||[],mine=poolFor(user).find(r=>r.a.f===DB.anime[id]?.f)?.score;if(!mine)return 0;
  const all=rows.filter(r=>r.score);return 2*(all.filter(r=>r.score<mine).length+all.filter(r=>r.score===mine).length/2)/all.length-1}
export const scoreFor=(user,id,slot)=>Math.max(1,Math.min(10,slotScore(id,slot)+nudge(user,id)));

export function twist(meta){const [sale,up]=shuffle(slotsFor(meta).map(s=>s[0]),rng(meta.seed+"prices"));return{sale,up}}
export function priceOf(meta,id,slot){const t=twist(meta),x=(slotScore(id,slot)-1)/9;return Math.max(1,Math.round((1+24*x**2.5)*(slot===t.sale?.6:slot===t.up?1.4:1)))}

// First pick moves along one seat every slot.
export const seatAt=(order,turn)=>{const n=order.length;return order[(Math.floor(turn/n)+turn%n)%n]};
export const spent=(state,uid)=>list(state.picks).filter(p=>p.uid===uid).reduce((s,p)=>s+(p.c||0),0);
export const purse=(state,uid)=>budgetOf(state.meta)-spent(state,uid);
// The most someone can pay now while keeping $1 for every slot after this one.
export const maxPay=(state,uid)=>purse(state,uid)-(slotsFor(state.meta).length-list(state.picks).filter(p=>p.uid===uid).length-1);

// The cards for the slot being filled. The cheapest one left always costs $1, so nobody can get stuck.
export function table(state){
  const {meta}=state,order=list(meta.order),n=order.length,turn=list(state.picks).length,i=Math.floor(turn/n),slot=slotsFor(meta)[i];if(!slot)return null;
  const users=[...new Set(list(meta.lists))],shows=new Map(),gone=new Map();
  for(const [f,t] of Object.entries(state.claims||{}))if(t!=null)gone.set(+f,+t);
  for(const u of users)for(const r of poolFor(u)){const o=shows.get(r.a.f)||{a:r.a,by:[]};if(o.by.length&&(r.score>o.by[0].score))o.a=r.a;o.by.push({user:u,score:r.score});o.by.sort((x,y)=>y.score-x.score);shows.set(r.a.f,o)}
  const open=[...shows.values()].filter(o=>!(gone.get(o.a.f)<i*n)).sort((x,y)=>x.a.f-y.a.f),deck=shuffle(open,rng(meta.seed+"table"+i)),size=n===1?5:n+3,skip=meta.redeal===i&&deck.length>=size*2?size:0;
  const cards=deck.slice(skip,skip+size).map(o=>({...o,score:slotScore(o.a.id,slot[0]),price:priceOf(meta,o.a.id,slot[0]),ten:o.by.find(b=>b.score===10)?.user,taken:gone.has(o.a.f)?list(state.picks)[gone.get(o.a.f)]?.uid||"?":null}));
  cards.sort((x,y)=>!!x.ten-!!y.ten);
  const left=cards.filter(c=>!c.taken).sort((x,y)=>x.price-y.price||x.score-y.score);if(left[0]){left[0].steal=left[0].price>1;left[0].price=1}
  return{i,slot,cards,uid:seatAt(order,turn),turn};
}
export function autoPick(state){const t=table(state),c=t.cards.filter(c=>!c.taken).sort((x,y)=>x.price-y.price)[0];
  return{uid:t.uid,slot:t.slot[0],id:c?.a.id||0,c:c?1:0,...(c&&t.slot[2]&&c.a.ch?.length?{ch:0}:{})}}
