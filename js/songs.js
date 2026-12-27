import {DB,DONE,block,h,num,paint,person,rng,shuffle,store,tone,pic} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {list} from "./market.js";
import {quietWhen,sfx} from "./sound.js";
import {confetti} from "./motion.js";

export const LEVELS={easy:["Easy","Famous openings, longer clips",[5,10,20]],normal:["Normal","Most openings and endings",[2,5,10,20]],hard:["Hard","Deep cuts, tiny clips",[1,3,8]]};
const LIMIT=30,LEAD=4; // seconds to answer; countdown before the clip
const fam=s=>DB.anime[s.id].f,title=f=>DB.anime[f].t;
const inLevel=(s,l)=>l==="easy"?s.lv===1:l==="normal"?s.lv<=2:s.lv>=2;
const byFame=()=>[...new Set(DB.songs.map(fam))].sort((a,b)=>DB.anime[b].p-DB.anime[a].p);
const knownBy=p=>new Set(p.list?(person(p.list)?.rows||[]).filter(r=>r.status===DONE).map(r=>r.a.f):String(p.knows||"").split(",").filter(Boolean).map(Number));

// Songs at least half the room should know; if that's too few, the next best-known shows fill in.
export function buildRounds(players,level,rounds,seed){
  const r=rng(seed),sets=players.map(knownBy),hits=f=>sets.filter(s=>s.has(f)).length,need=Math.max(1,players.length/2);
  const songs=shuffle(DB.songs.filter(s=>inLevel(s,level)),r).map(s=>({s,f:fam(s),n:hits(fam(s))}));
  const order=[...songs.filter(x=>x.n>=need),...songs.filter(x=>x.n<need).sort((a,b)=>b.n-a.n||DB.anime[b.f].p-DB.anime[a.f].p)];
  const used=new Set(),pick=order.filter(x=>!used.has(x.f)&&used.add(x.f)).slice(0,rounds);
  const others=byFame(),half=others.filter(f=>hits(f)>=need),bank=half.length>=8?half:others.slice(0,60);
  return shuffle(pick,r).map(({s,f})=>{const g=new Set(DB.anime[f].g),twin=new Set(DB.songs.filter(x=>x.dz===s.dz).map(fam)),near=shuffle(bank.filter(x=>!twin.has(x)),r).map(x=>[x,DB.anime[x].g.filter(k=>g.has(k)).length+r()*3]).sort((a,b)=>b[1]-a[1]);
    return{dz:s.dz,opts:shuffle([f,...near.slice(0,3).map(x=>x[0])],r)}});
}
export const songOf=q=>DB.songs.find(s=>s.dz===q.dz&&q.opts.includes(fam(s)));
export function pointsFor(step,secs,streak){return Math.round((Math.max(250,1000-200*step-15*Math.max(0,secs))+(streak>=3?200:0))/10)*10}
export function standings(s){const rounds=list(s.meta.qs).length;
  return Object.entries(s.players||{}).map(([uid,p])=>{let pts=0,right=0,run=0,best=0;for(let r=0;r<rounds;r++){const a=s.answers?.[r]?.[uid];if(a?.ok){pts+=a.pts;right++;best=Math.max(best,++run)}else if(a||r<s.meta.round)run=0}return{uid,p,pts,right,run,best}}).sort((a,b)=>b.pts-a.pts)}
// ---- audio: one player, unlocked by a tap, with a fresh Deezer link per song (links expire after about 15 minutes)
const audio=new Audio();audio.preload="auto";let stopAt=null,unlocked=false;
quietWhen(()=>stopAt!=null&&!audio.paused); // no sound effects over a clip
for(const e of ["playing","pause","ended"])audio.addEventListener(e,()=>document.querySelector(".card")?.classList.toggle("live",stopAt!=null&&!audio.paused));
audio.addEventListener("timeupdate",()=>{if(stopAt!=null&&audio.currentTime>=stopAt)audio.pause()});
const SILENCE="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
export function unlock(){if(unlocked)return;unlocked=true;audio.src=SILENCE;audio.play().catch(()=>{})}
const links=new Map();
function link(id){const old=links.get(id);if(old&&Date.now()-old.t<6e5)return old.p;
  const p=new Promise((ok,no)=>{const cb="dz"+id+Math.random().toString(36).slice(2,7),s=document.createElement("script"),end=()=>{clearTimeout(t);delete window[cb];s.remove()},t=setTimeout(()=>{end();window[cb]=()=>{};no(Error("slow"))},9000);
    window[cb]=d=>{end();d.preview?ok(d.preview):no(Error("no preview"))};s.onerror=()=>{end();no(Error("blocked"))};s.src=`https://api.deezer.com/track/${id}?output=jsonp&callback=${cb}`;document.head.append(s)});
  links.set(id,{t:Date.now(),p});p.catch(()=>links.delete(id));return p}
async function cue(id){const url=await link(id);if(audio.src!==url){audio.src=url;audio.load()}}
async function play(id,secs){await cue(id);stopAt=secs;audio.currentTime=0;await audio.play()}
export function hush(){audio.pause();stopAt=null}

const youtube=(s)=>h("a",{href:"https://www.youtube.com/results?search_query="+encodeURIComponent(`${s.n} ${s.by} ${DB.anime[s.id].t}`),target:"_blank",rel:"noopener"},"YouTube");

export function songsHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"song-code",maxlength:4,class:"letters",placeholder:"ABCD",autocomplete:"off"});
  const make=solo=>{unlock();createRoom("songs",{level:store.get("club-level","normal"),rounds:10},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")};
  if(!DB.songs.length)return block("green",h("h1",{},"Song rooms"),h("p.lead",{},"No songs loaded yet. Run tools/songs.py to build the list."));
  const step=(t,d,i)=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d));
  return[block("green",h("div.stack.center",{},h("h1",{"data-in":""},"Name that anime"),h("p.lead",{},`Everyone hears the same clip and picks from 4 anime. ${DB.songs.length} openings and endings, all from shows your group has finished.`),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>make(false)},"Start a room"),h("button.go",{onclick:()=>make(true)},"Play alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();unlock();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"song-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("yellow",h("div.g3",{},step("Be quick","1,000 points for an instant answer. They drain while you think."),step("Need more?","Hear a longer clip for 200 fewer points."),step("Get on a run","Three right in a row adds 200 to every answer until you miss."))),
    block("cream",h("p",{},"Clips are 30-second previews from Deezer, which picks the part of the song, so you may get the chorus rather than the TV intro."))];
}
const ui={};
export function songRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),host=room.isHost(),players=room.players(),here=players.filter(p=>p.online);
  if(ui.room!==room.code+meta.seed)Object.assign(ui,{room:room.code+meta.seed,round:-1,step:0,played:false,msg:"",bad:false,over:false});
  const lobby=(...k)=>{const b=block("green",...k);b.onclick=unlock;return b};
  if(!me)return lobby(h("div.g2.wide",{},h("div",{},h("h1",{},room.solo?"Play alone":"Song room"),h("p.lead",{},room.solo?"Get 60% right to win.":`${here.length} in the room`)),joinForm(room,{guestText:"No list here? Join as a guest and tick the shows you know."})));
  if(meta.phase==="lobby"){
    const known=new Set(String(me.knows||"").split(",").filter(Boolean).map(Number)),shows=byFame().slice(0,120);
    return[lobby(h("div.g2.wide",{},room.solo?h("div",{},h("h1",{},"Play alone"),h("p.lead",{},"Get 60% right to win.")):invite(room),
      h("div.stack",{},!room.solo&&h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)")))),
      host?h("div.stack",{},h("div.row",{role:"group","aria-label":"Difficulty"},Object.entries(LEVELS).map(([k,[t]])=>h("button",{"aria-pressed":String(meta.level===k),onclick:()=>{store.set("club-level",k);room.put({"meta/level":k})}},t))),h("p",{},LEVELS[meta.level][1]),
        h("div.row",{role:"group","aria-label":"Rounds"},[10,15].map(n=>h("button",{"aria-pressed":String(meta.rounds===n),onclick:()=>room.put({"meta/rounds":n})},n+" songs"))),
        h("button.go",{onclick:()=>{unlock();room.put({"meta/qs":buildRounds(here,meta.level,meta.rounds,meta.seed),"meta/round":0,"meta/reveal":false,"meta/roundAt":room.now()+LEAD*1000,"meta/phase":"play"})}},"Start")):h("p",{},`${LEVELS[meta.level][0]}, ${meta.rounds} songs. Waiting for the host to start.`)))),
      !me.list&&block("yellow",h("h2.title",{},"Which of these do you know?"),h("div.known",{"data-keep":"known"},shows.map(f=>h("label",{},h("input",{type:"checkbox",checked:known.has(f),onchange:e=>{e.target.checked?known.add(f):known.delete(f);room.put({[`players/${room.uid}/knows`]:[...known].join(",")})}}),title(f)))))];
  }
  if(list(meta.qs).some(q=>!songOf(q)))return block("yellow",h("h1",{},"The site was updated"),h("p.lead",{},"Refresh to get the newest songs and rejoin this game."),h("p",{style:"margin-top:20px"},h("button.go",{onclick:()=>location.reload()},"Refresh")));
  const qs=list(meta.qs),table=standings(s),r=meta.round,mineAt=i=>s.answers?.[i]?.[room.uid];
  const board=h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",meta.phase==="play"&&s.answers?.[r]?.[t.uid]?" ✓":""),h("b",{},num(t.pts)))));
  // One dot per song with your own result. The current one stays blank until the reveal.
  const past=i=>i<r||meta.reveal&&i===r||meta.phase==="done",track=label=>h("div.track",{},qs.map((_,i)=>past(i)?h("i"+(mineAt(i)?.ok?".yes":".no"),{role:"img","aria-label":`Song ${i+1} ${mineAt(i)?.ok?"right":"wrong"}`},mineAt(i)?.ok?"✓":"✗"):h("i"+(i===r?".now":""),{role:"img","aria-label":`Song ${i+1}`})),label&&h("b",{},label));
  if(meta.phase==="done"){
    const top=table[0],you=table.find(t=>t.uid===room.uid),won=room.solo?top.right>=Math.ceil(qs.length*.6):top.uid===room.uid;
    if(!ui.over){ui.over=true;hush();setTimeout(()=>{won?(sfx.win(),confetti()):sfx.lose()},350)}
    return[block(won?"yellow":"coral",h("div.stack.center",{},h("h1",{"data-in":"pop"},room.solo?(won?"You got them!":"So close"):`${top.p.name} takes it`),h("div",{},h("div.big",{},h("span",{"data-count":(room.solo?you:top).pts,"data-tick":"","data-wait":300},num((room.solo?you:top).pts))),h("p.kick",{},room.solo?`points, with ${you.right} of ${qs.length} right`:"points"))),
        h("div",{style:"max-width:640px;margin:28px auto 0;display:grid;gap:16px"},track(),!room.solo&&board,h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("songs",{level:meta.level,rounds:meta.rounds},room.solo);if(!room.solo)room.put({"meta/next":c})}},"Play again"),h("a.btn",{href:"#songs"},"Leave")))),
      block("cream",h("h2.title",{},"Every song"),h("div.g2.wide",{style:"row-gap:0"},qs.map((q,i)=>{const x=songOf(q),a=mineAt(i);return h("div.fight",{"data-in":""},pic(DB.anime[x.id]),h("div",{},h("h3",{},x.n),h("p.small.mute",{},`${x.by}. ${DB.anime[x.id].t}, ${x.k==="OP"?"opening":"ending"}. `,youtube(x))),h("span.row",{},h("span",{"aria-label":a?.ok?"Right":"Wrong"},a?.ok?"✓":"✗"),h("button",{"data-quiet":"","aria-label":"Play "+x.n,onclick:e=>{const b=e.currentTarget;play(x.dz,30).catch(()=>b.textContent="No clip")}},"Play")))})))];
  }
  const q=qs[r],song=songOf(q),show=DB.anime[song.id],f=fam(song),mine=mineAt(r),steps=LEVELS[meta.level][2],reveal=meta.reveal,op=song.k==="OP",run=table.find(x=>x.uid===room.uid)?.run||0;
  if(ui.round!==r){Object.assign(ui,{round:r,step:0,played:false,msg:"",bad:false,advance:false,beep:0,turned:reveal?1:0});hush();cue(song.dz).catch(()=>{ui.bad=true;room.redraw()});if(qs[r+1])link(songOf(qs[r+1]).dz).catch(()=>{});
    for(const u of [show.l||show.c,show.b])if(u)new Image().src=u}
  if(reveal&&!ui.turned){ui.turned=Date.now();hush();sfx.flip();setTimeout(()=>mine?.ok?sfx.right(run):sfx.wrong(),260)}
  const start=()=>play(song.dz,steps[ui.step]).then(()=>{ui.msg="";ui.bad=false},e=>{if(e.name==="AbortError")return;e.name==="NotAllowedError"?ui.msg="tap":ui.bad=true;room.redraw()});
  const reply=o=>{const t=(room.now()-meta.roundAt)/1000,ok=o===f;room.put({[`answers/${r}/${room.uid}`]:{o,ok,pts:ok?pointsFor(ui.step,t,run+1):0}},[`answers/${r}/${room.uid}`]).catch(()=>{})};
  const count=h("h1",{"aria-live":"polite"}),bar=h("i",{style:"width:100%"}),all=here.length>0&&here.every(p=>s.answers?.[r]?.[p.uid]);
  const buttons=q.opts.map(o=>h("button"+(reveal?(o===f?".good":mine?.o===o?".bad":".dim"):mine?.o===o?".mine":""),{disabled:!!mine||reveal||room.now()<meta.roundAt,onclick:()=>{unlock();reply(o)}},title(o),reveal&&(o===f?h("b",{},"✓"):mine?.o===o&&h("b",{},"✗"))));
  const tick=()=>{const t=(room.now()-meta.roundAt)/1000,n=Math.ceil(-t);
    if(!reveal){if(t<0){count.textContent=n;if(n<4&&ui.beep!==n){ui.beep=n;sfx.beep()}}else{if(!ui.played){ui.played=true;start();if(!mine)buttons.forEach(b=>b.disabled=false)}const say=mine?"Locked in":"Name it!";if(count.textContent!==say)count.textContent=say}
      bar.style.width=Math.min(100,Math.max(0,100-t/LIMIT*100))+"%";
      if(host&&!ui.advance&&(all||t>LIMIT)){ui.advance=true;setTimeout(()=>room.put({"meta/reveal":true}).catch(()=>ui.advance=false),all?500:0)}}};
  if(reveal)ui.advance=false;
  tick();if(!reveal)later(setInterval(tick,100));
  const back=reveal&&h("div.face.back",{style:show.col?`--art:${show.col}`:""},show.b&&h("img.banner",{src:show.b,alt:""}),reveal&&pic(show,{src:show.l||show.c,lazy:false}),
    h("div.info",{},h("div.pts",{role:"status"},mine?.ok?`+${num(mine.pts)}`:mine?"Not this time":"Too slow"),h("h2",{},show.t),h("p.kick",{},song.n),h("p",{},song.by),h("div.row",{},h("span.tag",{},op?"Opening":"Ending"),show.y&&h("b",{},show.y))));
  const card=h("div.card"+(op?".op":".ed")+(reveal?".turned":"")+(stopAt!=null&&!audio.paused?".live":""),{style:`--late:${reveal?Math.max(-9e5,ui.turned-Date.now()):0}ms`},h("div",{},
    h("div.face.front",{"aria-hidden":reveal?"true":null},h("div.sky"),h("p.kick",{},"This is an"),h("div.kind",{},op?"Opening":"Ending"),count,h("div.eq",{"aria-hidden":"true"},Array.from({length:22},(_,i)=>h("i",{style:`--n:${i*7%11}`})))),back));
  return[h("section.block",tone(op?"yellow":"night"),h("div.wrap.play",{},track(run>1?`${run} in a row`:""),card,!reveal&&h("div.time",{},bar),
      ui.bad&&!reveal&&h("p.panel",{},`This clip won't play here, so here's a hint: "${song.n}" by ${song.by}.`),
      h("div.opts",{},buttons),
      h("div.act",{},ui.msg==="tap"&&h("button.go",{onclick:()=>{unlocked=true;start().then(()=>room.redraw())}},"Tap to turn on sound"),
        !reveal&&!mine&&ui.msg!=="tap"&&[h("button",{"data-quiet":"",onclick:start},`Replay ${steps[ui.step]}s`),steps[ui.step+1]&&h("button",{"data-quiet":"",onclick:()=>{ui.step++;start();room.redraw()}},`Hear ${steps[ui.step+1]}s for 200 fewer points`)],
        !reveal&&mine&&h("p.kick",{},room.solo?"":"Waiting for the others"),
        reveal&&h("button",{"data-quiet":"",style:"min-height:54px",onclick:()=>play(song.dz,30).catch(()=>{})},"Play the song"),
        reveal&&(host?h("button.go",{onclick:()=>r+1<qs.length?room.put({"meta/round":r+1,"meta/reveal":false,"meta/roundAt":room.now()+LEAD*1000}):room.put({"meta/phase":"done"})},r+1<qs.length?"Next song":"See results"):h("p.kick",{},"The host starts the next song."))),
      !room.solo&&board))];
}
