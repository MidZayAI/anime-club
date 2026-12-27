// The rules of the auction and the daily draft. Everything is worked out from the room's seed and its log of bids, so every screen agrees.
import {DB,DONE,rng,shuffle} from "./core.js";
import {POWER,cost,fame,list,poolFor,ratingOf,slotScore} from "./market.js";

// key, name, how much it counts. The first four are drafted first.
export const SLOTS=[["cast","Supporting cast",1],["world","Setting",1],["music","Soundtrack",1],["lead","Main character/s",1.25],["end","Ending",1.25],["genre","Genre slot",1.25],["anim","Animation",1.5],["story","Story",1.5]];
const WORTH=Object.fromEntries(SLOTS.map(([k,,w])=>[k,w]));
// key: name, special slot, what the build is called, what it's like as a second flavor
export const GENRES={
  romance:["Romance","Chemistry","romance","tender"],battle:["Battle","Fights","battle epic","explosive"],mystery:["Mystery","The twist","mystery","twisty"],
  comedy:["Comedy","Funniest moments","comedy","goofy"],comfy:["Comfy","The vibe","comfort show","cozy"],weird:["Weird","Strangest moment","fever dream","unhinged"],
  fantasy:["Fantasy","Magic and lore","fantasy","magical"],scifi:["Sci-fi","The big idea","sci-fi story","futuristic"],drama:["Drama","The tearjerker","tearjerker","bittersweet"],
  school:["School","The friend group","school story","youthful"],dark:["Dark","The dread","dark thriller","grim"],stage:["Sports and music","The big performance","story about giving it everything","high-energy"]};
export const slotName=(k,genre)=>k==="genre"&&GENRES[genre]?GENRES[genre][1]:SLOTS.find(s=>s[0]===k)?.[1];

export const RULES={
  throwback:["Throwback night","Shows from before 2010 score +2."],movies:["Movie night","Movies score +2, and every category has one."],
  gems:["Hidden gems","Lesser-known shows score +2."],bargains:["Bargain hunters","Any show that cost $5 or less scores +2."],
  gobig:["Go big","Your most expensive show counts double."],savers:["Savers","Every $5 you have left at the end is worth 1 point."],
  opposite:["Opposite day","Ratings flip: a 1/10 from you counts like a 10/10. Shows anyone here rated 4 or lower score +4 and cost $10 or more."],studio:["Studio loyalty","+2 points for each pair of shows from the same studio."],
  thieves:["Thieves' night","+2 for taking a show a rival gave 9 or 10."],blind:["Blind faith","Ratings stay hidden until a show is picked."],
  speed:["Speed round","The clock is 5 seconds, and raises start at $3."],broke:["Broke","Everyone starts with $60 instead of $100."],
  mainfirst:["Main event first","Ending, genre, Animation and Story come first, so pick your genre now."]};
// Alone there's no bidding and prices are higher, so some rules read differently. AMOUNT: [with friends, alone] in dollars.
export const AMOUNT={bargains:[5,14],savers:[5,10]};
const ALONE={speed:"You get 10 seconds for each show.",broke:"You start with $60 instead of $100, and prices drop to match.",
  bargains:`Any show that cost $${AMOUNT.bargains[1]} or less scores +2.`,savers:`Every $${AMOUNT.savers[1]} you have left at the end is worth 1 point.`,
  opposite:"Ratings flip: a 1/10 from you counts like a 10/10. Shows any of you rated 4 or lower score +4 and cost $30 or more."};
export const ruleText=(rule,solo)=>solo&&ALONE[rule]||RULES[rule][1];
// Rules that no longer come up, for builds made with them.
export const ruleName=rule=>RULES[rule]?.[0]??{home:"Home advantage"}[rule];
// "none" is a draft without a house rule.
export const introOf=rule=>RULES[rule]?T.rule:T.open;
export const drawRule=(seen=[])=>{const left=Object.keys(RULES).filter(k=>!seen.includes(k));return shuffle(left.length?left:Object.keys(RULES))[0]};

// Times in ms. A round starts with a banner if it's stacked (big), then the cards are dealt face down (deal) and turn over one by one:
// every flip ms for a normal card, a glow (hold) and a moment to look (show) for a special one, and slam then star for a perfect 10.
export const T={rule:7500,open:4200,big:2300,deal:1000,flip:520,hold:750,show:900,settle:1100,star:4200,slam:1700,first:14000,raise:8000,sold:2200,pick:20000,place:15000,genre:20000,named:3000,mystery:4400,turn:2000,taken:2600,solo:10000,next:1300,warn:2600};
export const clock=(rule,bids)=>rule==="speed"?5000:bids?T.raise:T.first;
export const steps=rule=>rule==="speed"?[3,8]:[1,5];
export const budget=rule=>rule==="broke"?60:100;
export const tune={fit:12,tie:8,share:.5,tag:.5,mystery:8,hated:20,solo:3,soloMystery:2.6,great:3,keep:8,known:.4,floor:5,curve:1.75,level:.54};
// The rounds with an extra card and two shows that are great at it. Everyone is told to save up for them.
export const STACKED=["anim","story"];
export const catsFor=rule=>{const k=SLOTS.map(s=>s[0]);return rule==="mainfirst"?[...k.slice(4),...k.slice(0,4)]:k};
const genreAt=rule=>rule==="mainfirst"?0:4;

export const priceOf=id=>Math.max(1,Math.round(cost(fame(id))));
// Every show has a price, a share of its value, so two good ones can't both go for nothing. The mystery show's never changes, so it gives nothing away.
// Alone, prices are higher (tune.solo), because nobody else pushes them up: enough for a few big shows, never for all of them.
// On Opposite day the hated shows are the prize, so they aren't cheap.
export const tagOf=(g,id,ids=g.ids)=>Math.max(1,Math.ceil((id===ids.at(-1)?(g.solo?tune.soloMystery:tune.mystery):g.rule==="opposite"&&hated(id,g.lists)?Math.max(tune.hated,priceOf(id)):priceOf(id))*tune.tag*(g.solo?tune.solo:1)*budget(g.rule)/100));
// What someone pays for a show: what their bid costs them or the show's price, whichever is higher, but never more than they can spare.
export const owes=(g,u,c,id,ids=g.ids)=>Math.max(c,Math.min(g.max(u),tagOf(g,id,ids)));
// The shows someone can take: the ones they can afford, or the cheapest left if that's none, so nobody gets stuck. Without this, spending everything early would still get you big shows late.
export const choices=(g,u,free=g.free||g.ids)=>{const p=id=>tagOf(g,id),ok=free.filter(id=>p(id)<=g.max(u)),low=Math.min(...free.map(p));return ok.length?ok:free.filter(id=>p(id)===low)};
// Losing the bid still costs a share of your last one.
export const lostPrice=c=>Math.max(1,Math.ceil(c*tune.share));
export const genreScore=(id,g)=>DB.scores.genres[id]?.[g]??2;
export const belongs=(id,g)=>DB.scores.genres[id]?.[g]!=null;
export const baseScore=(id,slot,genre)=>slot==="genre"?genreScore(id,genre):slot==="anim"?.65*slotScore(id,"anim")+.35*slotScore(id,"art"):slotScore(id,slot);
// What a show is known for: how far a slot stands out from the rest of that same show.
const KNOWN=SLOTS.map(s=>s[0]).filter(k=>k!=="genre");
export const knownFor=(id,k)=>baseScore(id,k)-KNOWN.reduce((s,x)=>s+(x===k?0:baseScore(id,x)),0)/(KNOWN.length-1);
const themed=(id,k)=>baseScore(id,k)>=tune.floor&&knownFor(id,k)>=tune.known;
// Some people rate harder than others. A rating counts as the one that sits equally high on everyone's lists taken together.
let scale=null;
function fairScale(){
  const rated=p=>p.rows.filter(r=>r.status===DONE&&r.score).map(r=>r.score),groups=DB.people.map(p=>[p.user,rated(p)]).filter(g=>g[1].length>=20);
  const part=(l,f)=>l.filter(f).length/l.length,at=x=>{for(let v=1;v<10;v++)if(groups.reduce((s,[,l])=>s+part(l,y=>y<=v),0)/groups.length>=x)return v;return 10};
  return Object.fromEntries(groups.map(([u,l])=>[u,[0,1,2,3,4,5,6,7,8,9,10].map(v=>!v?0:v===10?10:at(part(l,y=>y<v)+part(l,y=>y===v)/2))]))}
export const fairly=(user,r)=>r&&((scale??=fairScale())[user]?.[r]??r);
export const fairRating=(user,id)=>fairly(user,ratingOf(user,id));
const RARE=a=>(a.p||0)<200000;
// Shows a house rule rewards. Every category gets one, so there's always something worth bidding for.
const hated=(id,lists)=>lists.some(u=>{const r=ratingOf(u,id);return r>0&&r<=4});
const HOUSE={opposite:(a,lists)=>hated(a.id,lists),throwback:a=>a.y&&a.y<2010,movies:a=>a.ty==="Movie",gems:RARE};

// What makes a card special, from prices and ratings everyone can see.
export function special(id,lists){
  const f=DB.anime[id].f,owner=lists.find(u=>(DB.signatures[u]||[]).some(t=>DB.byTitle[t]?.f===f)),r=lists.map(u=>[u,ratingOf(u,id)||0]),tens=r.filter(x=>x[1]===10).map(x=>x[0]);
  // A signature keeps its own card, whatever the others think of it.
  const ten=tens.includes(owner)?owner:tens[0],x=ten?{ten}:{};if(owner)return{kind:"signature",owner,...x};
  // Loved: a 10 from someone, and nobody below 8. Hated: a 1/10 from anyone, which counts for more than being famous.
  const rated=r.filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);if(rated.length>1&&tens.length&&rated.at(-1)[1]>=8)return{kind:"shared",by:rated.map(x=>x[0]),tens:tens.length};
  const love=r.filter(x=>fairly(x[0],x[1])>=8);if(love.length>1)return{kind:"shared",by:love.map(x=>x[0]),...x};
  if(ten)return{kind:"ten",owner:ten,ten};
  const ones=rated.filter(x=>x[1]===1).map(x=>x[0]);if(ones.length)return{kind:"flop",owner:ones[0],score:1,by:ones};if(priceOf(id)>=20)return{kind:"big"};
  const bad=rated.at(-1);return bad?.[1]===2?{kind:"flop",owner:bad[0],score:2}:{kind:""}}
// The cards that stop everything when they turn up: a 10/10, two or more 10s, or a 1/10.
export const isStar=s=>!!(s?.ten||s?.tens>1||(s?.kind==="flop"&&s.by));
// Plain cards can turn up as a variant: kind, name, how often, and what it adds. A glitched card's score is multiplied by something nobody sees until the end. These average exactly 1, so it's a coin flip.
export const VARIANTS={silver:["Silver",1/6,1],gold:["Gold",1/12,2],prism:["Prismatic",1/30,3],glitch:["Glitched",1/8,0]};
export const GLITCH=[-1,0,.5,1.5,2,3];
export function variantOf(seed,id){let x=rng(seed+"variant"+id)();for(const k in VARIANTS)if((x-=VARIANTS[k][1])<0)return k;return""}
export const glitchOf=(seed,id)=>GLITCH[Math.floor(rng(seed+"glitch"+id)()*GLITCH.length)];
export const cardOf=(g,id)=>{const s=special(id,g.lists);return s.kind?s:{kind:variantOf(g.seed,id)}};

// Every show for the whole game, one per franchise. The last one in each round is the mystery show. The genre category is dealt once genres are known.
const deals=new Map(),spare=new Map(),spareKey=meta=>meta.seed+meta.rule+list(meta.lists)+list(meta.past);
export function deal(meta,genres){
  const lists=list(meta.lists),ready=lists.length&&list(meta.order).every(u=>genres?.[u]),key=spareKey(meta)+(ready?list(meta.order).map(u=>genres[u].g):"");if(deals.has(key))return deals.get(key);
  const n=lists.length,r=rng(meta.seed+"auction"),pool=new Map();
  for(const u of new Set(lists))for(const x of poolFor(u)){const o=pool.get(x.a.f)||{a:x.a,best:-1,by:new Set()};if(x.score>o.best){o.a=x.a;o.best=x.score}o.by.add(u);pool.set(x.a.f,o)}
  // Shows from recent games (meta.past) go to the bottom, so they only come back when nothing else fits.
  const old=new Set(list(meta.past)),mixed=shuffle([...pool.values()].sort((x,y)=>x.a.f-y.a.f),r),deck=[...mixed.filter(o=>!old.has(o.a.f)),...mixed.filter(o=>old.has(o.a.f))],out={},cats=SLOTS.map(s=>s[0]).filter(k=>k!=="genre"),size=k=>n+2+(STACKED.includes(k)||k==="genre");
  const seen=new Set(),veil=(k,q)=>{const l=out[k]=shuffle(out[k],q);const last=l.length-1;if(seen.has(l[last])){const j=l.findIndex(id=>!seen.has(id));if(j>=0)[l[j],l[last]]=[l[last],l[j]]}};
  for(const k of cats)out[k]=[];
  const put=(k,test)=>{if(out[k].length>=size(k))return false;const i=deck.findIndex(test);if(i<0)return false;out[k].push(deck.splice(i,1)[0].a.id);return true};
  for(const k of STACKED)for(let i=0;i<tune.great;i++)put(k,o=>baseScore(o.a.id,k)>=8&&priceOf(o.a.id)>=12)||put(k,o=>baseScore(o.a.id,k)>=7.5);
  const spots=shuffle(cats,r);let s=0;const spot=test=>{for(let i=0;i<cats.length;i++){const k=spots[s++%cats.length];if(put(k,test)){seen.add(out[k].at(-1));return}}};
  for(const u of new Set(lists)){const t=shuffle(DB.signatures[u]||[],r).map(t=>DB.byTitle[t]?.f).filter(f=>deck.some(o=>o.a.f===f)).sort((x,y)=>old.has(x)-old.has(y))[0];if(t)spot(o=>o.a.f===t)}
  spot(o=>special(o.a.id,lists).kind==="shared");
  const house=meta.rule==="gems"?null:HOUSE[meta.rule];if(house)for(const k of cats)if(!out[k].some(id=>house(DB.anime[id],lists))&&(put(k,o=>house(o.a,lists)&&themed(o.a.id,k))||put(k,o=>house(o.a,lists))))seen.add(out[k].at(-1));
  // Great Animation and Story shows are kept for their own rounds, so saving up pays off. Special cards can still turn up anywhere.
  // Shows known for the category, except two: one of them could be the mystery show, so at least one face-up show is anything at all.
  const fill=k=>{for(let i=0;out[k].length<size(k)&&deck.length;i++){const u=lists[(i+s)%n],free=o=>k==="genre"||STACKED.includes(k)||STACKED.every(x=>baseScore(o.a.id,x)<tune.keep);(k!=="genre"&&out[k].length<size(k)-2&&(put(k,o=>o.by.has(u)&&free(o)&&themed(o.a.id,k))||put(k,o=>free(o)&&themed(o.a.id,k))))||put(k,o=>o.by.has(u)&&free(o))||put(k,free)||put(k,()=>true)}s++};
  cats.forEach(k=>{fill(k);veil(k,r)});
  spare.set(spareKey(meta),deck.map(o=>o.a.id));
  if(ready){out.genre=[];const q=rng(meta.seed+"genre");for(const u of list(meta.order)){const g=genres[u].g,top=deck.filter(o=>belongs(o.a.id,g)).sort((x,y)=>genreScore(y.a.id,g)-genreScore(x.a.id,g)||x.a.id-y.a.id),good=top.filter((o,i)=>i<8||genreScore(o.a.id,g)>=7),strong=good.filter(o=>genreScore(o.a.id,g)>=6),pick=shuffle(strong.length?strong:good,q).sort((x,y)=>old.has(x.a.f)-old.has(y.a.f))[0];if(pick&&put("genre",o=>o===pick))seen.add(pick.a.id)}fill("genre");veil("genre",q)}
  deals.set(key,out);return out}

// Where the game stands right now. Each round is one auction for first pick, then everyone picks a show in order of their last bid.
// Alone there's no auction (meta.solo): each round goes straight from the cards to the pick. The cards come from everyone's lists, and meta.mine says whose ratings count.
// phase: rule, genre, named, reveal, bid, pick, mystery, place, taken or over.
export function read(state,now){
  const {meta}=state,order=list(meta.order),lists=list(meta.lists),rule=meta.rule,cats=catsFor(rule),genres=state.genres||{},dealt=deal(meta,genres),solo=!!meta.solo,listOf=u=>solo?meta.mine:lists[order.indexOf(u)],wait=ms=>!solo?ms:rule==="speed"?T.solo:Infinity;
  const g={seed:meta.seed,solo,order,lists,rule,cats,genres,listOf,spare:spare.get(spareKey(meta))||[],builds:{},money:{},log:[],cat:-1};
  for(const u of order){g.builds[u]=[];g.money[u]=budget(rule)}
  g.open=u=>SLOTS.map(s=>s[0]).filter(k=>!g.builds[u].some(p=>p.slot===k)&&(k!=="genre"||genres[u]));
  g.max=u=>g.money[u]-(SLOTS.length-g.builds[u].length-1);
  const take=(u,id,c,slot,x={})=>{g.money[u]-=c;g.builds[u].push({uid:u,id,c,slot,...x})};
  let t=(meta.startedAt||now)+introOf(rule);if(now<t)return{...g,phase:"rule",since:t-introOf(rule),until:t};
  for(let ci=0;ci<cats.length;ci++){
    const cat=cats[ci];
    if(ci===genreAt(rule)){if(!order.every(u=>genres[u]))return{...g,phase:"genre",since:t,until:t+wait(T.genre),cat:ci};t=Math.max(t,...order.map(u=>genres[u].at||0))+T.named;if(now<t)return{...g,phase:"named",since:t-T.named,until:t,cat:ci}}
    const ids=dealt[cat]||[],key="c"+ci,rec={...state.lots?.[key]},got=new Map(),ties=order.map((_,i)=>order[(i+ci)%order.length]);
    const cards=ids.map(id=>cardOf(g,id)),star=i=>isStar(cards[i])&&rule!=="blind",flips=[],dealt0=t+(STACKED.includes(cat)?T.big:0);let at=dealt0+T.deal;
    ids.slice(0,-1).forEach((_,i)=>{const hold=!star(i)&&!!cards[i].kind&&!["silver","gold"].includes(cards[i].kind)&&(rule!=="blind"||["big","prism","glitch"].includes(cards[i].kind)),up=at+(star(i)?T.slam:hold?T.hold:0);flips.push({at,up,star:star(i),hold});at=star(i)?at+T.star:up+(hold?T.show:T.flip)});
    const opens=at+T.settle,bids=list(rec.bids),top=bids.at(-1),able=u=>g.max(u)>=(top?top.c+steps(rule)[0]:1),out=u=>!!rec.out?.[u]||!able(u),round={key,ids,cards,cat:ci,catKey:cat,bids,top,got,flips,opens,dealt:dealt0};
    if(solo){rec.sold={at:opens,n:"0"};if(now<opens&&!state.left?.[key+"_0"])return{...g,...round,phase:"reveal",since:t,until:opens}}
    if(!rec.sold){const rivals=order.filter(u=>u!==top?.uid&&!out(u));
      return{...g,...round,able,out,gaveUp:rec.out||{},rivals,phase:now<opens?"reveal":"bid",since:t,until:(top?Math.max(top.at||now,opens):opens)+clock(rule,bids.length),settled:!rivals.length}}
    const final=bids.slice(0,+rec.sold.n||0),last=u=>Math.max(0,...final.filter(b=>b.uid===u).map(b=>b.c)),line=[...ties].sort((x,y)=>last(y)-last(x)||g.money[y]-g.money[x]).map((uid,k)=>({uid,c:k?lostPrice(last(uid)):Math.max(1,last(uid))}));
    t=rec.sold.at||now;const sold={...round,line,soldAt:t};
    for(let k=0;k<line.length;k++){
      const {uid,c:least}=line[k],pick=state.left?.[`${key}_${k}`],spot=state.left?.[`${key}_${k}p`],free=ids.filter(id=>![...got.values()].some(x=>x.id===id)),from=t+(k||solo?0:T.sold);
      if(!pick)return{...g,...sold,phase:"pick",uid,c:least,k,free,since:t,until:from+wait(T.pick)};
      const c=owes(g,uid,least,pick.id,ids),i=ids.indexOf(pick.id),hidden=i===ids.length-1,turn=(pick.at||now)+T.turn,up=turn+(star(i)?T.slam:0),x={uid,c,k,free,id:pick.id,special:cards[i],hidden,turn,up,star:star(i)};t=pick.at||now;
      if(hidden){const done=turn+(star(i)?T.star:T.mystery-T.turn);if(now<done&&!spot)return{...g,...sold,...x,phase:"mystery",since:t,until:done};if(!spot)t=done}
      if(!spot)return{...g,...sold,...x,phase:"place",since:t,until:t+wait(T.place)};
      got.set(uid,{...x,at:spot.at||now});g.log.push({...x,key:key+"_"+k,cat:ci,catKey:cat,bids:k?[]:final,at:spot.at||now});
      take(uid,pick.id,c,spot.slot,{ch:spot.ch,special:cards[i]});t=spot.at||now}
    const rest=solo?(STACKED.includes(cats[ci+1])&&!STACKED.includes(cat)?T.warn:T.next):T.taken;if(now<t+rest)return{...g,...sold,phase:"taken",since:t,until:t+rest};t+=rest;
  }
  return{...g,phase:"over"}}

// The three genres that suit what someone has so far. With nothing placed yet, their list decides.
export function suggest(g,u){
  const mine=g.builds[u].map(p=>p.id),user=g.listOf(u),sum=k=>mine.reduce((s,id)=>s+(belongs(id,k)?genreScore(id,k):0),0);
  const taste=k=>poolFor(user).filter(r=>fairly(user,r.score)>=8&&belongs(r.a.id,k)).length;
  // Only offer genres with a strong show left for everyone who might choose it.
  const stocked=k=>g.spare.filter(id=>genreScore(id,k)>=6).length>=g.order.length;
  return Object.keys(GENRES).filter(stocked).map(k=>[k,sum(k)+taste(k)*.02,mine.filter(id=>belongs(id,k)).length]).sort((x,y)=>y[1]-x[1]).slice(0,3)}
// What someone gets if they don't choose in time: the face-up show they rated highest.
export const autoPick=(g,u)=>{const user=g.listOf(u),v=id=>(flip(g.rule,fairRating(user,id))||4.5)*100+priceOf(id);const can=choices(g,u);return can.filter(id=>id!==g.ids.at(-1)).sort((a,b)=>v(b)-v(a))[0]??can[0]};
export const autoSlot=(g,u,catKey)=>{const o=g.open(u);return o.includes(catKey)?catKey:o[0]};

const flip=(rule,r)=>r&&(rule==="opposite"?11-r:r);
// Great picks count for more than their score and weak ones for less, so builds end up far apart.
export const curve=v=>Math.round(100*tune.level*(Math.max(0,v)/7)**(tune.curve-1))/100;
// Shows that belong together multiply their own points. need: how many it takes, and what each of them is multiplied by.
const YEAR="year",STUDIO="studio",GENRE="genre";
export const COMBOS={[STUDIO]:{2:1.25,3:1.6,4:2},[YEAR]:{3:1.5,4:2},[GENRE]:{5:1.15,6:1.25,7:1.4,8:2}};
const ties=id=>{const a=DB.anime[id];return[...new Set(a.s||[])].map(s=>[STUDIO,s]).concat(a.y?[[YEAR,a.y]]:[],Object.keys(GENRES).filter(k=>belongs(id,k)).map(k=>[GENRE,k]))};
const pays=(kind,n)=>{const c=COMBOS[kind];return c[Math.min(n,Math.max(...Object.keys(c)))]||1};
// Every combo in a build, best first: what ties it together, which shows, and the multiplier. Each show uses only its best one.
export function combos(ids){
  const m=new Map();for(const id of ids)for(const [kind,v] of ties(id)){const k=kind+v;(m.get(k)||m.set(k,{kind,v,ids:[]}).get(k)).ids.push(id)}
  return[...m.values()].map(c=>({...c,n:pays(c.kind,c.ids.length)})).filter(c=>c.n>1).sort((a,b)=>b.n-a.n||b.ids.length-a.ids.length)}
export const comboName=c=>c.kind===STUDIO?c.v:c.kind===YEAR?`from ${c.v}`:GENRES[c.v][0].toLowerCase();
export const comboOn=(all,id)=>all.find(c=>c.ids.includes(id));
// The combos that count: every show in only its best one.
export const teams=ids=>{const all=combos(ids);return all.map(c=>({...c,ids:c.ids.filter(x=>comboOn(all,x)===c)})).filter(c=>c.ids.length)};
// What taking a show would do right now: the combo it would start or grow, and its place in it.
export const comboWith=(g,u,id)=>comboOn(combos([...g.builds[u].map(p=>p.id),id]),id);
// What one pick is worth, with every step kept so the reveal can show it. times: everything it's multiplied by, and why.
export function scorePick(g,u,p,all=combos(g.builds[u].map(x=>x.id))){
  const user=g.listOf(u),a=DB.anime[p.id],r=ratingOf(user,p.id)||0,fair=fairly(user,r),base=baseScore(p.id,p.slot,g.genres[u]?.g),rate=POWER[flip(g.rule,fair)],s=p.special||{},notes=[];
  let v=base+rate;if(rate)notes.push([rate,`${r}/10${fair!==r?` as ${fair}`:""}`]);
  const add=(n,why)=>{v+=n;notes.push([n,why])};
  if(s.kind==="signature")s.owner===user?add(4,"signature"):add(5,"stolen");else if(s.kind==="shared")add(4,"shared favorite");else if(VARIANTS[s.kind]?.[2])add(VARIANTS[s.kind][2],VARIANTS[s.kind][0].toLowerCase());
  if(HOUSE[g.rule]?.(a,g.lists))g.rule==="opposite"?add(4,"hated"):add(2,RULES[g.rule][0].toLowerCase());
  if(g.rule==="bargains"&&p.c<=AMOUNT.bargains[+g.solo])add(2,"bargain");
  if(g.rule==="thieves"&&g.lists.some(x=>x!==user&&fairRating(x,p.id)>=9))add(2,"stolen from a rival");
  v=Math.max(0,v);const times=[[curve(v),"curve"]],tied=comboOn(all,p.id);
  if(s.kind==="glitch")times.push([glitchOf(g.seed,p.id),"glitch"]);if(tied)times.push([tied.n,`combo: ${comboName(tied)}`]);
  if(g.rule==="gobig"&&p===g.builds[u].reduce((m,x)=>x.c>m.c?x:m,p))times.push([2,"most expensive"]);
  const final=times.reduce((x,[n])=>x*n,v);return{p,base,notes,times,final,worth:WORTH[p.slot],points:tenth(final*WORTH[p.slot])}}
// Ignores the last digits first, so the same product in another order never rounds differently.
export const tenth=x=>Math.round(+(x*10).toPrecision(12))/10+0;
// The same score told as points won and lost: [why, points, kind]. It's rounded as it goes, so the lines always add up to the card.
export function breakdown(row,slot){
  const out=[];let v=row.base,x=1,at=0;const now=()=>Math.max(0,v)*curve(Math.max(0,v))*x,add=(why,kind)=>{const n=tenth(now());out.push([why,tenth(n-at),kind]);at=n},cap=t=>t[0].toUpperCase()+t.slice(1);
  add(`${slot} quality`,"base");
  for(const [n,why] of row.notes){v+=n;add(/^\d+\/10/.test(why)?`Your ${why.replace(/ as (\d+)$/,", counts as $1")}`:cap(why),"note")}
  if(row.worth!==1){x*=row.worth;add(`${slot} slot x${row.worth}`,"slot")}
  for(const [n,why] of row.times.slice(1).sort((a,b)=>(a[1]==="glitch")-(b[1]==="glitch"))){x*=n;add(why==="glitch"?`Glitch x${n}`:`${cap(why.replace("combo: ","combo, "))} x${n}`,why==="glitch"?"glitch":why.startsWith("combo")?"combo":"house")}
  return out.filter(([,n,kind])=>n||kind==="base"||kind==="glitch")}

const PLAIN=new Set(["Male Protagonist","Female Protagonist","Heterosexual","Shounen","Seinen","Shoujo","Josei","Award Winning","Ecchi","Nudity","CGI","Primarily Teen Cast","Primarily Adult Cast","Primarily Female Cast","Primarily Male Cast","Ensemble Cast"]);
const PLACES={School:"high school","School Club":"high school",College:"college",Rural:"small-town",Urban:"big-city",Work:"workplace",Office:"workplace",Medieval:"medieval",Dungeon:"dungeon",Isekai:"another-world","Urban Fantasy":"modern-magic",Space:"outer-space",Dystopian:"dystopian","Post-Apocalyptic":"end-of-the-world",Military:"wartime",War:"wartime","Virtual World":"virtual-world","Video Games":"video-game",Historical:"historical",Coastal:"seaside","Family Life":"family",Travel:"on-the-road",Steampunk:"steampunk",Cyberpunk:"cyberpunk"};
// What kind of anime this turned out to be, and how well it holds together. Up to 20 points.
export function identity(g,u){
  const picks=g.builds[u],aim=g.genres[u]?.g,weigh=p=>p.slot==="world"?2.5:["genre","lead","story"].includes(p.slot)?1.5:1;if(!picks.length||!aim)return{bonus:0,title:"An empty page",line:"",share:0};
  const mix=Object.keys(GENRES).map(k=>[k,picks.reduce((s,p)=>s+weigh(p)*(belongs(p.id,k)?genreScore(p.id,k):0),0)]).sort((x,y)=>y[1]-x[1]),flavor=mix.find(m=>m[0]!==aim&&!(aim==="school"&&m[0]==="comfy"))[0];
  const spots={};for(const p of picks)for(const tag of DB.anime[p.id].tg||[])if(PLACES[tag])spots[PLACES[tag]]=(spots[PLACES[tag]]||0)+weigh(p);
  const place=Object.entries(spots).filter(([k])=>!(aim==="school"&&/school/.test(k))&&!(k==="modern-magic"&&[aim,flavor].includes("fantasy"))).sort((x,y)=>y[1]-x[1])[0]?.[0];
  const bags=picks.map(p=>[...new Set([...DB.anime[p.id].g,...(DB.anime[p.id].tg||[])])].filter(x=>!PLAIN.has(x))),link=(i,j)=>Math.min(1,bags[i].filter(x=>bags[j].includes(x)).length/4);
  let sum=0,n=0;const ties=picks.map(()=>0);for(let i=0;i<bags.length;i++)for(let j=i+1;j<bags.length;j++){const l=link(i,j);sum+=l;n++;ties[i]+=l;ties[j]+=l}
  const fit=picks.filter(p=>belongs(p.id,aim)),share=fit.length/SLOTS.length,rank=picks.map((p,i)=>[p,(belongs(p.id,aim)?genreScore(p.id,aim):0)+ties[i]]).sort((x,y)=>y[1]-x[1]);
  const words=[GENRES[flavor][3],place,GENRES[aim][2]].filter(Boolean).join(" "),title=(/^[aeiou]/.test(words)?"An ":"A ")+words;
  const line=share>=.85?"Pure. Every part knows what it wants to be.":share>=.6?"It knows exactly what it is, with a few detours.":mix[0][0]!==aim&&mix[0][1]>(mix.find(m=>m[0]===aim)[1])*1.25?`You aimed for ${GENRES[aim][0].toLowerCase()}, but ${GENRES[mix[0][0]][0].toLowerCase()} took over.`:"It's still working out what it wants to be.";
  return{bonus:tenth(tune.fit*share+tune.tie*(n?sum/n:0)),share,fits:fit.length,title,line,best:rank[0][0],odd:belongs(rank.at(-1)[0].id,aim)?null:rank.at(-1)[0]}}

export function scoreBuild(g,u){
  const all=combos(g.builds[u].map(p=>p.id)),rows=SLOTS.map(([k])=>g.builds[u].find(p=>p.slot===k)).filter(Boolean).map(p=>scorePick(g,u,p,all)),slots=tenth(rows.reduce((s,r)=>s+r.points,0)),id=identity(g,u),extra=[];
  if(g.rule==="savers")extra.push(["Money left",Math.floor(g.money[u]/AMOUNT.savers[+g.solo])]);
  if(g.rule==="studio"){const c={};for(const p of g.builds[u])for(const s of DB.anime[p.id].s||[])c[s]=(c[s]||0)+1;extra.push(["Studio pairs",2*Object.values(c).reduce((s,n)=>s+n*(n-1)/2,0)])}
  return{rows,slots,id,extra,combos:teams(g.builds[u].map(p=>p.id)),total:tenth(slots+id.bonus+extra.reduce((s,x)=>s+x[1],0))}}
