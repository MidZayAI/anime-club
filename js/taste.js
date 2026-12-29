// What each player thinks of the songs: saving ratings from 1 to 10.
import {DB,h,paint,store} from "./core.js";
import {backend} from "./room.js";

// {user: {song: 1 to 10}}. Ratings that couldn't be saved online wait in this browser and are tried again next time.
let online={};const waiting=()=>store.get("club-rate-out",{});
export const ratings=()=>{const all=Object.fromEntries(DB.people.map(p=>[p.user,{...online[p.user]}])),w=waiting();for(const u in w)all[u]={...all[u],...w[u]};return all};
const settle=(user,id,n)=>{const w=waiting();if(w[user]?.[id]===n){delete w[user][id];if(!Object.keys(w[user]).length)delete w[user];store.set("club-rate-out",w)}};
const send=(user,id,n)=>backend(false).then(b=>b.put({[`ratings/${user}/${id}`]:n})).then(()=>settle(user,id,n));
export function rate(user,id,n){const w=waiting();(w[user]??={})[id]=n;store.set("club-rate-out",w);send(user,id,n).catch(()=>{})}
export async function watchRatings(cb){
  const b=await backend(false),w=waiting();for(const u in w)for(const id in w[u])send(u,id,w[u][id]).catch(()=>{});
  return b.watch("ratings",v=>{online=v||{};cb()})}

const scores=id=>Object.entries(ratings()).filter(([,l])=>l[id]).map(([u,l])=>[u,l[id]]);
// What your group makes of a song
export function groupLabel(id){
  const l=scores(id),v=l.map(x=>x[1]),hi=Math.max(...v),lo=Math.min(...v);if(!v.length)return"";
  if(v.length>1){if(lo>=8)return"Everyone loves it";if(hi<=4)return"Everyone hates it";if(hi-lo>=5)return"Splits the room"}
  if(hi===10)return`${l.find(x=>x[1]===10)[0]}'s favorite`;return lo<=2?`${l.find(x=>x[1]===lo)[0]} hates it`:""}

// One button for each rating. Others' ratings stay hidden until you've given yours.
export function rater(id,mine,others,pick,name){
  return h("div.rater",{role:"group","aria-label":`Rate ${name}`},h("div.nums",{},Array.from({length:10},(_,i)=>h("button",{"data-quiet":"","aria-pressed":String(mine===i+1),"aria-label":`${i+1} out of 10`,onclick:()=>pick(i+1)},i+1))),
    others.length>0&&h("p.small",{},mine?others.map(([n,c,v])=>h("span.by",{},h("span.dot",{style:paint(c)}),`${n} ${v}`)):`${others.length===1?"1 other has":others.length+" others have"} rated it. Rate it to see.`))}
