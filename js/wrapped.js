// The end of a song game, told as full-screen slides with music. Everyone sees the same slide: meta/recap says which one the host last chose, and when.
import {DB,h,num,onColor,paint,pageColor} from "./core.js";
import {seatColor} from "./room.js";
import {list} from "./market.js";
import {sfx} from "./sound.js";
import {calm,confetti} from "./motion.js";
import {hush,link,loop,relock,wave} from "./clips.js";
import {cfgOf,limitOf,moments,scoreGame,songOf,standings} from "./quiz.js";

const HUES=["#ff7a2f","#ff9be0","#2347ff","#ffd60a","#8b5cff","#00d68f","#ff4d5e"],OF={open:"#ff4d5e",you:"#ff9be0",room:"#1d1a8c",win:"#ffd60a"};
const art=s=>DB.anime[s.id].l||DB.anime[s.id].c,secs=t=>`${Math.max(.1,t).toFixed(1)} seconds`;

// "Early 2010s romance kid": from the songs a player got right
const KIDS=["kid","regular","believer","expert"];
export function typeOf(songs){
  if(songs.length<2)return"Still warming up";const years=songs.map(s=>DB.anime[s.id].y).filter(Boolean).sort((a,b)=>a-b),y=years[years.length>>1]||2015,part=["Early","Mid","Late"][Math.min(2,Math.floor(y%10/3.5))],count={};
  for(const s of songs)for(const g of DB.anime[s.id].g)if(g!=="Award Winning")count[g]=(count[g]||0)+1;
  const g=Object.entries(count).map(([k,n])=>[k,n/(k==="Comedy"||k==="Action"||k==="Drama"||k==="Fantasy"?1.5:1)]).sort((a,b)=>b[1]-a[1])[0]?.[0]||"anime";
  return`${part} ${y-y%10}s ${g==="Sci-Fi"?"sci-fi":g.toLowerCase()} ${KIDS[songs.length%4]}`}

// Every slide: kind, how long it stays, which song plays
export function slidesOf(room){
  const s=room.state,{meta,players}=s,rounds=scoreGame(meta,players,s.answers,s.lots),qs=list(meta.qs),songs=qs.map(q=>songOf(q.s)),table=standings(meta,players,s.answers,s.lots),many=table.length>1,n=qs.length,me=room.uid;
  const bestOf=u=>rounds.map((r,i)=>[r[u]?.pts||0,i]).sort((a,b)=>b[0]-a[0])[0]?.[1]??0,famous=songs.map((x,i)=>[x.ease,i]).sort((a,b)=>b[0]-a[0])[0][1],each=n>12?Math.max(3800,64000/n):5400;
  const none=rounds.map((r,i)=>[i,Object.values(r).every(x=>!x.ok&&!x.near)]).filter(x=>x[1]).map(x=>x[0]).sort((a,b)=>songs[b].ease-songs[a].ease)[0];
  const steal=rounds.flatMap((r,i)=>Object.entries(r).filter(([,x])=>x.why.some(w=>w[0].startsWith("Stolen"))).map(([u,x])=>({i,u,from:x.why.find(w=>w[0].startsWith("Stolen"))[0].slice(12),pts:x.pts}))).sort((a,b)=>b.pts-a.pts)[0];
  const close=rounds.map((r,i)=>{const t=Object.entries(r).filter(([,x])=>x.ok&&x.t!=null&&!x.sat).sort((a,b)=>a[1].t-b[1].t);return t.length>1?{i,a:t[0][0],b:t[1][0],gap:t[1][1].t-t[0][1].t}:null}).filter(Boolean).sort((a,b)=>a.gap-b.gap)[0];
  const facts=[none!=null&&["Nobody knew",songs[none].n,`from ${DB.anime[songs[none].id].t}`,none],steal&&["Biggest steal",songs[steal.i].n,`${players[steal.u].name} took it from ${steal.from}`,steal.i],close&&["Closest race",songs[close.i].n,close.gap<.005?`${players[close.a].name} and ${players[close.b].name} tied`:`${players[close.a].name} beat ${players[close.b].name} by ${close.gap.toFixed(2)} seconds`,close.i]].filter(Boolean);
  if(facts.length<2)for(const [t,d] of moments(meta,players,s.answers,s.lots))if(facts.length<3)facts.push([t,d,"",famous]);
  const l=[{k:"open",len:5200,song:famous},...qs.map((q,i)=>({k:"song",len:each,song:i,i})),{k:"you",len:9500,song:bestOf(me)}];
  if(many&&facts.length)l.push({k:"room",len:2600+facts.length*2100,song:facts[0][3],facts});
  l.push({k:"win",len:many?1800+table.length*1500+5200:6000,song:bestOf(many?table[0].uid:me)});
  let at=0;for(const x of l){x.at=at;at+=x.len}return{l,end:at,rounds,songs,qs,table,many}}

// Which slide shows now, and for how long it has. The host's last click is the start; from there the slides move by themselves, even with the host gone.
export function whereIs(l,recap,now){let i=Math.max(0,Math.min(l.length,recap?.i||0)),t=Math.max(0,now-(recap?.at||now));while(i<l.length&&t>=l[i].len){t-=l[i].len;i++}return{i,t}}

// Still going, for someone who refreshes or comes back in the middle
export const running=(room,make=slidesOf)=>{const r=room.state.meta.recap;if(!r)return false;const S=make(room);return whereIs(S.l,r,room.now()).i<S.l.length};

export const d=(s,...c)=>({style:`--d:${s}s`,...c[0]});
const face=(s,cls="")=>h("img"+cls,{src:art(s),alt:""});
function slide(S,x,room,late){
  const {meta,players}=room.state,me=room.uid,P=u=>players[u]||{name:"?"},col=u=>paint(seatColor({uid:u,...P(u)}));
  if(x.k==="open"){const c=[...new Set(S.songs)];return h("div.st.st-open",{},[0,1,2].map(r=>h("div.st-reel"+(r%2?".back":""),{"aria-hidden":"true"},h("div",{},[...c,...c,...c].slice(r*2).concat(c).map(s=>face(s))))),h("div.st-mid",{},h("p.in-up",d(.3),"That was"),h("h1.in-big",d(.7),String(S.qs.length)),h("p.in-up",d(1.3),S.qs.length===1?"song":"songs")))}
  if(x.k==="song"){const s=S.songs[x.i],a=DB.anime[s.id],q=S.qs[x.i],r=S.rounds[x.i],before=S.table.map(t=>[t.uid,S.rounds.slice(0,x.i).reduce((n,y)=>n+(y[t.uid]?.pts||0),0)]),after=before.map(([u,n])=>[u,n+(r[u]?.pts||0)]),rank=l=>Object.fromEntries(l.slice().sort((a,b)=>b[1]-a[1]).map(([u],i)=>[u,i])),A=rank(before),B=rank(after);
    const good=S.table.filter(t=>r[t.uid]?.ok||r[t.uid]?.near),also=q.s2&&songOf(q.s2);
    return h("div.st.st-song",{},h("b.st-no",{"aria-hidden":"true"},x.i+1),h("div.st-cover"+(q.c?"."+q.c:""),{},face(s),q.c&&h("span.st-x",{},`x${q.x}`)),
      h("div.st-text",{},h("h1.in-side",d(.55),s.n),h("p.lead.in-side",d(.75),s.by),h("p.in-side",d(.9),also?`${a.t}, together with ${also.n} from ${DB.anime[also.id].t}`:a.t),
        h("div.st-who",{},good.length?good.map((t,i)=>h("span.in-pop",{style:`${col(t.uid)};--d:${1.4+i*.18}s`},`${P(t.uid).name}${r[t.uid].near?", half right":r[t.uid].t!=null&&!r[t.uid].secs?` in ${secs(r[t.uid].t)}`:""}`)):h("span.none.in-pop",d(1.4),"Nobody got it"))),
      h("div.st-table",{style:`--n:${S.table.length}`},S.table.map(({uid:u})=>h("div",{"data-u":u,"data-from":A[u],"data-to":B[u],"data-a":before.find(y=>y[0]===u)[1],"data-b":after.find(y=>y[0]===u)[1],style:`${col(u)};--r:${A[u]}`},h("span",{},P(u).name),h("em",{},r[u]?.pts?`${r[u].pts>0?"+":""}${num(r[u].pts)}`:""),h("b",{},num(before.find(y=>y[0]===u)[1]))))))}
  if(x.k==="you"){const mine=S.rounds.map((r,i)=>({...r[me],i})),right=mine.filter(y=>y.ok),fast=right.filter(y=>y.t!=null).sort((a,b)=>a.t-b.t)[0],top=mine.slice().sort((a,b)=>b.pts-a.pts)[0],run=Math.max(0,...mine.map(y=>y.run||0)),big=S.songs[top?.i??0];
    const row=(n,t,v,y)=>h("div.st-fact.in-up",d(n),h("span",{},t),h("b",{},v),y&&h("p",{},y));
    return h("div.st.st-you",{},h("div",{},h("p.kick.in-up",d(.2),`${P(me).name}, your game`),h("h1.in-big",d(.6),typeOf(right.map(y=>S.songs[y.i])))),
      h("div.st-facts",{},top?.pts>0&&row(1.8,"Best song",big.n,`${num(top.pts)} points`),fast&&row(2.7,"Fastest answer",secs(fast.t),S.songs[fast.i].n),row(3.6,"You got",`${right.length} of ${S.qs.length}`,run>1?`${run} in a row at your best`:"")),top?.pts>0&&h("div.st-cover.small",{},face(big)))}
  if(x.k==="room")return h("div.st.st-room",{},h("h1.in-up",d(.2),"The room"),h("div.st-facts",{},x.facts.map(([t,v,y,i],n)=>h("div.st-fact.in-up",d(1+n*2),face(S.songs[i]),h("div",{},h("span",{},t),h("b",{},v),y&&h("p",{},y))))));
  // The winner, from last to first
  if(!S.many){const t=S.table[0],ok=t.right>=Math.ceil(S.qs.length*.6);return h("div.st.st-win",{},h("p.kick.in-up",d(.3),`${t.right} of ${S.qs.length} right`),h("h1.in-big",d(1),num(t.pts)),h("p.lead.in-up",d(1.7),"points"),!meta.day&&h("p.lead.in-up",d(2.4),ok?"You got them!":"So close"))}
  const n=S.table.length,tie=S.table[0].pts===S.table[1].pts;
  return h("div.st.st-win",{},h("p.kick.in-up",d(.2),"And the winner is"),h("div.st-podium",{},S.table.map((t,i)=>h("div"+(i?"":".first")+".in-up",{style:`${col(t.uid)};--d:${1.2+(n-1-i)*1.5+(i?0:.8)}s`},h("span",{},tie&&t.pts===S.table[0].pts?1:i+1),h("h2",{},t.p.name),h("b",{},num(t.pts))))))}

const ui={key:"",tune:"",said:new Set(),tap:false};
// make, draw, beat: another game's slides, how each looks, and what happens at which moment (mixend.js has the playlist draft's).
// done(true) when it played to the end, done(false) when skipped
export function story(room,later,done,{make=slidesOf,draw=slide,beat}={}){
  const S=make(room),{meta}=room.state,host=room.isHost(),at=()=>whereIs(S.l,room.state.meta.recap,room.now()),key=room.code+meta.seed;if(ui.key!==key)Object.assign(ui,{key,tune:"",said:new Set(),tap:false,over:false});
  let cur=at(),shown=-1;const segs=S.l.map(()=>h("i",{},h("i"))),stage=h("div.st-stage"),bars=h("div.st-segs",{"aria-hidden":"true"},segs);
  const go=i=>room.put({"meta/recap":{i:Math.max(0,i),at:room.now()}}).catch(()=>{}),skip=()=>go(S.l.length);
  const foot=h("div.st-foot",{},h("button.st-tap",{"data-quiet":"",hidden:!ui.tap,onclick:()=>{relock();ui.tap=false;ui.tune="";sing(S.l[at().i]);room.redraw()}},"Tap for sound"),host&&h("button.skip",{"data-quiet":"",onclick:skip},"Skip to results"));
  const root=h("section.story",{"data-tone":HUES[0],"aria-label":"How the game went"},wave(calm()),bars,stage,foot);
  const sing=x=>{if(!x)return;const k=S.qs[x.song]?.s;if(!k||ui.tune===x.at+k)return;const start=!ui.tune;ui.tune=x.at+k;if(!start)hush(.3);setTimeout(()=>{if(ui.tune!==x.at+k||ui.over||!document.querySelector(".story"))return;loop(k,{up:.6}).catch(e=>{if(e.name==="NotAllowedError"){ui.tap=true;foot.firstChild.hidden=false}})},start?0:320);const n=S.l[S.l.indexOf(x)+1];if(n)link(S.qs[n.song].s).catch(()=>{})};
  const once=(t,k,when,f)=>{const id=cur.i+k+(meta.recap?.at||0);if(t>=when&&!ui.said.has(id)){ui.said.add(id);if(t<when+900)f()}};
  const build=()=>{const x=S.l[cur.i];shown=cur.i;const hue=x.hue||OF[x.k]||HUES[x.i%HUES.length];root.dataset.tone=hue;root.style.cssText=`--bg:${hue};--ink:${onColor(hue)};--alt:${HUES[((x.i||0)+3)%HUES.length]};--late:${-Math.round(cur.t)}ms`;root.dataset.kind=x.k;pageColor(hue);const w=root.querySelector(".wave");w.width=0;stage.replaceChildren(draw(S,x,room));sing(x);S.table.length&&step()};
  const rows=()=>[...stage.querySelectorAll(".st-table>div")];
  function step(){const x=S.l[cur.i],t=cur.t;segs.forEach((g,i)=>g.firstChild.style.transform=`scaleX(${i<cur.i?1:i>cur.i?0:Math.min(1,t/x.len)})`);
    if(beat)beat({S,x,t,room,once});else if(x.k==="song"){const from=Math.min(2600,x.len*.48),p=Math.max(0,Math.min(1,(t-from)/800)),e=1-(1-p)**3;for(const r of rows()){const a=+r.dataset.a,b=+r.dataset.b;r.lastChild.textContent=num(a+(b-a)*e);r.classList.toggle("on",t>from-500);r.style.setProperty("--r",t>from+500?r.dataset.to:r.dataset.from)}
      once(t,"in",60,()=>sfx.flip(cur.i%4));once(t,"pts",from,()=>Object.values(S.rounds[x.i]).some(y=>y.why?.some(w=>w[0].startsWith("Stolen")))?sfx.steal():Object.values(S.rounds[x.i]).some(y=>y.pts>0)&&sfx.combo())}
    else if(x.k==="open")once(t,"in",650,()=>sfx.drum());else if(x.k==="you")once(t,"in",550,()=>sfx.shine(1));
    else if(x.k==="win"){const n=S.many?S.table.length:0;for(let i=1;i<n;i++)once(t,"p"+i,1200+(i-1)*1500,()=>sfx.flip(i%4));once(t,"win",S.many?2000+(n-1)*1500:1000,()=>{const ok=S.many?S.table[0].uid===room.uid:S.table[0].right>=Math.ceil(S.qs.length*.6);ok?(sfx.win(),confetti()):sfx.ruled()})}}
  const tick=()=>{if(ui.over)return;cur=at();if(cur.i>=S.l.length){ui.over=true;const r=room.state.meta.recap||{};return done(r.i<S.l.length)}if(cur.i!==shown)build();else step()};
  if(cur.i<S.l.length)build();else setTimeout(tick);
  later(setInterval(tick,33));
  if(host){root.classList.add("mine");root.onclick=e=>{if(e.target.closest("button"))return;const back=e.clientX<innerWidth*.28;cur=at();go(back?(cur.t>1500?cur.i:cur.i-1):cur.i+1)};
    const keys=e=>{if(!root.isConnected)return removeEventListener("keydown",keys);if(e.target.closest?.("input"))return;if(e.key==="ArrowRight"||e.key===" "){if(e.target.closest?.("button")&&e.key===" ")return;e.preventDefault();go(at().i+1)}else if(e.key==="ArrowLeft"){e.preventDefault();go(at().i-1)}};
    if(ui.keys)removeEventListener("keydown",ui.keys);ui.keys=keys;addEventListener("keydown",keys)}
  return root}
