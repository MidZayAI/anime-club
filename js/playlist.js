// The playlist draft on screen: sealed records, bidding on what you hear, the reveal, putting your songs in order, hearing everyone's, rating them, and the result. The rules are in mix.js.
import {DB,block,h,num,paint,pic,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {special} from "./auction.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {cosmos,face} from "./stage.js";
import {dip,hush,join,link,loop,relock,unlock,wave} from "./clips.js";
import {LABELS,TIERS,songOf} from "./quiz.js";
import {answer,shapes} from "./ask.js";
import {claim,entrance,styleOf} from "./entrance.js";
import {rate,ratings} from "./taste.js";
import {BONUS_MAX,bonuses,goalOf,goalSays} from "./bonus.js";
import {running,story} from "./wrapped.js";
import {finale,sumUp,why} from "./mixend.js";
import {CARD,M,VERSION,arrange,bonusOf,buildMix,byVotes,canBuy,enter,finalSet,freeze,isBig,lotOf,lovers,mixMoments,most,pace,quality,rivals,scoreAll,setOf,songAt,tableOf,turnOf,valuesOf} from "./mix.js";

const NIGHT="#14121f",ui={};
// When a song's entrance starts and its bidding opens
const turn=(room,q,cfg,wait)=>{const at=room.now()+wait;return{"meta/startAt":at,"meta/roundAt":at+enter(q,cfg).len}};
export function startPlaylist(room,players,cfg){
  const order=players.map(p=>p.uid),now=ratings(),{qs,spare,goals}=buildMix(players,cfg,room.state.meta.seed,now);
  room.put({"meta/order":order,"meta/qs":qs,"meta/spare":spare,"meta/taste":freeze(players,[...qs,...spare],now),"meta/mv":VERSION,"meta/goals":goals,"meta/rule":"none","meta/round":0,...turn(room,qs[0],cfg,M.lead),"meta/phase":"play"}).catch(()=>{})}
const show=s=>DB.anime[s.id],plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const color=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
const VOL=.8;
// Everyone hears the same moment of the clip. from: when it started.
function music(room,key,id,from){if(ui.song===key)return;ui.song=key;ui.bad=ui.tap=false;join(id,()=>Math.max(0,room.now()-from)/1000).then(()=>{if(ui.song===key&&!ui.low)dip(VOL,.1)},e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
const quiet=(key,out=0)=>{if(ui.song!==key){ui.song=key;hush(out)}};
const tapFor=room=>ui.tap&&h("button.go",{onclick:()=>{relock();ui.song=null;room.redraw()}},"Tap to turn on sound");

// Everyone's playlist so far. landing: the song flying in right now stays hidden until it arrives.
function shelves(room,t,{lead,sold,out=[],landing}={}){
  const s=room.state,n=most(s.meta);return h("div.shelves",{style:`--k:${Math.min(4,t.order.length)}`},t.order.map(u=>{const p=s.players[u]||{name:"?"},full=t.won[u].length>=n;
    return h("div.shelf"+(u===lead?".top":"")+(out.includes(u)?".out":""),{style:color(s,u)},h("div.shelf-top",{},h("b",{},p.name),h("span",{},`$${t.money[u]}`)),
      h("div.minis",{},t.won[u].map(x=>{const song=songOf(x.s);return h("span.mini"+(landing===x.r?".landing":""),{id:`mini-${u}-${x.r}`,title:`${song.n}, $${x.c}`},h("img",{src:show(song).c,alt:song.n}))}),!t.won[u].length&&h("span.small",{},"No songs yet")),
      h("span.small",{},p.online===false?"Left":u===lead?(sold?"Sold":"Highest bid"):full?`Full, ${n} songs`:out.includes(u)?"Out":t.won[u].length?plural(t.won[u].length,"song"):""))}))}
const disc=(cls,...k)=>h("div.disc"+cls,{"aria-hidden":"true"},h("i.grooves"),h("b",{},"?"),...k);
const decade=y=>y&&`${Math.floor(y/10)*10}s`;
const sign=n=>`${n>0?"+":""}${n}`;

const tagOf=q=>q.g?{anthem:"Group anthem",split:"Splits the room",banned:"Banned"}[q.g]:q.e==="main"?"Iconic favorite":q.e==="icon"?"Iconic":q.e==="ten"?(q.k==="signature"?"Signature show":"10/10"):q.e==="rust"?"Hated":q.k?CARD[q.k][0]:"";
const joke=(name,c,q,love)=>q.e==="rust"&&c>=15?`${name} paid $${c} for that.`:c>=40?`${name} really wanted it. $${c}!`:love>=7&&c<=5?`${name} steals it for $${c}!`:`${name} gets it for $${c}`;

function playScreen(room,later){
  const s=room.state,{meta,players}=s,cfg=meta.cfg||{},r=meta.round,qs=list(meta.qs),q=qs[r],song=songOf(q.s),a=show(song),lot=lotOf(meta,s.lots,r),t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),now=room.now(),here=t.order.filter(u=>players[u]?.online),host=room.isHost(),key=meta.seed+r;
  if(qs[r+1])link(qs[r+1].s).catch(()=>{});for(const u of[a.l||a.c,a.b])if(u&&ui.pre!==r)new Image().src=u;ui.pre=r;
  const next=()=>{const more=r+1<qs.length&&t.order.some(u=>canBuy(meta,t,u));return room.put(more?{"meta/round":r+1,...turn(room,qs[r+1],cfg,250)}:{"meta/phase":"order","meta/roundAt":room.now()}).catch(()=>{})};
  const redrawAt=at=>{const id=setInterval(()=>{if(room.now()>=at){clearInterval(id);room.redraw()}},60);later(id)};
  const [hue,shape]=styleOf(q,r,meta.seed),{len,hit}=enter(q,cfg),begin=meta.startAt??meta.roundAt-len,from=songAt(meta,cfg),card=q.k&&!isBig(q)?q.k:"";
  // The song starts with the entrance and nothing below stops it: bids redraw the page, but the key stays the same
  if(now>=from)music(room,key,q.s,from);else{quiet("wait"+key,.35);const id=setInterval(()=>{if(room.now()>=from){clearInterval(id);music(room,key,q.s,from);if(!lot.sold)room.redraw()}},40);later(id)}
  const facts=h("div.pl-facts",{},h("span",{},`Song ${r+1} of ${qs.length}`),cfg.era!==false&&a.y&&h("span",{},decade(a.y)),tagOf(q)&&h("span.on",{},tagOf(q)),ui.bad&&h("span",{},TIERS[song.lv]));
  const hero=(...k)=>h("div.q-hero.pl-hero",{},q.e==="main"||q.e==="ten"?cosmos(true):null,shapes(),wave(calm()),h("div.wrap.q-hero-in",{},...k));
  const shell=(cls,style,...k)=>h("section.block.ask.pl.is-"+shape+(card?".look."+card:"")+(q.e?".pl-"+q.e:"")+cls,{...tone(hue),style:`${tone(hue).style};${style}`},...k);
  const below=(...k)=>h("div.wrap.play.mix",{},...k),tag=(u,say)=>h("span.q-in"+(ui.lead!==r+u+say?".new":""),{style:color(s,u)},(ui.lead=r+u+say,say));

  if(!lot.sold){
    const n=lot.bids.length,wait=meta.roundAt-now,top=lot.uid,mine=top===me,out=lot.out.includes(me),cash=t.money[me]||0,full=inIt&&t.won[me].length>=most(meta),open=()=>room.now()>=meta.roundAt,can=()=>inIt&&!mine&&!out&&!full&&cash>lot.c&&open(),P=pace(cfg);
    if(wait>0)redrawAt(meta.roundAt);
    if(wait>0&&isBig(q)&&cfg.show!=="off")return entrance({q,key,age:now-begin,len:meta.roundAt-begin,hit,players,later,skip:host&&wait>1200?()=>room.put({"meta/roundAt":room.now()+350}).catch(()=>{}):null,extra:tapFor(room)});
    if(ui.dropped!==r){ui.dropped=r;if(wait>300)card==="glitch"?sfx.glitch():card==="prism"?sfx.lucky():card==="shared"?sfx.heart():card?sfx.shine(card==="gold"?2:0):sfx.open()}
    if(ui.bids!==r+"-"+n){if(n&&ui.bids===r+"-"+(n-1)&&!mine)sfx.nudge();ui.bids=r+"-"+n}
    const send=(m,f)=>room.put(m,f).catch(()=>{}),offers=[...new Set((n?[1,2,5,10].map(x=>lot.c+x):[1,3,5,10]).filter(x=>x<=cash))];if(cash>lot.c&&offers.length<4&&!offers.includes(cash))offers.push(cash);
    const bid=c=>{unlock();sfx.nudge();send({[`lots/${r}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
    const buttons=offers.map(c=>h("button.mix-bid",{"data-quiet":"",disabled:!can(),onclick:()=>bid(c)},c===cash?`All in, $${c}`:`$${c}`)),pass=h("button.mix-out",{"data-quiet":"",disabled:!can(),onclick:()=>send({[`lots/${r}/out/${me}`]:true})},out?"You're out":"I'm out"),bar=h("i"),say=h("p.lead",{role:"status"},"");
    const over=()=>{const x=room.now(),left=rivals(meta,lot,t,here);return x>=lot.ends||(!left.length&&(n?x>=lot.bids.at(-1).at+M.settle:x>=meta.roundAt+M.settle))};
    let sent=false;const tick=()=>{const x=room.now(),before=meta.roundAt-x,left=Math.max(0,lot.ends-x),len=n?P.next:P.first,text=before>0?(card?CARD_SAY[card]:"Listen closely"):!inIt?"You're watching this one":mine?"Yours if nobody goes higher":full?`You're full: ${most(meta)} songs`:out?"You're out of this one":cash<=lot.c?"You can't go higher":n?"Going once":"What's it worth to you?";
      if(say.textContent!==text)say.textContent=text;bar.style.width=before>0?"100%":100*left/len+"%";
      const c=Math.ceil(left/1000);if(before<=0&&left>0&&c<4&&ui.beep!==r+"-"+n+c){ui.beep=r+"-"+n+c;if(!mine)sfx.nudge(1)}
      if(before<=0&&!sent&&over()&&(host||x>lot.ends+2000)){sent=true;send({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
    tick();later(setInterval(tick,80));
    return shell(wait>0?".pre-bid":"",`--late:${begin-now}ms;--t:${-(now%60000)}ms`,hero(facts,h("div.pl-row",{},h("div.mix-price",{},h("h1.kind",{},wait>0&&card?card==="shared"?"Favorite":CARD[card][0]:h("strong",{},`$${lot.c}`)),say,h("div.pl-lead",{},top&&tag(top,players[top]?.name))),disc((wait>0?".fall":".spin")+(card?"."+card:q.e?"."+q.e:"")))),
      below(h("div.time",{},bar),ui.bad&&h("p.panel",{},"This clip won't play here, so you get its difficulty as a hint."),
        h("div.act",{},tapFor(room)||[buttons,inIt&&pass]),inIt&&goalLine(meta,me,setOf(me,t.won,players,meta),players[me]?.list),shelves(room,t,{lead:top,out:lot.out}),cfg.bonus!==false&&h("details.pl-help",{open:!!ui.help,ontoggle:e=>{ui.help=e.target.open}},h("summary",{},"Ways to earn more at the end"),bonusCards(bonuses([],most(meta)-2)))))}

  // Sold: the music ducks under the hammer, the record cracks, and the song comes out.
  const age=now-lot.sold.at,win=lot.uid,name=players[win]?.name,love=quality(song),big=isBig(q),stay=!win?M.none:big?M.big:M.show+(q.k?700:0),openAt=lot.sold.at+M.crack,end=openAt+stay;
  if(host||now>end+2500){const id=setInterval(()=>{if(room.now()>=end+(room.isHost()?0:2500)){clearInterval(id);next()}},100);later(id)}else redrawAt(end+2600);
  if(age<M.crack){
    if(ui.cracked!==r){ui.cracked=r;ui.low=true;dip(.22,.15);sfx.gavel();setTimeout(()=>sfx.hold(),330)}redrawAt(openAt);
    return shell("",`--late:${-age}ms;--t:${-(now%60000)}ms`,hero(facts,h("div.pl-row",{},h("div.mix-price",{},h("h1.kind",{},h("strong",{},win?`$${lot.c}`:"$0")),h("p.lead",{role:"status"},win?"Sold!":"No bids. What was it?"),h("div.pl-lead",{},win&&tag(win,name))),disc(".crack"+(card?"."+card:q.e?"."+q.e:""),h("span.crackline")))),
      below(h("div.time",{},h("i",{style:"width:0"})),h("div.act.pl-hold"),shelves(room,t,{lead:win,sold:true,landing:win?r:null})))}
  if(ui.shown!==r){ui.shown=r;ui.low=false;dip(VOL,.35);if(room.now()-openAt<1500){big?sfx.entrance(q.e,true):sfx.drum();if(q.k==="glitch"&&win)setTimeout(()=>sfx.rolled(1+(+q.x||0)),700);if(win&&(q.e==="main"||q.e==="icon")&&!calm())confetti()}}
  const flyAt=end-1500,landed=now>=flyAt+700;
  if(win&&!landed){const id=setInterval(()=>{if(room.now()<flyAt)return;clearInterval(id);if(ui.flown!==r){ui.flown=r;fly(win,r)}},50);later(id)}
  const lists=[...new Set(t.order.map(u=>players[u]?.list).filter(Boolean))],sp=special(song.id,lists),art=sp.kind==="signature"||sp.ten||sp.tens||(q.e==="rust"&&sp.kind==="flop"),pts=win?bonusOf(q,win,players,meta.taste):0,more=(song.lb||[]).filter(l=>l!=="iconic"||!["icon","main"].includes(q.e));
  const top=answer({q:{},late:openAt-now,art:a.col,banner:a.b,cover:h("div.pl-cover"+(art?".art":""),{id:"mix-cover"},art?face({lists,rule:"",order:[],genres:{}},song.id,sp,"",{}):pic(a,{src:a.l||a.c,lazy:false})),
    kids:[big&&h("p.pl-tag",{},claim(q)),h("h1",{style:`--fit:${Math.min(1,8.2/Math.max(...song.n.split(/[\s-]+/).map(w=>w.length))).toFixed(2)}`},song.n),h("p.kick",{},song.by),h("p",{},`${a.t}${a.y?`, ${a.y}`:""}`),more.length>0&&h("div.row",{},more.map(l=>h("span.lab."+l,{},LABELS[l]))),
      h("p.pl-said",{role:"status",style:win?color(s,win):"--c:#fff;--on:#121216"},win?joke(name,lot.c,q,love):love>=7?"Nobody took it. Ouch.":"Nobody took it."),
      q.k&&win&&h("p.pl-pts",{},q.k==="signature"&&pts===3?`Stolen from ${q.o}, +3`:(q.k==="rust"||q.k==="banned")&&!pts?`${CARD[q.k][0]}, but ${name} likes it. No penalty`:`${CARD[q.k][0]}, ${pts?sign(pts):"nothing"}`)]});
  top.classList.add("mix-open");top.prepend(h("span.flash"),h("span.rays"));if(q.e==="main"||q.e==="ten")top.prepend(cosmos(true));
  return shell(".turned.out-"+(q.e||"plain"),`--late:${openAt-now}ms;--t:${-(now%60000)}ms`,top,
    below(h("div.act.pl-hold",{},tapFor(room),host&&h("button",{"data-quiet":"",onclick:()=>next()},"Skip ahead")),inIt&&rateBar(room,q.s,song.n),shelves(room,t,{lead:win,sold:true,landing:win&&!landed?r:null})))}
// A quick 1 to 10 while the song plays. It counts from the next game on, so nobody can rate their own songs up to win.
function rateBar(room,id,name){
  const me=room.me(),now=(me.list?ratings()[me.list]?.[id]:0)||me.rates?.[id]||0,box=h("div.nums",{role:"group","aria-label":`Rate ${name}`},Array.from({length:10},(_,i)=>h("button",{"data-quiet":"","aria-pressed":String(now===i+1),"aria-label":`${i+1} out of 10`,onclick:()=>{const n=i+1;sfx.slot();[...box.children].forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));if(me.list)rate(me.list,id,n);room.put({[`players/${room.uid}/rates/${id}`]:n}).catch(()=>{})}},i+1)));
  return h("div.pl-rate",{},h("span",{},"Rate this song"),box)}
const CARD_SAY={silver:"Worth half a point extra",gold:"Worth a point extra",prism:"Worth two points extra",glitch:"Worth something extra. Or nothing",shared:"More than one of you loves this show"};
// The cover flies from the stage into the winner's playlist.
function fly(u,r){
  const from=document.getElementById("mix-cover")?.querySelector("img"),mini=document.getElementById(`mini-${u}-${r}`);if(!mini)return;const land=()=>{mini.classList.remove("landing");mini.classList.add("landed");sfx.buy(6)};
  if(!from||calm())return land();const a=from.getBoundingClientRect(),b=mini.getBoundingClientRect(),c=from.cloneNode();c.className="flyer";c.style.cssText=`left:${a.left}px;top:${a.top+scrollY}px;width:${a.width}px;height:${a.height}px`;document.body.append(c);from.closest("#mix-cover").style.visibility="hidden";
  const x=b.left-a.left,y=b.top-a.top;c.animate([{transform:"none"},{transform:`translate(${x*.35}px,${y*.35-90}px) rotate(-9deg) scale(.7)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(${b.width/a.width},${b.height/a.height})`}],{duration:680,easing:"cubic-bezier(.5,0,.4,1)"}).finished.then(()=>{c.remove();land()},()=>c.remove())}

const album=(l,cls="")=>{const four=l.slice().sort((a,b)=>b.c-a.c).slice(0,4);return h("div.album"+cls+".n"+four.length,{},four.map(x=>h("img",{src:show(songOf(x.s)).l||show(songOf(x.s)).c,alt:""})))};
// Listening to one song, away from what the room hears
const hear=(key,id)=>{unlock();ui.song=key;loop(id,{up:.3,v:.7}).catch(()=>{})};
const tracks=(l,playable,count=99)=>h("ol.tracks",{},l.map((x,i)=>{const s=songOf(x.s);return h("li"+(i>=count?".rest":""),{},h("i",{},i<count?i+1:"–"),playable&&h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:()=>hear("pick"+x.s,x.s)},"▶"),h("div",{},h("b",{},s.n),h("span",{},`${s.by}. ${show(s).t}`)),h("strong",{},x.free?"Free":`$${x.c}`))}));
const full=(hue,kind,late,...k)=>h("section.block.ask.pl.pl-end.is-"+kind,{...tone(hue),style:`${tone(hue).style};--late:${-Math.round(late)}ms;--t:${-(Date.now()%60000)}ms`},shapes(),wave(calm()),h("div.wrap.pl-page",{},...k));

// ---- putting it in order
const goalLine=(meta,uid,l,list)=>{const g=meta.goals?.[uid];if(!g)return null;const x=goalOf(g,l,{uid,list});return h("p.pl-goal"+(x.ok?".on":""),{},h("b",{},"Secret goal"),h("span",{},`${goalSays(g)}${x.n>1&&!x.ok?` (${x.has} of ${x.n})`:""}`),h("strong",{},x.ok?"✓ +3":"+3"))};
const bonusCards=l=>h("div.pl-bonus",{},l.map(b=>h("div"+(b.on?".on":""),{},h("b",{},b.t),h("span",{},b.d),h("strong",{},`${b.on?"✓ ":""}+${b.pts}`))));
const locked=(s,u)=>String(s.builds?.[u]||"").endsWith("!");
let drag=null; // the song being dragged. It outlives a redraw, because the page is rebuilt whenever somebody else locks in.
function orderScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),n=meta.cfg?.each||4,mine=inIt?valuesOf(me,t.won,players,meta):[],lists=players[me]?.list,at=meta.roundAt,done=locked(s,me)||mine.length<2,wait=u=>t.won[u].length>1&&players[u]?.online&&!locked(s,u),ready=t.order.filter(u=>!wait(u)).length;
  if(ui.ordering!==meta.seed){ui.ordering=meta.seed;ui.order=arrange(mine,n,s.builds?.[me]).map(x=>x.r);ui.mine=null;quiet("order",.8);sfx.turn();for(const u of t.order)for(const x of t.won[u])link(x.s).catch(()=>{})}
  const of=r=>mine.find(x=>x.r===r),save=lock=>room.put({[`builds/${me}`]:ui.order.join(",")+(lock?"!":"")}).catch(()=>{});
  const sing=()=>{const x=of(ui.order[0]);if(!ui.mine&&x&&ui.song!=="open"+x.s&&ui.song!=="tap"){const key=ui.song="open"+x.s;loop(x.s,{up:.6,v:.55}).catch(e=>{if(e.name==="NotAllowedError"&&ui.song===key){ui.song="tap";ui.tap=true;room.redraw()}})}};
  const listEl=h("ol.pl-order",{id:"pl-order"}),side=h("div.stack",{id:"pl-side"}),bar=h("i");
  // fresh: into the page that's being built. Otherwise into the one on screen, which can be newer than this one.
  const paintIn=fresh=>{const box=!fresh&&document.getElementById("pl-order")||listEl,aside=!fresh&&document.getElementById("pl-side")||side,was=new Map([...box.querySelectorAll("[data-r]")].map(e=>[e.dataset.r,e.getBoundingClientRect().top]));
    const row=(r,i)=>{const x=of(r),move=(e,k)=>{const j=i+k;if(j<0||j>=ui.order.length)return;ui.order.splice(j,0,ui.order.splice(i,1)[0]);sfx.slot();paintIn();save();document.querySelector(`#pl-order [data-r="${r}"] .${k<0?"up":"down"}`)?.focus()};
      return h("li"+(i>=n?".rest":"")+(drag===r?".held":""),{"data-r":r},h("i",{},i<n?i+1:"–"),h("img",{src:x.show.c,alt:"",draggable:"false"}),h("div",{},h("b",{},x.song.n),h("span",{},`${x.show.t}${x.show.y?`, ${x.show.y}`:""}`),tagOf(x.info||{})&&h("em",{},tagOf(x.info))),
        h("button.hear",{"data-quiet":"","aria-label":"Play "+x.song.n,onclick:()=>{ui.mine=r;hear("mine"+r,x.s)}},"▶"),!done&&h("button.up",{"data-quiet":"",disabled:!i,"aria-label":`Move ${x.song.n} up`,onclick:e=>move(e,-1)},"↑"),!done&&h("button.down",{"data-quiet":"",disabled:i===ui.order.length-1,"aria-label":`Move ${x.song.n} down`,onclick:e=>move(e,1)},"↓"))};
    box.replaceChildren(...ui.order.filter(of).flatMap((r,i)=>[i===n&&h("li.cut",{},"Left out"),row(r,i)]).filter(Boolean));
    if(!calm())for(const e of box.querySelectorAll("[data-r]")){const a=was.get(e.dataset.r),b=e.getBoundingClientRect().top;if(a!=null&&Math.abs(a-b)>2&&+e.dataset.r!==drag)e.animate([{transform:`translateY(${a-b}px)`},{transform:"none"}],{duration:180,easing:"ease-out"})}
    const l=ui.order.map(of).filter(Boolean).slice(0,n),b=meta.cfg?.bonus===false?null:bonuses(l,n,lovers(meta,players)),sum=b&&Math.min(BONUS_MAX,b.reduce((a,x)=>a+(x.on?x.pts:0),0));
    aside.replaceChildren(...[goalLine(meta,me,l,lists),b&&h("h2",{},`Bonuses: +${sum}${sum===BONUS_MAX?", the most you can get":""}`),b&&bonusCards(b)].filter(Boolean));sing()};
  // Dragging: the song under the finger changes places as soon as it passes the middle of another
  listEl.onpointerdown=e=>{const li=e.target.closest("[data-r]");if(done||!li||e.target.closest("button")||e.button)return;if(e.pointerType!=="mouse"&&!e.target.closest("img,i"))return;e.preventDefault();drag=+li.dataset.r;li.classList.add("held");
    const step=e=>{const box=document.getElementById("pl-order");if(!box||drag==null)return;if(e.clientY>innerHeight-50)scrollBy(0,9);else if(e.clientY<60)scrollBy(0,-9);const others=[...box.querySelectorAll("[data-r]")].filter(x=>+x.dataset.r!==drag),to=others.filter(x=>{const b=x.getBoundingClientRect();return b.top+b.height/2<e.clientY}).length;if(ui.order.indexOf(drag)!==to){ui.order.splice(ui.order.indexOf(drag),1);ui.order.splice(to,0,drag);sfx.slot();paintIn()}},
      end=()=>{removeEventListener("pointermove",step);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);drag=null;if(room.state.meta.phase!=="order")return;save();paintIn()};addEventListener("pointermove",step);addEventListener("pointerup",end);addEventListener("pointercancel",end)};
  const tick=()=>{const left=at+M.order-room.now();bar.style.width=Math.max(0,Math.min(100,100*left/M.order))+"%";const c=Math.ceil(left/1000);if(!done&&left>0&&c<6&&ui.beep!=="o"+c){ui.beep="o"+c;sfx.nudge(1)}
    const all=t.order.every(u=>!(t.won[u].length>1&&room.state.players[u]?.online&&!locked(room.state,u)));if((left<0||all)&&!ui.closing&&(room.isHost()||left<-2500)){ui.closing=true;setTimeout(()=>{const x=room.state;room.put({"meta/phase":"show","meta/roundAt":room.now()+2600,"meta/final":scoreAll(x.meta,x.players,x.lots,x.builds)}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500))},all?700:500)}};
  if(mine.length)paintIn(true);tick();later(setInterval(tick,200));
  return full("#0a55c4","lines",room.now()-at,h("div.pl-top",{},h("h1",{},!inIt?"Putting it in order":mine.length>n?"Pick your "+n:"Put it in order"),h("p.lead",{role:"status"},!inIt?`${ready} of ${t.order.length} are ready.`:done?`You're set. ${ready} of ${t.order.length} are ready.`:mine.length>n?`Drag them into order. The first ${n} count.`:"Drag them into order. The first song opens your playlist.")),h("div.time",{},bar),
    inIt&&h("div.pl-cols",{},listEl,side),h("div.act.pl-lock",{},tapFor(room),inIt&&!done&&h("button.go",{"data-quiet":"",onclick:()=>{unlock();sfx.lock();save(true)}},"Lock it in")))}

// ---- each playlist gets its turn, with a bit of every song in the order its owner chose
function showScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),host=room.isHost(),n=t.order.length,sets=t.order.map(u=>finalSet(meta,t,u)),L=sets.map(l=>turnOf(meta,l.length)),from=L.map((_,i)=>meta.roundAt+L.slice(0,i).reduce((a,x)=>a+x.len,0)),end=from.at(-1)+L.at(-1).len;
  const where=()=>{const x=room.now();if(x<meta.roundAt)return[-1,0];const i=from.findLastIndex(y=>x>=y);return x>=end?[n,0]:[i,Math.max(-1,Math.min(sets[i].length-1,Math.floor((x-from[i]-L[i].lead)/L[i].per)))]},[i,j]=where();
  const finish=()=>{if(ui.closing)return;ui.closing=true;room.put(n>1?{"meta/phase":"rate","meta/roundAt":room.now()}:{"meta/phase":"done","meta/recap":{i:0,at:room.now()+400}}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500))};
  const id=setInterval(()=>{const[a,b]=where();if(a>=n){if(host||room.now()>end+2500)finish()}else if(a!==i||b!==j){clearInterval(id);room.redraw()}},60);later(id);
  if(i<0||i>=n){quiet("intro",.5);if(ui.intro!==meta.seed){ui.intro=meta.seed;sfx.drum()}return full("#14121f","rings",0,h("div.pl-mid",{},h("h1",{"data-in":"pop"},i<0?"Time to hear them all":"That's everyone"),h("p.lead",{},"Every playlist gets a turn. Then you rate them.")))}
  const u=t.order[i],l=sets[i],p=players[u]||{name:"?"},now=l[Math.max(0,j)],song=now&&songOf(now.s),begin=from[i],since=j<0?begin:begin+L[i].lead+j*L[i].per,hue=seatColor({uid:u,...p});
  if(now)music(room,"show"+i+"-"+Math.max(0,j),now.s,begin+(j>0?L[i].lead+j*L[i].per:0));if(ui.up!==meta.seed+i){ui.up=meta.seed+i;sfx.open()}
  return full(hue,["rings","blobs","trio","bubbles"][i%4],room.now()-since,h("div.pl-turn",{},h("div.pl-now"+(j<0?".all":""),{},j<0?album(l):h("img",{src:show(song).l||show(song).c,alt:""})),
    h("div.stack",{},h("p.kick",{},`Playlist ${i+1} of ${n}`),h("h1",{style:`--fit:${Math.min(1,8/p.name.length).toFixed(2)}`},p.name),h("ol.pl-set",{style:`--n:${l.length}`},l.map((x,k)=>{const y=songOf(x.s);return h("li"+(k===j?".now":k>j?".next":""),{},h("i",{},k+1),h("div",{},h("b",{},k>j?"…":y.n),h("span",{},k>j?"":show(y).t)))})))),
    h("div.act",{},tapFor(room),host&&h("button",{"data-quiet":"",onclick:()=>i===n-1?finish():room.put({"meta/roundAt":room.now()-L.slice(0,i+1).reduce((a,x)=>a+x.len,0)}).catch(()=>{})},i===n-1?"On to the ratings":"Next playlist")))}

// ---- rating the others
function rateScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),others=t.order.filter(u=>u!==me),mine=s.answers?.rate?.[me],pick=byVotes(meta),voters=t.order.filter(u=>players[u]?.online),given=voters.filter(u=>s.answers?.rate?.[u]).length,bar=h("i");
  if(ui.rating!==meta.seed){ui.rating=meta.seed;ui.marks={};ui.best="";quiet("rate",.5);sfx.turn()}
  const marks=mine||ui.marks,best=s.votes?.[me]||ui.best,ready=others.every(u=>marks[u])&&(!pick||best),send=()=>{if(!Object.keys(ui.marks).length&&!ui.best||ui.sent===meta.seed)return;ui.sent=meta.seed;room.put({[`answers/rate/${me}`]:Object.keys(ui.marks).length?ui.marks:{none:1},...(pick&&ui.best?{[`votes/${me}`]:ui.best}:{})},[`answers/rate/${me}`]).catch(()=>{ui.sent=""})};
  const tick=()=>{const left=meta.roundAt+M.rate-room.now();bar.style.width=Math.max(0,100*left/M.rate)+"%";const all=voters.length>0&&voters.every(u=>room.state.answers?.rate?.[u]);if(inIt&&!mine&&left<900)send();
    if((left<-400||all)&&!ui.closing&&(room.isHost()||left<-2900)){ui.closing=true;setTimeout(()=>room.put({"meta/phase":"done","meta/recap":{i:0,at:room.now()+500}}).catch(()=>{}).finally(()=>setTimeout(()=>ui.closing=false,1500)),all?700:0)}};tick();later(setInterval(tick,200));
  return full("#ff9be0","blobs",0,h("div.pl-top",{},h("h1",{},pick?"Rate them, then pick the best":"How good is it?"),h("p.lead",{role:"status"},!inIt?`The players are deciding. ${given} of ${voters.length} are done.`:mine?`Locked in. ${given} of ${voters.length} are done.`:pick?"Your pick decides who wins. Ratings break a tie. Nobody sees who gave what.":"The points decide who wins, so this one is for bragging rights.")),h("div.time",{},bar),
    h("div.rate-sets",{style:`--k:${Math.min(3,Math.max(1,inIt?others.length:t.order.length))}`},(inIt?others:t.order).map(u=>{const l=finalSet(meta,t,u),name=players[u]?.name||"?";return h("div.rate-set"+(best===u?".best":""),{style:color(s,u)},h("div.ballot-top",{},album(l),h("h2",{},name)),tracks(l,true),
      inIt&&h("div.nums",{role:"group","aria-label":`Rate ${name}'s playlist`},Array.from({length:10},(_,k)=>h("button",{"data-quiet":"",disabled:!!mine,"aria-pressed":String(marks[u]===k+1),"aria-label":`${k+1} out of 10`,onclick:()=>{unlock();ui.marks[u]=k+1;sfx.slot();room.redraw()}},k+1))),
      inIt&&pick&&h("button.pick-best",{"data-quiet":"",disabled:!!mine,"aria-pressed":String(best===u),onclick:()=>{unlock();ui.best=u;sfx.heart();room.redraw()}},best===u?"★ Your pick":"Pick as the best"))})),
    inIt&&!mine&&h("div.act.pl-lock",{},h("button.go",{"data-quiet":"",disabled:!ready,onclick:()=>{sfx.lock();send()}},ready?"Lock it in":others.every(u=>marks[u])?"Now pick the best one":`Rate ${others.length===1?"it":"them all"} first`)))}

// ---- the result: the slides first, for everyone who was there, and then the page that stays
const seen=new Map(),armed=new Set();
function doneScreen(room,later,{songList,again,onRated}){
  const s=room.state,{meta}=s,key=meta.seed;if(!seen.has(key)){const old=!armed.has(key)&&!running(room,finale.make);seen.set(key,{over:old,quiet:old})}
  const st=seen.get(key);if(!st.over)return story(room,later,heard=>{st.over=true;if(heard)st.quiet=true;room.redraw()},finale);
  const {rank,djs}=sumUp(room),top=rank.l[0],won=top.uid===room.uid;if(!st.cheered){st.cheered=true;hush(st.quiet?1.2:0);ui.song="end";if(!st.quiet)setTimeout(()=>{won?(sfx.win(),confetti()):sfx.lose()},250)}
  onRated(()=>document.querySelector(".rate-list")&&room.redraw());const mo=mixMoments(meta,s.players,s.lots),n=meta.cfg?.each||4;
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},`${top.p.name} takes it`),h("p.lead",{},why(rank)),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    block(NIGHT,h("h2.title",{},"The playlists"),h("div.ballots",{style:`--k:${Math.min(3,rank.l.length)}`},rank.l.map(x=>h("div.ballot",{style:color(s,x.uid)},h("div.ballot-top",{},album(x.songs),h("div",{},h("h2",{},x.p.name),h("p",{},djs[x.uid][0]),h("p.small",{},[rank.vote&&plural(x.votes,"vote"),x.marks.length>0&&`rated ${x.mean.toFixed(1)}`,`$${x.left} left`].filter(Boolean).join(", ")))),tracks([...x.songs,...x.all.filter(y=>!x.songs.includes(y))],true,Math.min(n,x.songs.length)),
      h("div.adds",{},x.rows.filter(([t])=>(t!=="Playlist bonuses"||meta.cfg?.bonus!==false)&&(t!=="Secret goal"||x.goal)).map(([t,v])=>[h("p",{},h("span",{},t),h("b",{},`${v<0?"":"+"}${v}`)),t==="Playlist bonuses"&&x.got.length>0&&h("p.small.sub",{},x.got.map(([g,m])=>`${g} ${m}`).join(", ")),t==="Secret goal"&&h("p.small.sub",{},goalSays(x.goal))]),h("p.sum",{},h("span",{},"Points"),h("b",{},x.total.toFixed(1)))))))),
    mo.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},mo.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),songList()]}

export function playlistRoom(room,later,x){
  const {meta}=room.state;if(meta.mv!==VERSION)return block("yellow",h("h1",{},"The playlist draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished."),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Start a new one")));
  if(ui.room!==room.code+meta.seed)for(const k of Object.keys(ui))delete ui[k];ui.room=room.code+meta.seed;x.watch();
  if(meta.phase==="done")return doneScreen(room,later,x);armed.add(meta.seed);
  return({order:orderScreen,show:showScreen,rate:rateScreen}[meta.phase]||playScreen)(room,later)}
