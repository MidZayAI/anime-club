// The playlist draft on screen: sealed records, bidding on what you hear, the reveal, the presentations and the vote. The rules are in mix.js.
import {DB,block,h,num,paint,pic,tone} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {cosmos} from "./stage.js";
import {hush,join,link,relock,unlock} from "./clips.js";
import {LABELS,TIERS,songOf} from "./quiz.js";
import {ratings} from "./taste.js";
import {CASH,M,buildMix,kindOf,lotOf,mixMoments,opinion,quality,rankMix,rivals,scoreAll,tableOf} from "./mix.js";

const NIGHT="#14121f",ui={};
export function startPlaylist(room,players,cfg){
  const order=players.map(p=>p.uid),{qs,spare}=buildMix(players,cfg,room.state.meta.seed);
  room.put({"meta/order":order,"meta/qs":qs,"meta/spare":spare,"meta/rule":"none","meta/round":0,"meta/roundAt":room.now()+M.drop+1500,"meta/phase":"play"}).catch(()=>{})}
const show=s=>DB.anime[s.id],plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const color=(s,u)=>paint(seatColor({uid:u,...s.players[u]}));
// Everyone hears the same moment of the clip. from: when it started.
function music(room,key,id,from){if(ui.song===key)return;ui.song=key;ui.bad=ui.tap=false;join(id,()=>(room.now()-from)/1000).then(()=>{if(ui.song!==key)return},e=>{if(ui.song!==key||e.name==="AbortError")return;e.name==="NotAllowedError"?ui.tap=true:ui.bad=true;room.redraw()})}
const quiet=key=>{if(ui.song!==key){ui.song=key;hush()}};
const tapFor=room=>ui.tap&&h("button.go",{onclick:()=>{relock();ui.song=null;room.redraw()}},"Tap to turn on sound");

// Everyone's playlist so far. landing: the song flying in right now stays hidden until it arrives.
function shelves(room,t,{lead,sold,out=[],landing}={}){
  const s=room.state;return h("div.shelves",{style:`--k:${Math.min(4,t.order.length)}`},t.order.map(u=>{const p=s.players[u]||{name:"?"};
    return h("div.shelf"+(u===lead?".top":"")+(out.includes(u)?".out":""),{style:color(s,u)},h("div.shelf-top",{},h("b",{},p.name),h("span",{},`$${t.money[u]}`)),
      h("div.minis",{},t.won[u].map(x=>{const song=songOf(x.s);return h("span.mini"+(landing===x.r?".landing":""),{id:`mini-${u}-${x.r}`,title:`${song.n}, $${x.c}`},h("img",{src:show(song).c,alt:song.n}))}),!t.won[u].length&&h("span.small",{},"No songs yet")),
      h("span.small",{},p.online===false?"Left":u===lead?(sold?"Sold":"Highest bid"):out.includes(u)?"Out":t.won[u].length?plural(t.won[u].length,"song"):""))}))}
const disc=(cls,...k)=>h("div.disc"+cls,{"aria-hidden":"true"},h("i.grooves"),h("b",{},"?"),...k);

function facts(room,song,q){return h("div.sec-facts",{},h("span",{},`Song ${room.state.meta.round+1} of ${list(room.state.meta.qs).length}`),ui.bad&&h("span",{},TIERS[song.lv]),ui.bad&&show(song).y&&h("span",{},show(song).y))}
const SAY={ten:(w,k)=>`${k.by.join(" and ")} gave this show 10/10`,icon:()=>"An iconic one",rust:(w,k)=>k.by?.length?`${k.by.join(" and ")} can't stand this show`:"A hated one"};
const joke=(name,c,k,q)=>k.kind==="rust"&&c>=15?`${name} paid $${c} for that.`:c>=40?`${name} really wanted it. $${c}!`:q>=7&&c<=5?`${name} steals it for $${c}!`:`${name} gets it for $${c}`;

function playScreen(room,later){
  const s=room.state,{meta,players}=s,r=meta.round,qs=list(meta.qs),song=songOf(qs[r].s),a=show(song),lot=lotOf(meta,s.lots,r),t=tableOf(meta,s.lots),me=room.uid,inIt=t.order.includes(me),now=room.now(),here=t.order.filter(u=>players[u]?.online),host=room.isHost();
  if(qs[r+1])link(qs[r+1].s).catch(()=>{});
  const next=()=>{const more=r+1<qs.length&&Object.values(t.money).some(m=>m>0);return room.put(more?{"meta/round":r+1,"meta/roundAt":room.now()+M.drop}:{"meta/phase":"show","meta/roundAt":room.now()+2500}).catch(()=>{})};
  const redrawAt=at=>{const id=setInterval(()=>{if(room.now()>=at){clearInterval(id);room.redraw()}},60);later(id)};
  const shell=(cls,style,...k)=>h("section.block"+cls,tone(NIGHT),h("div.wrap.play.mix",{style},h("span.beam.left"),h("span.beam.right"),...k));

  if(!lot.sold){
    const n=lot.bids.length,wait=meta.roundAt-now,top=lot.uid,mine=top===me,out=lot.out.includes(me),cash=t.money[me]||0,open=()=>room.now()>=meta.roundAt,can=()=>inIt&&!mine&&!out&&cash>lot.c&&open();
    if(ui.dropped!==r){ui.dropped=r;ui.flown=ui.cracked=ui.shown=null;if(wait>1200){quiet("drop"+r);sfx.open()}}
    if(wait<=0)music(room,"bid"+r,qs[r].s,meta.roundAt);else redrawAt(meta.roundAt);
    if(ui.bids!==r+"-"+n){if(n&&ui.bids===r+"-"+(n-1)&&!mine)sfx.slot();ui.bids=r+"-"+n}
    const send=(m,f)=>room.put(m,f).catch(()=>{}),offers=[...new Set((n?[1,2,5,10].map(x=>lot.c+x):[1,3,5,10]).filter(x=>x<=cash))];if(cash>lot.c&&offers.length<4&&!offers.includes(cash))offers.push(cash);
    const bid=c=>{unlock();sfx.slot();send({[`lots/${r}/bids/${n}`]:{uid:me,c,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
    const buttons=offers.map(c=>h("button.mix-bid",{disabled:!can(),onclick:()=>bid(c)},c===cash?`All in, $${c}`:`$${c}`)),pass=h("button.mix-out",{disabled:!can(),onclick:()=>send({[`lots/${r}/out/${me}`]:true})},out?"You're out":"I'm out"),bar=h("i"),say=h("p.lead",{role:"status"},"");
    const over=()=>{const x=room.now(),left=rivals(lot,t.money,here);return x>=lot.ends||(!left.length&&(n?x>=lot.bids.at(-1).at+M.settle:x>=meta.roundAt+M.settle))};
    let sent=false;const tick=()=>{const x=room.now(),before=meta.roundAt-x,left=Math.max(0,lot.ends-x),len=n?M.next:M.first,text=before>0?"A sealed record. Listen closely.":!inIt?"You're watching this one":mine?"You have the highest bid":out?"You're out of this one":cash<=lot.c?"You can't go higher":n?`${players[top]?.name} has the highest bid`:"What's it worth to you?";
      if(say.textContent!==text)say.textContent=text;bar.style.width=before>0?"100%":100*left/len+"%";
      const c=Math.ceil(left/1000);if(before<=0&&left>0&&c<4&&ui.beep!==r+"-"+n+c){ui.beep=r+"-"+n+c;if(!mine)sfx.beep()}
      if(before<=0&&!sent&&over()&&(host||x>lot.ends+2000)){sent=true;send({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
    tick();later(setInterval(tick,80));
    const heat=Math.min(1,lot.c/40);
    return shell(top?".hot":"",`${top?color(s,top):"--c:#ffffff;--on:#121216"};--heat:${heat};--late:${Math.min(0,wait-M.drop)}ms;--t:${-(now%60000)}ms`,facts(room,song),
      h("div.mix-stage",{},disc(wait>0?".fall":".spin"),h("div.eq"+(wait>0?".still":""),{"aria-hidden":"true"},Array.from({length:22},(_,i)=>h("i",{style:`--n:${i*7%11}`})))),
      h("div.mix-price"+(n?".on":""),{},h("strong",{},n?`$${lot.c}`:"$0"),say),h("div.time",{},bar),
      ui.bad&&h("p.panel",{},"This clip won't play here, so you get its difficulty and year as a hint."),
      h("div.act",{},tapFor(room)||[buttons,inIt&&pass]),shelves(room,t,{lead:top,out:lot.out}))}

  // Sold: the music cuts, the record cracks, and the song comes out.
  const age=now-lot.sold.at,win=lot.uid,k=kindOf(song,players,win),name=players[win]?.name,q=quality(song),len=!win?M.none:k.kind?M.big:M.show,openAt=lot.sold.at+M.crack,end=openAt+len;
  if(host||now>end+2500){const id=setInterval(()=>{if(room.now()>=end+(room.isHost()?0:2500)){clearInterval(id);next()}},100);later(id)}else redrawAt(end+2600);
  if(age<M.crack){
    quiet("sold"+r);if(ui.cracked!==r){ui.cracked=r;sfx.gavel();setTimeout(()=>sfx.roll(),350)}redrawAt(openAt);
    return shell(win?".hot":"",`${win?color(s,win):"--c:#ffffff;--on:#121216"};--heat:1;--late:${-age}ms`,facts(room,song),h("div.mix-stage",{},disc(".crack",h("span.crackline"))),
      h("div.mix-price"+(win?".on":""),{},h("strong",{},win?`$${lot.c}`:"$0"),h("p.lead",{role:"status"},win?`Sold to ${name}`:"No bids. What was it?")),shelves(room,t,{lead:win,sold:true,landing:win?r:null}))}
  music(room,"out"+r,qs[r].s,meta.roundAt);
  if(ui.shown!==r){ui.shown=r;if(room.now()-openAt<1500){k.kind==="ten"?sfx.galaxy():k.kind==="rust"?sfx.gross():k.kind==="icon"?sfx.lucky():sfx.drum();if(win&&(k.kind==="icon"||k.kind==="ten")&&!calm())confetti()}}
  const flyAt=end-1500,landed=now>=flyAt+700;
  if(win&&!landed){const id=setInterval(()=>{if(room.now()<flyAt)return;clearInterval(id);if(ui.flown!==r){ui.flown=r;fly(win,r)}},50);later(id)}
  const late=`--late:${openAt-now}ms`;
  return shell((win?".hot":"")+(k.kind?".is-"+k.kind:""),`${win?color(s,win):"--c:#ffffff;--on:#121216"};--heat:1;${late};--art:${a.col||"#2347ff"}`,facts(room,song),
    h("div.mix-open."+(k.kind||"plain"),{},h("span.flash"),h("span.rays"),k.kind==="ten"&&cosmos(true),disc(".half.one"),disc(".half.two"),
      h("div.mix-cover",{id:"mix-cover"},pic(a,{src:a.l||a.c,lazy:false})),
      h("div.mix-info",{},k.kind&&h("p.mix-tag",{},SAY[k.kind](win,k)),h("h1",{},song.n),h("p.lead",{},song.by),h("p",{},`${a.t}${a.y?`, ${a.y}`:""}`),song.lb?.some(l=>k.kind!=="icon"||l!=="iconic")&&h("div.row",{},song.lb.filter(l=>k.kind!=="icon"||l!=="iconic").map(l=>h("span.lab."+l,{},LABELS[l]))),h("p.mix-said",{role:"status"},win?joke(name,lot.c,k,q):q>=7?"Nobody took it. Ouch.":"Nobody took it."))),
    h("div.act",{},tapFor(room)),shelves(room,t,{lead:win,sold:true,landing:win&&!landed?r:null}))}
// The cover flies from the stage into the winner's playlist.
function fly(u,r){
  const from=document.getElementById("mix-cover")?.querySelector("img"),mini=document.getElementById(`mini-${u}-${r}`);if(!mini)return;const land=()=>{mini.classList.remove("landing");mini.classList.add("landed");sfx.buy(6)};
  if(!from||calm())return land();const a=from.getBoundingClientRect(),b=mini.getBoundingClientRect(),c=from.cloneNode();c.className="flyer";c.style.cssText=`left:${a.left}px;top:${a.top+scrollY}px;width:${a.width}px;height:${a.height}px`;document.body.append(c);from.closest(".mix-cover").style.visibility="hidden";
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
  if(phase==="done")x["meta/final"]=scoreAll(s.meta,s.players,s.lots,ratings());return room.put(x).catch(()=>{})}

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
  const {meta}=room.state;if(ui.room!==room.code+meta.seed)for(const k of Object.keys(ui))delete ui[k];ui.room=room.code+meta.seed;
  if(meta.phase==="done")return doneScreen(room,x);armed.add(meta.seed);
  return meta.phase==="show"?showScreen(room,later):meta.phase==="vote"?voteScreen(room,later):playScreen(room,later)}
