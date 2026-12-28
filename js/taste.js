// What each player thinks of the songs: saving ratings from 1 to 10, and the Song taste part of Stats.
import {DB,avg,block,h,paint,person,pic,store} from "./core.js";
import {backend} from "./room.js";
import {ratingOf} from "./market.js";
import {songOf} from "./quiz.js";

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

const row=(id,n,note)=>{const s=songOf(id);return s&&h("div.fight",{},pic(DB.anime[s.id]),h("div",{},h("h3",{},s.n),h("p.small.mute",{},`${s.by}. ${DB.anime[s.id].t}`),note&&h("p.small",{},note)),h("b.solo",{},n))};
export function tasteOf(user){
  const mine=Object.entries(ratings()[user]||{}).filter(([id])=>songOf(id)).map(([id,n])=>({id,n,s:songOf(id)})),mean=avg(mine.map(x=>x.n)),group=(key,least)=>{const m=new Map();for(const x of mine){const k=key(x.s);if(k)m.get(k)?.push(x.n)??m.set(k,[x.n])}return[...m].filter(([,l])=>l.length>=least).map(([k,l])=>({k,n:l.length,avg:avg(l)})).sort((a,b)=>b.avg-a.avg)};
  const gaps=mine.map(x=>({...x,show:ratingOf(user,x.s.id)})).filter(x=>x.show).map(x=>({...x,gap:x.n-x.show})).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap)).filter(x=>Math.abs(x.gap)>=3);
  const fights=mine.flatMap(x=>scores(x.id).filter(([u])=>u!==user).map(([u,v])=>({...x,u,v,gap:Math.abs(x.n-v)}))).filter(x=>x.gap>=4).sort((a,b)=>b.gap-a.gap);
  return{mine,mean,artists:group(s=>s.by,2),years:group(s=>DB.anime[s.id].y&&Math.floor(DB.anime[s.id].y/5)*5,3),gaps,fights}}
export function tasteBlock(user){
  const t=tasteOf(user),sorted=t.mine.slice().sort((a,b)=>b.n-a.n),part=(name,rows)=>rows.length>0&&h("div",{},h("h2.title",{},name),rows);
  if(t.mine.length<3)return block("green",h("h2.title",{},"Song taste"),h("p.lead",{},t.mine.length?`${t.mine.length} rated so far. Rate a few more after a songs game to see what ${user} likes.`:`Nothing rated yet. Play a songs game and rate the songs at the end.`),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Play the songs quiz")));
  const love=sorted.filter(x=>x.n>=6).slice(0,5),hate=sorted.filter(x=>x.n<=5).slice(-5).reverse(),a=t.artists[0],y=t.years[0];
  return block("green",h("h2.title",{},"Song taste"),h("p.lead",{style:"margin-bottom:24px"},`${t.mine.length} songs rated, ${t.mean.toFixed(1)} on average.`,a&&a.avg>=7?` Favorite artist so far: ${a.k}.`:"",y?` Best years: ${y.k} to ${y.k+4}.`:""),
    h("div.g2.wide",{},part("Favorite songs",love.map(x=>row(x.id,x.n))),part("Least favorite",hate.map(x=>row(x.id,x.n))),
      part("Song against show",t.gaps.slice(0,4).map(x=>row(x.id,x.n,`${user} gave the show ${x.show}.`))),part("Biggest disagreements",t.fights.slice(0,4).map(x=>row(x.id,x.n,`${x.u} gave it ${x.v}.`)))))}
