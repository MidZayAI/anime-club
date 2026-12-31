// The playlist draft on screen: a song comes in, everyone bids on it, and the result. The surprise rounds are in twistui.js, the fight in mixend.js, the rules in mix.js, twists.js and fight.js.
import {DB,block,h,paint,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx,clock,score,getScore} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {bend,sink,cover,dip,dropOf,hush,jam,join,link,prime,loop,relock,unlock,wave} from "./clips.js";
import {GAPS,LABELS,SCORES,TIERS,cfgOf,songOf} from "./quiz.js";
import {warmFilm,claim,entrance,hueOf} from "./entrance.js";
import {songCard,textureOf} from "./songcard.js";
import {glitch} from "./glitch.js";
import {tuneOf} from "./reveals.js";
import {TAKES,takeover,timing} from "./takeover.js";
import {ratings} from "./taste.js";
import {MOVES} from "./fight.js";
import {lenOf,warmOpening} from "./openings.js";
import {ALLIN,CRACK,FREEZE,SNATCH,glow,table,zip} from "./table.js";
import {LANDS,blindRound,coinShown,doorCard,dropRound,flipRound,potatoRound,pricesShown,splash,warmSplash} from "./twistui.js";
import {crownScreen,fightScreen,sumUp,why} from "./mixend.js";
import "./stories.js";
import {heardBy,mark} from "./heard.js";
import {DUSK,dusk,warmStage} from "./bigstage.js";
import {loadBeats} from "./beats.js";
import {CASH,M,OWN,VERSION,averages,behind,buildMix,builds,canBuy,dearestOf,enter,freeze,isBig,JOIN,joins,lotOf,mixMoments,most,pace,quality,rescore,rivals,saleOf,scoreAll,setOf,songAt,tableOf} from "./mix.js";

loadBeats();
const NIGHT="#14121f",ui={};
// Before a film its show takes over the page, if it has a way to (takeover.js). If not, the page seems to crash (glitch.js), and the song gets stuck. Then all is well for half a second, until the lights go out (DIE), one row after another, and the song dies with them. Then a long black silence. DIM: how long all of it takes. It begins EARLY, once the card has landed, and is prepared READY before that.
const DIM=5700,EARLY=50,READY=260,DIE=1800,BLACK=3050,STUCK=[[0,.2,.07,1],[.46,.72,.11,1],[.72,.96,.055,1],[.96,1.12,.028,1],[1.12,1.24,.012,.8]];
let dark=null;const lightsOn=()=>{dark?.el.remove();dark?.fix?.();dark=null};
const own=q=>TAKES[q?.f]&&q.s?timing(q.f,tuneOf(q.f,q.s).score):null,dimOf=q=>own(q)?own(q).next*1000:DIM,dimScore=q=>TAKES[q.f]?"take-"+tuneOf(q.f,q.s).score:"lights";
function lightsOut(room,key,at,q,who,begin){if(dark?.key===key)return;lightsOn();const late=room.now()-at,film=q.f,time=own(q),el=h("div.lights-out"+(time?".own":""),{"aria-hidden":"true",style:`--late:${-Math.round(late)}ms${time?`;--black:${time.black}s`:""}`}),x=dark={key,el,at,film},born=Date.now();document.body.append(el);
  const on=()=>dark===x,since=()=>(room.now()-at)/1000;if(time)x.fix=takeover(film,since,who,{dip,bend,sink,v:VOL},time);else{jam(STUCK,since,VOL);x.fix=glitch(since)}
  const right=()=>on()&&el.getAnimations().forEach(a=>{const d=a.effect.getTiming().delay,n=d+since()*1000;if(Math.abs(a.currentTime-n)>25)a.currentTime=n});for(const ms of[60,READY,READY+400,READY+1500])setTimeout(right,ms); // a slow page starts it late
  const die=time?time.die*1000:DIE,out=time?time.out*1000:BLACK;setTimeout(()=>on()&&hush(Math.max(.15,(out-Math.max(late,die))/1000)),Math.max(0,die-late));score(dimScore(q),()=>(room.now()-at)/1000);
  const id=setInterval(()=>{if(dark!==x)return clearInterval(id);const drop=time&&(begin??(room.state?.meta?.startAt||0))+7945,up=document.querySelector(".ent");if(up&&(!drop||room.now()>=drop)||Date.now()-born>dimOf(q)+5000){clearInterval(id);const end=()=>dark===x&&lightsOn();el.animate([{opacity:1},{opacity:0}],{duration:drop?40:400,easing:"ease-in",fill:"forwards"}).finished.then(end,end)}},time?16:40)} // the first picture comes up out of the black
addEventListener("hashchange",lightsOn);
// How long until the next entrance starts. A takeover says exactly when its song hits, however late this page is. If there's no time left for that, it's some beats later
const leadTo=(room,key,q,cfg)=>{const skip=joins(q,cfg),time=own(q);if(!skip)return 150;if(!time||dark?.key!==key||dark.film!==q.f)return 150-skip;let left=dark.at+time.drop*1000-room.now();while(left<700)left+=time.beat*1000;return left-enter(q,cfg).hit};
// When a song's entrance starts and its bidding opens
const turn=(room,q,cfg,wait)=>{const at=room.now()+wait;return{"meta/startAt":at,"meta/roundAt":at+enter(q,cfg).len}};
export function startPlaylist(room,players,cfg){
  room.put({"meta/order":players.map(p=>p.uid),"meta/mv":VERSION,"meta/rule":"none","meta/round":0,"meta/roundAt":room.now(),"meta/phase":"rules"}).catch(()=>{})}
async function dealSongs(room){
  const s=room.state,{meta}=s,cfg=cfgOf(meta),players=list(meta.order).map(u=>({...s.players[u],uid:u})),now=ratings(),{qs,spare}=buildMix(players,cfg,meta.seed,now,heardBy(players)),all=[...qs,...spare];
  return room.put({"meta/qs":qs,"meta/spare":spare,"meta/taste":freeze(players,all,now),"meta/group":averages(now,players,all.map(q=>q.s)),...turn(room,qs[0],cfg,M.lead),"meta/phase":"play"})}
const show=s=>DB.anime[s.id],plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const color=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
const VOL=.8;
// Everyone hears the same moment of the clip. from: when it started.
function music(room,key,id,from){if(ui.song===key||dark)return;ui.song=key;ui.owner=room;ui.bad=ui.tap=false;join(id,()=>Math.max(0,room.now()-from)/1000).then(()=>{if(ui.song===key&&!ui.low)dip(VOL,.1)},e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
// A song that builds up: it starts behind the doors, so that its best moment lands when they open
function tease(room,key,id,hitAt,left,rise=null){if(ui.song===key)return cover();ui.song=key;ui.owner=room;ui.bad=ui.tap=false;
  Promise.race([dropOf(id),new Promise(ok=>setTimeout(ok,5000,{at:9}))]).then(({at})=>{if(ui.song===key)return join(id,()=>Math.max(0,at+(room.now()-hitAt)/1000),{left,drop:at,v:VOL,rise})}).catch(e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
addEventListener("club-sound",()=>{if(ui.tap){ui.tap=false;ui.owner?.redraw?.()}}); // a tap anywhere turned the sound on
const quiet=(key,out=0)=>{if(ui.song!==key){ui.song=key;hush(out)}};
const tapFor=room=>ui.tap&&h("button.go",{onclick:()=>{relock();ui.tap=false;room.redraw()}},"Tap to turn on sound");

// Your songs and money while you bid. landing: the songs flying in right now stay hidden until they arrive.
const miniOf=(room,u,x,landing)=>h("span.mini"+(landing?.includes(x.r)?".landing":""),{id:`mini-${u}-${x.r}`,title:`${x.song.n}, $${x.c}`},songCard(list(room.state.meta.qs)[x.r]||{s:x.s},{mini:true,love:x.love}));
const inOrder=(room,t,u)=>setOf(u,t.won,room.state.players,room.state.meta).sort((a,b)=>a.r-b.r);
function album(room,t,landing){
  const s=room.state,me=room.uid;if(!t.order.includes(me))return null;const own=inOrder(room,t,me);
  return h("div.al",{style:color(s,me),role:"group","aria-label":"Your songs"},h("div.al-t",{},h("strong",{},`$${t.money[me]}`),h("span",{},t.stuck[me].length?"-10 points":"Your songs")),
    h("div.al-l",{},Array.from({length:OWN},(_,i)=>own[i]?miniOf(room,me,own[i],landing):h("i.mini.open",{}))))}
// The others: their money and their songs
function shelves(room,t,{lead,out=[],landing}={}){
  const s=room.state,us=t.order.filter(u=>u!==room.uid);if(!us.length)return null;
  return h("div.pb-players",{style:`--k:${Math.min(3,us.length)}`},us.map(u=>{const p=s.players[u]||{name:"?"},own=inOrder(room,t,u),full=own.length>=OWN;
    return h("div.pb-player"+(u===lead?".top":"")+(out.includes(u)?".out":""),{style:color(s,u),"data-row":u},h("div.pb-who",{},h("b",{},p.name),h("span.small",{},p.online===false?"Left":full?"Full":out.includes(u)?"Out":plural(own.length,"song"),t.stuck[u].length?", -10 points":"")),h("strong",{},`$${t.money[u]}`),
      h("div.minis",{},own.map(x=>miniOf(room,u,x,landing))))}))}
export const tagFor=q=>q.p?"Perfect 10":{short:"One point short",anthem:"Group anthem",split:"Splits the room",banned:"Banned",same:"Exact same score",ours:"Ours, not theirs",fan:"Only one fan"}[q.r||q.g]||(q.e==="main"?"Iconic favorite":q.e==="icon"?"Iconic":q.e==="ten"?(q.k==="signature"?"Signature show":q.n===9?"9/10":"10/10"):q.e==="rust"?"Hated":"");
const joke=(name,c,q,love,kind)=>kind==="over"||q.e==="rust"&&c>=15?`${name} paid $${c} for that.`:c>=40?`${name} really wanted it. $${c}!`:kind==="steal"?`${name} steals it for $${c}!`:`${name} gets it for $${c}`;

// ---- before the first song: the whole game in one look. It starts when everybody's ready, or when the host has waited long enough.
function rulesScreen(room,later){
  const s=room.state,{meta,players}=s,order=list(meta.order),me=room.uid,inIt=order.includes(me),here=order.filter(u=>players[u]?.online!==false),has=u=>players[u]?.ok?.g===meta.seed,mine=has(me),host=room.isHost(),waiting=here.filter(u=>!has(u));
  const go=()=>{if(ui.going)return;ui.going=true;dealSongs(room).catch(e=>console.error(e)).finally(()=>setTimeout(()=>ui.going=false,1500))};
  if(host&&here.length&&!waiting.length)later(setTimeout(go,600));
  return h("section.block.pl.how",{...tone(NIGHT)},wave(calm()),h("div.wrap.how-in",{},h("h1.how-cash",{},`$${CASH}`),
    h("p.lead",{},"Buy the best songs you can. At the end, everyone's songs fight."),
    h("div.how-foot",{},inIt&&!mine?h("button.go",{onclick:()=>{unlock();sfx.heart?.();room.put({[`players/${me}/ok`]:{g:meta.seed}}).catch(()=>{})}},"Ready"):h("p.lead",{role:"status"},waiting.length?`Waiting for ${waiting.map(u=>players[u]?.name).join(" and ")}`:"Here we go"),
      h("div.how-who",{},order.map(u=>h("span"+(has(u)?".on":""),{style:color(s,u)},players[u]?.name,players[u]?.online===false?" (left)":""))),
      host&&waiting.length>0&&(mine||!inIt)&&h("button",{onclick:go},"Start without them"))))}

function playScreen(room,later){
  const s=room.state,{meta,players}=s,cfg=meta.cfg||{},r=meta.round,qs=list(meta.qs),q=qs[r],song=songOf(q.s),a=show(song),z=q.z||"",lot=lotOf(meta,s.lots,r),t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),now=room.now(),here=t.order.filter(u=>players[u]?.online),host=room.isHost(),key=meta.seed+r;
  // What this round needs right away, and once the bidding is on, everything for later. Getting a film ready takes work, and that would make an opening or a takeover stutter
  const calmNow=now>=meta.roundAt||!!lot.sold;if(ui.pre!==r+"-"+calmNow){ui.pre=r+"-"+calmNow;const n=qs[r+1],soon=q=>{if(builds(q,cfg))dropOf(q.s);if(q.m||q.r){warmStage(show(songOf(q.s)));getScore("stage-"+(q.r||q.m)).catch(()=>{})}if(q.f){warmFilm(q,players);getScore(dimScore(q)).catch(()=>{})}},shy=behind(q,cfg);if(q.z&&now<meta.roundAt)warmSplash(room,t,q,meta.roundAt-now>lenOf(q.z)+2500);if(n){link(n.s).catch(()=>{});if(calmNow)n.z?warmSplash(room,t,n):soon(n)}if(!n&&calmNow&&qs[0].bounty)warmOpening("bounty",[],{pics:qs.slice(0,8).map(q=>show(songOf(q.s)).c),at:2,cols:["#ffd60a"]});if(shy&&calmNow&&!lot.sold){link(q.s).catch(()=>{});soon(shy)}if(q.f&&!q.z&&!lot.sold&&now<meta.roundAt)warmFilm(q,players);for(const x of [q,calmNow&&n])if(x){const b=show(songOf(x.s));for(const u of [b.l||b.c,b.b,`img/foil/${textureOf(b.id)}.webp`])if(u)new Image().src=u}}
  const next=()=>{const to=r+1,x=room.state,w=tableOf(x.meta,x.lots),more=to<qs.length&&w.order.some(u=>canBuy(meta,w,u));return room.put(more?{"meta/round":to,...turn(room,qs[to],cfg,leadTo(room,key,qs[to],cfg))}:{"meta/phase":"fight","meta/roundAt":room.now()+300,"meta/final":scoreAll(x.meta,x.players,x.lots)}).catch(()=>{})};
  const redrawAt=at=>{const id=setInterval(()=>{if(room.now()>=at){clearInterval(id);room.redraw()}},60);later(id)};
  // end: when this round is over. If a film comes next, the lights go out first
  const dim=end=>{const to=r+1,n=qs[to];if(!n||n.z||!builds(n,cfg)||!t.order.some(u=>canBuy(meta,t,u)))return end;
    if(!n.f){const at=end-250,id=setInterval(()=>{if(room.now()<at)return;clearInterval(id);if(ui.dusk===key)return;ui.dusk=key;const late=room.now()-at;if(late>DUSK+3000)return;dusk(late,()=>document.querySelector(".ent"));sink(260,.8,late/1000);setTimeout(()=>ui.dusk===key&&ui.song!==meta.seed+to&&dip(0,.35),Math.max(0,DUSK-420-late));sfx.dusk()},30);later(id);return at+DUSK}
    prime();const at=end-EARLY,id=setInterval(()=>{if(room.now()>=at-READY){clearInterval(id);const w=room.state,x=tableOf(w.meta,w.lots),last=Object.entries(x.won).flatMap(([u,l])=>l.map(s=>[s.r,u])).sort((a,b)=>b[0]-a[0])[0];lightsOut(room,key,at,n,w.players[(q.z==="potato"&&lotOf(w.meta,w.lots,r).uid)||last?.[1]||t.order[0]]?.name)}},40);later(id);return at+dimOf(n)};
  const {len,hit}=enter(q,cfg),begin=meta.startAt??meta.roundAt-len,hits=songAt(meta,cfg),rising=builds(q,cfg)&&(meta.startAt||0)+hit,from=rising?begin:hits,sing=()=>{mark(meta.seed,[q.s]);rising?tease(room,key,q.s,rising,()=>(songAt(room.state.meta,cfg)-room.now())/1000,r>0&&joins(q,cfg)&&own(q)?.rise||(q.b?[2*q.u/1000,.07,.6,170,2000]:null)):music(room,key,q.s,from)};
  const x=z&&{ui,room,later,redrawAt,next,dim,quiet,music,tapFor,album,shelves,fly,joke,key,t,lot,here};
  if(z){
    if(!lot.sold&&now<meta.roundAt)redrawAt(meta.roundAt);
    if(!lot.sold&&now<meta.roundAt-500||now<begin){if(z==="doors")quiet("wait"+key,.35);else{mark(meta.seed,[q.s]);music(room,key,q.s,begin)}return splash(x,z,begin)}
    if(z==="potato"){music(room,key,q.s,begin);return potatoRound(x)}if(z==="blind"&&!lot.sold){music(room,key,q.s,begin);return blindRound(x)}
    if(z==="drop"&&!lot.sold){music(room,key,q.s,begin);return dropRound(x)}if(z==="flip"&&!lot.sold&&lot.uid&&meta.flip?.r===r){music(room,key,q.s,begin);return flipRound(x)}}
  // A big song behind the doors: they stay shut after the hammer, and then it comes in like any other big song, takeover and all. ln: when that starts, when you see it, and when it's over
  const shy=lot.sold&&lot.uid&&behind(q,cfg),ln=shy&&(()=>{const at=lot.sold.at+M.shut,e=enter(shy,cfg),up=builds(shy,cfg),film=up&&shy.f,o=film&&own(shy),seen=film?at+dimOf(shy)+(o?0:150):at+(up?DUSK+150:0),from=o?at+o.drop*1000-e.hit:film?seen-JOIN:seen;return{at,...e,up,film,seen,from,over:from+e.len}})(),veiled=!!ln&&now<ln.over;
  if(veiled){for(const t of[ln.seen,ln.over])if(now<t){redrawAt(t);break}const k=key+"x",wake=()=>{mark(meta.seed,[q.s]);ln.up?tease(room,k,q.s,ln.from+ln.hit,()=>(ln.from+ln.hit-room.now())/1000,ln.film&&own(shy)?.rise||(q.b?[2*q.u/1000,.07,.6,170,2000]:null)):music(room,k,q.s,ln.from+ln.hit)};
    if(now<ln.seen){quiet("wait"+key,.35);if(ln.film){const id=setInterval(()=>{if(room.now()>=ln.at-READY){clearInterval(id);lightsOut(room,k,ln.at,shy,players[lot.uid]?.name,ln.from)}},40);later(id)}else if(ln.up){const id=setInterval(()=>{if(room.now()<ln.at)return;clearInterval(id);if(ui.dusk===k)return;ui.dusk=k;const late=room.now()-ln.at;if(late<DUSK+3000){dusk(late,()=>document.querySelector(".ent"));sfx.dusk()}},30);later(id)}}
    else{const go=ln.up?ln.seen:ln.from+ln.hit;if(now>=go)wake();else later(setTimeout(wake,go-now));return entrance({q:shy,key:k,cfg,straight:joins(shy,cfg)>0,age:now-ln.from,len:ln.len,hit:ln.hit,players,later,skip:null,extra:tapFor(room),redraw:()=>room.redraw()})}}
  const shut=z==="doors"&&(!lot.sold||veiled);if(z==="blind")music(room,key,q.s,begin);else if(shut&&lot.sold);else if(shut){quiet("wait"+key,.35);const id=setInterval(()=>{const n=Math.floor((room.now()-meta.roundAt)/900);if(n>=0&&ui.beat!==n){ui.beat=n;sfx.pound("heart",n%2?.35:.5)}},50);later(id)}else if(z==="doors"){mark(meta.seed,[q.s]);music(room,key+"x",q.s,ln?ln.from+ln.hit:lot.sold.at)}
  else{
  // The song starts with the entrance and nothing below stops it: bids redraw the page, but the key stays the same
  if(now>=from)sing();else{quiet("wait"+key,.35);const id=setInterval(()=>{if(room.now()>=from){clearInterval(id);sing();if(!lot.sold)room.redraw()}},40);later(id)}}
  const wait=meta.roundAt-now;
  if(!lot.sold&&wait>0){redrawAt(meta.roundAt);
    if(cfg.show!=="off"&&!z)return entrance({q,key,cfg,straight:r>0&&joins(q,cfg)>0,age:now-begin,len:meta.roundAt-begin,hit,players,later,skip:host&&wait>1200?()=>room.put({"meta/roundAt":room.now()+350}).catch(()=>{}):null,extra:tapFor(room),redraw:()=>room.redraw()})}
  // One layout for the whole round: the song on the left, the money on the right, everyone below. Its color belongs to the show and never changes with a bid.
  const labels=(song.lb||[]).filter(l=>l!=="iconic"||!["icon","main"].includes(q.e)),genres=(a.g||[]).filter(g=>g!=="Award Winning").slice(0,3),out=lot.out.includes(me),hue=shut?"#2a1c52":hueOf(q);
  const facts=h("div.pb-facts",{},h("b",{},`Song ${r+1} of ${qs.length}`),h("span",{},shut?"Nobody knows what it is":[a.y,...genres].filter(Boolean).join(", ")),!shut&&labels.map(l=>h("span.lab."+l,{},LABELS[l])),ui.bad&&!shut&&h("span",{},TIERS[song.lv]));
  // Two layers for the bidding: behind everything, and in front of the price but behind the buttons. sale: {at, u, kind}
  const layers=sale=>{const P=pace(cfg),cash=u=>tableOf(meta,s.lots,r).money[u],bids=lot.bids.map(b=>({u:b.uid,c:b.c,at:b.at||meta.roundAt,all:b.c>=ALLIN&&b.c===cash(b.uid)}));
    return table({key,bids,colors:Object.fromEntries(t.order.map(u=>[u,seatColor({uid:u,...players[u]})])),now:()=>room.now(),next:P.next,ends:lot.ends,out:lot.out,alone:!rivals(meta,lot,t,here).length,sold:sale||null,price:".pb-price strong",row:u=>document.querySelector(u===me?".al":`[data-row="${u}"]`),glow:()=>!shut&&!dark})};
  const shell=(cls,late,card,side,below,sale)=>{const[back,front]=layers(sale);return h("section.block.pl.pb."+(shut?"shut":textureOf(a.id))+(q.e==="rust"&&!shut?".foul":"")+cls,{...tone(hue),style:`${tone(hue).style};--late:${Math.round(late)}ms;--t:${-(now%60000)}ms;--img:${shut?"none":`url("${a.b||a.l||a.c}")`}`},h("div.pb-back",{"aria-hidden":"true"},h("i"),h("i.tex"),h("i.ent-grain"),back),front,h("div.wrap.pb-in",{},h("div.pb-card",{},glow(),card),h("div.pb-side",{},facts,side),h("div.pb-below",{},below)))};
  const price=(c,u,label,broken)=>h("div.pb-price",{style:u?color(s,u):null},h("strong"+(ui.price===r+"-"+c?"":".new"),{"data-c":`$${c}`},(ui.price=r+"-"+c,broken?[h("i.half",{},`$${c}`),h("i.half.b",{"aria-hidden":"true"},`$${c}`)]:`$${c}`)),u?h("span.pb-lead",{},players[u]?.name):h("span.pb-lead.none",{},label));

  if(!lot.sold){
    const n=lot.bids.length,top=lot.uid,mine=top===me,cash=t.money[me]||0,allIn=n&&lot.c>=ALLIN&&lot.c===t.money[top],full=inIt&&t.won[me].length>=most(meta),open=()=>room.now()>=meta.roundAt,can=()=>inIt&&!mine&&!out&&!full&&cash>lot.c&&open(),P=pace(cfg);
    if(ui.bids!==r+"-"+n){if(n&&ui.bids===r+"-"+(n-1)&&!mine)sfx.nudge();ui.bids=r+"-"+n}
    const send=(m,f)=>room.put(m,f).catch(()=>{}),offers=[...new Set((n?[1,2,5,10].map(x=>lot.c+x):[1,3,5,10]).filter(x=>x<=cash))];if(cash>lot.c&&offers.length<4&&!offers.includes(cash))offers.push(cash);
    const bid=c=>{unlock();sfx.nudge();send({[`lots/${r}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
    const buttons=offers.map(c=>h("button.mix-bid",{"data-quiet":"",disabled:!can(),onclick:()=>bid(c)},c===cash?h("small",{},"All in"):null,`$${c}`)),pass=h("button.mix-out",{"data-quiet":"",disabled:!can(),onclick:()=>send({[`lots/${r}/out/${me}`]:true})},out?"You're out":"I'm out"),bar=h("i"),who=players[top]?.name;
    const say=!open()?"Get ready":!inIt?"You're watching this one":mine?`You're winning at $${lot.c}`:full?`You have all ${most(meta)} songs`:out?(top?`You're out. ${who} leads.`:"You're out of this one"):!cash?"You're out of money":cash<=lot.c?`${who} leads, and you only have $${cash}`:n?`${who} leads. Bid $${lot.c+1} or more?`:"What's it worth to you?";
    const over=()=>{const x=room.now(),left=rivals(meta,lot,t,here);return x>=lot.ends||(!left.length&&(n?x>=lot.bids.at(-1).at+(allIn?M.all:M.settle):x>=meta.roundAt+M.settle))};
    let sent=false;const tick=()=>{const x=room.now(),before=meta.roundAt-x,left=Math.max(0,lot.ends-x),len=n?P.next:P.first;bar.style.width=before>0?"100%":100*left/len+"%";
      const c=Math.ceil(left/1000);bar.parentNode?.classList.toggle("last",before<=0&&c<4);if(before<=0&&!mine&&!out&&inIt)clock(r+"-"+n,left,len,.7);
      if(before<=0&&!sent&&over()&&(host||x>lot.ends+2000)){sent=true;if(z==="flip"&&n&&host)return send({"meta/flip":{r,at:room.stamp()}}).then(()=>setTimeout(()=>sent=false,1500));send({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
    const act=h("div.pb-act"+(mine?".winning":""),{},h("p.pb-say",{role:"status"},say),h("div.time",{},bar),inIt?h("div.pb-bids",{style:`--k:${buttons.length+1}`},buttons,pass):null);tick();later(setInterval(tick,80));
    return shell(open()?"":".pre-bid",meta.roundAt-now,shut?doorCard(song,a,r):songCard(q,{tag:tagFor(q),big:true,id:"mix-cover",late:meta.roundAt-now}),[z==="power"?h("p.pb-claim.always",{},"Fights with double health"):z==="flip"?h("p.pb-claim.always",{},"Win it, then flip a coin for it"):!shut&&isBig(q)&&claim(q)&&h("p.pb-claim",{},claim(q)),price(lot.c,top,"No bids yet"),act,tapFor(room)],
      [album(room,t),shelves(room,t,{lead:top,out:lot.out})])}

  if(veiled){if(ui.held!==r){ui.held=r;if(now-lot.sold.at<1200)sfx.gavel()}
    return shell(".is-sold.sale-fair",lot.sold.at-now,doorCard(song,a,r),[price(lot.c,lot.uid),h("div.pb-act.done",{},h("p.pb-say",{role:"status"},`${players[lot.uid]?.name} pays $${lot.c}. And it is...`),tapFor(room))],[album(room,t,[r]),shelves(room,t,{lead:lot.uid,landing:[r]})],{at:lot.sold.at,u:lot.uid,kind:"fair"})}
  // Sold: the hammer, and the card flies to the winner's songs. The song plays on.
  const soldAt=ln?ln.over:lot.sold.at,flips=z==="flip"&&lot.sold.f,falls=soldAt+LANDS+350,age=now-soldAt,win=lot.uid,name=players[win]?.name,love=quality(song,meta),kind=!win?"":["blind","flip","doors"].includes(z)?"fair":saleOf(lot.c,love,dearestOf(meta,s.lots,r)),hold=kind==="dear"?FREEZE:0,end=soldAt+(flips?M.coin:z==="blind"?M.prices:z==="doors"&&!ln?M.open:!win?M.none:isBig(q)||hold?M.big:M.sold),snatch=kind==="steal"&&!calm(),flyAt=snatch?soldAt+SNATCH:end-1050,landed=win&&now>=flyAt+(snatch?250:700);
  const over=dim(end);if(host||now>over+2500){const id=setInterval(()=>{if(room.now()>=over+(room.isHost()?0:2500)){clearInterval(id);next()}},60);later(id)}else redrawAt(over+2600);
  if(flips&&now<falls)redrawAt(falls);
  if(ui.shown!==r&&!(flips&&now<falls)){ui.shown=r;if(age<1200||flips){if(!win&&!flips)sfx.gavel();if(win&&kind!=="over"&&kind!=="steal")setTimeout(()=>q.e==="rust"?sfx.gross():love>=8||isBig(q)?sfx.combo():0,420+hold);if(win===me&&["main","icon"].includes(q.e)&&!calm())confetti()}}
  if(win&&!landed){const id=setInterval(()=>{if(room.now()<flyAt)return;clearInterval(id);if(ui.flown!==r){ui.flown=r;fly(win,r,"mix-cover",snatch&&seatColor({uid:win,...players[win]}))}},snatch?20:50);later(id)}
  const landing=win&&!landed?[r]:null;
  return shell(".is-sold"+(kind?".sale-"+kind:""),soldAt-now,h("div.pb-hold"+(landed?".gone":"")+(z==="doors"&&!ln?".opened":""),{id:"mix-cover"},songCard(q,{tag:tagFor(q),stamp:win?"Sold":"No bids",late:soldAt-now+hold,love,big:true})),
    [flips?coinShown(x,r,!lot.c,lot.c?"$"+lot.c:"x2",age):z!=="blind"&&price(lot.c,win,"Nobody wanted it",kind==="over"),h("div.pb-act.done",{},z==="blind"?pricesShown(s,r):null,h("p.pb-say"+(z==="blind"?".wait":""),{role:"status",style:`--late:${soldAt-now+hold}ms`},flips?now<falls?"It's in the air":lot.c?`Double. ${name} pays $${lot.c}.`:`${name} gets it for free!`:win?joke(name,lot.c,q,love,kind):love>=7.5?"Nobody took it. Ouch.":"Nobody took it.")),tapFor(room)],
    flips&&now<falls?[album(room,tableOf(meta,s.lots,r)),shelves(room,tableOf(meta,s.lots,r),{lead:win})]:[album(room,t,landing),shelves(room,t,{lead:win,landing})],ln?{at:lot.sold.at,u:win,kind:"fair"}:{at:soldAt,u:win,kind})}
// The cover flies from the stage into the winner's playlist. grab: their color, when it gets snatched off the table instead
function fly(u,r,id="mix-cover",grab){
  const from=document.getElementById(id)?.querySelector("img"),mini=document.getElementById(`mini-${u}-${r}`);if(!mini)return;const land=()=>{mini.classList.remove("landing");mini.classList.add("landed");sfx.buy(6)};
  if(!from||calm()||!mini.offsetWidth)return land();const a=from.getBoundingClientRect(),b=mini.getBoundingClientRect(),c=from.cloneNode();c.className="flyer";c.style.cssText=`left:${a.left}px;top:${a.top+scrollY}px;width:${a.width}px;height:${a.height}px`;document.body.append(c);from.closest("#"+id).style.visibility="hidden";
  const x=b.left-a.left,y=b.top-a.top;if(grab){const turn=Math.atan2(y,x)*180/Math.PI,k=b.width/a.width;zip(a,b,grab);return c.animate([{transform:"none"},{transform:`translate(${-x*.05}px,${-y*.05}px) scale(1.04)`,offset:.42,easing:"cubic-bezier(.7,0,1,.6)"},{transform:`translate(${x*.6}px,${y*.6}px) rotate(${Math.max(-14,Math.min(14,turn/6))}deg) scale(${k+.3},${k+.16})`,offset:.8},{transform:`translate(${x}px,${y}px) scale(${k},${b.height/a.height})`}],{duration:230}).finished.then(()=>{c.remove();land()},()=>c.remove())}
  c.animate([{transform:"none"},{transform:`translate(${x*.35}px,${y*.35-90}px) rotate(-9deg) scale(.7)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(${b.width/a.width},${b.height/a.height})`}],{duration:680,easing:"cubic-bezier(.5,0,.4,1)"}).finished.then(()=>{c.remove();land()},()=>c.remove())}

// Listening to one song, away from what the room hears
const hear=(key,id)=>{unlock();ui.song=key;loop(id,{up:.3,v:.7}).catch(()=>{})};
const tracks=(l,meta)=>h("ol.tracks.al-tracks",{},l.map(x=>h("li",{},h("button",{"data-quiet":"","aria-label":"Play "+x.song.n,onclick:()=>hear("pick"+x.s,x.s)},"▶"),h("div",{},h("small",{},`${MOVES[x.move][0]} · ${x.sw?"Swapped":x.free?"Free":"$"+x.c}`),h("b",{},x.song.n),h("span",{},`${x.song.by}. ${x.show.t}`)),h("em",{title:"Quality"},x.love.toFixed(1)),h("strong",{title:"Points"},`+${x.pts.toFixed(1)}`))));

// ---- the result
// The game that was just played, under every other way to score it. Nothing here changes the result.
function anotherWay(room,rank){
  const {meta,players,lots}=room.state,cfg=meta.cfg||{},gap=ui.gap??=+cfg.gap||1.8,us=rank.l.map(x=>x.uid),ids=[...list(meta.qs),...list(meta.spare)].map(q=>q.s),tonight=averages(ratings(),Object.values(players),ids),rated=list(meta.qs).filter(q=>tonight[q.s]).length;
  const row=(name,say,score,group)=>{const a=rescore(meta,players,lots,{score,gap},group),v=us.map(u=>a[u].total),top=Math.max(...v),used=!group&&score===(cfg.score||"song")&&gap===(+cfg.gap||1.8);
    return h("tr"+(used?".used":""),{},h("th",{scope:"row"},h("b",{},name,used&&h("em",{},"This game")),h("span",{},say)),v.map(x=>h("td"+(x===top?".best":""),{},x.toFixed(1))))};
  return block(NIGHT,h("h2.title",{},"Score it another way"),h("p.lead",{},"The same songs under every scoring system, with a new fight for each. The result of this game stays as it is."),
    h("div.chips-set.alt-gap",{role:"group","aria-label":"Gap between good and great songs"},h("b",{},"Gap"),GAPS.map(([k,t])=>h("button",{"data-quiet":"","aria-pressed":String(k===gap),onclick:()=>{ui.gap=k;room.redraw()}},t))),
    h("div.alt-table",{},h("table",{},h("thead",{},h("tr",{},h("th",{scope:"col"},"Scoring"),us.map(u=>h("th",{scope:"col"},h("span.q-in",{style:color(room.state,u)},players[u]?.name))))),
      h("tbody",{},Object.entries(SCORES).map(([k,[t,d]])=>row(t,d,k)),row("With tonight's ratings",rated?`Song quality with every rating there is now, for ${rated} of ${list(meta.qs).length} songs.`:"Rate the songs above to see how that changes it.","song",tonight)))))}
const seen=new Map(),armed=new Set();
function doneScreen(room,later,{songList,again,onRated}){
  const s=room.state,{meta}=s,key=meta.seed,{rank,djs}=sumUp(room),top=rank.l[0],won=top.uid===room.uid,qs=list(meta.qs);
  if(!seen.has(key)){seen.set(key,1);hush(armed.has(key)?1.2:0);ui.song="end"}
  onRated(()=>document.querySelector(".rate-list")&&room.redraw());const mo=mixMoments(meta,s.players,s.lots);
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},`${top.p.name} takes it`),h("p.lead",{},why(rank)+"."),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    songList(),
    block(NIGHT,h("h2.title",{},"Everyone's songs"),h("div.ballots",{style:`--k:${Math.min(3,rank.l.length)}`},rank.l.map(x=>{const l=x.songs;return h("div.ballot",{style:color(s,x.uid)},h("div.ballot-top",{},h("div",{},h("h2",{},x.p.name),h("p",{},djs[x.uid][0])),h("strong",{},x.total.toFixed(1))),
      tracks(l,meta),
      h("div.adds",{},x.rows.map(([t,v])=>h("p",{},h("span",{},t),h("b",{},v<0?v:`+${v}`))),h("p.sum",{},h("span",{},"Points"),h("b",{},x.total.toFixed(1))),h("p.small.sub",{},`$${x.left} left`)))}))),
    mo.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},mo.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),anotherWay(room,rank)]}

// The showing: one song flows into the next. secs: how long its turn is.
function stream(room,key,id,from,play){if(ui.song===key)return;ui.song=key;ui.owner=room;ui.bad=ui.tap=false;play(id,()=>Math.max(0,room.now()-from)/1000).then(x=>{if(ui.song===key)ui.pulse=x?.pulse||.5},e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
const ctx={ui,music,stream,tapFor};
export function playlistRoom(room,later,x){
  const {meta}=room.state;if(meta.mv!==VERSION)return block("yellow",h("h1",{},"The playlist draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished."),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Start a new one")));
  if(ui.room!==room.code+meta.seed)for(const k of Object.keys(ui))delete ui[k];ui.room=room.code+meta.seed;x.watch();
  if(ui.at!==meta.phase){if(ui.at)scrollTo(0,0);ui.at=meta.phase}
  if(meta.phase==="done")return doneScreen(room,later,x);armed.add(meta.seed);
  return({rules:rulesScreen,fight:fightScreen,crown:crownScreen}[meta.phase]||playScreen)(room,later,ctx)}
