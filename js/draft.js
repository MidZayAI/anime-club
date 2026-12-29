// The draft page and the Gallery. The auction is in stage.js, the daily draft in solo.js.
import {keep} from "./bgm.js";
import {DB,block,h,paint,pic,store} from "./core.js";
import {list,slotsFor} from "./market.js";
import {VERSION,auctionRoom,board,fresh,outdated} from "./stage.js";
import {dailyWall,practice,soloHome,soloRoom} from "./solo.js";
import {createRoom,whoBar} from "./room.js";
import {slipIn} from "./frame.js";
import {draftLobby} from "./draftlobby.js";

export function draftHome(go){
  const solo=soloHome(),err=h("p.err",{role:"alert"}),code=h("input",{id:"join-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",class:"letters"});
  const start=()=>createRoom("draft",{v:VERSION}).then(go,()=>err.textContent="Couldn't make a room. Check your connection.");
  return{fill:solo.fill,nodes:[block("yellow",h("div.stack.center",{},whoBar(()=>solo.fill()),h("h1",{"data-in":""},"Build the perfect anime"),h("p.lead",{},"Pick what you're making, win the shows it needs, best anime wins."),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:start},"Draft with friends"),h("button",{onclick:()=>practice()},"Practice alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"join-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("pink",solo.day,h("p",{style:"margin-top:32px"},h("a.btn",{href:"#gallery"},"See past builds")))]}}

export function draftRoom(room,later){
  const {meta}=room.state;if(meta.solo)return soloRoom(room,later);if(room.solo)return outdated();if(meta.phase!=="lobby"||meta.v!==VERSION)return auctionRoom(room,later);
  const joining=slipIn(room);if(joining)return block("yellow",h("h1",{},"Anime draft"),h("p.lead",{},`Joining as ${joining}…`));
  fresh(room.code);keep();later(setInterval(keep,500));return room.me()?draftLobby(room):auctionRoom(room,later)}

// The first drafts had themes and other slots. The ones made with friends are online, the solo ones only in the browser that made them.
const THEMES={best:"The greatest anime of all time",romance:"The best romance",sad:"The saddest anime ever",hype:"The most hype battle anime",comfy:"The comfiest anime",funny:"The funniest anime",dark:"The darkest anime",fantasy:"The ultimate fantasy epic",scifi:"The best sci-fi",school:"The best school anime",weird:"The weirdest anime"};
const poster=(name,color,picks,meta,extra)=>h("div.poster",{style:paint(color)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid"+(meta.quick?".quick":""),{},slotsFor(meta).map(([k,label])=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],c=a&&p.ch!=null&&a.ch?.[p.ch];
  return h("figure",{},a?pic(a,{src:c?c[1]:a.c}):h("div.ph"),h("div",{style:"opacity:.85"},label,p?.c!=null&&` $${p.c}`),h("div",{},a?(c?`${c[0]} (${a.t})`:a.t):"Empty"))})),extra);

export function galleryPage(all){
  const newest=l=>l.sort((a,b)=>b.at-a.at),rooms=newest(list(all).filter(g=>g.theme==="auction")).slice(0,60),daily=dailyWall(),old=newest([...list(all),...store.get("club-solo",[]).map(g=>({...g,alone:true}))].filter(g=>THEMES[g.theme]));
  if(!rooms.length&&!old.length&&!daily.length)return block("pink",h("div.stack.center",{},h("h1",{},"Gallery"),h("p.lead",{},"No builds yet. Finish a draft and your anime lands here."),h("a.btn.go",{href:"#draft"},"Start a draft")));
  const parts=[[daily,"Daily drafts","",x=>x],[rooms,"Drafts with friends","",g=>board({name:String(g.name),color:g.color,picks:list(g.picks),genre:g.genre,pitch:g.pitch},h("p",{},`${g.pitch?"":`${g.title}, by ${g.by}. `}${g.final} points${g.won?", winner":""}`))],
    [old,"Older builds","From before the auction and the daily draft.",g=>poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme]}, ${g.alone?"drafted alone":"by "+g.by}. ${g.final} points${g.won?", winner":""}`))]].filter(p=>p[0].length);
  return parts.map(([l,t,note,show],i)=>block(["pink","cream","green"][i],!i&&h("h1.title",{},"Gallery"),h("h2.title",{},t),note&&h("p.lead",{style:"margin-bottom:24px"},note),h("div.g2.odd",{},l.map(show))))}
