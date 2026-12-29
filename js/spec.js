// What a show is best at, next to every other show with songs, and how good it is there. It decides how a song's card looks and how it comes in. It never gives points. No screens here.
import {DB} from "./core.js";
import {slotScore} from "./market.js";

// name, texture (img/foil, style.css)
export const SPEC={anim:["Animation","speed"],art:["Art","brush"],story:["Story","pages"],world:["Setting","contour"],lead:["Main character","halftone"],rival:["Rival","claw"],cast:["Supporting cast","mosaic"],music:["Soundtrack","groove"],fight:["Fights","impact"],end:["Ending","dusk"]};
const KEYS=Object.keys(SPEC).filter(k=>k!=="art"&&k!=="rival"),made=new Map();let from=null,mean={},dev={};
function scale(){if(from===DB.songs)return;from=DB.songs;made.clear();const ids=[...new Set(DB.songs.map(s=>s.id))];
  for(const k of KEYS){const l=ids.map(i=>slotScore(i,k));mean[k]=l.reduce((a,b)=>a+b,0)/l.length;dev[k]=Math.sqrt(l.reduce((a,b)=>a+(b-mean[k])**2,0)/l.length)||1}}
// Every show has kept the look it had when the scores were rebuilt (tools/looks.json). Only newer ones work theirs out.
export function specOf(id){
  if(DB.songs.length)scale();if(made.has(id))return made.get(id);
  const k=DB.scores.looks[id]||KEYS.slice().sort((a,b)=>(slotScore(id,b)-mean[b])/dev[b]-(slotScore(id,a)-mean[a])/dev[a])[0],x={k,tex:SPEC[k][1]};
  made.set(id,x);return x}
