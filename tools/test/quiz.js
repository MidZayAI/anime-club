// Test only: thousands of song games without a screen. Returns {bad, info}.
const Q=await import("/js/quiz.js"),{DB,loadRest}=await import("/js/core.js"),{ratingOf}=await import("/js/market.js");await loadRest();
const bad=new Set(),say=(ok,t)=>ok||bad.add(t),P=l=>l.map(list=>({list,name:list})),names=DB.people.map(p=>p.user),guest={name:"Guest",list:"",knows:""},one=l=>l[Math.floor(Math.random()*l.length)],some=l=>l.filter(()=>Math.random()<.5);
const rooms=[P(names.slice(0,1)),P(names.slice(0,2)),P(names.slice(1,3)),P(names),[...P(names.slice(0,1)),guest],[guest]],kinds={},cards={};let games=0,blocked=0,glitch=[];
const key=s=>Q.flat(s.n),guess={},faceGap=[];let i=0;
while(games<1200&&i<4000){i++;
  const players=one(rooms),presets=Object.values(Q.PRESETS).map(p=>p[2]),x=Math.random()<.5?one(presets):{tiers:some([1,2,3,4]),who:one(["all","half","any"]),labels:Math.random()<.3?some(Object.keys(Q.FILTERS)):[],genres:Math.random()<.3?[one(["Romance","Action","Comedy"])]:[],from:one([0,0,2000,2015]),to:one([0,0,2020])};
  const cfg={...Q.BASE,...x,rounds:one(Q.ROUNDS),kinds:one([Object.keys(Q.KINDS),Object.keys(Q.KINDS),["anime","name","who"],["name"],["anime"],["who","anime"],["name","who"],["back","speed","two","under","blur"],["anime","char"],["year"],["gave","two","anime"],["char","blur"]])};if(!cfg.tiers.length)cfg.tiers=[1];
  const left=Q.rulesFor(players,cfg),rule=Math.random()<.6&&left.length?one(left):"none",pool=Q.poolOf(players,cfg,rule);if(Q.showsIn(pool)<cfg.rounds){blocked++;continue}
  const qs=Q.buildRounds(players,cfg,rule,"s"+i),ids=new Set(pool.map(Q.sid));games++;
  say(qs.length===cfg.rounds,`asked for ${cfg.rounds} songs, got ${qs.length}`);say(new Set(qs.map(q=>Q.fam(Q.songOf(q.s)))).size===qs.length,"the same show twice in a game");
  const tally={};for(const q of qs)tally[q.q]=(tally[q.q]||0)+1;for(const k in tally){const from=k==="title"||k==="artist"?"name":k;say(cfg.kinds.includes(from)||k==="anime",`asked ${k}, which is off`)}
  if(cfg.kinds.length===Object.keys(Q.KINDS).length){say(tally.anime>=Math.ceil(qs.length/2),`only ${tally.anime} of ${qs.length} are the classic question`);for(const k in tally)say(k==="anime"||tally[k]<=2,`${k} came up ${tally[k]} times`)}
  if(cfg.kinds.includes("anime"))say(qs[0].q==="anime","the first song isn't the classic question");
  for(const q of qs){const s=Q.songOf(q.s),right=["anime","blur","back","speed","under"].includes(q.q)?Q.fam(s):q.q==="title"?s.n:q.q==="artist"?s.by:null;kinds[q.q]=(kinds[q.q]||0)+1;cards[q.c]=(cards[q.c]||0)+1;if(q.c==="glitch")glitch.push(q.x);
    say(ids.has(q.s),"a song outside the settings");say(q.o.length===(q.q==="who"||q.q==="gave"?DB.people.length:4)&&new Set(q.o).size===q.o.length,`${q.q}: options ${JSON.stringify(q.o)}`);
    if(q.q==="gave"){const g=q.o.map(u=>ratingOf(u,s.id));say(g[q.a]===q.n&&g.filter(x=>x===q.n).length===1,`gave: ${g} for a ${q.n}`)}
    if(q.q==="year"){say(q.o[q.a]===DB.anime[s.id].y,"the wrong year is right");say(q.o.every((y,i)=>!i||y>q.o[i-1])&&q.o[3]-q.o[0]<9&&q.o[3]<=new Date().getFullYear(),`years ${q.o}`)}
    if(q.q==="char"){const of=k=>DB.anime[k.split(":")[0]],c=q.o.map(k=>of(k).ch[k.split(":")[1]]);say(of(q.o[q.a])===DB.anime[s.id],"the right face is from another show");say(c.every(x=>x[2]===c[0][2]),`mixed genders ${c.map(x=>x[0])}`);say(c.every((x,i)=>i===q.a||of(q.o[i]).f!==Q.fam(s)),"two faces from the show");const own=Object.values(DB.anime).filter(a=>a.f===Q.fam(s)).flatMap(a=>a.ch||[]).map(x=>x[0]);say(c.every((x,i)=>i===q.a||!own.includes(x[0])),"a face that's also in the show");const f=c.map(x=>x[3]);faceGap.push(Math.max(...f)/Math.min(...f))}
    if(q.q==="two"){const b=Q.songOf(q.s2),w=q.o.map((f,i)=>q.a&1<<i?f:0).filter(Boolean);say(w.length===2&&w.includes(Q.fam(s))&&w.includes(Q.fam(b)),"two at once: wrong pair");say(!qs.some(z=>z!==q&&Q.fam(Q.songOf(z.s))===Q.fam(b)),"the second song's show comes up twice");say(ids.has(q.s2),"the second song is outside the settings")}
    if(q.q==="speed")say(q.v<.7||q.v>1.5,`speed ${q.v}`);
    {const all=q.q==="two"?[3,5,6,9,10,12]:q.o.map((_,i)=>i),l=guess[q.q]??=[0,0];l[0]+=all.reduce((n,o)=>n+Q.judge(q,o),0)/all.length;l[1]++}
    if(right!==null)say(q.o[q.a]===right,`${q.q}: the right answer is wrong for ${s.n}`);
    if(q.q==="who"){const best=q.o.map(u=>ratingOf(u,s.id)||0),top=Math.max(...best);say(best[q.a]===top&&best.filter(b=>b===top).length===1,`who: ${best} for ${s.n}`)}
    if(right!==null&&q.q!=="title"&&q.q!=="artist")for(const o of q.o)if(o!==right)say(!DB.songs.some(z=>(Q.fam(z)===o||z.also?.some(x=>DB.anime[x].f===o))&&key(z)===key(s)&&Q.flat(z.by).slice(0,8)===Q.flat(s.by).slice(0,8)),`two right answers for ${s.n}`);
    if(rule==="throwback")say(DB.anime[s.id].y<2010,"throwback night played a new song")}}
// Games between a strong and a weaker player: a rule may shake things up, but the better player still has to win more
const wins={},cfg={...Q.BASE,who:"any",tiers:[1,2,3,4]},pl=P(names.slice(0,2));
for(const rule of["none",...Object.keys(Q.RULES)]){if(rule==="throwback")continue;let w=0,n=200;for(let g=0;g<n;g++){const qs=Q.buildRounds(pl,cfg,rule,rule+g),answers=qs.map(q=>Object.fromEntries([["a",.7],["b",.5]].map(([u,p])=>[u,{o:Math.random()<p?q.a:(q.a+1)%q.o.length,t:1+Math.random()*12,k:0}]))),t=Q.standings({cfg,qs,rule,phase:"done"},{a:pl[0],b:pl[1]},answers);w+=t[0].uid==="a"?1:0}wins[rule]=Math.round(100*w/n)}
for(const k in wins)say(wins[k]>=62,`${k}: the better player only wins ${wins[k]}%`);
// Bid on seconds: three players who know songs differently well. Always bidding 1 second or never bidding must lose to judging it.
const D=await import("/js/songday.js"),bcfg={...Q.BASE,...Q.PRESETS.bid[2],who:"any"},know3=()=>one([.05,.3,.6,.9]),hear=n=>1-Math.exp(-n/3.2),chance=(k,n)=>.25+.75*k*hear(n);
const style={judge:k=>{for(let n=1;n<=20;n++)if(chance(k,n)>.52)return n;return 99},one:()=>1,never:()=>99,careful:k=>k>.5?10:99};
const duel=(names,n=700)=>{const win=names.map(()=>0),us=names.map((_,i)=>"u"+i),pl=Object.fromEntries(us.map((u,i)=>[u,{list:"",name:u}])),list3=P(DB.people.map(p=>p.user));for(let g=0;g<n;g++){const qs=Q.buildRounds(list3,bcfg,"none","bid"+g%40),lots={},answers={};
  qs.forEach((q,i)=>{const k=us.map(know3),want=names.map((s,j)=>style[s](k[j])),low=Math.min(...want),w=one(us.filter((_,j)=>want[j]===low)),second=Math.min(20,...want.filter((_,j)=>us[j]!==w)),j=us.indexOf(w),secs=low>20?0:Math.max(low,low===second?low:second-1);lots[i]=secs?{bids:[{uid:w,c:21-secs,at:1}],sold:{n:"1",at:2}}:{sold:{n:"0",at:2}};answers[i]=secs?{[w]:{o:Math.random()<chance(k[j],secs)?q.a:9,t:1}}:Object.fromEntries(us.map((u,x)=>[u,{o:Math.random()<chance(k[x],10)?q.a:9,t:1}]))});
  const t=Q.standings({cfg:bcfg,qs,rule:"none",phase:"done"},pl,answers,lots);win[us.indexOf(t[0].uid)]++}return win.map(x=>Math.round(100*x/n))};
const bidding={};for(const s of["one","never","careful"]){const w=duel([s,"judge","judge"]);bidding[s]=w[0];say(w[0]<36,`bidding "${s}" wins ${w[0]}% against two players who judge each song`)}
for(let g=0;g<60;g++){const qs=Q.buildRounds(P(names),{...bcfg},"none","k"+g);say(qs.every(q=>q.q!=="who"),"bid on seconds asked whose show it is")}
// The daily songs: ten a day from the right tiers, no show twice that day, and hardly any repeats within a month
const lastSeen=new Map();let repeats=0;for(let d=0;d<30;d++){const day=new Date(2026,11,27+d),k=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(x=>String(x).padStart(2,"0")).join("-"),qs=D.roundsOf(k),tiers=qs.map(q=>Q.songOf(q.s).lv).sort().join("");
  say(tiers==="1111222334",`daily tiers on ${k}: ${tiers}`);say(new Set(qs.map(q=>Q.fam(Q.songOf(q.s)))).size===10,"the daily quiz has a show twice");say(JSON.stringify(qs)===JSON.stringify(D.roundsOf(k)),"the daily songs change between visits");for(const q of qs){if(lastSeen.has(q.s))repeats++;lastSeen.set(q.s,d)}}
say(repeats<15,`${repeats} daily songs repeat within a month`);
// Full clip: speed decides. Never more for a slower answer, 1,000 at once and 200 at the end, and each second costs more early on
{const f=[...Array(31)].map((_,t)=>Q.speedy(t/30));say(f[0]===1000&&f[30]===200&&f.every((x,i)=>!i||x<=f[i-1])&&f[0]-f[5]>f[10]-f[15]&&f[10]-f[15]>f[20]-f[25],"full clip points: "+f);say(Q.clipSteps({clip:Q.FULL},"none").length===1&&Q.limitOf({clip:Q.FULL,time:15},"none")===30,"a full clip isn't one 30-second step")}
// Guessing has to stay a bad idea, half points included. And the half-right rule: half the points, and a streak neither grows nor breaks.
const lucky=Object.fromEntries(Object.entries(guess).map(([k,[a,b]])=>[k,Math.round(100*a/b)]));for(const k in lucky)say(lucky[k]<=(k==="two"?50:42),`guessing "${k}" gives ${lucky[k]}%`);
faceGap.sort((a,b)=>a-b);say(faceGap[faceGap.length*.9|0]<25,`faces ${faceGap[faceGap.length*.9|0]} times as famous as each other`);
{const qs=Q.buildRounds(P(names),{...Q.BASE,kinds:["two","anime"],who:"any"},"none","half"),i=qs.findIndex(q=>q.q==="two"),bit=qs[i].a&-qs[i].a,other=[1,2,4,8].find(x=>!(x&qs[i].a)),run=o=>Q.scoreGame({cfg:{...Q.BASE},qs:[qs[i]],rule:"none",phase:"done"},{a:{list:"",name:"a"}},[{a:{o,t:3,k:0}}])[0].a;const h2=run(bit|other),f=run(qs[i].a),z=run(15^qs[i].a);say(h2.near&&!h2.ok&&Math.abs(h2.why[0][1]*2-f.why[0][1])<=10&&!z.pts&&!z.near,`half points: ${JSON.stringify([h2,f,z])}`)}
// A glitched song never costs points: not with a wrong answer on Careful, not after a missed bid, whatever the multiplier (old games can still have -1)
for(const x of[...Q.GLITCH,-1]){const q={...Q.buildRounds(P(names),{...Q.BASE,kinds:["anime"],who:"any"},"none","neg")[0],c:"glitch",x},pl={a:{list:"",name:"a"},b:{list:"",name:"b"}};
  for(const o of[q.a,(q.a+1)%4]){const ans=[{a:{o,t:2,k:0}}],n=Q.scoreGame({cfg:Q.BASE,qs:[q],rule:"careful",phase:"done"},pl,ans)[0].a,b=Q.scoreGame({cfg:{...Q.BASE,mode:"bid"},qs:[q],rule:"none",phase:"done",roundAt:0},pl,ans,[{bids:[{uid:"a",c:16,at:1}],sold:{at:2,n:"1"}}])[0].a;say(n.pts>=0&&b.pts>=0&&(o===q.a||n.pts===0&&b.pts===0),`glitch x${x} gave ${n.pts} and ${b.pts}`)}}
const mean=glitch.reduce((a,b)=>a+b,0)/glitch.length;say(Math.min(...glitch)>=0&&mean>1&&mean<1.5,`glitched cards average x${mean.toFixed(2)}, lowest x${Math.min(...glitch)}`);say(games>300,`only ${games} games`);
return{bad:[...bad].slice(0,12),info:`${games} games, ${blocked} blocked, ${JSON.stringify(kinds)}, better player wins ${JSON.stringify(wins)}; bids: ${JSON.stringify(bidding)}; ${repeats} daily repeats; glitch x${mean.toFixed(2)}; guessing ${JSON.stringify(lucky)}`}
