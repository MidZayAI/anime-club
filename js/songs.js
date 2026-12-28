// The songs quiz on screen: settings, clips, rounds, the showdown and rating the songs. The rules are in quiz.js.
import {DB,block,h,num,paint,person,store,tone,pic} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {list,ratingOf} from "./market.js";
import {quietWhen,sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {cosmos} from "./stage.js";
import {BASE,CARDS,CLIPS,FILTERS,GRUDGE,KINDS,LABELS,PRESETS,ROUNDS,RULES,TIERS,TIMES,WHO,buildRounds,cfgOf,clipSteps,fam,limitOf,moments,poolOf,rulesFor,scoreGame,showsIn,sid,songOf,standings,tenOf,title} from "./quiz.js";
import {groupLabel,rate,rater,ratings,watchRatings} from "./taste.js";

const LEAD=4,WHEEL=6.5; // seconds: countdown before a clip, and the house rule wheel before the first one
// ---- audio: one player, unlocked by a tap. Links to clips run out after a while, so each song gets a fresh one from Deezer or Apple.
const audio=new Audio();audio.preload="auto";let stopAt=null,unlocked=false;
quietWhen(()=>stopAt!=null&&!audio.paused); // no sound effects over a clip
for(const e of ["playing","pause","ended"])audio.addEventListener(e,()=>document.querySelector(".card")?.classList.toggle("live",stopAt!=null&&!audio.paused));
audio.addEventListener("timeupdate",()=>{if(stopAt!=null&&audio.currentTime>=stopAt)audio.pause()});
const SILENCE="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
export function unlock(){if(unlocked)return;unlocked=true;audio.src=SILENCE;audio.play().catch(()=>{})}
const links=new Map();
function link(id){const old=links.get(id);if(old&&Date.now()-old.t<6e5)return old.p;
  const deezer=id[0]==="d",n=id.slice(1),p=new Promise((ok,no)=>{const cb="clip"+n+Math.random().toString(36).slice(2,7),s=document.createElement("script"),end=()=>{clearTimeout(t);delete window[cb];s.remove()},t=setTimeout(()=>{end();window[cb]=()=>{};no(Error("slow"))},9000);
    window[cb]=d=>{end();const u=deezer?d.preview:d.results?.[0]?.previewUrl;u?ok(u):no(Error("no preview"))};s.onerror=()=>{end();no(Error("blocked"))};s.src=deezer?`https://api.deezer.com/track/${n}?output=jsonp&callback=${cb}`:`https://itunes.apple.com/lookup?id=${n}&country=jp&callback=${cb}`;document.head.append(s)});
  links.set(id,{t:Date.now(),p});p.catch(()=>links.delete(id));return p}
async function cue(id){const url=await link(id);if(audio.src!==url){audio.src=url;audio.load()}}
async function play(id,secs){await cue(id);stopAt=secs;audio.currentTime=0;await audio.play()}
export function hush(){audio.pause();stopAt=null}
const youtube=s=>h("a",{href:"https://www.youtube.com/results?search_query="+encodeURIComponent(`${s.n} ${s.by}`),target:"_blank",rel:"noopener"},"YouTube");
const ruleOn=m=>RULES[m.rule]?m.rule:"";

export function songsHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"song-code",maxlength:4,class:"letters",placeholder:"ABCD",autocomplete:"off"});
  const make=solo=>{unlock();createRoom("songs",{cfg:store.get("club-songs-cfg",BASE)},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")};
  if(!DB.songs.length)return block("green",h("h1",{},"Songs quiz"),h("p.lead",{},"No songs loaded yet. Run tools/songs.py to build the list."));
  const step=(t,d)=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d));
  return[block("green",h("div.stack.center",{},h("h1",{"data-in":""},"Songs quiz"),h("p.lead",{},`Everyone hears the same clip. Be the first to know it. ${num(DB.songs.length)} songs from shows your group has finished.`),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>make(false)},"Start a room"),h("button.go",{onclick:()=>make(true)},"Play alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();unlock();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"song-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("yellow",h("div.g3",{},step("Three kinds of questions","Name the anime, name the song or its artist, or say which of you rated the show highest."),step("Steal their favorites","Beat someone to a song from their own 10/10 show and take 200 extra points."),step("Rate every song","Give each song a 1 to 10 at the end. Your taste builds up on your Stats page."))),
    block("cream",h("p",{},"Clips are 30-second previews from Deezer and Apple Music. They pick the part of the song, so you may get the chorus rather than the start."))];
}

const ui={};
// ---- settings
const YEARS=[1980,1990,2000,2005,2010,2015,2020,2024];
const GENRE_LIST=["Action","Adventure","Comedy","Drama","Fantasy","Horror","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Suspense","Ecchi"];
const sentence=(c,rule)=>[c.tiers.map(t=>TIERS[t]).join(", "),`${c.rounds} songs`,`${c.clip}-second clips`,`${c.time} seconds to answer`,c.labels.length&&c.labels.map(l=>FILTERS[l]).join(", "),c.genres.length&&c.genres.join(", "),(c.from||c.to)&&`${c.from||"any year"} to ${c.to||"now"}`,rule==="wheel"?"a random house rule":RULES[rule]&&RULES[rule][0]].filter(Boolean).join(" · ");
function settings(room,players){
  const cfg=cfgOf(room.state.meta),save=x=>{const next={...cfg,...x};store.set("club-songs-cfg",next);room.put({"meta/cfg":next})},flip=(l,x)=>l.includes(x)?l.filter(y=>y!==x):[...l,x],same=p=>JSON.stringify({...BASE,...p})===JSON.stringify(Object.fromEntries(Object.keys(BASE).map(k=>[k,cfg[k]])));
  const chips=(name,all,on,pick)=>h("div.set",{},h("h3",{},name),h("div.chips-set",{role:"group","aria-label":name},all.map(([k,t])=>h("button",{"aria-pressed":String(on(k)),onclick:()=>pick(k)},t)))),pickOne=(k,all)=>[all,x=>cfg[k]===x,x=>save({[k]:x})];
  const year=(k,t)=>h("label",{},t,h("select",{id:"year-"+k,onchange:e=>save({[k]:+e.target.value})},h("option",{value:0},k==="from"?"Any":"Now"),YEARS.map(y=>h("option",{value:y,selected:cfg[k]===y},y))));
  const d=h("details.custom",{open:!!ui.custom,ontoggle:e=>ui.custom=e.target.open},h("summary",{},"Customize"),h("div.sets",{},
    chips("How hard to recognize",[1,2,3,4].map(k=>[k,TIERS[k]]),k=>cfg.tiers.includes(k),k=>{const t=flip(cfg.tiers,k).sort();t.length&&save({tiers:t})}),
    !room.solo&&chips("Who has seen the show",Object.entries(WHO),...pickOne("who").slice(1)),
    chips("Only songs that are",Object.entries(FILTERS).filter(([k])=>k===GRUDGE||DB.songs.some(s=>s.lb?.includes(k))),k=>cfg.labels.includes(k),k=>save({labels:flip(cfg.labels,k)})),
    chips("Only from these genres",GENRE_LIST.map(g=>[g,g]),k=>cfg.genres.includes(k),k=>save({genres:flip(cfg.genres,k)})),
    h("div.set",{},h("h3",{},"Years"),h("div.row",{},year("from","From"),year("to","To"))),
    chips("Questions",Object.entries(KINDS),k=>cfg.kinds.includes(k),k=>{const t=flip(cfg.kinds,k);t.length&&save({kinds:t})}),
    chips("Songs",ROUNDS.map(n=>[n,n]),...pickOne("rounds").slice(1)),chips("First clip",CLIPS.map(n=>[n,`${n}s`]),...pickOne("clip").slice(1)),chips("Time to answer",TIMES.map(n=>[n,`${n}s`]),...pickOne("time").slice(1)),
    chips("Special cards",[[true,"On"],[false,"Off"]],...pickOne("cards").slice(1)),
    h("div.set",{},h("h3",{},"House rule"),h("select",{id:"song-rule","aria-label":"House rule",onchange:e=>save({rule:e.target.value})},[["none","Off"],["wheel","Spin the wheel"],...Object.entries(RULES).map(([k,[t]])=>[k,t])].map(([k,t])=>h("option",{value:k,selected:cfg.rule===k},t))),RULES[cfg.rule]&&h("p.small",{},RULES[cfg.rule][1]))));
  const pool=poolOf(players,cfg,cfg.rule),shows=showsIn(pool),can=cfg.rule==="none"||cfg.rule==="wheel"||rulesFor(players,cfg).includes(cfg.rule),ok=shows>=cfg.rounds&&can;
  const start=()=>{unlock();const left=rulesFor(players,cfg),rule=cfg.rule==="wheel"?left[Math.floor(Math.random()*left.length)]||"none":cfg.rule;
    room.put({"meta/rule":rule,"meta/qs":buildRounds(players,cfg,rule,room.state.meta.seed),"meta/round":0,"meta/reveal":false,"meta/roundAt":room.now()+(LEAD+(rule==="none"?0:WHEEL))*1000,"meta/phase":"play"})};
  return h("div.stack",{},h("div.presets",{role:"group","aria-label":"Game"},Object.entries(PRESETS).map(([k,[t,say,x]])=>h("button.preset",{"aria-pressed":String(same(x)),onclick:()=>save({...BASE,...x})},h("b",{},t),h("span",{},say)))),d,
    h("p.match"+(ok?"":".short"),{role:"status"},ok?`${num(pool.length)} songs from ${shows} shows match`:!can?`${RULES[cfg.rule][0]} doesn't work with these settings or players.`:shows?`Only ${shows} ${shows===1?"show matches":"shows match"}, and you need ${cfg.rounds}. Loosen something.`:"Nothing matches. Loosen something."),
    h("button.go",{disabled:!ok,onclick:start},"Start"))}

// ---- the house rule wheel
function wheel(room,later){
  const {meta}=room.state,names=Object.keys(RULES),end=meta.roundAt-LEAD*1000-3400,w=h("h1",{id:"wheel"},""),say=h("p.lead",{style:"min-height:3.2em"},"");let shown=-1;
  const land=()=>{if(w.dataset.set)return;w.dataset.set=1;w.textContent=RULES[meta.rule][0];w.classList.add("landed");say.textContent=RULES[meta.rule][1];if(ui.ruled!==meta.seed){ui.ruled=meta.seed;if(room.now()-end<900)sfx.ruled()}};
  (function step(){const x=calm()?1:1-(end-room.now())/2900;if(x>=1)return land();const n=Math.floor(20*(1-(1-Math.max(0,x))**1.9));
    if(n!==shown){shown=n;w.textContent=RULES[names[(names.indexOf(meta.rule)-20+n+names.length*9)%names.length]][0];w.isConnected&&w.animate([{transform:"translateY(-45%)",opacity:.15},{transform:"none",opacity:1}],{duration:110,easing:"ease-out"});sfx.tick(n/20)}
    requestAnimationFrame(()=>(w.isConnected||shown<1)&&step())})();
  const t=setInterval(()=>{if(room.now()>=meta.roundAt-LEAD*1000){clearInterval(t);room.redraw()}},100);later(t);
  return block("cobalt",h("div.stack.center.ruling",{},h("p.kick",{},"Tonight's house rule"),w,say))}

// ---- the ending: every song lands in order and the totals race
const armed=new Set(),shown=new Map(),clamp=x=>Math.max(0,Math.min(1,x));
function race(room,rounds,done){
  const {meta,players}=room.state,qs=list(meta.qs),uids=Object.keys(players).sort((a,b)=>(players[a].at||0)-(players[b].at||0)),sums=uids.map(()=>0),show=shown.get(meta.seed),step=Math.max(650,Math.min(1100,11000/rounds.length)),end=500+rounds.length*step+900;
  const after=rounds.map(r=>uids.map((u,i)=>sums[i]+=r[u].pts)),most=Math.max(1000,...sums);
  const bars=uids.map(u=>h("div.race",{style:paint(seatColor({uid:u,...players[u]}))},h("span",{},players[u].name),h("strong",{},"0"),h("i",{},h("i")))),stage=h("div.ring-side");
  const root=block("#14121f",h("div.showdown",{style:`--n:${uids.length}`},h("div.races",{},bars),stage,h("button.skip",{onclick:()=>finish()},"Skip")));let cur=-1,seen=false;
  const finish=()=>{if(show.over)return;show.over=true;root.remove();done()},was=uids.map(()=>0);
  (function tick(){if(show.over)return;if(root.isConnected)seen=true;else if(seen)return;const t=performance.now()-show.t0-500;if(t>=end)return finish();
    const n=Math.min(rounds.length-1,Math.floor(t/step));if(n>=0){const x=clamp((t-n*step)/(step*.6));
      if(n!==cur){cur=n;const q=qs[n],s=songOf(q.s),best=Math.max(...uids.map(u=>rounds[n][u].pts)),a=DB.anime[s.id];sfx.flip(n%4);if(uids.some(u=>rounds[n][u].why.some(w=>w[0].startsWith("Stolen"))))sfx.steal();
        stage.replaceChildren(h("div.song-beat"+(q.c?"."+q.c:""),{},h("img",{src:a.l||a.c,alt:""}),h("div",{},h("p.kick",{},`Song ${n+1} of ${rounds.length}`),h("h2",{},s.n),h("div.gains",{},uids.map((u,i)=>{const p=rounds[n][u].pts;return h("span"+(p>0&&p===best?".top":p<0?".minus":p?"":".none"),{style:`${paint(seatColor({uid:u,...players[u]}))};--i:${i}`},`${players[u].name} ${p>0?"+":""}${num(p)}`)})))))}
      uids.forEach((u,i)=>{const from=n?after[n-1][i]:0,v=from+(after[n][i]-from)*(1-(1-x)**3);if(v!==was[i]){was[i]=v;bars[i].children[1].textContent=num(v);bars[i].children[2].firstChild.style.transform=`scaleX(${clamp(v/most)})`}})}
    requestAnimationFrame(tick)})();return root}

// Ratings by list players are kept for good. Guests' ratings stay in the room.
const opinion=(room,u,p,id)=>(p.list?ratings()[p.list]?.[id]:0)||p.rates?.[id]||0;
let watching=null;
function songList(room){
  const {meta,players}=room.state,me=room.me();watching??=watchRatings(()=>ui.redraw?.()).catch(()=>watching=null);
  const rounds=scoreGame(meta,players,room.state.answers),qs=list(meta.qs),left=qs.filter(q=>!opinion(room,room.uid,me,q.s)).length;
  return block("cream",h("h2.title",{},"Rate the songs"),h("p.lead",{style:"margin-bottom:20px"},left?`${left} left. Skip any you like.`:me.list?"All rated. See your taste on your ":"All rated.",!left&&me.list&&h("a",{href:"#stats-"+me.list},"Stats page"),!left&&me.list&&"."),
    h("div.rate-list",{},qs.map((q,i)=>{const s=songOf(q.s),mine=opinion(room,room.uid,me,q.s),others=[...Object.entries(players).filter(([u])=>u!==room.uid).map(([u,p])=>[p.name,seatColor({uid:u,...p}),opinion(room,u,p,q.s)]),...DB.people.filter(p=>p.user!==me.list&&!Object.values(players).some(x=>x.list===p.user)).map(p=>[p.user,p.color,ratings()[p.user]?.[q.s]||0])].filter(x=>x[2]);
      const save=n=>{sfx.slot();if(me.list)rate(me.list,q.s,n);room.put({[`players/${room.uid}/rates/${q.s}`]:n}).catch(()=>{});room.redraw()},say=mine?groupLabel(q.s):"";
      return h("div.rate-row",{},pic(DB.anime[s.id]),h("div",{},h("h3",{},rounds[i]?.[room.uid]?.ok?h("span",{"aria-label":"You got it"},"✓ "):"",s.n),h("p.small.mute",{},`${s.by}. ${DB.anime[s.id].t}. `,youtube(s)),say&&h("p.small",{},h("b",{},say))),h("button",{"data-quiet":"","aria-label":"Play "+s.n,onclick:e=>{const b=e.currentTarget;play(q.s,30).catch(()=>b.textContent="No clip")}},"Play"),rater(q.s,mine,others,save,s.n))})))}

function ending(room,again){
  const s=room.state,{meta,players}=s,rounds=scoreGame(meta,players,s.answers),table=standings(meta,players,s.answers),qs=list(meta.qs),you=table.find(t=>t.uid===room.uid),top=table[0],tie=table[1]&&top.pts===table[1].pts,won=room.solo?you.right>=Math.ceil(qs.length*.6):top.uid===room.uid;
  if(!shown.has(meta.seed))shown.set(meta.seed,{t0:performance.now(),over:!armed.has(meta.seed)||calm(),quiet:!armed.has(meta.seed)});
  const show=shown.get(meta.seed);if(!show.over)return[race(room,rounds,()=>room.redraw())];
  if(!show.cheered){show.cheered=true;hush();if(!show.quiet)setTimeout(()=>{won?(sfx.win(),confetti()):sfx.lose()},250)}
  ui.redraw=()=>document.querySelector(".rate-list")&&room.redraw();
  const best=moments(meta,players,s.answers);
  return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},room.solo?(won?"You got them!":"So close"):tie?"It's a tie":`${top.p.name} takes it`),h("div",{},h("div.big",{},num((room.solo?you:top).pts)),h("p.kick",{},room.solo?`points, with ${you.right} of ${qs.length} right`:"points"))),
      h("div",{style:"max-width:640px;margin:28px auto 0;display:grid;gap:16px"},track(room,rounds),!room.solo&&h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,` · ${t.right} right`),h("b",{},num(t.pts))))),h("div.row.center",{},room.isHost()&&h("button.go",{onclick:again},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
    best.length>0&&block("pink",h("h2.title",{},"Moments"),h("div.g3",{},best.map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h3",{},t),h("p",{},d))))),songList(room)]}

// One dot per song with your own result. The current one stays blank until the reveal.
const track=(room,rounds,label)=>h("div.track",{},list(room.state.meta.qs).map((_,i)=>{const x=rounds[i]?.[room.uid];return x?h("i"+(x.ok?".yes":".no"),{role:"img","aria-label":`Song ${i+1} ${x.ok?"right":"wrong"}`},x.ok?"✓":"✗"):h("i"+(i===room.state.meta.round?".now":""),{role:"img","aria-label":`Song ${i+1}`})}),label&&h("b",{},label));

const ASK={anime:["What's it from?","coral"],title:["Name this song","cobalt"],artist:["Who's singing?","pink"],who:["Whose favorite?","yellow"]};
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
  const qs=list(meta.qs);
  if(qs.some(q=>!songOf(q.s)))return block("yellow",h("h1",{},"The site was updated"),h("p.lead",{},"Refresh to get the newest songs and rejoin this game."),h("p",{style:"margin-top:20px"},h("button.go",{onclick:()=>location.reload()},"Refresh")));
  if(meta.phase==="done")return ending(room,async()=>{const c=await createRoom("songs",{cfg},room.solo);if(!room.solo)room.put({"meta/next":c})});
  armed.add(meta.seed);
  const r=meta.round,rule=ruleOn(meta);if(r===0&&rule&&!meta.reveal&&room.now()<meta.roundAt-LEAD*1000)return wheel(room,later);
  const q=qs[r],song=songOf(q.s),show=DB.anime[song.id],mine=s.answers?.[r]?.[room.uid],steps=clipSteps(cfg,rule),limit=limitOf(cfg,rule),reveal=meta.reveal,rounds=scoreGame(meta,s.players,s.answers),table=standings(meta,s.players,s.answers),you=table.find(x=>x.uid===room.uid),got=reveal&&rounds[r][room.uid],tens=tenOf(Object.values(s.players),song.id);
  if(ui.round!==r){Object.assign(ui,{round:r,step:0,played:false,msg:"",bad:false,advance:false,beep:0,turned:reveal?1:0});hush();cue(q.s).catch(()=>{ui.bad=true;room.redraw()});if(qs[r+1])link(qs[r+1].s).catch(()=>{});
    if(q.q!=="who")for(const u of [show.l||show.c,show.b])if(u)new Image().src=u}
  if(reveal&&!ui.turned){ui.turned=Date.now();hush();sfx.flip();setTimeout(()=>got.why.some(w=>w[0].startsWith("Stolen"))?sfx.steal():got.ok?(tens.length?sfx.sign(0):sfx.right(got.run)):sfx.wrong(),260);if(q.c==="glitch")setTimeout(()=>sfx.rolled(q.x),900)}
  const start=()=>play(q.s,steps[ui.step]).then(()=>{ui.msg="";ui.bad=false},e=>{if(e.name==="AbortError")return;e.name==="NotAllowedError"?ui.msg="tap":ui.bad=true;room.redraw()});
  const reply=o=>room.put({[`answers/${r}/${room.uid}`]:{o,t:Math.max(0,Math.round((room.now()-meta.roundAt)/10)/100),k:ui.step}},[`answers/${r}/${room.uid}`]).catch(()=>{});
  const count=h("h1",{"aria-live":"polite"}),bar=h("i",{style:"width:100%"}),all=here.length>0&&here.every(p=>s.answers?.[r]?.[p.uid]),opts=list(q.o),text=o=>q.q==="anime"?title(o):o;
  const buttons=opts.map((o,i)=>h("button"+(reveal?(i===q.a?".good":mine?.o===i?".bad":".dim"):mine?.o===i?".mine":""),{disabled:!!mine||reveal||room.now()<meta.roundAt,onclick:()=>{unlock();reply(i)}},q.q==="who"?h("span",{style:paint(person(o)?.color)},h("span.dot"),o):text(o),reveal&&(i===q.a?h("b",{},"✓"):mine?.o===i&&h("b",{},"✗"))));
  const tick=()=>{const t=(room.now()-meta.roundAt)/1000,n=Math.ceil(-t);
    if(!reveal){if(t<0){count.textContent=n;if(n<4&&ui.beep!==n){ui.beep=n;sfx.beep()}}else{if(!ui.played){ui.played=true;start();if(!mine)buttons.forEach(b=>b.disabled=false)}const say=mine?"Locked in":"Go!";if(count.textContent!==say)count.textContent=say}
      bar.style.width=Math.min(100,Math.max(0,100-t/limit*100))+"%";
      if(host&&!ui.advance&&(all||t>limit)){ui.advance=true;setTimeout(()=>room.put({"meta/reveal":true}).catch(()=>ui.advance=false),all?500:0)}}};
  if(reveal)ui.advance=false;
  tick();if(!reveal)later(setInterval(tick,100));
  const marks=song.lb?.length?song.lb:[],scores=DB.people.map(p=>[p,ratingOf(p.user,song.id)]).filter(x=>x[1]),glitch=q.c==="glitch";
  const badge=q.c&&h("span.worth."+q.c,{},glitch?(reveal?`Glitched x${q.x}`:"Glitched x?"):`${CARDS[q.c][0]} x${q.x}`);
  const back=reveal&&h("div.face.back"+(tens.length?".loved":""),{style:show.col?`--art:${show.col}`:""},show.b&&h("img.banner",{src:show.b,alt:""}),tens.length>0&&cosmos(true),pic(show,{src:show.l||show.c,lazy:false}),
    h("div.info",{},h("div.pts",{role:"status"},got.ok||got.pts?`${got.pts>0?"+":""}${num(got.pts)}`:mine?"Not this time":"Too slow"),h("h2",{},song.n),h("p.kick",{},song.by),h("p",{},`${show.t}${show.y?`, ${show.y}`:""}`),
      h("div.row",{},badge,tens.length>0&&h("span.lab.ten",{},`${tens.join(" and ")}'s 10/10`),marks.map(l=>h("span.lab."+l,{},LABELS[l]))),song.why&&h("p.small",{},song.why+"."),q.q==="who"&&h("div.row",{},scores.map(([p,n])=>h("span.by",{},h("span.dot",{style:paint(p.color)}),`${p.user} ${n}`))),got.why.length>1&&h("p.small",{},got.why.map(([w,n])=>`${w} ${n>0?"+":""}${num(n)}`).join(", ")))); 
  const hint=q.q==="title"||q.q==="artist"?show.t:null,card=h("div.card.q-"+q.q+(q.c?"."+q.c:"")+(reveal?".turned":"")+(stopAt!=null&&!audio.paused?".live":""),{style:`--late:${reveal?Math.max(-9e5,ui.turned-Date.now()):0}ms`},h("div",{},
    h("div.face.front",{"aria-hidden":reveal?"true":null},h("div.sky"),h("div.row.center",{},h("p.kick",{},hint?`From ${hint}`:q.q==="who"?"Who rated this show highest?":`Song ${r+1} of ${qs.length}`),badge),h("div.kind",{},ASK[q.q][0]),count,h("div.eq",{"aria-hidden":"true"},Array.from({length:22},(_,i)=>h("i",{style:`--n:${i*7%11}`})))),back));
  const row=[rule&&RULES[rule][0],you?.run>1&&`${you.run} in a row`].filter(Boolean).join(" · ");
  const clue=q.q==="title"?`by ${song.by}`:q.q==="artist"?`called "${song.n}"`:`"${song.n}" by ${song.by}`;
  return[h("section.block",tone(ASK[q.q][1]),h("div.wrap.play",{},track(room,rounds,row),card,!reveal&&h("div.time",{},bar),
      ui.bad&&!reveal&&h("p.panel",{},`This clip won't play here, so here's a hint: it's ${clue}.`),
      h("div.opts"+(q.q==="who"?".three":""),{},buttons),
      h("div.act",{},ui.msg==="tap"&&h("button.go",{onclick:()=>{unlocked=true;start().then(()=>room.redraw())}},"Tap to turn on sound"),
        !reveal&&!mine&&ui.msg!=="tap"&&[h("button",{"data-quiet":"",onclick:start},`Replay ${steps[ui.step]}s`),steps[ui.step+1]&&h("button",{"data-quiet":"",onclick:()=>{ui.step++;start();room.redraw()}},`Hear ${steps[ui.step+1]}s for 200 fewer points`)],
        !reveal&&mine&&h("p.kick",{},room.solo?"":"Waiting for the others"),
        reveal&&h("button",{"data-quiet":"",style:"min-height:54px",onclick:()=>play(q.s,30).catch(()=>{})},"Play the song"),
        reveal&&(host?h("button.go",{onclick:()=>r+1<qs.length?room.put({"meta/round":r+1,"meta/reveal":false,"meta/roundAt":room.now()+LEAD*1000}):room.put({"meta/phase":"done"})},r+1<qs.length?"Next song":"See results"):h("p.kick",{},"The host starts the next song."))),
      !room.solo&&h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",s.answers?.[r]?.[t.uid]&&!reveal?" ✓":"",reveal&&rounds[r][t.uid].pts?` ${rounds[r][t.uid].pts>0?"+":""}${num(rounds[r][t.uid].pts)}`:""),h("b",{},num(t.pts)))))))];
}
