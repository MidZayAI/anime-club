import {DB,avg,block,h,paint,person,pic,shuffle,store,tone} from "./core.js";
import {list,maxPay,nudge,poolFor,purse,ratingOf,scoreFor,slotScore,slotsFor,table,twist,worth} from "./market.js";
import {RULES as HOUSE} from "./auction.js";
import {cosmos,VERSION,auctionRoom,board,outdated} from "./stage.js";
import {createRoom,seatColor} from "./room.js";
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
  const start=solo=>createRoom("draft",solo?{v:RULES,theme:"best"}:{v:VERSION},solo).then(go,()=>err.textContent="Couldn't make a room. Check your connection.");
  return[block("yellow",h("div.stack.center",{},h("h1",{"data-in":""},"Build the perfect anime"),h("p.lead",{},"Fill every slot, from soundtrack to story, with shows from your lists. What each one is really good at stays hidden until the end."),
      h("div.row",{style:"margin-top:12px"},h("button.go",{onclick:()=>start(false)},"Draft with friends"),h("button.go",{onclick:()=>start(true)},"Draft alone")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"join-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("cobalt",h("h2.title",{"data-in":""},"With friends: the auction"),h("div.g3",{},[["Bid","Each round has one auction, for first pick. The winner takes any show, then everyone else picks. Every show has a price. The winner pays that or their bid, whichever is higher. Everyone else pays it or half their own last bid. You can only take what you can afford."],["Gamble","The last show in every round is face down. Anyone can pick it, but it only turns over once it's yours, and you have to keep it."],["Pick a genre","Halfway through, the game reads your picks and offers three genres. Yours gets its own slot, and shows that fit it earn up to 20 points."],["Steal","Everyone has signature shows. Win a friend's and it's worth more to you than to them."]].map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d))))),
    block("green",h("h2.title",{"data-in":""},"One house rule each game"),h("div.rules",{},Object.values(HOUSE).map(([t,d])=>h("div",{},h("b",{},t),h("span",{},d))))),
    block("pink",h("h2.title",{"data-in":""},"How you score"),h("div.g3",{},[["10/10","from you adds 4 points to a slot, and 1/10 takes 4 away. Ratings are compared with how you usually rate, so a harsh rater's 7 can count as an 8."],["x1.5","for Animation and Story. Main character/s, Ending and your genre slot are x1.25, the rest x1."],["No cap","Scores can pass 100. If guests or a third player vote, votes are 40% of the result."]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("div.score",{style:"font-size:clamp(36px,5vw,52px)"},b),h("p",{},t)))),
      h("p",{style:"margin-top:24px"},h("b",{},"Drafting alone "),"works differently: you get $100 for 10 slots, or $60 for 6, and buy from five shows at fixed prices. One slot is 40% off and another costs 40% extra."),
      h("p",{style:"margin-top:24px"},h("a.btn",{href:"#gallery"},"See past builds")))];
}

const slim=({slot,id,ch,c})=>({slot,id,...(ch!=null?{ch}:{}),...(c!=null?{c}:{})});
const bestKey=(l,m)=>`${l}|${m.theme}|${m.quick?6:10}`;
// Saves a finished solo build once and remembers the best score that stood before it.
export function saveSolo(state,uid,at=Date.now()){const {meta}=state,user=state.players[uid].list,saved=store.get("club-solo",[]),old=saved.find(b=>b.id===meta.seed);if(old)return old;
  const key=bestKey(user,meta),bests=store.get("club-best4",{}),picks=list(state.picks),final=Math.round(scoreBuild(user,picks,meta.theme,slotsFor(meta).length).total*10)/10;
  const b={id:meta.seed,name:`${user}'s anime`,by:user,color:person(user).color,theme:meta.theme,quick:!!meta.quick,picks:picks.map(slim),final,prev:bests[key]??null,at};
  if(b.prev==null||final>b.prev)store.set("club-best4",{...bests,[key]:final});store.set("club-solo",[b,...saved].slice(0,40));return b}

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
    return h("button.mk"+(c.ten?".galaxy":"")+(age<2600?".dealt":"")+(out?".out":""),{style:`--n:${n+(c.ten?10:0)}`,disabled:!mine||!!out||c.price>pay,"aria-pressed":String(a.id===ui.id),onclick:()=>{ui.id=a.id;ui.ch=0;room.redraw()}},
      h("span.art",{},h("img",{src:a.l||a.c,alt:""}),c.ten&&cosmos(true),c.ten&&h("span.ribbon",{},`${c.ten}'s 10/10`)),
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

function soloDraft(room){
  const s=room.state,{meta}=s,me=room.me(),slots=slotsFor(meta),picks=list(s.picks),turn=picks.length;
  if(meta.v!==RULES)return outdated();
  if(meta.phase==="lobby"){
    const size=me?.list?poolFor(me.list).length:0,best=me?.list&&store.get("club-best4",{})[bestKey(me.list,meta)];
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
        h("div.tally",{},parts.map(([n,v,max],i)=>h("div",{},h("div.row",{},h("span",{},n),h("span",{},h("span",{"data-count":f(v),"data-sync":"","data-wait":end+i*650,"data-len":600,"data-tick":""},f(v)),n==="Slot quality"?"":` of ${max}`)),h("div.time",{},h("i",{"data-in":"growx","data-sync":"","data-wait":end+i*650,style:`width:${Math.min(100,v/max*100)}%`})))))),
      h("div.row.center",{style:"margin-top:36px"},h("button.go",{onclick:()=>createRoom("draft",{v:RULES,theme:meta.theme,quick:!!meta.quick},true)},"Play again"),h("a.btn",{href:"#gallery"},"Gallery"))),
    block("cream",h("form.row",{style:"margin-bottom:20px",onsubmit:e=>{e.preventDefault();const v=e.target.elements[0].value.trim().slice(0,40);if(v){store.set("club-solo",store.get("club-solo",[]).map(x=>x.id===meta.seed?{...x,name:v}:x));room.redraw()}}},h("div",{style:"flex:1 1 220px;max-width:420px"},h("input",{id:"build-name",maxlength:40,"aria-label":"Name your anime",placeholder:"Name your anime",value:b.name})),h("button",{},"Save name")))];
}

const ui={};
export const draftRoom=(room,later)=>room.solo?soloDraft(room):auctionRoom(room,later);
export function galleryPage(all){
  const ok=l=>l.filter(g=>THEMES[g.theme]||g.theme==="auction").sort((a,b)=>b.at-a.at),rooms=ok(list(all)).slice(0,60),solo=ok(store.get("club-solo",[]));
  const wall=(l,kind)=>h("div.g2.odd",{},l.map(g=>g.theme==="auction"?board({name:String(g.name),color:g.color,picks:list(g.picks),genre:g.genre},h("p",{},`${g.title}, by ${g.by}. ${g.final} points${g.won?", winner":""}`)):poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme][0]}, ${kind} ${g.by}. ${g.final} points${g.won?", winner":""}`))));
  if(!rooms.length&&!solo.length)return block("pink",h("div.stack.center",{},h("h1",{},"Gallery"),h("p.lead",{},"No builds yet. Finish a draft and your anime lands here."),h("a.btn.go",{href:"#draft"},"Start a draft")));
  return[rooms.length>0&&block("pink",h("h1.title",{},"Gallery"),wall(rooms,"by")),solo.length>0&&block(rooms.length?"yellow":"pink",h(rooms.length?"h2":"h1",{},"Solo builds"),h("p.lead",{style:"margin-bottom:24px"},"Saved in this browser only."),wall(solo,"built from the list of"))];
}
