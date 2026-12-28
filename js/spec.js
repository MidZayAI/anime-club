// What a show is best at, next to every other show with songs, and how good it is there. It decides how a song's card looks and how it comes in. It never gives points. No screens here.
import {DB} from "./core.js";
import {slotScore} from "./market.js";

// name, texture (img/foil, style.css)
export const SPEC={anim:["Animation","speed"],art:["Art","brush"],story:["Story","pages"],world:["Setting","contour"],lead:["Main character","halftone"],rival:["Rival","claw"],cast:["Supporting cast","mosaic"],music:["Soundtrack","groove"],fight:["Fights","impact"],end:["Ending","dusk"]};
export const LEVELS=[7,8,9];
const KEYS=Object.keys(SPEC),made=new Map();let from=null,mean={},dev={};
function scale(){if(from===DB.songs)return;from=DB.songs;made.clear();const ids=[...new Set(DB.songs.map(s=>s.id))];
  for(const k of KEYS){const l=ids.map(i=>slotScore(i,k));mean[k]=l.reduce((a,b)=>a+b,0)/l.length;dev[k]=Math.sqrt(l.reduce((a,b)=>a+(b-mean[k])**2,0)/l.length)||1}}
export function specOf(id){
  scale();if(made.has(id))return made.get(id);
  const k=KEYS.slice().sort((a,b)=>(slotScore(id,b)-mean[b])/dev[b]-(slotScore(id,a)-mean[a])/dev[a])[0],score=slotScore(id,k),x={k,name:SPEC[k][0],tex:SPEC[k][1],score,level:1+LEVELS.filter(n=>score>=n).length};
  made.set(id,x);return x}
