// The question screen: big type over a sound wave that moves to the song, and the moment a bonus gets before it.
import {block,h,num,onColor,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";
import {wave} from "./clips.js";
import {CARDS} from "./quiz.js";

export const LEAD=4,BONUS=2.6; // seconds: countdown before a clip, and the bonus moment before the countdown
export const leadOf=q=>LEAD+(q?.c?BONUS:0);
// what it asks, its color and its shapes
export const ASK={anime:["What's it from?","coral","rings"],title:["Name this song","cobalt","slabs"],artist:["Who's singing?","pink","blobs"],who:["Whose favorite?","green","trio"]};
// A bonus takes over the whole screen, so nobody misses it while listening
const LOOKS={gold:"#ffc21a",prism:"#ffd4f1",glitch:"#14121f"};
export const look=q=>tone(LOOKS[q.c]||ASK[q.q][1]),cls=q=>`.ask.is-${ASK[q.q][2]}${q.c?".look."+q.c:""}`;
export const times=(q,open)=>q.c&&h("div.q-times."+q.c+(open?".open":""),{role:"img","aria-label":`${CARDS[q.c][0]} song, ${q.c==="glitch"&&!open?"bonus unknown":"times "+q.x}`},h("b",{},q.c==="glitch"&&!open?"x?":"x"+q.x),h("span",{},CARDS[q.c][0]));
export const shapes=()=>h("div.shapes",{"aria-hidden":"true",style:`--t:${-(Date.now()%120000)}ms`},h("i"),h("i"),h("i"),h("i"));

const SAY={gold:"This song is worth half as much again",prism:"This song is worth double",glitch:"Anything from minus the points to triple"};
let heard="";
// Between the last round and the countdown. Returns nothing once it's over.
export function bonus(room,q,later){
  const left=room.state.meta.roundAt-LEAD*1000-room.now();if(!q.c||left<=0)return null;const age=BONUS*1000-left,key=room.code+room.state.meta.seed+room.state.meta.round;
  if(age>=0&&heard!==key){heard=key;if(age<700)q.c==="glitch"?sfx.glitch():q.c==="prism"?sfx.lucky():sfx.shine(2)}
  const t=setInterval(()=>{if(room.now()>=room.state.meta.roundAt-LEAD*1000){clearInterval(t);room.redraw()}},50);later(t);
  return h("section.block.q-bonus"+cls(q),look(q),h("div.q-bonus-in",{style:`--late:${-Math.max(0,Math.round(age))}ms`},h("div.q-burst",{"aria-hidden":"true"}),h("p.q-bonus-name",{},CARDS[q.c][0]),h("h1",{},q.c==="glitch"?"x?":"x"+q.x),h("p.lead",{role:"status"},SAY[q.c])))}

/* The top half while a song plays. count: the countdown element. from: a line above the question. ins: who has answered, as players.
   fresh(uid): true the first time someone's name shows up. */
export function front({q,kick,note,count,ins=[],fresh}){
  return h("div.q-hero",{},shapes(),wave(calm()),h("div.wrap.q-hero-in",{},h("p.kick",{},kick),h("h1.kind",{},ASK[q.q][0]),note&&h("p.lead.who-bid",{},note),h("div.q-hero-row",{},count,h("div.q-ins",{},ins.map(p=>h("span.q-in"+(fresh(p.uid)?".new":""),{style:paint(seatColor(p))},p.name))))),times(q))}
// The top half once the song is out. late: milliseconds since the reveal, below zero.
export function answer({q,late,art,banner,cover,kids}){
  return h("div.q-hero.out",{style:`--late:${late}ms;--art:${art||"#1d1a8c"};--art-ink:${onColor(art||"#1d1a8c")}`},banner&&h("img.q-hero-art",{src:banner,alt:""}),wave(calm()),h("div.wrap.q-hero-in",{},h("div.q-hero-cover",{},cover),h("div.info",{},kids)),times(q,true))}
