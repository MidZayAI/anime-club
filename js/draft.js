import {DB,DONE,avg,block,h,paint,person,rng,shuffle,store,tone} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {confetti} from "./motion.js";

export const SLOTS=[["story","Story"],["lead","Main character",1],["rival","Villain or rival",1],["cast","Side cast"],["anim","Animation"],["art","Art style"],["world","World"],["music","Soundtrack"],["fight","Big moments"],["end","Ending"]];
const QUICK=["story","lead","rival","anim","music","end"];
export const slotsFor=m=>m.quick?SLOTS.filter(s=>QUICK.includes(s[0])):SLOTS;
export const THEMES={
  best:["The greatest anime of all time",[]],
  romance:["The best romance",["Romance","Love Triangle","Unrequited Love","Cohabitation","Coming of Age","Shoujo","Drama"]],
  sad:["The saddest anime ever",["Drama","Tragedy","Suspense","Award Winning","Rehabilitation","Coming of Age","Unrequited Love","Philosophy"]],
  hype:["The most hype battle anime",["Action","Super Power","Shounen","Martial Arts","Swordplay","Adventure","Battle Royale","Demons"]],
  comfy:["The comfiest anime",["Slice of Life","Iyashikei","Gourmet","Found Family","Family Life","Rural","School Club","Comedy"]],
  funny:["The funniest anime",["Comedy","Slapstick","Parody","Surreal Comedy","Satire","Meta","Chuunibyou"]],
  dark:["The darkest anime",["Horror","Suspense","Gore","Body Horror","Survival","Tragedy","Revenge","Dystopian","Anti-Hero"]],
  fantasy:["The ultimate fantasy epic",["Fantasy","Adventure","Isekai","Magic","Medieval","Dungeon","Gods","Mythology","Swordplay"]],
  scifi:["The best sci-fi",["Sci-Fi","Space","Cyberpunk","Dystopian","Robots","Aliens","Artificial Intelligence","Real Robot","Super Robot","Time Manipulation"]],
  school:["The best school anime",["School","School Club","Coming of Age","Primarily Teen Cast","Slice of Life","Romance"]],
  weird:["The weirdest anime",["Avant Garde","Surreal Comedy","Meta","Parody","Philosophy","Aliens","Body Horror","Henshin"]]};

// Finished shows, one per franchise, using the season this person scored highest.
export function poolFor(user){const best=new Map();for(const r of person(user)?.rows||[]){if(r.status!==DONE||r.a.x||!r.a.c)continue;const o=best.get(r.a.f);
  if(!o||r.score>o.score||(r.score===o.score&&(r.a.p||0)>(o.a.p||0)))best.set(r.a.f,r)}
  return[...best.values()].sort((x,y)=>y.score-x.score||x.a.t.localeCompare(y.a.t))}

// Snake order: 1 2 3, 3 2 1, 1 2 3 ...
export const seatAt=(order,turn)=>{const n=order.length,r=Math.floor(turn/n),i=turn%n;return order[r%2?n-1-i:i]};
export const list=o=>Object.values(o||{}).filter(Boolean);

// Score out of 100 (see README): own rating 50, everyone else 20, theme 15, fit 15.
export function scoreBuild(user,picks,theme){
  picks=picks.filter(p=>p.id&&DB.anime[p.id]);const blank={own:0,crowd:0,theme:0,fit:0,total:0};if(!picks.length)return blank;
  const rows=person(user)?.rows||[],rated=rows.filter(r=>r.score).map(r=>r.score),A=picks.map(p=>DB.anime[p.id]);
  const mine=new Map(rows.map(r=>[r.a.id,r.score])),tokens=a=>[...new Set([...a.g,...(a.tg||[])])];
  const place=s=>!s||!rated.length?.5:(rated.filter(x=>x<s).length+rated.filter(x=>x===s).length/2)/rated.length;
  const want=THEMES[theme]?.[1]||[],PLAIN=new Set(["Male Protagonist","Female Protagonist","Heterosexual","Shounen","Seinen","Primarily Teen Cast"]);
  const own=50*avg(A.map(a=>place(mine.get(a.id)))),crowd=20*avg(A.map(a=>Math.min(1,Math.max(0,((a.a||a.m*10||65)-55)/30))));
  const fits=want.length?avg(A.map(a=>Math.min(1,tokens(a).filter(t=>want.includes(t)).length/2))):1;
  const bags=A.map(a=>tokens(a).filter(t=>!PLAIN.has(t))),pairs=[];
  for(let i=0;i<bags.length;i++)for(let j=i+1;j<bags.length;j++)pairs.push(Math.min(1,bags[i].filter(t=>bags[j].includes(t)).length/3));
  const s={own,crowd,theme:15*fits,fit:15*avg(pairs)};return{...s,total:s.own+s.crowd+s.theme+s.fit};
}
// Final result: 60% score, 40% share of the votes. With two drafters only spectators' votes count.
export function results(state){
  const {meta}=state,picks=list(state.picks),order=list(meta.order),votes=Object.entries(state.votes||{}).filter(([v,t])=>v!==t&&order.includes(t)&&(order.length>2||!order.includes(v)));
  return order.map(uid=>{const mine=picks.filter(p=>p.uid===uid),p=state.players[uid],s=scoreBuild(p.list,mine,meta.theme),n=votes.filter(v=>v[1]===uid).length;
    return{uid,p,picks:mine,s,votes:n,final:votes.length?.6*s.total+40*n/votes.length:s.total,name:state.builds?.[uid]||`${p.name}'s anime`}}).sort((a,b)=>b.final-a.final||b.s.total-a.s.total);
}
const LIMIT=45;
const free=(state,user)=>poolFor(user).filter(r=>state.claims?.[r.a.f]==null);
const openSlots=(state,uid)=>slotsFor(state.meta).filter(([k])=>!list(state.picks).some(p=>p.uid===uid&&p.slot===k));
export function autoPick(state,turn,uid){const r=rng(state.meta.seed+turn),left=free(state,state.players[uid].list),slot=openSlots(state,uid)[0];
  if(!left.length)return{uid,slot:slot[0],id:0};const a=shuffle(left,r)[0].a;return{uid,slot:slot[0],id:a.id,...(slot[2]&&a.ch?.length?{ch:0}:{})}}

function poster(name,color,picks,meta,extra){
  return h("div.poster",{style:paint(color)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid"+(meta.quick?".quick":""),{},slotsFor(meta).map(([k,label])=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],c=a&&p.ch!=null&&a.ch?.[p.ch];
    return h("figure",{},a?h("img",{src:c?c[1]:a.c,alt:"",loading:"lazy"}):h("div.ph"),h("div",{style:"opacity:.8"},label),a?(c?`${c[0]} (${a.t})`:a.t):"Empty")})),extra)}

export function draftHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"join-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",class:"letters"});
  const start=(meta,solo)=>createRoom("draft",{theme:"best",...meta},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.");
  return[block("yellow",h("div.stack.center",{},h("h1",{"data-in":""},"Build the perfect anime"),h("p.lead",{},"Fill slots like story, main character and soundtrack using shows you've finished. Race your friends for picks, or play alone and beat your best score."),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>start({})},"Draft with friends"),h("button.go",{onclick:()=>start({},true)},"Draft alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"join-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("cobalt",h("div.g2",{},[["With friends","Take turns picking from your own lists. Once someone takes a show, nobody else can have it, sequels included. Then everyone votes: the result is 60% score and 40% votes. With only two drafters, votes count only from people who didn't draft."],["Alone","Each turn deals you 5 shows from the list. Take one and choose its slot, and the rest go back in the pile. You can redeal once a game, so save it for a bad hand."]].map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d))))),
    block("pink",h("h2.title",{"data-in":""},"How you score"),h("div.g4",{},[["50","How highly you rated your picks, measured against your own scores, so harsh critics aren't punished."],["20","What everyone else thinks of them, from AniList."],["15","How well they suit the theme."],["15","How well the parts belong together."]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("div.score",{},b),h("p",{},t)))),
      h("p",{style:"margin-top:24px"},h("a.btn",{href:"#gallery"},"See past builds")))];
}

// ---- playing alone: five shows a turn, one redeal a game. The deal comes from the room's seed, so refreshing can't change it.
export function dealFor(state,uid){const {meta}=state,turn=list(state.picks).length,left=free(state,state.players[uid].list),one=shuffle(left,rng(meta.seed+"deal"+turn));
  return one.slice(meta.redeal===turn&&one.length>=10?5:0).slice(0,5)}
const bestKey=(l,m)=>`${l}|${m.theme}|${m.quick?6:10}`;
// Saves a finished solo build once and remembers the best score that stood before it.
export function saveSolo(state,uid,at=Date.now()){const {meta}=state,user=state.players[uid].list,saved=store.get("club-solo",[]),old=saved.find(b=>b.id===meta.seed);if(old)return old;
  const key=bestKey(user,meta),bests=store.get("club-best",{}),picks=list(state.picks),final=Math.round(scoreBuild(user,picks,meta.theme).total*10)/10;
  const b={id:meta.seed,name:`${user}'s anime`,by:user,color:person(user).color,theme:meta.theme,quick:!!meta.quick,picks:picks.map(({slot,id,ch})=>({slot,id,...(ch!=null?{ch}:{})})),final,prev:bests[key]??null,at};
  if(b.prev==null||final>b.prev)store.set("club-best",{...bests,[key]:final});store.set("club-solo",[b,...saved].slice(0,40));return b}

const themePick=(meta,room)=>[h("label",{for:"theme"},"Theme",h("select",{id:"theme",onchange:e=>room.put({"meta/theme":e.target.value})},Object.entries(THEMES).map(([k,[t]])=>{const o=h("option",{value:k},t);o.selected=k===meta.theme;return o}))),
  h("div.row",{},h("button",{onclick:()=>room.put({"meta/theme":shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0]})},"Random theme"),h("span.row",{role:"group","aria-label":"Length"},[[false,"10 slots"],[true,"6 slots"]].map(([q,t])=>h("button",{"aria-pressed":String(!!meta.quick===q),onclick:()=>room.put({"meta/quick":q})},t))))];
const castRow=(a,room)=>h("div.cast",{"data-keep":"cast",role:"group","aria-label":"Character"},a.ch.map(([n,img],i)=>h("button",{"aria-pressed":String(i===ui.ch),onclick:()=>{ui.ch=i;room.redraw()}},h("img",{src:img,alt:""}),n)));
const slotRow=(open,room)=>h("div.slots",{role:"group","aria-label":"Slot to fill"},open.map(([k,t])=>h("button",{"aria-pressed":String(k===ui.slot),onclick:()=>{ui.slot=k;room.redraw()}},t)));

function soloDraft(room){
  const s=room.state,{meta}=s,me=room.me(),slots=slotsFor(meta),picks=list(s.picks),turn=picks.length;
  if(meta.phase==="lobby"){
    const size=me?.list?poolFor(me.list).length:0,best=me?.list&&store.get("club-best",{})[bestKey(me.list,meta)];
    return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},"Beat your best"),h("p.lead",{},"Five shows a turn. Take one, choose its slot, and build the highest score you can.")),
      h("div.stack",{},h("div.stack",{style:"gap:8px"},h("b",{},"Whose list?"),h("div.row",{role:"group","aria-label":"List"},DB.people.map(p=>h("button",{"aria-pressed":String(me?.list===p.user),onclick:()=>{store.set("club-list",p.user);room.join({name:p.user,list:p.user})}},p.user)))),
        themePick(meta,room),best!=null&&best!==""&&h("p.kick",{},`Best so far: ${best}`),
        h("button.go",{disabled:size<slots.length,onclick:()=>room.put({"meta/order":[room.uid],"meta/startedAt":room.stamp(),"meta/phase":"play"})},!me?.list?"Pick a list first":size<slots.length?"This list is too short":"Deal me in"))));
  }
  if(!me)return block("yellow",h("h1",{},"That game has ended"),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Back to the draft")));
  const seat=seatColor({uid:room.uid,...me});
  if(meta.phase==="play"){
    if(turn>=slots.length){room.put({"meta/phase":"done"}).catch(()=>{});return block("yellow",h("h1",{},"Adding it up"))}
    if(ui.turn!==turn)Object.assign(ui,{turn,id:null,ch:0,slot:null,err:"",busy:false,dealt:null});
    const hand=dealFor(s,room.uid),open=openSlots(s,room.uid),a=hand.some(r=>r.a.id===ui.id)?DB.anime[ui.id]:null,fresh=ui.dealt!==`${turn}${meta.redeal}`;ui.dealt=`${turn}${meta.redeal}`;
    ui.slot=open.some(o=>o[0]===ui.slot)?ui.slot:open[0][0];const slot=open.find(o=>o[0]===ui.slot),who=slot[2]&&a?.ch?.length;
    if(fresh)sfx.flip();
    const lock=async()=>{ui.busy=true;try{await room.put({["picks/"+turn]:{uid:room.uid,slot:slot[0],id:a.id,at:room.stamp(),...(who?{ch:ui.ch}:{})},["claims/"+a.f]:turn},["picks/"+turn,"claims/"+a.f]);sfx.lock()}catch{ui.busy=false;room.redraw()}};
    return[block("yellow",h("div.stack",{},h("div.row",{style:"justify-content:space-between"},h("div",{},h("h2",{},THEMES[meta.theme][0]),h("p",{},`Pick ${turn+1} of ${slots.length}`)),h("button",{disabled:meta.redeal!=null||poolFor(me.list).length-turn<10,onclick:()=>room.put({"meta/redeal":turn})},meta.redeal!=null?"Redeal used":"Redeal (1 left)")),
        h("div.deal",{role:"group","aria-label":"Your five shows"},hand.map((r,i)=>h("button"+(fresh?".dealt":""),{style:`--n:${i}`,"aria-pressed":String(r.a.id===ui.id),onclick:()=>{ui.id=r.a.id;ui.ch=0;room.redraw()}},h("img",{src:r.a.c,alt:""}),h("b",{},r.a.t),h("span",{},r.score?`You gave it ${r.score}`:"Not scored"),h("span.small",{},r.a.g.slice(0,3).join(", "))))),
        h("b",{},"Which slot?"),slotRow(open,room),who&&castRow(a,room),
        h("button.go",{"data-quiet":"",disabled:!a||ui.busy,onclick:lock},a?`Lock in ${who?a.ch[ui.ch][0]:a.t} for ${slot[1].toLowerCase()}`:"Pick a show"))),
      block("cream",poster("So far",seat,picks,meta))];
  }
  const b=saveSolo(s,room.uid),t=scoreBuild(me.list,picks,meta.theme),beat=b.prev==null||b.final>b.prev,f=n=>n.toFixed(1),parts=[["Your ratings",t.own,50],["Everyone else",t.crowd,20],["Theme",t.theme,15],["Fit",t.fit,15]];
  if(ui.over!==meta.seed){ui.over=meta.seed;setTimeout(()=>{if(room.state?.meta?.seed!==meta.seed||!location.hash.includes("SOLO"))return;beat?(sfx.win(),confetti()):sfx.lose()},4300)}
  return[block("green",h("div.g2.wide",{style:"align-items:center"},h("div",{},h("p.kick",{},THEMES[meta.theme][0]),h("div.big",{style:"font-size:clamp(72px,14vw,170px)"},h("span",{"data-count":f(b.final),"data-wait":2800,"data-len":1300,"data-tick":""},f(b.final))),h("p.say",{style:"font-size:clamp(22px,3vw,36px)","data-in":"pop","data-wait":4200},b.prev==null?"That's the score to beat.":beat?`New best, up from ${b.prev}!`:b.final===b.prev?"Tied your best.":`Your best is still ${b.prev}.`)),
        h("div.tally",{},parts.map(([n,v,max],i)=>h("div",{},h("div.row",{},h("span",{},n),h("span",{},h("span",{"data-count":f(v),"data-wait":i*650,"data-len":600,"data-tick":""},f(v)),` of ${max}`)),h("div.time",{},h("i",{"data-in":"growx","data-wait":i*650,style:`width:${v/max*100}%`})))))),
      h("div.row.center",{style:"margin-top:36px"},h("button.go",{onclick:()=>createRoom("draft",{theme:meta.theme,quick:!!meta.quick},true)},"Play again"),h("a.btn",{href:"#gallery"},"Gallery"))),
    block("cream",h("form.row",{style:"margin-bottom:20px",onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v){store.set("club-solo",store.get("club-solo",[]).map(x=>x.id===meta.seed?{...x,name:v}:x));room.redraw()}}},h("div",{style:"flex:1 1 220px;max-width:420px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:b.name})),h("button",{},"Save name")),poster(b.name,seat,picks,meta))];
}

const ui={};
export function draftRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(room.solo)return soloDraft(room);
  if(ui.room!==room.code)Object.assign(ui,{room:room.code,turn:null,slot:null,id:null,ch:0,q:"",err:"",busy:false,saved:false,cheered:false});
  if(!me)return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},THEMES[meta.theme][0]),h("p.lead",{},`${players.length} in the room`)),joinForm(room,{guestText:meta.phase==="done"?"This draft is over, but you can still look.":"No list here? Join as a guest to watch and vote."})));
  const drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return block("yellow",h("div.g2.wide",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span",{},p.list?"drafting":"voting")))),
    host?h("div.stack",{},themePick(meta,room),
      h("button.go",{disabled:drafters.length<2,onclick:()=>room.put({"meta/order":shuffle(drafters.map(p=>p.uid)),"meta/startedAt":room.stamp(),"meta/phase":"play"})},drafters.length<2?"Needs 2 people with lists":"Start the draft"))
      :h("p",{},`Theme: ${THEMES[meta.theme][0]}. Waiting for the host to start.`))));

  const order=list(meta.order),picks=list(s.picks),turn=picks.length,total=order.length*slotsFor(meta).length;
  if(meta.phase==="play"){
    if(turn>=total){if(host)room.put({"meta/phase":"vote"}).catch(()=>{});return block("yellow",h("h1",{},"That's a wrap"))}
    const now=seatAt(order,turn),cur=s.players[now],mine=now===room.uid,startAt=picks.length?Math.max(...picks.map(p=>p.at||0)):meta.startedAt;
    if(ui.turn!==turn){if(ui.turn!=null&&turn)picks[turn-1].uid===room.uid?sfx.lock():sfx.take();if(mine)setTimeout(sfx.turn,350);Object.assign(ui,{turn,id:null,ch:0,err:"",busy:false,slot:null,beep:0})}
    const bar=h("i"),left=h("span",{style:"font-weight:800;font-variant-numeric:tabular-nums"});
    const tick=()=>{const t=LIMIT-(room.now()-startAt)/1000;bar.style.width=Math.max(0,Math.min(1,t/LIMIT))*100+"%";const n=Math.ceil(t);left.textContent=Math.max(0,n)+"s";if(mine&&n>0&&n<6&&ui.beep!==n){ui.beep=n;sfx.beep()}
      if(t<-.5&&host&&ui.auto!==turn){ui.auto=turn;commit(autoPick(room.state,turn,now)).catch(()=>{})}};
    const commit=p=>{const f=DB.anime[p.id]?.f,map={["picks/"+turn]:{...p,at:room.stamp()}};if(f)map["claims/"+f]=turn;return room.put(map,Object.keys(map))};
    tick();later(setInterval(tick,200));
    const head=h("div.turn",{},h("div.row",{style:"justify-content:space-between"},h("h2",{},mine?"Your pick":`${cur.name} is picking`),left),h("div.time",{},bar),h("p",{},`${THEMES[meta.theme][0]}. Pick ${turn+1} of ${total}.`));
    const boards=h("div.g2.odd",{},order.map(uid=>poster(s.players[uid].name,seatColor({uid,...s.players[uid]}),picks.filter(p=>p.uid===uid),meta)));
    let board=null;
    if(mine){
      const open=openSlots(s,room.uid),all=free(s,me.list);ui.slot=open.some(o=>o[0]===ui.slot)?ui.slot:open[0][0];
      const slot=open.find(o=>o[0]===ui.slot),a=DB.anime[ui.id];
      const pool=h("div.pool",{"data-keep":"pool"}),fill=()=>{const q=ui.q.toLowerCase();pool.replaceChildren(...all.filter(r=>r.a.t.toLowerCase().includes(q)).map(r=>h("button",{"aria-pressed":String(r.a.id===ui.id),onclick:()=>{ui.id=r.a.id;ui.ch=0;room.redraw()}},h("img",{src:r.a.c,alt:"",loading:"lazy"}),h("span",{},r.a.t),h("span.mute",{},r.score?`you: ${r.score}`:"not scored"))));if(!pool.firstChild)pool.append(h("p.mute",{style:"grid-column:1/-1"},"Nothing matches that search."))};fill();
      const lock=async()=>{ui.busy=true;room.redraw();try{await commit({uid:room.uid,slot:slot[0],id:a.id,...(slot[2]&&a.ch?.length?{ch:ui.ch}:{})})}catch{ui.busy=false;ui.id=null;ui.err="That one just got taken, or the connection dropped. Pick again.";room.redraw()}};
      board=h("div.stack",{},slotRow(open,room),
        a&&slot[2]&&a.ch?.length?castRow(a,room):null,
        ui.err&&h("p.err",{role:"alert"},ui.err),
        a&&h("button.go",{"data-quiet":"",disabled:ui.busy,onclick:lock},`Lock in ${slot[2]&&a.ch?.length?a.ch[ui.ch][0]:a.t} for ${slot[1].toLowerCase()}`),
        h("input",{id:"pool-search",type:"search",placeholder:`Search your ${all.length} available shows`,"aria-label":"Search your shows",value:ui.q,oninput:e=>{ui.q=e.target.value;fill()}}),pool);
    }
    return[h("section.block",tone(seatColor({uid:now,...cur})),h("div.wrap",{style:"padding-block:0 40px"},head,board||h("p.lead",{},order.includes(room.uid)?"Think about what you'll grab next. It might not last.":"You're watching this one. You get a vote at the end."))),block("cream",boards)];
  }
  const res=results(s),revealed=meta.phase==="done",voted=s.votes?.[room.uid];
  if(meta.phase==="vote"){
    const eligible=players.filter(p=>p.online&&(order.length>2||!order.includes(p.uid))),n=eligible.filter(p=>s.votes?.[p.uid]).length,can=eligible.some(p=>p.uid===room.uid);
    const show=order.map(uid=>res.find(r=>r.uid===uid));
    return block("pink",h("div.stack",{},h("h1",{},"Which one would you watch?"),h("p.lead",{},THEMES[meta.theme][0]+". "+(can?"Vote for the best build. You can't pick your own.":eligible.length?"Guests are voting.":"With two drafters, only guests can vote. Share the room link, or go straight to the scores.")),
      order.includes(room.uid)&&h("form.row",{onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v)room.put({["builds/"+room.uid]:v})}},h("div",{style:"flex:1 1 220px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:s.builds?.[room.uid]||""})),h("button",{},"Save name")),
      h("div.g2.odd",{},show.map(r=>poster(r.name,seatColor({uid:r.uid,...r.p}),r.picks,meta,can&&r.uid!==room.uid&&h("button",{"aria-pressed":String(voted===r.uid),style:"background:var(--on);color:var(--c)",onclick:()=>room.put({["votes/"+room.uid]:r.uid})},voted===r.uid?"Your vote":"Vote for this")))),
      eligible.length>0&&h("p.mute",{},`${n} of ${eligible.length} votes in`),host?h("button.go",{onclick:()=>room.put({"meta/phase":"done"})},"Reveal the winner"):h("p.mute",{},"The host reveals the winner.")));
  }
  const mineR=res.find(r=>r.uid===room.uid);
  if(mineR&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:mineR.name,by:me.name,color:seatColor({uid:room.uid,...me}),theme:meta.theme,quick:!!meta.quick,picks:mineR.picks.map(({slot,id,ch})=>({slot,id,...(ch!=null?{ch}:{})})),final:Math.round(mineR.final*10)/10,won:res[0]===mineR,at:room.now()})}
  const f=n=>n.toFixed(1),tie=res[1]&&Math.abs(res[0].final-res[1].final)<.05;
  if(!ui.cheered){ui.cheered=true;setTimeout(()=>{sfx.win();if(tie||res[0]===mineR)confetti()},900)}
  return block("yellow",h("div.stack",{},h("div.center",{},h("h1",{"data-in":"pop"},tie?"It's a tie!":`${res[0].p.name} wins`),h("p.lead",{},THEMES[meta.theme][0])),
    h("div.g2.odd",{},res.map(r=>poster(r.name,seatColor({uid:r.uid,...r.p}),r.picks,meta,h("div",{},h("div.score",{"data-count":f(r.final),"data-tick":""},f(r.final)),h("p",{},`by ${r.p.name}, ${r.votes} ${r.votes===1?"vote":"votes"}`),h("p.small",{},`Own ratings ${f(r.s.own)}/50, everyone else ${f(r.s.crowd)}/20, theme ${f(r.s.theme)}/15, fit ${f(r.s.fit)}/15`))))),
    h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("draft",{theme:shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0],quick:!!meta.quick});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery"))));
}
export function galleryPage(all){
  const ok=l=>l.filter(g=>THEMES[g.theme]).sort((a,b)=>b.at-a.at),rooms=ok(list(all)).slice(0,60),solo=ok(store.get("club-solo",[]));
  const wall=(l,kind)=>h("div.g2.odd",{},l.map(g=>poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme][0]}, ${kind} ${g.by}. ${g.final} points${g.won?", winner":""}`))));
  if(!rooms.length&&!solo.length)return block("pink",h("div.stack.center",{},h("h1",{},"Gallery"),h("p.lead",{},"No builds yet. Finish a draft and your anime lands here."),h("a.btn.go",{href:"#draft"},"Start a draft")));
  return[rooms.length>0&&block("pink",h("h1.title",{},"Gallery"),wall(rooms,"by")),solo.length>0&&block(rooms.length?"yellow":"pink",h(rooms.length?"h2":"h1",{},"Solo builds"),h("p.lead",{style:"margin-bottom:24px"},"Saved in this browser only."),wall(solo,"built from the list of"))];
}
