// Test only: thousands of song games without a screen. Returns {bad, info}.
const Q=await import("/js/quiz.js"),{DB,loadRest}=await import("/js/core.js"),{ratingOf}=await import("/js/market.js");await loadRest();
const bad=new Set(),say=(ok,t)=>ok||bad.add(t),P=l=>l.map(list=>({list,name:list})),names=DB.people.map(p=>p.user),guest={name:"Guest",list:"",knows:""},one=l=>l[Math.floor(Math.random()*l.length)],some=l=>l.filter(()=>Math.random()<.5);
const rooms=[P(names.slice(0,1)),P(names.slice(0,2)),P(names.slice(1,3)),P(names),[...P(names.slice(0,1)),guest],[guest]],kinds={},cards={};let games=0,blocked=0,glitch=[];
const key=s=>Q.flat(s.n);let i=0;
while(games<1200&&i<4000){i++;
  const players=one(rooms),presets=Object.values(Q.PRESETS).map(p=>p[2]),x=Math.random()<.5?one(presets):{tiers:some([1,2,3,4]),who:one(["all","half","any"]),labels:Math.random()<.3?some(Object.keys(Q.FILTERS)):[],genres:Math.random()<.3?[one(["Romance","Action","Comedy"])]:[],from:one([0,0,2000,2015]),to:one([0,0,2020])};
  const cfg={...Q.BASE,...x,rounds:one(Q.ROUNDS),kinds:one([["anime","name","who"],["name"],["anime"],["who","anime"],["name","who"]])};if(!cfg.tiers.length)cfg.tiers=[1];
  const left=Q.rulesFor(players,cfg),rule=Math.random()<.6&&left.length?one(left):"none",pool=Q.poolOf(players,cfg,rule);if(Q.showsIn(pool)<cfg.rounds){blocked++;continue}
  const qs=Q.buildRounds(players,cfg,rule,"s"+i),ids=new Set(pool.map(Q.sid));games++;
  say(qs.length===cfg.rounds,`asked for ${cfg.rounds} songs, got ${qs.length}`);say(new Set(qs.map(q=>Q.fam(Q.songOf(q.s)))).size===qs.length,"the same show twice in a game");
  if(cfg.kinds.includes("anime"))say(qs[0].q==="anime","the first song isn't the classic question");
  for(const q of qs){const s=Q.songOf(q.s),right=q.q==="anime"?Q.fam(s):q.q==="title"?s.n:q.q==="artist"?s.by:null;kinds[q.q]=(kinds[q.q]||0)+1;cards[q.c]=(cards[q.c]||0)+1;if(q.c==="glitch")glitch.push(q.x);
    say(ids.has(q.s),"a song outside the settings");say(q.o.length===(q.q==="who"?DB.people.length:4)&&new Set(q.o).size===q.o.length,`${q.q}: options ${JSON.stringify(q.o)}`);
    if(right!==null)say(q.o[q.a]===right,`${q.q}: the right answer is wrong for ${s.n}`);
    if(q.q==="who"){const best=q.o.map(u=>ratingOf(u,s.id)||0),top=Math.max(...best);say(best[q.a]===top&&best.filter(b=>b===top).length===1,`who: ${best} for ${s.n}`)}
    if(q.q==="anime")for(const o of q.o)if(o!==right)say(!DB.songs.some(z=>(Q.fam(z)===o||z.also?.some(x=>DB.anime[x].f===o))&&key(z)===key(s)&&Q.flat(z.by).slice(0,8)===Q.flat(s.by).slice(0,8)),`two right answers for ${s.n}`);
    if(rule==="throwback")say(DB.anime[s.id].y<2010,"throwback night played a new song")}}
// Games between a strong and a weaker player: a rule may shake things up, but the better player still has to win more
const wins={},cfg={...Q.BASE,who:"any",tiers:[1,2,3,4]},pl=P(names.slice(0,2));
for(const rule of["none",...Object.keys(Q.RULES)]){if(rule==="throwback")continue;let w=0,n=200;for(let g=0;g<n;g++){const qs=Q.buildRounds(pl,cfg,rule,rule+g),answers=qs.map(q=>Object.fromEntries([["a",.7],["b",.5]].map(([u,p])=>[u,{o:Math.random()<p?q.a:(q.a+1)%q.o.length,t:1+Math.random()*12,k:0}]))),t=Q.standings({cfg,qs,rule,phase:"done"},{a:pl[0],b:pl[1]},answers);w+=t[0].uid==="a"?1:0}wins[rule]=Math.round(100*w/n)}
for(const k in wins)say(wins[k]>=62,`${k}: the better player only wins ${wins[k]}%`);
const mean=glitch.reduce((a,b)=>a+b,0)/glitch.length;say(Math.abs(mean-1)<.2,`glitched cards average x${mean.toFixed(2)}`);say(games>300,`only ${games} games`);
return{bad:[...bad].slice(0,12),info:`${games} games, ${blocked} blocked, ${JSON.stringify(kinds)}, better player wins ${JSON.stringify(wins)}, glitch x${mean.toFixed(2)}`}
