// Rooms shared by the draft and the song game. State is one tree per room code.
// Two back ends with the same shape: Firebase (online) and this browser only (solo play, testing in several tabs).
import {firebaseConfig} from "./config.js";
import {DB,h,store} from "./core.js";
export const online=!!firebaseConfig;
const LETTERS="ABCDEFGHJKLMNPQRSTUVWXYZ";
export const newCode=()=>Array.from({length:4},()=>LETTERS[Math.floor(Math.random()*LETTERS.length)]).join("");

const dig=(t,path)=>path.split("/").reduce((o,k)=>o?.[k],t);
function plant(t,path,v){const ks=path.split("/"),last=ks.pop();let o=t;for(const k of ks)o=o[k]??={};v=kept(v);if(v===undefined)delete o[last];else o[last]=v}
// The online database drops empty lists and objects, and refuses undefined and some letters in names. Rooms on this computer do the same, so the checks notice.
function kept(v){
  if(v===undefined)throw Error("undefined can't be saved");if(v===null)return;if(typeof v!=="object")return v;
  const l=Object.entries(v).map(([k,x])=>{if(/[.#$/[\]]/.test(k))throw Error("a name can't be saved: "+k);return[k,kept(x)]}).filter(x=>x[1]!==undefined);
  return!l.length?undefined:Array.isArray(v)&&l.length===v.length?l.map(x=>x[1]):Object.fromEntries(l)}

function localBackend(){
  let uid=sessionStorage.getItem("club-uid");if(!uid){uid="t"+Math.random().toString(36).slice(2,10);sessionStorage.setItem("club-uid",uid)}
  const bus=new BroadcastChannel("anime-club"),key=p=>"club:"+p.split("/").slice(0,p.startsWith("rooms/")?2:1).join("/");
  const inner=p=>p.split("/").slice(p.startsWith("rooms/")?2:1).join("/");
  const subs=new Set();const tell=k=>{for(const s of subs)if(s.k===k)s.cb(store.get(k,null))};
  const turn={};
  bus.onmessage=({data:m})=>{if(!m.left)return tell(m);const k=key(m.left);if([...subs].some(s=>s.k===k)&&store.get(k,null))backend.put({[m.left]:false})};addEventListener("storage",e=>e.key&&tell(e.key)); // storage can lag behind the message, so listen to both
  const backend={uid,now:()=>Date.now(),stamp:()=>Date.now(),
    watch(path,cb){const s={k:key(path),cb};subs.add(s);cb(store.get(s.k,null));return()=>subs.delete(s)},
    // Other tabs see a save a moment later, and one of them saving before that would undo it. So a tab keeps its turn for 60 real ms, and can save again meanwhile.
    put(map,fresh=[]){const k=key(Object.keys(map)[0]),write=()=>{const t=store.get(k,null)||{};
        for(const f of fresh)if(dig(t,inner(f))!==undefined)throw Error("taken");
        for(const p in map)plant(t,inner(p),map[p]);store.set(k,t);bus.postMessage(k);turn[k]=(turn[k]||0)+1;tell(k)};
      return new Promise((ok,no)=>{const go=()=>{try{write();ok()}catch(e){no(e)}};if(turn[k])return go();
        navigator.locks.request(k,async()=>{go();for(let n=-1;turn[k]&&n!==turn[k];){n=turn[k];await new Promise(r=>AbortSignal.timeout(60).addEventListener("abort",r))}turn[k]=0})})},
    // A page that closes can't wait for its turn, so the tabs still in the room save it once more
    leave(path){const off=()=>{const k=key(path),t=store.get(k,null);if(t){plant(t,inner(path),false);store.set(k,t);bus.postMessage(k);bus.postMessage({left:path})}};addEventListener("pagehide",off);return()=>{removeEventListener("pagehide",off);off()}}};
  return backend
}
const at="https://www.gstatic.com/firebasejs/11.1.0/firebase-",parts=()=>Promise.all(["app.js","auth.js","database.js"].map(f=>import(at+f)));
export const warm=()=>{if(online)parts().catch(()=>{})}; // fetch the online code early, so starting a room is quick
async function fireBackend(){
  const [{initializeApp},{getAuth,signInAnonymously},d]=await parts();
  const app=initializeApp(firebaseConfig),{user}=await signInAnonymously(getAuth(app)),db=d.getDatabase(app);
  let skew=0;d.onValue(d.ref(db,".info/serverTimeOffset"),s=>skew=s.val()||0);
  return{uid:user.uid,now:()=>Date.now()+skew,stamp:()=>d.serverTimestamp(),
    watch:(path,cb)=>d.onValue(d.ref(db,path),s=>cb(s.val())),
    put:map=>d.update(d.ref(db),map), // "fresh" paths are enforced by the database rules
    leave(path){const r=d.ref(db,path),stop=d.onValue(d.ref(db,".info/connected"),s=>{if(s.val())d.onDisconnect(r).set(false).then(()=>d.set(r,true))});
      return()=>{stop();d.onDisconnect(r).cancel();d.set(r,false)}}};
}
let local,fire;
export const backend=solo=>online&&!solo?fire??=fireBackend().catch(e=>{fire=null;throw e}):local??=Promise.resolve(localBackend());

export async function createRoom(game,meta={},solo=false){const b=await backend(solo),code=solo?"SOLO":newCode(),at=`rooms/${code}`;
  const base={[at+"/meta"]:{game,host:b.uid,phase:"lobby",seed:Math.random().toString(36).slice(2),...meta}};
  if(solo)Object.assign(base,Object.fromEntries(["players","picks","claims","answers","votes","builds"].map(k=>[`${at}/${k}`,null])));
  await b.put(base,solo?[]:[at+"/meta"]);return code}

// Follow a room. onState gets the whole tree plus helpers; returns a function that leaves it.
// The daily draft and practice live in this browser under the person's name, so they carry on after closing the page.
const alone=code=>/^(DAILY|PRACTICE|SONGDAY)-/.test(code);
export async function startSolo(code,meta,player){const b=await backend(true),at=`rooms/${code}/`;
  await b.put({[at+"meta"]:{...meta,host:"me"},[at+"players"]:{me:{...player,at:Date.now(),online:true}},[at+"genres"]:null,[at+"left"]:null,[at+"lots"]:null,[at+"answers"]:null})}

export async function openRoom(code,onState,solo=code==="SOLO"||alone(code)){
  const b=await backend(solo),uid=alone(code)?"me":b.uid,at=`rooms/${code}/`;let state=null,quit=null,joining=false;
  const room={code,solo,uid,now:b.now,stamp:b.stamp,get state(){return state},
    put:(map,fresh=[])=>b.put(Object.fromEntries(Object.entries(map).map(([k,v])=>[at+k,v])),fresh.map(f=>at+f)),
    gallery:(id,v)=>b.put({["gallery/"+id]:v},["gallery/"+id]).then(()=>true,()=>false),
    players:()=>Object.entries(state?.players||{}).map(([uid,p])=>({uid,...p})).sort((x,y)=>(x.at||0)-(y.at||0)),
    me:()=>state?.players?.[uid],isHost:()=>state?.meta?.host===uid,
    async join(p){joining=true;await room.put({["players/"+uid]:{...p,at:room.me()?.at||b.stamp(),online:true}});quit??=b.leave(at+`players/${uid}/online`)}};
  const stop=b.watch(`rooms/${code}`,s=>{state=s;
    if(s?.players?.[uid]&&!joining){joining=true;quit??=b.leave(at+`players/${uid}/online`);if(!s.players[uid].online)room.put({[`players/${uid}/online`]:true})}
    if(s?.meta&&s.players?.[s.meta.host]?.online===false&&room.players().find(p=>p.online)?.uid===uid)room.put({"meta/host":uid}).catch(()=>{});
    onState(room)});
  return()=>{stop();quit?.()};
}
export async function watchGallery(cb){const b=await backend(false);return b.watch("gallery",cb)}

const PALETTE=["#7a3cff","#00a878","#ff8a00","#d6249f","#0092c8","#8a6a00"];
export const seatColor=p=>DB.people.find(x=>x.user===p.list)?.color||PALETTE[[...(p.uid||p.name)].reduce((s,c)=>s+c.charCodeAt(0),0)%PALETTE.length];

// Who you are, picked once and remembered in this browser: {list,name}, or null if you never chose.
export const whoAmI=()=>{const l=store.get("club-list",""),n=store.get("club-name","");return DB.people.some(p=>p.user===l)?{list:l,name:l}:store.get("club-guest",false)&&n?{list:"",name:n}:null};
const setMe=(list,name)=>{store.set("club-list",list);store.set("club-guest",!list);if(!list)store.set("club-name",name)};
const whoButton=(p,o={},...k)=>h("button.who-btn",{style:`background:${p.color};color:${p.on}`,...o},p.user,...k);
// The strip at the top of the songs page. cb runs after a change.
export function whoBar(cb){
  const box=h("div.who-bar",{role:"group","aria-label":"Who you are"});let open=false;
  const pick=(l,n)=>{setMe(l,n);open=false;fill();cb?.()},guest=()=>{const i=h("input",{id:"bar-name",maxlength:20,placeholder:"Guest name",autocomplete:"off","aria-label":"Guest name",value:store.get("club-name","")});return h("form.row",{onsubmit:e=>{e.preventDefault();const n=i.value.trim();n&&pick("",n)}},i,h("button",{},"Play as guest"))};
  const fill=()=>{const w=whoAmI();box.replaceChildren(...(w&&!open?[h("span",{},"Playing as"),h("b.q-in",{style:`--c:${seatColor(w)};--on:${DB.people.find(p=>p.user===w.list)?.on||"#fff"}`},w.name),h("button",{onclick:()=>{open=true;fill()}},"Switch")]:[h("b",{},"Who are you?"),...DB.people.map(p=>whoButton(p,{onclick:()=>pick(p.user,p.user)})),guest()]))};
  fill();return box}
// Name picker shown to anyone who opened a room but hasn't joined yet, or wants to switch. done runs after joining.
export function joinForm(room,{guestText,done}){
  const taken=new Set(room.players().filter(p=>p.online&&p.uid!==room.uid).map(p=>p.list));
  const name=h("input",{id:"guest-name",maxlength:20,placeholder:"Your name",autocomplete:"off",value:store.get("club-name","")});
  const err=h("p.err",{role:"alert"});
  const go=(l,n)=>{setMe(l,n);room.join({name:n,list:l}).then(done,()=>err.textContent="Couldn't join. Check your connection and try again.")};
  return h("div.stack",{},h("h2",{},"Who are you?"),
    h("div.row",{},DB.people.map(p=>whoButton(p,{disabled:taken.has(p.user),onclick:()=>go(p.user,p.user)},taken.has(p.user)&&h("small",{},"Already here")))),
    h("p.mute",{},guestText),
    h("form.row",{onsubmit:e=>{e.preventDefault();const n=name.value.trim();n?go("",n):err.textContent="Type a name first."}},h("div",{style:"flex:1 1 180px"},name),h("button",{},"Join as guest")),err);
}
export function invite(room){
  const url=location.href.split("#")[0]+"#room-"+room.code,b=h("button",{onclick:async()=>{try{await navigator.clipboard.writeText(url);b.textContent="Link copied"}catch{b.textContent=url}}},"Copy invite link");
  return h("div.stack",{},h("p.mute",{},"Room code"),h("div.code",{"data-in":"pop"},room.code),h("div.row",{},b),!online&&h("p.small.mute",{},"Online rooms aren't connected yet, so this code only works in other tabs of this browser."));
}
