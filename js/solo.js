// The daily draft: everyone gets the same cards once a day. Also practice games, the ranking and a record for each house rule.
// The game itself is the auction's (auction.js and stage.js) with meta.solo set. Scores go in the online gallery, where nobody can change them afterwards.
import {DB,block,h,paint,person,rng,shuffle,store} from "./core.js";
import {GENRES,RULES,SLOTS,baseScore,cardOf,deal,budget,drawRule,glitchOf,read,ruleName,ruleText,scoreBuild,tagOf} from "./auction.js";
import {board as build,cut,fresh,outdated,playing,recent} from "./stage.js";
import {backend,startSolo,watchGallery} from "./room.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";

const V=3; // goes up when scores from before an update can't be compared anymore. Records start over then.
const STEP=520,f=n=>n.toFixed(1),place=n=>n+(["th","st","nd","rd"][n%100>10&&n%100<14?0:n%10]||"th");

// Days follow each person's own clock, like the date on their phone.
export const today=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
const dayNumber=day=>{const [y,m,d]=day.split("-").map(Number);return Math.floor(Date.UTC(y,m-1,d)/864e5)};
const dayBefore=day=>{const [y,m,d]=day.split("-").map(Number);return today(new Date(y,m-1,d-1))};
const dayName=day=>{const [y,m,d]=day.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("en-US",{month:"short",day:"numeric"})};
// Every house rule comes up once before any repeats.
export const ruleOf=day=>{const keys=Object.keys(RULES),n=dayNumber(day);return shuffle(keys,rng("rules"+Math.floor(n/keys.length)))[n%keys.length]};
// past: shows from recent games, which practice avoids. The daily draft has none, since everyone gets the same cards.
const setup=(seed,rule,past)=>({seed,rule,...(past?.length?{past}:{}),solo:true,lists:DB.people.map(p=>p.user).sort(),order:["me"]});
// A fingerprint of the cards, their prices and their scores. If an update changes them in the middle of a day, scores from before aren't compared with scores from after.
export function deckOf(meta){const D=deal(meta,{}),g={solo:true,seed:meta.seed,rule:meta.rule,lists:meta.lists},r=rng(JSON.stringify([V,budget(meta.rule),Object.entries(D).map(([k,ids])=>ids.map(id=>[id,tagOf(g,id,ids),baseScore(id,k),cardOf(g,id).kind,glitchOf(g.seed,id)]))]));return Math.floor(r()*2**31).toString(36)}

// Scores: what's online, plus any that couldn't be sent yet.
let online=null,sending=false;
const waiting=()=>store.get("club-out",{});
const all=()=>[...Object.entries(online||{}),...Object.entries(waiting()).filter(([id])=>!Object.keys(online||{}).some(k=>k.startsWith(id+"_")))].map(([id,x])=>({...x,id}))
  .filter(x=>x.theme==="solo"&&ruleName(x.rule)&&Number.isFinite(x.final)&&person(x.by)).sort((a,b)=>a.at-b.at);
async function send(){
  if(sending)return;sending=true;
  try{const b=await backend(false);for(const [id,x] of Object.entries(waiting())){const key=`gallery/${id}_${b.uid}`,drop=()=>{const o=waiting();delete o[id];store.set("club-out",o)};
    if(online?.[`${id}_${b.uid}`]){drop();continue}
    await b.put({[key]:x},[key]).then(drop,()=>{})}}
  catch{}sending=false}
// Calls back with every change. The promise settles once scores have arrived, or after 4 seconds without a connection.
export function watchBoard(cb){
  let stop=null,gone=false,ok;const first=new Promise(r=>ok=r);
  watchGallery(g=>{online=g||{};send();ok(true);if(!gone)cb()}).then(s=>gone?s():stop=s).catch(()=>ok(false));setTimeout(()=>ok(false),4000);
  return{first,stop:()=>{gone=true;stop?.()}}}

// One day's scores, best first. The first score someone sends is the one that counts.
export function scoresOf(day){
  const by=new Map();for(const x of all())if(x.day===day&&!by.has(x.by))by.set(x.by,x);
  const l=[...by.values()],count={};for(const x of l)count[x.deck]=(count[x.deck]||0)+1;
  const now=day===today()?deckOf(setup("daily-"+day,ruleOf(day))):null,deck=now??Object.keys(count).sort((a,b)=>count[b]-count[a])[0];
  const same=l.filter(x=>x.deck===deck).sort((a,b)=>b.final-a.final);return{same:same.map(x=>({...x,place:1+same.filter(y=>y.final>x.final).length})),other:l.filter(x=>x.deck!==deck)}}
export const winnersOf=day=>{const {same}=scoresOf(day);return same.length>1?same.filter(x=>x.place===1):[]};
function career(user){
  const mine=new Set(all().filter(x=>x.day&&x.by===user).map(x=>x.day)),days=new Set(all().filter(x=>x.day&&x.day<today()).map(x=>x.day));let wins=0,streak=0;
  for(const d of days)if(winnersOf(d).some(x=>x.by===user))wins++;
  for(let d=mine.has(today())?today():dayBefore(today());mine.has(d);d=dayBefore(d))streak++;
  return{wins,streak}}
export const recordOf=(rule,except)=>all().filter(x=>x.v===V&&x.rule===rule&&(!except||!x.id.startsWith(except))).reduce((b,x)=>!b||x.final>b.final?x:b,null);

// Games are kept in this browser, one per person, so closing the page loses nothing and practice can't touch the daily draft.
const saved=(page,who)=>store.get(`club:rooms/${page.toUpperCase()}-${who}`,null);
let wanted=null;
const begin=(page,who,seed,rule,extra={},past)=>{const meta=setup(seed,rule,past);return startSolo(`${page.toUpperCase()}-${who}`,{game:"draft",v:V,mine:who,phase:"play",deck:deckOf(meta),startedAt:Date.now(),...extra,...meta},{name:who,list:who})};
// Gets the right game ready and returns its room, or null if today's was already played on another device.
export async function enter(page,who){
  const old=saved(page,who)?.meta,good=old?.v===V&&old.deck===deckOf(setup(old.seed,old.rule,old.past));store.set("club-list",who);
  if(page==="daily"){const day=today();if(!(good&&old.day===day)){if(scoresOf(day).same.concat(scoresOf(day).other).some(x=>x.by===who))return null;await begin(page,who,"daily-"+day,ruleOf(day),{day})}}
  else if(wanted||!good){const rule=RULES[wanted]?wanted:drawRule([old?.rule]);wanted=null;await begin(page,who,Math.random().toString(36).slice(2),rule,{},recent())}
  return`${page.toUpperCase()}-${who}`}
export function practice(rule){
  wanted=rule||"any";const who=person(store.get("club-list",""))?.user,to="#practice"+(who?"-"+who:"");
  if(location.hash===to&&who)enter("practice",who);else location.hash=to}
export const whoPage=page=>block("yellow",h("div.stack.center",{},h("h1",{},"Who's playing?"),h("p.lead",{},"Your own ratings decide what each show is worth to you."),
  h("div.row.center",{},DB.people.map(p=>h("button.go",{style:`background:${p.color};color:${p.on}`,onclick:()=>location.hash=`#${page}-${p.user}`},p.user)))));

const played=who=>{const {same,other}=scoresOf(today());return[...same,...other].find(x=>x.by===who)};
function ranking(day,who){
  const {same,other}=scoresOf(day),rest=day===today()?DB.people.filter(p=>![...same,...other].some(x=>x.by===p.user)):[];
  const row=(user,left,right)=>{const c=career(user),facts=[c.wins&&`${c.wins} ${c.wins===1?"day":"days"} won`,c.streak>1&&`${c.streak} days in a row`].filter(Boolean).join(", ");
    return h("div"+(user===who?".you":""),{},h("span.rank",{},h("b",{},left),h("span.dot",{style:paint(person(user).color)}),h("span",{},user,facts&&h("span.small",{},facts))),right)};
  return h("div.board.ranking",{},same.map(x=>row(x.by,place(x.place),h("b.points",{},f(x.final)))),other.map(x=>row(x.by,"",h("span",{},`${f(x.final)}, with different cards`))),rest.map(p=>row(p.user,"",h("span",{},"Hasn't played yet"))))}
const card=(x,note)=>build({name:String(x.name),color:person(x.by).color,picks:Object.values(x.picks||{}),genre:x.genre},h("p",{},note||`${x.title}. ${f(x.final)} points`));

// The top of the draft page. fill() runs again whenever a score arrives.
export function soloHome(){
  const play=h("a.btn.go",{href:"#daily"},"Play daily draft"),day=h("div",{}),rules=h("div.rules.records",{});let got=null;
  const fill=state=>{
    got=state??got;const who=person(store.get("club-list",""))?.user,now=today(),old=who&&saved("daily",who)?.meta,on=old?.day===now&&old.v===V;
    play.href="#daily"+(who?"-"+who:"");play.textContent=who&&(played(who)||(on&&old.phase==="done"))?"See today's results":on?"Continue daily draft":"Play daily draft";
    const before=dayBefore(now),won=winnersOf(before),rule=RULES[ruleOf(now)][0];
    day.replaceChildren(...[h("div.g2.wide",{},h("div.stack",{},h("h2.title",{style:"margin:0"},"Today's draft"),h("p.lead",{},`${dayName(now)}. House rule: ${rule}.`),
        h("p",{},`Everyone gets the same cards and one try. You have $${budget(ruleOf(now))} for eight shows, so you can't always afford the best one.`),
        h("div.stack",{style:"gap:8px"},h("b",{},"You are"),h("div.row",{role:"group","aria-label":"You are"},DB.people.map(p=>h("button",{"aria-pressed":String(p.user===who),onclick:()=>{store.set("club-list",p.user);fill()}},p.user))))),
      h("div.stack",{},got===false&&h("p",{},"Couldn't load your friends' scores. You can still play, and your score is sent once you're back online."),got===null?h("p",{},"Loading scores…"):ranking(now,who),
        won.length>0&&h("p",{},h("b",{},"Yesterday: "),`${won.map(x=>x.by).join(" and ")} won with ${f(won[0].final)} points.`))),
      won.length>0&&DB.ready&&h("div.g2.odd",{style:"margin-top:28px"},won.map(x=>card(x)))].filter(Boolean));
    rules.replaceChildren(...Object.entries(RULES).map(([k,[t]])=>{const r=recordOf(k);return h("div",{},h("b",{},t),h("span",{},ruleText(k,true)),h("div.record",{},h("span",{},r?[h("b.points",{},f(r.final)),` ${r.by}`]:"No record yet"),h("button",{"aria-label":`${r?"Beat":"Set"} the ${t} record`,onclick:()=>practice(k)},r?"Beat it":"Set it")))}));
  };
  fill();return{play,day,rules,fill}}

// Colors for how much each slot earned, so a shared result gives nothing away.
const squares=rows=>rows.map(r=>r.points>=16?"🟩":r.points>=8?"🟨":"🟥").join("");
function copy(text){const b=h("button",{onclick:async()=>{try{await navigator.clipboard.writeText(text);b.textContent="Copied"}catch{b.textContent="Couldn't copy"}}},"Copy result");return b}
function friends(who){const {same,other}=scoresOf(today()),l=[...same,...other].filter(x=>x.by!==who);
  return[block("pink",h("h2.title",{},"Today's ranking"),h("div",{style:"max-width:640px"},ranking(today(),who))),l.length>0&&block("cream",h("h2.title",{},"What the others built"),h("div.g2.odd",{},l.map(x=>card(x))))]}
// Today's result when it was played somewhere else.
export function playedPage(who){const x=played(who);return[block("yellow",h("div.stack",{},h("div.center",{},h("h1",{},"You've played today"),h("p.lead",{},"There's one try a day. New cards arrive at midnight.")),h("div.g2.odd",{},card(x)),
  h("div.row.center",{},h("button.go",{onclick:()=>practice()},"Practice"),h("a.btn",{href:"#draft"},"Back to the draft")))),friends(who)]}

const ui={};
export function soloRoom(room,later){
  const s=room.state,{meta}=s,who=meta.mine;
  if(meta.v!==V||!person(who))return outdated();
  fresh(room.code+meta.seed);
  if(meta.phase==="play")return playing(room,later);
  const g=read(s,Infinity);if(g.phase!=="over")return outdated();
  const r=scoreBuild(g,"me"),final=Math.round(r.total*10)/10,id=meta.day?`day-${meta.day}-${who}`:`rec-${meta.rule}-${meta.seed}-${who}`;
  const record=recordOf(meta.rule,id),best=all().filter(x=>x.v===V&&x.rule===meta.rule&&x.by===who&&!x.id.startsWith(id)).reduce((m,x)=>Math.max(m,x.final),0),top=!record||final>record.final;
  // Daily scores always count. Practice is only kept when it's this person's best for the rule.
  if(ui.saved!==id&&(meta.day||final>best)){ui.saved=id;if(!Object.keys(online||{}).some(k=>k.startsWith(id+"_"))){store.set("club-out",{...waiting(),[id]:{theme:"solo",v:V,...(meta.day?{day:meta.day}:{}),rule:meta.rule,by:who,name:`${who}'s anime`,color:person(who).color,genre:g.genres.me.g,title:r.id.title,picks:g.builds.me.map(cut),final,left:g.money.me,deck:meta.deck,at:room.now()}});send()}}
  const {same}=meta.day?scoresOf(meta.day):{same:[]},mine=same.find(x=>x.by===who),n=same.length,tied=mine&&same.filter(x=>x.place===mine.place).length>1,first=mine?.place===1;
  const head=!online?"All done":meta.day?(!mine||n<2?"First score of the day":first?(tied?"Tied for first":"You're in first place"):`You're ${place(mine.place)} today`):top?"New record!":final>best?"Your best yet":"Good try";
  const why=!online?"You're offline. Your score is saved here and gets sent once you're back.":meta.day?(top?`That's also the ${RULES[meta.rule][0]} record.`:""):top?(record?`${record.by} had ${f(record.final)}.`:"You're the first to set one."):`The record is ${f(record.final)}, by ${record.by}.`;
  const end=SLOTS.length*STEP+320*r.combos.length,w=(wait,x={})=>({"data-in":"pop","data-sync":"","data-wait":wait,...x}),win=meta.day?first||top:top;
  if(ui.over!==id){ui.over=id;setTimeout(()=>{if(room.state?.meta?.seed!==meta.seed||!/^#(daily|practice)-/.test(location.hash))return;win?(sfx.win(),confetti()):sfx.lose()},calm()?300:end+2600)}
  const text=[`Anime club daily, ${meta.day&&dayName(meta.day)}`,`House rule: ${RULES[meta.rule][0]}`,squares(r.rows),`${f(final)} points${n>1?`, ${place(mine.place)} of ${n} so far`:""}`,location.href.split(/[?#]/)[0]+"#draft"].join("\n");
  return[block("yellow",h("div.stack",{},h("div.center",{},h("h1",w(end+2400),head),h("p.lead",{},`${meta.day?"Daily draft":"Practice"}. House rule: ${RULES[meta.rule][0]}`)),
    h("div.g2.odd",{},build({name:`${who}'s anime`,color:person(who).color,picks:g.builds.me,genre:g.genres.me.g,combos:r.combos},h("div.stack",{style:"gap:12px"},
      h("div",w(end),h("p.kick",{style:"font-size:clamp(20px,2.4vw,26px);line-height:1.2"},r.id.title),h("p",{},r.id.line)),
      h("dl.sum",w(end+700),[["Slots",r.slots],[`${GENRES[g.genres.me.g][0]} bonus, of 20`,r.id.bonus],...r.extra].map(([k,v])=>h("div",{},h("dt",{},k),h("dd",{},f(v))))),
      h("div",{},h("div.score.total",{"data-count":f(final),"data-sync":"","data-wait":end+1400,"data-len":1000,"data-tick":""},f(final)),h("p.small",{},`points, with $${g.money.me} left`))),r.rows,STEP)),
    why&&h("p.lead.center",w(end+2700),why),
    h("div.row.center",{},meta.day?[copy(text),h("button.go",{onclick:()=>practice()},"Practice")]:[h("button.go",{onclick:()=>practice(meta.rule)},"Play again"),h("button",{onclick:()=>practice()},"Random rule")],h("a.btn",{href:"#draft"},"Back to the draft")))),
    meta.day&&meta.day===today()&&friends(who)].flat().filter(Boolean)}

// Daily builds for the Gallery. Today's stay hidden until you've played.
export function dailyWall(){
  const who=person(store.get("club-list",""))?.user,l=all().filter(x=>x.day&&(x.day<today()||(x.day===today()&&who&&played(who)))),days=[...new Set(l.map(x=>x.day))].sort().reverse().slice(0,14);
  return days.flatMap(d=>{const {same,other}=scoresOf(d),won=d<today()?winnersOf(d):[];return[...same,...other].map(x=>card(x,`${dayName(d)}, ${ruleName(x.rule)}. ${f(x.final)} points${won.some(y=>y.by===x.by)?", winner":""}`))})}
export const seeGallery=g=>{online=g||{}};
