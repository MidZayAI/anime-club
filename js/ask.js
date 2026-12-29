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
export const ASK={anime:["What's it from?","coral","rings"],title:["Name this song","cobalt","slabs"],artist:["Who's singing?","pink","blobs"],who:["Whose favorite?","green","trio"],
  gave:["Who gave it that?","yellow","score","One of you rated this show"],char:["Which character?","#8b5cff","heads","Who is from this show?"],year:["What year?","#ff7a2f","days","When did this show come out?"],one:["Who gave it that?","#ffa3d1","score","One of you rated this song"],duel:["Which one did they like more?","#7be0c3","pair"],mean:["What's our score?","#b9a6ff","score","Your group's average for this song"],blur:["Blurry cover","night","haze","What's it from?"],
  back:["Backwards","#1fc8c8","arrows","What's it from?"],speed:["Wrong speed","#c8f03c","lines","What's it from?"],two:["Two at once","cream","pair","Pick both shows"],under:["Underwater","#0a55c4","bubbles","What's it from?"]};
export const askOf=q=>q.q==="duel"?`Which did ${q.u} rate higher?`:q.q==="gave"||q.q==="one"?`Who gave it a${q.n===8?"n":""} ${q.n}?`:ASK[q.q][0];
// A bonus takes over the whole screen, so nobody misses it while listening
const LOOKS={gold:"#ffc21a",prism:"#ffd4f1",glitch:"#14121f"};
export const look=q=>tone(LOOKS[q.c]||ASK[q.q][1]),cls=q=>`.ask.is-${ASK[q.q][2]}${q.c?".look."+q.c:""}`;
export const times=(q,open)=>q.c&&h("div.q-times."+q.c+(open?".open":""),{role:"img","aria-label":`${CARDS[q.c][0]} song, ${q.c==="glitch"&&!open?"bonus unknown":"times "+q.x}`},h("b",{},q.c==="glitch"&&!open?"x?":"x"+q.x),h("span",{},CARDS[q.c][0]));
export const shapes=q=>h("div.shapes",{"aria-hidden":"true","data-n":q?.q==="mean"?"?":q?.n,style:`--t:${-(Date.now()%120000)}ms`},h("i"),h("i"),h("i"),h("i"));

const SAY={gold:"This song is worth half as much again",prism:"This song is worth double",glitch:"Anything from nothing to triple. You can't lose points"};
let heard="";
// Between the last round and the countdown. Returns nothing once it's over.
export function bonus(room,q,later){
  const left=room.state.meta.roundAt-LEAD*1000-room.now();if(!q.c||left<=0)return null;const age=BONUS*1000-left,key=room.code+room.state.meta.seed+room.state.meta.round;
  if(age>=0&&heard!==key){heard=key;if(age<700)q.c==="glitch"?sfx.glitch():q.c==="prism"?sfx.lucky():sfx.shine(2)}
  const t=setInterval(()=>{if(room.now()>=room.state.meta.roundAt-LEAD*1000){clearInterval(t);room.redraw()}},50);later(t);
  return h("section.block.q-bonus"+cls(q),look(q),h("div.q-bonus-in",{style:`--late:${-Math.max(0,Math.round(age))}ms`},h("div.q-burst",{"aria-hidden":"true"}),h("p.q-bonus-name",{},CARDS[q.c][0]),h("h1",{},q.c==="glitch"?"x?":"x"+q.x),h("p.lead",{role:"status"},SAY[q.c])))}

/* The top half while a song plays. count: the countdown element. from: a line above the question. ins: who has answered, as players.
   fresh(uid): true the first time someone's name shows up. */
export function front({q,kick,note,count,ins=[],fresh,cover}){
  return h("div.q-hero"+(cover?".with-cover":""),{},shapes(q),wave(calm()),h("div.wrap.q-hero-in",{},h("p.kick",{},kick),h("h1.kind"+(q.q==="duel"?".long":""),{},askOf(q)),note&&h("p.lead.who-bid",{},note),h("div.q-hero-row",{},count,h("div.q-ins",{},ins.map(p=>h("span.q-in"+(fresh(p.uid)?".new":""),{style:paint(seatColor(p))},p.name))))),cover,times(q))}
// A cover that starts as a few blobs of color and gets sharp. at(): 0 to 1.
export function blurry(src,at){
  const c=h("canvas.q-blur",{width:240,height:360,role:"img","aria-label":"A blurry cover"}),small=document.createElement("canvas"),x=c.getContext("2d"),y=small.getContext("2d"),img=new Image();let last=0;
  const draw=()=>{const p=Math.max(0,Math.min(1,at())),w=p>=1?240:Math.round(3*50**(p**1.25));if(w!==last){last=w;const hh=Math.round(w*1.5);small.width=w;small.height=hh;const r=Math.max(w/img.width,hh/img.height),iw=img.width*r,ih=img.height*r;y.imageSmoothingQuality="high";y.drawImage(img,(w-iw)/2,(hh-ih)/2,iw,ih);x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";x.clearRect(0,0,240,360);x.drawImage(small,0,0,w,hh,0,0,240,360)}
    if(p<1)requestAnimationFrame(()=>c.isConnected&&draw())};
  img.onload=()=>requestAnimationFrame(draw);img.src=src;return h("div.q-blur-box",{},c)}
// The top half once the song is out. late: milliseconds since the reveal, below zero.
export function answer({q,late,art,banner,cover,kids}){
  return h("div.q-hero.out",{style:`--late:${late}ms;--art:${art||"#1d1a8c"};--art-ink:${onColor(art||"#1d1a8c")}`},banner&&h("img.q-hero-art",{src:banner,alt:""}),wave(calm()),h("div.wrap.q-hero-in",{},h("div.q-hero-cover",{},cover),h("div.info",{},kids)),times(q,true))}
