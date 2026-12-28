// The anime draft's lobby: the shared page from frame.js, with the house rules as the smaller cards.
import {DB,h} from "./core.js";
import {RULES,belongs,drawRule,ruleText} from "./auction.js";
import {list,ratingOf} from "./market.js";
import {recent} from "./stage.js";
import {artFor,frame,smallCards} from "./frame.js";

const HOUSE={random:["Random","One is drawn when the auction starts."],none:["Off","A plain draft, with no twist."],...Object.fromEntries(Object.keys(RULES).map(k=>[k,[RULES[k][0],ruleText(k)]]))};
// Each rule's picture: the best-known show that fits it, never the same show twice
const FITS={random:a=>a.m>=8.6,none:a=>belongs(a.id,"adventure"),throwback:a=>a.y&&a.y<2010,movies:a=>a.ty==="Movie",gems:a=>a.p<120000,opposite:a=>DB.people.some(p=>(ratingOf(p.user,a.id)||9)<=4),
  ...Object.fromEntries(Object.entries({gobig:"Action",savers:"Slice of Life",bargains:"Comedy",studio:"Fantasy",thieves:"Suspense",blind:"Mystery",speed:"Sports",broke:"Comedy",mainfirst:"Drama"}).map(([k,g])=>[k,a=>a.g?.includes(g)]))};
let arts=null;
function art(k){
  if(!arts){arts={};const used=new Set(),all=Object.entries(DB.anime).map(([id,a])=>({...a,id:+id})).filter(a=>a.b&&DB.scores.shows[a.id]).sort((a,b)=>b.p-a.p);
    // The rules only a few shows fit choose first
    for(const r of Object.keys(HOUSE).sort((a,b)=>all.filter(FITS[a]||Boolean).length-all.filter(FITS[b]||Boolean).length)){const free=all.filter(a=>!used.has(a.f??a.id)),a=free.find(FITS[r]||Boolean)||free[0]||all[0];used.add(a.f??a.id);arts[r]=artFor(a)}}
  return arts[k]}

export function draftLobby(room){
  const {meta}=room.state,host=room.isHost(),players=room.players(),here=players.filter(p=>p.online),drafters=here.filter(p=>p.list),n=drafters.length,watching=here.length-n,house=HOUSE[meta.house]?meta.house:"random",boss=players.find(p=>p.uid===meta.host);
  const start=()=>{const o=[...drafters].sort(()=>Math.random()-.5);room.put({"meta/order":o.map(p=>p.uid),"meta/lists":o.map(p=>p.list),"meta/rule":house==="random"?drawRule(list(meta.seen)):house,"meta/past":recent(),"meta/startedAt":room.stamp(),"meta/phase":"play"})};
  const ready=`${n} drafting${watching?`, ${watching} watching`:""}`;
  return frame(room,{color:"yellow",cls:".at-draft",pic:art(house),title:"Anime draft",say:`Bid $${house==="broke"?60:100} on shows from your lists and build the best anime.`,
    facts:[["Time",`About ${[7,7,7,10][n]||10+(n-3)*3} min`],["Players","2 or more"],["To win","Best score"]],
    inside:h("div.house",{},h("h3",{},"House rule: "+HOUSE[house][0]),h("p",{},HOUSE[house][1])),
    below:[h("h3",{},"Pick a house rule"),smallCards("House rule",Object.entries(HOUSE).map(([k,[title,say]])=>({title,say,pic:art(k),on:k===house,"data-house":k,go:()=>room.put({"meta/house":k})})))],
    status:n<2?(watching?"Waiting for one more player with a list":"Waiting for one more player"):host?ready:`Waiting for ${boss?.name||"the host"} to start`,
    start:host&&h("button.go",{disabled:n<2,onclick:start},"Start"),ready:p=>p.list?"Ready":"Watching",empty:Math.max(n<3?1:0,2-n),guestText:"No list here? Join as a guest to watch and vote."})}
