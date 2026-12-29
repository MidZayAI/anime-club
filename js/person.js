// The Stats page: one player's card on top, then everything about them in three tabs. Address: #stats-<name>-<tab>.
// Changing person or tab, a new rating or a finished game only updates what changed, so the page never jumps.
import {DB,DONE,avg,folks,h,num,onColor,paint,pageColor} from "./core.js";
import {KINDS,songOf} from "./quiz.js";
import {board} from "./stage.js";
import {rate,ratings} from "./taste.js";
import {whoAmI} from "./room.js";
import {wouldLike} from "./guess.js";
import {calm} from "./motion.js";
import {sfx} from "./sound.js";
import {list} from "./market.js";
import {bars,curves,lines,ring,scores,seen,timeline,untell,versus,wheel} from "./charts.js";
import {S,follow,forget,names,who,plural,pct,one,color,dot,once,prof,games,loveOf,songsOf,bought,showScore,finish,showCard,shelf,openShow,stopSong,mark,tapSong,track,cd,small,panel,chart,picks,hoverSay,count,hand,safe} from "./parts.js";
import {NAMES,STEPS,answers,buys,byKind,oneEach,share,spending,wins} from "./games.js";

const TABS=[["anime","Anime"],["songs","Songs"],["games","Games"]],DARK="#110e1b";
Object.assign(S,{tab:"anime",genre:null,score:null,song:null,side:"up",all:{}});
// A title for how they play and watch. Everyone gets a different one, for whatever sets them apart the most.
const TITLES=[
  ["The champion",u=>{const l=games().filter(x=>x.by===u);return l.length>5?wins(l)/l.length:0},x=>`Wins ${pct(x)} of their games`,1.2],
  ["The big spender",u=>avg(games().filter(x=>x.by===u&&x.kind==="mix").map(x=>Math.max(0,...list(x.songs).map(s=>s.c)))),x=>`Their priciest song is $${Math.round(x)} on average`,1.2],
  ["The bargain hunter",u=>{const l=bought().filter(x=>x.by===u);return l.length>9?l.filter(x=>x.c<=5).length/l.length:0},x=>`${pct(x)} of their songs cost $5 or less`,1.1],
  ["The professor",u=>share(answers(games().filter(x=>x.by===u)))||0,x=>`Gets ${pct(x)} of quiz questions right`,1.2],
  ["The hopeless romantic",u=>prof(u).done.filter(r=>r.a.g.includes("Romance")).length/(prof(u).done.length||1),x=>`${pct(x)} of their shows are romance`,.9],
  ["The quitter",u=>prof(u).dropRate,x=>`Drops ${pct(x)} of what they start`,.7],["The veteran",u=>prof(u).hours,x=>`${num(x)} hours in and still going`,.7],
  ["The critic",u=>10-prof(u).mean,x=>`Gives a ${one(10-x)} on average`,1],["The wildcard",()=>.001,()=>"Nobody knows what they'll do next",.01]];
const titles=()=>once("titles",()=>{const P=names(),opts=TITLES.flatMap(([t,f,say,w],i)=>{const v=P.map(f);return P.map((u,k)=>({u,i,t,say:say(v[k]),v:v[k]?w*(v[k]/(avg(v.filter((_,j)=>j!==k))||v[k])):0}))}).sort((a,b)=>b.v-a.v),out={},used=new Set();
  for(const o of opts)if(!out[o.u]&&!used.has(o.i)&&o.v>0){used.add(o.i);out[o.u]=o}for(const u of P)out[u]??={t:"The wildcard",say:"Nobody knows what they'll do next"};return out});

const span=y=>`${y} to ${Math.min(y+4,new Date().getFullYear())}`; // five years, but never the future
// ---- Anime
const inGenre=r=>!S.genre||r.a.g.includes(S.genre);
function animeTab(){
  const u=()=>S.user,rows=()=>prof(u()).rated.filter(inGenre),v=()=>[u(),S.genre,DB.updated];
  const pickGenre=k=>{S.genre=k;S.score=null;update();sfx.tap()};
  const bar=h("div.filter",{hidden:true},h("span"),h("button",{type:"button",onclick:()=>pickGenre(null)},"Show all"));bar.update=()=>{bar.hidden=!S.genre;if(S.genre)bar.firstChild.replaceChildren(h("b",{},S.genre),` ${plural(prof(u()).done.filter(inGenre).length,"show")}`)};
  return[bar,
    panel("Genre wheel",".half",v,(b,m)=>{const s=prof(u()),l=s.genres.filter(g=>g.avg).slice(0,12),top=l.slice().sort((a,b)=>b.avg-a.avg)[0],order=l.flatMap((_,i)=>i%2?[]:[l[i],l[l.length-1-i]]).filter((x,i,a)=>x&&a.indexOf(x)===i);
      const c=chart(b,m,()=>wheel({pick:pickGenre,say:x=>x?[h("strong",{},one(x.avg)),h("span",{},`from ${plural(x.n,"show")}`),h("small",{},"Tap to clear")]:[h("strong",{},"All"),h("span",{},"Spin it or tap a genre")]}));
      if(!m.spin){m.spin=h("button.spin",{type:"button",onclick:()=>c.spin()},"Spin");b.append(m.spin)}if(m.u!==u()||m.d!==DB.updated){m.u=u();m.d=DB.updated;c.set(order,S.genre)}else if(!S.genre)c.set(order,null);
      return{sub:`Wider means more shows, longer means higher scores. ${top?`${top.k} scores best.`:""}`}}),
    panel("Scores",".half",()=>[...v(),S.score],(b,m)=>{const l=rows(),hist=x=>Array.from({length:10},(_,i)=>x.filter(n=>n===i+1).length),t=l.filter(r=>r.a.m),off=avg(t.map(r=>r.score-r.a.m));
      const c=chart(b,m,()=>scores({pick:n=>{S.score=n;update()}}));m.tray??=b.appendChild(h("div.tray"));const sel=S.score??Math.max(0,...l.filter(safe).map(r=>r.score));c.set({mine:hist(l.map(r=>r.score)),other:hist(t.map(r=>Math.round(r.a.m))),name:"MyAnimeList",sel});
      const some=l.filter(r=>r.score===sel&&safe(r)).sort((a,b)=>b.a.p-a.a.p);m.tray.replaceChildren(...some.slice(0,14).map(r=>small(r)));m.tray.hidden=!some.length;
      return{sub:!l.length?"Nothing rated here.":`${one(avg(l.map(r=>r.score)))} on average, ${Math.abs(off)<.05?"the same as":`${one(Math.abs(off))} ${off<0?"below":"above"}`} MyAnimeList (the white lines). Tap a column to see the shows.`}}),
    panel("Through the years",".full",v,(b,m)=>{const all=prof(u()).p.rows.filter(r=>r.a.y&&safe(r)&&(r.score||r.status===DONE)),ys=all.map(r=>r.a.y).sort((a,b)=>a-b),from=Math.max(ys[0]||2000,ys[Math.floor(ys.length*.03)]||0),l=all.filter(inGenre).filter(r=>r.score);
      const c=chart(b,m,()=>timeline({pick:r=>openShow(r),say:r=>[h("img",{src:r.a.c,alt:""}),h("div",{},h("b",{},r.a.t),h("span",{},`${r.a.y}. ${r.score?`Rated ${r.score}`:"Not rated"}`))]}));c.style.setProperty("--c",color(u()));if(all.length)c.set({rows:all,from,to:ys.at(-1),dim:r=>!inGenre(r)});
      const by=new Map();for(const r of l){const k=Math.floor(r.a.y/5)*5;by.get(k)?.push(r.score)??by.set(k,[r.score])}const best=[...by].filter(([,x])=>x.length>=5).sort((a,b)=>avg(b[1])-avg(a[1]))[0];
      return{hide:!all.length,sub:`Every dot is a show. Big and bright means a high score, gold is a 10.${best?` ${span(best[0])} scores best, ${one(avg(best[1]))}.`:""}`}}),
    panel("Hot takes",".half",()=>[...v(),S.side],(b,m)=>{const l=prof(u()).takes.filter(inGenre),up=S.side==="up",x=(up?l:l.slice().reverse()).filter(t=>up?t.diff>0:t.diff<0).slice(0,6);
      m.p?.remove();b.prepend(m.p=picks("",[["up","Liked more"],["down","Liked less"]],S.side,k=>{S.side=k;update()}));const c=chart(b,m,lines);c.set(x.map(t=>({k:t.a.id,art:small(t),t:t.a.t,sub:`${one(Math.abs(t.diff))} ${up?"above":"below"} everyone`,marks:[{v:+t.a.m.toFixed(1),name:"MyAnimeList"},{v:t.score,name:u(),c:color(u()),me:true}]})));
      return{hide:!l.length,sub:"Where they stand against everyone on MyAnimeList (gray)."}}),
    panel("Favorite studios",".half",v,(b,m)=>{const g=new Map();for(const r of rows())for(const k of r.a.s||[])g.get(k)?.push(r)??g.set(k,[r]);const least=S.genre?2:4,l=[...g].filter(([,x])=>x.length>=least).map(([k,x])=>({k,n:x.length,avg:avg(x.map(r=>r.score))})).sort((a,b)=>b.avg-a.avg).slice(0,8);
      chart(b,m,bars).set(l.map(x=>({k:x.k,v:x.avg/10,say:`${one(x.avg)} from ${x.n}`})));return{hide:!l.length,sub:`Average score, with at least ${least} shows.`}}),
    panel("What they drop",".full",()=>[u(),DB.updated],(b,m)=>{const s=prof(u()),l=s.drops.slice(0,6),P=folks().filter(p=>p.user!==u()),max=Math.max(.01,...l.map(x=>x.rate)),ref=k=>avg(P.map(p=>prof(p.user).drops.find(x=>x.k===k)?.rate||0)),top=Math.max(max,...l.map(x=>ref(x.k)));
      const c=chart(b,m,bars);c.set(l.map(x=>({k:x.k,v:x.rate/top,ref:ref(x.k)/top,say:pct(x.rate)})));m.tray??=b.appendChild(h("div.tray"));const d=s.dropped.filter(safe).sort((a,b)=>b.a.p-a.a.p);m.tray.replaceChildren(...d.slice(0,16).map(r=>small(r)));
      return{hide:!d.length,sub:`${plural(s.dropped.length,"show")}, or ${pct(s.dropRate)} of what they start. White lines are the others' average.`}}),
    wall("The 10s",10),wall("The 1s",1)]}
function wall(title,n){return panel(title,".full.bare",()=>[S.user,S.genre,DB.updated,!!S.all[n],games().length],(b)=>{
  const l=prof(S.user).rated.filter(r=>r.score===n&&safe(r)&&inGenre(r)),order=l.map(r=>[finish(r,S.user).kind==="signature"?0:finish(r,S.user).tens?1:2,r]).sort((a,b)=>a[0]-b[0]||b[1].a.p-a[1].a.p).map(x=>x[1]),many=innerWidth<700?6:10,some=S.all[n]?order:order.slice(0,many);
  b.replaceChildren(shelf("",some.map((r,i)=>showCard(r,S.user,{style:`--i:${i%10}`}))),...(order.length>some.length?[h("button.more",{type:"button",onclick:()=>{S.all[n]=true;update()}},`Show all ${order.length}`)]:[]));
  return{hide:!l.length,title:`${title}`,sub:`${plural(l.length,"show")}. Tap a card to turn it over.`}})}

// ---- Songs
function songsTab(){
  const u=()=>S.user,l=()=>songsOf(u()),v=()=>[u(),S.loaded,l().map(x=>x.id+x.n+x.rest)];
  const none=panel("Songs",".full",v,b=>{b.replaceChildren(h("p",{},S.loaded?`${u()} has rated ${plural(l().length,"song")} so far. Rate a few after a songs game to fill this page.`:"Loading songs…"),S.loaded&&h("p",{style:"margin-top:16px"},h("a.btn",{href:"#songs"},"Play the songs quiz"))||"");return{hide:l().length>=5}});
  const need=(f,n=5)=>(b,m)=>l().length<n?{hide:true}:f(b,m,l());
  const top=(x,k)=>x.slice().sort((a,b)=>k*(b.n-a.n)||k*(avg(b.rest.map(r=>r[1]))-avg(a.rest.map(r=>r[1])))||0);
  return[none,
    panel("Favorite songs",".full.bare",v,need((b,m,x)=>{b.replaceChildren(shelf("",top(x,1).slice(0,innerWidth<700?6:10).map((y,i)=>track(y,u(),{style:`--i:${i}`}))));return{sub:"Tap a card to hear it."}})),
    likeIt(),
    panel("Scores",".half",()=>[...v(),S.song],need((b,m,x)=>{const hist=l=>Array.from({length:10},(_,i)=>l.filter(n=>n===i+1).length),others=x.flatMap(y=>y.rest.map(r=>r[1])),c=chart(b,m,()=>scores({pick:n=>{S.song=n;update()}}));m.tray??=b.appendChild(h("div.tray"));
      const sel=S.song??x[0].n;c.set({mine:hist(x.map(y=>y.n)),other:others.length?hist(others):null,name:"the others",sel});const some=x.filter(y=>y.n===sel);m.tray.replaceChildren(...some.slice(0,21).map(cd));m.tray.hidden=!some.length;mark();
      return{sub:`${plural(x.length,"song")}, ${one(avg(x.map(y=>y.n)))} on average.${others.length?" The white lines are the others, on the same songs.":""} Tap a column to hear them.`}})),
    panel("Song against show",".half",v,need((b,m,x)=>{const d=x.map(y=>({...y,k:y.id,x:showScore(u()).get(y.a.f),y:y.n})).filter(y=>y.x),c=chart(b,m,()=>versus({x:"Show",y:"Song",pick:y=>tapSong(y.id),say:y=>[h("img",{src:y.a.c,alt:""}),h("div",{},h("b",{},y.s.n),h("span",{},`Song ${y.y}, ${y.a.t} ${y.x}`))]}));
      c.style.setProperty("--c",color(u()));if(d.length)c.set(d);const up=d.filter(y=>y.y>y.x).length;return{hide:d.length<5,sub:`Above the line, the song beats its show: ${up} of ${d.length}. Tap a dot to hear it.`}})),
    panel("Only they love it",".half",v,need((b,m,x)=>{const d=x.filter(y=>y.n>=7&&y.rest.length).map(y=>({...y,gap:y.n-Math.max(...y.rest.map(r=>r[1]))})).filter(y=>y.gap>=2).sort((a,b)=>b.gap-a.gap||b.n-a.n).slice(0,6);chart(b,m,lines).set(d.map(songLine(u())));return{hide:!d.length,sub:"Their favorites that nobody else gets."}})),
    panel("Everyone else loves it",".half",v,need((b,m,x)=>{const d=x.filter(y=>y.rest.length).map(y=>({...y,gap:Math.min(...y.rest.map(r=>r[1]))-y.n})).filter(y=>y.gap>=2).sort((a,b)=>b.gap-a.gap||a.n-b.n).slice(0,6);chart(b,m,lines).set(d.map(songLine(u())));return{hide:!d.length,sub:"And they don't."}})),
    panel("Artists",".half",v,need((b,m,x)=>{const g=new Map();for(const y of x)g.get(y.s.by)?.push(y.n)??g.set(y.s.by,[y.n]);const d=[...g].filter(([,n])=>n.length>=3).map(([k,n])=>({k,v:avg(n)/10,say:`${one(avg(n))} from ${n.length}`})).sort((a,b)=>b.v-a.v).slice(0,8);chart(b,m,bars).set(d);return{hide:!d.length,sub:"Average, with at least 3 songs rated."}})),
    panel("By year",".half",v,need((b,m,x)=>{const by=(l,f)=>{const g=new Map();for(const y of l){const k=Math.floor(y.a.y/5)*5;if(k)g.get(k)?.push(...f(y))??g.set(k,[...f(y)])}return g},mine=by(x,y=>[y.n]),rest=by(x,y=>y.rest.map(r=>r[1]));
      const d=[...mine].filter(([,n])=>n.length>=4).sort((a,b)=>a[0]-b[0]).map(([k,n])=>({k:span(k),v:avg(n)/10,ref:rest.get(k)?.length?avg(rest.get(k))/10:null,say:`${one(avg(n))} from ${n.length}`}));chart(b,m,bars).set(d);return{hide:d.length<2,sub:"Average for the show's year. White lines are the others."}})),
    panel("Least favorite",".full.bare",v,need((b,m,x)=>{const d=top(x,-1).filter(y=>y.n<=4).slice(0,innerWidth<700?6:10);b.replaceChildren(shelf("",d.map((y,i)=>track(y,u(),{style:`--i:${i}`}))));return{hide:!d.length,sub:"If you dare."}}))]}
const songLine=u=>y=>({k:y.id,art:cd(y),t:y.s.n,sub:y.a.t,marks:[...y.rest.map(([v,n])=>({v:n,name:v,c:color(v)})),{v:y.n,name:u,c:color(u),me:true}]});

// Songs they haven't rated, with a guess. The list stays put while they rate it, and each rating shows how close the guess was.
const why=(x,me)=>{const they=me?"You":"They";const f=x.friends.filter(y=>y[1]>=8).sort((a,b)=>b[1]-a[1])[0];return f?`${f[0]} gave it a${f[1]===8?"n":""} ${f[1]}`:x.show>=8?`${they} gave ${x.a.t} a${x.show===8?"n":""} ${x.show}`:"Popular everywhere"};
function likeIt(){
  const u=()=>S.user,mine=()=>whoAmI()?.list===u();
  return panel("Songs they'd like",".full",()=>[u(),S.loaded,mine(),ratings()[u()]],(b,m)=>{
    const all=ratings(),fresh=skip=>{if(m.user!==u())m.past=[];m.user=u();m.list=S.loaded?wouldLike(u(),all,showScore(u()),10,skip):[]};if(m.user!==u()||!m.list?.length)fresh();
    const row=x=>{const n=all[u()]?.[x.id]||0,off=Math.abs(n-x.n);return h("div.like"+(n?".rated":""),{},cd(x),h("div.like-t",{},h("b",{},x.s.n),h("span",{},`${x.s.by}. ${x.a.t}`),h("span.like-w",{},n?off<.75?"Called it":`${one(off)} off`:why(x,mine()))),
      h("div.like-ns",{},h("div.like-n",{},h("span",{},"Guess"),h("b",{},one(x.n))),n>0&&h("div.like-n.real",{},h("span",{},"Rated"),h("b",{},n))),mine()&&h("div.nums",{role:"group","aria-label":"Rate "+x.s.n},Array.from({length:10},(_,i)=>h("button",{type:"button","data-quiet":"","aria-pressed":String(n===i+1),"aria-label":`${i+1} out of 10`,onclick:()=>{sfx.slot();rate(u(),x.id,i+1);forget();update();b.querySelectorAll(".like")[m.list.indexOf(x)]?.querySelectorAll(".nums button")[i]?.focus({preventScroll:true})}},i+1))))};
    const draw=()=>{b.replaceChildren(h("div.likes",{},m.list.map(row)),h("button.more",{type:"button",onclick:()=>{(m.past??=[]).push(...m.list.map(x=>x.id));fresh(m.past);if(!m.list.length){m.past=[];fresh()}draw()}},"Show 10 others"));mark()};draw();
    return{hide:!m.list.length,sub:`Not rated yet. The guess comes from their scores for the show, what their friends think and how popular it is.${mine()?" Rate one to see how close it was.":""}`}})}

// ---- Games
function gamesTab(){
  const u=()=>S.user,mine=()=>games().filter(x=>x.by===u()),v=()=>[u(),S.loaded,games().length,mine().length],kind=k=>byKind(games(),u())[k],vals=()=>[...v(),Object.values(ratings()).map(l=>Object.keys(l).length)];
  const day=t=>new Date(t).toLocaleDateString("en-US",{month:"short",day:"numeric"}),songX=x=>({id:x.s,n:x.love,s:songOf(x.s),a:DB.anime[songOf(x.s)?.id]});
  return[
    panel("Games",".full",v,b=>{b.replaceChildren(h("p",{},"No finished games yet. Play with a friend and they show up here."));return{hide:mine().length>0}}),
    panel("Wins",".full",v,(b,m)=>{const k=byKind(games(),u());m.r??=Object.keys(NAMES).map(n=>{const r=ring(),t=h("p");b.append(h("div.win",{},r,h("div",{},h("h3",{},NAMES[n]),t)));return[n,r,t]});b.classList.add("wins");
      for(const [n,r,t] of m.r){const l=k[n],w=wins(l),even=avg(l.map(x=>1/x.n));r.set(l.length?w/l.length:0,l.length?pct(w/l.length):"–");t.textContent=l.length?`${w} of ${l.length} won. Pure luck would be ${pct(even)}.`:"Not played yet"}
      return{hide:!mine().length,sub:`${plural(wins(mine()),"win")} in ${plural(mine().length,"game")}.`}}),
    panel("Game by game",".full",v,b=>{const l=mine();let best=0,run=0;for(const x of l){run=x.place===1?run+1:0;best=Math.max(best,run)}
      b.replaceChildren(h("div.form",{role:"list"},l.map((x,i)=>{const n=x.kind==="bid"?"quiz":x.kind,say=()=>`${NAMES[n]}, ${day(x.at)}. ${x.place===1?"Won":`Came ${["","first","second","third","fourth"][x.place]||x.place+"th"}`} with ${n==="quiz"?num(x.total):x.total} points against ${x.with.join(" and ")}.`;
        return h("i."+n+(x.place===1?".first":""),{role:"listitem",tabindex:0,style:`--h:${(x.n-x.place)/(x.n-1)};--i:${i}`,"aria-label":say(),"data-say":say()})})),h("div.legend",{},Object.entries(NAMES).map(([k,t])=>h("span",{},h("i."+k),t))));
      hoverSay(b.firstChild);seen(b.firstChild,()=>requestAnimationFrame(()=>b.firstChild?.classList.add("on")));return{hide:l.length<2,sub:`Tall and gold is a win.${best>1?` Longest streak: ${best}.`:""}`}}),
    panel("How they spend",".half",v,(b,m)=>{const all=names().map(n=>({name:n,c:color(n),me:n===u(),pts:spending(games().filter(x=>x.by===n&&x.kind==="mix"))})).filter(x=>x.pts),me=all.find(x=>x.me),c=chart(b,m,()=>curves({unit:x=>"$"+Math.round(x),ends:["First song","Last song"],say:x=>x===0?"Before the first song":x===1?"At the end":`${pct(x)} of the way in`}));if(all.length)c.set(all);
      const half=me?.pts[STEPS/2];return{hide:!me,sub:me?`Money spent during a playlist draft. ${u()} has used $${Math.round(half)} by halfway and goes home with $${Math.round(100-me.pts.at(-1))}.`:""}}),
    panel("Quiz questions",".half",v,(b,m)=>{const a=answers(kind("quiz")),o=answers(games().filter(x=>x.by!==u())),d=Object.entries(a).filter(([,x])=>x[1]>=4).map(([k,[ok,n]])=>({k,t:KINDS[k],v:ok/n,ref:o[k]?.[1]?o[k][0]/o[k][1]:null,say:`${pct(ok/n)} of ${n}`})).sort((x,y)=>y.v-x.v);chart(b,m,bars).set(d);
      return{hide:!d.length,sub:`${pct(share(a)||0)} right overall. White lines are the others.`}}),
    ...[["Best bargains",1,"Great songs for next to nothing."],["Worst buys",-1,"What were they thinking?"]].map(([t,k,say])=>panel(t,".half.bare",vals,b=>{const l=oneEach(bought().filter(x=>x.by===u()&&songOf(x.s)).sort((a,b)=>k*(b.off-a.off))).filter(x=>k*x.off>0).slice(0,3);
      b.replaceChildren(shelf(".three",l.map((x,i)=>{const e=track({...songX(x),note:`$${x.c}`},null,{style:`--i:${i}`});return e})));return{hide:!l.length,sub:say}})),
    panel("Bonuses and goals",".full",v,(b,m)=>{const l=kind("mix"),got={},g=l.filter(x=>x.goal);for(const x of l)for(const k of list(x.got))got[k]=(got[k]||0)+1;const d=[...(g.length?[{k:"Secret goal",v:g.filter(x=>x.done).length/g.length,say:`${g.filter(x=>x.done).length} of ${g.length}`}]:[]),...Object.entries(got).sort((a,b)=>b[1]-a[1]).map(([k,n])=>({k,v:n/l.length,say:`${n} of ${l.length}`}))];
      chart(b,m,bars).set(d);return{hide:!d.length,sub:"How often they earn each one in a playlist draft."}}),
    panel("Best playlist",".full.bare",vals,b=>{const x=kind("mix").slice().sort((a,b)=>b.total/(b.each*(b.gap||1.8))-a.total/(a.each*(a.gap||1.8)))[0];if(!x)return{hide:true};const l=list(x.songs).filter(s=>!s.u&&songOf(s.s));
      b.replaceChildren(shelf(l.length===6?".six":"",l.map((s,i)=>track({id:s.s,n:loveOf(s.s)??5,s:songOf(s.s),a:DB.anime[songOf(s.s).id],note:s.c?`$${s.c}`:"Free"},null,{style:`--i:${i}`}))));return{sub:`${x.total} points on ${day(x.at)} against ${x.with.join(" and ")}. ${x.place===1?"It won.":"It still lost."}`}}),
    panel("Best anime",".full.bare",v,b=>{const x=kind("anime").slice().sort((a,b)=>(b.build.v||0)-(a.build.v||0)||b.total-a.total)[0];if(!x)return{hide:true};const g=x.build;b.replaceChildren(h("div.best-a",{},board({name:g.pitch?`${u()}'s anime`:g.title||g.name,color:who(u()).color,picks:list(g.picks),genre:g.genre,pitch:g.pitch})));return{sub:`${x.total} points on ${day(x.at)} against ${x.with.join(" and ")}. ${x.place===1?"It won.":"It still lost."}`}})]}

// ---- the player card
function hero(){
  const name=h("h1"),title=h("p.hero-t"),say=h("p.hero-s"),nums=[["hours","hours of anime"],["done","shows finished"],["mean","average score",1],["songs","songs rated"],["won","games won"]].map(([k,t,d])=>({k,d,b:h("b"),t})),fan=h("div.hand"),el=h("div.hero-c",{},h("div.hero-l",{},name,title,say,h("div.hero-n",{},nums.map(n=>h("div",{},n.b,h("span",{},n.t))))),fan);let was="",cards="";
  el.update=()=>{const u=S.user,s=prof(u),x=titles()[u],l=hand(u),key=u+l.map(r=>r.a.id+":"+r.score);name.textContent=u;name.style.setProperty("--fit",Math.min(1,5.5/u.length));title.textContent=x.t;say.textContent=x.say;
    const val={hours:s.hours,done:s.done.length,mean:s.mean,songs:Object.keys(ratings()[u]||{}).length,won:wins(games().filter(g=>g.by===u))};for(const n of nums){if(was!==u)n.b._v=undefined;count(n.b,val[n.k],n.d||0)}was=u;
    if(key!==cards){const deal=cards!=="";cards=key;fan.replaceChildren(...l.map((r,i)=>h("div.hand-c",{style:`--i:${i};--k:${i-(l.length-1)/2}`},showCard(r,u))));fan.classList.remove("deal");void fan.offsetWidth;fan.classList.add("deal");if(deal&&!calm())l.forEach((_,i)=>setTimeout(()=>sfx.deal(i%4),90*i))}};
  return el}

// ---- the page
let parts=[],root=null;
const update=()=>{for(const p of parts)p.update()};
const pageHue=()=>S.tab==="songs"?DARK:S.tab==="games"?"#ffd60a":who(S.user).color;
function read(arg){const P=names(),i=arg.lastIndexOf("-"),a=P.includes(arg)?[arg]:[arg.slice(0,i),arg.slice(i+1)],user=P.find(x=>x.toLowerCase()===a[0]?.toLowerCase())||P[0],tab=TABS.some(t=>t[0]===a[1])?a[1]:"anime";if(user!==S.user)Object.assign(S,{genre:null,score:null,song:null,all:{}});S.user=user;S.tab=tab}
export function personPage(arg){
  read(arg);forget();parts=[];
  const top=hero(),body=h("div.pn-all"),people=h("div.who-t",{role:"group","aria-label":"Player"},folks().map(p=>h("button",{type:"button",style:paint(p.color),"data-u":p.user,onclick:()=>go(p.user,S.tab)},p.user))),tabs=h("div.tabs",{role:"tablist"},TABS.map(([k,t])=>h("button",{type:"button",role:"tab","data-tab":k,onclick:()=>go(S.user,k)},t)));
  root=h("section.block.shift.stat",{"data-tone":pageHue()},h("i.stat-rays",{"aria-hidden":"true"}),h("i.ent-grain",{"aria-hidden":"true"}),h("div.wrap",{},people,top,tabs,body));
  const dress=()=>{const hue=pageHue();root.dataset.tone=hue;root.style.cssText=`--c:${who(S.user).color};--on:${onColor(who(S.user).color)};--hi:${color(S.user)}`;pageColor(hue);root.classList.toggle("dark",S.tab==="songs");
    for(const b of people.children)b.setAttribute("aria-pressed",String(b.dataset.u===S.user));for(const b of tabs.children)b.setAttribute("aria-selected",String(b.dataset.tab===S.tab));tabs.style.setProperty("--at",TABS.findIndex(t=>t[0]===S.tab))};
  const fill=()=>{const l={anime:animeTab,songs:songsTab,games:gamesTab}[S.tab]();parts=[top,...l];update();body.replaceChildren(...l);body.classList.remove("in");void body.offsetWidth;body.classList.add("in")};
  function go(user,tab){if(user===S.user&&tab===S.tab)return;stopSong();untell();const same=tab===S.tab,y=tabs.getBoundingClientRect().top;if(user!==S.user)Object.assign(S,{genre:null,score:null,song:null,all:{}});S.user=user;S.tab=tab;address(user,tab);sfx.tap();dress();if(same)update();else{fill();if(y<0)tabs.scrollIntoView({behavior:"instant"})}}
  dress();fill();const stop=follow(()=>root?.isConnected&&update());
  return{nodes:[root],stop:()=>{stop();root=null}}}
const address=(u,t)=>window.history.replaceState(null,"",`#stats-${u}${t==="anime"?"":"-"+t}`);
