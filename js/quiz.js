// The rules of the songs quiz: which songs can come up, what each round asks and how it scores. No screens here.
import {DB,DONE,person,rng,shuffle} from "./core.js";
import {list,ratingOf} from "./market.js";

export const TIERS=["","Easy","Medium","Hard","Brutal"];
export const LABELS={iconic:"Iconic",critics:"Critics' choice",better:"Better than the show",under:"Underrated",deep:"Deep cut",overrated:"Overrated",overhated:"Overhated",hated:"Hated"};
export const GRUDGE="grudge",FILTERS={...LABELS,[GRUDGE]:"From a show someone hates"};
export const WHO={all:"Everyone has seen it",half:"At least half have",any:"Anyone has"};
export const KINDS={anime:"Name the anime",name:"Name the song or artist",who:"Whose show is it?"};
export const CLIPS=[1,3,5,10,30],TIMES=[10,15,30],ROUNDS=[5,10,15,20];
const LADDER=[1,3,5,10,20];export const FULL=30; // the whole preview
export const BASE={tiers:[1,2],from:0,to:0,genres:[],labels:[],who:"half",rounds:10,clip:5,time:30,kinds:["anime","name","who"],cards:true,rule:"none",mode:"",each:4};
// Online rooms drop empty lists and turn some into objects
export const cfgOf=meta=>{const c={...BASE,...meta.cfg};for(const k of["tiers","genres","labels","kinds"])c[k]=list(meta.cfg?.[k]??BASE[k]);return c};
export const PRESETS={quick:["Quick play","Songs most of you should know.",{}],party:["Party","15 songs, every special card and a house rule.",{tiers:[1,2,3],rounds:15,rule:"wheel"}],
  bid:["Bid on seconds","Bid down how little you need to hear. The lowest bid has to name it.",{mode:"bid",kinds:["anime","name"],tiers:[1,2,3]}],
  mix:["Playlist draft","Bid $100 on songs you hear but can't see. The room votes for the best playlist.",{mode:"mix",tiers:[1,2,3],who:"any"}],
  deep:["Deep cuts","Hard songs and long clips.",{tiers:[3,4],clip:10,who:"any"}],bangers:["Only bangers","Iconic, award-winning and underrated.",{tiers:[1,2,3,4],labels:["iconic","critics","better","under"],who:"any"}],
  hate:["Songs you hate","Bad reputations, and shows one of you gave 4 or less.",{tiers:[1,2,3,4],labels:["overrated","overhated","hated",GRUDGE],who:"any"}]};
// name, what it does, needs friends
export const RULES={blink:["Blink","Every clip starts at 1 second."],careful:["Careful","A wrong answer costs 300 points."],comeback:["Comeback","Whoever is last scores double.",1],
  throwback:["Throwback night","Only songs from before 2010."],streaks:["On fire","Every right answer in a row is worth 100 more than the last."],rush:["Rush hour","Half the time to answer."],
  loaded:["Loaded","Every song is a special card."],opposite:["Opposite day","Songs from shows someone gave 4 or less are worth double."]};
/* Bid on seconds. A bid is saved as 21 minus the seconds, because the database only takes bids that go up.
   lots[round] = {bids: [{uid,c,at,p}], out: {uid: true}, sold: {at, n: how many bids count}} */
const BID_RULES=["comeback","throwback","loaded","opposite"];
export const BID={first:15000,next:7000,lead:3500,open:10},OPEN=300;
export const secsOf=c=>21-c,worth=n=>Math.round((200+800*((20-n)/19)**1.5)/10)*10;
export function lotOf(meta,lots,r){
  const l=lots?.[r]||{},bids=list(l.bids).slice(0,l.sold?+l.sold.n||0:99),top=bids.at(-1);
  return{bids,out:Object.keys(l.out||{}),sold:l.sold,uid:top?.uid,secs:top?secsOf(top.c):0,ends:top?top.at+BID.next:meta.roundAt+BID.first,at:l.sold?l.sold.at+BID.lead:Infinity}}
export const CARDS={gold:["Gold",1/6,1.5],prism:["Prismatic",1/12,2],glitch:["Glitched",1/8]};
export const GLITCH=[-1,0,.5,1.5,2,3];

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
  const sets=know(players),need=cfg.who==="all"?sets.length:cfg.who==="any"?1:Math.max(1,sets.length/2),hits=new Map(),n=f=>hits.get(f)??hits.set(f,sets.filter(s=>s.has(f)).length).get(f);
  const label=cfg.labels.length?s=>s.lb?.some(l=>cfg.labels.includes(l))||cfg.labels.includes(GRUDGE)&&hatedBy(players,s.id).length:()=>true;
  return DB.songs.filter(s=>{const a=DB.anime[s.id];return cfg.tiers.includes(s.lv)&&(!sets.length||n(a.f)>=need)&&(!cfg.from||a.y>=cfg.from)&&(!cfg.to||a.y<=cfg.to)&&(!cfg.genres.length||a.g.some(g=>cfg.genres.includes(g)))&&(rule!=="throwback"||a.y<2010)&&label(s)})}
export const showsIn=pool=>new Set(pool.map(fam)).size;
// Rules that can work with these players and settings
export const rulesFor=(players,cfg)=>Object.keys(RULES).filter(k=>cfg.mode!=="mix"&&(cfg.mode!=="bid"||BID_RULES.includes(k))&&(k!=="comeback"||players.length>1)&&(k!=="throwback"||showsIn(poolOf(players,cfg,k))>=cfg.rounds)&&(k!=="opposite"||showsIn(poolOf(players,cfg).filter(s=>hatedBy(players,s.id).length))>=3)&&(k!=="blink"||cfg.clip>1&&cfg.clip!==FULL));

// ---- what a song can be asked about
const scored=id=>DB.people.map(p=>[p.user,ratingOf(p.user,id)||0]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
const topFan=s=>{const r=scored(s.id);return DB.people.length>2&&r.length>1&&r[0][1]>r[1][1]?r[0][0]:null};
const credited=/[(（]|\bCV\b|&| and | feat|,/i; // characters and long casts give the show away
const askArtist=s=>!credited.test(s.by)&&!flat(title(fam(s))).includes(flat(s.by));
const askTitle=s=>{const words=title(fam(s)).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>3).map(flat),n=flat(s.n);return!words.some(w=>n.includes(w))};
const overlap=(a,b)=>{a=flat(a);b=flat(b);return a.includes(b)||b.includes(a)};

function options(kind,s,pool,players,r){
  if(kind==="who")return[DB.people.map(p=>p.user),topFan(s)];
  if(kind==="anime"){
    const f=fam(s),g=new Set(DB.anime[f].g),me=twin(s),same=new Set([...DB.songs.filter(x=>twin(x)===me).flatMap(x=>[fam(x),...(x.also||[]).map(i=>DB.anime[i].f)])]),sets=know(players),all=[...new Set(DB.songs.map(fam))],known=all.filter(x=>sets.filter(k=>k.has(x)).length>=Math.max(1,sets.length/2));
    const bank=(known.length>=12?known:all.sort((a,b)=>DB.anime[b].p-DB.anime[a].p).slice(0,80)).filter(x=>x!==f&&!same.has(x));
    return[[f,...shuffle(bank,r).map(x=>[x,DB.anime[x].g.filter(k=>g.has(k)).length+r()*3]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])],f]}
  // Titles and artists: the same show's other songs first, then songs that are about as well known
  const get=kind==="title"?x=>x.n:x=>x.by,ok=kind==="title"?()=>true:x=>!credited.test(x.by),f=fam(s),near=x=>Math.abs(x.ease-s.ease)+Math.abs((DB.anime[x.id].y||2015)-(DB.anime[s.id].y||2015))*2+r()*25;
  const others=DB.songs.filter(x=>x!==s&&ok(x)&&twin(x)!==twin(s)),own=shuffle(others.filter(x=>fam(x)===f),r).slice(0,kind==="title"?3:2),rest=others.filter(x=>fam(x)!==f).map(x=>[x,near(x)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  const out=[get(s)];for(const x of[...own,...rest]){if(out.length>3)break;if(!out.some(o=>overlap(o,get(x))))out.push(get(x))}
  return[out,get(s)]}

// Everything about a game is decided here, once, by the host. Each round: s song, q question, o options, a which option is right, c card, x its multiplier.
export function buildRounds(players,cfg,rule,seed,only){
  const r=rng(seed),pool=poolOf(players,cfg,rule),shows=new Map();for(const s of shuffle(pool,r))shows.get(fam(s))?.push(s)??shows.set(fam(s),[s]);
  let order=only||shuffle([...shows.values()],r);
  if(rule==="opposite"){const bad=order.filter(l=>l.some(s=>hatedBy(players,s.id).length)).slice(0,Math.ceil(cfg.rounds*.4)).map(l=>[l.find(s=>hatedBy(players,s.id).length)]),used=new Set(bad.map(l=>fam(l[0])));order=[...bad,...order.filter(l=>!used.has(fam(l[0])))]}
  const picks=order.slice(0,cfg.rounds),seen=new Set(),n=picks.length,share=cfg.kinds.includes("anime")?.2:1/cfg.kinds.length,plan=new Map();
  const can={name:s=>askTitle(s)||askArtist(s),who:s=>!!topFan(s)};
  for(const k of["who","name"]){if(!cfg.kinds.includes(k))continue;let want=cfg.kinds.length===1?n:Math.max(1,Math.round(n*share));for(const l of shuffle(picks,r)){if(!want)break;const s=!plan.has(l)&&l.find(can[k]);if(s){plan.set(l,[k,s]);want--}}}
  let rounds=picks.map(l=>{let[k,s]=plan.get(l)||["anime",l[0]];if(k==="name"){const t=askTitle(s),a=askArtist(s);k=t&&a?r()<.5?"title":"artist":t?"title":"artist"}
    const[o,a]=options(k,s,pool,players,r),mixed=k==="who"?o:shuffle(o,r);seen.add(twin(s));return{s:sid(s),q:k,o:mixed,a:mixed.indexOf(a)}});
  // The first song is always the classic question
  rounds=shuffle(rounds,r);const first=rounds.findIndex(x=>x.q==="anime");if(first>0)[rounds[0],rounds[first]]=[rounds[first],rounds[0]];
  return rounds.map((x,i)=>{let c="",m=1;if(cfg.cards||rule==="loaded"){let p=r()*(rule==="loaded"?.375:1);for(const k in CARDS)if(!c&&(p-=CARDS[k][1])<0)c=k;m=c==="glitch"?GLITCH[Math.floor(r()*6)]:c?CARDS[c][2]:1}
    return{...x,c,x:m}})}

export const clipSteps=(cfg,rule)=>cfg.clip===FULL?[FULL]:LADDER.filter(x=>x>=(rule==="blink"?1:cfg.clip)).slice(0,4);
export const limitOf=(cfg,rule)=>(cfg.clip===FULL?FULL:cfg.time)/(rule==="rush"?2:1);
// Full clips are all about speed: 1,000 points right away, falling fast at first, down to 200.
export const speedy=x=>Math.round((200+800*(1-Math.max(0,Math.min(1,x)))**2)/10)*10;
export const STEAL=200;

/* Every player's points, worked out from the answers alone, so all screens agree.
   answers[round][uid] = {o: option, t: seconds, k: longer clips used}. Returns rounds of {uid: {ok, pts, run, why: [[text, points]]}}. */
export function scoreGame(meta,players,answers,lots){
  const cfg=cfgOf(meta),qs=list(meta.qs),uids=Object.keys(players||{}),sum=Object.fromEntries(uids.map(u=>[u,0])),run=Object.fromEntries(uids.map(u=>[u,0])),all=Object.values(players||{}),limit=limitOf(cfg,meta.rule),done=meta.phase==="done"?qs.length:meta.round+(meta.reveal?1:0);
  return qs.slice(0,done).map((q,i)=>{
    const got=answers?.[i]||{},right=uids.filter(u=>got[u]?.o===q.a),song=songOf(q.s),tens=song?tenOf(all,song.id):[],low=Math.min(...uids.map(u=>sum[u])),last=uids.filter(u=>sum[u]===low),out={};
    const first=right.slice().sort((a,b)=>got[a].t-got[b].t||(a<b?-1:1))[0],steal=first&&tens.length&&!tens.includes(players[first].list)?first:null,double=meta.rule==="opposite"&&song&&hatedBy(all,song.id).length;
    // One player answers for the lowest bid. If they miss, they lose half the points and the others share them all. Without that loss, blind guesses at 1 second win too often. With no bids, everyone answers for less.
    if(cfg.mode==="bid"){const lot=lotOf(meta,lots,i),w=lot.uid,v=worth(lot.secs),hit=w&&got[w]?.o===q.a;
      for(const u of uids){const why=[],ok=w?u===w&&hit:right.includes(u);if(!w){if(ok)why.push(["Right answer",OPEN])}else if(u===w)why.push(ok?[`Right with ${lot.secs} ${lot.secs===1?"second":"seconds"}`,v]:["Missed it",-Math.round(v/20)*10]);else if(!hit)why.push([`${players[w]?.name||"The bidder"} missed it`,Math.round(v/Math.max(1,uids.length-1)/10)*10]);
        if(why.length){let now=why[0][1];const times=(m,t)=>{if(m!==1){const d=Math.round(now*(m-1)/10)*10;why.push([t,d]);now+=d}};if(q.c)times(q.x,`${CARDS[q.c][0]} x${q.x}`);if(double)times(2,"Opposite day x2");if(now>0&&meta.rule==="comeback"&&uids.length>1&&last.length<uids.length&&last.includes(u))times(2,"Comeback x2")}
        const sat=!!w&&u!==w;if(!sat)run[u]=ok?run[u]+1:0;out[u]={ok,pts:why.reduce((s,x)=>s+x[1],0),run:run[u],why,t:got[u]?.t,answered:!!got[u],sat,secs:u===w?lot.secs:0,missed:u===w&&!hit,v}}
      for(const u of uids)sum[u]+=out[u].pts;return out}
    for(const u of uids){const a=got[u],ok=a?.o===q.a,why=[];if(ok)run[u]++;else run[u]=0;
      if(ok){const quick=cfg.clip===FULL?speedy(a.t/limit):Math.max(250,Math.round((1000-200*(a.k||0)-750*Math.max(0,Math.min(1,a.t/limit))*.6)/10)*10);why.push(["Right answer",quick]);
        if(meta.rule==="streaks"){if(run[u]>1)why.push([`${run[u]} in a row`,100*(run[u]-1)])}else if(run[u]>=3)why.push([`${run[u]} in a row`,200]);
        if(u===steal)why.push([`Stolen from ${tens[0]}`,STEAL]);
        let now=why.reduce((s,x)=>s+x[1],0);const times=(m,t)=>{if(m!==1){const d=Math.round(now*(m-1)/10)*10;why.push([t,d]);now+=d}};
        if(q.c)times(q.x,`${CARDS[q.c][0]} x${q.x}`);if(double)times(2,"Opposite day x2");if(meta.rule==="comeback"&&uids.length>1&&last.length<uids.length&&last.includes(u))times(2,"Comeback x2")}
      else if(a&&meta.rule==="careful")why.push(["Wrong answer",-300]);
      const pts=why.reduce((s,x)=>s+x[1],0);out[u]={ok,pts,run:run[u],why,t:a?.t,answered:!!a}}
    for(const u of uids)sum[u]+=out[u].pts;
    return out})}
export function standings(meta,players,answers,lots){
  const rounds=scoreGame(meta,players,answers,lots);
  return Object.entries(players||{}).map(([uid,p])=>{const mine=rounds.map(r=>r[uid]);return{uid,p,pts:mine.reduce((s,x)=>s+x.pts,0),right:mine.filter(x=>x.ok).length,run:mine.at(-1)?.run||0,best:Math.max(0,...mine.map(x=>x.run))}}).sort((a,b)=>b.pts-a.pts||b.right-a.right)}

// The moments worth talking about at the end
export function moments(meta,players,answers,lots){
  const rounds=scoreGame(meta,players,answers,lots),qs=list(meta.qs),name=u=>players[u].name,out=[],flat=rounds.flatMap((r,i)=>Object.entries(r).map(([u,x])=>({u,i,...x,s:songOf(qs[i].s)}))).filter(x=>x.s),many=Object.keys(players).length>1;
  const fast=flat.filter(x=>x.ok).sort((a,b)=>a.t-b.t)[0],run=flat.slice().sort((a,b)=>b.run-a.run)[0],steal=flat.filter(x=>x.why.some(w=>w[0].startsWith("Stolen"))).sort((a,b)=>b.pts-a.pts)[0],big=flat.slice().sort((a,b)=>b.pts-a.pts)[0],hard=flat.filter(x=>x.ok).sort((a,b)=>a.s.ease-b.s.ease)[0],none=rounds.map((r,i)=>[i,Object.values(r).every(x=>!x.ok)]).filter(x=>x[1]).map(([i])=>songOf(qs[i].s)).filter(Boolean).sort((a,b)=>b.ease-a.ease)[0];
  const brave=flat.filter(x=>x.ok&&x.secs).sort((a,b)=>a.secs-b.secs||a.s.ease-b.s.ease)[0],flop=flat.filter(x=>x.missed).sort((a,b)=>a.secs-b.secs)[0],sec=n=>`${n} ${n===1?"second":"seconds"}`;
  if(brave)out.push(["Best ear",`${name(brave.u)} named ${brave.s.n} after ${sec(brave.secs)}.`]);
  if(flop)out.push(["Overconfident",`${name(flop.u)} bid ${sec(flop.secs)} on ${flop.s.n} and missed.`]);
  if(fast&&!brave)out.push(["Fastest answer",`${name(fast.u)} got ${fast.s.n} in ${Math.max(.1,fast.t).toFixed(1)} seconds.`]);
  if(steal)out.push(["Best steal",`${name(steal.u)} took ${steal.s.n} from ${steal.why.find(w=>w[0].startsWith("Stolen"))[0].slice(12)}.`]);
  if(run?.run>2)out.push(["Longest streak",`${name(run.u)} got ${run.run} in a row.`]);
  if(big?.pts>1000)out.push(["Biggest round",`${name(big.u)} made ${big.pts.toLocaleString("en-US")} points on ${big.s.n}.`]);
  if(hard&&hard.s.lv>2)out.push(["Hardest catch",`${name(hard.u)} knew ${hard.s.n} from ${DB.anime[hard.s.id].t}.`]);
  if(none)out.push([many?"Nobody got it":"The one that got away",`${none.n} from ${DB.anime[none.id].t}.`]);
  return out}
