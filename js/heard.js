// What this browser has heard in the songs quiz and the playlist draft, so games bring new songs. No screens here.
// It's saved as one text, oldest game first: "song,song|song,song". A song that comes back moves to the newest game.
import {store} from "./core.js";

const KEY="club-heard",get=()=>({seed:"",t:"",...store.get(KEY,{})});
const read=t=>String(t||"").split("|").map(g=>g.split(",").filter(Boolean)).filter(g=>g.length);
export const REST=3; // songs and shows from the last three games stay away
export const myHeard=()=>get().t;
export const forget=()=>store.set(KEY,{seed:"",t:""});
export function mark(seed,ids){
  const x=get(),games=read(x.t);ids=ids.filter(Boolean);if(x.seed===seed&&ids.every(i=>games.at(-1)?.includes(i)))return;
  const rest=games.map(g=>g.filter(i=>!ids.includes(i))),now=x.seed===seed&&games.length?rest.pop():[];
  store.set(KEY,{seed,t:[...rest.filter(g=>g.length),[...now,...ids]].map(g=>g.join(",")).join("|")})}
// {song: how many games ago somebody in the room last heard it}, 0 is the last game
export function heardBy(players){
  const ago=new Map();for(const p of players){const g=read(p.heard);g.forEach((l,i)=>{const n=g.length-1-i;for(const id of l)if(!(ago.get(id)<=n))ago.set(id,n)})}return ago}
