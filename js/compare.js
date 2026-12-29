// The Compare page: everyone at once, or two of you. Address: #compare, #compare-songs, #compare-songs-yMarsss--sgout.
// The circles on top choose the pair, and every panel below follows. Like on Stats, a new rating or a finished game only changes what it touches.
import {DB,avg,folks,h,num,pageColor} from "./core.js";
import {songOf} from "./quiz.js";
import {popularity} from "./mix.js";
import {ratings} from "./taste.js";
import {calm} from "./motion.js";
import {sfx} from "./sound.js";
import {agree,group} from "./stats.js";
import {curves,lines,overlap,ranking,strings,tugs,untell,versus} from "./charts.js";
import {S,finish,cd,chart,color,count,follow,forget,games,hand,mark,names,once,one,openShow,panel,picks,plural,prof,safe,shelf,showCard,small,stopSong,tapSong,track,who} from "./parts.js";
import {NAMES,kindOf} from "./games.js";

const TABS=[["shows","Shows"],["songs","Songs"],["games","Games"]],HUE={shows:"#fff3d6",songs:"#110e1b",games:"#ffd60a"},ALL="#8b7bff"; // ALL: the group as one
const C={pair:null,tab:"shows",wait:"",sort:"best",more:false,world:"up",part:""};
const P=()=>C.pair||names(),and=l=>l.length<3?l.join(" and "):`${l.slice(0,-1).join(", ")} and ${l.at(-1)}`,pairs=l=>l.flatMap((a,i)=>l.slice(i+1).map(b=>[a,b])),big=(a,b,f)=>Math.sign(f(b)-f(a));

// ---- numbers
const G=()=>once("g"+P(),()=>group(P().map(who))),taste=()=>once("taste",()=>JSON.stringify(ratings()));
const rowOf=(u,id)=>once("rows"+u,()=>new Map(who(u).rows.map(r=>[r.a.id,r]))).get(id);
// Songs at least two of the people on screen rated
const tracks=()=>once("t"+P(),()=>{const l=P(),R=ratings(),m=new Map();for(const u of l)for(const id in R[u]||{})(m.get(id)??m.set(id,[]).get(id)).push([u,R[u][id]]);
  return[...m].filter(([,by])=>by.length>1).map(([id,by])=>{const s=songOf(id),v=by.map(x=>x[1]);return{id,s,a:DB.anime[s?.id],by,avg:avg(v),lo:Math.min(...v),hi:Math.max(...v)}}).filter(x=>x.a)});
const songPairs=(a,b)=>{const R=ratings(),x=R[a]||{},y=R[b]||{};return Object.keys(x).filter(id=>y[id]).map(id=>[x[id],y[id]])};
// Every finished game that the people on screen played together: {game, kind, at, by: {name: record}}
const met=l=>once("met"+l,()=>{const m=new Map();for(const x of games())if(l.includes(x.by))(m.get(x.game)??m.set(x.game,{at:x.at,kind:kindOf(x),by:{}}).get(x.game)).by[x.by]=x;return[...m.values()].filter(g=>Object.keys(g.by).length>1)});
const duel=(a,b,kind)=>{const l=met([a,b]).filter(g=>!kind||g.kind===kind);return{n:l.length,a:l.filter(g=>g.by[a].place<g.by[b].place).length,b:l.filter(g=>g.by[b].place<g.by[a].place).length}};
// How well two people match in the open tab. v: 0 to 1, for how close they sit.
const bond=(a,b)=>once(`bond${C.tab}${a}|${b}`,()=>{
  if(C.tab==="games"){const n=met([a,b]).length;return{n,say:plural(n,"game"),v:n/Math.max(1,...pairs(names()).map(([x,y])=>met([x,y]).length))}}
  const l=C.tab==="songs"?songPairs(a,b):[...prof(a).rated].map(r=>[r.score,rowOf(b,r.a.id)?.score]).filter(x=>x[1]),v=l.length<10?null:Math.max(0,agree(l));
  return{n:l.length,v:v??0,known:v!=null,pct:Math.round((v||0)*100),say:v==null?"Too few":`${Math.round(v*100)}%`,off:avg(l.map(([x,y])=>Math.abs(x-y))),same:l.filter(([x,y])=>x===y).length}});

const marks=by=>by.map(([u,v])=>({v,name:u,c:color(u)})),songLine=x=>({k:x.id,art:cd(x),t:x.s.n,sub:x.a.t,marks:marks(x.by)});
const art=(a,u)=>small(rowOf(u,a.id)||P().map(p=>rowOf(p,a.id)).find(Boolean),u),showLine=z=>({k:z.a.id,art:art(z.a,z.by[0].p.user),t:z.a.t,sub:z.a.y?String(z.a.y):"",marks:marks(z.by.map(x=>[x.p.user,x.score]))});
const two=()=>!!C.pair||names().length<3,wide=(b,yes)=>b.parentNode.classList.toggle("full",yes);
// One column for each person who stands alone, with what they stand alone on
function alone(b,m,l){m.c??=new Map();for(const u of names())if(!m.c.has(u)){const c=lines(),e=h("div.alone",{},h("h3",{style:`--c:${color(u)}`},u),c);b.append(e);m.c.set(u,{e,c})}
  b.classList.add("cols");for(const [u,x] of m.c){const rows=l.find(y=>y.u===u)?.rows||[];x.e.hidden=!rows.length;x.c.set(rows)}}

// ---- Shows
function showsTab(){
  const v=()=>[P(),DB.updated],saw=()=>once("saw"+P(),()=>{const m=new Map();for(const u of P())for(const r of prof(u).done)(m.get(r.a.id)??m.set(r.a.id,{r,u:[]}).get(r.a.id)).u.push(u);const o={};for(const x of m.values())(o[x.u.join("+")]??=[]).push(x);return o});
  return[
    panel("Biggest fights",".half",v,(b,m)=>{const l=G().fights.filter(z=>z.gap>=2).slice(0,two()?6:7);chart(b,m,lines).set(l.map(showLine));return{hide:!l.length,sub:"Same show, very different scores."}}),
    panel("Who has seen what",".half",()=>[...v(),C.part],(b,m)=>{const l=P();if(l.length>3)return{hide:true};const o=saw(),all=l.join("+"),sel=o[C.part]?C.part:all,some=(o[sel]||[]).filter(x=>safe(x.r)).sort((p,q)=>q.r.a.p-p.r.a.p),on=sel.split("+"),say=k=>k.length===l.length?l.length===2?"Both of you":"All three of you":k.length===1?`Only ${k[0]}`:and(k);
      const c=chart(b,m,()=>overlap({pick:k=>{C.part=k;sfx.tap();update()},name:k=>say(k)}));m.h??=b.appendChild(h("p.tray-h"));m.t??=b.appendChild(h("div.tray"));
      c.set({people:l.map(u=>({k:u,c:color(u)})),n:Object.fromEntries(Object.entries(o).map(([k,x])=>[k,x.length])),sel});m.h.replaceChildren(h("b",{},say(on)),` finished ${on.length===l.length?"these":"these, nobody else did"}. The best known:`);m.t.replaceChildren(...some.slice(0,14).map(x=>small(x.r,x.u[0])));return{sub:"Shows you've finished. Tap a part to see what's in it."}}),
    panel("Score against score",".half",v,(b,m)=>{if(!two())return{hide:true};const [x,y]=P(),d=prof(x).rated.map(r=>({r,k:r.a.id,x:r.score,y:rowOf(y,r.a.id)?.score})).filter(z=>z.y&&safe(z.r));return scatter(b,m,x,y,d,z=>z.r.a,z=>openShow(z.r,x),"Tap a dot to see the show.")}),
    panel("Genres",".half",v,(b,m)=>{const l=P(),least=5,of=(u,k)=>prof(u).rated.filter(r=>r.a.g.includes(k)).map(r=>r.score),keys=prof(l[0]).genres.map(g=>g.k),d=keys.map(k=>({k,by:l.map(u=>[u,of(u,k)])})).filter(x=>x.by.every(([,s])=>s.length>=least)).map(x=>({k:x.k,by:x.by.map(([u,s])=>[u,+avg(s).toFixed(1)])})).map(x=>({...x,gap:Math.max(...x.by.map(y=>y[1]))-Math.min(...x.by.map(y=>y[1]))})).sort((a,b)=>b.gap-a.gap).slice(0,two()?6:10);
      wide(b,!two());const c=chart(b,m,lines);c.classList.add("bare");c.classList.toggle("twin",!two());c.set(d.map(x=>({k:x.k,art:"",t:x.k,sub:`${one(x.gap)} apart`,dec:true,marks:marks(x.by)})));return{hide:!d.length,sub:"Average score for each genre, the biggest gaps first."}}),
    panel("The odd one out",".full",v,(b,m)=>{if(two())return{hide:true};const l=G().odd.map(o=>({u:o.p.user,rows:o.l.map(showLine)}));alone(b,m,l);return{hide:!l.some(x=>x.rows.length),sub:"The others agree. One of you doesn't."}}),
    panel("You all love",".full.bare",()=>[...v(),games().length],b=>{const l=G().loves.slice(0,innerWidth<700?6:10);b.replaceChildren(shelf("",l.map((z,i)=>{const u=P().find(u=>finish(rowOf(u,z.a.id),u).kind)||P()[0];return showCard(rowOf(u,z.a.id),u,{style:`--i:${i}`})})));return{title:two()?"You both love":"You all love",hide:!l.length,sub:"An 8 or higher from everyone. Tap a card to turn it over."}}),
    panel("What to watch next",".full",v,(b)=>{const l=G().recs;b.classList.add("cols");b.style.setProperty("--n",Math.min(3,l.length));
      b.replaceChildren(...l.map(r=>h("div.alone",{},h("h3",{style:`--c:${color(r.p.user)}`},r.p.user),r.l.length?h("div.recs",{},r.l.slice(0,6).map(z=>{const from=z.by.slice().sort((x,y)=>y.score-x.score)[0];return h("div.rec",{},small(rowOf(from.p.user,z.a.id),from.p.user),h("b",{},z.a.t),h("span",{},z.by.map(x=>h("span.by",{},h("i",{style:`--c:${color(x.p.user)}`}),`${x.p.user} ${x.score}`))))})):h("p",{},"Nothing left. You've seen it all."))));return{sub:C.pair?"Loved by the other one, and you haven't seen it.":"Loved by the others, and you haven't seen it. Whoever is closest to your taste counts more."}})]}
function scatter(b,m,x,y,d,of,pick,say){
  const c=chart(b,m,()=>versus({x:()=>m.x,y:()=>m.y,pick:z=>m.pick(z),say:z=>m.say(z)}));Object.assign(m,{x,y,pick,say:z=>[h("img",{src:of(z).c,alt:""}),h("div",{},h("b",{},z.s?.n||of(z).t),h("span",{},`${x} ${z.x}, ${y} ${z.y}`))]});c.style.setProperty("--c",ALL);if(d.length)c.set(d);
  const up=d.filter(z=>z.y>z.x).length,down=d.filter(z=>z.y<z.x).length;return{hide:d.length<5,sub:`${up===down?"You're equally kind.":`${up>down?y:x} is kinder, on ${Math.max(up,down)} of ${d.length}.`} ${say}`}}

// ---- Songs
const SOME=[10,100];
function songsTab(){
  const v=()=>[P(),S.loaded,taste()],need=(f,n=5)=>(b,m)=>tracks().length<n?{hide:true}:f(b,m,tracks());
  return[
    panel("Songs",".full",v,b=>{b.replaceChildren(h("p",{},S.loaded?"Two of you need to rate the same songs to fill this page. Rate a few after a songs game.":"Loading songs…"),S.loaded&&h("p",{style:"margin-top:16px"},h("a.btn",{href:"#songs"},"Play the songs quiz"))||"");return{hide:tracks().length>=5}}),
    panel("Your chart",".full",()=>[...v(),C.sort,C.more],need((b,m,x)=>{
      const one1=P().includes(C.sort),mine=y=>y.by.find(z=>z[0]===C.sort)?.[1],votes=(a,b)=>b.by.length-a.by.length||big(a,b,y=>y.avg)||big(a,b,y=>popularity(y.s)),how={best:(a,b)=>big(a,b,y=>y.avg)||votes(a,b),worst:(a,b)=>big(b,a,y=>y.avg)||votes(a,b),fights:(a,b)=>big(a,b,y=>y.hi-y.lo)||votes(a,b)};
      if(!one1&&!how[C.sort])C.sort="best";const all=(one1?x.filter(mine):x).sort(one1?(a,b)=>big(a,b,mine)||votes(a,b):how[C.sort]),most=C.sort==="worst"?20:SOME[1],l=all.slice(0,C.more?most:SOME[0]),full=Math.min(most,all.length);
      m.p?.remove();b.prepend(m.p=picks(".wrap-p",[["best","Best"],["worst","Worst"],["fights","Biggest fights"],...P().map(u=>[u,u])],C.sort,k=>{C.sort=k;sfx.tap();update()}));
      chart(b,m,ranking).set(l.map((y,i)=>({k:y.id,n:i+1,art:()=>cd(y),t:y.s.n,sub:`${y.s.by}, ${y.a.t}`,from:C.sort==="fights"?y.lo:0,to:C.sort==="fights"?y.hi:one1?mine(y):y.avg,say:C.sort==="fights"?y.hi-y.lo:one1?mine(y):one(y.avg),marks:marks(y.by)})));mark();
      m.b??=b.appendChild(h("button.more",{type:"button",onclick:()=>{C.more=!C.more;update();if(!C.more)m.c.scrollIntoView({block:"nearest"})}}));m.b.hidden=full<=SOME[0];m.b.textContent=C.more?"Show fewer":C.sort==="worst"?`Show the bottom ${full}`:`Show the top ${full}`;
      return{sub:`${plural(x.length,"song")} that at least two of you rated. Tap a cover to hear it.${C.sort==="fights"?" The number is how far apart you are.":""}`}})),
    panel("Biggest fights",".half",v,need((b,m,x)=>{const l=x.filter(y=>y.hi-y.lo>=3).sort((a,b)=>b.hi-b.lo-(a.hi-a.lo)||b.by.length-a.by.length||popularity(b.s)-popularity(a.s)).slice(0,two()?6:10);wide(b,!two());const c=chart(b,m,lines);c.classList.toggle("twin",!two());c.set(l.map(songLine));mark();return{hide:!l.length,sub:"Somebody is wrong here."}})),
    panel("Score against score",".half",v,need((b,m)=>{if(!two())return{hide:true};const [x,y]=P(),R=ratings(),d=tracks().map(t=>({...t,k:t.id,x:R[x]?.[t.id],y:R[y]?.[t.id]}));return scatter(b,m,x,y,d,z=>z.a,z=>tapSong(z.id),"Tap a dot to hear the song.")})),
    panel("You against the world",".full",()=>[...v(),C.world],need((b,m,x)=>{const up=C.world==="up",l=x.map(y=>({...y,k:y.id,x:Math.max(1,popularity(y.s)),y:y.avg})).sort((a,b)=>(up?1:-1)*((b.y-b.x)-(a.y-a.x))),top=l.filter(y=>up?y.y>y.x:y.y<y.x).slice(0,6);b.classList.add("pairup");
      const c=chart(b,m,()=>versus({x:"The world",y:"You",pick:y=>tapSong(y.id),say:y=>[h("img",{src:y.a.c,alt:""}),h("div",{},h("b",{},y.s.n),h("span",{},`You ${one(y.y)}, the world ${one(y.x)}`))]}));c.style.setProperty("--c",ALL);c.set(l);
      if(!m.r){m.l=lines();m.p=h("div");m.r=h("div.world",{},m.p,m.l);b.append(m.r)}m.p.replaceChildren(picks("",[["up","You like it more"],["down","You like it less"]],C.world,k=>{C.world=k;sfx.tap();update()}));m.l.set(top.map(y=>({k:y.id,art:cd(y),t:y.s.n,sub:y.a.t,marks:[{v:+y.x.toFixed(1),name:"The world"},{v:+y.y.toFixed(1),name:"You",c:ALL,me:true}]})));mark();
      return{sub:`Your average against how loved a song is outside your group (gray). Above the line you like it more: ${l.filter(y=>y.y>y.x).length} of ${l.length}.`}})),
    panel("The odd one out",".full",v,need((b,m,x)=>{if(two())return{hide:true};const n=names(),l=n.map(u=>({u,rows:x.filter(y=>y.by.length===n.length).map(y=>{const mine=y.by.find(z=>z[0]===u)[1],rest=y.by.filter(z=>z[0]!==u).map(z=>z[1]);return{...y,off:Math.abs(mine-avg(rest)),spread:Math.max(...rest)-Math.min(...rest)}}).filter(y=>y.spread<=1&&y.off>=3).sort((a,b)=>b.off-a.off||popularity(b.s)-popularity(a.s)).slice(0,4).map(songLine)}));alone(b,m,l);mark();return{hide:!l.some(y=>y.rows.length),sub:"The others agree. One of you doesn't."}})),
    panel("You all love",".full.bare",v,need((b,m,x)=>{const l=x.filter(y=>y.by.length===P().length&&y.lo>=8).sort((a,b)=>b.avg-a.avg||b.lo-a.lo||popularity(b.s)-popularity(a.s)).slice(0,innerWidth<700?6:10);b.replaceChildren(shelf("",l.map((y,i)=>track({...y,n:y.avg},null,{style:`--i:${i}`}))));mark();return{title:two()?"You both love":"You all love",hide:!l.length,sub:"An 8 or higher from everyone. Tap a card to hear it."}}))]}

// ---- Games
function gamesTab(){
  const v=()=>[P(),S.loaded,games().length],tug=(k,t,a,b,x,sub)=>({k,t,sub,a:x.a,b:x.b,ca:color(a),cb:color(b),na:a,nb:b}),kinds=(a,b)=>Object.entries(NAMES).map(([k,t])=>[k,t,duel(a,b,k)]).filter(x=>x[2].n);
  return[
    panel("Games",".full",v,b=>{b.replaceChildren(h("p",{},"No finished games together yet. Play one and it shows up here."));return{hide:met(P()).length>0}}),
    panel("Head-to-head",".half",v,(b,m)=>{const l=two()?kinds(...P()).map(([k,t,x])=>tug(k,t,...P(),x,plural(x.n,"game"))):pairs(P()).map(([a,b])=>[a,b,duel(a,b)]).filter(x=>x[2].n).map(([a,b,x])=>tug(a+b,`${a} and ${b}`,a,b,x,kinds(a,b).map(([,t,y])=>`${t} ${y.a}–${y.b}`).join(", ")));chart(b,m,tugs).set(l);return{hide:!l.length,sub:two()?`How often ${P()[0]} (left) and ${P()[1]} (right) finished above each other.`:"How often each of you finished above the other."}}),
    panel("Who outbids whom",".half",v,(b,m)=>{const won=(a,b)=>met([a,b]).reduce((n,g)=>n+(g.by[a].beat?.[b]||0),0),l=pairs(P()).map(([a,b])=>[a,b,{a:won(a,b),b:won(b,a)}]).filter(x=>x[2].a+x[2].b).map(([a,b,x])=>tug(a+b,`${a} and ${b}`,a,b,x,x.a===x.b?"Dead even":`${x.a>x.b?a:b} gets the last word ${Math.round(Math.max(x.a,x.b)/(x.a+x.b)*100)}% of the time`));chart(b,m,tugs).set(l);return{hide:!l.length,sub:"Songs won in a playlist draft when the two of you were the last ones bidding."}}),
    panel("The race",".full",v,(b,m)=>{const l=met(P()).sort((x,y)=>x.at-y.at),n=Object.fromEntries(P().map(u=>[u,[0]]));for(const g of l)for(const u of P())n[u].push(n[u].at(-1)+(g.by[u]?.place===1?1:0));const d=P().map(u=>({name:u,c:color(u),me:true,pts:n[u]}));
      const c=chart(b,m,()=>curves({unit:x=>x,ends:["First game","Now"],marks:x=>{const t=Math.max(4,...x.map(y=>y.pts.at(-1))),e=[2,5,10,20,50].find(y=>t/y<=5)||100;return Array.from({length:Math.ceil(t/e)+1},(_,i)=>i*e)},say:(_,i)=>m.say(i)}));m.say=i=>i?`Game ${i}: ${NAMES[l[i-1].kind]}, ${new Date(l[i-1].at).toLocaleDateString("en-US",{month:"short",day:"numeric"})}`:"Before the first game";if(l.length>1)c.set(d);
      let lead="",turns=0;for(let i=1;i<=l.length;i++){const s=P().slice().sort((x,y)=>n[y][i]-n[x][i]);if(n[s[0]][i]>n[s[1]][i]&&s[0]!==lead){if(lead)turns++;lead=s[0]}}
      return{hide:l.length<2,sub:`Total wins over ${plural(l.length,"game")} you played together. ${turns?`The lead changed ${turns===1?"once":turns+" times"}.`:"The lead never changed."}`}})]}

// ---- the top: who is being compared, and how they match
const VERDICT=[[.8,"Basically the same person"],[.7,"Very good taste, according to each other"],[.55,"Agree on the important things"],[.35,"Agree to disagree"],[0,"Not even watching the same shows"]];
function hero(tapName,tapPair){
  const name=h("h1"),title=h("p.hero-t"),say=h("p.hero-s"),row=h("div.hero-n"),map=strings({tap:tapName,link:tapPair}),hint=h("p.hint"),el=h("div.hero-c.cmp",{},h("div.hero-l",{},name,title,say,row),h("div.map",{},map,hint));let was="";
  const facts=l=>{const n=l.length;while(row.children.length<n)row.append(h("div",{},h("b"),h("span")));while(row.children.length>n)row.lastChild.remove();l.forEach(([v,t,d],i)=>{const [b,x]=row.children[i].children;x.textContent=t;count(b,v,d||0)})};
  el.update=()=>{const l=P(),all=pairs(names()).map(([a,b])=>({a,b,...bond(a,b)})),g=C.tab==="games",one2=two(),key=C.tab+l;let t,x,y,f;
    if(one2){const [a,b]=l,o=bond(a,b),d=duel(a,b);if(g){t=`${d.a}–${d.b}`;x=d.a===d.b?`${a} and ${b} are tied`:`${d.a>d.b?a:b} leads ${d.a>d.b?b:a}`;y="By who finished higher in each game";const w=met(l);f=[[w.length,"games together"],[w.filter(z=>z.by[a].place===1).length,`won by ${a}`],[w.filter(z=>z.by[b].place===1).length,`won by ${b}`]]}
      else{t=o.known?o.pct+"%":"?";x=`${a} and ${b}`;y=o.known?VERDICT.find(z=>o.v>=z[0])[1]:`Rate at least 10 of the same ${C.tab} to find out`;f=[[o.n,`${C.tab} both rated`],[o.off,"points apart",1],[o.same,"exact same scores"]]}}
    else if(g){const w=met(l),win=l.map(u=>[u,w.filter(z=>z.by[u]?.place===1).length]).sort((p,q)=>q[1]-p[1]);t="Compare";x=win[0][1]===win[1][1]?"It's a tie at the top":`${win[0][0]} is on top`;y=`${plural(win[0][1],"win")} in games you played together`;f=[[w.length,"games together"],...win.slice(0,3).map(([u,n])=>[n,`won by ${u}`])]}
    else{const s=all.filter(z=>z.known).sort((p,q)=>q.v-p.v)[0];t="Compare";x=s?`${s.a} and ${s.b}`:"Who matches?";y=s?`The closest match, ${s.pct}%`:C.tab==="songs"&&!S.loaded?"Loading songs…":`Rate more of the same ${C.tab} to find out`;
      const z=C.tab==="songs"?tracks():G().all.map(q=>({by:q.by,lo:q.low,hi:Math.max(...q.by.map(r=>r.score))})),every=z.filter(q=>q.by.length===l.length);f=[[every.length,`${C.tab} all of you rated`],[every.filter(q=>q.lo>=8).length,"all of you love"],[every.filter(q=>q.hi<=4).length,"all of you hate"]]}
    name.textContent=t;name.classList.toggle("huge-n",/\d/.test(t));title.textContent=x;say.textContent=y;if(was!==key){for(const b of row.querySelectorAll("b"))b._v=undefined;was=key}facts(f);
    map.set({nodes:folks().map(p=>({k:p.user,c:color(p.user),img:(hand(p.user)[2]||hand(p.user)[0]||p.rows[0]).a.c})),links:all,sel:C.pair,wait:C.wait,name:u=>C.pair?C.pair.includes(u)?`${u}. Back to everyone`:`${u}. Not in this pair`:`Compare ${u} with someone`});
    hint.textContent=C.wait?`Now tap who to compare ${C.wait} with`:C.pair?names().length>2?"Tap a circle to go back to everyone":"":names().length>2?"Tap two of you to compare. The circles can be dragged.":""};
  return el}

// ---- the page
let parts=[],root=null;const update=()=>{for(const p of parts)p.update()};
const address=()=>window.history.replaceState(null,"",`#compare${C.tab==="shows"?"":"-"+C.tab}${C.pair?"-"+C.pair.join("--"):""}`);
function read(arg){const t=TABS.find(([k])=>arg===k||arg.startsWith(k+"-")),rest=t?arg.slice(t[0].length+1):arg,l=rest.toLowerCase().split("--"),n=names(),p=n.filter(u=>l.includes(u.toLowerCase()));Object.assign(C,{tab:t?.[0]||"shows",pair:p.length===2&&n.length>2?p:null,wait:"",part:"",more:false,sort:"best"})}
export function comparePage(arg){
  if(names().length<2)return{nodes:[h("section.block",{"data-tone":HUE.games,style:`--bg:${HUE.games};--ink:#121216`},h("div.wrap",{},h("h1",{},"Compare needs two people")))],stop(){}};
  read(arg);S.user=names()[0];forget();parts=[];
  const all=[null,...pairs(names())],key=p=>p?p.join("--"):"",top=hero(tapName,(a,b)=>go({pair:[a,b]})),body=h("div.pn-all"),who2=h("div.who-t.who-2",{role:"group","aria-label":"Who to compare"},all.length>2&&all.map(p=>h("button",{type:"button","data-u":key(p),style:p?`--a:${who(p[0]).color};--b:${who(p[1]).color}`:null,onclick:()=>go({pair:p})},p?h("span",{},p[0]," + ",p[1]):"Everyone"))),tabs=h("div.tabs",{role:"tablist"},TABS.map(([k,t])=>h("button",{type:"button",role:"tab","data-tab":k,onclick:()=>go({tab:k})},t)));
  root=h("section.block.shift.stat.compare",{"data-tone":HUE[C.tab]},h("i.stat-rays",{"aria-hidden":"true"}),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap",{},who2,top,tabs,body));
  const dress=()=>{const hue=HUE[C.tab],l=P().map(u=>who(u).color);root.dataset.tone=hue;root.style.cssText=`--hi:${ALL};--r0:${l[0]};--r1:${l[1]};--r2:${l[2]||l[0]};--r3:${l[2]?l[0]:l[1]}`;pageColor(hue);root.classList.toggle("dark",C.tab==="songs");root.classList.toggle("duo-r",l.length===2);
    for(const b of who2.children)b.setAttribute("aria-pressed",String(b.dataset.u===key(C.pair)));for(const b of tabs.children)b.setAttribute("aria-selected",String(b.dataset.tab===C.tab));tabs.style.setProperty("--at",TABS.findIndex(t=>t[0]===C.tab))};
  const fill=()=>{const l={shows:showsTab,songs:songsTab,games:gamesTab}[C.tab]();parts=[top,...l];update();body.replaceChildren(...l);body.classList.remove("in");void body.offsetWidth;body.classList.add("in")};
  function go({tab=C.tab,pair=C.pair}){const same=tab===C.tab;if(same&&key(pair)===key(C.pair)&&!C.wait)return;stopSong();untell();const y=tabs.getBoundingClientRect().top;if(key(pair)!==key(C.pair))Object.assign(C,{part:"",sort:pair&&names().includes(C.sort)&&!pair.includes(C.sort)?"best":C.sort});Object.assign(C,{tab,pair,wait:"",more:false});address();sfx.tap();dress();if(same)update();else{fill();if(y<0)tabs.scrollIntoView({behavior:"instant"})}}
  function tapName(u){if(names().length<3)return;if(C.pair)return go({pair:null});if(C.wait&&C.wait!==u)return go({pair:names().filter(x=>x===u||x===C.wait)});C.wait=C.wait?"":u;sfx.tap();update()}
  if(/^#versus/.test(location.hash))address();dress();fill();const stop=follow(()=>root?.isConnected&&update());
  return{nodes:[root],stop:()=>{stop();root=null}}}
