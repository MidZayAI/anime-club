// The anime draft's lobby: the shared page from frame.js, with the random events setting as the smaller cards.
import {DB,h} from "./core.js";
import {recent,recentPitches} from "./stage.js";
import {OPTIONS} from "./events.js";
import {artFor,frame,smallCards} from "./frame.js";

const SAY={sometimes:"A surprise in about 1 game in 4.",off:"No surprises.",always:"A surprise every game."};
// The best-known shows, one per card
let arts=null;
const art=k=>{arts??=Object.entries(DB.anime).map(([id,a])=>({...a,id:+id})).filter(a=>a.b&&DB.scores.shows[a.id]).sort((a,b)=>b.p-a.p).filter((a,i,l)=>l.findIndex(x=>x.f===a.f)===i).slice(0,4).map(artFor);return arts[["main",...Object.keys(OPTIONS)].indexOf(k)]};

export function draftLobby(room){
  const {meta}=room.state,host=room.isHost(),players=room.players(),here=players.filter(p=>p.online),drafters=here.filter(p=>p.list),n=drafters.length,watching=here.length-n,events=OPTIONS[meta.events]?meta.events:"sometimes",boss=players.find(p=>p.uid===meta.host);
  const start=()=>{const o=[...drafters].sort(()=>Math.random()-.5);room.put({"meta/order":o.map(p=>p.uid),"meta/lists":o.map(p=>p.list),"meta/past":recent(),"meta/seen":recentPitches(),"meta/startedAt":room.stamp(),"meta/phase":"play"})};
  const ready=`${n} drafting${watching?`, ${watching} watching`:""}`;
  return frame(room,{color:"yellow",cls:".at-draft",pic:art("main"),title:"Anime draft",say:"Pick what you're making, win the shows it needs, best anime wins.",
    facts:[["Time",`About ${[8,8,8,10][n]||10+(n-3)*2} min`],["Money","$100 each"],["Random events",OPTIONS[events]]],
    below:[smallCards("Random events",Object.entries(OPTIONS).map(([k,title])=>({title:`Events: ${title.toLowerCase()}`,say:SAY[k],pic:art(k),on:k===events,"data-events":k,go:()=>room.put({"meta/events":k})})))],
    status:n<2?(watching?"Waiting for one more player with a list":"Waiting for one more player"):host?ready:`Waiting for ${boss?.name||"the host"} to start`,
    start:host&&h("button.go",{disabled:n<2,onclick:start},"Start"),ready:p=>p.list?"Ready":"Watching",empty:Math.max(n<3?1:0,2-n),guestText:"No list here? Join as a guest to watch and vote."})}
