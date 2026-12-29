import {avg,block,cover,DB,DONE,DROPPED,favorites,folks,h,num,paint,pic,tone} from "./core.js";

const AUDIENCE=new Set(["Shounen","Seinen","Shoujo","Josei","Kids","Award Winning"]);
const count=(rows,keys)=>{const m=new Map();for(const r of rows)for(const k of keys(r))m.has(k)?m.get(k).push(r):m.set(k,[r]);return m};

export function profile(p){
  const done=p.rows.filter(r=>r.status===DONE),dropped=p.rows.filter(r=>r.status===DROPPED),rated=p.rows.filter(r=>r.score);
  const mean=avg(rated.map(r=>r.score)),scoreOf=l=>avg(l.filter(r=>r.score).map(r=>r.score));
  const genres=[...count(done,r=>r.a.g.filter(g=>!AUDIENCE.has(g)))].map(([k,l])=>({k,n:l.length,avg:scoreOf(l)})).sort((a,b)=>b.n-a.n);
  const studios=[...count(done.filter(r=>r.score),r=>r.a.s||[])].filter(([,l])=>l.length>=4).map(([k,l])=>({k,n:l.length,avg:scoreOf(l)})).sort((a,b)=>b.avg-a.avg);
  const decades=[...count(done.filter(r=>r.score&&r.a.y),r=>[Math.floor(r.a.y/10)*10])].filter(([,l])=>l.length>=5).map(([k,l])=>({k:k+"s",n:l.length,avg:scoreOf(l)})).sort((a,b)=>a.k<b.k?-1:1);
  const doneBy=count(done,r=>r.a.g),drops=[...count(dropped,r=>r.a.g.filter(g=>!AUDIENCE.has(g)))].filter(([,l])=>l.length>=3)
    .map(([k,l])=>({k,n:l.length,rate:l.length/(l.length+(doneBy.get(k)?.length||0))})).sort((a,b)=>b.rate-a.rate);
  const takes=rated.filter(r=>r.a.m&&!r.a.x).map(r=>({...r,diff:r.score-r.a.m})).sort((a,b)=>b.diff-a.diff);
  const big=genres.slice(0,8);
  return{p,done,dropped,rated,mean,genres,studios,decades,drops,takes,
    hours:p.rows.reduce((s,r)=>s+r.eps*(r.a.d||24),0)/60,eps:p.rows.reduce((s,r)=>s+r.eps,0),
    crowdGap:avg(takes.map(t=>t.diff)),hist:Array.from({length:10},(_,i)=>rated.filter(r=>r.score===i+1).length),
    guilty:big.slice().sort((a,b)=>a.avg-b.avg)[0],best:big.slice().sort((a,b)=>b.avg-a.avg)[0],
    decade:decades.slice().sort((a,b)=>b.avg-a.avg)[0],dropRate:dropped.length/(dropped.length+done.length||1),
    tens:rated.filter(r=>r.score===10&&!r.a.x)};
}
// How closely two people's scores rise and fall together, from -1 to 1. l: [[one, the other]]
export function agree(l){const mx=avg(l.map(z=>z[0])),my=avg(l.map(z=>z[1]));let n=0,sx=0,sy=0;for(const [x,y] of l){const a=x-mx,b=y-my;n+=a*b;sx+=a*a;sy+=b*b}return sx&&sy?n/Math.sqrt(sx*sy):0}
export function versus(p,q){
  const m=new Map(q.rows.map(r=>[r.a.id,r])),pair=p.rows.filter(r=>m.has(r.a.id)).map(r=>({a:r.a,x:r,y:m.get(r.a.id)}));
  const both=pair.filter(z=>z.x.score&&z.y.score);
  const r=agree(both.map(z=>[z.x.score,z.y.score])),safe=both.filter(z=>!z.a.x);
  const recs=(from,to)=>{const seen=new Set(to.rows.filter(r=>r.status===DONE||r.status===DROPPED).map(r=>r.a.f)),used=new Set();
    return from.rows.filter(r=>r.score>=7&&!r.a.x&&!seen.has(r.a.f)).sort((a,b)=>b.score-a.score||b.a.m-a.a.m).filter(r=>!used.has(r.a.f)&&used.add(r.a.f)).slice(0,6)};
  return{both,r,match:Math.max(0,Math.round(r*100)),done:pair.filter(z=>z.x.status===DONE&&z.y.status===DONE).length,
    loves:safe.filter(z=>z.x.score>=8&&z.y.score>=8).sort((a,b)=>b.x.score+b.y.score-a.x.score-a.y.score).slice(0,12),
    fights:safe.slice().sort((a,b)=>Math.abs(b.x.score-b.y.score)-Math.abs(a.x.score-a.y.score)||b.a.p-a.a.p).slice(0,8),
    forP:recs(q,p),forQ:recs(p,q)};
}
export function awards(all){
  const top=(t,f,say)=>{const w=all.slice().sort((a,b)=>f(b)-f(a))[0];return{t,p:w.p,say:say(w)}};
  const share=(s,g)=>(s.genres.find(x=>x.k===g)?.n||0)/(s.done.length||1);
  return[top("Lives here",s=>s.hours,s=>`${num(s.hours)} hours watched`),
    top("Harshest critic",s=>-s.mean,s=>`${s.mean.toFixed(2)} average score`),
    top("Quits fastest",s=>s.dropRate,s=>`drops ${Math.round(s.dropRate*100)}% of shows`),
    top("Hopeless romantic",s=>share(s,"Romance"),s=>`${Math.round(share(s,"Romance")*100)}% of finished shows are romance`),
    top("Action junkie",s=>share(s,"Action"),s=>`${Math.round(share(s,"Action")*100)}% of finished shows have action`),
    top("Furthest from the crowd",s=>avg(s.takes.map(t=>Math.abs(t.diff))),s=>`${avg(s.takes.map(t=>Math.abs(t.diff))).toFixed(1)} points off MyAnimeList on average`)];
}

const countUp=(n,dec=0,attrs={})=>h("span",{"data-count":n.toFixed(dec),...attrs},n.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));
export const who=p=>h("span",{style:paint(p.color)},h("span.dot"),p.user);
const evenly=(l,n)=>l.length>n?l.slice(0,l.length-l.length%n):l; // whole rows only

export function homePage(){
  const all=folks().map(profile);
  const side=s=>h("a.side",{href:"#stats-"+s.p.user,style:paint(s.p.color)},h("div",{},h("b",{},s.p.user),h("div.huge",{},countUp(s.hours)),h("p.kick",{},`hours of anime across ${num(s.eps)} episodes`)),
    h("div.fan",{},favorites(s.rated,4).map((r,i)=>h("span.pic",{"data-in":i%2?"right":"left"},h("img",{src:r.a.c,alt:""})))));
  const reel=favorites(folks().flatMap(p=>p.rows.filter(r=>r.score)),36),row=l=>h("div",{},l.map(r=>h("img",{src:r.a.c,alt:"",loading:"lazy"})));
  const pairs=folks().flatMap((p,i)=>folks().slice(i+1).map(q=>({p,q,n:versus(p,q).match}))).sort((a,b)=>b.n-a.n),top=pairs[0];
  return[h("section.duo",{style:`--n:${all.length}`},all.map(side),top&&h("a.badge",{href:"#compare"},all.length===2?`${top.n}% taste match`:`Closest match: ${top.p.user} and ${top.q.user}, ${top.n}%`)),
    h("section.block.reel",{...tone("cream"),"data-drift":"","aria-hidden":"true"},row(reel.slice(0,18)),row(reel.slice(18))),
    h("section.doors",{},[["#draft","Anime draft","Build the perfect anime out of shows you've finished. Play the daily draft for a spot in the ranking, or bid against your friends.","yellow"],["#songs","Songs quiz","Know it from one second of the song? Beat your friends to it, then rate every song.","green"],["#gallery","Gallery","Every anime your group has built.","pink"]]
      .map(([href,t,d,c])=>h("a.block.door",{href,...tone(c)},h("h2",{"data-in":""},t),h("p",{},d)))),
    block("cream",h("h2.title",{"data-in":""},"Club awards"),h("div.g3",{},awards(all).map(a=>h("div.award",{style:paint(a.p.color),"data-in":"pop"},h("p",{},a.t),h("h3",{},a.p.user),h("p",{},a.say)))))];
}
// Everyone at once: each pair's match, and the shows that bring people together or split them. Works for two people or more.
export function group(P){
  const pairs=P.flatMap((p,i)=>P.slice(i+1).map(q=>({p,q,...versus(p,q)}))).sort((a,b)=>b.match-a.match),m=new Map();
  for(const p of P)for(const r of p.rows)if(r.score&&!r.a.x)(m.get(r.a.id)||m.set(r.a.id,{a:r.a,by:[]}).get(r.a.id)).by.push({p,score:r.score});
  const shows=[...m.values()].filter(z=>z.by.length>1).map(z=>{const l=z.by.map(x=>x.score);return{...z,gap:Math.max(...l)-Math.min(...l),sum:l.reduce((x,y)=>x+y,0),low:Math.min(...l)}}),all=shows.filter(z=>z.by.length===P.length);
  const oncePer=l=>{const used=new Set();return l.filter(z=>!used.has(z.a.f)&&used.add(z.a.f))};
  // The odd one out: the others agree with each other, one person doesn't.
  const odd=P.length<3?[]:P.map(p=>({p,l:oncePer(all.map(z=>{const mine=z.by.find(x=>x.p===p).score,rest=z.by.filter(x=>x.p!==p).map(x=>x.score),spread=Math.max(...rest)-Math.min(...rest);return{...z,off:mine-avg(rest),spread}}).filter(z=>z.spread<=1&&Math.abs(z.off)>=2).sort((a,b)=>Math.abs(b.off)-Math.abs(a.off)||b.a.p-a.a.p)).slice(0,3)}));
  // What to watch: what the others rated highest, and whoever has the closest taste counts most.
  const recs=P.map(p=>{const seen=new Set(p.rows.filter(r=>r.status===DONE||r.status===DROPPED).map(r=>r.a.f)),l=new Map();
    for(const q of P)if(q!==p){const w=.3+pairs.find(x=>(x.p===p&&x.q===q)||(x.p===q&&x.q===p)).match/100;for(const r of q.rows)if(r.score>=7&&!r.a.x&&!seen.has(r.a.f)){const o=l.get(r.a.id)||l.set(r.a.id,{a:r.a,by:[],w:0}).get(r.a.id);o.by.push({p:q,score:r.score});o.w+=w*(r.score-6)}}
    return{p,l:oncePer([...l.values()].sort((a,b)=>b.w-a.w||b.a.m-a.a.m)).slice(0,6)}});
  return{P,pairs,all,odd,recs,fights:oncePer(shows.slice().sort((a,b)=>b.gap-a.gap||b.by.length-a.by.length||b.a.p-a.a.p)).slice(0,8),loves:oncePer(all.filter(z=>z.low>=8).sort((a,b)=>b.sum-a.sum||b.a.m-a.a.m)).slice(0,12)}}
