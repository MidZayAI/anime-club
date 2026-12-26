import {DB,DONE,DROPPED,avg,h,cover,paint,num,person} from "./core.js";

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
export function versus(p,q){
  const m=new Map(q.rows.map(r=>[r.a.id,r])),pair=p.rows.filter(r=>m.has(r.a.id)).map(r=>({a:r.a,x:r,y:m.get(r.a.id)}));
  const both=pair.filter(z=>z.x.score&&z.y.score),mx=avg(both.map(z=>z.x.score)),my=avg(both.map(z=>z.y.score));
  let n=0,sx=0,sy=0;for(const z of both){const a=z.x.score-mx,b=z.y.score-my;n+=a*b;sx+=a*a;sy+=b*b}
  const r=sx&&sy?n/Math.sqrt(sx*sy):0,safe=both.filter(z=>!z.a.x);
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

const bars=(rows,max,label)=>rows.map(r=>h("div.bar",{},h("span",{},r.k),h("i",{style:`width:${Math.max(2,r.v/max*100)}%`}),h("span",{},label(r))));
const chip=(p,score)=>h("span.chip",{style:paint(p.color),title:p.user},score);
export const who=p=>h("span",{style:paint(p.color)},h("span.dot"),p.user);

export function homePage(){
  const all=DB.people.map(profile);
  const side=s=>h("a.side",{href:"#stats-"+s.p.user,style:paint(s.p.color)},h("div",{},h("b",{},s.p.user),h("div.huge",{},num(s.hours)),h("p",{},`hours of anime across ${num(s.eps)} episodes`)),
    h("div.fan",{},s.rated.filter(r=>r.a.c&&!r.a.x).sort((a,b)=>b.score-a.score||b.a.m-a.a.m).filter((r,i,l)=>l.findIndex(q=>q.a.f===r.a.f)===i).slice(0,4).map(r=>h("img",{src:r.a.c,alt:r.a.t}))));
  return[h("section.duo",{},all.map(side),all.length===2&&h("a.badge",{href:"#versus"},versus(all[0].p,all[1].p).match+"% taste match")),
    h("section.wrap.sec",{},h("div.doors",{},[["#draft","Anime draft","Take turns building the perfect anime from shows you've finished. Once a show is gone, it's gone."],["#songs","Song rooms","Hear the clip, name the anime. Only songs from shows your group has finished."],["#gallery","Gallery","Every anime your group has drafted."]]
      .map(([href,t,d])=>h("a.door",{href},h("h2",{},t),h("p.mute",{},d))))),
    h("section.wrap.sec",{},h("h2",{},"Club awards"),h("div.cols",{},awards(all).map(a=>h("div.award",{style:paint(a.p.color)},h("p.mute",{},a.t),h("h3",{},a.p.user),h("p",{},a.say)))))];
}
export function statsPage(user){
  const p=person(user)||DB.people[0],s=profile(p),gap=s.crowdGap;
  const maxG=s.genres[0]?.n||1,maxH=Math.max(...s.hist);
  const take=t=>h("div.fight",{},h("img",{src:t.a.c,alt:"",loading:"lazy"}),h("div",{},h("h3",{},t.a.t),h("p.mute.small",{},`MyAnimeList says ${t.a.m.toFixed(1)}`)),chip(p,t.score));
  return h("div",{style:paint(p.color)},h("section.band",{},h("div.wrap.sec",{},
      h("div.row",{style:"margin-bottom:20px"},DB.people.map(q=>h("a.btn",{href:"#stats-"+q.user,"aria-current":q===p?"page":null,style:q===p?"background:var(--on);color:var(--c)":"background:#0002;color:inherit"},q.user))),
      h("h1",{},p.user),h("div.figs",{},[[num(s.done.length),"finished"],[num(s.hours/24),"days of watching"],[s.mean.toFixed(2),"average score"],[s.tens.length,"perfect 10s"],[Math.round(s.dropRate*100)+"%","dropped"]].map(([b,t])=>h("div",{},h("b",{},b),t))))),
    h("section.wrap.sec.cols",{},h("div",{},h("h2",{style:"margin-bottom:18px"},"How they score"),h("div.hist",{},s.hist.map((n,i)=>h("div",{},n,h("i",{style:`height:${n/maxH*78}%`}),i+1))),
        h("p.mute",{style:"margin-top:12px"},`${Math.abs(gap).toFixed(1)} points ${gap<0?"harsher":"kinder"} than MyAnimeList on the same shows.`)),
      h("div",{},h("h2",{style:"margin-bottom:18px"},"Most watched genres"),bars(s.genres.slice(0,8).map(g=>({...g,v:g.n})),maxG,g=>`${g.n}, avg ${g.avg.toFixed(1)}`))),
    h("section.wrap.sec.cols",{},
      s.best&&h("div.panel",{},h("p.mute",{},"Really loves"),h("h2",{},s.best.k),h("p",{},`${s.best.avg.toFixed(1)} average, the highest of their 8 biggest genres.`)),
      s.guilty&&h("div.panel",{},h("p.mute",{},"Can't quit, won't praise"),h("h2",{},s.guilty.k),h("p",{},`${s.guilty.n} finished, but only a ${s.guilty.avg.toFixed(1)} average.`)),
      s.decade&&h("div.panel",{},h("p.mute",{},"Best decade"),h("h2",{},s.decade.k),h("p",{},`${s.decade.avg.toFixed(1)} average across ${s.decade.n} entries.`)),
      s.drops[0]&&h("div.panel",{},h("p.mute",{},"Most likely to be dropped"),h("h2",{},s.drops[0].k),h("p",{},`Gives up on ${Math.round(s.drops[0].rate*100)}% of them.`))),
    h("section.wrap.sec.cols",{},h("div",{},h("h2",{style:"margin-bottom:12px"},"Liked it more than everyone"),s.takes.slice(0,5).map(take)),h("div",{},h("h2",{style:"margin-bottom:12px"},"Liked it less than everyone"),s.takes.slice(-5).reverse().map(take))),
    h("section.wrap.sec.cols",{},h("div",{},h("h2",{style:"margin-bottom:12px"},"Favorite studios"),bars(s.studios.slice(0,6).map(g=>({...g,v:g.avg})),10,g=>`${g.avg.toFixed(1)} from ${g.n}`)),
      h("div",{},h("h2",{style:"margin-bottom:12px"},"By decade"),bars(s.decades.map(g=>({...g,v:g.avg})),10,g=>`${g.avg.toFixed(1)} from ${g.n}`))),
    s.tens.length>0&&h("section.wrap.sec",{},h("h2",{},"The 10s"),h("div.covers",{},s.tens.map(r=>cover(r.a)))),
    h("p.wrap.mute.small",{},"Seasons and films count separately, the way MyAnimeList lists them. Studios need at least 4 scored entries, decades at least 5."));
}
export function versusPage(a,b){
  const P=DB.people,p=person(a)||P[0],q=person(b)||P.find(x=>x!==p);
  if(!q)return h("section.wrap.sec",{},h("h1",{},"Versus needs two people"));
  const v=versus(p,q),pick=(cur,other,left)=>h("select",{"aria-label":left?"First person":"Second person",style:"width:auto",onchange:e=>location.hash=left?`versus-${e.target.value}--${other.user}`:`versus-${other.user}--${e.target.value}`},P.filter(x=>x!==other).map(x=>{const o=h("option",{value:x.user},x.user);o.selected=x===cur;return o}));
  const pair=z=>h("span.vs",{},chip(p,z.x.score),chip(q,z.y.score));
  const recs=(to,l)=>h("div",{},h("h2",{style:"margin-bottom:14px"},`${to.user} should watch`),h("div.covers",{},l.map(r=>cover(r.a,h("span.mute",{},`rated ${r.score}`)))));
  return[h("section.wrap.sec",{},P.length>2?h("div.row",{style:"margin-bottom:16px"},pick(p,q,true),"and",pick(q,p,false)):h("div.row",{style:"margin-bottom:16px;font-weight:600"},who(p),who(q)),
      h("h1",{},v.match+"% taste match"),h("p.lead",{},`Based on how closely your scores rise and fall together across ${v.both.length} entries you both rated. You've both finished ${v.done}.`)),
    v.fights[0]&&h("section.wrap.sec",{},h("h2",{},"Biggest fights"),h("div",{},v.fights.map(z=>h("div.fight",{},h("img",{src:z.a.c,alt:"",loading:"lazy"}),h("h3",{},z.a.t),pair(z))))),
    v.loves[0]&&h("section.wrap.sec",{},h("h2",{},"You both love"),h("div.covers",{},v.loves.map(z=>cover(z.a,pair(z))))),
    h("section.wrap.sec.cols",{},recs(p,v.forP),recs(q,v.forQ))];
}
