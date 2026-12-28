// Test only: thousands of playlist drafts without a screen, with players who spend in different ways. Returns {bad, info}.
const X=await import("/js/mix.js"),Q=await import("/js/quiz.js"),{DB,loadRest}=await import("/js/core.js");await loadRest();
const bad=new Set(),say=(ok,t)=>ok||bad.add(t),names=DB.people.map(p=>p.user),R=Math.random,one=l=>l[Math.floor(R()*l.length)],mix=l=>l.map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
// What a player is ready to pay. like: 0 to 10, how much they think of the song, with some error. left: songs still to come.
const HOW={fair:(m,like,left,n)=>like<5?0:m/Math.max(1,left/n)*(like/7)**2.2*(.85+R()*.4),cheap:(m,like)=>5+R()*4,stars:(m,like,left,n,has)=>like<7.6?0:m*(has?.6:.55),one:(m,like,left,n,has)=>has?0:like>8||left<3?m:0,picky:(m,like,left,n)=>like<6.8?0:m/Math.max(1,left/n*.6),blind:(m)=>R()<.4?R()*30:0,never:()=>0,
  chaser:(m,like,left,n)=>like<5.2?0:m/Math.max(1,left/n)*(like/7)**2.2*(.85+R()*.4), // looks only at the cards, not the song
  cards:(m,like,left,n)=>like<5?0:m/Math.max(1,left/n)*(like/7)**2.2*(.85+R()*.4)};
const bonus=(q,u,p)=>q.k==='glitch'?1.4:X.bonusOf(q,u,p)*1.6; // someone who chases special cards
// What the deck promises: something big, spread out, and settings that do what they say
const kinds={};let decks=0,mains=0,bigs=0,songs=0;
function deckOk(L,c,qs){decks++;songs+=qs.length;const e=qs.map(q=>q.e);say(e.some(x=>x==="main"||x==="icon"),"a game without an iconic song");say(!X.isBig(qs[0]),"the first song is a big one");say(!e.some((x,i)=>x&&e[i+1]),"two big songs in a row");
  if(e.includes("main"))mains++;bigs+=e.filter(Boolean).length;const pool=Q.poolOf(L,c),could=pool.some(s=>s.lb?.includes("iconic"));say(!could||qs.some(q=>Q.songOf(q.s).lb?.includes("iconic")),"an iconic song could have come up but didn't");
  if(c.hate&&pool.filter(s=>L.some(p=>p.list&&Q.hatedBy([p],s.id).some(u=>DB.people.find(x=>x.user===u).rows.find(r=>r.a.id===s.id)?.score<=3))).length>8)say(e.includes("rust"),"no hated song");if(!c.hate)say(!e.includes("rust"),"a hated song with the setting off");if(!c.cards)say(!qs.some(q=>q.k),"a special card with the setting off");
  for(const q of qs){if(q.k)kinds[q.k]=(kinds[q.k]||0)+1;if(q.k==="glitch")say(q.x>=0,"a glitched song below zero");say(!q.e||q.e==="icon"||q.by?.length||q.o,"an entrance without a name: "+q.e)}}
function game(hows,each,cfg={}){
  const us=hows.map((_,i)=>"p"+i),lists=mix(names),players=Object.fromEntries(us.map((u,i)=>[u,{uid:u,name:lists[i]||"Guest",list:lists[i]||"",online:true}])),c={...Q.BASE,...Q.PRESETS.mix[2],each,...cfg},L=us.map(u=>players[u]);
  if(Q.showsIn(Q.poolOf(L,c))<us.length*(each+1))return null; // the menu doesn't let this one start
  const {qs,spare}=X.buildMix(L,c,"m"+R()),meta={seed:"x",order:us,qs,spare,phase:"play",round:0,roundAt:0,cfg:c,taste:{}},lots={},votes={};
  say(qs.length===each*us.length,`asked for ${each*us.length} songs, got ${qs.length}`);say(spare.length===us.length,"not enough spare songs");
  say(new Set([...qs,...spare].map(q=>Q.fam(Q.songOf(q.s)))).size===qs.length+spare.length,"the same show twice in a game");
  deckOk(L,c,qs);
  qs.forEach((q,r)=>{const t=X.tableOf(meta,lots),s=Q.songOf(q.s),caps=us.map((u,i)=>{const own=X.opinion(u,players[u],s)??6,like=.5*own+.5*X.quality(s)+(R()-.5)*3;return{u,c:!X.canBuy(meta,t,u)?0:Math.min(t.money[u],Math.floor(HOW[hows[i]](t.money[u],hows[i]==="chaser"?bonus(q,u,players)+5:like+(hows[i]==="cards"?bonus(q,u,players)-.9:0),qs.length-r,us.length,t.won[u].length)))}}).filter(x=>x.c>0);
    const top=mix(caps).sort((a,b)=>b.c-a.c),n=top[0];lots[r]=n?{bids:{0:{uid:n.u,c:Math.min(n.c,(top[1]?.c||0)+1),at:1}},sold:{n:"1",at:2}}:{sold:{n:"0",at:2}}});
  meta.phase="done";const t=X.tableOf(meta,lots);for(const u of us){say(t.money[u]>=0,"someone overspent");say(t.won[u].length<=each+2,"someone has too many songs");say(t.won[u].length>0,"someone ended with an empty playlist")}
  say(new Set(us.flatMap(u=>t.won[u].map(x=>x.s))).size===us.reduce((n,u)=>n+t.won[u].length,0),"one song in two playlists");
  meta.final=X.scoreAll(meta,players,lots);for(const u of us){const f=meta.final[u];say(Number.isFinite(f.total)&&Math.abs(f.rows.reduce((s,x)=>s+x[1],0)-f.total)<.06,"the formula doesn't add up");say(f.rows.length===4,"a line of the formula is missing");say(Math.abs(f.rows[3][1])<=6,"card bonuses go over the limit")}
  if(us.length>2)for(const v of us){const sc=u=>t.won[u].reduce((s,x)=>{const song=Q.songOf(x.s);return s+(X.opinion(v,players[v],song)??X.quality(song))-5},0)+(R()-.5)*8;votes[v]=us.filter(u=>u!==v).sort((a,b)=>sc(b)-sc(a))[0]}
  const rank=X.rankMix(meta,players,lots,votes);say(rank.l.length===us.length,"a player is missing from the result");return{rank,t,final:meta.final,meta,us,hows}}
const N=typeof mixGames==="number"?mixGames:500,win={},pct=x=>Math.round(100*x),rows={};let ties=0,three=0;
// Each style against two ordinary players, judged only by the formula, and by votes. An even share is 33%.
for(const how of Object.keys(HOW)){let f=0,v=0,len=0,two=0;
  for(let i=0;i<N;i++){const g=game([how,"fair","fair"],one([4,5,6,6])),best=g.us.slice().sort((a,b)=>g.final[b].total-g.final[a].total)[0];f+=best==="p0";v+=g.rank.l[0].uid==="p0";len+=g.t.won.p0.length;ties+=g.rank.tied;three++;for(const [k,n] of g.final.p0.rows)((rows[how]??={})[k]??=[]).push(n);
    const d=game([how,"fair"],6);two+=d.rank.l[0].uid==="p0"}
  win[how]={formula:pct(f/N),votes:pct(v/N),two:pct(two/N),songs:+(len/N).toFixed(1)}}
for(const h of ["cheap","stars","one","picky","chaser"]){say(win[h].formula<=30,`playing "${h}" wins ${win[h].formula}% on the formula`);say(win[h].two<=48,`playing "${h}" wins ${win[h].two}% with two players`)}
say(win.cards.formula<=62,`weighing up songs and cards wins ${win.cards.formula}%, so cards matter too much`);
for(const h of ["never","blind"])say(win[h].formula<30&&win[h].two<45,`playing "${h}" wins ${win[h].formula}% / ${win[h].two}%`);
for(let i=0;i<60;i++){for(const cfg of[{big:"stacked"},{cards:false},{hate:false},{tiers:[4],who:"any"},{labels:["under"]},{to:2005}])game(["fair","fair","fair"],one([4,6]),cfg);game(["fair","fair"],8);game(["fair","fair","fair"],8);game(["fair","fair","fair","cheap"],4);game(["never","never"],4);game(["never","never","never"],6)}
const mean=Object.fromEntries(Object.entries(rows).map(([h,o])=>[h,Object.values(o).map(l=>+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1)).join("/")]));
return{bad:[...bad],info:JSON.stringify(win)+` tied votes ${pct(ties/three)}%; quality/own/room/cards ${JSON.stringify(mean)}; ${decks} decks, main event in ${pct(mains/decks)}%, big songs ${pct(bigs/songs)}%, cards ${JSON.stringify(kinds)}`}
