// The songs quiz on screen: settings, clips, rounds, the showdown and rating the songs. The rules are in quiz.js.
import {DB,block,h,num,paint,person,store,tone,pic} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {list,ratingOf} from "./market.js";
import {sfx} from "./sound.js";
import {carryOn,cue,hush,link,loop,pause,play,playing,relock,twist,unlock,warm} from "./clips.js";
import {ASK,LEAD,answer,askOf,blurry,bonus,cls,front,leadOf,look,shapes,times} from "./ask.js";
import {running,story} from "./wrapped.js";
import {playlistRoom,startPlaylist} from "./playlist.js";
import {calm,confetti} from "./motion.js";
import {cosmos} from "./stage.js";
import {BASE,BID,CLIPS,FULL,FILTERS,GROUPS,GRUDGE,KINDS,LABELS,MIXES,MIX_SETS,PRESETS,ROUNDS,RULES,TIERS,TIMES,WHO,buildRounds,cfgOf,faceOf,fam,lotOf,moments,poolOf,rulesFor,scoreGame,showsIn,sid,songOf,standings,stepsOf,tenOf,timeOf,title,twisted,worth} from "./quiz.js";
import {copyShare,dayPanel,ranking,resultOf,saveDay,shareText} from "./songday.js";
import {groupLabel,rate,rater,ratings,watchRatings} from "./taste.js";
import {songCard} from "./songcard.js";
import {specOf} from "./spec.js";
// Three loved songs whose shows are great at different things, for the picture next to the playlist draft
const adSongs=()=>{const l=[];for(const s of DB.songs.slice().sort((a,b)=>b.love-a.love)){const x=specOf(s.id);if(x.level===4&&!l.some(o=>specOf(o.id).k===x.k||o.id===s.id))l.push(s);if(l.length===3)break}return l};

const WHEEL=6.5; // seconds: the house rule wheel before the first song
const youtube=s=>h("a",{href:"https://www.youtube.com/results?search_query="+encodeURIComponent(`${s.n} ${s.by}`),target:"_blank",rel:"noopener"},"YouTube");
const ruleOn=m=>RULES[m.rule]?m.rule:"";

const mixCfg=()=>({...BASE,...PRESETS.mix[2],...store.get("club-mix-cfg",{})}); // the playlist draft remembers its own settings
export function songsHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"song-code",maxlength:4,class:"letters",placeholder:"ABCD",autocomplete:"off"});
  const make=(solo,cfg)=>{unlock();const saved=store.get("club-songs-cfg2",null),first=store.get("club-songs-cfg",BASE),old=saved||(first.mode?first:{...first,kinds:BASE.kinds});createRoom("songs",{cfg:cfg||(solo&&old.mode?BASE:old.mode==="mix"?mixCfg():old)},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")};
  if(!DB.songs.length)return{fill(){},nodes:[block("green",h("h1",{},"Songs quiz"),h("p.lead",{},"No songs loaded yet. Run tools/songs.py to build the list."))]};
  const step=(t,d)=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d));
  const day=dayPanel();
  return{fill:day.fill,nodes:[block("green",h("div.stack.center",{},h("h1",{"data-in":""},"Songs quiz"),h("p.lead",{},`Everyone hears the same clip. Be the first to know it. ${num(DB.songs.length)} songs from shows your group has finished.`),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>make(false)},"Start a room"),h("button.go",{onclick:()=>make(true)},"Play alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();unlock();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"song-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    day.node,block("#14121f",h("div.g2.wide.mix-ad",{},h("div.stack",{},h("h2.title",{style:"margin:0"},"Playlist draft"),h("p.lead",{},"Every song comes in with its show's full art. Outbid your friends with your $100, then put your playlist up against theirs, song by song."),h("p",{},"Iconic songs and your friends' favorites get an entrance before the bidding starts. At the end you put your songs in order for the face-off. With three or more players, the room picks the best playlist."),h("div.row",{},h("button.go",{onclick:()=>make(false,mixCfg())},"Start a playlist draft"))),h("div.ad-fan",{"aria-hidden":"true"},adSongs().map((s,i)=>h("div",{style:`--i:${i-1}`},songCard({s:sid(s)})))))),
    block("pink",h("div.g3",{},step("Eleven kinds of questions","Name the anime, the singer or the year. Spot the character. Then try it backwards, underwater or two songs at once."),step("Steal their favorites","Beat someone to a song from their own 10/10 show and take 200 extra points."),step("Rate every song","Give each song a 1 to 10 at the end. Your taste builds up on your Stats page."))),
    block("cream",h("p",{},"Clips are 30-second previews from Deezer and Apple Music. They pick the part of the song, so you may get the chorus rather than the start."))]};
}

export {hush};
const ui={};
// ---- settings
const YEARS=[1980,1990,2000,2005,2010,2015,2020,2024];
const GENRE_LIST=["Action","Adventure","Comedy","Drama","Fantasy","Horror","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Suspense","Ecchi"];
const sentence=(c,rule)=>[c.mode==="bid"&&"Bid on seconds",c.mode==="mix"&&`Playlist draft, ${c.each} songs for each player`,c.mode==="mix"&&MIX_SETS.slice(1).filter(([k])=>c[k]!==BASE[k]).map(([k,t,l])=>`${t.toLowerCase()}: ${String(l.find(x=>x[0]===c[k])?.[1]).toLowerCase()}`).join(", "),c.tiers.map(t=>TIERS[t]).join(", "),c.mode!=="mix"&&`${c.rounds} songs`,!c.mode&&c.kinds.length<6&&c.kinds.map(k=>KINDS[k]).join(", "),!c.mode&&(c.clip===FULL?"full clips":`${c.clip}-second clips`),!c.mode&&c.clip!==FULL&&`${c.time} seconds to answer`,c.labels.length&&c.labels.map(l=>FILTERS[l]).join(", "),c.genres.length&&c.genres.join(", "),(c.from||c.to)&&`${c.from||"any year"} to ${c.to||"now"}`,rule==="wheel"?"a random house rule":RULES[rule]&&RULES[rule][0]].filter(Boolean).join(" · ");
function settings(room,players){
  const cfg=cfgOf(room.state.meta),save=x=>{const next={...cfg,...x};store.set("club-songs-cfg2",next);if(next.mode==="mix")store.set("club-mix-cfg",next);room.put({"meta/cfg":next})},flip=(l,x)=>l.includes(x)?l.filter(y=>y!==x):[...l,x],same=p=>JSON.stringify({...BASE,...p})===JSON.stringify(Object.fromEntries(Object.keys(BASE).map(k=>[k,cfg[k]])));
  const chips=(name,all,on,pick)=>h("div.set",{},h("h3",{},name),h("div.chips-set",{role:"group","aria-label":name},all.map(([k,t])=>h("button",{"aria-pressed":String(on(k)),onclick:()=>pick(k)},t)))),pickOne=(k,all)=>[all,x=>cfg[k]===x,x=>save({[k]:x})];
  const year=(k,t)=>h("label",{},t,h("select",{id:"year-"+k,onchange:e=>save({[k]:+e.target.value})},h("option",{value:0},k==="from"?"Any":"Now"),YEARS.map(y=>h("option",{value:y,selected:cfg[k]===y},y))));
  if(cfg.mode==="mix")watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null); // the draft needs everyone's ratings when it starts
  const mix=cfg.mode==="mix",bid=!!cfg.mode,alone=bid&&players.length<2,need=mix?cfg.each*players.length+players.length:cfg.rounds,rulesHere=[...rulesFor(players,cfg)];
  const d=h("details.custom",{open:!!ui.custom,ontoggle:e=>ui.custom=e.target.open},h("summary",{},"Customize"),h("div.sets",{},
    chips("How hard to recognize",[1,2,3,4].map(k=>[k,TIERS[k]]),k=>cfg.tiers.includes(k),k=>{const t=flip(cfg.tiers,k).sort();t.length&&save({tiers:t})}),
    !room.solo&&chips("Who has seen the show",Object.entries(WHO),...pickOne("who").slice(1)),
    chips("Only songs that are",Object.entries(FILTERS).filter(([k])=>k===GRUDGE||DB.songs.some(s=>s.lb?.includes(k))),k=>cfg.labels.includes(k),k=>save({labels:flip(cfg.labels,k)})),
    chips("Only from these genres",GENRE_LIST.map(g=>[g,g]),k=>cfg.genres.includes(k),k=>save({genres:flip(cfg.genres,k)})),
    h("div.set",{},h("h3",{},"Years"),h("div.row",{},year("from","From"),year("to","To"))),
    mix&&MIX_SETS.map(([k,t,l])=>chips(t,l,...pickOne(k).slice(1))),
    !mix&&h("div.set.kinds",{},h("h3",{},"Questions"),Object.entries(GROUPS).slice(0,bid?1:9).map(([name,l])=>h("div",{},h("p.small",{},name),h("div.chips-set",{role:"group","aria-label":name},l.map(k=>h("button",{"aria-pressed":String(cfg.kinds.includes(k)),onclick:()=>{const t=flip(cfg.kinds,k);t.length&&save({kinds:t})}},KINDS[k])))))),
    !mix&&chips("Songs",ROUNDS.map(n=>[n,n]),...pickOne("rounds").slice(1)),!bid&&chips("Clip length",CLIPS.map(n=>[n,n===FULL?"Full clip":`${n}s`]),...pickOne("clip").slice(1)),!bid&&cfg.clip===FULL&&h("p.small",{},"All 30 seconds play straight through. The faster you answer, the more you score."),!bid&&cfg.clip!==FULL&&chips("Time to answer",TIMES.map(n=>[n,`${n}s`]),...pickOne("time").slice(1)),
    !mix&&chips("Special cards",[[true,"On"],[false,"Off"]],...pickOne("cards").slice(1)),
    !mix&&h("div.set",{},h("h3",{},"House rule"),h("select",{id:"song-rule","aria-label":"House rule",onchange:e=>save({rule:e.target.value})},[["none","Off"],["wheel","Spin the wheel"],...Object.entries(RULES).filter(([k])=>!bid||rulesHere.includes(k)||k===cfg.rule).map(([k,[t]])=>[k,t])].map(([k,t])=>h("option",{value:k,selected:cfg.rule===k},t))),RULES[cfg.rule]&&h("p.small",{},RULES[cfg.rule][1]))));
  const pool=poolOf(players,cfg,cfg.rule),shows=showsIn(pool),can=cfg.rule==="none"||cfg.rule==="wheel"||rulesFor(players,cfg).includes(cfg.rule),ok=shows>=need&&can&&!alone;
  const start=()=>{unlock();if(mix)return startPlaylist(room,players,cfg);const left=rulesFor(players,cfg),rule=cfg.rule==="wheel"?left[Math.floor(Math.random()*left.length)]||"none":cfg.rule,qs=buildRounds(players,cfg,rule,room.state.meta.seed);
    room.put({"meta/rule":rule,"meta/qs":qs,"meta/round":0,"meta/reveal":false,"meta/roundAt":room.now()+(leadOf(qs[0])+(rule==="none"?0:WHEEL))*1000,"meta/phase":"play"})};
  return h("div.stack",{},h("div.presets",{role:"group","aria-label":"Game"},Object.entries(PRESETS).filter(([,x])=>!x[2].mode||!room.solo).map(([k,[t,say,x]])=>h("button.preset",{"aria-pressed":String(k==="mix"?mix:same(x)),onclick:()=>save(k==="mix"?mixCfg():{...BASE,...x})},h("b",{},t),h("span",{},say)))),
    mix&&h("div.set",{},h("h3",{},"Which kind of draft?"),h("div.presets.mixes",{role:"group","aria-label":"Playlist draft"},Object.values(MIXES).map(([t,say,x])=>h("button.preset",{"aria-pressed":String(same(x)),onclick:()=>save({...BASE,...x})},h("b",{},t),h("span",{},say))))),d,
    h("p.match"+(ok?"":".short"),{role:"status"},ok?`${num(pool.length)} songs from ${shows} shows match`:alone?`${PRESETS[cfg.mode][0]} needs at least 2 players.`:!can?`${RULES[cfg.rule][0]} doesn't work with these settings or players.`:shows?`Only ${shows} ${shows===1?"show matches":"shows match"}, and you need ${need}. Loosen something.`:"Nothing matches. Loosen something."),
    h("button.go",{disabled:!ok,onclick:start},"Start"))}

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
function songList(room,played){
  const {meta,players}=room.state,me=room.me();watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null);
  const rounds=played||scoreGame(meta,players,room.state.answers,room.state.lots),qs=list(meta.qs),left=qs.filter(q=>!opinion(room,room.uid,me,q.s)).length;
  return block("cream",h("h2.title",{},"Rate the songs"),h("p.lead",{style:"margin-bottom:20px"},left?`${left} left. Skip any you like.`:me.list?"All rated. See your taste on your ":"All rated.",!left&&me.list&&h("a",{href:"#stats-"+me.list},"Stats page"),!left&&me.list&&"."),
    h("div.rate-list",{},qs.map((q,i)=>{const s=songOf(q.s),mine=opinion(room,room.uid,me,q.s),others=[...Object.entries(players).filter(([u])=>u!==room.uid).map(([u,p])=>[p.name,seatColor({uid:u,...p}),opinion(room,u,p,q.s)]),...DB.people.filter(p=>p.user!==me.list&&!Object.values(players).some(x=>x.list===p.user)).map(p=>[p.user,p.color,ratings()[p.user]?.[q.s]||0])].filter(x=>x[2]);
      const save=n=>{sfx.slot();if(me.list)rate(me.list,q.s,n);room.put({[`players/${room.uid}/rates/${q.s}`]:n}).catch(()=>{});room.redraw()},say=mine?groupLabel(q.s):"";
      return h("div.rate-row",{},pic(DB.anime[s.id]),h("div",{},h("h3",{},rounds[i]?.[room.uid]?.ok?h("span",{"aria-label":"You got it"},"✓ "):"",s.n),h("p.small.mute",{},`${s.by}. ${DB.anime[s.id].t}. `,youtube(s)),say&&h("p.small",{},h("b",{},say))),h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:e=>{const b=e.currentTarget;play(q.s,30).catch(()=>b.textContent="No clip")}},"Play"),rater(q.s,mine,others,save,s.n))})))}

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

// Bidding on how many seconds you need to hear. The lowest bid wins the right, and the duty, to answer.
function bidding(room,later,{q,song,show,lot,rounds,table,here,rule}){
  const {meta,players}=room.state,r=meta.round,me=room.uid,n=lot.bids.length,cur=lot.uid?lot.secs:21,mine=lot.uid===me,gone=lot.out.includes(me),rest=here.filter(p=>p.uid!==lot.uid&&!lot.out.includes(p.uid)),over=()=>(lot.uid?!rest.length||cur===1:!rest.length)||room.now()>=lot.ends;
  const put=(m,fresh)=>room.put(m,fresh).catch(()=>{}),bid=k=>{unlock();sfx.slot();put({[`lots/${r}/bids/${n}`]:{uid:me,c:21-k,at:room.stamp(),...(n?{p:String(n-1)}:{})}},[`lots/${r}/bids/${n}`])};
  const offers=(lot.uid?[cur-1,cur-2,cur-5,1]:[20,15,10,5]).filter((k,i,l)=>k>=1&&k<cur&&l.indexOf(k)===i).sort((a,b)=>b-a),off=()=>room.now()<meta.roundAt||mine||gone;
  if(ui.heard!==r+"-"+n){if(n&&ui.heard?.startsWith(r+"-")&&!mine)sfx.slot();ui.heard=r+"-"+n}
  const buttons=offers.map(k=>h("button.sec-bid",{disabled:off(),onclick:()=>bid(k)},h("b",{},k===1?"1 second":`${k} seconds`),h("span",{},`${num(worth(k))} points`))),pass=h("button.sec-out",{disabled:off(),onclick:()=>put({[`lots/${r}/out/${me}`]:true})},gone?"You're out":"I'm out"),bar=h("i",{style:"width:100%"}),say=h("p.lead",{role:"status"},"");
  let sent=false;const tick=()=>{const now=room.now(),wait=meta.roundAt-now,left=Math.max(0,lot.ends-now),len=lot.uid?BID.next:BID.first;
    if(wait>0){const c=Math.ceil(wait/1000);say.textContent=`Bidding opens in ${c}`}else{const t=lot.uid?(mine?"You're the lowest. Anyone going under?":`${players[lot.uid]?.name} has the lowest bid`):"How little do you need to hear?";if(say.textContent!==t)say.textContent=t;if(!off())[...buttons,pass].forEach(b=>b.disabled=false)}
    bar.style.width=wait>0?"100%":100*left/len+"%";const c=Math.ceil(left/1000);if(wait<=0&&left>0&&c<4&&ui.beep!==r+"b"+n+c){ui.beep=r+"b"+n+c;if(!mine&&!gone)sfx.beep()}
    // The host closes the bidding. If they're gone, someone else does it a moment later.
    if(wait<=0&&!sent&&over()&&(room.isHost()||now>lot.ends+2000)){sent=true;put({[`lots/${r}/sold`]:{n:String(n),at:room.stamp()}},[`lots/${r}/sold`]).then(()=>setTimeout(()=>sent=false,1500))}};
  tick();later(setInterval(tick,100));
  const hint=q.q!=="anime";
  return[h("section.block.q-bids"+cls(q),look(q),shapes(),times(q),h("div.wrap.play",{},track(room,rounds,rule&&RULES[rule][0]),
    h("div.panel.sec",{},h("div.row.center",{},h("p.kick",{},`Song ${r+1} of ${list(meta.qs).length}`)),h("div.sec-facts",{},h("span",{},TIERS[song.lv]),show.y&&h("span",{},show.y),h("span",{},hint?`${ASK[q.q][0]} From ${show.t}`:"Name the anime")),
      h("div.sec-now"+(lot.uid?"":".empty"),{style:lot.uid?paint(seatColor({uid:lot.uid,...players[lot.uid]})):null},h("strong",{},lot.uid?cur:"?"),h("span",{},lot.uid?(cur===1?"second":"seconds"):"no bids yet")),say),
    h("div.time",{},bar),h("div.sec-bids",{},buttons),h("div.act",{},pass),h("p.small.center",{},"Get it right and take the points. Miss, and you lose half of them while the others share the full amount."),
    h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",t.uid===lot.uid?" · lowest bid":lot.out.includes(t.uid)?" · out":""),h("b",{},num(t.pts)))))))]}

export function songRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),host=room.isHost(),players=room.players(),here=players.filter(p=>p.online),cfg=cfgOf(meta);
  if(ui.room!==room.code+meta.seed)Object.assign(ui,{room:room.code+meta.seed,round:-1,step:0,played:false,msg:"",bad:false,redraw:null});
  const lobby=(...k)=>{const b=block("green",...k);b.onclick=unlock;return b};
  if(!me)return lobby(h("div.g2.wide",{},h("div",{},h("h1",{},room.solo?"Play alone":"Songs quiz"),h("p.lead",{},room.solo?"Get 60% right to win.":`${here.length} in the room`)),joinForm(room,{guestText:"No list here? Join as a guest and tick the shows you know."})));
  if(meta.phase==="lobby"){
    const known=new Set(String(me.knows||"").split(",").filter(Boolean).map(Number)),shows=[...new Set(DB.songs.map(fam))].sort((a,b)=>DB.anime[b].p-DB.anime[a].p).slice(0,120);
    return[lobby(h("div.g2.wide",{},room.solo?h("div",{},h("h1",{},"Play alone"),h("p.lead",{},"Get 60% right to win.")):h("div.stack",{},invite(room),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"))))),
      host?settings(room,here):h("div.stack",{},h("h2",{},"Waiting for the host to start"),h("p",{},sentence(cfg,cfg.rule))))),
      !me.list&&block("yellow",h("h2.title",{},"Which of these do you know?"),h("div.known",{"data-keep":"known"},shows.map(f=>h("label",{},h("input",{type:"checkbox",checked:known.has(f),onchange:e=>{e.target.checked?known.add(f):known.delete(f);room.put({[`players/${room.uid}/knows`]:[...known].join(",")})}}),title(f)))))];
  }
  if(meta.phase==="ready")return lobby(h("div.stack.center",{},h("h1",{},"Today's 10 songs"),h("p.lead",{},"One try, 15 seconds for each song. The faster you answer, the more you score."),h("p",{},"Take a break between songs if you like. During a song, the clock keeps running even if you leave."),
    h("button.go",{onclick:()=>{unlock();room.put({"meta/phase":"play","meta/roundAt":room.now()+leadOf(list(meta.qs)[0])*1000})}},"Start")));
  const qs=list(meta.qs);
  if(qs.some(q=>!songOf(q.s)||q.s2&&!songOf(q.s2)||cfg.mode!=="mix"&&!ASK[q.q]))return block("yellow",h("h1",{},"The site was updated"),h("p.lead",{},"Refresh to get the newest songs and rejoin this game."),h("p",{style:"margin-top:20px"},h("button.go",{onclick:()=>location.reload()},"Refresh")));
  if(cfg.mode==="mix")return playlistRoom(room,later,{songList:()=>songList(room,[]),again:async()=>{const c=await createRoom("songs",{cfg},room.solo);room.put({"meta/next":c})},onRated:f=>ui.redraw=f,watch:()=>watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null)});
  if(meta.phase==="done")return ending(room,later,async()=>{const c=await createRoom("songs",{cfg},room.solo);if(!room.solo)room.put({"meta/next":c})});
  armed.add(meta.seed);
  const r=meta.round,rule=ruleOn(meta);if(r===0&&rule&&!meta.reveal&&room.now()<meta.roundAt-leadOf(list(meta.qs)[0])*1000)return wheel(room,later);
  const extra=!meta.reveal&&bonus(room,qs[r],later);if(extra){if(ui.warm!==r){ui.warm=r;hush(.4);link(qs[r].s).catch(()=>{})}return extra}
  const bid=cfg.mode==="bid",lot=bid&&lotOf(meta,s.lots,r);
  const q=qs[r],song=songOf(q.s),show=DB.anime[song.id],mine=s.answers?.[r]?.[room.uid],steps=bid?[lot.secs||BID.open]:stepsOf(cfg,rule,q),limit=bid?Math.max(15,steps[0]+8):timeOf(cfg,rule,q),at=bid?lot.at:meta.roundAt,mayAnswer=u=>!bid||!lot.uid||lot.uid===u,reveal=meta.reveal,rounds=scoreGame(meta,s.players,s.answers,s.lots),table=standings(meta,s.players,s.answers,s.lots),you=table.find(x=>x.uid===room.uid),got=reveal&&rounds[r][room.uid],tens=tenOf(Object.values(s.players),song.id);
  if(ui.round!==r){Object.assign(ui,{round:r,step:0,played:false,msg:"",bad:false,advance:false,beep:0,turned:reveal?1:0,song:-1,quiet:false,ins:new Set(),two:new Set(),other:false});hush();(twisted(q)?warm(q):cue(q.s)).catch(()=>{ui.bad=true;room.redraw()});if(qs[r+1])for(const i of[qs[r+1].s,qs[r+1].s2])i&&link(i).catch(()=>{});
    for(const u of [show.l||show.c,show.b,...(q.q==="char"?list(q.o).map(k=>faceOf(k).pic):[])])if(u)new Image().src=u}
  if(bid&&!lot.sold&&!reveal)return bidding(room,later,{q,song,show,lot,rounds,table,here,rule});
  if(bid&&!reveal&&ui.gavel!==r){ui.gavel=r;if(room.now()<at-BID.lead+900)sfx.gavel()}
  if(reveal&&!ui.turned){ui.turned=Date.now();if(cfg.clip!==FULL||bid||twisted(q)||!playing())hush();sfx.flip();setTimeout(()=>got.why.some(w=>w[0].startsWith("Stolen"))?sfx.steal():got.ok?(tens.length?sfx.sign(0):sfx.right(got.run)):got.near?sfx.go():sfx.wrong(),260);if(q.c==="glitch")setTimeout(()=>sfx.rolled(q.x),900)}
  const start=()=>(twisted(q)?twist(q,steps[ui.step]):play(q.s,steps[ui.step])).then(()=>{ui.msg="";ui.bad=false},e=>{if(e.name==="AbortError")return;e.name==="NotAllowedError"?ui.msg="tap":ui.bad=true;room.redraw()});
  // The song keeps playing once it's out, until the next one
  const sing=(up=.5)=>loop(ui.other&&q.s2||q.s,{up}).then(()=>{if(ui.msg==="tap"){ui.msg="";room.redraw()}},e=>{if(e.name==="NotAllowedError"){ui.msg="tap";room.redraw()}else if(e.name!=="AbortError"){ui.bad=true;room.redraw()}});
  if(reveal&&ui.song!==r){ui.song=r;const here=location.hash;if(playing()&&!bid&&!twisted(q))carryOn();else setTimeout(()=>ui.round===r&&ui.song===r&&location.hash===here&&room.state.meta.phase==="play"&&sing(),ui.turned===1?0:1000)}
  const reply=o=>room.put({[`answers/${r}/${room.uid}`]:{o,t:Math.max(0,Math.round((room.now()-at)/10)/100),k:ui.step}},[`answers/${r}/${room.uid}`]).catch(()=>{});
  const count=h("div.q-count",{"aria-live":"polite"}),bar=h("i",{style:"width:100%"}),all=here.length>0&&here.filter(p=>mayAnswer(p.uid)).every(p=>s.answers?.[r]?.[p.uid]),can=mayAnswer(room.uid),boss=bid&&s.players[lot.uid],opts=list(q.o),people=q.q==="who"||q.q==="gave",two=q.q==="two",text=o=>people||q.q==="year"||q.q==="title"||q.q==="artist"?o:title(o),isRight=i=>two?!!(q.a&1<<i):i===q.a,isMine=i=>!!mine&&(two?!!(mine.o&1<<i):mine.o===i);
  const buttons=opts.map((o,i)=>h("button"+(reveal?(isRight(i)?".good":isMine(i)?(got.near&&!two?".near":".bad"):".dim"):isMine(i)?".mine":""),{disabled:!!mine||reveal||!can||room.now()<at,"aria-pressed":two&&!reveal?String(isMine(i)||ui.two.has(i)):null,"aria-label":q.q==="char"&&!reveal?`Face ${i+1}`:null,onclick:e=>{unlock();if(!two)return reply(i);
      ui.two.has(i)?ui.two.delete(i):ui.two.add(i);sfx.tap();e.currentTarget.setAttribute("aria-pressed",String(ui.two.has(i)));if(ui.two.size===2)reply([...ui.two].reduce((s,x)=>s|1<<x,0))}},
    q.q==="char"?[h("img",{src:faceOf(o).pic,alt:""}),reveal&&h("span",{},faceOf(o).n)]:people?h("span",{style:paint(person(o)?.color)},h("span.dot"),o):h("span",{},String(text(o))),reveal&&(isRight(i)?h("b",{},"✓"):isMine(i)&&h("b",{},got.near&&!two?"½":"✗"))));
  const tick=()=>{const t=(room.now()-at)/1000,n=Math.ceil(-t);
    if(!reveal){if(t<0){count.textContent=n;count.classList.add("wait");if(n<4&&ui.beep!==n){ui.beep=n;sfx.beep()}}else{if(!ui.played){ui.played=true;start();if(!mine&&can)buttons.forEach(b=>b.disabled=false)}const say=mine?"Locked in":can?"Go!":`${boss.name}'s turn`;count.classList.remove("wait");if(count.textContent!==say)count.textContent=say}
      bar.style.width=Math.min(100,Math.max(0,100-t/limit*100))+"%";
      if(host&&!ui.advance&&(all||t>limit)){ui.advance=true;setTimeout(()=>room.put({"meta/reveal":true}).catch(()=>ui.advance=false),all?500:0)}}};
  if(reveal)ui.advance=false;
  tick();if(!reveal)later(setInterval(tick,100));
  const second=q.s2&&songOf(q.s2),marks=song.lb?.length?song.lb:[],scores=DB.people.map(p=>[p,ratingOf(p.user,song.id)]).filter(x=>x[1]);
  const top=reveal?answer({q,late:Math.max(-9e5,ui.turned-Date.now()),art:show.col,banner:show.b,cover:pic(show,{src:show.l||show.c,lazy:false}),kids:[tens.length>0&&cosmos(true),
      h("div.pts",{role:"status"},got.ok||got.pts?`${got.pts>0?"+":""}${num(got.pts)}${got.near?", half right":""}`:got.sat?`${boss?.name} got it`:mine?"Not this time":"Too slow"),h("h2",{},song.n),h("p.kick",{},song.by),h("p",{},`${show.t}${show.y?`, ${show.y}`:""}`),second&&h("p.and",{},h("b",{},second.n),` by ${second.by}, from ${DB.anime[second.id].t}`),q.q==="speed"&&h("p.small",{},`That was ${q.v} times the speed.`),
      h("div.row",{},tens.length>0&&h("span.lab.ten",{},`${tens.join(" and ")}'s 10/10`),marks.map(l=>h("span.lab."+l,{},LABELS[l]))),song.why&&h("p.small",{},song.why+"."),people&&h("div.row",{},scores.map(([p,n])=>h("span.by",{},h("span.dot",{style:paint(p.color)}),`${p.user} ${n}`))),got.why.length>1&&h("p.small",{},got.why.map(([w,n])=>`${w} ${n>0?"+":""}${num(n)}`).join(", "))]})
    :front({q,count,kick:q.q==="title"||q.q==="artist"?`From ${show.t}`:q.q==="who"?"Who rated this show highest?":ASK[q.q][3]||`Song ${r+1} of ${qs.length}`,cover:q.q==="blur"&&blurry(show.l||show.c,()=>(room.now()-at)/1000/15),note:bid&&(lot.uid?`${boss?.name} has ${steps[0]} ${steps[0]===1?"second":"seconds"} for ${num(worth(steps[0]))} points`:"Nobody bid, so everyone answers for 300 points"),
      ins:room.solo?[]:players.filter(p=>s.answers?.[r]?.[p.uid]),fresh:u=>!ui.ins.has(u)&&ui.ins.add(u)});
  const row=[rule&&RULES[rule][0],you?.run>1&&`${you.run} in a row`].filter(Boolean).join(" · ");
  const clue=q.q==="title"?`by ${song.by}`:q.q==="artist"?`called "${song.n}"`:second?`"${song.n}" by ${song.by} and "${second.n}" by ${second.by}`:`"${song.n}" by ${song.by}`;
  return[h("section.block"+cls(q)+(reveal?".turned":""),look(q),h("div.wrap.ask-top",{},track(room,rounds,row)),top,h("div.wrap.play",{},!reveal&&h("div.time",{},bar),
      ui.bad&&!reveal&&h("p.panel",{},`This clip won't play here, so here's a hint: ${second?"they're":"it's"} ${clue}.`),
      h("div.opts"+(people?".three":q.q==="char"?".faces":q.q==="year"?".years":""),{},buttons),
      h("div.act",{},ui.msg==="tap"&&h("button.go",{onclick:()=>{relock();reveal?sing(0):start().then(()=>room.redraw())}},"Tap to turn on sound"),
        !reveal&&!mine&&ui.msg!=="tap"&&steps[0]!==FULL&&[can&&h("button",{"data-quiet":"",onclick:start},`Replay ${steps[ui.step]}s`),can&&steps[ui.step+1]&&h("button",{"data-quiet":"",onclick:()=>{ui.step++;start();room.redraw()}},`Hear ${steps[ui.step+1]}s for 200 fewer points`)],
        !reveal&&(mine||!can)&&h("p.kick",{},room.solo?"":can?"Waiting for the others":`If ${boss?.name} misses, you share the points.`),
        reveal&&!ui.bad&&ui.msg!=="tap"&&h("button",{"data-quiet":"",style:"min-height:54px;min-width:104px",onclick:e=>{ui.quiet=pause();e.currentTarget.textContent=ui.quiet?"Play":"Pause"}},ui.quiet?"Play":"Pause"),
        reveal&&second&&!ui.bad&&ui.msg!=="tap"&&h("button",{"data-quiet":"",style:"min-height:54px",onclick:()=>{ui.other=!ui.other;ui.quiet=false;sing();room.redraw()}},"Play the other one"),
        reveal&&(host?h("button.go",{onclick:()=>r+1<qs.length?room.put({"meta/round":r+1,"meta/reveal":false,"meta/roundAt":room.now()+leadOf(qs[r+1])*1000}):room.put({"meta/phase":"done","meta/recap":{i:0,at:room.now()}})},r+1<qs.length?"Next song":"See results"):h("p.kick",{},"The host starts the next song."))),
      !room.solo&&h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",s.answers?.[r]?.[t.uid]&&!reveal?" ✓":"",reveal&&rounds[r][t.uid].pts?` ${rounds[r][t.uid].pts>0?"+":""}${num(rounds[r][t.uid].pts)}`:""),h("b",{},num(t.pts)))))))];
}
