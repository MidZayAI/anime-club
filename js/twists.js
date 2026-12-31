// The surprise rounds of a playlist draft: one to three in a game, usually one, and never announced. The only one that can be on a big song is Behind the doors. q.z says which one a round is. No screens here.
import {rng} from "./core.js";

export const TWISTS={
  potato:["Hot potato","Pay to throw it away. Whoever keeps it loses 10 points."],
  blind:["Blind bid","One secret price each. The highest gets it."],
  doors:["Behind the doors","Bid first. Find out what it is after."],
  drop:["Price drop","The price is falling. The first to tap gets the song."],
  flip:["Double or nothing","Win the song, then flip a coin: free, or double the price."],
  power:["Power-up","This song fights with double health."],
  swap:["Swap","Two players trade a random song."],
  bounty:["Bounty","Knock this song out for 10 extra points."]};
export const ODDS=[.55,.32,.13]; // how often a game gets one, two and three of them
export const POOL=["potato","blind","doors","drop","flip","power"]; // equally likely
export const RARE={swap:.03,bounty:.3}; // swap: hardly ever, because it hurts. bounty: out of the games with more than one, so there's always a surprise during the bidding too
export const BEHIND=.5; // how often there's a big song behind the doors, with its whole entrance once somebody has won it. Otherwise it's anything else, even a hated one
export const THROW=2,COST=10,REWARD=10; // by how much every throw of the potato gets more expensive, the points it costs whoever keeps it, and what a bounty is worth
/* Marks the rounds. qs: the whole game's songs, r: a random number source. The bounty is in the fight, so it's on the first song (q.bounty).
   The potato is a hated song, and it comes while people still have money. A swap comes when people have songs. */
export function mark(qs,r){
  const n=qs.length,used=[],free=i=>i>=2&&i<n-1&&used.every(u=>Math.abs(u-i)>=3),plain=i=>!qs[i].e,any=l=>l[Math.floor(r()*l.length)],all=f=>qs.map((_,i)=>i).filter(f),one=i=>free(i)&&plain(i);
  const spots={potato:()=>all(i=>free(i)&&qs[i].e==="rust"&&i<=n*.65),doors:()=>{const big=r()<BEHIND?all(i=>free(i)&&qs[i].e&&qs[i].e!=="rust"):[];return big.length?big:all(i=>free(i)&&(plain(i)||qs[i].e==="rust"))},swap:()=>all(i=>one(i)&&i>=n*.5)};
  const kinds=POOL.map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),order=k=>k==="potato"?0:k==="doors"?1:2; // the picky ones choose their spot first
  // How many, and which. The other kinds step in when one finds no spot, so every game gets at least one
  const place=k=>{const i=any((spots[k]||(()=>all(one)))());if(i==null)return false;used.push(i);qs[i].z=k;return true};
  const x=r(),rare=r(),price=r();let left=1+(x>=ODDS[0])+(x>=ODDS[0]+ODDS[1]);if(left>1&&price<RARE.bounty){qs[0].bounty=true;left--}if(rare<RARE.swap&&place("swap"))left--;
  const first=kinds.slice(0,left).sort((a,b)=>order(a)-order(b));for(const k of[...first,...kinds.slice(left)])if(left>0&&place(k))left--;
  return qs}
// The price drop: it starts at from and falls by a dollar every STEP
export const STEP=350,HIGH=40,priceAt=(from,ms)=>Math.max(1,from-Math.max(0,Math.floor(ms/STEP))),dropLen=from=>from*STEP+1500;
// The coin of a round: true is free, false is double. Everyone's page knows it from the seed.
export const coin=(meta,r)=>rng(meta.seed+"coin"+r)()<.5;
// How many songs came up so far
export const heardIn=meta=>(+meta.round||0)+1;

/* The potato: {holder, price of the next throw, bids}. Every throw is a bid with to, whoever has it now. first: who gets it first. */
export const potatoOf=(lot,first)=>{const last=lot.bids.at(-1);return{holder:last?.to||first,next:(last?.c||0)+THROW}};
// The secret prices, best first. at: when they came in. The first of two equal ones wins.
export const sealed=answers=>Object.entries(answers||{}).map(([uid,x])=>({uid,c:Math.max(0,Math.floor(+x?.c||0)),at:+x?.at||0})).sort((a,b)=>b.c-a.c||a.at-b.at||(a.uid<b.uid?-1:1));
