import {DB,block,h,isOld,load,loadLive,loadRest,pageColor} from "./core.js";
import {homePage} from "./stats.js";
import {comparePage} from "./compare.js";
import {personPage} from "./person.js";
import {openRoom,warm,watchGallery} from "./room.js";
import {draftHome,draftRoom,galleryPage} from "./draft.js";
import {enter,playedPage,seeGallery,watchBoard,whoPage} from "./solo.js";
import {enterDay,playedDay,watchDay,whoDay} from "./songday.js";
import {hush,songRoom,songsHome} from "./songs.js";
import {isMuted,setVolume,sfx,slider} from "./sound.js";
import {animate,still} from "./motion.js";

const app=document.getElementById("app");let leave=null,timers=[],visit=0,follow=null;
const clear=()=>{timers.forEach(clearInterval);timers=[]};
// Redraw while keeping focus, the text cursor and scrolled lists where they were.
function show(...nodes){
  const a=document.activeElement,id=a?.id,sel=id&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null,typed=id&&a.matches("input:not([type=checkbox])")?a.value:null;
  const kept=Object.fromEntries([...app.querySelectorAll("[data-keep]")].map(e=>[e.dataset.keep,[e.scrollTop,e.scrollLeft]]));
  app.replaceChildren(...nodes.flat(9).filter(Boolean));
  for(const e of app.querySelectorAll("[data-keep]"))if(kept[e.dataset.keep])[e.scrollTop,e.scrollLeft]=kept[e.dataset.keep];
  // The header takes the first section's color; the footer picks one that differs from the last.
  const tones=[...app.querySelectorAll("[data-tone]")],first=app.firstElementChild?.matches("[data-tone]")?tones[0]?.dataset.tone:"#ffd60a",last=tones.at(-1)?.dataset.tone;
  pageColor(first);
  // While a full-screen choice is open, the keyboard stays inside it.
  const modal=app.querySelector("[aria-modal]");for(const e of document.querySelectorAll("header,footer,#app>*"))e.inert=!!modal&&e!==modal;
  document.body.style.setProperty("--fbg",last==="#ff9be0"?"#ffd60a":"#ff9be0");
  const b=id&&document.getElementById(id);if(b){if(typed!=null)b.value=typed;b.focus({preventScroll:true});if(sel)try{b.setSelectionRange(...sel)}catch{}}
}
// First look at a page: slide it in and start its scroll effects.
function open(...nodes){show(...nodes);app.classList.remove("enter");void app.offsetWidth;app.classList.add("enter");animate(app)}
app.addEventListener("animationend",e=>e.target===app&&app.classList.remove("enter"));
// Never swap a button out from under a finger: hold redraws until it lifts.
let held=false,owed=null;const lift=()=>setTimeout(()=>{held=false;const f=owed;owed=null;f?.()});
app.addEventListener("pointerdown",e=>held=!!e.target.closest("button"));for(const e of["pointerup","pointercancel"])addEventListener(e,lift);
// Versions are written by tools/publish.py. Move to a new one when someone changes page or comes back to the tab, but never during a game or while typing.
const inRoom=()=>/^#(room|daily|practice|songday)-/.test(location.hash);let asked=Date.now();
async function refresh(){if(inRoom()||Date.now()-asked<2e4)return;asked=Date.now();const at=location.hash;
  if(await isOld()){if(location.hash===at&&!inRoom()&&!document.activeElement?.matches("input,select"))location.reload();else{sessionStorage.removeItem("club-build");asked=0}}}
document.addEventListener("visibilitychange",()=>document.visibilityState==="visible"&&refresh());
const goRoom=code=>{const to="#room-"+code;location.hash===to?route():location.hash=to};
async function route(){
  const my=++visit,[page,...rest]=(location.hash.slice(1)||"home").split("-"),arg=rest.join("-");
  leave?.();leave=null;clear();hush();still();let scene="";if(page!=="room")follow=null;
  const tab={stats:"stats",compare:"compare",versus:"compare",draft:"draft",daily:"draft",practice:"draft",gallery:"draft",songs:"songs",songday:"songs"}[page];
  document.querySelectorAll("nav a").forEach(a=>a.hash==="#"+tab?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  scrollTo({top:0,behavior:"instant"});
  if(["stats","compare","versus","home"].includes(page)){await loadLive();if(my!==visit)return}
  if(page==="stats"){const p=personPage(arg);open(p.nodes);leave=p.stop;return}
  if(page==="compare"||page==="versus"){const p=comparePage(arg);open(p.nodes);leave=p.stop;return} // old links say versus
  if(page==="draft"){const d=draftHome(goRoom),w=watchBoard(()=>my===visit&&d.fill(true));open(d.nodes);leave=w.stop;
    w.first.then(ok=>my===visit&&d.fill(ok));loadRest().then(()=>my===visit&&d.fill()).catch(()=>{});return}
  const wait=()=>show(block("yellow",h("p",{},"Connecting…"))),fail=()=>my===visit&&show(block("yellow",h("h1",{},"Couldn't connect"),h("p.lead",{},"Check your connection, then try again."),h("div",{style:"margin-top:24px"},h("button.go",{onclick:route},"Try again"))));
  if(["songs","songday","gallery","room","daily","practice"].includes(page)&&!DB.ready){wait();try{await loadRest()}catch(e){console.warn(e);return fail()}if(my!==visit)return}
  if(page==="songs"){warm();const d=songsHome(goRoom),w=watchDay(()=>my===visit&&d.fill(true));open(d.nodes);leave=w.stop;w.first.then(ok=>my===visit&&d.fill(ok));return}
  if(page==="gallery"){wait();try{const stop=await watchGallery(g=>my===visit&&(seeGallery(g),scene?show(galleryPage(g)):(scene="g",open(galleryPage(g)))));my===visit?leave=stop:stop()}catch{fail()}return}
  // Drawing a page can change the room (a clock that's already over), and that asks for a new drawing. It waits for this one, or the old page would end up on top
  let busy=false,again=null;const draw=room=>{if(busy){again=room;return}busy=true;try{paint(room)}finally{busy=false}if(again){const x=again;again=null;draw(x)}};
  const paint=room=>{if(my!==visit)return;if(held){owed=()=>draw(room);return}const s=room.state;
    if(!s?.meta)return show(block("yellow",h("h1",{},"No room with that code"),h("p.lead",{},"Check the 4 letters, or start a new one."),h("div.row",{style:"margin-top:24px"},h("a.btn.go",{href:"#draft"},"Anime draft"),h("a.btn",{href:"#songs"},"Songs quiz"))));
    const me=room.me();
    if(s.meta.next){if(document.querySelector(".showdown,.story")){room.redraw=()=>draw(room);return} // let the ending play out first
      if(me)follow={list:me.list||"",name:me.name,knows:me.knows||""};return goRoom(s.meta.next)}
    if(!me&&follow){const f=follow;follow=null;room.join(f).catch(()=>{});return} // rejoin as the same person after "again"
    if(me&&room.code==="SOLO")follow={list:me.list||"",name:me.name,knows:me.knows||""};
    clear();room.redraw=()=>draw(room);const page=(s.meta.game==="songs"?songRoom:draftRoom)(room,t=>timers.push(t)),now=s.meta.phase+s.meta.seed+!!me;if(now!==scene){if(scene)scrollTo({top:0,behavior:"instant"});scene=now;open(page)}else{still();show(page)}};
  if(page==="daily"||page==="practice"||page==="songday"){
    const songs=page==="songday";if(!DB.people.some(p=>p.user===arg))return open(songs?whoDay():whoPage(page));
    wait();if(await isOld())return location.reload();if(my!==visit)return;
    // New scores redraw the results, but never a game in progress.
    let now=null;const w=(songs?watchDay:watchBoard)(()=>my===visit&&now?.state?.meta?.phase==="done"&&draw(now));leave=w.stop;await w.first;if(my!==visit)return;
    try{const code=await(songs?enterDay(arg):enter(page,arg));if(my!==visit)return;if(!code)return open(songs?playedDay(arg):playedPage(arg));
      const stop=await openRoom(code,room=>draw(now=room)),both=()=>{stop();w.stop()};my===visit?leave=both:both()}catch(e){console.warn(e);fail()}
    return;
  }
  if(page==="room"&&/^([A-Z]{4})$/.test(arg.toUpperCase())){
    wait();
    if(arg.toUpperCase()!=="SOLO"&&await isOld())return location.reload();
    if(my!==visit)return;
    try{const stop=await openRoom(arg.toUpperCase(),draw);my===visit?leave=stop:stop()}catch{fail()}
    return;
  }
  open(homePage());
}
// The speaker opens a small panel with the volumes.
const speaker=document.getElementById("sound"),wave=()=>{const off=isMuted()||(!slider("music")&&!slider("back")&&!slider("fx"));speaker.setAttribute("aria-label","Volume");speaker.title="Volume";
  speaker.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/>${off?'<path d="M16 9.5l5 5m0-5l-5 5"/>':'<path d="M15.5 9a4.5 4.5 0 010 6M18.5 6.5a8 8 0 010 11"/>'}</svg>`};
const panel=h("div.volume",{id:"volume",hidden:true,role:"group","aria-label":"Volume"}),bars=[["music","Music"],["back","Background"],["fx","Sound effects"]].map(([k,t])=>{const n=h("span",{}),i=h("input",{type:"range",min:0,max:100,step:5,id:"vol-"+k,oninput:()=>{setVolume(k,i.value/100);fill()},onchange:()=>k==="fx"&&sfx.slot()});return{k,n,i,row:h("div",{},h("label",{for:"vol-"+k},t),n,i)}}),hushAll=h("button",{type:"button","data-quiet":"",onclick:()=>{setVolume("off",!isMuted());fill()}});
const fill=()=>{for(const b of bars){const v=Math.round(slider(b.k)*100);b.i.value=v;b.n.textContent=v+"%";b.i.style.setProperty("--v",v/100)}panel.classList.toggle("off",isMuted());hushAll.textContent=isMuted()?"Turn sound on":"Mute everything";wave()},shut=()=>{panel.hidden=true;speaker.setAttribute("aria-expanded","false")};
panel.append(...bars.map(b=>b.row),hushAll);speaker.after(panel);speaker.setAttribute("aria-expanded","false");speaker.setAttribute("aria-controls","volume");
speaker.onclick=()=>{if(panel.hidden){panel.hidden=false;speaker.setAttribute("aria-expanded","true");fill()}else shut()};fill();
addEventListener("pointerdown",e=>!panel.hidden&&!e.target.closest("#volume,#sound")&&shut());addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){shut();speaker.focus()}});
if(/^#(room-|daily|practice|songs|songday|gallery)/.test(location.hash))loadRest().catch(()=>{});
const dated=()=>document.getElementById("updated").textContent=`Lists updated ${DB.updated}.`;
try{await load();dated();loadLive().then(dated);addEventListener("hashchange",()=>{route();refresh()});route();setTimeout(()=>loadRest().catch(()=>{}),300)}
catch(e){console.error(e);show(block("yellow",h("h1",{},"The lists didn't load"),h("p.lead",{},"Refresh the page to try again.")))}
