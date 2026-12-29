// Plays the draft with bots that think in different ways, to check that the rules are fair. Used by tools/check.py.
import {ratingOf,fame,POWER} from "/js/market.js";import {DB,load} from "/js/core.js";import * as A from "/js/auction.js";import * as P from "/js/pitch.js";import {EVENTS,eventOf} from "/js/events.js";
if(!DB.people.length)await load();
export const U=["yMarsss","sgout","JomDom"];
const nrm=()=>Math.sqrt(-2*Math.log(Math.random()+1e-9))*Math.cos(6.283*Math.random()),mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,m=a=>+mean(a).toFixed(2),any=l=>l[Math.random()*l.length|0];
export const cfg={noise:1.5,sees:.75,dollar:1.9};
// q and f: how much a bot cares about quality and about its pitch. bid: how hard it bids. big: whether it saves the big slots for its best shows.
export const STR={smart:{q:1,f:1,bid:1,big:1},quality:{q:1,f:0,bid:1,big:1},fits:{q:.15,f:3,bid:1,big:1},never:{q:1,f:1,bid:0,big:1},early:{q:1,f:1,bid:1,early:4,big:1},famous:{fame:1,bid:1},flat:{q:1,f:1,bid:1,big:0},pusher:{q:1,f:1,bid:1,push:.85,big:1},random:{random:1},nosteal:{q:1,f:1,bid:1,big:1,nosteal:1},anylead:{q:1,f:1,bid:1,big:1,cast:"any"},firstlead:{q:1,f:1,bid:1,big:1,cast:"first"}};
// What a slot usually ends up worth, and what a pick after the winner usually adds. Learned as the bots play.
const learn={small:9,big:19,lose:3};const to=(k,v)=>learn[k]+=(v-learn[k])*.01;
function brain(S){
  const est=new Map(),seen=new Map();
  const know=(g,u,id,slot)=>{const k=u+id+slot;if(!est.has(k))est.set(k,Math.max(1,Math.min(10,A.baseScore(g.seed,id,slot)*.8+1.3+nrm()*cfg.noise)));return est.get(k)};
  const sees=(g,u,id,slot,ch)=>{const k=u+"f"+id;if(!seen.has(k))seen.set(k,Math.random()<cfg.sees);return seen.get(k)?P.fitOf(g.pitch[u],id,slot,ch):0};
  // Who to cast: everyone's own idea of how good each character is, whether they suit the pitch, and which pairs are iconic
  const roles=new Map(),lead=(g,u,id)=>{const k=u+"l"+id;if(!roles.has(k)){const s=S(u),l=P.mainsOf(id),v=l.map(c=>[c[0],Math.max(1,Math.min(10,A.leadScore(g.seed,id,[c[0]])*.8+1.3+nrm()*cfg.noise))]),x=P.bigOf(g.pitch[u]).includes("lead")?A.tune.big:1,p=P.stampOf(g.pitch[u])/x;
      const all=[...v.map(([i,q])=>[[i],q]),...v.flatMap(([i,q],n)=>v.slice(n+1).map(([j,r])=>[[i,j],(q+r)/2+(P.isDuo(id,[i,j])&&Math.random()<cfg.sees?A.tune.duo:0)]))],worth=o=>o[1]+(s.f?p*Math.min(1,s.f)*(P.fitOf(g.pitch[u],id,"lead",o[0])):0);
      roles.set(k,s.cast==="any"?[[any(l)[0]],mean(v.map(y=>y[1]))]:s.cast==="first"?[[l[0][0]],v[0][1]]:all.reduce((a,b)=>worth(b)>worth(a)?b:a))}return roles.get(k)};
  // What a show adds in a slot, over what usually ends up there
  const gain=(g,u,id,slot,x2,hid)=>{const s=S(u),big=s.big&&P.bigOf(g.pitch[u]).includes(slot),x=(big?A.tune.big:1)+(x2?1:0),usual=big?learn.big:learn.small;if(hid)return 7.2*x-usual+2;
    const sp=A.cardOf(g,id),user=g.listOf(u),cast=slot==="lead"&&P.mainsOf(id).length?lead(g,u,id):null,v=(cast?cast[1]:know(g,u,id,slot))+A.powerOf(user,id)+(["signature","shared"].includes(sp.kind)?3:sp.kind==="nine"?2:A.VARIANTS[sp.kind]?.[2]||0);return s.q*(Math.max(0,v)*x*(sp.kind==="glitch"?1.08:1)-usual)+s.f*sees(g,u,id,slot,cast?.[0])*P.stampOf(g.pitch[u])+(s.f&&!s.nosteal?steal(g,u,id,slot,cast?.[0]):0)};
  // Taking a show from someone who bid on it. During the bidding they guess that whoever it fits will bid.
  const steal=(g,u,id,slot,ch)=>{if(g.solo||g.dark||g.k||(g.phase!=="bid"&&!g.bids?.length)||P.fitOf(g.pitch[u],id)>0||P.fitOf(g.pitch[u],id,slot,ch)>0)return 0;const on=g.order.filter(x=>x!==u&&(g.phase==="bid"||g.bids.some(b=>b.uid===x)));return Math.max(0,...on.map(x=>P.fitPoints(g.pitch[x],id)))*cfg.sees};
  const use=(g,u,id,x2,hid)=>{const open=g.open(u);if(S(u).random)return[Math.random()*20,any(open)];if(S(u).fame)return[hid?0:12*fame(id)-6,any(open)];return open.map(k=>[gain(g,u,id,k,x2,hid),k]).sort((a,b)=>b[0]-a[0])[0]};
  const cast=(g,u,id,slot)=>slot==="lead"&&P.mainsOf(id).length?{ch:S(u).random||S(u).fame?[any(P.mainsOf(id))[0]]:lead(g,u,id)[0]}:{};return{use,cast}}
export function game({n=2,strat,lists,past=[],seed=Math.random().toString(36),solo=false,me,events,pitch,seen=[],show}){
  lists??=solo?[...U].sort():[...U].sort(()=>Math.random()-.5).slice(0,n);const order=solo?["me"]:lists.map((_,i)=>"p"+i),S=u=>STR[strat[order.indexOf(u)]];
  const st={meta:{seed,order,lists,past,seen,startedAt:1,...(events?{events}:{}),...(solo?{solo,mine:me}:{})},lots:{},genres:{},left:{}},B=brain(S),info={bids:[],first:[],second:[],wars:0,none:0,mys:0,kept:0,switched:0,wins:Object.fromEntries(order.map(u=>[u,0])),secs:0};let now=1e7;
  for(let i=0;i<200;i++){now+=60000;const g=A.read(st,now);
    if(g.phase==="over")return{...info,g,st};
    if(g.phase==="pitch"){order.forEach((u,i)=>st.genres[u]={g:pitch?.[i]||any(A.offersFor(g,u)),at:now});continue}
    if(g.phase==="bid"){
      const left=8-g.cat,lim={};
      for(const u of order){const s=S(u),per=g.money[u]/left;if(s.random){lim[u]=Math.random()*per*2;continue}if(!s.bid){lim[u]=0;continue}
        const x2=g.event==="double",best=g.dark?2:g.event==="heist"?8:show?Math.max(...g.ids.slice(0,-1).map(id=>B.use(g,u,id,x2)[0])):Math.max(learn.lose+1,B.use(g,u,g.ids[0],x2)[0]);
        const lose=show?(()=>{const taken=new Set(order.filter(x=>x!==u).map(x=>g.ids.slice(0,-1).map(id=>[B.use(g,x,id)[0],id]).sort((a,b)=>b[0]-a[0])[0][1]));return Math.max(...g.ids.slice(0,-1).filter(id=>!taken.has(id)).map(id=>B.use(g,u,id)[0]))})():learn.lose;
        lim[u]=Math.min(Math.max(0,g.max(u)),1+Math.max(0,best-lose)*per/9*cfg.dollar*2*s.bid*(g.cat<3?s.early||1:1))}
      for(const u of order)if(S(u).push){const r=Math.max(...order.filter(x=>x!==u).map(x=>lim[x]));lim[u]=Math.min(g.max(u),Math.max(lim[u],r*S(u).push*(.6+.8*Math.random())))}
      const L=order.map(u=>[u,Math.floor(lim[u])]).filter(x=>x[1]>=1).sort((a,b)=>a[1]-b[1]||Math.random()-.5),bids=[];let c=0;info.second.push(L.filter(x=>x[1]>=4).length);
      L.forEach(([u,l],i)=>{const want=i===L.length-1&&L.length>1?L[i-1][1]+1:i===L.length-1?1:l;c=Math.min(g.max(u),Math.max(c+1,want));if(c>=1&&(!bids.length||c>bids.at(-1).c))bids.push({uid:u,c,at:now})});
      st.lots[g.key]={bids,sold:{n:String(bids.length),at:now}};if(!bids.length)info.none++;if(bids.length>1)info.wars++;info.bids.push(bids.at(-1)?.c||0);if(bids.length)info.wins[bids.at(-1).uid]++;info.secs+=(g.opens-g.since)/1000+7+Math.min(26,(bids.at(-1)?.c||0)*1.1);continue}
    if(g.phase==="pick"){const u=g.uid,can=A.choices(g,u),x2=g.event==="double"&&!g.k,secret=id=>!g.heist&&(g.dark||id===g.ids.at(-1));
      const l=can.map(id=>{const hid=secret(id),price=solo?A.owes(g,u,1,id):0;return[id,B.use(g,u,id,x2,hid),hid,price]}).map(([id,[v,k],hid,p])=>[id,v-(S(u).random?0:p*.35),k,hid]).sort((a,b)=>b[1]-a[1]),o=l[0];
      if(!solo&&!g.k&&!g.heist&&!g.dark)info[o[0]===g.ids[0]?"kept":"switched"]++;if(!solo&&g.k&&!S(u).random&&!S(u).fame&&!g.event)to("lose",o[1]);
      st.left[`${g.key}_${g.k}`]={uid:u,id:o[0],at:now};if(!o[3])st.left[`${g.key}_${g.k}p`]={id:o[0],slot:o[2],at:now,...B.cast(g,u,o[0],o[2])};else info.mys++;info.secs+=g.k?9:14;continue}
    if(g.phase==="place"){const slot=B.use(g,g.uid,g.id,g.event==="double"&&!g.k)[1];st.left[`${g.key}_${g.k}p`]={id:g.id,slot,at:now,...B.cast(g,g.uid,g.id,slot)};continue}
    throw Error("phase "+g.phase)}
  throw Error("stuck")}
export const totals=g=>g.order.map(u=>A.scoreBuild(g,u).total);
const teach=(g,s)=>{for(const x of s)for(const r of x.rows)to(r.big?"big":"small",r.points-r.plus.reduce((a,[n])=>a+n,0))};
for(let i=0;i<150;i++){const {g}=game({n:2+i%2,strat:["smart","smart","smart"]});teach(g,g.order.map(u=>A.scoreBuild(g,u)))}
// How often a wins against b, in percent.
export function duel(a,b,N,x={}){let w=0;for(let i=0;i<N;i++){const sw=i%2,{g}=game({n:2,strat:sw?[b,a]:[a,b],...x}),t=totals(g);w+=(t[sw]>t[1-sw])+.5*(t[0]===t[1])}return Math.round(100*w/N)}
// Two or three smart players: does everything add up, how big do scores get, and who wins what. Shares are of a fair chance: 1 is exactly fair.
export function run(N,x={},strat="smart"){
  const bad=new Set(),tot=[],pts=[],bids=[],left=[],secs=[[],[]],lists={},types={},places={},sees=[],ev={},big=[],fits=[],own=[],steals=[],clash=[],duos=[],lead=[];let wars=0,mys=0,none=0,kept=0,all=0,events=0,q=0;const note=(o,k,won,n,t)=>{const v=o[k]??=[0,0,0];v[0]+=n*won;v[1]++;v[2]+=t};
  for(let i=0;i<N;i++){const n=2+i%2,r=game({n,strat:Array(n).fill(strat),...x}),g=r.g,s=g.order.map(u=>A.scoreBuild(g,u)),t=s.map(x=>x.total),w=t.indexOf(Math.max(...t)),e=eventOf(r.st.meta);teach(g,s);
    const ids=g.packs.flatMap(p=>p.ids);if(new Set(ids.map(x=>DB.anime[x].f)).size!==ids.length)bad.add("a show was dealt twice");if(g.packs.length!==8||g.packs.some(p=>p.ids.length!==n+3))bad.add("a pack is the wrong size");
    for(const l of g.lists)if(!g.packs.some(p=>p.ids.slice(0,-1).some(id=>{const x=A.special(id,g.lists);return x.kind==="signature"&&x.owner===l})))bad.add("no signature for "+l);
    if(new Set(g.offers.flat()).size!==3*n)bad.add("two players were offered the same pitch");if(g.offers.some(o=>new Set(o.map(p=>p.split("-")[0])).size!==3))bad.add("one type offered twice");
    const f=g.order.map(u=>g.packs.flatMap(p=>p.ids.slice(0,-1)).filter(id=>P.fitOf(g.pitch[u],id)>0).length);fits.push(Math.max(...f)-Math.min(...f));
    s.forEach((x,j)=>{const u=g.order[j],b=g.builds[u],[ty,pl]=g.pitch[u].split("-");if(b.length!==8||new Set(b.map(p=>p.slot)).size!==8)bad.add("a board isn't full");if(g.money[u]<0)bad.add("overspent");
      for(const y of x.rows)if(Math.abs(A.tenth(A.breakdown(y,"Slot").reduce((a,l)=>a+l[1],0))-y.points)>.01)bad.add("a card's points don't add up");if(A.tenth(x.rows.reduce((a,y)=>a+y.points,0))!==x.total)bad.add("cards don't add up");
      tot.push(x.total);pts.push(...x.rows.map(y=>y.points));left.push(g.money[u]);own.push(x.rows.filter(r=>r.fit>0).length);steals.push(+(x.rows.filter(r=>r.p.steal).length));clash.push(x.rows.filter(r=>r.fit<0).length);duos.push(+x.rows.some(r=>r.duo));lead.push(x.rows.find(r=>r.p.slot==="lead").points);big.push(x.rows.filter(y=>y.big).reduce((a,y)=>a+y.points,0)/x.total);note(lists,g.listOf(u),j===w,n,x.total);note(types,ty,j===w,n,x.total);note(places,pl,j===w,n,x.total)});
    if(e){events++;const v=ev[e.kind]??=[0,0];v[0]++;const got=g.log.filter(l=>l.cat===e.cat&&!l.k)[0];v[1]+=n*(got.uid===g.order[w])}
    const byBig=s.map(x=>x.rows.filter(y=>y.big).reduce((a,y)=>a+y.points,0));q+=byBig.indexOf(Math.max(...byBig))===w;
    wars+=r.wars;mys+=r.mys;none+=r.none;kept+=r.kept;all+=r.kept+r.switched;sees.push(...r.second.map(x=>+(x>1)));bids.push(...r.bids);secs[n-2].push((r.secs+45+8*5.6)/60)}
  const qs=l=>{l.sort((a,b)=>a-b);return[.1,.5,.9].map(x=>+l[l.length*x|0].toFixed(1)).join("/")+" max "+l.at(-1).toFixed(1)},share=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]).map(([k,v])=>[k,[+(v[0]/v[1]).toFixed(2),v[1],...(v.length>2?[+(v[2]/v[1]).toFixed(1)]:[])]]));
  return{bad:[...bad].join("; "),total:qs(tot),card:qs(pts),bid:qs(bids),left:m(left),mins:secs.map(m),none:+(none/N).toFixed(2),wars:+(wars/N).toFixed(1),realBids:m(sees),mystery:+(mys/N).toFixed(2),keptFirst:+(kept/all).toFixed(2),bigShare:m(big),biggestTwoWins:+(q/N).toFixed(2),fitsMade:m(own),steals:m(steals),clashes:m(clash),duos:m(duos),lead:qs(lead),unevenFits:m(fits),events:+(events/N).toFixed(3),lists:share(lists),types:share(types),places:share(places),eventWinner:share(ev)}}
// The daily draft with the same cards for all three. how: random, quality or smart.
export const solo=(seed,me,how="smart",x={})=>game({seed,me,solo:true,strat:[how],...x});
export function soloStats(N){const o={random:[],quality:[],smart:[]},by=Object.fromEntries(U.map(u=>[u,0])),left=[],pick=[],bad=new Set();let beat=0,mys=0;
  for(let i=0;i<N;i++){const seed="s"+Math.random(),me=U[i%3];for(const k in o)o[k].push(totals(solo(seed,me,k).g)[0]);beat+=o.smart.at(-1)>o.quality.at(-1);
    const all=U.map(u=>[u,solo(seed,u)]);if(new Set(all.map(([,r])=>JSON.stringify(r.g.packs))).size>1)bad.add("different cards");let best=[-1];for(const [u,r] of all){const t=totals(r.g)[0],b=r.g.builds.me;if(t>best[0])best=[t,u];left.push(r.g.money.me);mys+=r.mys;if(b.length!==8||new Set(b.map(p=>p.slot)).size!==8||r.g.money.me<0)bad.add("broken build")}by[best[1]]++;
    const l=all[0][1].g.offers[0].map(p=>totals(solo(seed,me,"smart",{pitch:[p]}).g)[0]);pick.push(Math.max(...l)-Math.min(...l))}
  const q=l=>{l.sort((a,b)=>a-b);return[.1,.5,.9].map(x=>Math.round(l[l.length*x|0])).join("/")};return{random:q(o.random),quality:q(o.quality),smart:q(o.smart),smartBeatsQuality:Math.round(100*beat/N),pitchGap:m(pick),left:m(left),mystery:+(mys/N/3).toFixed(2),wins:Object.fromEntries(U.map(u=>[u,Math.round(100*by[u]/N)])),bad:[...bad].join()}}
// How often the same shows come back when each game remembers the last three.
export function variety(N,n){const f={},games=[],used=[];let t=0,again=0,same=0;for(let i=0;i<N;i++){const lists=n===1?[...U].sort():n===2?[U[i%3],U[(i+1)%3]]:[...U],past=games.slice(-3).flat().map(id=>DB.anime[id].f),r=game({n,lists,past,seen:used.at(-1)||[],solo:n===1,me:U[0],strat:Array(n).fill("smart")}),ids=r.g.packs.flatMap(p=>p.ids),now=Object.values(r.g.pitch);if(i>4){const p=new Set(games.slice(-5).flat());for(const id of ids){t++;again+=p.has(id)}}same+=(used.at(-1)||[]).some(p=>r.g.offers.flat().includes(p));used.push(now);games.push(ids);for(const id of ids)f[id]=(f[id]||0)+1}
  const top=Object.entries(f).sort((a,b)=>b[1]-a[1])[0];return{top:[Math.round(100*top[1]/N),DB.anime[top[0]].t],again:Math.round(100*again/t),samePitch:same,shows:Object.keys(f).length}}
// How often a show most people haven't heard of is somebody's best card.
export function upsets(N){let low=0,all=0;for(let i=0;i<N;i++){const {g}=game({n:2+i%2,strat:Array(2+i%2).fill("smart")});for(const u of g.order){const best=A.scoreBuild(g,u).rows.sort((a,b)=>b.points-a.points).slice(0,3);all+=3;low+=best.filter(r=>fame(r.p.id)<.5).length}}return Math.round(100*low/all)}
// Labels have to follow everyone's ratings.
export function labels(){const bad=new Set(),by={};for(const l of [U,U.slice(0,2),U.slice(1),[U[2],U[0]]])for(const id in DB.anime){const s=A.special(+id,l),q=l.map(u=>ratingOf(u,+id)||0).filter(Boolean),c=n=>q.filter(x=>x===n).length,low=Math.min(...q);if(!q.length||s.kind==="signature")continue;const t=DB.anime[id].t;
    if(q.length>1&&c(10)&&low>=8&&!(s.kind==="shared"&&s.tens===c(10)&&s.by.length===q.length))bad.add("not loved: "+t);if(s.tens&&(low<8||q.length<2))bad.add("loved by mistake: "+t);
    if(s.kind==="split"&&!(Math.max(...q)>=6&&low<=2))bad.add("not split: "+t);if(c(1)&&!c(10)&&!["shared","split","nine"].includes(s.kind)&&!(s.score===1&&s.by.length===c(1)))bad.add("not a 1/10: "+t);if(s.score===2&&low!==2)bad.add("not a 2/10: "+t);const k=s.kind==="split"?"split":s.tens>1?"double 10":s.tens?"loved":s.by&&s.kind==="flop"?s.by.length+"x 1/10":s.score===2?"2/10":0;if(k&&l===U)by[k]=(by[k]||0)+1}return{bad:[...bad].slice(0,5).join("; "),by}}
