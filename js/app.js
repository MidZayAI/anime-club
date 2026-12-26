import {DB,h,load} from "./core.js";
import {homePage,statsPage,versusPage} from "./stats.js";
import {openRoom,watchGallery} from "./room.js";
import {draftHome,draftRoom,galleryPage} from "./draft.js";
import {hush,songRoom,songsHome} from "./songs.js";

const app=document.getElementById("app");let leave=null,timers=[],visit=0,follow=null;
const clear=()=>{timers.forEach(clearInterval);timers=[]};
// Redraw while keeping focus, the text cursor and scrolled lists where they were.
function show(...nodes){
  const a=document.activeElement,id=a?.id,sel=id&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null,typed=id&&a.matches("input:not([type=checkbox])")?a.value:null;
  const kept=Object.fromEntries([...app.querySelectorAll("[data-keep]")].map(e=>[e.dataset.keep,[e.scrollTop,e.scrollLeft]]));
  app.replaceChildren(...nodes.flat(9).filter(Boolean));
  for(const e of app.querySelectorAll("[data-keep]"))if(kept[e.dataset.keep])[e.scrollTop,e.scrollLeft]=kept[e.dataset.keep];
  const b=id&&document.getElementById(id);if(b){if(typed!=null)b.value=typed;b.focus({preventScroll:true});if(sel)try{b.setSelectionRange(...sel)}catch{}}
}
const goRoom=code=>{const to="#room-"+code;location.hash===to?route():location.hash=to};
async function route(){
  const my=++visit,[page,...rest]=(location.hash.slice(1)||"home").split("-"),arg=rest.join("-");
  leave?.();leave=null;clear();hush();if(page!=="room")follow=null;
  const tab={stats:"stats",versus:"versus",draft:"draft",gallery:"draft",songs:"songs"}[page];
  document.querySelectorAll("nav a").forEach(a=>a.hash==="#"+tab?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  scrollTo(0,0);
  if(page==="stats")return show(statsPage(arg));
  if(page==="versus")return show(versusPage(...arg.split("--")));
  if(page==="draft")return show(draftHome(goRoom));
  if(page==="songs")return show(songsHome(goRoom));
  const wait=()=>show(h("p.wrap.sec",{},"Connecting…")),fail=()=>my===visit&&show(h("section.wrap.sec.stack",{},h("h1",{},"Couldn't connect"),h("p.lead",{},"Check your connection, then try again."),h("div",{},h("button.go",{onclick:route},"Try again"))));
  if(page==="gallery"){wait();try{const stop=await watchGallery(g=>my===visit&&show(galleryPage(g)));my===visit?leave=stop:stop()}catch{fail()}return}
  if(page==="room"&&/^([A-Z]{4})$/.test(arg.toUpperCase())){
    wait();
    const draw=room=>{if(my!==visit)return;const s=room.state;
      if(!s?.meta)return show(h("section.wrap.sec.stack",{},h("h1",{},"No room with that code"),h("p.lead",{},"Check the 4 letters, or start a new one."),h("div.row",{},h("a.btn.go",{href:"#draft"},"Anime draft"),h("a.btn",{href:"#songs"},"Song rooms"))));
      const me=room.me();
      if(s.meta.next){if(me)follow={list:me.list||"",name:me.name,knows:me.knows||""};return goRoom(s.meta.next)}
      if(!me&&follow){const f=follow;follow=null;room.join(f).catch(()=>{});return} // rejoin as the same person after "again"
      if(me&&room.solo)follow={list:me.list||"",name:me.name,knows:me.knows||""};
      clear();room.redraw=()=>draw(room);show((s.meta.game==="songs"?songRoom:draftRoom)(room,t=>timers.push(t)))};
    try{const stop=await openRoom(arg.toUpperCase(),draw);my===visit?leave=stop:stop()}catch{fail()}
    return;
  }
  show(homePage());
}
try{await load();document.getElementById("updated").textContent=`Lists updated ${DB.updated}.`;addEventListener("hashchange",route);route()}
catch(e){console.error(e);show(h("section.wrap.sec",{},h("h1",{},"The lists didn't load"),h("p.lead",{},"Refresh the page to try again.")))}
