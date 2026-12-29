// What the finished games say about each player. The records come from data/history.json (before December 28, 2026) and the online gallery (js/results.js, and the anime drafts' own builds).
import {avg} from "./core.js";
import {THEME} from "./results.js";
import {list} from "./market.js";

// Rooms I used to test the live site. Their results never count.
const TESTS=new Set([]);
// One tidy list: {kind: mix, quiz, bid or anime, by, at, game, place, n, ...}
export function gather(past,gallery,names){
  const out=new Map(),builds={};
  for(const x of [...past,...Object.entries(gallery||{}).filter(([id,x])=>x?.theme===THEME&&!TESTS.has(id.split("-")[1])).map(x=>x[1])])if(names.includes(x.by)&&Number.isFinite(x.place)&&x.n>1)out.set(x.game+x.by,out.get(x.game+x.by)||x);
  for(const [id,x] of Object.entries(gallery||{}))if(x?.theme==="auction")(builds[id.slice(0,id.lastIndexOf("_"))]??=[]).push(x);
  for(const [game,l] of Object.entries(builds)){if(l.length<2)continue;const s=l.slice().sort((a,b)=>b.won-a.won||b.final-a.final);
    s.forEach((x,i)=>names.includes(x.by)&&out.set(game+x.by,{kind:"anime",by:x.by,at:x.at,game,place:i+1,n:l.length,with:s.filter(y=>y!==x).map(y=>y.by),total:x.final,title:x.title,build:x}))}
  return[...out.values()].sort((a,b)=>a.at-b.at)}

export const NAMES={mix:"Playlist draft",anime:"Anime draft",quiz:"Songs quiz"};
export const kindOf=x=>x.kind==="bid"?"quiz":x.kind;
export const wins=l=>l.filter(x=>x.place===1).length;
export const byKind=(all,u)=>Object.fromEntries(Object.keys(NAMES).map(k=>[k,all.filter(x=>x.by===u&&kindOf(x)===k)]));

// How much of the $100 is gone at each step of a playlist draft, on average, from 0 to 1.
export const STEPS=12;
export function spending(l){
  if(!l.length)return null;return Array.from({length:STEPS+1},(_,i)=>avg(l.map(x=>list(x.songs).filter(s=>(s.r+1)/x.of<=i/STEPS+1e-9).reduce((a,s)=>a+s.c,0))))}

// Every song someone bought: what it cost and what the group thinks of it. off: how much better it is than its price suggests.
export function buys(all,love){
  const l=all.filter(x=>x.kind==="mix").flatMap(x=>list(x.songs).filter(s=>s.c>0).map(s=>({...s,by:x.by,at:x.at,love:love(s.s)}))).filter(x=>x.love!=null);
  if(l.length<8)return[];const X=l.map(x=>Math.sqrt(x.c)),mx=avg(X),my=avg(l.map(x=>x.love)),b=X.reduce((s,x,i)=>s+(x-mx)*(l[i].love-my),0)/(X.reduce((s,x)=>s+(x-mx)**2,0)||1);
  return l.map((x,i)=>({...x,off:x.love-(my+b*(X[i]-mx))}))}
export const oneEach=l=>{const s=new Set();return l.filter(x=>!s.has(x.s)&&s.add(x.s))};

// Right answers for each kind of question. Naming the song or the artist is one kind.
export function answers(l){
  const m={};for(const x of l)for(const [k,[ok,n]] of Object.entries(x.kinds||{})){const q=k==="title"||k==="artist"?"name":k;m[q]??=[0,0];m[q][0]+=ok;m[q][1]+=n}
  return m}
export const share=m=>{const [a,b]=Object.values(m).reduce((s,x)=>[s[0]+x[0],s[1]+x[1]],[0,0]);return b?a/b:null};

// Everything an anime draft remembers about one show
export function drafted(all,id){return all.filter(x=>x.kind==="anime").flatMap(x=>list(x.build.picks).filter(p=>p.id===id).map(p=>({by:x.by,c:p.c,slot:p.slot,won:x.place===1})))}
