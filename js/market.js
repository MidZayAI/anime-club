// Lists, ratings and prices, shared by the auction and the daily draft.
import {DB,DONE,person} from "./core.js";

// The slots of the old solo draft, for builds saved back then.
const SLOTS=[["story","Story"],["lead","Main character",1],["rival","Villain or rival",1],["cast","Side cast"],["anim","Animation"],["art","Art style"],["world","World"],["music","Soundtrack"],["fight","Big moments"],["end","Ending"]];
const QUICK=["story","lead","rival","anim","music","end"];
export const slotsFor=m=>m.quick?SLOTS.filter(s=>QUICK.includes(s[0])):SLOTS;
export const list=o=>Object.values(o||{}).filter(Boolean);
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
// For a show this person hasn't rated: what they'd probably give it, which is its average over the eight normal slots. Never more than an 8 or less than a 4, so their real favorites stay worth more.
export const guessOf=id=>{const v=DB.scores.shows[id]?.slice(0,8);return v?Math.min(8,Math.max(4,Math.round(v.reduce((a,b)=>a+b,0)/8))):0};
// What each rating adds: nothing in the middle, a lot at the edges.
export const POWER=[0,-4,-2.5,-1,-.25,0,.25,.5,1.25,2.5,4];
// Prices follow overall reputation: where the show's AniList score ranks among everyone's shows.
const crowd=a=>a.a||a.m*10||65;let ranks=null;
export const fame=id=>{ranks||=Object.keys(DB.scores.shows).map(i=>crowd(DB.anime[i]||{})).sort((x,y)=>x-y);const v=crowd(DB.anime[id]);return(ranks.filter(x=>x<v).length+ranks.filter(x=>x===v).length/2)/ranks.length};
export const cost=x=>1+24*x**2.5;
// The score you'd expect for that money, to name the best bargain and the worst buy.
export const worth=c=>1+9*Math.min(1,((c-1)/24)**.4);
