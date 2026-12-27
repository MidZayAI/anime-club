// Shared helpers and the loaded data.
export const DB={anime:{},people:[],songs:[],scores:{},signatures:{},byTitle:{},updated:""};
export async function load(){
  const get=f=>fetch("data/"+f,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(f);if(f==="people.json")DB.stamp=r.headers.get("last-modified");return r.json()});
  const [people,anime,songs,scores,signatures]=await Promise.all([get("people.json"),get("anime.json"),get("songs.json").catch(()=>[]),get("scores.json"),get("signatures.json").catch(()=>({}))]);
  for(const id in anime)anime[id].id=+id;
  DB.anime=anime;DB.songs=songs;DB.scores=scores;DB.signatures=signatures;DB.byTitle={};for(const id in anime)DB.byTitle[anime[id].t]??=anime[id];DB.updated=people.updated;
  DB.people=people.people.map(p=>({...p,on:onColor(p.color),rows:p.list.map(([id,status,score,eps])=>({a:anime[id],status,score,eps})).filter(r=>r.a)}));
}
export const WATCHING=1,DONE=2,HOLD=3,DROPPED=4,PLAN=6;
export const person=u=>DB.people.find(p=>p.user===u);

export function onColor(hex){const l=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*l[0]+.7152*l[1]+.0722*l[2]>.2?"#121216":"#ffffff"}
export const paint=(c)=>`--c:${/^#[0-9a-f]{6}$/i.test(c)?c:"#2347ff"};--on:${onColor(/^#[0-9a-f]{6}$/i.test(c)?c:"#2347ff")}`;

// Section colors. A block sets its own background and text color; everything inside follows.
export const TONES={cobalt:"#2347ff",coral:"#ff4d5e",yellow:"#ffd60a",green:"#00d68f",pink:"#ff9be0",cream:"#fff3d6",night:"#1d1a8c"};
export const tone=c=>{const hex=TONES[c]||c;return{style:`--bg:${hex};--ink:${onColor(hex)}`,"data-tone":hex}};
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
// Everyone in a room needs the same data. True when the site was updated after this page loaded; asks once per update, so it can't loop.
export async function isOld(){
  try{const r=await fetch("data/people.json",{method:"HEAD",cache:"no-store"}),now=r.ok&&r.headers.get("last-modified");
    if(!now||!DB.stamp||now===DB.stamp||sessionStorage.getItem("club-stamp")===now)return false;
    sessionStorage.setItem("club-stamp",now);return true}catch{return false}
}
