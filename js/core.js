// Shared helpers and the loaded data.
export const DB={anime:{},people:[],songs:[],scores:{},signatures:{},byTitle:{},updated:"",ready:false,live:null};
// index.html lists a fingerprint for every file, so a changed file gets a new address and an unchanged one comes from the browser's own copy.
const get=(f,x)=>{const v=window.FILES?.[f];return fetch("data/"+f+(v?"?v="+v:""),{cache:v?"default":"no-cache",...x}).then(r=>{if(!r.ok)throw Error(f);return r.json()})};
// First what every page needs, then the rest while the first page is already showing.
let first=null,rest=null;
export const load=()=>first??=Promise.all([get("people.json"),get("anime.json"),get("scores.json"),get("signatures.json").catch(()=>({}))]).then(([people,anime,scores,signatures])=>{
  DB.byTitle={};for(const id in anime){anime[id].id=+id;DB.byTitle[anime[id].t]??=anime[id]}
  DB.anime=anime;DB.scores=scores;DB.signatures=signatures;DB.updated=people.updated;
  DB.people=people.people.map(p=>({...p,on:onColor(p.color),rows:p.list.map(([id,status,score,eps])=>({a:anime[id],status,score,eps})).filter(r=>r.a)}))});
// Today's lists, for the Stats pages. Games keep the ones above, so cards and prices never change halfway through (tools/daily.py).
let fresh=null;
export const loadLive=()=>fresh??=load().then(()=>get("live.json")).then(({updated,people,anime})=>{
  for(const id in anime){anime[id].id=+id;DB.anime[id]??=anime[id]}const show=id=>DB.anime[id];
  DB.updated=updated;DB.live=people.map(p=>({...p,on:onColor(p.color),rows:p.list.map(([id,status,score,eps])=>({a:show(id),status,score,eps})).filter(r=>r.a)}))}).catch(()=>{});
// Song games from before results were saved online
let past=null;export const loadPast=()=>past??=get("history.json").catch(()=>{past=null;return[]});
export const folks=()=>DB.live||DB.people;
// Characters and songs, for rooms, the song game and the Gallery.
let nights=null;export const loadHeard=()=>nights??=get("heard.json").catch(()=>{nights=null;return[]}); // songs from drafts before the site remembered them
export const loadRest=()=>rest??=Promise.all([get("cast.json"),get("songs.json").catch(()=>[]),load()]).then(([cast,songs])=>{for(const id in cast)if(DB.anime[id])DB.anime[id].ch=cast[id];DB.songs=songs;DB.ready=true}).catch(e=>{rest=null;throw e});
export const WATCHING=1,DONE=2,HOLD=3,DROPPED=4,PLAN=6;
export const person=u=>DB.people.find(p=>p.user===u);

export function onColor(hex){const l=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*l[0]+.7152*l[1]+.0722*l[2]>.2?"#121216":"#ffffff"}
export const paint=(c)=>`--c:${/^#[0-9a-f]{6}$/i.test(c)?c:"#2347ff"};--on:${onColor(/^#[0-9a-f]{6}$/i.test(c)?c:"#2347ff")}`;

// Section colors. A block sets its own background and text color; everything inside follows.
export const TONES={cobalt:"#2347ff",coral:"#ff4d5e",yellow:"#ffd60a",green:"#00d68f",pink:"#ff9be0",cream:"#fff3d6",night:"#1d1a8c"};
export const tone=c=>{const hex=TONES[c]||c;return{style:`--bg:${hex};--ink:${onColor(hex)}`,"data-tone":hex}};
// The page's own color. Sections with .shift follow it, so a change fades everywhere at once.
export const pageColor=hex=>{const s=document.documentElement.style;s.setProperty("--page",hex);s.setProperty("--page-ink",onColor(hex))};
export const block=(c,...kids)=>h("section.block",tone(c),h("div.wrap",{},...kids));

// h("div.panel",{onclick},child,...) - text always goes in as text, never as markup
export function h(tag,props,...kids){
  const [name,...cls]=tag.split(".");const e=document.createElement(name||"div");if(cls.length)e.className=cls.join(" ");
  for(const [k,v] of Object.entries(props||{})){if(v==null||v===false)continue;
    if(k.startsWith("on")||k==="value"||k==="checked"||k==="disabled")e[k]=v;else e.setAttribute(k,v===true?"":v)}
  e.append(...kids.flat(9).filter(k=>k!=null&&k!==false));return e}
// A cover that opens the show on MyAnimeList. where: how it animates in. src: another picture, such as a character.
export const pic=(a,{src=a.c,where,lazy=true,alt=a.t}={})=>h("a.pic",{href:`https://myanimelist.net/anime/${a.id}`,target:"_blank",rel:"noopener",title:`${a.t} on MyAnimeList`,"data-in":where,"data-quiet":""},h("img",{src,alt:alt||a.t,loading:lazy?"lazy":null}));
export const cover=(a,extra)=>h("div.cover",{},a.c&&!a.x?pic(a):h("div.ph"),h("span",{},a.t),extra);

// Someone's top entries, one per franchise.
export const favorites=(rows,n)=>{const used=new Set();return rows.filter(r=>r.a.c&&!r.a.x).sort((a,b)=>b.score-a.score||b.a.m-a.a.m).filter(r=>!used.has(r.a.f)&&used.add(r.a.f)).slice(0,n)};

export function rng(seed){let x=2166136261;for(const c of seed){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}
  return()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
export function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export const avg=l=>l.length?l.reduce((s,x)=>s+x,0)/l.length:0;
export const num=n=>Math.round(n).toLocaleString("en-US");
export const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
// Is a newer version of the site out? Says yes once per version, so refreshing can't loop.
export async function isOld(){
  try{const mine=document.querySelector("meta[name=build]")?.content,r=await fetch(location.pathname+"?"+Date.now(),{cache:"no-store"}),now=r.ok&&(await r.text()).match(/name="build" content="(\w+)"/)?.[1];
    if(!mine||!now||now===mine||sessionStorage.getItem("club-build")===now)return false;
    sessionStorage.setItem("club-build",now);return true}catch{return false}
}
