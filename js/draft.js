import {DB,avg,block,h,paint,person,pic,shuffle,store,tone} from "./core.js";
import {autoPick,list,maxPay,nudge,poolFor,purse,ratingOf,scoreFor,seatAt,slotScore,slotsFor,table,twist,worth} from "./market.js";
import {createRoom,invite,joinForm,seatColor} from "./room.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";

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

// Score out of 100 (see README): how good each pick is in its slot 70, theme 15, fit 15.
export function scoreBuild(user,picks,theme,slots=picks.length){
  picks=picks.filter(p=>p.id&&DB.anime[p.id]);if(!picks.length)return{slots:0,theme:0,fit:0,total:0};
  const A=picks.map(p=>DB.anime[p.id]),tokens=a=>[...new Set([...a.g,...(a.tg||[])])];
  const want=THEMES[theme]?.[1]||[],PLAIN=new Set(["Male Protagonist","Female Protagonist","Heterosexual","Shounen","Seinen","Primarily Teen Cast"]);
  const good=picks.reduce((s,p)=>s+scoreFor(user,p.id,p.slot),0)/(slots*10);
  const fits=want.length?avg(A.map(a=>Math.min(1,tokens(a).filter(t=>want.includes(t)).length/2))):1;
  const bags=A.map(a=>tokens(a).filter(t=>!PLAIN.has(t))),pairs=[];
  for(let i=0;i<bags.length;i++)for(let j=i+1;j<bags.length;j++)pairs.push(Math.min(1,bags[i].filter(t=>bags[j].includes(t)).length/3));
  const s={slots:70*good,theme:15*fits,fit:15*avg(pairs)};return{...s,total:s.slots+s.theme+s.fit};
}
// Final result: 60% score, 40% share of the votes. With two drafters only spectators' votes count.
export function results(state){
  const {meta}=state,picks=list(state.picks),order=list(meta.order),votes=Object.entries(state.votes||{}).filter(([v,t])=>v!==t&&order.includes(t)&&(order.length>2||!order.includes(v)));
  return order.map(uid=>{const mine=picks.filter(p=>p.uid===uid),p=state.players[uid],s=scoreBuild(list(meta.lists)[order.indexOf(uid)]||p.list,mine,meta.theme,slotsFor(meta).length),n=votes.filter(v=>v[1]===uid).length;
    return{uid,p,picks:mine,s,votes:n,final:votes.length?.6*s.total+40*n/votes.length:s.total,name:state.builds?.[uid]||`${p.name}'s anime`}}).sort((a,b)=>b.final-a.final||b.s.total-a.s.total);
}
const LIMIT=45;
const STEP=450; // ms between slots in the reveal
const signed=n=>(n>0?"+":"-")+Math.abs(n);
// A finished or growing build. Give it the drafter's list to reveal what each pick scored.
function poster(name,color,picks,meta,extra,user){
  const row=p=>{const r=ratingOf(user,p.id),v=nudge(user,p.id);return{base:slotScore(p.id,p.slot),final:scoreFor(user,p.id,p.slot),why:v?`${signed(v)} for ${r===8?"an":"a"} ${r}/10`:r?`${r}/10 changes nothing`:"not rated"}};
  return h("div.poster"+(user?".scored":""),{style:paint(color)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid"+(meta.quick?".quick":""),{},slotsFor(meta).map(([k,label],i)=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],c=a&&p.ch!=null&&a.ch?.[p.ch],v=user&&a&&row(p),wait=i*STEP;
    return h("figure",{},a?pic(a,{src:c?c[1]:a.c}):h("div.ph"),h("div",{style:"opacity:.85"},label,p?.c!=null&&` $${p.c}`),h("div",{},a?(c?`${c[0]} (${a.t})`:a.t):"Empty"),
      v&&h("div.got",{"data-in":"pop","data-sync":"","data-wait":wait},h("b",{"data-count":v.final.toFixed(1),"data-sync":"","data-wait":wait,"data-len":350,"data-tick":""},v.final.toFixed(1)),h("span",{},`${v.base.toFixed(1)}, ${v.why}`)))})),extra)}
// The pick that beat its price by the most, and the one that fell shortest.
function deals(user,picks,slots){
  const l=picks.filter(p=>DB.anime[p.id]).map(p=>({p,d:scoreFor(user,p.id,p.slot)-worth(p.c||1)})).sort((x,y)=>y.d-x.d),say=({p})=>`${DB.anime[p.id].t}, $${p.c} for a ${scoreFor(user,p.id,p.slot).toFixed(1)}`;
  return l.length>1&&h("dl.deals",{"data-in":"up","data-sync":"","data-wait":slots*STEP},l[0].d>0&&h("div",{},h("dt",{},"Best bargain"),h("dd",{},say(l[0]))),l.at(-1).d<0&&h("div",{},h("dt",{},"Worst buy"),h("dd",{},say(l.at(-1)))))}

export function draftHome(go){
  const err=h("p.err",{role:"alert"}),code=h("input",{id:"join-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",class:"letters"});
  const start=(meta,solo)=>createRoom("draft",{v:RULES,theme:"best",...meta},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.");
  return[block("yellow",h("div.stack.center",{},h("h1",{"data-in":""},"Build the perfect anime"),h("p.lead",{},"Fill each slot, from story to soundtrack, with shows from your lists. Famous shows cost more, but what each one is really good at stays hidden until the end."),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>start({})},"Draft with friends"),h("button.go",{onclick:()=>start({},true)},"Draft alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"join-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("cobalt",h("div.g2",{},[["With friends","Everyone buys from the same table, laid out from all your lists. Each slot, take one show before your friends do. First pick moves around. Then everyone votes: the result is 60% score and 40% votes. With only two drafters, votes count only from people who didn't draft."],["Alone","The same rules, with five shows from one list each slot. You can redeal once a game, so save it for a bad hand."]].map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d))))),
    block("green",h("h2.title",{"data-in":""},"Your money"),h("div.g3",{},[["$100","for 10 slots, or $60 for 6. Whatever you don't spend is worth nothing."],["40%","off everything in one slot, and 40% extra in another. You see which ones before you start."],["$1","is always the price of the cheapest show left, so you can never get stuck. The rest are priced by reputation."]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("div.score",{},b),h("p",{},t))))),
    block("pink",h("h2.title",{"data-in":""},"How you score"),h("div.g3",{},[["70","How good each show is in its slot, revealed at the end. Your own rating counts too: a 10/10 adds 4 points out of 10, a 1/10 takes 4 away and a 5/10 does nothing."],["15","How well your picks suit the theme."],["15","How well the parts belong together."]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("div.score",{},b),h("p",{},t)))),
      h("p",{style:"margin-top:24px"},h("a.btn",{href:"#gallery"},"See past builds")))];
}

const slim=({slot,id,ch,c})=>({slot,id,...(ch!=null?{ch}:{}),...(c!=null?{c}:{})});
const bestKey=(l,m)=>`${l}|${m.theme}|${m.quick?6:10}`;
// Saves a finished solo build once and remembers the best score that stood before it.
export function saveSolo(state,uid,at=Date.now()){const {meta}=state,user=state.players[uid].list,saved=store.get("club-solo",[]),old=saved.find(b=>b.id===meta.seed);if(old)return old;
  const key=bestKey(user,meta),bests=store.get("club-best3",{}),picks=list(state.picks),final=Math.round(scoreBuild(user,picks,meta.theme,slotsFor(meta).length).total*10)/10;
  const b={id:meta.seed,name:`${user}'s anime`,by:user,color:person(user).color,theme:meta.theme,quick:!!meta.quick,picks:picks.map(slim),final,prev:bests[key]??null,at};
  if(b.prev==null||final>b.prev)store.set("club-best3",{...bests,[key]:final});store.set("club-solo",[b,...saved].slice(0,40));return b}

const themePick=(meta,room)=>[h("label",{for:"theme"},"Theme",h("select",{id:"theme",onchange:e=>room.put({"meta/theme":e.target.value})},Object.entries(THEMES).map(([k,[t]])=>{const o=h("option",{value:k},t);o.selected=k===meta.theme;return o}))),
  h("div.row",{},h("button",{onclick:()=>room.put({"meta/theme":shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0]})},"Random theme"),h("span.row",{role:"group","aria-label":"Length"},[[false,"10 slots"],[true,"6 slots"]].map(([q,t])=>h("button",{"aria-pressed":String(!!meta.quick===q),onclick:()=>room.put({"meta/quick":q})},t))))];
const castRow=(a,room)=>h("div.cast",{"data-keep":"cast",role:"group","aria-label":"Character"},a.ch.map(([n,img],i)=>h("button",{"aria-pressed":String(i===ui.ch),onclick:()=>{ui.ch=i;room.redraw()}},h("img",{src:img,alt:""}),n)));

// Every slot in order, with the sale and markup marked.
function route(meta,i){const t=twist(meta);return h("ol.route",{},slotsFor(meta).map(([k,label],n)=>h("li"+(n<i?".past":n===i?".now":""),{"aria-current":n===i?"step":null},label,k===t.sale?h("b.off",{},"40% off"):k===t.up&&h("b.up",{},"40% extra"))))}
// The table of shows for this slot. Picking a card only selects it; the button below pays.
function market(room,t,user,mine){
  const s=room.state,key=s.meta.seed+t.i+"r"+s.meta.redeal,pay=maxPay(s,room.uid),lucky=t.cards.findIndex(c=>c.ten);
  if(ui.dealt!==key){ui.dealt=key;ui.dealtAt=Date.now();sfx.flip();if(lucky>=0)setTimeout(()=>ui.dealt===key&&room.state?.meta?.phase==="play"&&sfx.lucky(),lucky*70+750)}
  const age=Date.now()-ui.dealtAt,per=t.cards.length<7?t.cards.length:Math.ceil(t.cards.length/2),users=[...new Set(list(s.meta.lists))];
  return h("div.market",{role:"group","aria-label":`Shows for ${t.slot[1]}`,style:`--k:${per};--late:${-age}ms`},t.cards.map((c,n)=>{const a=c.a,own=user?ratingOf(user,a.id):null,out=c.taken&&(s.players[c.taken]?.name||"someone");
    const others=users.filter(u=>u!==user).map(u=>[u,ratingOf(u,a.id)]).filter(x=>x[1]);
    return h("button.mk"+(c.ten?".gold":"")+(age<2600?".dealt":"")+(out?".out":""),{style:`--n:${n+(c.ten?10:0)}`,disabled:!mine||!!out||c.price>pay,"aria-pressed":String(a.id===ui.id),onclick:()=>{ui.id=a.id;ui.ch=0;room.redraw()}},
      h("span.art",{},h("img",{src:a.l||a.c,alt:""}),c.ten&&h("span.foil",{"aria-hidden":"true"}),c.ten&&[0,1,2,3,4,5].map(i=>h("i.spark",{"aria-hidden":"true",style:`--s:${i}`})),c.ten&&h("span.ribbon",{},`${c.ten}'s 10/10`)),
      h("span.price",{},out?`Taken by ${out}`:`$${c.price}`),h("b",{},a.t),
      user&&h("span.rate",{},own?[h("b",{},own),h("span",{},"/10 from "+(room.solo?user:"you"))]:h("span",{},own===0?"Not rated":room.solo?"Not rated":"Not on your list")),
      others.length>0&&h("span.small",{},others.map(([u,r])=>`${u} ${r}`).join(", ")),!out&&mine&&c.price>pay&&h("span.small",{style:"font-weight:800"},"Too expensive"))}));
}
const cash=(s,uid)=>h("span.cash",{},`$${purse(s,uid)}`);
function buyBar(room,t,buy){const c=t.cards.find(c=>c.a.id===ui.id&&!c.taken),who=c&&t.slot[2]&&c.a.ch?.length;
  return[who&&castRow(c.a,room),ui.err&&h("p.err",{role:"alert"},ui.err),
    h("button.go.buy",{"data-quiet":"",disabled:!c||ui.busy,onclick:()=>buy({uid:room.uid,slot:t.slot[0],id:c.a.id,c:c.price,...(who?{ch:ui.ch}:{})})},c?`Buy ${who?c.a.ch[ui.ch][0]:c.a.t} for $${c.price}`:`Pick a show for ${t.slot[1].toLowerCase()}`)]}
const commit=(room,turn,p)=>{const f=DB.anime[p.id]?.f,map={["picks/"+turn]:{...p,at:room.stamp()}};if(f)map["claims/"+f]=turn;return room.put(map,Object.keys(map))};
const RULES=3; // goes up when a draft from before an update can no longer be played or scored the same way
const outdated=()=>block("yellow",h("h1",{},"The draft has new rules"),h("p.lead",{},"This game started before the update, so it can't be finished or scored."),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Start a new one")));

function soloDraft(room){
  const s=room.state,{meta}=s,me=room.me(),slots=slotsFor(meta),picks=list(s.picks),turn=picks.length;
  if(meta.v!==RULES)return outdated();
  if(meta.phase==="lobby"){
    const size=me?.list?poolFor(me.list).length:0,best=me?.list&&store.get("club-best3",{})[bestKey(me.list,meta)];
    return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},"Beat your best"),h("p.lead",{},"Five shows for every slot, and only so much money. Build the highest score you can.")),
      h("div.stack",{},h("div.stack",{style:"gap:8px"},h("b",{},"Whose list?"),h("div.row",{role:"group","aria-label":"List"},DB.people.map(p=>h("button",{"aria-pressed":String(me?.list===p.user),onclick:()=>{store.set("club-list",p.user);room.join({name:p.user,list:p.user})}},p.user)))),
        themePick(meta,room),best!=null&&best!==""&&h("p.kick",{},`Best so far: ${best}`),
        h("button.go",{disabled:size<slots.length+4,onclick:()=>room.put({"meta/order":[room.uid],"meta/lists":[me.list],"meta/startedAt":room.stamp(),"meta/phase":"play"})},!me?.list?"Pick a list first":size<slots.length+4?"This list is too short":"Deal me in"))));
  }
  if(!me)return block("yellow",h("h1",{},"That game has ended"),h("p",{style:"margin-top:20px"},h("a.btn.go",{href:"#draft"},"Back to the draft")));
  const seat=seatColor({uid:room.uid,...me});
  if(meta.phase==="play"){
    if(turn>=slots.length){room.put({"meta/phase":"done"}).catch(()=>{});return block("yellow",h("h1",{},"Adding it up"))}
    if(ui.turn!==turn||ui.game!==meta.seed)Object.assign(ui,{game:meta.seed,turn,id:null,ch:0,err:"",busy:false});
    const t=table(s),buy=async p=>{ui.busy=true;try{await commit(room,turn,p);sfx.buy(p.c)}catch{ui.busy=false;room.redraw()}};
    return[block("yellow",h("div.stack.shop",{},h("div.row",{style:"justify-content:space-between"},h("div",{},h("h2",{},t.slot[1]),h("p",{},THEMES[meta.theme][0])),h("div.row",{},h("p",{},cash(s,room.uid),` left, up to $${maxPay(s,room.uid)} on this one`),h("button",{disabled:meta.redeal!=null||poolFor(me.list).length-turn<10,onclick:()=>{ui.id=null;room.put({"meta/redeal":turn})}},meta.redeal!=null?"Redeal used":"Redeal (1 left)"))),
        route(meta,t.i),market(room,t,me.list,true),buyBar(room,t,buy))),
      block("cream",poster("So far",seat,picks,meta))];
  }
  const b=saveSolo(s,room.uid),t=scoreBuild(me.list,picks,meta.theme,slots.length),beat=b.prev==null||b.final>b.prev,f=n=>n.toFixed(1),end=slots.length*STEP,parts=[["Slot quality",t.slots,70],["Theme",t.theme,15],["Fit",t.fit,15]];
  if(ui.over!==meta.seed){ui.over=meta.seed;if(!calm())setTimeout(()=>{if(location.hash.includes("SOLO")&&scrollY<60)document.querySelector(".total")?.scrollIntoView({behavior:"smooth",block:"center"})},end+150);setTimeout(()=>{if(room.state?.meta?.seed!==meta.seed||!location.hash.includes("SOLO"))return;beat?(sfx.win(),confetti()):sfx.lose()},calm()?300:end+3600)}
  return[block("yellow",poster(b.name,seat,picks,meta,deals(me.list,picks,slots.length),me.list),h("div.g2.wide.total",{style:"align-items:center;margin-top:28px"},h("div",{},h("p.kick",{},THEMES[meta.theme][0]),h("div.big",{style:"font-size:clamp(72px,11vw,130px)"},h("span",{"data-count":f(b.final),"data-sync":"","data-wait":end+2100,"data-len":1300,"data-tick":""},f(b.final))),h("p.say",{style:"font-size:clamp(22px,3vw,36px)","data-in":"pop","data-sync":"","data-wait":end+3500},b.prev==null?"That's the score to beat.":beat?`New best, up from ${b.prev}!`:b.final===b.prev?"Tied your best.":`Your best is still ${b.prev}.`)),
        h("div.tally",{},parts.map(([n,v,max],i)=>h("div",{},h("div.row",{},h("span",{},n),h("span",{},h("span",{"data-count":f(v),"data-sync":"","data-wait":end+i*650,"data-len":600,"data-tick":""},f(v)),` of ${max}`)),h("div.time",{},h("i",{"data-in":"growx","data-sync":"","data-wait":end+i*650,style:`width:${v/max*100}%`})))))),
      h("div.row.center",{style:"margin-top:36px"},h("button.go",{onclick:()=>createRoom("draft",{v:RULES,theme:meta.theme,quick:!!meta.quick},true)},"Play again"),h("a.btn",{href:"#gallery"},"Gallery"))),
    block("cream",h("form.row",{style:"margin-bottom:20px",onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v){store.set("club-solo",store.get("club-solo",[]).map(x=>x.id===meta.seed?{...x,name:v}:x));room.redraw()}}},h("div",{style:"flex:1 1 220px;max-width:420px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:b.name})),h("button",{},"Save name")))];
}

const ui={};
const seats=d=>{const o=shuffle(d);return{"meta/order":o.map(p=>p.uid),"meta/lists":o.map(p=>p.list)}};
export function draftRoom(room,later){
  const s=room.state,{meta}=s,me=room.me(),players=room.players(),host=room.isHost();
  if(room.solo)return soloDraft(room);
  if(meta.v!==RULES)return outdated();
  if(ui.room!==room.code)Object.assign(ui,{room:room.code,turn:null,id:null,ch:0,err:"",auto:null,busy:false,saved:false,cheered:false});
  if(!me)return block("yellow",h("div.g2.wide",{},h("div",{},h("h1",{},THEMES[meta.theme][0]),h("p.lead",{},`${players.length} in the room`)),joinForm(room,{guestText:meta.phase==="done"?"This draft is over, but you can still look.":"No list here? Join as a guest to watch and vote."})));
  const drafters=players.filter(p=>p.list&&p.online);
  if(meta.phase==="lobby")return block("yellow",h("div.g2.wide",{},invite(room),h("div.stack",{},h("h2",{},"In the room"),h("div.board",{},players.map(p=>h("div",{},h("span",{style:paint(seatColor(p))},h("span.dot"),p.name,p.online?"":" (left)"),h("span",{},p.list?"drafting":"voting")))),
    host?h("div.stack",{},themePick(meta,room),
      h("button.go",{disabled:drafters.length<2,onclick:()=>room.put({...seats(drafters),"meta/startedAt":room.stamp(),"meta/phase":"play"})},drafters.length<2?"Needs 2 people with lists":"Start the draft"))
      :h("p",{},`Theme: ${THEMES[meta.theme][0]}. Waiting for the host to start.`))));

  const order=list(meta.order),picks=list(s.picks),turn=picks.length,total=order.length*slotsFor(meta).length;
  if(meta.phase==="play"){
    if(turn>=total){if(host)room.put({"meta/phase":"vote"}).catch(()=>{});return block("yellow",h("h1",{},"That's a wrap"))}
    const now=seatAt(order,turn),cur=s.players[now],mine=now===room.uid,startAt=picks.length?Math.max(...picks.map(p=>p.at||0)):meta.startedAt;
    if(ui.turn!==turn){if(ui.turn!=null&&turn)picks[turn-1].uid===room.uid?sfx.buy(picks[turn-1].c):sfx.take();if(mine)setTimeout(sfx.turn,350);Object.assign(ui,{turn,id:null,ch:0,err:"",busy:false,beep:0})}
    const bar=h("i"),left=h("span",{style:"font-weight:800;font-variant-numeric:tabular-nums"});
    const tick=()=>{const t=LIMIT-(room.now()-startAt)/1000;bar.style.width=Math.max(0,Math.min(1,t/LIMIT))*100+"%";const n=Math.ceil(t);left.textContent=Math.max(0,n)+"s";if(mine&&n>0&&n<6&&ui.beep!==n){ui.beep=n;sfx.beep()}
      if(t<-.5&&host&&ui.auto!==turn){ui.auto=turn;commit(room,turn,autoPick(room.state)).catch(()=>{})}};
    tick();later(setInterval(tick,200));
    const t=table(s),seat=order.indexOf(room.uid),user=seat>=0?list(meta.lists)[seat]:null;
    const buy=async p=>{ui.busy=true;room.redraw();try{await commit(room,turn,p)}catch{ui.busy=false;ui.id=null;ui.err="That didn't go through. Pick again.";room.redraw()}};
    const head=h("div.turn",{},h("div.row",{style:"justify-content:space-between"},h("h2",{},`${t.slot[1]}: ${mine?"your pick":`${cur.name} is picking`}`),left),h("div.time",{},bar));
    const money=h("div.purses",{},order.map(uid=>h("div"+(uid===now?".now":""),{style:paint(seatColor({uid,...s.players[uid]}))},h("span",{},s.players[uid].name,s.players[uid].online?"":" (left)"),cash(s,uid))));
    return[h("section.block",tone(seatColor({uid:now,...cur})),h("div.wrap.stack.shop",{style:"padding-block:0 40px"},head,money,route(meta,t.i),market(room,t,user,mine),
        mine?buyBar(room,t,buy):h("p.kick",{},seat>=0?`You can spend up to $${maxPay(s,room.uid)} on this one.`:"You're watching this one. You get a vote at the end."))),
      block("cream",h("div.g2.odd",{},order.map(uid=>poster(s.players[uid].name,seatColor({uid,...s.players[uid]}),picks.filter(p=>p.uid===uid),meta))))];
  }
  const listOf=uid=>list(meta.lists)[order.indexOf(uid)];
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
  if(mineR&&!ui.saved){ui.saved=true;room.gallery(`${room.code}${meta.seed}_${room.uid}`,{name:mineR.name,by:me.name,color:seatColor({uid:room.uid,...me}),theme:meta.theme,quick:!!meta.quick,picks:mineR.picks.map(slim),final:Math.round(mineR.final*10)/10,won:res[0]===mineR,at:room.now()})}
  const f=n=>n.toFixed(1),end=slotsFor(meta).length*STEP,tie=res[1]&&Math.abs(res[0].final-res[1].final)<.05;
  if(!ui.cheered){ui.cheered=true;setTimeout(()=>{sfx.win();if(tie||res[0]===mineR)confetti()},calm()?300:end+1300)}
  return block("yellow",h("div.stack",{},h("div.center",{},h("h1",{"data-in":"pop","data-sync":"","data-wait":end+1100},tie?"It's a tie!":`${res[0].p.name} wins`),h("p.lead",{},THEMES[meta.theme][0])),
    h("div.g2.odd",{},res.map(r=>poster(r.name,seatColor({uid:r.uid,...r.p}),r.picks,meta,h("div",{},deals(listOf(r.uid),r.picks,slotsFor(meta).length),h("div.score",{"data-count":f(r.final),"data-sync":"","data-wait":end,"data-len":1000,"data-tick":""},f(r.final)),h("p",{},`by ${r.p.name}, ${r.votes} ${r.votes===1?"vote":"votes"}`),h("p.small",{},`Slot quality ${f(r.s.slots)}/70, theme ${f(r.s.theme)}/15, fit ${f(r.s.fit)}/15`)),listOf(r.uid)))),
    h("div.row.center",{},host&&h("button.go",{onclick:async()=>{const c=await createRoom("draft",{v:RULES,theme:shuffle(Object.keys(THEMES).filter(k=>k!==meta.theme))[0],quick:!!meta.quick});room.put({"meta/next":c})}},"Draft again"),h("a.btn",{href:"#gallery"},"Gallery"))));
}
export function galleryPage(all){
  const ok=l=>l.filter(g=>THEMES[g.theme]).sort((a,b)=>b.at-a.at),rooms=ok(list(all)).slice(0,60),solo=ok(store.get("club-solo",[]));
  const wall=(l,kind)=>h("div.g2.odd",{},l.map(g=>poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme][0]}, ${kind} ${g.by}. ${g.final} points${g.won?", winner":""}`))));
  if(!rooms.length&&!solo.length)return block("pink",h("div.stack.center",{},h("h1",{},"Gallery"),h("p.lead",{},"No builds yet. Finish a draft and your anime lands here."),h("a.btn.go",{href:"#draft"},"Start a draft")));
  return[rooms.length>0&&block("pink",h("h1.title",{},"Gallery"),wall(rooms,"by")),solo.length>0&&block(rooms.length?"yellow":"pink",h(rooms.length?"h2":"h1",{},"Solo builds"),h("p.lead",{style:"margin-bottom:24px"},"Saved in this browser only."),wall(solo,"built from the list of"))];
}
