// The songs lobby: every setting, and the games to pick from. The page itself is in frame.js, shared with the anime draft.
import {DB,h,num,store} from "./core.js";
import {artFor,frame,smallCards} from "./frame.js";
import {unlock} from "./clips.js";
import {ratings} from "./taste.js";
import {follow,forget,heardBy,myHeard} from "./heard.js";
import {leadOf} from "./ask.js";
import {startPlaylist} from "./playlist.js";
import {BASE,CLIPS,FULL,FILTERS,GROUPS,GRUDGE,HINTS,KINDS,MIXES,MIX_SETS,SCORES,GAPS,PRESETS,ROUNDS,RULES,TIERS,TIMES,WHO,buildRounds,cfgOf,fam,poolOf,rulesFor,showsIn,sid,songsUp} from "./quiz.js";

export const WHEEL=6.5; // seconds: the house rule wheel before the first song
export const mixCfg=()=>({...BASE,...PRESETS.mix[2],...store.get("club-mix-cfg2",{})}); // the playlist draft remembers its own settings
const ui={},SCORING=["score","gap","win"]; // how the playlist draft is scored: separate from which kind it is
const YEARS=[1980,1990,2000,2005,2010,2015,2020,2024];
const GENRE_LIST=["Action","Adventure","Comedy","Drama","Fantasy","Horror","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Suspense","Ecchi"];
const chosen=(c,rule,n)=>[c.mode==="mix"&&`${c.each} songs for each player`,c.mode==="mix"&&`${songsUp(c,n)} songs come up`,c.mode==="mix"&&`${SCORES[c.score]?.[0]}${c.score==="old"?"":`, ${GAPS.find(([k])=>k===c.gap)?.[1].toLowerCase()} gap`}`,c.mode==="mix"&&MIX_SETS.slice(3).filter(([k])=>c[k]!==BASE[k]).map(([k,t,l])=>`${t.toLowerCase()}: ${String(l.find(x=>x[0]===c[k])?.[1]).toLowerCase()}`).join(", "),c.tiers.map(t=>TIERS[t]).join(", "),c.mode!=="mix"&&`${c.rounds} songs`,c.mode==="bid"&&`${HINTS[c.hints]?.[0].toLowerCase()} hints`,!c.mode&&c.kinds.length<6&&c.kinds.map(k=>KINDS[k]).join(", "),!c.mode&&(c.clip===FULL?"full clips":`${c.clip}-second clips`),!c.mode&&c.clip!==FULL&&`${c.time} seconds to answer`,c.labels.length&&c.labels.map(l=>FILTERS[l]).join(", "),c.genres.length&&c.genres.join(", "),(c.from||c.to)&&`${c.from||"any year"} to ${c.to||"now"}`,rule==="wheel"?"a random house rule":RULES[rule]&&RULES[rule][0]].filter(Boolean);
// Everything the host can change. Everyone else gets the same page without the buttons.
function settings(room,players,x){
  const cfg=cfgOf(room.state.meta),save=v=>{const next={...cfg,...v};store.set("club-songs-cfg2",next);if(next.mode==="mix")store.set("club-mix-cfg2",next);room.put({"meta/cfg":next})},flip=(l,x)=>l.includes(x)?l.filter(y=>y!==x):[...l,x],same=p=>Object.keys(BASE).every(k=>SCORING.includes(k)||JSON.stringify({...BASE,...p}[k])===JSON.stringify(cfg[k]));
  const chips=(name,all,on,pick)=>h("div.set",{},h("h3",{},name),h("div.chips-set",{role:"group","aria-label":name},all.map(([k,t])=>h("button",{"aria-pressed":String(on(k)),onclick:()=>pick(k)},t)))),pickOne=(k,all)=>[all,x=>cfg[k]===x,x=>save({[k]:x})];
  const year=(k,t)=>h("label",{},t,h("select",{id:"year-"+k,onchange:e=>save({[k]:+e.target.value})},h("option",{value:0},k==="from"?"Any":"Now"),YEARS.map(y=>h("option",{value:y,selected:cfg[k]===y},y))));
  x.watch(); // the draft and the questions about you need everyone's ratings when a game starts
  const mix=cfg.mode==="mix",bid=!!cfg.mode,alone=bid&&players.length<2,need=mix?cfg.each*players.length+players.length:cfg.rounds,rulesHere=[...rulesFor(players,cfg)];
  const shown=document.querySelector("details.custom");if(shown)ui.custom=shown.open; // a redraw right after opening it must not close it again
  const d=h("details.custom",{open:!!ui.custom,ontoggle:e=>ui.custom=e.target.open},h("summary",{},"Customize"),h("div.sets",{},
    chips("How hard to recognize",[1,2,3,4].map(k=>[k,TIERS[k]]),k=>cfg.tiers.includes(k),k=>{const t=flip(cfg.tiers,k).sort();t.length&&save({tiers:t})}),
    !room.solo&&chips("Who has seen the show",Object.entries(WHO),...pickOne("who").slice(1)),
    chips("Only songs that are",Object.entries(FILTERS).filter(([k])=>k===GRUDGE||DB.songs.some(s=>s.lb?.includes(k))),k=>cfg.labels.includes(k),k=>save({labels:flip(cfg.labels,k)})),
    chips("Only from these genres",GENRE_LIST.map(g=>[g,g]),k=>cfg.genres.includes(k),k=>save({genres:flip(cfg.genres,k)})),
    h("div.set",{},h("h3",{},"Years"),h("div.row",{},year("from","From"),year("to","To"))),
    mix&&MIX_SETS.slice(2).map(([k,t,l])=>[chips(t,l,...pickOne(k).slice(1)),k==="each"&&!alone&&h("p.small",{},`${songsUp(cfg,players.length,showsIn(poolOf(players,cfg)))} songs come up for ${cfg.each*players.length} places, so choose what to skip.`)]),
    !bid&&h("div.set.kinds",{},h("h3",{},"Questions"),Object.entries(GROUPS).slice(0,bid?1:9).map(([name,l])=>h("div",{},h("p.small",{},name),h("div.chips-set",{role:"group","aria-label":name},l.map(k=>h("button",{"aria-pressed":String(cfg.kinds.includes(k)),onclick:()=>{const t=flip(cfg.kinds,k);t.length&&save({kinds:t})}},KINDS[k])))))),
    !mix&&chips("Songs",ROUNDS.map(n=>[n,n]),...pickOne("rounds").slice(1)),!bid&&chips("Clip length",CLIPS.map(n=>[n,n===FULL?"Full clip":`${n}s`]),...pickOne("clip").slice(1)),!bid&&cfg.clip===FULL&&h("p.small",{},"All 30 seconds play straight through. The faster you answer, the more you score."),!bid&&cfg.clip!==FULL&&chips("Time to answer",TIMES.map(n=>[n,`${n}s`]),...pickOne("time").slice(1)),
    !mix&&chips("Special cards",[[true,"On"],[false,"Off"]],...pickOne("cards").slice(1)),
    !mix&&h("div.set",{},h("h3",{},"House rule"),h("select",{id:"song-rule","aria-label":"House rule",onchange:e=>save({rule:e.target.value})},[["none","Off"],["wheel","Spin the wheel"],...Object.entries(RULES).filter(([k])=>!bid||rulesHere.includes(k)||k===cfg.rule).map(([k,[t]])=>[k,t])].map(([k,t])=>h("option",{value:k,selected:cfg.rule===k},t))),RULES[cfg.rule]&&h("p.small",{},RULES[cfg.rule][1])),
    myHeard(room.me()?.list)&&h("div.set",{},h("h3",{},"Songs you've heard"),h("p.small",{},mix?"A draft only brings songs that nobody in the room has heard, for as long as there are any.":"About 4 of 5 songs in a game are new to everyone in the room. When a show comes back, it brings a song you haven't heard yet, if it has one."),h("button.forget",{onclick:()=>{if(!ui.sure){ui.sure=true;setTimeout(()=>{ui.sure=false;room.redraw()},4000)}else{ui.sure=false;forget()}room.redraw()}},ui.sure?"Sure? Tap again":"Forget what I've heard"))));
  const pool=poolOf(players,cfg,cfg.rule),shows=showsIn(pool),can=cfg.rule==="none"||cfg.rule==="wheel"||rulesFor(players,cfg).includes(cfg.rule),ok=shows>=need&&can&&!alone,heard=heardBy(players),fresh=pool.filter(s=>!heard.has(sid(s))).length;
  const start=()=>{unlock();if(mix)return startPlaylist(room,players,cfg,heard);const left=rulesFor(players,cfg),rule=cfg.rule==="wheel"?left[Math.floor(Math.random()*left.length)]||"none":cfg.rule,qs=buildRounds(players,cfg,rule,room.state.meta.seed,null,heard,ratings());
    room.put({"meta/rule":rule,"meta/qs":qs,"meta/round":0,"meta/reveal":false,"meta/roundAt":room.now()+(leadOf(qs[0])+(rule==="none"?0:WHEEL))*1000,"meta/phase":"play"})};
  const now=nowOf(cfg),games=Object.entries(PRESETS).filter(([,g])=>!g[2].mode||!room.solo);
  const status=ok&&fresh<pool.length?`${num(fresh)} of ${num(pool.length)} songs are new to ${players.length>1?"all of you":"you"}`:ok?`${num(pool.length)} songs from ${shows} shows match`:alone?(room.solo?"This one needs a friend":"Waiting for one more player"):!can?`${RULES[cfg.rule][0]} doesn't work with these settings or players.`:shows?`Only ${shows} ${shows===1?"show matches":"shows match"}, and you need ${need}. Loosen something.`:"Nothing matches. Loosen something.";
  return{bad:!ok&&!alone,status,start:h("button.go",{disabled:!ok,onclick:start},"Start"),
    inside:[bid&&!mix&&h("div.set",{},h("h3",{},"Hints"),h("div.mixes.four",{role:"group","aria-label":"Hints"},Object.entries(HINTS).map(([k,[t,say]])=>h("button",{"aria-pressed":String(cfg.hints===k),onclick:()=>save({hints:k})},h("b",{},t),h("span",{},say))))),
      mix&&h("div.set",{},h("h3",{},"Which kind of draft?"),h("div.mixes",{role:"group","aria-label":"Playlist draft"},Object.values(MIXES).map(([t,say,v])=>h("button",{"aria-pressed":String(same(v)),onclick:()=>save({...BASE,...v,...Object.fromEntries(SCORING.map(k=>[k,cfg[k]]))})},h("b",{},t),h("span",{},say))))),
      mix&&h("div.set.scoring",{},chips("Scoring",Object.entries(SCORES).map(([k,[t]])=>[k,t]),...pickOne("score").slice(1)),h("p.small",{},SCORES[cfg.score]?.[1]),cfg.score!=="old"&&chips("Gap between good and great songs",GAPS,...pickOne("gap").slice(1))),d],
    others:smallCards("Game",games.map(([k,[title,say,v]])=>({title,say,pic:art(k),on:k===now,go:()=>save(k==="mix"?mixCfg():{...BASE,...v})})))}}

// Which game the settings are closest to: the one that matches exactly, or the one they started from
const nowOf=cfg=>{if(cfg.mode)return cfg.mode;if(cfg.who==="open"&&cfg.tiers.length===4&&!cfg.labels.length&&cfg.kinds.length>5)return"all";const like=(v,ks)=>ks.every(k=>JSON.stringify({...BASE,...v}[k])===JSON.stringify(cfg[k])),l=Object.entries(PRESETS).filter(([k,g])=>!g[2].mode&&k!=="all");
  return l.find(([,g])=>like(g[2],Object.keys(BASE)))?.[0]||l.slice(1).find(([,g])=>like(g[2],Object.keys(g[2]).filter(k=>k!=="tiers"&&k!=="who")))?.[0]||"quick"};
// Each game's picture: the best-known show with a song that fits it, never the same show twice
let arts=null;
function art(k){
  if(!arts){arts={};const used=new Set(),people=DB.people.map(p=>({list:p.user,name:p.user}));
    for(const [g,[,,v]] of Object.entries(PRESETS)){const l=poolOf(people,{...BASE,...v},"none").filter(s=>DB.anime[s.id].b&&!used.has(fam(s))).sort((a,b)=>(g==="hate"?0:b.love-a.love)||DB.anime[b.id].p-DB.anime[a.id].p),s=l[0]||DB.songs[0];used.add(fam(s));arts[g]=artFor({...DB.anime[s.id],id:s.id})}}
  return arts[k]}
const minutes=(cfg,n)=>Math.max(2,Math.round((cfg.mode==="mix"?songsUp(cfg,n)*({relaxed:22,normal:18,fast:14}[cfg.pace]||18)+25:cfg.rounds*(cfg.mode==="bid"?46:cfg.clip===FULL?34:Math.min(cfg.time,22)+6))/60));

// ---- the lobby itself
export function lobby(room,later,x){
  // Everyone puts what they've heard next to their name, so the host can pick songs that are new to the whole room
  const me=room.me();follow(me?.list,()=>{if(myHeard(me?.list)!==ui.known){ui.known=myHeard(me?.list);room.redraw?.()}});const mine=myHeard(me?.list);if(me&&(me.heard||"")!==mine&&!ui.sending){ui.sending=true;room.put({[`players/${room.uid}/heard`]:mine||null}).catch(()=>{}).finally(()=>setTimeout(()=>ui.sending=false,300))}
  const {meta}=room.state,cfg=cfgOf(meta),host=room.isHost(),players=room.players(),here=players.filter(p=>p.online),boss=players.find(p=>p.uid===meta.host),set=host?settings(room,here,x):null,now=nowOf(cfg),[title,say]=PRESETS[now],needs=cfg.mode?2:1;
  return frame(room,{color:"green",onclick:unlock,pic:art(now),title,say,
    facts:[["Time",`About ${minutes(cfg,Math.max(needs,here.length))} min`],["Players",needs>1?"2 or more":"Any number"],["To win",cfg.mode==="mix"?(here.length>2&&cfg.win==="votes"?"Best playlist":"Most points"):room.solo?"60% right":"Most points"]],
    inside:host?set.inside:h("p.picked-set",{},chosen(cfg,cfg.rule,Math.max(needs,here.length)).map(c=>h("span",{},c))),below:host&&[h("h3",{},"Pick a game"),set.others],
    status:host?set.status:here.length<needs?"Waiting for one more player":`Waiting for ${boss?.name||"the host"} to start`,bad:set?.bad,start:set?.start,
    empty:room.solo?0:Math.max(here.length<3?1:0,2-here.length),guestText:"No list here? Join as a guest and tick the shows you know."})}
