// The songs quiz on screen: settings, clips, rounds, the showdown and rating the songs. The rules are in quiz.js.
import {mark} from "./heard.js";
import {keep,quiet} from "./bgm.js";
import {DB,block,h,num,paint,person,store,pic} from "./core.js";
import {createRoom,joinForm,seatColor,whoBar} from "./room.js";
import {list,ratingOf} from "./market.js";
import {sfx,clock} from "./sound.js";
import {carryOn,cue,hush,link,loop,pause,play,playing,relock,snip,twist,unlock,warm} from "./clips.js";
import {ASK,answer,blurry,bonus,cls,front,leadOf,look,shapes,times} from "./ask.js";
import {running,story} from "./wrapped.js";
import {playlistRoom} from "./playlist.js";
import {calm,confetti} from "./motion.js";
import {cosmos} from "./stage.js";
import {loadNames,searchBox} from "./search.js";
import {BASE,BID,CARDS,FULL,HINTS,KINDS,LABELS,OPEN,PASS,RULES,STEPS,TIERS,TOP,TWISTS,bidText,cfgOf,faceOf,fam,lotOf,moments,rightOf,scoreGame,sid,songOf,standings,stealOf,stepsOf,tenOf,thinkTime,timeOf,title,twisted,worth} from "./quiz.js";
import {copyShare,dayPanel,ranking,resultOf,saveDay,shareText} from "./songday.js";
import {saveResult} from "./results.js";
import {groupLabel,rate,rater,ratings,watchRatings} from "./taste.js";
import {songCard,textureOf} from "./songcard.js";
import {lobby,mixCfg} from "./lobby.js";
import {slipIn} from "./frame.js";
// Three loved songs whose shows are great at different things, for the picture next to the playlist draft
const adSongs=()=>{const l=[];for(const s of DB.songs.slice().sort((a,b)=>b.love-a.love)){if(!l.some(o=>textureOf(o.id)===textureOf(s.id)||o.id===s.id))l.push(s);if(l.length===3)break}return l};

const youtube=s=>h("a",{href:"https://www.youtube.com/results?search_query="+encodeURIComponent(`${s.n} ${s.by}`),target:"_blank",rel:"noopener"},"YouTube");
const ruleOn=m=>RULES[m.rule]?m.rule:"";

// Settings saved before there were new questions: somebody who had them all on gets the new ones too
const allKinds=c=>c?.kinds&&Object.keys(KINDS).every(k=>c.kinds.includes(k)||["one","duel","mean"].includes(k))?{...c,kinds:BASE.kinds}:c;

export function songsHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"song-code",maxlength:4,class:"letters",placeholder:"ABCD",autocomplete:"off"});
  const make=(solo,cfg)=>{unlock();const saved=allKinds(store.get("club-songs-cfg2",null)),first=store.get("club-songs-cfg",BASE),old=saved||(first.mode?first:{...first,kinds:BASE.kinds});createRoom("songs",{cfg:cfg||(solo&&old.mode?BASE:old.mode==="mix"?mixCfg():old)},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")};
  if(!DB.songs.length)return{fill(){},nodes:[block("green",h("h1",{},"Songs quiz"),h("p.lead",{},"No songs loaded yet. Run tools/songs.py to build the list."))]};
  const step=(t,d)=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d));
  const day=dayPanel(),bar=whoBar(()=>day.fill());
  return{fill:day.fill,nodes:[block("green",h("div.stack.center",{},bar,h("h1",{"data-in":""},"Songs quiz"),h("p.lead",{},`Everyone hears the same clip. Be the first to know it. ${num(DB.songs.length)} songs from shows your group has finished.`),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>make(false)},"Start a room"),h("button.go",{onclick:()=>make(true)},"Play alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();unlock();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"song-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    day.node,block("#14121f",h("div.g2.wide.mix-ad",{},h("div.stack",{},h("h2.title",{style:"margin:0"},"Playlist draft"),h("p.lead",{},"Every song comes in with its show's full art. Outbid your friends with your $100, then see whose playlist has the better songs. One great song can beat six ordinary ones."),h("p",{},"Iconic songs and your friends' favorites get an entrance before the bidding starts. How good a song really is comes out once it's sold. Rate the songs at the end: your group's ratings decide what they're worth next time."),h("div.row",{},h("button.go",{onclick:()=>make(false,mixCfg())},"Start a playlist draft"))),h("div.ad-fan",{"aria-hidden":"true"},adSongs().map((s,i)=>h("div",{style:`--i:${i-1}`},songCard({s:sid(s)},{lv:4})))))),
    block("pink",h("div.g3",{},step("Fourteen kinds of questions","Name the anime, the singer or the year. Guess who gave a song a 1. Then try it backwards, underwater or two songs at once."),step("Steal their favorites","Beat someone to a song from their own 10/10 show and take 200 extra points."),step("Rate every song","Give each song a 1 to 10 at the end. Your taste builds up on your Stats page."))),
    block("cream",h("p",{},"Clips are 30-second previews from Deezer and Apple Music. They pick the part of the song, so you may get the chorus rather than the start."))]};
}

export {hush};
addEventListener("club-sound",()=>{if(ui.msg==="tap"){ui.msg="";ui.owner?.redraw?.()}});
const ui={};
// ---- the house rule wheel
function wheel(room,later){
  const {meta}=room.state,names=Object.keys(RULES),over=meta.roundAt-leadOf(list(meta.qs)[0])*1000,end=over-3400,w=h("h1",{id:"wheel"},""),say=h("p.lead",{style:"min-height:3.2em"},"");let shown=-1;
  const land=()=>{if(w.dataset.set)return;w.dataset.set=1;w.textContent=RULES[meta.rule][0];w.classList.add("landed");say.textContent=RULES[meta.rule][1];if(ui.ruled!==meta.seed){ui.ruled=meta.seed;if(room.now()-end<900)sfx.ruled()}};
  (function step(){const x=calm()?1:1-(end-room.now())/2900;if(x>=1)return land();const n=Math.floor(20*(1-(1-Math.max(0,x))**1.9));
    if(n!==shown){shown=n;w.textContent=RULES[names[(names.indexOf(meta.rule)-20+n+names.length*9)%names.length]][0];w.isConnected&&w.animate([{transform:"translateY(-45%)",opacity:.15},{transform:"none",opacity:1}],{duration:110,easing:"ease-out"});sfx.tick(n/20)}
    requestAnimationFrame(()=>(w.isConnected||shown<1)&&step())})();
  const t=setInterval(()=>{if(room.now()>=over){clearInterval(t);room.redraw()}},100);later(t);
  return block("cobalt",h("div.stack.center.ruling",{},h("p.kick",{},"Tonight's house rule"),w,say))}

const armed=new Set(),shown=new Map(); // only a game that was played here gets the story

// Ratings by list players are kept for good. Guests' ratings stay in the room.
const opinion=(room,u,p,id)=>(p.list?ratings()[p.list]?.[id]:0)||p.rates?.[id]||0;
let watching=null;
// some: how many songs to show at first
function songList(room,played,some=99){
  const {meta,players}=room.state,me=room.me();watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null);
  const rounds=played||scoreGame(meta,players,room.state.answers,room.state.lots),qs=list(meta.qs),left=qs.filter(q=>!opinion(room,room.uid,me,q.s)).length;
  return block("cream",h("h2.title",{},"Rate the songs"),h("p.lead",{style:"margin-bottom:20px"},left?`${left} left. Skip any you like.`:me.list?"All rated. See your taste on your ":"All rated.",!left&&me.list&&h("a",{href:"#stats-"+me.list},"Stats page"),!left&&me.list&&"."),
    h("div.rate-list",{},(ui.allSongs===meta.seed?qs:qs.slice(0,some)).map((q,i)=>{const s=songOf(q.s),mine=opinion(room,room.uid,me,q.s),others=[...Object.entries(players).filter(([u])=>u!==room.uid).map(([u,p])=>[p.name,seatColor({uid:u,...p}),opinion(room,u,p,q.s)]),...DB.people.filter(p=>p.user!==me.list&&!Object.values(players).some(x=>x.list===p.user)).map(p=>[p.user,p.color,ratings()[p.user]?.[q.s]||0])].filter(x=>x[2]);
      const save=n=>{sfx.slot();if(me.list)rate(me.list,q.s,n);room.put({[`players/${room.uid}/rates/${q.s}`]:n}).catch(()=>{});room.redraw()},say=mine?groupLabel(q.s):"";
      return h("div.rate-row",{},pic(DB.anime[s.id]),h("div",{},h("h3",{},rounds[i]?.[room.uid]?.ok?h("span",{"aria-label":"You got it"},"✓ "):"",s.n),h("p.small.mute",{},`${s.by}. ${DB.anime[s.id].t}. `,youtube(s)),say&&h("p.small",{},h("b",{},say))),h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:e=>{const b=e.currentTarget;play(q.s,30).catch(()=>b.textContent="No clip")}},"Play"),rater(q.s,mine,others,save,s.n))})),ui.allSongs!==meta.seed&&qs.length>some&&h("p",{style:"margin-top:20px"},h("button.more-songs",{"data-quiet":"",onclick:()=>{ui.allSongs=meta.seed;room.redraw()}},`Show the other ${qs.length-some}`)))}

function ending(room,later,again){
  const s=room.state,{meta,players}=s,rounds=scoreGame(meta,players,s.answers,s.lots),table=standings(meta,players,s.answers,s.lots),qs=list(meta.qs),you=table.find(t=>t.uid===room.uid),top=table[0],tie=table[1]&&top.pts===table[1].pts,won=room.solo?you.right>=Math.ceil(qs.length*.6):top.uid===room.uid;
  if(!shown.has(meta.seed)){const old=!armed.has(meta.seed)&&!running(room);shown.set(meta.seed,{over:old,quiet:old})}
  const mine={day:meta.day,pts:you.pts,right:you.right,marks:rounds.map(r=>r[room.uid].ok?"1":"0").join("")};if(meta.day)saveDay(meta,mine);
  const show=shown.get(meta.seed);if(!show.over)return[story(room,later,heard=>{show.over=true;if(heard)show.quiet=true;room.redraw()})];
  if(!show.cheered){show.cheered=true;hush(show.quiet?1.2:0);if(!show.quiet)setTimeout(()=>{won?(sfx.win(),confetti()):sfx.lose()},250)}
  if(meta.day){const r=resultOf(meta);ui.redraw=()=>document.querySelector(".rate-list")&&room.redraw();
    return[block(r.first||won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},r.head),h("div",{},h("div.big",{},num(you.pts)),h("p.kick",{},`points, with ${you.right} of ${qs.length} right`))),
        h("div",{style:"max-width:640px;margin:28px auto 0;display:grid;gap:16px"},track(room,rounds),h("div.row.center",{},copyShare(shareText(mine,r.place)),h("a.btn",{href:"#songs"},"Back to the songs quiz")))),
      block("pink",h("h2.title",{},"Today's ranking"),h("div",{style:"max-width:640px"},ranking(meta.day,meta.mine))),songList(room)]}
  ui.redraw=()=>document.querySelector(".rate-list")&&room.redraw();
  const best=moments(meta,players,s.answers,s.lots);
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},room.solo?(won?"You got them!":"So close"):tie?"It's a tie":`${top.p.name} takes it`),h("div",{},h("div.big",{},num((room.solo?you:top).pts)),h("p.kick",{},room.solo?`points, with ${you.right} of ${qs.length} right`:"points"))),
      h("div",{style:"max-width:640px;margin:28px auto 0;display:grid;gap:16px"},track(room,rounds),!room.solo&&h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,` · ${t.right} right`),h("b",{},num(t.pts))))),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    best.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},best.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),songList(room)]}

// One dot per song with your own result. The current one stays blank until the reveal.
const track=(room,rounds,label)=>h("div.track",{},list(room.state.meta.qs).map((_,i)=>{const x=rounds[i]?.[room.uid];return x?.near?h("i.near",{role:"img","aria-label":`Song ${i+1} half right`},"½"):x?.sat?h("i.sat",{role:"img","aria-label":`Song ${i+1}, ${x.pts>0?"shared points":"no points"}`},x.pts>0?"+":"–"):x?h("i"+(x.ok?".yes":".no"),{role:"img","aria-label":`Song ${i+1} ${x.ok?"right":"wrong"}`},x.ok?"✓":"✗"):h("i"+(i===room.state.meta.round?".now":""),{role:"img","aria-label":`Song ${i+1}`})}),label&&h("b",{},label));

// Bidding on how little you need to hear. Pick a twist, then tap the seconds: that's the bid. The one worth the most points answers alone, for or against those points.
function bidding(room,later,{q,song,show,lot,rounds,table,here,rule,cfg}){
  const {meta,players}=room.state,r=meta.round,me=room.uid,n=lot.bids.length,mine=lot.uid===me,gone=lot.out.includes(me),rest=here.filter(p=>p.uid!==lot.uid&&!lot.out.includes(p.uid)),over=()=>(lot.uid?!rest.length||lot.v>=TOP:!rest.length)||room.now()>=lot.ends,times2=q.c&&q.c!=="glitch"?q.x:1,pays=v=>num(Math.round(v*times2/10)*10);
  const put=(m,fresh)=>room.put(m,fresh).catch(()=>{}),bid=k=>{unlock();sfx.slot();put({[`lots/${r}/bids/${n}`]:{uid:me,c:worth(k,ui.tw),n:k,w:ui.tw,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
  const off=()=>room.now()<meta.roundAt||mine||gone,low=k=>worth(k,ui.tw)<=lot.v;
  if(ui.heard!==r+"-"+n){if(n&&ui.heard?.startsWith(r+"-")&&!mine)sfx.slot();ui.heard=r+"-"+n}
  // Every step keeps its place, so nothing moves under a finger while others bid
  const buttons=STEPS.map(k=>h("button.sec-bid",{disabled:off()||low(k),"aria-label":`${bidText(k,ui.tw)}, ${pays(worth(k,ui.tw))} points`,onclick:()=>bid(k)},h("b",{},String(k).replace(/^0/,"")+"s"),h("span",{},pays(worth(k,ui.tw))))),pass=h("button.sec-out",{disabled:off(),onclick:()=>put({[`lots/${r}/out/${me}`]:true})},gone?"You're out":"I'm out"),bar=h("i",{style:"width:100%"}),say=h("p.lead",{role:"status"},"");
  const kinds=h("div.sec-twists",{role:"group","aria-label":"Twist"},Object.entries(TWISTS).map(([k,[t,x]])=>h("button",{"data-quiet":"","aria-pressed":String(ui.tw===k),disabled:mine||gone,onclick:()=>{sfx.tap();ui.tw=k;room.redraw()}},h("b",{},t),h("span",{},k?`x${x} points`:"x1"))));
  let sent=false;const tick=()=>{const now=room.now(),wait=meta.roundAt-now,left=Math.max(0,lot.ends-now),len=lot.uid?BID.next:BID.first;
    if(wait>0){const c=Math.ceil(wait/1000);say.textContent=`Bidding opens in ${c}`}else{const t=lot.uid?(mine?"It's yours, unless someone goes further.":gone?`${players[lot.uid]?.name} has it`:`${players[lot.uid]?.name} has it. Go further?`):"How little do you need to hear?";if(say.textContent!==t)say.textContent=t;if(!off()){buttons.forEach((b,i)=>b.disabled=low(STEPS[i]));pass.disabled=false}}
    bar.style.width=wait>0?"100%":100*left/len+"%";if(wait<=0&&!mine&&!gone)clock(r+"b"+n,left,len);
    // The host closes the bidding. If they're gone, someone else does it a moment later.
    if(wait<=0&&!sent&&over()&&(room.isHost()||now>lot.ends+2000)){sent=true;put({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
  tick();later(setInterval(tick,100));
  return[h("section.block.q-bids"+cls(q),look(q),shapes(),times(q),h("div.wrap.play",{},track(room,rounds,rule&&RULES[rule][0]),
    h("div.panel.sec",{},h("p.kick",{},`Song ${r+1} of ${list(meta.qs).length}`),cfg.hints==="easy"&&h("div.sec-facts",{},h("span",{},TIERS[song.lv]),show.y&&h("span",{},show.y)),
      h("div.sec-now"+(lot.uid?"":".empty")+(lot.w?".tw-"+lot.w:""),{style:lot.uid?paint(seatColor({uid:lot.uid,...players[lot.uid]})):null},h("strong",{},lot.uid?String(lot.secs).replace(/^0/,""):"?"),h("span",{},lot.uid?`${lot.secs===1?"second":"seconds"}${lot.w?", "+TWISTS[lot.w][2]:""}`:"no bids yet"),lot.uid&&h("span.sec-v",{},`${pays(lot.v)} points`)),say),
    h("div.time",{},bar),kinds,h("div.sec-bids",{},buttons),h("div.act",{},pass),h("p.small.center",{},"Get it right and you take the points. Miss, and you lose them, and the others get to steal."),
    h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",t.uid===lot.uid?" · best bid":lot.out.includes(t.uid)?" · out":""),h("b",{},num(t.pts)))))))]}

export function songRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),host=room.isHost(),players=room.players(),here=players.filter(p=>p.online),cfg=cfgOf(meta);
  if(ui.room!==room.code+meta.seed)Object.assign(ui,{room:room.code+meta.seed,round:-1,step:0,played:false,msg:"",bad:false,redraw:null});
  const green=(...k)=>{const b=block("green",...k);b.onclick=unlock;return b},watch=()=>watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null);
  if(meta.phase==="lobby"||meta.phase==="rules"){keep();later(setInterval(keep,500))}else quiet(.6); // gone before the first song
  const joining=slipIn(room);if(joining)return green(h("h1",{},"Songs quiz"),h("p.lead",{},`Joining as ${joining}…`));
  if(!me)return green(h("div.g2.wide",{},h("div",{},h("h1",{},room.solo?"Play alone":"Songs quiz"),h("p.lead",{},room.solo?"Get 60% right to win.":`${here.length} in the room`)),joinForm(room,{guestText:"No list here? Join as a guest and tick the shows you know."})));
  if(meta.phase==="lobby"){
    const known=new Set(String(me.knows||"").split(",").filter(Boolean).map(Number)),shows=[...new Set(DB.songs.map(fam))].sort((a,b)=>DB.anime[b].p-DB.anime[a].p).slice(0,120);
    return[lobby(room,later,{watch}),
      !me.list&&block("yellow",h("h2.title",{},"Which of these do you know?"),h("div.known",{"data-keep":"known"},shows.map(f=>h("label",{},h("input",{type:"checkbox",checked:known.has(f),onchange:e=>{e.target.checked?known.add(f):known.delete(f);room.put({[`players/${room.uid}/knows`]:[...known].join(",")})}}),title(f)))))];
  }
  if(meta.phase==="ready")return green(h("div.stack.center",{},h("h1",{},"Today's 10 songs"),h("p.lead",{},"One try, 15 seconds for each song. The faster you answer, the more you score."),h("p",{},"Take a break between songs if you like. During a song, the clock keeps running even if you leave."),
    h("button.go",{onclick:()=>{unlock();room.put({"meta/phase":"play","meta/roundAt":room.now()+leadOf(list(meta.qs)[0])*1000})}},"Start")));
  const qs=list(meta.qs);
  if(cfg.mode==="bid"&&qs[0]?.v==null)return block("yellow",h("h1",{},"Bid on seconds changed"),h("p.lead",{},"This game was started before the update, so it can't go on. A new one can."),h("p",{style:"margin-top:20px"},h("a.btn",{href:"#songs"},"Back to the songs quiz")));
  if(qs.some(q=>!songOf(q.s)||q.s2&&!songOf(q.s2)||cfg.mode!=="mix"&&!ASK[q.q]))return block("yellow",h("h1",{},"The site was updated"),h("p.lead",{},"Refresh to get the newest songs and rejoin this game."),h("p",{style:"margin-top:20px"},h("button.go",{onclick:()=>location.reload()},"Refresh")));
  if(meta.phase==="done")saveResult(room);
  if(cfg.mode==="mix")return playlistRoom(room,later,{songList:()=>songList(room,[],6),again:async()=>{const c=await createRoom("songs",{cfg},room.solo);room.put({"meta/next":c})},onRated:f=>ui.redraw=f,watch});
  if(meta.phase==="done")return ending(room,later,async()=>{const c=await createRoom("songs",{cfg},room.solo);if(!room.solo)room.put({"meta/next":c})});
  armed.add(meta.seed);
  const r=meta.round,rule=ruleOn(meta);if(r===0&&rule&&!meta.reveal&&room.now()<meta.roundAt-leadOf(list(meta.qs)[0])*1000)return wheel(room,later);
  const extra=!meta.reveal&&bonus(room,qs[r],later);if(extra){if(ui.warm!==r){ui.warm=r;hush(.4);link(qs[r].s).catch(()=>{})}return extra}
  const bid=cfg.mode==="bid",lot=bid&&lotOf(meta,s.lots,r);
  const q=qs[r],song=songOf(q.s),show=DB.anime[song.id],mine=s.answers?.[r]?.[room.uid],reveal=meta.reveal,typing=bid&&!HINTS[cfg.hints][2],
    miss=bid&&!reveal&&stealOf(cfg,q,lot,s.answers?.[r]),thief=!!miss&&room.now()>=miss.from,steps=bid?[thief?miss.secs:lot.secs||BID.open]:stepsOf(cfg,rule,q),limit=bid?thinkTime(cfg,steps[0]):timeOf(cfg,rule,q),at=thief?miss.at:bid?lot.at:meta.roundAt,sits=!!q.u&&me.list===q.u,mayAnswer=u=>q.u?s.players[u]?.list!==q.u:!bid||!lot.uid||(thief?lot.uid!==u:lot.uid===u),rounds=scoreGame(meta,s.players,s.answers,s.lots),table=standings(meta,s.players,s.answers,s.lots),you=table.find(x=>x.uid===room.uid),got=reveal&&rounds[r][room.uid],tens=tenOf(Object.values(s.players),song.id);
  if(ui.round!==r){Object.assign(ui,{round:r,step:0,played:false,msg:"",bad:false,advance:false,beep:0,turned:reveal?1:0,song:-1,quiet:false,ins:new Set(),two:new Set(),other:false,tw:"",typed:"",thief:false});hush();if(typing)loadNames();(bid||twisted(q)?warm(bid?{s:q.s}:q):cue(q.s)).catch(()=>{ui.bad=true;room.redraw()});if(qs[r+1])for(const i of[qs[r+1].s,qs[r+1].s2])i&&link(i).catch(()=>{});
    for(const u of [show.l||show.c,show.b,...(q.q==="char"?list(q.o).map(k=>faceOf(k).pic):[])])if(u)new Image().src=u}
  if(bid&&!lot.sold&&!reveal)return bidding(room,later,{q,song,show,lot,rounds,table,here,rule,cfg});
  if(thief&&ui.thief!==r){Object.assign(ui,{thief:r,played:false,beep:0,msg:"",typed:"",advance:false});hush(.2);if(room.now()<miss.from+1500)sfx.wrong()}
  if(bid&&!reveal&&ui.gavel!==r){ui.gavel=r;if(room.now()<at-BID.lead+900)sfx.gavel()}
  if(reveal)mark(meta.seed,[q.s,q.s2]);
  if(reveal&&!ui.turned){ui.turned=Date.now();if(cfg.clip!==FULL||bid||twisted(q)||!playing())hush();sfx.flip();setTimeout(()=>got.why.some(w=>w[0].startsWith("Stolen"))?sfx.steal():got.ok?(tens.length?sfx.sign(0):sfx.right(got.run)):got.near?sfx.go():sfx.wrong(),260);if(q.c==="glitch")setTimeout(()=>sfx.rolled(q.x),900)}
  ui.owner=room;const start=()=>(bid?snip(q,steps[0],thief?"":lot.w).catch(e=>{if(e.name==="AbortError"||e.name==="NotAllowedError"||lot.w&&!thief)throw e;return play(q.s,steps[0])}):twisted(q)?twist(q,steps[ui.step]):play(q.s,steps[ui.step])).then(()=>{ui.msg="";ui.bad=false},e=>{if(e.name==="AbortError")return;e.name==="NotAllowedError"?ui.msg="tap":ui.bad=true;room.redraw()});
  // The song keeps playing once it's out, until the next one
  const sing=(up=.5)=>loop(ui.other&&q.s2||q.s,{up}).then(()=>{if(ui.msg==="tap"){ui.msg="";room.redraw()}},e=>{if(e.name==="NotAllowedError"){ui.msg="tap";room.redraw()}else if(e.name!=="AbortError"){ui.bad=true;room.redraw()}});
  if(reveal&&ui.song!==r){ui.song=r;const here=location.hash;if(playing()&&!bid&&!twisted(q))carryOn();else setTimeout(()=>ui.round===r&&ui.song===r&&location.hash===here&&room.state.meta.phase==="play"&&sing(),ui.turned===1?0:1000)}
  // Once the time is up a bid counts as missed, so a late answer can't change that
  const reply=o=>bid&&room.now()>at+limit*1000+300?0:room.put({[`answers/${r}/${room.uid}`]:{o,t:Math.max(0,Math.round((room.now()-at)/10)/100),k:ui.step}},[`answers/${r}/${room.uid}`]).catch(()=>{});
  const count=h("div.q-count",{"aria-live":"polite"}),bar=h("i",{style:"width:100%"}),all=here.length>0&&(bid&&lot.uid&&!thief?!miss&&!!s.answers?.[r]?.[lot.uid]||!!miss&&here.every(p=>p.uid===lot.uid)&&room.now()>miss.from:here.filter(p=>mayAnswer(p.uid)).every(p=>s.answers?.[r]?.[p.uid])||thief&&here.some(p=>p.uid!==lot.uid&&rightOf(q,s.answers?.[r]?.[p.uid]?.o))),can=mayAnswer(room.uid),boss=bid&&s.players[lot.uid],worthNow=bid?Math.round(lot.v*(q.c&&q.c!=="glitch"?q.x:1)/10)*10:0,opts=list(q.o),people=["who","gave","one"].includes(q.q),duel=q.q==="duel",two=q.q==="two",text=o=>q.q==="mean"?o.toFixed(1):people||q.q==="year"||q.q==="title"||q.q==="artist"?o:title(o),isRight=i=>two?!!(q.a&1<<i):i===q.a,isMine=i=>!!mine&&(two?!!(mine.o&1<<i):mine.o===i);
  const buttons=opts.map((o,i)=>h("button"+(reveal?(isRight(i)?".good":isMine(i)?".bad":".dim"):isMine(i)?".mine":""),{disabled:!!mine||reveal||!can||room.now()<at,"aria-pressed":two&&!reveal?String(isMine(i)||ui.two.has(i)):null,"aria-label":q.q==="char"&&!reveal?`Face ${i+1}`:null,onclick:e=>{unlock();if(!two)return reply(i);
      ui.two.has(i)?ui.two.delete(i):ui.two.add(i);sfx.tap();e.currentTarget.setAttribute("aria-pressed",String(ui.two.has(i)));if(ui.two.size===2)reply([...ui.two].reduce((s,x)=>s|1<<x,0))}},
    q.q==="char"?[h("img",{src:faceOf(o).pic,alt:""}),reveal&&h("span",{},faceOf(o).n)]:duel?h("span.duo",{},h("img",{src:DB.anime[songOf(o).id].c,alt:""}),h("span",{},songOf(o).n,h("small",{},DB.anime[songOf(o).id].t)),reveal&&h("b",{},q.r[i])):people?h("span",{style:paint(person(o)?.color)},h("span.dot"),o):h("span",{},String(text(o))),reveal&&(isRight(i)?h("b",{},"✓"):isMine(i)&&h("b",{},"✗"))));
  const box=typing&&!reveal&&can&&!mine?searchBox(ui,f=>reply(f),room.now()<at):null,said=typing&&reveal?players.filter(p=>s.answers?.[r]?.[p.uid]?.o>0):[];
  const tick=()=>{const t=(room.now()-at)/1000,n=Math.ceil(-t);
    if(!reveal){if(t<0){count.textContent=n;count.classList.add("wait");if(n<4&&ui.beep!==n){ui.beep=n;sfx.beep()}}else{if(!ui.played){ui.played=true;start();if(!mine&&can){buttons.forEach(b=>b.disabled=false);box?.open()}}const say=mine&&can?"Locked in":can?"Go!":sits?"Sit this one out":thief?"They can steal it":`${boss.name}'s turn`;count.classList.remove("wait");if(count.textContent!==say)count.textContent=say}
      bar.style.width=Math.min(100,Math.max(0,100-t/limit*100))+"%";if(t>=0&&can&&!mine)clock(r+"q"+!!thief,(limit-t)*1000,limit*1000,.6); // softer, the song is playing
      if(miss&&!thief&&room.now()>=miss.from&&here.some(p=>p.uid!==lot.uid))return room.redraw();
      if(bid&&t>limit&&!mine)buttons.forEach(b=>b.disabled=true);
      if(host&&!ui.advance&&(all||t>limit&&(!bid||!lot.uid||thief||room.now()>lot.at+limit*1000+BID.late+800))){ui.advance=true;setTimeout(()=>room.put({"meta/reveal":true}).catch(()=>ui.advance=false),all?500:0)}}};
  if(reveal)ui.advance=false;
  tick();if(!reveal)later(setInterval(tick,100));
  const second=q.s2&&songOf(q.s2),marks=song.lb?.length?song.lb:[],scores=DB.people.map(p=>[p,ratingOf(p.user,song.id)]).filter(x=>x[1]);
  const top=reveal?answer({q,late:Math.max(-9e5,ui.turned-Date.now()),art:show.col,banner:show.b,cover:pic(show,{src:show.l||show.c,lazy:false}),kids:[tens.length>0&&cosmos(true),
      h("div.pts",{role:"status"},got.ok||got.pts?`${got.pts>0?"+":""}${num(got.pts)}${got.near?", half right":""}`:got.late?"Right, but too late":got.sat?sits?"You sat this one out":(x=>x?`${x.name} got it`:"Nobody got it")(players.find(p=>rounds[r][p.uid]?.ok)):mine?"Not this time":"Too slow"),h("h2",{},song.n),h("p.kick",{},song.by),h("p",{},`${show.t}${show.y?`, ${show.y}`:""}`),second&&h("p.and",{},h("b",{},second.n),` by ${second.by}, from ${DB.anime[second.id].t}`),q.q==="speed"&&h("p.small",{},`That was ${q.v} times the speed.`),
      h("div.row",{},tens.length>0&&h("span.lab.ten",{},`${tens.join(" and ")}'s 10/10`),marks.map(l=>h("span.lab."+l,{},LABELS[l]))),song.why&&h("p.small",{},song.why+"."),(people||q.q==="mean")&&h("div.row",{},(q.r?DB.people.filter(p=>q.r[p.user]).map(p=>[p,q.r[p.user]]):scores).map(([p,n])=>h("span.by",{},h("span.dot",{style:paint(p.color)}),`${p.user} ${n}`))),(got.why.length>1||got.sat&&sits&&got.pts>0)&&h("p.small",{},got.why.map(([w,n])=>`${w} ${n>0?"+":""}${num(n)}`).join(", "))]})
    :front({q,count,kick:q.q==="title"||q.q==="artist"?`From ${show.t}`:q.q==="who"?"Who rated this show highest?":duel?`Playing ${song.n} by ${song.by}`:ASK[q.q][3]||`Song ${r+1} of ${qs.length}`,cover:q.q==="blur"&&blurry(show.l||show.c,()=>(room.now()-at)/1000/15),note:bid&&(thief?`${boss?.name} missed it! ${room.uid===lot.uid?"The others":"You"} get ${steps[0]} seconds, and the first right answer takes ${num(worthNow)} points`:lot.uid?`${boss?.name} has ${bidText(lot.secs,lot.w)} for ${num(worthNow)} points`:`Nobody bid, so everyone answers for ${OPEN} points`),
      ins:room.solo?[]:players.filter(p=>s.answers?.[r]?.[p.uid]),fresh:u=>!ui.ins.has(u)&&ui.ins.add(u)});
  const row=[rule&&RULES[rule][0],you?.run>1&&`${you.run} in a row`].filter(Boolean).join(" · ");
  const clue=q.q==="title"?`by ${song.by}`:q.q==="artist"?`called "${song.n}"`:second?`"${song.n}" by ${song.by} and "${second.n}" by ${second.by}`:`"${song.n}" by ${song.by}`;
  return[h("section.block"+cls(q)+(reveal?".turned":typing?".typing":""),look(q),h("div.wrap.ask-top",{},track(room,rounds,row)),top,h("div.wrap.play",{},!reveal&&h("div.time",{},bar),
      ui.bad&&!reveal&&h("p.panel",{},`This clip won't play here, so here's a hint: ${second?"they're":"it's"} ${clue}.`),
      typing?(box||said.length>0&&h("div.said",{},said.map(p=>h("span"+(rightOf(q,s.answers[r][p.uid].o)?".good":""),{},h("b",{},p.name),` said ${title(s.answers[r][p.uid].o)}`)))):h("div.opts"+(opts.length>4?".many":"")+(people?".three":q.q==="char"?".faces":q.q==="year"||q.q==="mean"?".years":""),{},buttons),
      h("div.act",{},ui.msg==="tap"&&h("button.go",{onclick:()=>{relock();reveal?sing(0):start().then(()=>room.redraw())}},"Tap to turn on sound"),
        thief&&can&&!mine&&h("button",{"data-quiet":"",onclick:()=>reply(PASS)},"Don't risk it"),
        !reveal&&!mine&&!bid&&ui.msg!=="tap"&&steps[0]!==FULL&&[can&&h("button",{"data-quiet":"",onclick:start},`Replay ${steps[ui.step]}s`),can&&steps[ui.step+1]&&h("button",{"data-quiet":"",onclick:()=>{ui.step++;start();room.redraw()}},`Hear ${steps[ui.step+1]}s for 200 fewer points`)],
        !reveal&&(mine||!can)&&h("p.kick",{},room.solo?"":can?bid&&lot.uid&&!thief?"":"Waiting for the others":sits?"This one's about you, so you get what the others make on average.":thief?"The first right answer takes the points you just lost.":`If ${boss?.name} misses, you can steal the points.`),
        reveal&&!ui.bad&&ui.msg!=="tap"&&h("button",{"data-quiet":"",style:"min-height:54px;min-width:104px",onclick:e=>{ui.quiet=pause();e.currentTarget.textContent=ui.quiet?"Play":"Pause"}},ui.quiet?"Play":"Pause"),
        reveal&&second&&!ui.bad&&ui.msg!=="tap"&&h("button",{"data-quiet":"",style:"min-height:54px",onclick:()=>{ui.other=!ui.other;ui.quiet=false;sing();room.redraw()}},"Play the other one"),
        reveal&&(host?h("button.go",{onclick:()=>r+1<qs.length?room.put({"meta/round":r+1,"meta/reveal":false,"meta/roundAt":room.now()+leadOf(qs[r+1])*1000}):room.put({"meta/phase":"done","meta/recap":{i:0,at:room.now()}})},r+1<qs.length?"Next song":"See results"):h("p.kick",{},"The host starts the next song."))),
      !room.solo&&h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",s.answers?.[r]?.[t.uid]&&!reveal?" ✓":"",reveal&&rounds[r][t.uid].pts?` ${rounds[r][t.uid].pts>0?"+":""}${num(rounds[r][t.uid].pts)}`:""),h("b",{},num(t.pts)))))))];
}
