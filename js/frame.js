// The lobby both games share: who's here, what you're playing, and Start. lobby.js fills it in for the songs, draftlobby.js for the anime draft.
import {h,paint,tone} from "./core.js";
import {invite,joinForm,seatColor,whoAmI} from "./room.js";
import {needsTap,unlock} from "./clips.js";
import {textureOf} from "./songcard.js";

const ui={};
// Someone who has picked a name before goes straight in, unless it's taken here or the game has started. Returns their name while that's going on.
export function slipIn(room){
  const {meta}=room.state,known=whoAmI(),taken=known&&room.players().some(p=>p.online&&(p.list?p.list===known.list:p.name===known.name));
  if(!room.me()&&meta.phase==="lobby"&&known&&!taken&&ui.tried!==room.code){ui.tried=ui.joining=room.code;room.join(known).catch(()=>{}).finally(()=>{ui.joining="";room.redraw()})}
  return!room.me()&&ui.joining===room.code?known?.name||"you":""}
export const artFor=a=>({tex:textureOf(a.id),style:`--img:url("${a.b||a.l||a.c}");--col:${a.col||"#7a6cff"}`});
export const smallCards=(label,l)=>h("div.games",{role:"group","aria-label":label},l.map(({on,pic,title,say,go,...rest})=>h("button.game."+pic.tex,{"aria-pressed":String(on),style:pic.style,onclick:go,...rest},h("i.game-art",{"aria-hidden":"true"}),h("b",{},title),h("span",{},say))));

/* color: the page. title, say, facts, pic: the big card. inside: what's in it. below: under it, for the host. status, bad, start: the bar at the bottom.
   ready: what a seat says for someone who isn't you or the host. empty: how many seats are open. guestText: under the name buttons. */
export function frame(room,{color,cls="",title,say,facts,pic,inside,below,status,bad,start,ready=()=>"Ready",empty,guestText,onclick}){
  const {meta}=room.state,me=room.uid,players=room.players(),key=room.code+meta.seed;if(ui.room!==key)Object.assign(ui,{room:key,change:false});
  const shell=(bar,...k)=>h("section.block.lobby"+cls,{...tone(color),onclick},h("i.lb-back",{"aria-hidden":"true"}),h("div.wrap",{},h("div.lb-grid",{},...k)),bar&&h("div.lb-start",{},h("div.wrap",{},bar))),change=on=>{ui.change=on;room.redraw()};
  if(ui.change)return shell(null,h("div.lb-change",{},joinForm(room,{guestText,done:()=>change(false)}),h("button",{onclick:()=>change(false)},"Back")));
  const seat=p=>h("div.seat"+(p.online?"":".left"),{style:paint(seatColor(p))},h("b.name",{},p.name),h("span",{},[p.uid===me&&"You",p.uid===meta.host&&!room.solo&&"Host",!p.online&&"Left"].filter(Boolean).join(", ")||ready(p)),p.uid===me&&h("button",{"data-quiet":"",onclick:()=>change(true)},"Switch"));
  return shell(h("div.lb-bar",{},h("p"+(bad?".match.short":".match"),{role:"status"},status),start||needsTap()&&!!room.me()&&h("button.sound-on",{"data-quiet":"",onclick:()=>{unlock();setTimeout(()=>room.redraw(),60)}},"Tap for sound")),
    h("div.lb-who",{},h("h2",{},room.solo?"Playing alone":"Who's here"),h("div.board.seats",{},players.map(seat),Array.from({length:empty},()=>h("div.seat.open",{},h("b",{},"Empty seat"),h("span",{},"Send the code")))),!room.solo&&h("div.lb-code",{},invite(room))),
    h("div.lb-what",{},h("h2",{},"What we're playing"),h("div.now-game."+pic.tex,{style:pic.style},h("i.game-art",{"aria-hidden":"true"}),h("i.game-tex",{"aria-hidden":"true"}),h("i.ent-grain",{"aria-hidden":"true"}),
        h("div.now-top",{},h("h1",{},title),h("p.lead",{},say),h("dl",{},facts.map(([a,b])=>h("div",{},h("dt",{},a),h("dd",{},b))))),h("div.now-set",{},inside)),
      room.isHost()&&below))}
