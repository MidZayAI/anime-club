import {DB,DONE,h,paint,person,rng,shuffle,store} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {list} from "./draft.js";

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
// Rounds where at least half the room got it right hurt the demon.
const wins=s=>list(s.meta.qs).filter((_,r)=>{const a=Object.values(s.answers?.[r]||{});return a.length&&(r<s.meta.round||s.meta.reveal)&&a.filter(x=>x.ok).length>=Math.max(1,Object.values(s.players).filter(p=>p.online).length/2)}).length;

// ---- audio: one player, unlocked by a tap, with a fresh Deezer link per song (links expire after about 15 minutes)
const audio=new Audio();audio.preload="auto";let stopAt=null,unlocked=false;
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

function boss(ko,mad){
  const eye=x=>ko?`<path d="M${x-13} 118l26 24m0-24l-26 24" stroke="#121216" stroke-width="8" stroke-linecap="round"/>`:`<ellipse cx="${x}" cy="132" rx="20" ry="${mad?15:20}" fill="#fff"/><circle cx="${x}" cy="135" r="9" fill="#121216"/><path d="M${x-26} ${x<160?108:120}L${x+26} ${x<160?120:108}" stroke="#121216" stroke-width="11" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 320 270" role="img" aria-label="The Karaoke Demon"><path d="M88 78Q46 56 54 6Q98 18 128 60ZM232 78Q274 56 266 6Q222 18 192 60Z" fill="#fff"/><path d="M30 270Q40 206 110 200H210Q280 206 290 270Z" fill="#1733c4"/><rect x="72" y="44" width="176" height="190" rx="82" fill="#2f55ff"/><path d="M196 50Q248 70 248 126V152Q248 220 184 233Q216 190 216 130Q216 80 196 50Z" fill="#1733c4"/><path d="M66 130Q66 36 160 36T254 130" fill="none" stroke="#121216" stroke-width="13"/><rect x="50" y="108" width="34" height="64" rx="17" fill="#ff4d5e"/><rect x="236" y="108" width="34" height="64" rx="17" fill="#ff4d5e"/>${eye(124)}${eye(196)}${ko?`<ellipse cx="160" cy="196" rx="18" ry="13" fill="#121216"/>`:`<path d="M112 172Q160 190 208 172Q204 222 160 224Q116 222 112 172Z" fill="#121216"/><path d="M124 176l10 22 10-18zM176 180l10 18 10-22z" fill="#fff"/>`}<path d="M232 270L216 226 238 216 262 270Z" fill="#121216"/><circle cx="222" cy="206" r="24" fill="#d9d9e0"/><path d="M207 198l30 20M215 188l26 18" stroke="#8b8b98" stroke-width="4"/></svg>`}
function stage(s,big,cls=""){const need=Math.ceil(list(s.meta.qs).length*.6),hp=Math.max(0,1-wins(s)/need),e=h("div.stage"+cls,{style:paint("#ffd60a")});e.innerHTML=boss(hp===0,hp<.4);
  e.prepend(h("div.hp",{title:"Demon's health"},h("i",{style:`width:${hp*100}%;background:#ff4d5e`})));e.append(big);return e}
const youtube=(s)=>h("a",{href:"https://www.youtube.com/results?search_query="+encodeURIComponent(`${s.n} ${s.by} ${DB.anime[s.id].t}`),target:"_blank",rel:"noopener"},"YouTube");

export function songsHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"song-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",style:"text-transform:uppercase;width:110px"});
  const make=solo=>{unlock();createRoom("songs",{level:store.get("club-level","normal"),rounds:10},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")};
  if(!DB.songs.length)return h("section.wrap.sec",{},h("h1",{},"Song rooms"),h("p.lead",{},"No songs loaded yet. Run tools/songs.py to build the list."));
  return h("section.wrap.sec.stack",{},h("h1",{},"Name that anime"),h("p.lead",{},`Everyone hears the same clip and picks from 4 anime. ${DB.songs.length} openings and endings, all from shows your group has finished.`),
    h("div.row",{},h("button.go",{onclick:()=>make(false)},"Start a room"),h("button",{onclick:()=>make(true)},"Play alone"),h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();unlock();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"song-code"},"or join"),code,h("button",{},"Join"))),err,
    h("p.mute",{},"Clips are 30-second previews from Deezer, which picks the part of the song, so you may get the chorus rather than the TV intro."));
}
const ui={};
export function songRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),host=room.isHost(),players=room.players(),here=players.filter(p=>p.online);
  if(ui.room!==room.code+meta.seed)Object.assign(ui,{room:room.code+meta.seed,round:-1,step:0,played:false,msg:"",bad:false});
  if(!me)return h("section.wrap.sec.cols",{onclick:unlock},joinForm(room,{guestText:"No list here? Join as a guest and tick the shows you know."}),h("div",{},h("h1",{},"Song room"),h("p.lead",{},room.solo?"Just you against the Karaoke Demon.":`${here.length} in the room`)));
  if(meta.phase==="lobby"){
    const known=new Set(String(me.knows||"").split(",").filter(Boolean).map(Number)),shows=byFame().slice(0,120);
    return h("section.wrap.sec.stack",{onclick:unlock},h("div.cols",{},room.solo?h("div",{},h("h1",{},"Play alone"),h("p.lead",{},"Beat the Karaoke Demon by getting 60% right.")):invite(room),
      h("div.stack",{},!room.solo&&h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)")))),
      host?h("div.panel.stack",{},h("div.row",{role:"group","aria-label":"Difficulty"},Object.entries(LEVELS).map(([k,[t]])=>h("button",{style:"background:"+(meta.level===k?"":"var(--bg)"),"aria-pressed":String(meta.level===k),onclick:()=>{store.set("club-level",k);room.put({"meta/level":k})}},t))),h("p.mute",{},LEVELS[meta.level][1]),
        h("div.row",{role:"group","aria-label":"Rounds"},[10,15].map(n=>h("button",{style:"background:"+(meta.rounds===n?"":"var(--bg)"),"aria-pressed":String(meta.rounds===n),onclick:()=>room.put({"meta/rounds":n})},n+" songs"))),
        h("button.go",{onclick:()=>{unlock();room.put({"meta/qs":buildRounds(here,meta.level,meta.rounds,meta.seed),"meta/round":0,"meta/reveal":false,"meta/roundAt":room.now()+LEAD*1000,"meta/phase":"play"})}},"Start")):h("p.mute",{},`${LEVELS[meta.level][0]}, ${meta.rounds} songs. Waiting for the host to start.`))),
      !me.list&&h("div.stack",{},h("h2",{},"Which of these do you know?"),h("div.known",{"data-keep":"known"},shows.map(f=>h("label",{},h("input",{type:"checkbox",checked:known.has(f),onchange:e=>{e.target.checked?known.add(f):known.delete(f);room.put({[`players/${room.uid}/knows`]:[...known].join(",")})}}),title(f))))));
  }
  const qs=list(meta.qs),table=standings(s),board=h("div.board",{},table.map(t=>h("div",{},h("span",{style:paint(seatColor({uid:t.uid,...t.p}))},h("span.dot"),t.p.name,t.p.online?"":" (left)",meta.phase==="play"&&s.answers?.[meta.round]?.[t.uid]?" ✓":""),h("b",{},t.pts.toLocaleString("en-US")))));
  if(meta.phase==="done"){
    hushOnce();const won=wins(s)>=Math.ceil(qs.length*.6),top=table[0];
    return h("section.wrap.sec.stack",{},stage(s,h("h1",{},won?"Demon defeated!":"The demon wins")),h("h2",{},room.solo?`${top.right} of ${qs.length} right, ${top.pts.toLocaleString("en-US")} points`:`${top.p.name} takes it with ${top.pts.toLocaleString("en-US")} points`),!room.solo&&board,
      h("h2",{style:"margin-top:20px"},"Every song"),h("div",{},qs.map((q,i)=>{const x=songOf(q),a=s.answers?.[i]?.[room.uid];return h("div.fight",{},h("img",{src:DB.anime[x.id].c,alt:"",loading:"lazy"}),h("div",{},h("h3",{},x.n),h("p.small.mute",{},`${x.by}. ${DB.anime[x.id].t}, ${x.k==="OP"?"opening":"ending"}. `,youtube(x))),h("span.row",{},h("span",{},a?.ok?"✓":"✗"),h("button",{"aria-label":"Play "+x.n,onclick:e=>{const b=e.currentTarget;play(x.dz,30).catch(()=>b.textContent="No clip")}},"Play")))})),
      h("div.row",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("songs",{level:meta.level,rounds:meta.rounds},room.solo);if(!room.solo)room.put({"meta/next":c})}},"Play again"),h("a.btn",{href:"#songs"},"Leave")));
  }
  const r=meta.round,q=qs[r],song=songOf(q),f=fam(song),mine=s.answers?.[r]?.[room.uid],steps=LEVELS[meta.level][2],reveal=meta.reveal;
  if(ui.round!==r){Object.assign(ui,{round:r,step:0,played:false,msg:"",bad:false,advance:false});hush();cue(song.dz).catch(()=>{ui.bad=true;room.redraw()});if(qs[r+1])link(songOf(qs[r+1]).dz).catch(()=>{})}
  const start=()=>play(song.dz,steps[ui.step]).then(()=>{ui.msg="";ui.bad=false},e=>{if(e.name==="AbortError")return;e.name==="NotAllowedError"?ui.msg="tap":ui.bad=true;room.redraw()});
  const reply=o=>{const t=(room.now()-meta.roundAt)/1000,ok=o===f,run=table.find(x=>x.uid===room.uid).run+1;room.put({[`answers/${r}/${room.uid}`]:{o,ok,pts:ok?pointsFor(ui.step,t,run):0}},[`answers/${r}/${room.uid}`]).catch(()=>{})};
  const count=h("h1",{style:"min-height:1.2em"}),bar=h("i",{style:"width:100%"}),all=here.length>0&&here.every(p=>s.answers?.[r]?.[p.uid]);
  const buttons=q.opts.map(o=>h("button"+(reveal?(o===f?".good":mine?.o===o?".bad":""):mine?.o===o?".mine":""),{disabled:!!mine||reveal||room.now()<meta.roundAt,onclick:()=>{unlock();reply(o)}},title(o)));
  const tick=()=>{const t=(room.now()-meta.roundAt)/1000;
    if(!reveal){if(t<0)count.textContent=Math.ceil(-t);else{if(!ui.played){ui.played=true;start();if(!mine)buttons.forEach(b=>b.disabled=false)}count.textContent=mine?"Locked in":"Name it!"}
      bar.style.width=Math.min(100,Math.max(0,100-t/LIMIT*100))+"%";
      if(host&&!ui.advance&&(all||t>LIMIT)){ui.advance=true;setTimeout(()=>room.put({"meta/reveal":true}).catch(()=>ui.advance=false),all?500:0)}}};
  if(reveal){ui.advance=false;count.textContent=mine?.ok?`+${mine.pts}`:mine?"Not this time":"Too slow"}
  tick();if(!reveal)later(setInterval(tick,100));
  return h("section.wrap.stack",{style:paint(seatColor({uid:room.uid,...me}))+";padding-block:14px 40px"},stage(s,count,reveal&&mine?.ok?".hit":""),h("div.row",{style:"justify-content:space-between"},h("b",{},`Song ${r+1} of ${qs.length}`),h("span.mute",{},table.find(x=>x.uid===room.uid).run>1?`${table.find(x=>x.uid===room.uid).run} in a row`:"")),!reveal&&h("div.time",{},bar),
    ui.msg==="tap"&&h("button.go",{onclick:()=>{unlocked=true;start().then(()=>room.redraw())}},"Tap to turn on sound"),ui.bad&&!reveal&&h("p.panel",{},`This clip won't play here, so here's a hint: "${song.n}" by ${song.by}.`),
    h("div.opts",{},buttons),
    !reveal&&!mine&&h("div.row",{},h("button",{onclick:start},`Replay ${steps[ui.step]}s`),steps[ui.step+1]&&h("button",{onclick:()=>{ui.step++;start();room.redraw()}},`Hear ${steps[ui.step+1]}s for 200 fewer points`)),
    reveal&&h("div.panel.fight",{style:"border:0"},h("img",{src:DB.anime[song.id].c,alt:""}),h("div",{},h("h3",{},song.n),h("p",{},`${song.by}. ${DB.anime[song.id].t}, ${song.k==="OP"?"opening":"ending"}.`)),h("button",{onclick:()=>play(song.dz,30).catch(()=>{})},"Play it")),
    reveal&&host&&h("button.go",{onclick:()=>r+1<qs.length?room.put({"meta/round":r+1,"meta/reveal":false,"meta/roundAt":room.now()+LEAD*1000}):room.put({"meta/phase":"done"})},r+1<qs.length?"Next song":"See results"),reveal&&!host&&h("p.mute",{},"The host starts the next song."),
    !room.solo&&board);
}
function hushOnce(){if(ui.hushed!==ui.room){ui.hushed=ui.room;hush()}}
