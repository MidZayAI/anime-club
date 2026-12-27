// The draft's shared table, prices and budgets. Everything is worked out from the room's seed and picks, so every screen agrees.
import {DB,DONE,person,rng,shuffle} from "./core.js";

export const SLOTS=[["story","Story"],["lead","Main character",1],["rival","Villain or rival",1],["cast","Side cast"],["anim","Animation"],["art","Art style"],["world","World"],["music","Soundtrack"],["fight","Big moments"],["end","Ending"]];
const QUICK=["story","lead","rival","anim","music","end"];
export const slotsFor=m=>m.quick?SLOTS.filter(s=>QUICK.includes(s[0])):SLOTS;
export const list=o=>Object.values(o||{}).filter(Boolean);
export const budgetOf=m=>m.quick?60:100;
// Finished shows, one per franchise, using the season this person scored highest.
const pools=new Map();
export function poolFor(user){if(pools.has(user))return pools.get(user);const best=new Map();for(const r of person(user)?.rows||[]){if(r.status!==DONE||r.a.x||!r.a.c)continue;const o=best.get(r.a.f);
  if(!o||r.score>o.score||(r.score===o.score&&(r.a.p||0)>(o.a.p||0)))best.set(r.a.f,r)}
  const out=[...best.values()].sort((x,y)=>y.score-x.score||x.a.t.localeCompare(y.a.t));pools.set(user,out);return out}

// How good a show is in a slot, from data/scores.json. Never shown before the draft is over.
export const slotScore=(id,slot)=>DB.scores.shows[id]?.[DB.scores.slots.indexOf(slot)]??5.5;
// This person's rating of a show: null if they never listed it, 0 if they didn't rate it.
export function ratingOf(user,id){const f=DB.anime[id]?.f,done=poolFor(user).find(r=>r.a.f===f);if(done?.score)return done.score;
  const rows=(person(user)?.rows||[]).filter(r=>r.a.f===f&&!r.a.x);return rows.length?Math.max(...rows.map(r=>r.score||0)):null}
// What each rating adds: nothing in the middle, a lot at the edges.
export const POWER=[0,-4,-2.5,-1,-.25,0,.25,.5,1.25,2.5,4];
export const nudge=(user,id)=>POWER[ratingOf(user,id)||0];
export const scoreFor=(user,id,slot)=>Math.max(1,Math.min(10,slotScore(id,slot)+nudge(user,id)));

export function twist(meta){const [sale,up]=shuffle(slotsFor(meta).map(s=>s[0]),rng(meta.seed+"prices"));return{sale,up}}
// Prices follow overall reputation: where the show's AniList score ranks among everyone's shows. The slot doesn't matter, apart from the sale and markup.
const crowd=a=>a.a||a.m*10||65;let ranks=null;
const fame=id=>{ranks||=Object.keys(DB.scores.shows).map(i=>crowd(DB.anime[i]||{})).sort((x,y)=>x-y);const v=crowd(DB.anime[id]);return(ranks.filter(x=>x<v).length+ranks.filter(x=>x===v).length/2)/ranks.length};
const cost=x=>1+24*x**2.5;
export function priceOf(meta,id,slot){const t=twist(meta);return Math.max(1,Math.round(cost(fame(id))*(slot===t.sale?.6:slot===t.up?1.4:1)))}
// The score you'd expect for that money, to name the best bargain and the worst buy.
export const worth=c=>1+9*Math.min(1,((c-1)/24)**.4);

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
  // Deal around the drafters' lists in turn, so the longest list doesn't fill the table.
  const dealt=[];for(let k=0;dealt.length<skip+size&&deck.length;k++){const u=users[(k+i)%users.length],at=deck.findIndex(o=>o.by.some(b=>b.user===u));dealt.push(...deck.splice(Math.max(0,at),1))}
  const cards=dealt.slice(skip).map(o=>({...o,price:priceOf(meta,o.a.id,slot[0]),ten:o.by.find(b=>b.score===10)?.user,taken:gone.has(o.a.f)?list(state.picks)[gone.get(o.a.f)]?.uid||"?":null}));
  cards.sort((x,y)=>!!x.ten-!!y.ten);
  const left=cards.filter(c=>!c.taken).sort((x,y)=>x.price-y.price||x.a.id-y.a.id);if(left[0])left[0].price=1
  return{i,slot,cards,uid:seatAt(order,turn),turn};
}
export function autoPick(state){const t=table(state),c=t.cards.filter(c=>!c.taken).sort((x,y)=>x.price-y.price)[0];
  return{uid:t.uid,slot:t.slot[0],id:c?.a.id||0,c:c?1:0,...(c&&t.slot[2]&&c.a.ch?.length?{ch:0}:{})}}
