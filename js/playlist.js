// The playlist draft on screen: sealed records, bidding on what you hear, the reveal, the presentations and the vote. The rules are in mix.js.
import {DB,block,h,num,paint,pic,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {special} from "./auction.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {cosmos,face} from "./stage.js";
import {dip,hush,join,link,relock,unlock,wave} from "./clips.js";
import {LABELS,TIERS,songOf} from "./quiz.js";
import {answer,shapes} from "./ask.js";
import {claim,entrance,styleOf} from "./entrance.js";
import {ratings} from "./taste.js";
import {CARD,CASH,M,VERSION,bonusOf,buildMix,canBuy,enter,freeze,isBig,lotOf,mixMoments,most,opinion,pace,quality,rankMix,rivals,scoreAll,songAt,tableOf} from "./mix.js";

const NIGHT="#14121f",ui={};
// When a song's entrance starts and its bidding opens
const turn=(room,q,cfg,wait)=>{const at=room.now()+wait;return{"meta/startAt":at,"meta/roundAt":at+enter(q,cfg).len}};
export function startPlaylist(room,players,cfg){
  const order=players.map(p=>p.uid),now=ratings(),{qs,spare}=buildMix(players,cfg,room.state.meta.seed,now);
  room.put({"meta/order":order,"meta/qs":qs,"meta/spare":spare,"meta/taste":freeze(players,[...qs,...spare],now),"meta/mv":VERSION,"meta/rule":"none","meta/round":0,...turn(room,qs[0],cfg,M.lead),"meta/phase":"play"}).catch(()=>{})}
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

const tagOf=(q,big)=>q.e==="main"?"Iconic favorite":q.e==="icon"?"Iconic":q.e==="ten"?(q.k==="signature"?"Signature show":"10/10"):q.e==="rust"?"Hated":q.k?CARD[q.k][0]:"";
const joke=(name,c,q,love)=>q.e==="rust"&&c>=15?`${name} paid $${c} for that.`:c>=40?`${name} really wanted it. $${c}!`:love>=7&&c<=5?`${name} steals it for $${c}!`:`${name} gets it for $${c}`;

function playScreen(room,later){
  const s=room.state,{meta,players}=s,cfg=meta.cfg||{},r=meta.round,qs=list(meta.qs),q=qs[r],song=songOf(q.s),a=show(song),lot=lotOf(meta,s.lots,r),t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),now=room.now(),here=t.order.filter(u=>players[u]?.online),host=room.isHost(),key=meta.seed+r;
  if(qs[r+1])link(qs[r+1].s).catch(()=>{});for(const u of[a.l||a.c,a.b])if(u&&ui.pre!==r)new Image().src=u;ui.pre=r;
  const next=()=>{const more=r+1<qs.length&&t.order.some(u=>canBuy(meta,t,u));return room.put(more?{"meta/round":r+1,...turn(room,qs[r+1],cfg,250)}:{"meta/phase":"show","meta/roundAt":room.now()+2500}).catch(()=>{})};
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
        h("div.act",{},tapFor(room)||[buttons,inIt&&pass]),shelves(room,t,{lead:top,out:lot.out})))}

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
      q.k&&win&&h("p.pl-pts",{},q.k==="signature"&&pts===3?`Stolen from ${q.o}, +3`:q.k==="rust"&&!pts?`Hated, but ${name} likes it. No penalty`:`${CARD[q.k][0]}, ${pts?sign(pts):"nothing"}`)]});
  top.classList.add("mix-open");top.prepend(h("span.flash"),h("span.rays"));if(q.e==="main"||q.e==="ten")top.prepend(cosmos(true));
  return shell(".turned.out-"+(q.e||"plain"),`--late:${openAt-now}ms;--t:${-(now%60000)}ms`,top,
    below(h("div.act.pl-hold",{},tapFor(room),host&&h("button",{"data-quiet":"",onclick:()=>next()},"Skip ahead")),shelves(room,t,{lead:win,sold:true,landing:win&&!landed?r:null})))}
const CARD_SAY={silver:"Worth half a point extra",gold:"Worth a point extra",prism:"Worth two points extra",glitch:"Worth something extra. Or nothing",shared:"More than one of you loves this show"};
// The cover flies from the stage into the winner's playlist.
function fly(u,r){
  const from=document.getElementById("mix-cover")?.querySelector("img"),mini=document.getElementById(`mini-${u}-${r}`);if(!mini)return;const land=()=>{mini.classList.remove("landing");mini.classList.add("landed");sfx.buy(6)};
  if(!from||calm())return land();const a=from.getBoundingClientRect(),b=mini.getBoundingClientRect(),c=from.cloneNode();c.className="flyer";c.style.cssText=`left:${a.left}px;top:${a.top+scrollY}px;width:${a.width}px;height:${a.height}px`;document.body.append(c);from.closest("#mix-cover").style.visibility="hidden";
  const x=b.left-a.left,y=b.top-a.top;c.animate([{transform:"none"},{transform:`translate(${x*.35}px,${y*.35-90}px) rotate(-9deg) scale(.7)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(${b.width/a.width},${b.height/a.height})`}],{duration:680,easing:"cubic-bezier(.5,0,.4,1)"}).finished.then(()=>{c.remove();land()},()=>c.remove())}

const best=l=>l.slice().sort((a,b)=>quality(songOf(b.s))-quality(songOf(a.s)))[0];
const album=(l,cls="")=>{const four=l.slice().sort((a,b)=>b.c-a.c).slice(0,4);return h("div.album"+cls+".n"+four.length,{},four.map(x=>h("img",{src:show(songOf(x.s)).l||show(songOf(x.s)).c,alt:""})))};
const tracks=(room,l,playable)=>h("ol.tracks",{},l.map(x=>{const s=songOf(x.s);return h("li",{},playable&&h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:()=>{unlock();ui.song="pick"+x.s;const t0=room.now();join(x.s,()=>(room.now()-t0)/1000).catch(()=>{})}},"▶"),h("div",{},h("b",{},s.n),h("span",{},`${s.by}. ${show(s).t}`)),h("strong",{},x.free?"Free":`$${x.c}`))}));

// Each playlist gets its moment, with the best clip on it.
function showScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),host=room.isHost(),n=t.order.length,i=Math.floor((room.now()-meta.roundAt)/M.each);
  const finish=()=>{if(ui.closing)return;ui.closing=true;close(room,n>2?"vote":"done").finally(()=>setTimeout(()=>ui.closing=false,1500))};
  const id=setInterval(()=>{const j=Math.floor((room.now()-meta.roundAt)/M.each);if(j>=n){if(host||room.now()>meta.roundAt+M.each*n+2500)finish()}else if(j!==i){clearInterval(id);room.redraw()}},100);later(id);
  if(i<0||i>=n){quiet("intro");if(ui.intro!==meta.seed){ui.intro=meta.seed;sfx.drum()}return h("section.block",tone(NIGHT),h("div.wrap.play.mix.mid",{},h("h1",{"data-in":"pop"},i<0?"Time to hear them all":"That's everyone"),h("p.lead",{},n>2?"Every playlist gets a turn. Then you vote.":"Every playlist gets a turn. Then the formula decides.")))}
  const u=t.order[i],l=t.won[u],p=players[u]||{name:"?"},pick=best(l);if(pick)music(room,"show"+i,pick.s,meta.roundAt+i*M.each);if(ui.up!==meta.seed+i){ui.up=meta.seed+i;sfx.open()}
  return h("section.block.hot",tone(NIGHT),h("div.wrap.play.mix",{style:`${color(s,u)};--heat:.8;--late:${-(room.now()-meta.roundAt-i*M.each)}ms`},h("span.beam.left"),h("span.beam.right"),
    h("div.mix-album",{},album(l,".enter"),h("div.stack",{},h("p.kick",{},`Playlist ${i+1} of ${n}`),h("h1",{},p.name),h("p.lead",{},`${plural(l.length,"song")}, $${CASH-t.money[u]} spent`),tracks(room,l),pick&&h("p.small",{},`Playing: ${songOf(pick.s).n}`))),
    h("div.act",{},tapFor(room),host&&h("button",{"data-quiet":"",onclick:finish},n>2?"Skip to the vote":"Skip to the result"))))}
// The host works out the formula once and saves it, so later song ratings can't change a finished game.
function close(room,phase){
  const s=room.state,x={"meta/phase":phase,"meta/roundAt":room.now()};
  if(phase==="done")x["meta/final"]=scoreAll(s.meta,s.players,s.lots);return room.put(x).catch(()=>{})}

function voteScreen(room,later){
  const s=room.state,{meta,players}=s,t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),mine=s.votes?.[me],host=room.isHost(),voters=t.order.filter(u=>players[u]?.online),done=voters.filter(u=>s.votes?.[u]).length,bar=h("i");
  if(ui.voting!==meta.seed){ui.voting=meta.seed;quiet("vote");sfx.turn()}
  const tick=()=>{const left=meta.roundAt+M.vote-room.now();bar.style.width=Math.max(0,100*left/M.vote)+"%";const all=voters.length>0&&voters.every(u=>room.state.votes?.[u]);if((left<0||all)&&!ui.closing&&(room.isHost()||left<-2500)){ui.closing=true;setTimeout(()=>close(room,"done").finally(()=>ui.closing=false),all?700:0)}};tick();later(setInterval(tick,200));
  return h("section.block",tone("pink"),h("div.wrap.play",{},h("div.stack.center",{},h("h1",{},"Best playlist?"),h("p.lead",{role:"status"},!inIt?"The players are voting.":mine?`Locked in. ${done} of ${voters.length} have voted.`:"Your vote is secret, and you can't pick your own.")),h("div.time",{},bar),
    h("div.ballots",{style:`--k:${Math.min(3,t.order.length)}`},t.order.map(u=>h("div.ballot"+(mine===u?".mine":""),{style:color(s,u)},h("div.ballot-top",{},album(t.won[u]),h("div",{},h("h2",{},players[u]?.name),h("p",{},plural(t.won[u].length,"song")))),tracks(room,t.won[u],true),
      u===me?h("p.kick",{},"This one's yours"):inIt&&h("button.go.vote",{"aria-pressed":String(mine===u),onclick:()=>{unlock();sfx.lock();room.put({[`votes/${me}`]:u}).catch(()=>{})}},mine===u?"Your vote":"Vote for this")))))) }

// The result: votes are turned over one at a time, or the formula adds up line by line.
const seen=new Map(),armed=new Set();
function countdown(room,rank,after){
  const s=room.state,st=seen.get(s.meta.seed),order=list(s.meta.order),steps=[],votes=Object.fromEntries(order.map(u=>[u,0])),sums=Object.fromEntries(order.map(u=>[u,0])),of=u=>rank.l.find(x=>x.uid===u),cols=Object.fromEntries(order.map(u=>[u,{n:h("strong",{},"0"),row:h("div.pips",{})}])),line=h("h1",{},rank.vote?"The votes are in":"The formula decides"),formula=!rank.vote||rank.tied;
  if(rank.vote)for(const u of rank.cast)steps.push([1500,()=>{votes[u]++;line.textContent=`A vote for ${s.players[u]?.name}`;cols[u].n.textContent=votes[u];cols[u].row.append(h("i.pip"));sfx.combo()}]);
  if(formula){const who=rank.vote?rank.l.filter(x=>x.votes===rank.l[0].votes).map(x=>x.uid):order;if(rank.vote)steps.push([1700,()=>{line.textContent=rank.cast.length?"It's a tie. The formula decides.":"No votes. The formula decides.";sfx.drum();for(const u of order){cols[u].n.textContent=who.includes(u)?"0":"–";cols[u].row.replaceChildren()}}]);
    of(order[0]).rows.forEach((_,i)=>steps.push([1050,()=>{line.textContent=of(order[0]).rows[i][0].replace("Your own","Their own");for(const u of who){const v=of(u).rows[i][1];sums[u]+=v;cols[u].n.textContent=sums[u].toFixed(1);cols[u].row.replaceChildren(h("span.plus",{},`${v<0?"":"+"}${v}`))}sfx.flip(i%4)}]))}
  steps.push([1700,()=>{line.textContent=`${rank.l[0].p.name} wins`;cols[rank.l[0].uid].n.closest(".col").classList.add("won")}],[1300,()=>finish()]);
  let i=0,timer=null;const finish=()=>{if(st.over)return;st.over=true;clearTimeout(timer);after()},go=()=>{if(st.over)return;if(i&&!root.isConnected)return;const x=steps[i++];if(!x)return;timer=setTimeout(()=>{x[1]();go()},x[0])};
  const root=h("section.block",tone(NIGHT),h("div.wrap.play.mix.mid",{},h("div.showdown.votes",{},line,h("div.cols",{style:`--k:${order.length}`},order.map(u=>h("div.col",{style:color(s,u)},album(tableOf(s.meta,s.lots).won[u]),h("b",{},s.players[u]?.name),cols[u].n,cols[u].row))),h("button.skip",{onclick:()=>finish()},"Skip"))));
  st.root=root;setTimeout(go,60);return root}
function doneScreen(room,{songList,again,onRated}){
  const s=room.state,{meta,players}=s,rank=rankMix(meta,players,s.lots,s.votes),key=meta.seed;
  if(!seen.has(key))seen.set(key,{over:!armed.has(key)||calm(),quiet:!armed.has(key)});const st=seen.get(key);if(!st.over){quiet("count");return st.root||countdown(room,rank,()=>room.redraw())}
  const top=rank.l[0],won=top.uid===room.uid;if(!st.cheered){st.cheered=true;hush();ui.song="end";if(!st.quiet)setTimeout(()=>{won?(sfx.win(),confetti()):sfx.lose()},200)}
  onRated(()=>document.querySelector(".rate-list")&&room.redraw());const mo=mixMoments(meta,players,s.lots);
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},`${top.p.name} takes it`),h("p.lead",{},rank.vote?(rank.tied?`Tied on votes, so the formula decided: ${top.total.toFixed(1)} points.`:`${plural(top.votes,"vote")} for the best playlist.`):`${top.total.toFixed(1)} points for the best playlist.`),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    block(NIGHT,h("h2.title",{},"The playlists"),h("div.ballots",{style:`--k:${Math.min(3,rank.l.length)}`},rank.l.map((x,i)=>h("div.ballot",{style:color(s,x.uid)},h("div.ballot-top",{},album(x.songs),h("div",{},h("h2",{},x.p.name),h("p",{},[rank.vote&&plural(x.votes,"vote"),`$${x.left} left`].filter(Boolean).join(", ")))),tracks(room,x.songs,true),
      h("div.adds",{},x.rows.map(([t,n])=>h("p",{},h("span",{},t),h("b",{},`${n<0?"":"+"}${n}`))),h("p.sum",{},h("span",{},"Formula"),h("b",{},x.total.toFixed(1)))))))),
    mo.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},mo.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),songList()]}

export function playlistRoom(room,later,x){
  const {meta}=room.state;if(meta.mv!==VERSION)return block("yellow",h("h1",{},"The playlist draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished."),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Start a new one")));
  if(ui.room!==room.code+meta.seed)for(const k of Object.keys(ui))delete ui[k];ui.room=room.code+meta.seed;
  if(meta.phase==="done")return doneScreen(room,x);armed.add(meta.seed);
  return meta.phase==="show"?showScreen(room,later):meta.phase==="vote"?voteScreen(room,later):playScreen(room,later)}
