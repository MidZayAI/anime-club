// What everyone is making: the pitches, and the board that comes with each type of anime. No screens here.
import {DB,rng,shuffle} from "./core.js";
import {slotScore} from "./market.js";

const COMMON=["story","lead","cast","world","music","anim","end"];
// type: how it's said, its short name, its special slot, the two slots that count double, and what each half of a fit is worth.
// The points differ because some types are easier to build from our lists. tools/test/sim.js checks that they all win about equally often.
export const TYPES={
  romcom:["A rom-com","Rom-com","chem",["chem","lead"],3.5],
  slowburn:["A slow burn","Slow burn","chem",["chem","end"],3],
  harem:["Harem chaos","Harem chaos","laughs",["laughs","cast"],4.5],
  hype:["Pure hype","Hype","fights",["fights","anim"],3],
  dread:["Total dread","Dread","dread",["dread","story"],5.5],
  bittersweet:["Something bittersweet","Bittersweet","tears",["tears","end"],3],
  cozy:["Something cozy","Cozy","vibe",["vibe","world"],5],
  unhinged:["Something unhinged","Unhinged","weird",["weird","anim"],5.5]};
// place: how it's said, and what it adds to those points
export const PLACES={classroom:["in a classroom",0],city:["in the big city",-.5],home:["at home",0],kingdom:["in an old kingdom",0],magicschool:["at a magic academy",.5],hidden:["with hidden magic",-.5],otherworld:["in another world",.5],work:["at work",0],elite:["at an elite school",-.5]};
export const SLOTS={story:"Story",lead:"Main character/s",cast:"Supporting cast",world:"Setting",music:"Soundtrack",anim:"Animation",end:"Ending",
  chem:"Chemistry",laughs:"Funniest moments",fights:"Fights",dread:"The dread",tears:"The tearjerker",vibe:"The vibe",weird:"Strangest moment"};
// The places each type can go. Every pair has at least two shows that are both, and enough that are one of them.
const GOOD={hype:["hidden","kingdom","magicschool","city","work"],romcom:["classroom"],slowburn:["classroom","city","home"],harem:["classroom","home","magicschool","elite"],
  unhinged:["classroom","city","magicschool","otherworld","hidden"],dread:["city","otherworld","kingdom"],bittersweet:["city","kingdom","home"],cozy:["classroom"]};
export const PITCHES=Object.entries(GOOD).flatMap(([t,l])=>l.map(w=>`${t}-${w}`));

const split=p=>(p||"").split("-");
export const isPitch=p=>PITCHES.includes(p);
export const typeOf=p=>TYPES[split(p)[0]];
export const typeName=p=>typeOf(p)[1];
export const placeName=p=>PLACES[split(p)[1]][0];
export const pitchShort=p=>`${typeName(p)} ${placeName(p)}`;
export const pitchName=p=>isPitch(p)?`${typeOf(p)[0]} ${placeName(p)}`:"";
export const bigOf=p=>typeOf(p)[3];
// The board: the two big slots first, then the other six.
const boards=new Map();
// The picture on a pitch: a well-known show of that type, in that place if there are enough of them. It isn't dealt in games that offer the pitch, so the picture gives nothing away.
const pictures=new Map();
export function pictureOf(p){
  if(!pictures.size){const used=new Set(),all=Object.keys(DB.scores.badges).map(i=>DB.anime[i]).filter(a=>a?.b&&!a.x&&!Object.values(DB.signatures).some(l=>l.some(t=>DB.byTitle[t]?.f===a.f))).sort((a,b)=>b.p-a.p);
    for(const q of PITCHES){const both=all.filter(a=>fitOf(q,a.id)===2),l=both.length>4?both:all.filter(a=>DB.scores.badges[a.id][0]===split(q)[0]),a=l.find(a=>!used.has(a.f))||l[0];used.add(a.f);pictures.set(q,a)}}
  return pictures.get(p)}
export const boardOf=p=>{const t=split(p)[0];if(!boards.has(t)){const [,,own,big]=TYPES[t];boards.set(t,[...big,...[own,...COMMON].filter(k=>!big.includes(k))])}return boards.get(t)};
// The types of show that are the opposite of each type. One that also has nothing at all for the special slot clashes.
const CLASH={romcom:["dread","hype"],slowburn:["dread","hype"],harem:["dread","tearjerker","bittersweet"],hype:["cozy","slowburn"],dread:["cozy","romcom"],bittersweet:["harem","steamy","powertrip"],cozy:["dread","hype"],unhinged:["tearjerker","bittersweet","slowburn"]};
// These two are about quality, not about what the show is like, so nothing fits or clashes there.
const PURE=["anim","music"],GREAT=8,NOTHING=3;
// Main characters: [place in the show's cast, score, the types they suit]. Some pairs are iconic. All hand-made, from tools/characters.txt.
const LETTER={romcom:"r",slowburn:"s",harem:"h",hype:"y",dread:"d",bittersweet:"b",cozy:"c",unhinged:"u"};
export const mainsOf=id=>DB.scores.chars[id]||[];
export const picked=(id,ch)=>{const l=mainsOf(id),x=[].concat(ch??[]).map(i=>l.find(c=>c[0]===i)).filter(Boolean);return x.length?x:l.slice(0,1)};
export const isDuo=(id,ch)=>[].concat(ch??[]).length===2&&(DB.scores.duos[id]||[]).some(d=>d.every(i=>ch.includes(i)));
export const suits=(p,c)=>c[2].includes(LETTER[split(p)[0]]);
// How well a show fits: 2 the type and the place, 1 one of them, 0 neither, -1 it clashes.
// In a slot: a show that's great at the special thing fits the type there, and the main character slot goes by the characters (ch), who all have to suit it.
export function fitOf(p,id,slot,ch){
  if(PURE.includes(slot))return 0;const b=DB.scores.badges[id]||[],[t,w]=split(p),own=TYPES[t][2],here=b[1]===w;
  const type=slot==="lead"&&mainsOf(id).length?ch?picked(id,ch).every(c=>suits(p,c)):mainsOf(id).some(c=>suits(p,c)):b[0]===t||(slot===own&&slotScore(id,own)>=GREAT);
  return type?1+here:CLASH[t].includes(b[0])&&slotScore(id,own)<=NOTHING?here-1:+here}
export const stampOf=p=>typeOf(p)[4]+PLACES[split(p)[1]][1];
export const fitPoints=(p,id,slot,ch)=>fitOf(p,id,slot,ch)*stampOf(p);

// Three pitches for each player, from three different types. Nobody gets the same one, and the last game's (meta.seen) come up only when there's nothing else.
export function offers(meta,seats){
  const r=rng(meta.seed+"pitch"),seen=Object.values(meta.seen||{}),used={t:{},w:{}},left=shuffle(PITCHES,r),out=Array.from({length:seats},()=>[]),n=(o,k)=>o[k]||0;
  for(let i=0;i<3;i++)for(const mine of out){
    const cost=p=>{const [t,w]=split(p);return(mine.some(x=>split(x)[0]===t)?100:0)+(seen.includes(p)?20:0)+4*n(used.t,t)+n(used.w,w)};
    const p=left.reduce((a,b)=>cost(b)<cost(a)?b:a),[t,w]=split(p);left.splice(left.indexOf(p),1);mine.push(p);used.t[t]=n(used.t,t)+1;used.w[w]=n(used.w,w)+1}
  return out}
