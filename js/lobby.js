// The songs lobby: who's here, what you're playing, and Start. The host sees the controls, everyone else sees the same page without them.
import {DB,h,num,paint,store,tone} from "./core.js";
import {invite,joinForm,seatColor} from "./room.js";
import {unlock} from "./clips.js";
import {leadOf} from "./ask.js";
import {startPlaylist} from "./playlist.js";
import {textureOf} from "./songcard.js";
import {BASE,CLIPS,FULL,FILTERS,GROUPS,GRUDGE,KINDS,MIXES,MIX_SETS,PRESETS,ROUNDS,RULES,TIERS,TIMES,WHO,buildRounds,cfgOf,fam,poolOf,rulesFor,showsIn} from "./quiz.js";

export const WHEEL=6.5; // seconds: the house rule wheel before the first song
export const mixCfg=()=>({...BASE,...PRESETS.mix[2],...store.get("club-mix-cfg",{})}); // the playlist draft remembers its own settings
const ui={};
const YEARS=[1980,1990,2000,2005,2010,2015,2020,2024];
const GENRE_LIST=["Action","Adventure","Comedy","Drama","Fantasy","Horror","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Suspense","Ecchi"];
const chosen=(c,rule)=>[c.mode==="mix"&&`${c.each} songs for each player`,c.mode==="mix"&&MIX_SETS.slice(1).filter(([k])=>c[k]!==BASE[k]).map(([k,t,l])=>`${t.toLowerCase()}: ${String(l.find(x=>x[0]===c[k])?.[1]).toLowerCase()}`).join(", "),c.tiers.map(t=>TIERS[t]).join(", "),c.mode!=="mix"&&`${c.rounds} songs`,!c.mode&&c.kinds.length<6&&c.kinds.map(k=>KINDS[k]).join(", "),!c.mode&&(c.clip===FULL?"full clips":`${c.clip}-second clips`),!c.mode&&c.clip!==FULL&&`${c.time} seconds to answer`,c.labels.length&&c.labels.map(l=>FILTERS[l]).join(", "),c.genres.length&&c.genres.join(", "),(c.from||c.to)&&`${c.from||"any year"} to ${c.to||"now"}`,rule==="wheel"?"a random house rule":RULES[rule]&&RULES[rule][0]].filter(Boolean);
// Everything the host can change. Everyone else gets the same page without the buttons.
function settings(room,players,x){
  const cfg=cfgOf(room.state.meta),save=v=>{const next={...cfg,...v};store.set("club-songs-cfg2",next);if(next.mode==="mix")store.set("club-mix-cfg",next);room.put({"meta/cfg":next})},flip=(l,x)=>l.includes(x)?l.filter(y=>y!==x):[...l,x],same=p=>JSON.stringify({...BASE,...p})===JSON.stringify(Object.fromEntries(Object.keys(BASE).map(k=>[k,cfg[k]])));
  const chips=(name,all,on,pick)=>h("div.set",{},h("h3",{},name),h("div.chips-set",{role:"group","aria-label":name},all.map(([k,t])=>h("button",{"aria-pressed":String(on(k)),onclick:()=>pick(k)},t)))),pickOne=(k,all)=>[all,x=>cfg[k]===x,x=>save({[k]:x})];
  const year=(k,t)=>h("label",{},t,h("select",{id:"year-"+k,onchange:e=>save({[k]:+e.target.value})},h("option",{value:0},k==="from"?"Any":"Now"),YEARS.map(y=>h("option",{value:y,selected:cfg[k]===y},y))));
  if(cfg.mode==="mix")x.watch(); // the draft needs everyone's ratings when it starts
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
  const now=nowOf(cfg),games=Object.entries(PRESETS).filter(([,g])=>!g[2].mode||!room.solo);
  const status=ok?`${num(pool.length)} songs from ${shows} shows match`:alone?(room.solo?"This one needs a friend":"Waiting for one more player"):!can?`${RULES[cfg.rule][0]} doesn't work with these settings or players.`:shows?`Only ${shows} ${shows===1?"show matches":"shows match"}, and you need ${need}. Loosen something.`:"Nothing matches. Loosen something.";
  return{bad:!ok&&!alone,status,start:h("button.go",{disabled:!ok,onclick:start},"Start"),
    inside:[mix&&h("div.set",{},h("h3",{},"Which kind of draft?"),h("div.mixes",{role:"group","aria-label":"Playlist draft"},Object.values(MIXES).map(([t,say,v])=>h("button",{"aria-pressed":String(same(v)),onclick:()=>save({...BASE,...v})},h("b",{},t),h("span",{},say))))),d],
    others:h("div.games",{role:"group","aria-label":"Game"},games.map(([k,[t,say,v]])=>h("button.game."+art(k).tex,{"aria-pressed":String(k===now),style:art(k).style,onclick:()=>save(k==="mix"?mixCfg():{...BASE,...v})},h("i.game-art",{"aria-hidden":"true"}),h("b",{},t),h("span",{},say))))}}

// Which game the settings are closest to: the one that matches exactly, or the one they started from
const nowOf=cfg=>{if(cfg.mode)return cfg.mode;const like=(v,ks)=>ks.every(k=>JSON.stringify({...BASE,...v}[k])===JSON.stringify(cfg[k])),l=Object.entries(PRESETS).filter(([,g])=>!g[2].mode);
  return l.find(([,g])=>like(g[2],Object.keys(BASE)))?.[0]||l.slice(1).find(([,g])=>like(g[2],Object.keys(g[2]).filter(k=>k!=="tiers"&&k!=="who")))?.[0]||"quick"};
// Each game's picture: the best-known show with a song that fits it, never the same show twice
let arts=null;
function art(k){
  if(!arts){arts={};const used=new Set(),people=DB.people.map(p=>({list:p.user,name:p.user}));
    for(const [g,[,,v]] of Object.entries(PRESETS)){const l=poolOf(people,{...BASE,...v},"none").filter(s=>DB.anime[s.id].b&&!used.has(fam(s))).sort((a,b)=>(g==="hate"?0:b.love-a.love)||DB.anime[b.id].p-DB.anime[a.id].p),s=l[0]||DB.songs[0];used.add(fam(s));const a=DB.anime[s.id];
      arts[g]={tex:textureOf(s.id),a,style:`--img:url("${a.b||a.l||a.c}");--col:${a.col||"#7a6cff"}`}}}
  return arts[k]}
const minutes=(cfg,n)=>Math.max(2,Math.round((cfg.mode==="mix"?n*cfg.each*({relaxed:22,normal:18,fast:14}[cfg.pace]||18)+75:cfg.rounds*(cfg.mode==="bid"?38:cfg.clip===FULL?34:Math.min(cfg.time,22)+6))/60));

// ---- the lobby: who's here, what you're playing, and Start
export function lobby(room,later,x){
  const {meta}=room.state,cfg=cfgOf(meta),host=room.isHost(),me=room.uid,players=room.players(),here=players.filter(p=>p.online),boss=players.find(p=>p.uid===meta.host),set=host?settings(room,here,x):null,now=nowOf(cfg),[t,say]=PRESETS[now],needs=cfg.mode?2:1,pic=art(now);
  if(ui.room!==room.code+meta.seed)Object.assign(ui,{room:room.code+meta.seed,change:false});ui.redraw=()=>room.redraw();
  if(ui.change)return shell(null,h("div.lb-change",{},joinForm(room,{guestText:"No list here? Join as a guest and tick the shows you know.",done:()=>{ui.change=false;room.redraw()}}),h("button",{onclick:()=>{ui.change=false;room.redraw()}},"Back")));
  const seat=p=>h("div.seat"+(p.online?"":".left"),{style:paint(seatColor(p))},h("b.name",{},p.name),h("span",{},[p.uid===me&&"You",p.uid===meta.host&&!room.solo&&"Host",!p.online&&"Left"].filter(Boolean).join(", ")||"Ready"),p.uid===me&&h("button",{"data-quiet":"",onclick:()=>{ui.change=true;room.redraw()}},"Switch"));
  const empty=room.solo?0:Math.max(here.length<3?1:0,2-here.length),facts=[["Time",`About ${minutes(cfg,Math.max(needs,here.length))} min`],["Players",needs>1?"2 or more":"Any number"],["To win",cfg.mode==="mix"?(here.length>2&&cfg.win!=="points"?"Best playlist":"Most points"):room.solo?"60% right":"Most points"]];
  return shell(h("div.lb-bar",{},h("p"+(set?.bad?".match.short":".match"),{role:"status"},host?set.status:here.length<needs?"Waiting for one more player":`Waiting for ${boss?.name||"the host"} to start`),set?.start),
    h("div.lb-who",{},h("h2",{},room.solo?"Playing alone":"Who's here"),h("div.board.seats",{},players.map(seat),Array.from({length:empty},()=>h("div.seat.open",{},h("b",{},"Empty seat"),h("span",{},"Send the code")))),!room.solo&&h("div.lb-code",{},invite(room))),
    h("div.lb-what",{},h("h2",{},"What we're playing"),h("div.now-game."+pic.tex,{style:pic.style},h("i.game-art",{"aria-hidden":"true"}),h("i.game-tex",{"aria-hidden":"true"}),h("i.ent-grain",{"aria-hidden":"true"}),
        h("div.now-top",{},h("h1",{},t),h("p.lead",{},say),h("dl",{},facts.map(([a,b])=>h("div",{},h("dt",{},a),h("dd",{},b))))),
        h("div.now-set",{},host?set.inside:h("p.picked-set",{},chosen(cfg,cfg.rule).map(c=>h("span",{},c))))),
      host&&h("h3",{},"Pick a game"),host&&set.others))}
const shell=(bar,...k)=>h("section.block.lobby",{...tone("green"),onclick:unlock},h("i.lb-back",{"aria-hidden":"true"}),h("div.wrap",{},h("div.lb-grid",{},...k)),bar&&h("div.lb-start",{},h("div.wrap",{},bar)))
