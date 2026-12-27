// First-pick auction simulator.
import {DB,load} from "/js/core.js";import * as A from "/js/auction.js";
if(!DB.people.length)await load();
const U=["yMarsss","sgout","JomDom"],nrm=()=>Math.sqrt(-2*Math.log(Math.random()+1e-9))*Math.cos(6.283*Math.random()),m=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):null;
// What a slot is likely to get if it stays empty: the stacked rounds still to come are worth waiting for.
const fut=(g,slot)=>g.cats.indexOf(slot)<=g.cat?5.5:A.STACKED.includes(slot)?7.6:6.6;
// h: how hard they bid. top: judges the best show alone, not what's left. push: bids up to that share of the rival's limit.
// smart: goes as high as first pick is worth to them, counting what every show would cost. spender: throws money at the first rounds.
const MONEY=3.2; // what a round's share of the money is worth, in points
export const STR={smart:{smart:true},spender:{h:4,early:1.5,big:1},even:{h:1},fighter:{h:1.8},naive:{h:1,top:true},never:{h:0},one:{h:.35},pusher:{h:1,push:.8},pusher9:{h:1,push:.92},saver:{h:1,early:.35,big:2},early:{h:1,early:1.7,big:.6},mystery:{h:0,mys:true},random:{rand:true}};
export function game({n=2,rule="none",strat,lists,seed=Math.random().toString(36)}){
  lists??=[...U].sort(()=>Math.random()-.5).slice(0,n);const order=lists.map((_,i)=>"p"+i),S=u=>STR[strat[order.indexOf(u)]],st={meta:{seed,rule,order,lists,startedAt:1,v:9},lots:{},genres:{},left:{}},est=new Map(),info={bids:[],paid:[],rounds:[],secs:0,better:0,wars:0,mys:0};let now=1e7;
  const know=(u,id,slot,ge)=>{const k=u+id+slot;if(!est.has(k))est.set(k,A.baseScore(id,slot,ge)*.75+1.5+nrm()*1.4);return est.get(k)};
  const val=(g,u,id)=>{if(id===g.ids.at(-1))return[S(u).mys?99:5.2*A.SLOTS.find(x=>x[0]===g.catKey)[2],null];let best=[-99,null];for(const slot of g.open(u)){const sc=A.scorePick(g,u,{uid:u,id,c:9,slot,special:A.special(id,lists)}),real=A.baseScore(id,slot,g.genres[u]?.g),w=A.SLOTS.find(x=>x[0]===slot)[2],v=Math.max(0,sc.base+sc.notes.reduce((x,y)=>x+y[0],0)-real+know(u,id,slot,g.genres[u]?.g))*w;
    const adj=v-(slot===g.catKey?0:fut(g,slot)*w-6*A.SLOTS.find(x=>x[0]===g.catKey)[2]*(g.open(u).includes(g.catKey)?1:0));if(adj>best[0])best=[adj,slot]}return best};
  for(let i=0;i<200;i++){now+=60000;const g=A.read(st,now);if(g.phase==="over"){info.g=g;info.st=st;return info}
    if(g.phase==="genre"){for(const u of order)st.genres[u]={g:A.suggest(g,u)[0][0],at:now};continue}
    if(g.phase==="bid"){const rounds=8-g.cat,lim={};for(const u of order){const s=S(u),V=g.ids.map(id=>val(g,u,id)[0]).sort((a,b)=>b-a),riv=order.filter(x=>x!==u).map(x=>{let b=0,bi=0;g.ids.forEach((id,j)=>{const v=val(g,x,id)[0];if(v>b){b=v;bi=j}});return bi}),mine=g.ids.map((id,j)=>[val(g,u,id)[0],j]).sort((a,b)=>b[0]-a[0]),adv=s.top?Math.max(0,V[0]-4):mine[0][0]-(mine.find(x=>!riv.includes(x[1]))||mine[1])[0]+.6,per=g.money[u]/rounds,big=g.cat>=6;
        if(s.smart){const R=A.choices(g,u).map(id=>[val(g,u,id)[0],id]).sort((a,b)=>b[0]-a[0]),gone=new Set(riv.slice(0,1).map(j=>g.ids[j])),cost=(id,c)=>MONEY*A.owes(g,u,c,id)/per;let L=0;
          for(let b=1;b<=g.max(u);b++){const now=Math.max(...R.map(([v,id])=>v-cost(id,b))),later=Math.max(-99,...R.filter(x=>!gone.has(x[1])).map(([v,id])=>v-cost(id,b>1?A.lostPrice(b-1):1)));if(now>=later)L=b}lim[u]=L;continue}
        lim[u]=Math.min(g.max(u),s.rand?Math.random()*per*2.4:s.h?1+per*(.25+adv*.3)*s.h*(big?s.big??1:s.early??1):0)}
      for(const u of order)if(S(u).push){const r=Math.max(...order.filter(x=>x!==u).map(x=>lim[x]));lim[u]=Math.min(g.max(u),Math.max(lim[u],r*(S(u).push+nrm()*.1)))}
      const L=order.map(u=>[u,Math.floor(lim[u])]).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]||Math.random()-.5),bids=[];let c=0;
      for(const [u,l] of [...L].reverse()){c=Math.max(c+1,u===L[0]?.[0]?(L[1]?L[1][1]+1:1):l);c=Math.min(c,g.max(u));if(!bids.length||c>bids.at(-1).c)bids.push({uid:u,c,at:now})}
      const w=g.ids.slice(0,-1).map(id=>m(order.map(u=>val(g,u,id)[0]))).sort((a,b)=>b-a);info.rounds.push({two:w[1]>=w[0]*.82,none:!bids.length,paid:[]});
      st.lots[g.key]={bids,sold:{n:String(bids.length),at:now}};info.secs+=(g.opens-g.since)/1000+6+Math.min(26,(bids.at(-1)?.c||0)*1.1);if(bids.length>1)info.wars++;info.bids.push(bids.at(-1)?.c||0);continue}
    if(g.phase==="pick"){const o=A.choices(g,g.uid).map(id=>{const [v,slot]=val(g,g.uid,id);return[id,v-MONEY*A.owes(g,g.uid,g.c,id)*(8-g.cat)/g.money[g.uid],slot]}).sort((a,b)=>b[1]-a[1])[0],due=A.owes(g,g.uid,g.c,o[0]);st.left[`${g.key}_${g.k}`]={uid:g.uid,id:o[0],at:now};if(o[2])st.left[`${g.key}_${g.k}p`]={id:o[0],slot:o[2],at:now};else info.mys++;info.secs+=o[2]?9:14;info.paid.push(due);info.rounds.at(-1).paid.push(due);continue}
    if(g.phase==="place"){let b=[-99];for(const slot of g.open(g.uid)){const v=know(g.uid,g.id,slot,g.genres[g.uid]?.g)*A.SLOTS.find(x=>x[0]===slot)[2]-(slot===g.catKey?0:3);if(v>b[0])b=[v,slot]}st.left[`${g.key}_${g.k}p`]={id:g.id,slot:b[1],at:now};continue}
    throw Error("phase "+g.phase)}
  throw Error("stuck")}
export function run(N,rule,names){const T={},W={},C={},bad=[],o={left:[],secs:[[],[]],better:0,rn:0,wars:0,mys:0,all:[],gap:[]};
  for(let i=0;i<N;i++){const n=2+i%2,strat=names.length===1?Array(n).fill(names[0]):[...names].sort(()=>Math.random()-.5).slice(0,n),rl=rule??["none",...Object.keys(A.RULES)][i%14];let r;try{r=game({n,rule:rl,strat})}catch(e){bad.push(e.message+" "+rl);continue}
    const g=r.g,ids=Object.values(g.builds).flat().map(p=>p.id);if(new Set(ids.map(x=>DB.anime[x].f)).size!==8*n)bad.push("dup/short");for(const u of g.order){if(g.money[u]<0)bad.push("over");for(let c=0;c<8;c++)if(g.log.filter(l=>l.cat===c&&l.uid===u).length!==1)bad.push("not one each");if(new Set(g.builds[u].map(p=>p.slot)).size!==8)bad.push("slots")}
    const D=A.deal(r.st.meta,r.st.genres),vs=Object.values(D).flatMap(l=>l.slice(0,-1)).map(id=>A.special(id,g.lists));for(const l of g.lists)if(!vs.some(x=>x.kind==="signature"&&x.owner===l))bad.push("nosig");if(!vs.some(x=>x.kind==="shared"))bad.push("noshared");for(const k of["anim","story"])if(D[k].filter(x=>A.baseScore(x,k)>=8).length<2)bad.push("weak "+k+g.lists);
    const s=g.order.map(u=>A.scoreBuild(g,u)),b=Math.max(...s.map(x=>x.total));s.forEach((x,j)=>{const k=strat[j];(T[k]??=[]).push(x.total);C[k]=(C[k]||0)+1/n;W[k]=(W[k]||0)+(x.total===b);o.all.push(x.total);o.left.push(g.money[g.order[j]])});
    if(n===2)for(let c=0;c<8;c++){const [a,z]=g.log.filter(l=>l.cat===c),pt=l=>{const u=l.uid;return A.scorePick(g,u,g.builds[u].find(p=>p.id===l.id)).points};if(a.bids.length>1){o.rn++;o.better+=pt(z)>pt(a);o.gap.push(a.c-z.c)}}
    o.secs[n-2].push((r.secs+20)/60);o.wars+=r.wars;o.mys+=r.mys}
  o.all.sort((a,b)=>a-b);const q=x=>+o.all[o.all.length*x|0]?.toFixed(0);return{bad:[...new Set(bad)].slice(0,6).join("; "),badN:bad.length,avg:JSON.stringify(Object.fromEntries(Object.entries(T).map(([k,v])=>[k,m(v)]))),lift:JSON.stringify(Object.fromEntries(Object.entries(W).map(([k,v])=>[k,+(v/C[k]).toFixed(2)]))),left:m(o.left),min2:m(o.secs[0]),min3:m(o.secs[1]),loserBetter:+(o.better/o.rn).toFixed(2),gap:m(o.gap),wars:+(o.wars/N).toFixed(1),mystery:+(o.mys/N).toFixed(2),p:[q(.1),q(.5),q(.9)].join("/")}}
// What shows go for when one stands out and when two are as good as each other.
export function prices(N,rule="none"){const R=[],left=[];for(let i=0;i<N;i++){const n=2+i%2,r=game({n,rule,strat:Array(n).fill("smart")});R.push(...r.rounds);left.push(...r.g.order.map(u=>r.g.money[u]))}
  const f=(two,k)=>m(R.filter(x=>x.two===two).map(x=>x.paid[k])),late=R.flatMap(x=>x.paid.slice(1));return{none:Math.round(100*R.filter(x=>x.none).length/R.length),two:[f(true,0),f(true,1)],one:[f(false,0),f(false,1)],dollar:Math.round(100*late.filter(c=>c<=1).length/late.length),left:m(left)}}
export function duel(a,b,N,rule="none"){let w=0;for(let i=0;i<N;i++){const sw=i%2,{g}=game({n:2,rule,strat:sw?[b,a]:[a,b]}),s=g.order.map(u=>A.scoreBuild(g,u).total);w+=s[sw]>s[1-sw]}return Math.round(100*w/N)}
export function fair(N){const o={};for(const [a,b] of [[1,0],[1,2],[0,2]]){let w=0;for(let i=0;i<N;i++){const L=i%2?[U[b],U[a]]:[U[a],U[b]],{g}=game({n:2,strat:["even","even"],lists:L}),s=g.order.map(u=>A.scoreBuild(g,u).total);w+=s[i%2]>s[1-i%2]}o[U[a]+" v "+U[b]]=Math.round(100*w/N)}return o}

// The daily draft: one player, a tight budget, cards from everyone's lists. how: random, greedy (best show they can afford) or smart (weighs the price).
export function solo({seed=Math.random().toString(36),rule="none",me=U[0],how="smart",hold=1}){
  const st={meta:{seed,rule,solo:true,mine:me,order:["me"],lists:[...U].sort(),startedAt:1},genres:{},left:{}},est=new Map();let now=1e7,mys=0,low=0,away=0;
  for(let i=0;i<60;i++){now+=60000;const g=A.read(st,now);if(g.phase==="over")return{g,st,mys,low,away,left:g.money.me,total:A.scoreBuild(g,"me").total};
    if(g.phase==="genre"){st.genres.me={g:A.suggest(g,"me")[0][0],at:now};continue}
    if(g.phase!=="pick")throw Error("solo phase "+g.phase);
    const W=k=>A.SLOTS.find(x=>x[0]===k)[2],open=g.open("me"),per=g.money.me/(8-g.cat),here=open.includes(g.catKey);
    const val=id=>{let best=[-99,open[0]];for(const slot of open){let v=5.6*W(slot);if(id!==g.ids.at(-1)){const sc=A.scorePick(g,"me",{uid:"me",id,c:A.owes(g,"me",1,id),slot,special:A.special(id,g.lists)}),k=id+slot;if(!est.has(k))est.set(k,sc.base*.75+1.5+nrm()*1.4);v=Math.max(0,sc.notes.reduce((x,y)=>x+y[0],0)+est.get(k))*W(slot)}
      const adj=v-(slot===g.catKey||!here?0:fut(g,slot)*W(slot)-5.8*W(g.catKey));if(adj>best[0])best=[adj,slot]}return best};
    const o=A.choices(g,"me").map(id=>{const [v,s]=val(id);return[id,how==="random"?Math.random():v-(how==="smart"?(A.STACKED.includes(g.catKey)?1:hold)*MONEY*A.owes(g,"me",1,id)/per:0),how==="random"&&here?g.catKey:s]}).sort((a,b)=>b[1]-a[1])[0],[id,,slot]=o,k=g.key+"_0";
    if(A.owes(g,"me",1,id)<A.tagOf(g,id))low++;away+=slot!==g.catKey;mys+=id===g.ids.at(-1);st.left[k]={uid:"me",id,at:now};st.left[k+"p"]={id,slot,at:now}}
  throw Error("solo stuck")}
// Same cards for all three, so the ranking is fair.
export function soloStats(N,rule){const rules=Object.keys(A.RULES),o={random:[],greedy:[],smart:[]},by={},wins={},left=[];let mys=0,beat=0,away=0,late=0,bad=[];for(const u of U){by[u]=[];wins[u]=0}
  for(let i=0;i<N;i++){const seed=Math.random().toString(36),rl=rule??rules[i%rules.length],me=U[i%3];for(const how in o)o[how].push(solo({seed,rule:rl,me,how}).total);beat+=o.smart.at(-1)>o.greedy.at(-1);
    const all=U.map(u=>[u,solo({seed,rule:rl,me:u})]),decks=new Set(all.map(([,x])=>JSON.stringify(A.deal(x.st.meta,{}))));if(decks.size>1)bad.push("different cards");
    for(const [u,x] of all){by[u].push(x.total);left.push(x.left);mys+=x.mys;away+=x.away;late+=x.g.log.filter(l=>A.STACKED.includes(l.catKey)).reduce((s,l)=>s+l.c,0)/A.budget(rl);const p=x.g.builds.me;if(p.length!==8||x.left<0||new Set(p.map(y=>y.slot)).size!==8)bad.push("broken build "+rl)}wins[all.sort((a,b)=>b[1].total-a[1].total)[0][0]]++}
  const q=l=>{l.sort((a,b)=>a-b);return[.1,.5,.9].map(x=>Math.round(l[l.length*x|0])).join("/")};
  return{random:q(o.random),greedy:q(o.greedy),smart:q(o.smart),planning_wins:Math.round(100*beat/N),mystery:+(mys/N/3).toFixed(2),left:m(left),elsewhere:Math.round(100*away/N/24),on_stacked:Math.round(100*late/N/3),avg:U.map(u=>u+" "+m(by[u])).join(", "),wins:U.map(u=>Math.round(100*wins[u]/N)).join("/"),bad:[...new Set(bad)].join()}}

// How well each round's face-up shows suit it: average score there, how often it's the show's best slot, the best show's score, and the average price.
export function theme(N,solo){const o={},K=A.SLOTS.map(s=>s[0]).filter(k=>k!=="genre");for(let i=0;i<N;i++){const lists=solo?[...U].sort():[...U].sort(()=>Math.random()-.5).slice(0,2+i%2),meta={seed:"t"+Math.random(),rule:"none",lists,order:solo?["me"]:lists.map((_,j)=>"p"+j)},D=A.deal(meta,{});
    for(const k of K){const ids=D[k].slice(0,-1),b=ids.map(id=>A.baseScore(id,k)),q=o[k]??={s:[],top:[],best:[],cost:[]};q.s.push(...b);q.best.push(Math.max(...b));q.top.push(...ids.map(id=>+(K.every(x=>A.baseScore(id,x)<=A.baseScore(id,k)))));q.cost.push(...ids.map(id=>A.tagOf({rule:"none",lists,solo},id,D[k])))}}
  return Object.fromEntries(Object.entries(o).map(([k,q])=>[k,[m(q.s),Math.round(100*q.top.reduce((a,b)=>a+b)/q.top.length)+"%",m(q.best),"$"+m(q.cost)]]))}
