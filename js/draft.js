import {DB,DONE,avg,h,paint,person,rng,shuffle} from "./core.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";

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
  return h("div.poster",{style:paint(color)},h("h3",{style:"font-size:22px"},name),h("div.grid",{},slotsFor(meta).map(([k,label])=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],c=a&&p.ch!=null&&a.ch?.[p.ch];
    return h("figure",{},a?h("img",{src:c?c[1]:a.c,alt:"",loading:"lazy"}):h("div.ph"),h("div",{style:"opacity:.8"},label),a?(c?`${c[0]} (${a.t})`:a.t):"Empty")})),extra)}

export function draftHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"join-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",style:"text-transform:uppercase;width:110px"});
  return h("section.wrap.sec.stack",{},h("h1",{},"Build the perfect anime"),h("p.lead",{},"Take turns filling slots like story, main character and soundtrack, using shows you've finished. Once someone takes a show, nobody else can have it, sequels included. Then everyone votes."),
    h("div.row",{},h("button.go",{onclick:()=>createRoom("draft",{theme:"best"}).then(go,()=>err.textContent="Couldn't make a room. Check your connection.")},"Start a draft"),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{class:"row",for:"join-code"},"or join"),code,h("button",{},"Join")),h("a.btn",{href:"#gallery"},"See past builds")),err,
    h("div.cols",{style:"margin-top:28px"},[["50 points","How highly you rated your picks, measured against your own scores, so harsh critics aren't punished."],["20 points","What everyone else thinks of them, from AniList."],["15 points","How well they suit the round's theme."],["15 points","How well the parts belong together."]].map(([b,t])=>h("div",{},h("h2",{},b),h("p.mute",{},t)))),
    h("p.mute",{},"The final result is 60% score and 40% votes. With only two drafters, votes count only from people who didn't draft."));
}

const ui={};
export function draftRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(ui.room!==room.code)Object.assign(ui,{room:room.code,slot:null,id:null,ch:0,q:"",err:"",busy:false,saved:false});
  if(!me)return h("section.wrap.sec.cols",{},joinForm(room,{guestText:meta.phase==="lobby"||meta.phase==="play"||meta.phase==="vote"?"No list here? Join as a guest to watch and vote.":"This draft is over, but you can still look."}),h("div",{},h("h1",{},THEMES[meta.theme][0]),h("p.lead",{},`${players.length} in the room`)));
  const drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return h("section.wrap.sec.cols",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span.mute",{},p.list?"drafting":"voting")))),
    host?h("div.panel.stack",{},h("label",{for:"theme"},"Theme",h("select",{id:"theme",onchange:e=>room.put({"meta/theme":e.target.value})},Object.entries(THEMES).map(([k,[t]])=>{const o=h("option",{value:k},t);o.selected=k===meta.theme;return o}))),
      h("div.row",{},h("button",{onclick:()=>room.put({"meta/theme":shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0]})},"Random theme"),h("button",{"aria-pressed":String(!!meta.quick),onclick:()=>room.put({"meta/quick":!meta.quick})},meta.quick?"Quick: 6 slots":"Full: 10 slots")),
      h("button.go",{disabled:drafters.length<2,onclick:()=>room.put({"meta/order":shuffle(drafters.map(p=>p.uid)),"meta/startedAt":room.stamp(),"meta/phase":"play"})},drafters.length<2?"Needs 2 people with lists":"Start the draft"))
      :h("p.mute",{},`Theme: ${THEMES[meta.theme][0]}. Waiting for the host to start.`)));

  const order=list(meta.order),picks=list(s.picks),turn=picks.length,total=order.length*slotsFor(meta).length;
  if(meta.phase==="play"){
    if(turn>=total){if(host)room.put({"meta/phase":"vote"}).catch(()=>{});return h("section.wrap.sec",{},h("h1",{},"That's a wrap"))}
    const now=seatAt(order,turn),cur=s.players[now],mine=now===room.uid,startAt=picks.length?Math.max(...picks.map(p=>p.at||0)):meta.startedAt;
    if(ui.turn!==turn){Object.assign(ui,{turn,id:null,ch:0,err:"",busy:false});ui.slot=null}
    const bar=h("i"),left=h("span",{style:"font-weight:800;font-variant-numeric:tabular-nums"});
    const tick=()=>{const t=LIMIT-(room.now()-startAt)/1000;bar.style.width=Math.max(0,Math.min(1,t/LIMIT))*100+"%";left.textContent=Math.max(0,Math.ceil(t))+"s";
      if(t<-.5&&host&&ui.auto!==turn){ui.auto=turn;commit(autoPick(room.state,turn,now)).catch(()=>{})}};
    const commit=p=>{const f=DB.anime[p.id]?.f,map={["picks/"+turn]:{...p,at:room.stamp()}};if(f)map["claims/"+f]=turn;return room.put(map,Object.keys(map))};
    tick();later(setInterval(tick,200));
    const head=h("div.turn",{style:paint(seatColor({uid:now,...cur}))},h("div.row",{style:"justify-content:space-between"},h("h2",{},mine?"Your pick":`${cur.name} is picking`),left),h("div.time",{},bar),h("p.mute.small",{},`${THEMES[meta.theme][0]}. Pick ${turn+1} of ${total}.`));
    const boards=h("div.cols",{style:"margin-top:28px"},order.map(uid=>poster(s.players[uid].name,seatColor({uid,...s.players[uid]}),picks.filter(p=>p.uid===uid),meta)));
    let board=null;
    if(mine){
      const open=openSlots(s,room.uid),all=free(s,me.list);ui.slot=open.some(o=>o[0]===ui.slot)?ui.slot:open[0][0];
      const slot=open.find(o=>o[0]===ui.slot),a=DB.anime[ui.id];
      const pool=h("div.pool",{"data-keep":"pool"}),fill=()=>{const q=ui.q.toLowerCase();pool.replaceChildren(...all.filter(r=>r.a.t.toLowerCase().includes(q)).map(r=>h("button",{"aria-pressed":String(r.a.id===ui.id),onclick:()=>{ui.id=r.a.id;ui.ch=0;room.redraw()}},h("img",{src:r.a.c,alt:"",loading:"lazy"}),h("span",{},r.a.t),h("span.mute",{},r.score?`you: ${r.score}`:"not scored"))));if(!pool.firstChild)pool.append(h("p.mute",{style:"grid-column:1/-1"},"Nothing matches that search."))};fill();
      const lock=async()=>{ui.busy=true;room.redraw();try{await commit({uid:room.uid,slot:slot[0],id:a.id,...(slot[2]&&a.ch?.length?{ch:ui.ch}:{})})}catch{ui.busy=false;ui.id=null;ui.err="That one just got taken, or the connection dropped. Pick again.";room.redraw()}};
      board=h("div.stack",{style:paint(seatColor({uid:room.uid,...me}))},h("div.slots",{role:"group","aria-label":"Slot to fill"},open.map(([k,t])=>h("button",{"aria-pressed":String(k===ui.slot),onclick:()=>{ui.slot=k;room.redraw()}},t))),
        a&&slot[2]&&a.ch?.length?h("div.cast",{"data-keep":"cast"},a.ch.map(([n,img],i)=>h("button",{"aria-pressed":String(i===ui.ch),onclick:()=>{ui.ch=i;room.redraw()}},h("img",{src:img,alt:""}),n))):null,
        ui.err&&h("p.err",{role:"alert"},ui.err),
        a&&h("button.go",{disabled:ui.busy,onclick:lock},`Lock in ${slot[2]&&a.ch?.length?a.ch[ui.ch][0]:a.t} for ${slot[1].toLowerCase()}`),
        h("input",{id:"pool-search",type:"search",placeholder:`Search your ${all.length} available shows`,"aria-label":"Search your shows",value:ui.q,oninput:e=>{ui.q=e.target.value;fill()}}),pool);
    }
    return h("section.wrap",{style:"padding-bottom:40px"},head,board||h("p.lead",{},order.includes(room.uid)?"Think about what you'll grab next. It might not last.":"You're watching this one. You get a vote at the end."),boards);
  }
  const res=results(s),revealed=meta.phase==="done",voted=s.votes?.[room.uid];
  if(meta.phase==="vote"){
    const eligible=players.filter(p=>p.online&&(order.length>2||!order.includes(p.uid))),n=eligible.filter(p=>s.votes?.[p.uid]).length,can=eligible.some(p=>p.uid===room.uid);
    const show=order.map(uid=>res.find(r=>r.uid===uid));
    return h("section.wrap.sec.stack",{},h("h1",{},"Which one would you watch?"),h("p.lead",{},THEMES[meta.theme][0]+". "+(can?"Vote for the best build. You can't pick your own.":eligible.length?"Guests are voting.":"With two drafters, only guests can vote. Share the room link, or go straight to the scores.")),
      order.includes(room.uid)&&h("form.row",{onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v)room.put({["builds/"+room.uid]:v})}},h("div",{style:"flex:1 1 220px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:s.builds?.[room.uid]||""})),h("button",{},"Save name")),
      h("div.cols",{},show.map(r=>poster(r.name,seatColor({uid:r.uid,...r.p}),r.picks,meta,can&&r.uid!==room.uid&&h("button",{"aria-pressed":String(voted===r.uid),style:"background:var(--on);color:var(--c)",onclick:()=>room.put({["votes/"+room.uid]:r.uid})},voted===r.uid?"Your vote":"Vote for this")))),
      eligible.length>0&&h("p.mute",{},`${n} of ${eligible.length} votes in`),host?h("button.go",{onclick:()=>room.put({"meta/phase":"done"})},"Reveal the winner"):h("p.mute",{},"The host reveals the winner."));
  }
  const mineR=res.find(r=>r.uid===room.uid);
  if(mineR&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:mineR.name,by:me.name,color:seatColor({uid:room.uid,...me}),theme:meta.theme,quick:!!meta.quick,picks:mineR.picks.map(({slot,id,ch})=>({slot,id,...(ch!=null?{ch}:{})})),final:Math.round(mineR.final*10)/10,won:res[0]===mineR,at:room.now()})}
  const f=n=>n.toFixed(1),tie=res[1]&&Math.abs(res[0].final-res[1].final)<.05;
  return h("section.wrap.sec.stack",{},h("h1",{},tie?"It's a tie!":`${res[0].p.name} wins`),h("p.lead",{},THEMES[meta.theme][0]),
    h("div.cols",{},res.map(r=>poster(r.name,seatColor({uid:r.uid,...r.p}),r.picks,meta,h("div",{},h("div.score",{},f(r.final)),h("p",{},`by ${r.p.name}, ${r.votes} ${r.votes===1?"vote":"votes"}`),h("p.small",{},`Own ratings ${f(r.s.own)}/50, everyone else ${f(r.s.crowd)}/20, theme ${f(r.s.theme)}/15, fit ${f(r.s.fit)}/15`))))),
    h("div.row",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("draft",{theme:shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0],quick:!!meta.quick});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery")));
}
export function galleryPage(all){
  const l=list(all).filter(g=>THEMES[g.theme]).sort((a,b)=>b.at-a.at);
  return h("section.wrap.sec.stack",{},h("h1",{},"Gallery"),l.length?h("div.cols",{},l.slice(0,60).map(g=>poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme][0]}, by ${g.by}. ${g.final} points${g.won?", winner":""}`)))):[h("p.lead",{},"No builds yet. Finish a draft and everyone's anime lands here."),h("div",{},h("a.btn.go",{href:"#draft"},"Start a draft"))]);
}
