// The fight at the end of a playlist draft. Every song has health and power from its quality, and one move from its mood. No screens here.
// Everything comes from the seed, so every screen sees the same fight and a refresh lands in the same place.
import {REWARD} from "./twists.js";
import {DB,rng} from "./core.js";

/* Moves: what it's called, what it does, and the moods it belongs to (hype, somber, romantic, eerie, playful, epic, dreamy: md in data/songs.json). */
export const MOVES={
  hype:["Drop","Every third hit is huge",[1,-.4,-.2,0,0,.9,-.4]],
  chill:["Encore","Heals every third turn",[-.8,0,.4,-.3,0,-.4,1]],
  sad:["Comeback","Hits harder when it's hurt",[-.3,1.3,.4,0,-.7,0,0]],
  fun:["Sidestep","Dodges some hits",[.2,-.8,.1,-.4,1.4,-.2,0]],
  eerie:["Last word","Hits back when it falls",[.1,.2,-.4,1.5,-.2,.1,0]]};
// Which move a song has: the mood it's strongest in, compared with all the other songs, so every move is about as common
let from=null,moves=new Map();
export function moveOf(song){
  if(from!==DB.songs){from=DB.songs;moves=new Map();const keys=Object.keys(MOVES),v=keys.map(k=>new Map(DB.songs.map(s=>[s,MOVES[k][2].reduce((n,w,j)=>n+w*(s.md?.[j]??40),0)]).sort((a,b)=>a[1]-b[1]).map(([s],n)=>[s,n])));
    for(const s of DB.songs)moves.set(s,keys[v.reduce((b,m,i)=>m.get(s)>v[b].get(s)?i:b,0)])}
  return moves.get(song)||"hype"}

/* How strong a song is: 1 for an ordinary one (a 5). Health and power each get the root of it, so two songs that add up to one stronger song are an even fight with it. */
export const SOFT=.75,strength=(q,gap=1.8)=>(1+(gap-1)*SOFT)**(q-5);
export const HEALTH=100,POWER=46,LUCK=.6,CRIT=.14,REST=.12; // REST: what the winner of a clash gets back before the next one
export const KO=4,WIN=25; // points for taking down a song, and for the last team standing
/* teams: [{uid, songs: [{r, q, move, boost: twice the health, bounty: extra points for whoever takes it down}]}]. One clash at a time: two songs trade hits until one falls. The winner stays, as hurt as it is. With three teams the one that was waiting jumps in next, or else the loser's next song.
   Weakest songs first. Returns {teams: [{uid, songs with max and pow}], clashes, rank: [uid], best first, points: [what the fight earned each team]}.
   A clash: {a, i, b, j, stay, rest, wait, hits}: song i of team a against song j of team b. stay: the team whose song was already there, and rest the health it got back. wait: who's next in line.
   A hit: {by: team, d, k, hp, ko}: k is what kind (hit, big, crit, miss, heal, back), hp what the one it's about has left. A heal is about by, everything else about the other one. */
export function fightOf(teams,seed,gap){
  const r=rng(seed+"fight"),T=teams.map(t=>({uid:t.uid,at:0,songs:t.songs.map(s=>{const x=Math.sqrt(strength(s.q,gap)),max=Math.max(1,Math.round(HEALTH*x*(s.boost?2:1)));return{...s,max,hp:max,pow:POWER*x,n:0}}).sort((a,b)=>a.q-b.q||a.r-b.r)})),clashes=[],out=[];
  const up=i=>T[i].at<T[i].songs.length,front=i=>T[i].songs[T[i].at],line=T.map((t,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(i=>up(i)||(out.push(i),false));
  let a=line.shift(),b=line.shift(),stay=null,rest=0;
  while(a!=null&&b!=null){
    const A=front(a),B=front(b),c={a,i:T[a].at,b,j:T[b].at,stay,rest,wait:line[0]??null,hits:[]};clashes.push(c);A.n=B.n=0;
    let by=stay==null?(r()<.5?a:b):stay===a?b:a; // whoever jumps in hits first
    const land=(who,d,k)=>{const y=who===a?B:A;d=Math.max(1,Math.round(d));y.hp=Math.max(0,y.hp-d);c.hits.push({by:who,d,k,hp:y.hp,ko:!y.hp});return!y.hp};
    for(let n=0;A.hp&&B.hp;n++,by=by===a?b:a){
      const s=by===a?A:B,y=by===a?B:A,heat=1+n/12;s.n++;
      if(s.move==="chill"&&s.n===2&&s.hp<s.max){const d=Math.min(s.max-s.hp,Math.round(s.max*.38));s.hp+=d;c.hits.push({by,d,k:"heal",hp:s.hp})}
      if(y.move==="fun"&&r()<.17){c.hits.push({by,d:0,k:"miss",hp:y.hp});continue}
      const big=s.move==="hype"&&s.n%2===0||s.move==="sad"&&s.hp<s.max/2,crit=r()<CRIT,ko=land(by,s.pow*heat*(1-LUCK+2*LUCK*r())*(big?s.move==="sad"?1.4:1.45:1)*(crit?2:1),crit?"crit":big?"big":"hit");
      // Its last word. It never takes down the winner of the whole fight
      if(ko&&y.move==="eerie"){const over=!line.length&&T[by===a?b:a].at===T[by===a?b:a].songs.length-1,d=y.pow*.75;if(!over||s.hp>d)land(by===a?b:a,over?Math.min(d,s.hp-1):d,"back")}}
    const lost=[a,b].filter(x=>!front(x).hp),won=[a,b].find(x=>front(x).hp);for(const x of lost)T[x].at++;for(const x of lost){if(up(x))line.push(x);else out.push(x)}
    if(won!=null){stay=won;const x=line.shift();if(x==null)break;const s=front(won);rest=Math.min(s.max-s.hp,Math.round(s.max*REST));s.hp+=rest;won===a?b=x:a=x}else{stay=null;rest=0;a=line.shift();b=line.shift()}}
  const left=T.map((_,i)=>i).filter(up);
  return{teams:T.map(t=>({uid:t.uid,songs:t.songs.map(({hp,n,...s})=>s)})),clashes,rank:[...left,...out.reverse()].map(i=>T[i].uid),points:T.map((_,i)=>clashes.reduce((n,c)=>n+c.hits.reduce((m,x)=>m+(x.ko&&x.by===i?KO+(T[i===c.a?c.b:c.a].songs[i===c.a?c.j:c.i].bounty?REWARD:0):0),0),0)+(i===left[0]?WIN:0))}}

/* When everything happens, in milliseconds. Quick at first, slower for the last few clashes, and never much more than a minute.
   Returns {len, l: [{at, k, c: the clash, h: the hit, len}]}: in: the songs of a clash come in. hit: one hit, which lands at LAND of its time. ko: a song breaks. end: the last one standing. */
export const LAND=.42;
const BASE={in:760,hit:640,heal:520,big:1000,crit:980,back:900,miss:640,ko:820};
export function timeline(f){
  const l=[],n=f.clashes.length;let at=0;const add=(k,len,x)=>{l.push({at,k,len,...x});at+=len};
  f.clashes.forEach((c,i)=>{const left=n-1-i,slow=left===0?1.7:left<3?1.3:i<n*.4?.82:1;add("in",BASE.in*slow,{c});for(const h of c.hits){add("hit",BASE[h.k]*slow,{c,h});if(h.ko)add("ko",BASE.ko*(left?slow:2.2),{c,h})}});
  const s=Math.min(1.25,66000/Math.max(1,at));for(const x of l){x.at*=s;x.len*=s}return{len:at*s,l}}
