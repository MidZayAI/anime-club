// What this browser has heard in the songs quiz and the playlist draft, so games bring new songs. No screens here.
// It's saved as one text, oldest game first: "song,song|song,song". A song that comes back moves to the newest game.
import {loadHeard,store} from "./core.js";
import {watchGallery} from "./room.js";
import {THEME} from "./theme.js";

const KEY="club-heard",get=()=>({seed:"",t:"",...store.get(KEY,{})});
const read=t=>String(t||"").split("|").map(g=>g.split(",").filter(Boolean)).filter(g=>g.length);
export const REST=3; // songs and shows from the last three games stay away
// What a player with a list heard in drafts this browser doesn't know about: on another device, or before the site remembered drafts. Oldest first.
let away=[],whose="";
export async function follow(user,cb){
  if(!user||whose===user)return;whose=user;away=[];const nights=(await loadHeard()).filter(x=>x.by.includes(user)).map(x=>({at:x.at,s:x.s}));if(whose!==user)return;away=nights;cb();
  watchGallery(g=>{if(whose!==user)return;away=[...nights,...Object.values(g||{}).filter(x=>x?.theme===THEME&&x.by===user&&x.heard).map(x=>({at:x.at,s:String(x.heard).split(",")}))].sort((a,b)=>a.at-b.at);cb()}).catch(()=>{})}
// This browser's own memory comes last, because it's the newest
export function myHeard(user=""){
  const x=get(),mine=new Set(read(x.t).flat()),seen=new Set();if(!user||user!==whose)return x.t;
  const older=away.filter(g=>g.at>(x.cut||0)).reverse().map(g=>g.s.filter(i=>!mine.has(i)&&!seen.has(i)&&seen.add(i))).filter(g=>g.length).reverse();
  return[...older.map(g=>g.join(",")),x.t].filter(Boolean).join("|")}
export const forget=()=>store.set(KEY,{seed:"",t:"",cut:Date.now()});
export function mark(seed,ids){
  const x=get(),games=read(x.t);ids=ids.filter(Boolean);if(x.seed===seed&&ids.every(i=>games.at(-1)?.includes(i)))return;
  const rest=games.map(g=>g.filter(i=>!ids.includes(i))),now=x.seed===seed&&games.length?rest.pop():[];
  store.set(KEY,{cut:x.cut||0,seed,t:[...rest.filter(g=>g.length),[...now,...ids]].map(g=>g.join(",")).join("|")})}
// {song: how many games ago somebody in the room last heard it}, 0 is the last game
export function heardBy(players){
  const ago=new Map();for(const p of players){const g=read(p.heard);g.forEach((l,i)=>{const n=g.length-1-i;for(const id of l)if(!(ago.get(id)<=n))ago.set(id,n)})}return ago}
