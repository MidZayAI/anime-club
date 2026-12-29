// The rules of the songs quiz: which songs can come up, what each round asks and how it scores. No screens here.
import {DB,DONE,person,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";
import {REST} from "./heard.js";

export const TIERS=["","Easy","Medium","Hard","Brutal"];
export const LABELS={iconic:"Iconic",critics:"Critics' choice",better:"Better than the show",under:"Underrated",deep:"Deep cut",overrated:"Overrated",overhated:"Overhated",hated:"Hated"};
export const GRUDGE="grudge",FILTERS={...LABELS,[GRUDGE]:"From a show someone hates"};
export const WHO={all:"Everyone has seen it",half:"At least half have",any:"Anyone has",open:"Doesn't matter"};
export const KINDS={anime:"Name the anime",name:"Name the song or artist",who:"Whose show is it?",gave:"Who gave the show that score?",one:"Who gave the song that score?",duel:"Which song did they like more?",mean:"What's our score for it?",char:"Which character?",year:"What year?",blur:"Blurry cover",back:"Backwards",speed:"Wrong speed",two:"Two at once",under:"Underwater"};
export const GROUPS={Classic:["anime","name"],"About us":["who","gave","one","duel","mean"],Knowledge:["char","year","blur"],"Sound twists":["back","speed","two","under"]};
// The daily quiz stays with the first three, and the daily's songs depend on that.
export const FIRST_KINDS=["anime","name","who"];
export const twisted=q=>GROUPS["Sound twists"].includes(q.q);
const early=q=>q.q==="blur"||q.q==="under"; // these get easier by themselves, so the points fall with the time
export const CLIPS=[1,3,5,10,30],TIMES=[10,15,30],ROUNDS=[5,10,15,20];
const LADDER=[1,3,5,10,20];export const FULL=30; // the whole preview
export const BASE={tiers:[1,2],from:0,to:0,genres:[],labels:[],who:"half",rounds:10,clip:5,time:30,kinds:Object.keys(KINDS),cards:true,rule:"none",mode:"",each:6,show:"full",big:"normal",hate:true,pace:"normal",bonus:true,goals:true,win:"points",score:"song",gap:1.8,hints:"normal"};
// Online rooms drop empty lists and turn some into objects
export const cfgOf=meta=>{const c={...BASE,...meta.cfg};for(const k of["tiers","genres","labels","kinds"])c[k]=list(meta.cfg?.[k]??BASE[k]);if(c.mode==="bid")c.kinds=["anime"];return c};
export const PRESETS={quick:["Quick play","Songs most of you should know.",{}],all:["All songs","Every song on the site, from easy to brutal.",{tiers:[1,2,3,4],who:"open"}],party:["Party","15 songs, every kind of question and a house rule.",{tiers:[1,2,3],rounds:15,rule:"wheel"}],
  bid:["Bid on seconds","Bid on how little you need to hear, backwards if you dare. Miss it and you lose the points.",{mode:"bid",kinds:["anime"],tiers:[1,2,3]}],
  mix:["Playlist draft","Spend $100 on songs. The best playlist wins, even if it's only one great song.",{mode:"mix",tiers:[1,2,3],who:"any"}],
  chaos:["Chaos","Backwards, wrong speed, two at once. Nothing sounds right.",{kinds:["back","speed","two","under","blur"]}],
  deep:["Deep cuts","Hard songs and long clips.",{tiers:[3,4],clip:10,who:"any"}],bangers:["Only bangers","Iconic, award-winning and underrated.",{tiers:[1,2,3,4],labels:["iconic","critics","better","under"],who:"any"}],
  hate:["Songs you hate","Bad reputations, and shows one of you gave 4 or less.",{tiers:[1,2,3,4],labels:["overrated","overhated","hated",GRUDGE],who:"any"}]};
// Ways to score a song: name, what it says. GAPS: how many times more one more point of quality is worth.
export const SCORES={song:["Song quality","Your group's ratings decide. Songs nobody rated go by popularity."],taste:["Your taste","Half song quality, half your own opinion."],pop:["Popularity","What people outside your group love. No ratings."],old:["Old formula","Popularity, your taste and the room's taste, with a small gap."]};
export const GAPS=[[1.3,"Small"],[1.8,"Big"],[2,"Huge"]]; // At 1.8, spending everything on one song that turns out a 9 or better wins about half the time against one other player, and hardly ever with anything less.
// The playlist draft's own quick choices, and its settings: name, choices
const MIX={mode:"mix",tiers:[1,2,3],who:"any"};
export const MIXES={classic:["Classic","Special cards, bonuses, 6 songs each.",MIX],hype:["Hype","Twice as many big songs.",{...MIX,big:"stacked"}],just:["Just the songs","No cards, bonuses or goals, and nothing hated.",{...MIX,cards:false,hate:false,bonus:false,goals:false}]};
export const MIX_SETS=[["score","Scoring",Object.entries(SCORES).map(([k,[t]])=>[k,t])],["gap","Gap between good and great songs",GAPS],["each","Songs for each player",[[4,4],[5,5],[6,6],[8,8]]],["show","Entrances",[["full","Full"],["short","Short"],["off","Off"]]],["big","Big songs",[["normal","Normal"],["stacked","Stacked"]]],["cards","Special cards",[[true,"On"],[false,"Off"]]],["hate","Hated songs",[[true,"On"],[false,"Off"]]],["pace","Bidding speed",[["relaxed","Relaxed"],["normal","Normal"],["fast","Fast"]]],["bonus","Playlist bonuses",[[true,"On"],[false,"Off"]]],["goals","Secret goals",[[true,"On"],[false,"Off"]]],["win","The winner is decided by",[["points","Points"],["votes","Votes, with three or more"]]]];
// name, what it does, needs friends
export const RULES={blink:["Blink","Every clip starts at 1 second."],careful:["Careful","A wrong answer costs 300 points."],comeback:["Comeback","Whoever is last scores double.",1],
  throwback:["Throwback night","Only songs from before 2010."],streaks:["On fire","Every right answer in a row is worth 100 more than the last."],rush:["Rush hour","Half the time to answer."],
  loaded:["Loaded","Every song is a special card."],opposite:["Opposite day","Songs from shows someone gave 4 or less are worth double."]};
/* Bid on seconds. A bid is a number of seconds and maybe a twist, and the one worth more points wins. That's what the database needs too: it only takes bids that go up.
   lots[round] = {bids: [{uid,c: points,n: seconds,w: twist,at,p}], out: {uid: true}, sold: {at, n: how many bids count}}
   The winner hears exactly that, once. Right: they get the points. Wrong: they lose them, and the others get to steal: a few seconds more, no twist, and the first right answer takes the points. */
const BID_RULES=["comeback","throwback","loaded","opposite"];
export const BID={first:15000,next:7000,lead:3500,open:10,more:5,late:1200},OPEN=200,PASS=-1;
export const STEPS=[15,12,10,8,6,5,4,3,2.5,2,1.5,1,.75,.5,.25],PAY=[100,150,200,250,300,350,400,500,550,600,700,800,900,1000,1200];
// name, what it multiplies the points by, how a bid says it. The harder it is to recognize a song, the more it pays.
export const TWISTS={"":["No twist",1,""],under:["Underwater",1.2,"underwater"],speed:["Wrong speed",1.5,"at the wrong speed"],back:["Backwards",2,"backwards"]};
export const worth=(n,w="")=>Math.round((PAY[STEPS.indexOf(n)]||0)*(TWISTS[w]||TWISTS[""])[1]/10)*10,TOP=worth(.25,"back");
export const secsText=n=>`${n} ${n===1?"second":"seconds"}`,bidText=(n,w)=>[secsText(n),TWISTS[w]?.[2]].filter(Boolean).join(" ");
// name, what you get, how many choices. Without choices you type the show.
export const HINTS={easy:["Easy","The year, how hard the song is, and four choices.",4],normal:["Normal","Four choices, and nothing else to go on.",4],hard:["Hard","Eight choices that are a lot alike.",8],expert:["Expert","No choices. You type the show.",0]};
export function lotOf(meta,lots,r){
  const l=lots?.[r]||{},bids=list(l.bids).slice(0,l.sold?+l.sold.n||0:99),top=bids.at(-1);
  return{bids,out:Object.keys(l.out||{}),sold:l.sold,uid:top?.uid,secs:top?.n||0,w:top?.w||"",v:top?.c||0,ends:top?top.at+BID.next:meta.roundAt+BID.first,at:l.sold?l.sold.at+BID.lead:Infinity}}
// Seconds to answer: what they hear and time to think, more when they have to type
export const thinkTime=(cfg,secs)=>secs+(cfg.hints==="expert"?20:12);
export const rightOf=(q,o)=>o!=null&&(o===q.a||list(q.ok).includes(o));
// After a miss, worked out from the bidder's answer alone. from: when they missed. at: when the others hear the clip. Before the time is up, no answer isn't a miss yet, so check from.
export function stealOf(cfg,q,lot,got){
  const x=got?.[lot.uid];if(!lot.uid||!lot.sold||rightOf(q,x?.o))return null;
  const from=x?lot.at+x.t*1000+500:lot.at+thinkTime(cfg,lot.secs)*1000+BID.late,secs=lot.secs+BID.more;return{from,at:from+BID.lead,secs,limit:thinkTime(cfg,secs)}}
export const CARDS={gold:["Gold",1/6,1.5],prism:["Prismatic",1/12,2],glitch:["Glitched",1/8]};
export const GLITCH=[0,0,.5,1.5,2,2]; // half pay less, half pay more, and they average exactly 1. It can pay nothing, but it never costs points

export const sid=s=>s.dz?"d"+s.dz:"a"+s.ap;
let byId=null,from=null;
export const songOf=id=>{if(from!==DB.songs){from=DB.songs;byId=new Map(DB.songs.map(s=>[sid(s),s]))}return byId.get(id)};
export const fam=s=>DB.anime[s.id].f,title=f=>DB.anime[f].t;
const flats=new Map();
export const flat=t=>flats.get(t)??flats.set(t,squash(t)).get(t);
const squash=t=>t.toLowerCase().normalize("NFKD").replace(/\(.*?\)|\[.*?\]/g,"").replace(/[^\p{L}\p{N}]/gu,"")||t.toLowerCase();
const twin=s=>flat(s.n)+"|"+flat(s.by).slice(0,8);

// The franchises a player has finished. A guest who hasn't ticked anything doesn't count, so they can't empty the list.
const knownBy=p=>{const s=new Set(p.list?(person(p.list)?.rows||[]).filter(r=>r.status===DONE).map(r=>r.a.f):String(p.knows||"").split(",").filter(Boolean).map(Number));return s.size?s:null};
const memo=new WeakMap(),know=players=>memo.get(players)??memo.set(players,players.map(knownBy).filter(Boolean)).get(players);
const lists=players=>[...new Set(players.map(p=>p.list).filter(Boolean))];
export const hatedBy=(players,id)=>lists(players).filter(u=>{const r=ratingOf(u,id);return r&&r<=4});
export const tenOf=(players,id)=>lists(players).filter(u=>ratingOf(u,id)===10);

export function poolOf(players,cfg,rule){
  const sets=know(players),need=cfg.who==="open"?0:cfg.who==="all"?sets.length:cfg.who==="any"?1:Math.max(1,sets.length/2),hits=new Map(),n=f=>hits.get(f)??hits.set(f,sets.filter(s=>s.has(f)).length).get(f);
  const label=cfg.labels.length?s=>s.lb?.some(l=>cfg.labels.includes(l))||cfg.labels.includes(GRUDGE)&&hatedBy(players,s.id).length:()=>true;
  return DB.songs.filter(s=>{const a=DB.anime[s.id];return cfg.tiers.includes(s.lv)&&(!sets.length||n(a.f)>=need)&&(!cfg.from||a.y>=cfg.from)&&(!cfg.to||a.y<=cfg.to)&&(!cfg.genres.length||a.g.some(g=>cfg.genres.includes(g)))&&(rule!=="throwback"||a.y<2010)&&label(s)})}
export const showsIn=pool=>new Set(pool.map(fam)).size;
// How many songs come up in a playlist draft: a third more than there are places, so there's always something to skip.
// shows: how many there are to pick from. With only a few, fewer extra songs come up, and one for each player stays spare.
export const songsUp=(cfg,players,shows=1/0)=>{const places=cfg.each*players;return Math.max(places,Math.min(Math.ceil(places*4/3),shows-players))};
// Rules that can work with these players and settings
export const rulesFor=(players,cfg)=>Object.keys(RULES).filter(k=>cfg.mode!=="mix"&&(cfg.mode!=="bid"||BID_RULES.includes(k))&&(k!=="comeback"||players.length>1)&&(k!=="throwback"||showsIn(poolOf(players,cfg,k))>=cfg.rounds)&&(k!=="opposite"||showsIn(poolOf(players,cfg).filter(s=>hatedBy(players,s.id).length))>=3)&&(k!=="blink"||cfg.clip>1&&cfg.clip!==FULL));

// ---- what a song can be asked about
const scored=id=>DB.people.map(p=>[p.user,ratingOf(p.user,id)||0]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
const topFan=s=>{const r=scored(s.id);return DB.people.length>2&&r.length>1&&r[0][1]>r[1][1]?r[0][0]:null};
const credited=/[(（]|\bCV\b|&| and | feat|,/i; // characters and long casts give the show away
const askArtist=s=>!credited.test(s.by)&&!flat(title(fam(s))).includes(flat(s.by));
const askTitle=s=>{const words=title(fam(s)).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>3).map(flat),n=flat(s.n);return!words.some(w=>n.includes(w))};
const overlap=(a,b)=>{a=flat(a);b=flat(b);return a.includes(b)||b.includes(a)};

// Shows that also used this song
const sameSong=s=>{const me=twin(s);return new Set(DB.songs.filter(x=>twin(x)===me).flatMap(x=>[fam(x),...(x.also||[]).map(i=>DB.anime[i].f)]))};
// A score that exactly one of you gave this show
const lone=s=>{const l=scored(s.id),one=l.filter(x=>l.filter(y=>y[1]===x[1]).length===1);return l.length>1?one:[]};
// The same for a song, and only the scores worth asking about: 1, 2 and 10
const rated=(ra,id)=>DB.people.map(p=>[p.user,ra?.[p.user]?.[id]||0]).filter(x=>x[1]);
const bold=(ra,s)=>{const l=rated(ra,sid(s));return l.length>1?l.filter(x=>(x[1]<3||x[1]===10)&&l.filter(y=>y[1]===x[1]).length===1):[]};
// Four averages, the same distance apart. at: which place the right one can have without leaving 1 to 10.
const meanOf=(ra,s)=>{const l=rated(ra,sid(s));return l.length>1?Math.round(l.reduce((n,x)=>n+x[1],0)/l.length*10)/10:0};
const steps4=m=>[0,1,2,3].map(at=>[at,Math.floor(Math.min(1.7,at?(m-1)/at:9,at<3?(10-m)/(3-at):9)*10)/10]).filter(x=>x[1]>=.8);
// Two songs one person rated at least 2 apart. Somebody who isn't playing comes first, because whoever it's about sits it out.
function duelOf(ra,s,spare,players,r){
  const here=players.map(p=>p.list),who=shuffle(DB.people.map(p=>p.user).filter(u=>ra?.[u]?.[sid(s)]&&here.some(x=>x!==u)),r).sort((a,b)=>here.includes(a)-here.includes(b)),not=sameSong(s);
  for(const u of who){const n=ra[u][sid(s)],l=spare.filter(x=>!not.has(fam(x))&&ra[u][sid(x)]&&Math.abs(ra[u][sid(x)]-n)>1);if(l.length)return[u,l[Math.floor(r()*l.length)]]}return null}
// Characters with a picture and a gender, most popular first
const faces=id=>(DB.anime[id].ch||[]).map((c,i)=>({k:id+":"+i,id,n:c[0],g:c[2],fans:c[3]||0,pic:c[1]})).filter(c=>c.g&&c.fans>20&&!c.pic.includes("default")).sort((a,b)=>b.fans-a.fans);
export const faceOf=k=>{const [id,i]=k.split(":"),[n,pic]=DB.anime[id].ch[i];return{n,pic:pic.replace("/medium/","/large/")}};
let crowd=null,crowdOf=null;
const everyone=()=>{if(crowdOf!==DB.songs){crowdOf=DB.songs;const seen=new Set();crowd=Object.keys(DB.anime).flatMap(faces).filter(c=>!seen.has(c.n)&&seen.add(c.n))}return crowd};
const NOW=new Date().getFullYear(),YEAR_GAPS=[1,1,2,3].flatMap((a,i,l)=>l.flatMap((b,j)=>l.flatMap((c,k)=>i!==j&&j!==k&&i!==k?[[a,b,c]]:[]))),YEAR_PLACES=[[35,24,20,21],[0,45,35,20],[0,0,85,15],[0,0,0,1]];

function options(kind,s,pool,players,r){
  if(kind==="who"||kind==="gave")return[DB.people.map(p=>p.user),kind==="who"?topFan(s):null];
  if(kind==="char"){const c=shuffle(faces(s.id).slice(0,3),r)[0],names=new Set(Object.keys(DB.anime).filter(i=>DB.anime[i].f===fam(s)).flatMap(i=>DB.anime[i].ch||[]).map(x=>x[0])),near=everyone().filter(x=>x.g===c.g&&DB.anime[x.id].f!==fam(s)&&!names.has(x.n)).map(x=>[x,Math.abs(Math.log(x.fans/c.fans))]).sort((a,b)=>a[1]-b[1]).slice(0,40).map(x=>x[0]),out=[c],used=new Set();
    for(const x of shuffle(near,r)){const f=DB.anime[x.id].f;if(out.length<4&&!used.has(f)){used.add(f);out.push(x)}}return[out.map(x=>x.k),c.k]}
  // Four years close together. The places are weighed so that each is right about as often: the newest songs can't be early in the list, so older ones are a little more.
  if(kind==="year"){const y=DB.anime[s.id].y,at=(g,l)=>{let x=y-g.slice(0,l).reduce((a,b)=>a+b,0);return[x,...g.map(d=>x+=d)]},sets=[0,1,2,3].map(l=>YEAR_GAPS.map(g=>at(g,l)).filter(x=>x[3]<=NOW||l===3)),first=sets.findIndex(x=>x.length),w=YEAR_PLACES[first];
    let p=r()*w.reduce((a,b)=>a+b,0),l=first;while(l<3&&(p-=w[l])>=0)l++;return[sets[l][Math.floor(r()*sets[l].length)],y]}
  if(kind==="anime"){
    const f=fam(s),g=new Set(DB.anime[f].g),same=sameSong(s),sets=know(players),all=[...new Set(DB.songs.map(fam))],known=all.filter(x=>sets.filter(k=>k.has(x)).length>=Math.max(1,sets.length/2));
    const fresh=known.includes(f)?known:all.filter(x=>!known.includes(x)); // a show nobody here knows gets other shows nobody knows, or it would stand out
    const bank=(fresh.length>=12?fresh:all.sort((a,b)=>DB.anime[b].p-DB.anime[a].p).slice(0,80)).filter(x=>x!==f&&!same.has(x));
    return[[f,...shuffle(bank,r).map(x=>[x,DB.anime[x].g.filter(k=>g.has(k)).length+r()*3]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])],f]}
  // Titles and artists: the same show's other songs first, then songs that are about as well known
  const get=kind==="title"?x=>x.n:x=>x.by,ok=kind==="title"?()=>true:x=>!credited.test(x.by),f=fam(s),near=x=>Math.abs(x.ease-s.ease)+Math.abs((DB.anime[x.id].y||2015)-(DB.anime[s.id].y||2015))*2+r()*25;
  const others=DB.songs.filter(x=>x!==s&&ok(x)&&twin(x)!==twin(s)),own=shuffle(others.filter(x=>fam(x)===f),r).slice(0,kind==="title"?3:2),rest=others.filter(x=>fam(x)!==f).map(x=>[x,near(x)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  const out=[get(s)];for(const x of[...own,...rest]){if(out.length>3)break;if(!out.some(o=>overlap(o,get(x))))out.push(get(x))}
  return[out,get(s)]}

// Everything about a game is decided here, once, by the host. Each round: s song, q question, o options, a which option is right, c card, x its multiplier.
// Some have more: s2 the second song (then a and the answers are two bits, one for each right option), n the score somebody gave, v the wrong speed.
// The ones about your song ratings keep them, so nothing changes when somebody rates a song during the game: r the scores, u the person it's about.
// ra: everybody's song ratings. heard: {song: games ago}, see heard.js. Without it every show has the same chance.
/* One list of songs for each show, the ones to play first at the front: n shows for this game, then the rest. About one in five is a song heard before, the longest ago first,
   but never while its show still has one nobody has heard.
   The others are new. Shows and songs from the last few games wait until there's nothing else. */
function byMemory(lists,heard,n,r){
  const ago=s=>heard.get(sid(s))??Infinity,seen=new Map();for(const [id,a] of heard){const s=songOf(id);if(s&&!(seen.get(fam(s))<=a))seen.set(fam(s),a)}
  const tired=l=>seen.get(fam(l[0]))<REST,fresh=l=>l.filter(s=>ago(s)===Infinity),oldest=l=>l.slice().sort((a,b)=>ago(b)-ago(a))[0];
  const old=lists.filter(l=>!tired(l)&&!fresh(l).length).map(l=>[oldest(l)]).sort((a,b)=>ago(b[0])-ago(a[0])).slice(0,Math.round(n/5)),used=new Set(old.map(l=>fam(l[0])));
  // Shows with more new songs left come up a bit more, so the last ones aren't all from the same few shows
  const left=lists.filter(l=>!used.has(fam(l[0]))),news=left.filter(l=>!tired(l)&&fresh(l).length).map(l=>[fresh(l),r()**(1/Math.sqrt(fresh(l).length))]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),got=new Set(news.map(l=>fam(l[0])));
  const rest=left.filter(l=>!got.has(fam(l[0]))).map(l=>[fresh(l)[0]||oldest(l)]).sort((a,b)=>Math.min(ago(b[0]),1e6)-Math.min(ago(a[0]),1e6)||seen.get(fam(b[0]))-seen.get(fam(a[0])));
  const next=[...news,...rest];return[...shuffle([...old,...next.slice(0,n-old.length)],r),...next.slice(n-old.length)]}
const odd=r=>[.58,.66,1.55,1.75][Math.floor(r()*4)]; // how fast the wrong speed is
export function buildRounds(players,cfg,rule,seed,only,heard,ra){
  const r=rng(seed),pool=poolOf(players,cfg,rule),shows=new Map();for(const s of shuffle(pool,r))shows.get(fam(s))?.push(s)??shows.set(fam(s),[s]);
  let order=only||shuffle([...shows.values()],r);if(heard?.size)order=byMemory(order,heard,cfg.rounds,r);
  if(rule==="opposite"){const bad=order.filter(l=>l.some(s=>hatedBy(players,s.id).length)).slice(0,Math.ceil(cfg.rounds*.4)).map(l=>[l.find(s=>hatedBy(players,s.id).length)]),used=new Set(bad.map(l=>fam(l[0])));order=[...bad,...order.filter(l=>!used.has(fam(l[0])))]}
  const picks=order.slice(0,cfg.rounds),seen=new Set(),n=picks.length,share=cfg.kinds.includes("anime")?.2:1/cfg.kinds.length,plan=new Map();
  const can={name:s=>askTitle(s)||askArtist(s),who:s=>!!topFan(s)};
  const can2={...can,gave:s=>lone(s).length>0,char:s=>faces(s.id).length>0,year:s=>!!DB.anime[s.id].y,blur:s=>!!(DB.anime[s.id].l||DB.anime[s.id].c),one:s=>bold(ra,s).length>0,mean:s=>meanOf(ra,s)>0,duel:s=>!!duelOf(ra,s,others,players,()=>0)},yes=()=>true,spare=order.slice(cfg.rounds).map(l=>l[0]),others=order.slice(cfg.rounds).flat(),fancy=cfg.kinds.some(k=>!FIRST_KINDS.includes(k));
  // With the newer kinds on: half the songs stay "What's it from?", and the others take turns
  if(fancy){const extra=cfg.kinds.filter(k=>KINDS[k]&&k!=="anime"),classic=cfg.kinds.includes("anime");let want=n-(classic?Math.ceil(n/2):0),cap=Math.max(2,Math.ceil(want/extra.length));const count={},free=shuffle(picks,r);
    while(want){const was=want;for(const k of shuffle(extra,r)){if(!want)break;if((count[k]||0)>=cap||(k==="two"||k==="duel")&&(count.two||0)+(count.duel||0)>=spare.length)continue;const i=free.findIndex(l=>l.some(can2[k]||yes));if(i<0)continue;const l=free.splice(i,1)[0];plan.set(l,[k,l.find(can2[k]||yes)]);count[k]=(count[k]||0)+1;want--}if(want===was){if(classic||cap>=n)break;cap=n}}}
  else for(const k of["who","name"]){if(!cfg.kinds.includes(k))continue;let want=cfg.kinds.length===1?n:Math.max(1,Math.round(n*share));for(const l of shuffle(picks,r)){if(!want)break;const s=!plan.has(l)&&l.find(can[k]);if(s){plan.set(l,[k,s]);want--}}}
  let rounds=picks.map(l=>{let[k,s]=plan.get(l)||["anime",l[0]];if(k==="name"){const t=askTitle(s),a=askArtist(s);k=t&&a?r()<.5?"title":"artist":t?"title":"artist"}
    if(k==="gave"){const o=options(k)[0],[u,m]=shuffle(lone(s),r)[0];return{s:sid(s),q:k,o,a:o.indexOf(u),n:m}}
    if(k==="one"){const o=DB.people.map(p=>p.user),[u,m]=shuffle(bold(ra,s),r)[0];return{s:sid(s),q:k,o,a:o.indexOf(u),n:m,r:Object.fromEntries(rated(ra,sid(s)))}}
    if(k==="mean"){const m=meanOf(ra,s),l=steps4(m),[at,d]=l[Math.floor(r()*l.length)];return{s:sid(s),q:k,o:[0,1,2,3].map(i=>Math.round((m+(i-at)*d)*10)/10),a:at,r:Object.fromEntries(rated(ra,sid(s)))}}
    if(k==="duel"){const d=duelOf(ra,s,others.filter(x=>spare.some(y=>fam(y)===fam(x))),players,r);if(d){const[u,s2]=d,o=shuffle([sid(s),sid(s2)],r),x=o.map(i=>ra[u][i]);spare.splice(spare.findIndex(y=>fam(y)===fam(s2)),1);return{s:sid(s),s2:sid(s2),q:k,o,a:x[0]>x[1]?0:1,u,r:x}}k="anime"}
    if(k==="year"){const[o,y]=options(k,s,pool,players,r);return{s:sid(s),q:k,o,a:o.indexOf(y)}}
    if(k==="two"){const twin2=sameSong(s),at=Math.max(0,spare.findIndex(x=>!twin2.has(fam(x)))),s2=spare.splice(at,1)[0],not=sameSong(s2),f2=fam(s2),o=shuffle([fam(s),f2,...options("anime",s,pool,players,r)[0].slice(1).filter(f=>f!==f2&&!not.has(f)).slice(0,2)],r);return{s:sid(s),s2:sid(s2),q:k,o,a:1<<o.indexOf(fam(s))|1<<o.indexOf(f2)}}
    const ask=k==="blur"||GROUPS["Sound twists"].includes(k)?"anime":k;
    let[o,a]=options(ask,s,pool,players,r);if(cfg.mode==="bid"&&!HINTS[cfg.hints||"normal"][2]){const ok=[...sameSong(s)].filter(f=>f!==fam(s));seen.add(twin(s));return{s:sid(s),q:k,a:fam(s),...(ok.length?{ok}:{}),v:odd(r)}}
    if(ask==="anime")o=o.slice(0,cfg.mode==="bid"?HINTS[cfg.hints||"normal"][2]:4);const mixed=k==="who"?o:shuffle(o,r);seen.add(twin(s));return{s:sid(s),q:k,o:mixed,a:mixed.indexOf(a),...(k==="speed"||cfg.mode==="bid"?{v:odd(r)}:{})}});
  // The first song is always the classic question
  rounds=shuffle(rounds,r);const first=rounds.findIndex(x=>x.q==="anime");if(first>0)[rounds[0],rounds[first]]=[rounds[first],rounds[0]];
  return rounds.map((x,i)=>{let c="",m=1;if(cfg.cards||rule==="loaded"){let p=r()*(rule==="loaded"?.375:1);for(const k in CARDS)if(!c&&(p-=CARDS[k][1])<0)c=k;m=c==="glitch"?GLITCH[Math.floor(r()*6)]:c?CARDS[c][2]:1}
    return{...x,c,x:m}})}

export const clipSteps=(cfg,rule)=>cfg.clip===FULL?[FULL]:LADDER.filter(x=>x>=(rule==="blink"?1:cfg.clip)).slice(0,4);
export const limitOf=(cfg,rule)=>(cfg.clip===FULL?FULL:cfg.time)/(rule==="rush"?2:1);
// Blurry covers and underwater songs play straight through, for 20 seconds or more
export const stepsOf=(cfg,rule,q)=>early(q)?[FULL]:clipSteps(cfg,rule),timeOf=(cfg,rule,q)=>early(q)?rule==="rush"?10:Math.max(20,limitOf(cfg,rule)):limitOf(cfg,rule);
// 1 for right, a half for one of two shows
export const judge=(q,o)=>o==null?0:o===q.a?1:q.q==="two"?(o&q.a?.5:0):0;
// Full clips are all about speed: 1,000 points right away, falling fast at first, down to 200.
export const speedy=x=>Math.round((200+800*(1-Math.max(0,Math.min(1,x)))**2)/10)*10;
export const STEAL=200;

const spare=(q,why)=>{const n=why.reduce((s,x)=>s+x[1],0);if(q.c==="glitch"&&n<0)why.push(["Glitched, nothing lost",-n])};

/* Every player's points, worked out from the answers alone, so all screens agree.
   answers[round][uid] = {o: option, t: seconds, k: longer clips used}. Returns rounds of {uid: {ok, pts, run, why: [[text, points]]}}. */
export function scoreGame(meta,players,answers,lots){
  const cfg=cfgOf(meta),qs=list(meta.qs),uids=Object.keys(players||{}),sum=Object.fromEntries(uids.map(u=>[u,0])),run=Object.fromEntries(uids.map(u=>[u,0])),all=Object.values(players||{}),limit=limitOf(cfg,meta.rule),done=meta.phase==="done"?qs.length:meta.round+(meta.reveal?1:0);
  return qs.slice(0,done).map((q,i)=>{
    const got=answers?.[i]||{},right=uids.filter(u=>rightOf(q,got[u]?.o)),song=songOf(q.s),tens=song?tenOf(all,song.id):[],low=Math.min(...uids.map(u=>sum[u])),last=uids.filter(u=>sum[u]===low),out={};
    const first=right.slice().sort((a,b)=>got[a].t-got[b].t||(a<b?-1:1))[0],steal=first&&tens.length&&!tens.includes(players[first].list)?first:null,double=meta.rule==="opposite"&&song&&hatedBy(all,song.id).length;
    // The best bid answers alone, for all of its points or against them. After a miss the others can steal: the first right answer takes the points, and a wrong one costs half, or guessing would pay.
    if(cfg.mode==="bid"){const lot=lotOf(meta,lots,i),w=lot.uid,v=lot.v,hit=w&&right.includes(w),thief=w&&!hit?right.slice().sort((a,b)=>got[a].t-got[b].t||(a<b?-1:1))[0]:null;
      for(const u of uids){const why=[],ok=w?(hit?u===w:u===thief):right.includes(u),tried=!!w&&u!==w&&!hit&&got[u]&&got[u].o!==PASS;
        if(!w){if(ok)why.push(["Right answer",OPEN])}else if(u===w)why.push(hit?[`Right with ${bidText(lot.secs,lot.w)}`,v]:["Missed it",-v]);else if(ok)why.push([`Stolen from ${players[w]?.name||"the bidder"}`,v]);else if(tried&&!right.includes(u))why.push(["Missed the steal",-Math.round(v/20)*10]);
        if(why.length){let now=why[0][1];const times=(m,t)=>{if(m!==1){const d=Math.round(now*(m-1)/10)*10;why.push([t,d]);now+=d}};if(q.c&&(now>0||q.c!=="glitch"))times(q.x,`${CARDS[q.c][0]} x${q.x}`);if(double)times(2,"Opposite day x2");if(now>0&&meta.rule==="comeback"&&uids.length>1&&last.length<uids.length&&last.includes(u))times(2,"Comeback x2");spare(q,why)}
        const sat=!!w&&u!==w&&!tried;if(!sat)run[u]=ok?run[u]+1:0;out[u]={ok,pts:why.reduce((s,x)=>s+x[1],0),run:run[u],why,t:got[u]?.t,answered:!!got[u]&&!sat,sat,late:tried&&right.includes(u)&&!ok,secs:u===w?lot.secs:0,w:u===w?lot.w:"",missed:u===w&&!hit,v}}
      for(const u of uids)sum[u]+=out[u].pts;return out}
    // Whoever the question is about sits it out, and gets what the others make on average
    const sits=u=>!!q.u&&players[u].list===q.u,quiet=uids.filter(sits);
    for(const u of uids){if(sits(u))continue;const a=got[u],ok=a?.o===q.a,near=!ok&&judge(q,a?.o)===.5,why=[];if(ok)run[u]++;else if(!near)run[u]=0;
      if(ok||near){const full=early(q)?speedy(a.t/(meta.rule==="rush"?10:20)):cfg.clip===FULL?speedy(a.t/limit):Math.max(250,Math.round((1000-200*(a.k||0)-750*Math.max(0,Math.min(1,a.t/limit))*.6)/10)*10);why.push(near?["Half right",Math.round(full/20)*10]:["Right answer",full]);
        if(near);else if(meta.rule==="streaks"){if(run[u]>1)why.push([`${run[u]} in a row`,100*(run[u]-1)])}else if(run[u]>=3)why.push([`${run[u]} in a row`,200]);
        if(u===steal)why.push([`Stolen from ${tens[0]}`,STEAL]);
        let now=why.reduce((s,x)=>s+x[1],0);const times=(m,t)=>{if(m!==1){const d=Math.round(now*(m-1)/10)*10;why.push([t,d]);now+=d}};
        if(q.c)times(q.x,`${CARDS[q.c][0]} x${q.x}`);if(double)times(2,"Opposite day x2");if(meta.rule==="comeback"&&uids.length>1&&last.length<uids.length&&last.includes(u))times(2,"Comeback x2")}
      else if(a&&meta.rule==="careful")why.push(["Wrong answer",-300]);
      spare(q,why);const pts=why.reduce((s,x)=>s+x[1],0);out[u]={ok,near,pts,run:run[u],why,t:a?.t,answered:!!a}}
    const active=uids.filter(u=>out[u]?.answered),fair=active.length?Math.max(0,Math.round(active.reduce((n,u)=>n+out[u].pts,0)/active.length/10)*10):0;
    for(const u of quiet)out[u]={ok:false,near:false,sat:true,pts:fair,run:run[u],why:fair?[["The others' average",fair]]:[],answered:false};
    for(const u of uids)sum[u]+=out[u].pts;
    return out})}
export function standings(meta,players,answers,lots){
  const rounds=scoreGame(meta,players,answers,lots);
  return Object.entries(players||{}).map(([uid,p])=>{const mine=rounds.map(r=>r[uid]);return{uid,p,pts:mine.reduce((s,x)=>s+x.pts,0),right:mine.filter(x=>x.ok).length,run:mine.at(-1)?.run||0,best:Math.max(0,...mine.map(x=>x.run))}}).sort((a,b)=>b.pts-a.pts||b.right-a.right)}

// The moments worth talking about at the end
export function moments(meta,players,answers,lots){
  const rounds=scoreGame(meta,players,answers,lots),qs=list(meta.qs),name=u=>players[u].name,out=[],flat=rounds.flatMap((r,i)=>Object.entries(r).map(([u,x])=>({u,i,...x,s:songOf(qs[i].s)}))).filter(x=>x.s),many=Object.keys(players).length>1;
  const fast=flat.filter(x=>x.ok).sort((a,b)=>a.t-b.t)[0],run=flat.filter(x=>x.ok).sort((a,b)=>b.run-a.run)[0],steal=flat.filter(x=>x.why.some(w=>w[0].startsWith("Stolen"))).sort((a,b)=>b.pts-a.pts)[0],big=flat.slice().sort((a,b)=>b.pts-a.pts)[0],hard=flat.filter(x=>x.ok).sort((a,b)=>a.s.ease-b.s.ease)[0],none=rounds.map((r,i)=>[i,Object.values(r).every(x=>!x.ok&&!x.near)]).filter(x=>x[1]).map(([i])=>songOf(qs[i].s)).filter(Boolean).sort((a,b)=>b.ease-a.ease)[0];
  const brave=flat.filter(x=>x.ok&&x.secs).sort((a,b)=>b.v-a.v||a.s.ease-b.s.ease)[0],flop=flat.filter(x=>x.missed).sort((a,b)=>b.v-a.v)[0];
  if(brave)out.push(["Best ear",`${name(brave.u)} named ${brave.s.n} from ${bidText(brave.secs,brave.w)}.`]);
  if(flop)out.push(["Overconfident",`${name(flop.u)} bid ${bidText(flop.secs,flop.w)} on ${flop.s.n} and lost ${flop.v} points.`]);
  if(fast&&!brave)out.push(["Fastest answer",`${name(fast.u)} got ${fast.s.n} in ${Math.max(.1,fast.t).toFixed(1)} seconds.`]);
  if(steal)out.push(["Best steal",`${name(steal.u)} took ${steal.s.n} from ${steal.why.find(w=>w[0].startsWith("Stolen"))[0].slice(12)}.`]);
  if(run?.run>2)out.push(["Longest streak",`${name(run.u)} got ${run.run} in a row.`]);
  if(big?.pts>1000)out.push(["Biggest round",`${name(big.u)} made ${big.pts.toLocaleString("en-US")} points on ${big.s.n}.`]);
  if(hard&&hard.s.lv>2)out.push(["Hardest catch",`${name(hard.u)} knew ${hard.s.n} from ${DB.anime[hard.s.id].t}.`]);
  if(none)out.push([many?"Nobody got it":"The one that got away",`${none.n} from ${DB.anime[none.id].t}.`]);
  return out}
