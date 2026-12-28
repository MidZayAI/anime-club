// The daily song quiz: the same 10 songs for everyone, one try a day. Also the ranking, streaks and days won.
// The game itself is the songs quiz (songs.js) with meta.day set. Scores go in the online gallery, where nobody can change them afterwards.
import {DB,block,h,num,paint,person,rng,shuffle,store} from "./core.js";
import {BASE,FIRST_KINDS,buildRounds,fam,poolOf,sid} from "./quiz.js";
import {backend,online as connected,startSolo,watchGallery} from "./room.js";
import {dayBefore,dayName,dayNumber,place,today} from "./solo.js";

const V=1,CFG={...BASE,tiers:[1,2,3,4],time:15,kinds:FIRST_KINDS},MIX={1:4,2:3,3:2,4:1}; // songs a day from each tier
// Every song in a tier comes up about once before any repeats, always in the same order, so repeats are weeks apart. A show never comes up twice in a day.
export function songsOf(day){
  const n=dayNumber(day),pool=poolOf(people(),CFG),used=new Set(),out=[];
  for(const t of[4,3,2,1]){const want=MIX[t],all=pool.filter(s=>s.lv===t).sort((a,b)=>sid(a)<sid(b)?-1:1),days=Math.floor(all.length/want),deck=shuffle(all,rng(`songday${t}`)),free=s=>!used.has(fam(s)),spare=shuffle(all,rng(`spare${t}-${day}`));
    for(let k=0;k<want;k++){const own=deck[n%days+k*days],s=free(own)?own:[...deck.slice(days*want),...spare].find(free);used.add(fam(s));out.push([s])}}
  return out}
const people=()=>DB.people.map(p=>({list:p.user,name:p.user}));
export const roundsOf=day=>buildRounds(people(),CFG,"none","songday-"+day,songsOf(day));
// If an update changes the songs in the middle of a day, scores from before aren't compared with scores from after.
export const deckOf=qs=>Math.floor(rng(JSON.stringify([V,qs]))()*2**31).toString(36);

let online=null,sending=false;
const waiting=()=>store.get("club-songday-out",{}),idOf=(day,who)=>`songday-${day}-${who}`;
const all=()=>[...Object.entries(online||{}),...Object.entries(waiting()).filter(([id])=>!Object.keys(online||{}).some(k=>k.startsWith(id+"_")))].map(([,x])=>x).filter(x=>x?.theme==="songs"&&x.day&&Number.isFinite(x.pts)&&person(x.by)).sort((a,b)=>a.at-b.at);
async function send(){
  if(sending)return;sending=true;
  try{const b=await backend(false);for(const [id,x] of Object.entries(waiting())){const key=`gallery/${id}_${b.uid}`,drop=()=>{const o=waiting();delete o[id];store.set("club-songday-out",o)};
    if(online?.[`${id}_${b.uid}`]){drop();continue}
    await b.put({[key]:x},[key]).then(drop,()=>{})}}
  catch{}sending=false}
export function watchDay(cb){
  let stop=null,gone=false,ok;const first=new Promise(r=>ok=r);
  watchGallery(g=>{online=g||{};send();ok(true);if(!gone)cb()}).then(s=>gone?s():stop=s).catch(()=>ok(false));setTimeout(()=>ok(false),4000);
  return{first,stop:()=>{gone=true;stop?.()}}}

// One day's scores, best first. The first score someone sends is the one that counts.
export function scoresOf(day){
  const by=new Map();for(const x of all())if(x.day===day&&!by.has(x.by))by.set(x.by,x);
  const l=[...by.values()],count={};for(const x of l)count[x.deck]=(count[x.deck]||0)+1;
  const deck=Object.keys(count).sort((a,b)=>count[b]-count[a])[0],same=l.filter(x=>x.deck===deck).sort((a,b)=>b.pts-a.pts);
  return{same:same.map(x=>({...x,place:1+same.filter(y=>y.pts>x.pts).length})),other:l.filter(x=>x.deck!==deck)}}
const winners=day=>{const {same}=scoresOf(day);return same.length>1?same.filter(x=>x.place===1):[]};
function career(user){
  const mine=new Set(all().filter(x=>x.by===user).map(x=>x.day)),days=new Set(all().filter(x=>x.day<today()).map(x=>x.day));let wins=0,streak=0;
  for(const d of days)if(winners(d).some(x=>x.by===user))wins++;
  for(let d=mine.has(today())?today():dayBefore(today());mine.has(d);d=dayBefore(d))streak++;
  return{wins,streak}}
const scoreOf=(day,who)=>{const {same,other}=scoresOf(day);return[...same,...other].find(x=>x.by===who)};
export function ranking(day,who){
  const {same,other}=scoresOf(day),rest=day===today()?DB.people.filter(p=>!scoreOf(day,p.user)):[];
  const row=(user,left,right)=>{const c=career(user),facts=[c.wins&&`${c.wins} ${c.wins===1?"day":"days"} won`,c.streak>1&&`${c.streak} days in a row`].filter(Boolean).join(", ");
    return h("div"+(user===who?".you":""),{},h("span.rank",{},h("b",{},left),h("span.dot",{style:paint(person(user).color)}),h("span",{},user,facts&&h("span.small",{},facts))),right)};
  return h("div.board.ranking",{},same.map(x=>row(x.by,place(x.place),h("span",{},h("b.points",{},num(x.pts)),` ${x.right} right`))),other.map(x=>row(x.by,"",h("span",{},`${num(x.pts)}, with different songs`))),rest.map(p=>row(p.user,"",h("span",{},"Hasn't played yet"))))}

const code=who=>"SONGDAY-"+who,saved=who=>store.get("club:rooms/"+code(who),null);
// Gets today's game ready and returns its room, or null if it was already played on another device.
export async function enterDay(who){
  const day=today(),old=saved(who)?.meta;store.set("club-list",who);
  if(old?.day!==day||old.v!==V){if(scoreOf(day,who))return null;const qs=roundsOf(day);
    await startSolo(code(who),{game:"songs",v:V,mine:who,day,phase:"ready",seed:`songday-${day}-${who}`,cfg:CFG,rule:"none",qs,deck:deckOf(qs),round:0,reveal:false},{name:who,list:who})}
  return code(who)}
// Called when a game ends. Saving twice does nothing.
export function saveDay(meta,{pts,right,marks}){
  const id=idOf(meta.day,meta.mine);if(waiting()[id]||scoreOf(meta.day,meta.mine))return;
  store.set("club-songday-out",{...waiting(),[id]:{theme:"songs",v:V,day:meta.day,by:meta.mine,name:`${meta.mine}'s songs`,pts,right,marks,deck:meta.deck,at:Date.now()}});send()}
export function resultOf(meta){
  const {same}=scoresOf(meta.day),mine=same.find(x=>x.by===meta.mine),n=same.length,tied=mine&&same.filter(x=>x.place===mine.place).length>1;
  return{first:mine?.place===1&&n>1,head:!connected?"All done":!mine||n<2?"First score of the day":mine.place===1?(tied?"Tied for first":"You're in first place"):`You're ${place(mine.place)} today`,place:n>1&&mine?`, ${place(mine.place)} of ${n} so far`:""}}
export const shareText=(x,where="")=>[`Anime club songs, ${dayName(x.day)}`,[...x.marks].map(m=>m==="1"?"🟩":"🟥").join(""),`${num(x.pts)} points, ${x.right} of ${x.marks.length} right${where}`,location.href.split(/[?#]/)[0]+"#songs"].join("\n");
export const copyShare=text=>{const b=h("button",{onclick:async()=>{try{await navigator.clipboard.writeText(text);b.textContent="Copied"}catch{b.textContent="Couldn't copy"}}},"Copy result");return b};

// Today's result when it was played somewhere else.
export function playedDay(who){const x=scoreOf(today(),who);return[block("yellow",h("div.stack.center",{},h("h1",{},"You've played today"),h("p.lead",{},`${num(x.pts)} points, ${x.right} right. There's one try a day, and new songs arrive at midnight.`),h("div.row.center",{},copyShare(shareText(x)),h("a.btn",{href:"#songs"},"Back to the songs quiz")))),
  block("pink",h("h2.title",{},"Today's ranking"),h("div",{style:"max-width:640px"},ranking(today(),who)))]}
export const whoDay=()=>block("yellow",h("div.stack.center",{},h("h1",{},"Who's playing?"),h("div.row.center",{},DB.people.map(p=>h("button.go",{style:`background:${p.color};color:${p.on}`,onclick:()=>location.hash="#songday-"+p.user},p.user)))));

// The daily part of the songs page. fill() runs again whenever a score arrives.
export function dayPanel(){
  const box=h("div",{});let got=null;
  const fill=state=>{got=state??got;const who=person(store.get("club-list",""))?.user,day=today(),old=who&&saved(who)?.meta,on=old?.day===day&&old.v===V,won=winners(dayBefore(day));
    box.replaceChildren(h("div.g2.wide",{},h("div.stack",{},h("h2.title",{style:"margin:0"},"Today's 10 songs"),h("p.lead",{},`${dayName(day)}. Everyone gets the same songs and one try.`),h("p",{},"Four easy, three medium, two hard and one brutal, in any order. You have 15 seconds for each."),
        h("div.stack",{style:"gap:8px"},h("b",{},"You are"),h("div.row",{role:"group","aria-label":"You are"},DB.people.map(p=>h("button",{"aria-pressed":String(p.user===who),onclick:()=>{store.set("club-list",p.user);fill()}},p.user)))),
        h("div.row",{},h("a.btn.go",{href:"#songday"+(who?"-"+who:"")},who&&(scoreOf(day,who)||on&&old.phase==="done")?"See today's results":on&&old.phase==="play"?"Continue daily quiz":"Play daily quiz"))),
      h("div.stack",{},...[got===false&&h("p",{},"Couldn't load your friends' scores. You can still play, and your score is sent once you're back online."),got===null?h("p",{},"Loading scores…"):ranking(day,who),
        won.length>0&&h("p",{},h("b",{},"Yesterday: "),`${won.map(x=>x.by).join(" and ")} won with ${num(won[0].pts)} points.`)].filter(Boolean))))};
  fill();return{node:block("yellow",box),fill}}
