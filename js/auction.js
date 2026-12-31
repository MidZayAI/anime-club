// The rules of the auction and the daily draft. Everything is worked out from the room's seed and its log of bids, so every screen agrees.
// The pitches and boards are in pitch.js, the random events in events.js.
import {DB,DONE,rng,shuffle} from "./core.js";
import {POWER,cost,fame,guessOf,list,poolFor,ratingOf,slotScore} from "./market.js";
import {SLOTS,bigOf,boardOf,fitOf,fitPoints,isDuo,isPitch,offers,picked,pictureOf,pitchName,stampOf} from "./pitch.js";
import {eventOf,secret} from "./events.js";

// Older builds had a genre slot, named after the genre, and a house rule.
export const OLD_SLOTS=["cast","world","music","lead","end","genre","anim","story"];
const GENRE={romance:"Chemistry",battle:"Fights",mystery:"The twist",comedy:"Funniest moments",comfy:"The vibe",weird:"Strangest moment",fantasy:"Magic and lore",scifi:"The big idea",drama:"The tearjerker",school:"The friend group",dark:"The dread",stage:"The big performance"};
export const slotName=(k,genre)=>k==="genre"?GENRE[genre]||"Genre slot":SLOTS[k];
const OLD_RULES={throwback:"Throwback night",gems:"Hidden gems",opposite:"Opposite day",thieves:"Thieves' night",blind:"Blind faith",speed:"Speed round",broke:"Broke",feature:"Double feature",attract:"Opposites attract",
  home:"Home advantage",movies:"Movie night",bargains:"Bargain hunters",gobig:"Go big",savers:"Savers",studio:"Studio loyalty",mainfirst:"Main event first"};
export const ruleName=rule=>OLD_RULES[rule];

// Times in ms. A card turns over after flip ms if it's a normal one, a glow (hold) and a moment to look (show) if it's special, and slam then star if it's a perfect 10.
export const T={pitch:30000,pitched:4200,event:3200,deal:900,flip:420,hold:750,show:900,settle:700,star:3200,slam:1300,signature:5400,reveal:2700,first:14000,raise:8000,rush:3000,sold:1800,pick:20000,choose:30000,place:15000,mystery:4400,turn:2000,taken:5600,next:3600};
export const STEPS=[1,5]; // what the two bid buttons add
export const BUDGET=100;
// share: what a losing bid costs. tag, solo, mystery: prices when you play alone. bonus: a signature or a shared favorite. form: how far a hidden score moves from game to game. big: what the two big slots count. duo: an iconic pair in the main character slot. nine: a 9/10 from one person, for whoever takes it.
// fits, perfect: how many shows that fit each pitch are dealt face up, how many of those fit it perfectly, and how many that player rated highly.
export const tune={share:.5,tag:.5,hated:20,solo:3,mystery:2.6,bonus:3,form:1,extra:3,soloExtra:2,big:2,fits:8,perfect:2,loved:4,dump:5,payday:20,duo:2.5,nine:2};

// Prices are only for playing alone, where nobody else pushes them up: enough for a few big shows, never for all of them. A face-down show's never changes, so it gives nothing away.
export const priceOf=id=>Math.max(1,Math.round(cost(fame(id))));
export const tagOf=(g,id,ids=g.ids)=>!g.solo?1:Math.max(1,Math.ceil((id===ids.at(-1)||g.dark?tune.mystery:priceOf(id))*tune.tag*tune.solo));
// With friends everyone pays for their own bid and nothing else. Alone it's the show's price, but never more than you can spare.
export const owes=(g,u,c,id,ids=g.ids)=>g.solo?Math.max(c,Math.min(g.max(u),tagOf(g,id,ids))):c;
// The shows someone can take. Alone: the ones they can afford, or the cheapest left if that's none, so nobody gets stuck.
export const choices=(g,u,free=g.free||g.ids)=>{if(!g.solo)return free;const p=id=>tagOf(g,id),ok=free.filter(id=>p(id)<=g.max(u)),low=Math.min(...free.map(p));return ok.length?ok:free.filter(id=>p(id)===low)};
// Losing the bid still costs a share of your last one.
export const lostPrice=c=>Math.max(1,Math.ceil(c*tune.share));
// How good a show is in a slot this game. It moves a little every time, so nobody can learn the scores by heart.
const formed=(seed,key,v)=>Math.max(1,Math.min(10,Math.round(10*(v+tune.form*(2*rng(seed+"form"+key)()-1)))/10));
export const baseScore=(seed,id,slot)=>formed(seed,id+slot,slotScore(id,slot));
// The main character slot is worth as much as the characters in it, on average.
export const leadScore=(seed,id,ch)=>{const l=picked(id,ch);return l.length?tenth(l.reduce((a,c)=>a+formed(seed,id+"lead"+c[0],c[1]),0)/l.length):baseScore(seed,id,"lead")};
// Some people rate harder than others. A rating counts as the one that sits equally high on everyone's lists taken together.
let scale=null;
function fairScale(){
  const rated=p=>p.rows.filter(r=>r.status===DONE&&r.score).map(r=>r.score),groups=DB.people.map(p=>[p.user,rated(p)]).filter(g=>g[1].length>=20);
  const part=(l,f)=>l.filter(f).length/l.length,at=x=>{for(let v=1;v<10;v++)if(groups.reduce((s,[,l])=>s+part(l,y=>y<=v),0)/groups.length>=x)return v;return 10};
  return Object.fromEntries(groups.map(([u,l])=>[u,[0,1,2,3,4,5,6,7,8,9,10].map(v=>!v?0:v===10?10:at(part(l,y=>y<v)+part(l,y=>y===v)/2))]))}
export const fairly=(user,r)=>r&&((scale??=fairScale())[user]?.[r]??r);
export const fairRating=(user,id)=>fairly(user,ratingOf(user,id));
// What a show adds for one person: from their own rating, or from the guess if they never rated it.
export const powerOf=(user,id)=>POWER[fairRating(user,id)||guessOf(id)];
const hated=(id,lists)=>lists.some(u=>{const r=ratingOf(u,id);return r>0&&r<=4}),adored=(id,lists)=>lists.some(u=>ratingOf(u,id)>=9);

// What makes a card special, from prices and ratings everyone can see.
export function special(id,lists){
  const f=DB.anime[id].f,owner=lists.find(u=>(DB.signatures[u]||[]).some(t=>DB.byTitle[t]?.f===f)),r=lists.map(u=>[u,ratingOf(u,id)||0]),tens=r.filter(x=>x[1]===10).map(x=>x[0]);
  // A signature keeps its own card, whatever the others think of it.
  const ten=tens.includes(owner)?owner:tens[0],x=ten?{ten}:{};if(owner)return{kind:"signature",owner,...x};
  // Loved: a 10 from someone, and nobody below 8. Hated: a 1/10 from anyone, which counts for more than being famous.
  const rated=r.filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);if(rated.length>1&&tens.length&&rated.at(-1)[1]>=8)return{kind:"shared",by:rated.map(x=>x[0]),tens:tens.length};
  const love=r.filter(x=>fairly(x[0],x[1])>=8);if(love.length>1)return{kind:"shared",by:love.map(x=>x[0]),...x};
  if(ten)return{kind:"ten",owner:ten,ten};
  const nine=r.find(x=>x[1]===9)?.[0];if(nine)return{kind:"nine",owner:nine,by:[nine]};
  // Split: somebody likes it and somebody else gave it a 1 or a 2.
  if(rated.length>1&&rated[0][1]>=6&&rated.at(-1)[1]<=2)return{kind:"split",owner:rated[0][0],foe:rated.at(-1)[0]};
  const ones=rated.filter(x=>x[1]===1).map(x=>x[0]);if(ones.length)return{kind:"flop",owner:ones[0],score:1,by:ones};if(priceOf(id)>=20)return{kind:"big"};
  const bad=rated.at(-1);return bad?.[1]===2?{kind:"flop",owner:bad[0],score:2}:{kind:""}}
// The cards that stop everything when they turn up: a signature, or a 10/10 from anyone. A signature takes longer.
export const isStar=s=>!!(s?.ten||s?.tens||s?.kind==="signature");
const slamOf=s=>s.kind==="signature"?T.reveal:T.slam,lastsOf=s=>s.kind==="signature"?T.signature:T.star;
// Plain cards can turn up as a variant: kind, name, how often, and what it adds. A glitched card's score is multiplied by something nobody sees until the end. These average exactly 1, so it's a coin flip.
export const VARIANTS={silver:["Silver",1/6,1],gold:["Gold",1/12,2],prism:["Prismatic",1/30,3],glitch:["Glitched",1/8,0]};
export const GLITCH=[-1,0,.5,1.5,2,3];
export function variantOf(seed,id){let x=rng(seed+"variant"+id)();for(const k in VARIANTS)if((x-=VARIANTS[k][1])<0)return k;return""}
export const glitchOf=(seed,id)=>GLITCH[Math.floor(rng(seed+"glitch"+id)()*GLITCH.length)];
export const cardOf=(g,id)=>{const s=special(id,g.lists);return s.kind?s:{kind:variantOf(g.seed,id)}};

// How much one player should want a show: their best slot for it, compared with what usually goes there, plus their rating and their pitch.
let usual=null;
export function want(seed,pitch,user,id,sp){
  if(!usual){usual={};const ids=Object.keys(DB.scores.shows);DB.scores.slots.forEach((k,i)=>usual[k]=ids.reduce((s,x)=>s+DB.scores.shows[x][i],0)/ids.length)}
  const more=powerOf(user,id)+(["signature","shared"].includes(sp.kind)?tune.bonus:sp.kind==="nine"?tune.nine:VARIANTS[sp.kind]?.[2]||0),big=bigOf(pitch);
  return Math.max(...boardOf(pitch).map(k=>(big.includes(k)?tune.big:1)*(slotScore(id,k)-usual[k]+more)+fitPoints(pitch,id,k)))}

// Every show for the whole game, one per franchise, in eight packs. The last one in each is the mystery show and can be anything.
// It happens after the pitches are picked, and everyone gets the same number of shows that fit theirs. Alone, the cards suit all three pitches on offer, so the daily draft is the same for everyone.
const deals=new Map();
export function deal(meta,pitches){
  const lists=list(meta.lists),key=[meta.seed,lists,list(meta.past),pitches,meta.events].join("|");if(deals.has(key))return deals.get(key);
  const r=rng(meta.seed+"packs"),pool=new Map(),size=lists.length+(meta.solo?tune.soloExtra:tune.extra),event=eventOf(meta),g={seed:meta.seed,lists},shown=new Set(offers(meta,meta.solo?1:lists.length).flat().map(p=>pictureOf(p).f));
  for(const u of new Set(lists))for(const x of poolFor(u)){if(shown.has(x.a.f))continue;const o=pool.get(x.a.f)||{a:x.a,best:-1};if(x.score>o.best){o.a=x.a;o.best=x.score}pool.set(x.a.f,o)}
  // Shows from recent games (meta.past) go to the bottom, so they only come back when nothing else fits.
  const old=new Set(list(meta.past)),mixed=shuffle([...pool.values()].sort((x,y)=>x.a.f-y.a.f),r),deck=[...mixed.filter(o=>!old.has(o.a.f)),...mixed.filter(o=>old.has(o.a.f))].map(o=>({f:o.a.f,id:o.a.id,fit:pitches.map(p=>Math.max(0,fitOf(p,o.a.id)))}));
  const count=pitches.map(()=>[0,0]),room=o=>o.fit.every((n,i)=>!n||(count[i][0]<tune.fits&&(n<2||count[i][1]<tune.perfect))),none=o=>o.fit.every(n=>!n);
  const draw=(...tests)=>{for(const t of tests){const i=deck.findIndex(t);if(i>=0)return deck.splice(i,1)[0]}return null},faces=[];
  const loves=(o,i)=>Math.max(0,powerOf(lists[i],o.id)),joy=lists.map(()=>0),add=(o,to=faces)=>{if(!o)return;lists.forEach((_,i)=>joy[i]+=loves(o,i));o.fit.forEach((n,i)=>{if(n){count[i][0]++;if(n>1)count[i][1]++}});to.push(o)};
  // All-stars and the dumpster fill their whole round first.
  const test=event&&{allstars:o=>adored(o.id,lists),dumpster:o=>hated(o.id,lists)}[event.kind],theme=[];
  // With friends the dumpster opens with an ordinary show, so nothing gives it away before somebody has paid.
  const themed=size-1-(event?.kind==="dumpster"&&!meta.solo?1:0);if(test)while(theme.length<themed)add(draw(o=>test(o)&&room(o),test,()=>true),theme);
  // A signature show for everyone, a shared favorite and a hated show always turn up, face up.
  for(const u of new Set(lists)){const fs=new Set(shuffle(DB.signatures[u]||[],r).map(t=>DB.byTitle[t]?.f));add(draw(o=>fs.has(o.f)&&room(o),o=>fs.has(o.f)))}
  for(const kinds of[["shared"],["flop","split"]]){const is=o=>kinds.includes(special(o.id,lists).kind);add(draw(o=>is(o)&&room(o),is))}
  const total=8*(size-1)-theme.length;
  // Shows that fit your pitch come from your own list first, and everyone gets as many they love, so a longer list is no advantage.
  const mine=(o,i)=>!meta.solo&&ratingOf(lists[i],o.id)>0&&!old.has(o.f),fits=(n,i,k=9)=>draw(o=>k<tune.loved&&o.fit[i]===n&&room(o)&&mine(o,i)&&fairRating(lists[i],o.id)>=8,o=>o.fit[i]===n&&room(o)&&mine(o,i)&&(k<tune.loved||fairRating(lists[i],o.id)<8),o=>o.fit[i]===n&&room(o)&&mine(o,i),o=>o.fit[i]===n&&room(o));
  pitches.forEach((_,i)=>{while(count[i][1]<tune.perfect&&faces.length<total){const o=fits(2,i);if(!o)break;add(o)}});
  for(let k=0;k<tune.fits;k++)pitches.forEach((_,i)=>{if(count[i][0]<tune.fits&&faces.length<total)add(fits(1,i,k))});
  // The rest fit nobody, and go to whoever has had the fewest shows they love so far.
  const kind=o=>{const j=lists.map((_,i)=>joy[i]+loves(o,i));return Math.max(...j)-Math.min(...j)<=Math.max(2,Math.max(...joy)-Math.min(...joy)-1)};
  while(faces.length<total)add(draw(o=>none(o)&&!old.has(o.f)&&kind(o),none,room,()=>true));
  // The show most worth fighting over opens each round: the one at least two players want.
  const value=o=>o.v??=(()=>{const sp=cardOf(g,o.id),l=pitches.map((p,i)=>want(meta.seed,p,lists[i],o.id,sp)).sort((a,b)=>b-a);return(l[1]??l[0])+.25*l[0]})();
  const packs=Array.from({length:8},(_,c)=>test&&c===event.cat?theme:[]),others=packs.filter(p=>p!==theme),rest=shuffle(faces,r);
  if(!meta.solo){rest.sort((a,b)=>value(b)-value(a));if(themed>=0&&event?.kind==="dumpster"){const i=rest.findIndex(o=>!hated(o.id,lists));theme.unshift(rest.splice(Math.max(0,i),1)[0])}shuffle(rest.splice(0,others.length),r).forEach((o,i)=>others[i].push(o))}
  // The others are spread so nobody's shows all land in one round.
  for(const o of shuffle(rest,r).sort((a,b)=>none(a)-none(b))){const cost=p=>p.reduce((s,x)=>s+x.fit.reduce((n,v,i)=>n+(v&&o.fit[i]?1:0),0),0)+p.length*.01;others.filter(p=>p.length<size-1).reduce((a,b)=>cost(b)<cost(a)?b:a).push(o)}
  const great=o=>["story","lead","cast","world","music","anim","end"].some(k=>slotScore(o.id,k)>=9.3),fresh=o=>!old.has(o.f);
  const out=packs.map((p,c)=>{const now=event?.cat===c&&event.kind;if(!meta.solo&&now!=="dumpster")p.sort((a,b)=>value(b)-value(a));const last=now==="golden"?draw(o=>great(o)&&fresh(o),great):now==="dumpster"||now==="allstars"?draw(o=>test(o)&&fresh(o),test):draw(()=>true);
    return{ids:[...(meta.solo?shuffle(p,r):[p[0],...shuffle(p.slice(1),r)]),last].map(o=>o.id)}});
  deals.set(key,out);return out}

// The pitches each player can pick from.
export const offersFor=(g,u)=>g.offers[g.order.indexOf(u)];

// Where the game stands right now. The best show of each round turns up and everyone bids for first pick. After the sale the rest turn over, and everyone picks a show in order of their last bid.
// Alone there's no auction (meta.solo): the cards all turn up and you pick. The cards come from everyone's lists, and meta.mine says whose ratings count.
// due: the event that's about to show itself, so its sound can be ready on time: {at, kind, cat}. double: who won the round with Double.
// phase: pitch, pitched, event, reveal, bid, open, pick, mystery, place, taken or over.
export function read(state,now){
  const {meta}=state,order=list(meta.order),lists=list(meta.lists),chosen=state.genres||{},solo=!!meta.solo,listOf=u=>solo?meta.mine:lists[order.indexOf(u)],wait=ms=>solo?Infinity:ms;
  const g={seed:meta.seed,solo,order,lists,listOf,offers:offers(meta,order.length),pitch:{},builds:{},money:{},log:[],cat:-1,event:null};
  for(const u of order){g.builds[u]=[];g.money[u]=BUDGET;if(isPitch(chosen[u]?.g))g.pitch[u]=chosen[u].g}
  let t=meta.startedAt||now;
  if(!order.every(u=>g.pitch[u]))return{...g,phase:"pitch",since:t,until:t+wait(T.pitch)};
  t=Math.max(t,...order.map(u=>chosen[u].at||0));if(!solo){t+=T.pitched;if(now<t)return{...g,phase:"pitched",since:t-T.pitched,until:t}}
  const packs=g.packs=deal(meta,solo?g.offers[0]:order.map(u=>g.pitch[u])),event=eventOf(meta);
  g.open=u=>boardOf(g.pitch[u]).filter(k=>!g.builds[u].some(p=>p.slot===k));
  // Everyone keeps $1 for each round still to come.
  g.max=u=>g.money[u]-(7-g.cat);
  for(let ci=0;ci<8;ci++){
    const ids=packs[ci].ids,key="c"+ci,rec={...state.lots?.[key]},got=new Map(),ties=order.map((_,i)=>order[(i+ci)%order.length]),now_=event?.cat===ci?event.kind:null,dark=now_==="blackout",late=!!now_&&secret(now_,solo);
    Object.assign(g,{cat:ci,event:late?null:now_,dark,got:null,line:null,bids:null});
    if(now_&&!late){if(now_==="payday")for(const u of order)g.money[u]+=tune.payday;t+=T.event;if(now<t&&!state.left?.[key+"_0"])return{...g,key,ids,phase:"event",since:t-T.event,until:t}}
    // When each card turns over. The best one comes first, the rest wait for the sale. The mystery show never does.
    const cards=ids.map(id=>cardOf(g,id)),star=i=>isStar(cards[i]),end=ids.length-1,flips=[],dealt=t;
    const turn=(from,to,at)=>{for(let i=from;i<to;i++){const hold=!star(i)&&!!cards[i].kind&&!["silver","gold","flop"].includes(cards[i].kind),up=at+(star(i)?slamOf(cards[i]):hold?T.hold:0);flips[i]={at,up,star:star(i),hold};at=star(i)?at+lastsOf(cards[i]):up+(hold?T.show:T.flip)}return at+T.settle};
    const opens=dark?t+T.deal+T.settle:turn(0,solo?end:1,t+T.deal),bids=list(rec.bids),top=bids.at(-1),able=u=>g.max(u)>=(top?top.c+STEPS[0]:1),out=u=>!!rec.out?.[u]||!able(u),round={key,ids,cards,cat:ci,bids,top,got,flips,opens,dealt};
    if(solo){rec.sold={at:opens,n:"0"};if(now<opens&&!state.left?.[key+"_0"])return{...g,...round,phase:"reveal",since:t,until:opens}}
    if(!rec.sold){const rivals=order.filter(u=>u!==top?.uid&&!out(u)),len=now_==="rush"?T.rush:bids.length?T.raise:T.first;
      return{...g,...round,able,out,gaveUp:rec.out||{},rivals,phase:now<opens?"reveal":"bid",since:t,len,until:(top?Math.max(top.at||now,opens):opens)+len,settled:!rivals.length}}
    const final=bids.slice(0,+rec.sold.n||0),last=u=>Math.max(0,...final.filter(b=>b.uid===u).map(b=>b.c)),line=[...ties].sort((x,y)=>last(y)-last(x)||g.money[y]-g.money[x]).map((uid,k)=>({uid,c:k?lostPrice(last(uid)):Math.max(1,last(uid))}));
    // A secret event: first the hammer, then it shows itself, and only then the other cards
    if(late){const at=(rec.sold.at||now)+T.sold,skip=state.left?.[key+"_0"],l={...round,bids:final,line,soldAt:rec.sold.at||now};if(now<at&&!skip)return{...g,...l,phase:"open",since:at-T.sold,until:at,due:{at,kind:now_,cat:ci}};
      g.event=now_;if(now<at+T.event&&!skip)return{...g,...l,phase:"event",since:at,until:at+T.event}}
    if(!solo){t=(rec.sold.at||now)+(late?T.event:0);if(!dark){const done=turn(1,end,t+T.sold);if(now<done&&!state.left?.[key+"_0"])return{...g,...round,bids:final,line,soldAt:t,phase:"open",since:t,until:done};t=done}else t+=T.sold}
    const sold={...round,bids:final,line,soldAt:rec.sold.at||now};Object.assign(g,{got,line,bids:final});
    for(let k=0;k<line.length;k++){
      const {uid,c:least,free:gift}=line[k],pick=state.left?.[`${key}_${k}`],spot=state.left?.[`${key}_${k}p`],table=ids.filter(id=>!got.has(id)),rob=now_==="heist"&&!k?order.filter(u=>u!==uid).flatMap(u=>g.builds[u].map(p=>p.id)):[],free=[...table,...rob],chance=rob.length>0,len=chance?T.choose:T.pick;
      if(!pick)return{...g,...sold,phase:"pick",uid,c:least,k,free,table,heist:chance,gift,len,since:t,until:t+wait(len)};
      const heist=rob.includes(pick.id),c=gift?0:owes(g,uid,least,pick.id,ids),i=ids.indexOf(pick.id),hidden=!heist&&(dark||i===end),turnAt=(pick.at||now)+T.turn,shiny=i>=0&&star(i),up=turnAt+(shiny?slamOf(cards[i]):0),x={uid,c,k,free,heist,gift,id:pick.id,special:cards[i]||cardOf(g,pick.id),hidden,turn:turnAt,up,star:shiny};t=pick.at||now;
      // A heist: the winner may take a show from a rival's lineup instead of the table. That rival gets a free one from the table right away.
      if(heist){const from=order.find(u=>g.builds[u].some(p=>p.id===pick.id));x.from=from;g.builds[from]=g.builds[from].filter(p=>p.id!==pick.id);line.splice(1,0,{uid:from,c:0,free:true})}
      if(hidden){const done=turnAt+(shiny?lastsOf(cards[i]):T.mystery-T.turn);if(now<done&&!spot)return{...g,...sold,...x,phase:"mystery",since:t,until:done};if(!spot)t=done}
      if(!spot)return{...g,...sold,...x,phase:"place",since:t,until:t+wait(T.place)};
      const open=g.open(uid);if(now_==="double"&&!k)g.double=uid;g.money[uid]-=c;
      const p={uid,id:pick.id,c,slot:open.includes(spot.slot)?spot.slot:open[0],...(spot.ch!=null?{ch:spot.ch}:{}),special:x.special,...(now_==="dumpster"&&hated(pick.id,lists)?{dump:true}:{}),cat:ci};
      // A steal: the bid winner takes a show that doesn't fit them but fits someone they outbid, and gets what the stamp would have given that person.
      if(!solo&&!k&&!heist&&!hidden&&fitOf(g.pitch[uid],p.id)<1&&fitOf(g.pitch[uid],p.id,p.slot,p.ch??[])<1){const from=[...new Set(final.map(b=>b.uid))].filter(u=>u!==uid).map(u=>[u,fitPoints(g.pitch[u],p.id)]).sort((a,b)=>b[1]-a[1])[0];if(from?.[1]>0)p.steal={from:from[0],n:from[1]}}
      g.builds[uid].push(p);got.set(pick.id,{uid,c,at:spot.at||now});g.log.push({...x,key:key+"_"+k,cat:ci,bids:k?[]:final,at:spot.at||now});t=spot.at||now}
    const rest=solo?T.next:T.taken,next=event?.cat===ci+1&&!secret(event.kind,solo)&&event;t+=rest;if(now<t&&!(ci<7&&state.left?.[`c${ci+1}_0`]))return{...g,...sold,phase:"taken",since:t-rest,until:t,due:next?{at:t,...next}:null}
  }
  return{...g,phase:"over"}}

// What someone gets if they don't choose in time: a pitch, the show they rated highest that they can see, and an open slot.
export const autoPitch=(g,u)=>offersFor(g,u)[0];
export const autoPick=(g,u)=>{const user=g.listOf(u),v=id=>(fairRating(user,id)||4.5)*100+(g.solo?priceOf(id):0),can=choices(g,u);if(g.dark)return can[0];return can.filter(id=>g.ids.includes(id)&&id!==g.ids.at(-1)).sort((a,b)=>v(b)-v(a)||a-b)[0]??can[0]};
export const autoSlot=(g,u)=>g.open(u)[0];

// Ignores the last digits first, so the same product in another order never rounds differently.
export const tenth=x=>Math.round(+(x*10).toPrecision(12))/10+0;
// What one pick is worth, with every step kept so the ending can show it. The slot's number comes first, then what's added to it, then what multiplies it, then the flat points.
export function scorePick(g,u,p){
  const user=g.listOf(u),r=ratingOf(user,p.id)||0,lead=p.slot==="lead",base=lead?leadScore(g.seed,p.id,p.ch):baseScore(g.seed,p.id,p.slot),s=p.special||{},notes=[],times=[],plus=[],pitch=g.pitch[u],big=bigOf(pitch).includes(p.slot),fit=fitOf(pitch,p.id,p.slot,p.ch??[]),duo=lead&&isDuo(p.id,p.ch);
  const add=(n,why)=>n&&notes.push([n,why]);add(powerOf(user,p.id),r?`Your ${r}/10`:`Guessed ${guessOf(p.id)}/10`);if(duo)add(tune.duo,"Iconic duo");
  if(s.kind==="signature")add(tune.bonus,s.owner===user?"Signature":"Stolen signature");else if(s.kind==="shared")add(tune.bonus,"Shared favorite");else if(s.kind==="nine")add(tune.nine,`${s.owner}'s 9/10`);else if(VARIANTS[s.kind]?.[2])add(VARIANTS[s.kind][2],VARIANTS[s.kind][0]);
  if(big)times.push([tune.big,"Big slot"]);if(s.kind==="glitch")times.push([glitchOf(g.seed,p.id),"Glitch"]);
  if(fit)plus.push([fit*stampOf(pitch),fit>1?"Perfect fit":fit>0?"Fits":"Clashes"]);if(p.steal)plus.push([p.steal.n,`Stolen from ${g.listOf(p.steal.from)}`]);if(p.dump)plus.push([tune.dump,"Dumpster dive"]);
  const v=notes.reduce((a,[n])=>a+n,base);return{p,base,notes,times,plus,fit,duo,big,points:tenth(times.reduce((a,[n])=>a*n,Math.max(0,v))+plus.reduce((a,[n])=>a+n,0))}}
// The same score told as points won and lost: [why, points, kind]. It's rounded as it goes, so the lines always add up to the card.
export function breakdown(row,slot){
  const out=[];let v=row.base,x=1,flat=0,at=0;const add=(why,kind)=>{const n=tenth(Math.max(0,v)*x+flat);out.push([why,tenth(n-at),kind]);at=n};
  add(`${slot}, out of 10`,"base");for(const [n,why] of row.notes){v+=n;add(why,"note")}for(const [n,why] of row.times){x*=n;add(`${why} x${n}`,why==="Glitch"?"glitch":"times")}for(const [n,why] of row.plus){flat+=n;add(why,"fit")}
  if(row.twice){flat+=row.twice;add("Double","times")}
  return out.filter(([,n,kind])=>n||kind==="base"||kind==="glitch")}
// Double: when the draft is over, the worst show of whoever won that round counts twice, unless it's at zero or below. row.twice: what that added.
export function scoreBuild(g,u){const rows=boardOf(g.pitch[u]).map(k=>g.builds[u].find(p=>p.slot===k)).filter(Boolean).map(p=>scorePick(g,u,p));
  if(g.phase==="over"&&g.double===u){const low=rows.reduce((a,b)=>b.points<a.points?b:a);if(low.points>0){low.twice=low.points;low.points=tenth(low.points*2)}}return{rows,title:pitchName(g.pitch[u]),total:tenth(rows.reduce((s,r)=>s+r.points,0))}}
