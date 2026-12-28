import {DB,DONE,DROPPED,avg,block,cover,favorites,h,num,paint,person,pic,tone} from "./core.js";
import {tasteBlock} from "./taste.js";
import {count as countUp,recap,versusRecap} from "./recap.js";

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

const bars=(rows,max,label)=>rows.map(r=>h("div.bar",{},h("span",{},r.k),h("i",{"data-in":"growx",style:`width:${Math.max(2,r.v/max*100)}%`}),h("span",{},label(r))));
export const who=p=>h("span",{style:paint(p.color)},h("span.dot"),p.user);
const evenly=(l,n)=>l.length>n?l.slice(0,l.length-l.length%n):l; // whole rows only

export function homePage(){
  const all=DB.people.map(profile);
  const side=s=>h("a.side",{href:"#stats-"+s.p.user,style:paint(s.p.color)},h("div",{},h("b",{},s.p.user),h("div.huge",{},countUp(s.hours)),h("p.kick",{},`hours of anime across ${num(s.eps)} episodes`)),
    h("div.fan",{},favorites(s.rated,4).map((r,i)=>h("span.pic",{"data-in":i%2?"right":"left"},h("img",{src:r.a.c,alt:""})))));
  const reel=favorites(DB.people.flatMap(p=>p.rows.filter(r=>r.score)),36),row=l=>h("div",{},l.map(r=>h("img",{src:r.a.c,alt:"",loading:"lazy"})));
  const pairs=DB.people.flatMap((p,i)=>DB.people.slice(i+1).map(q=>({p,q,n:versus(p,q).match}))).sort((a,b)=>b.n-a.n),top=pairs[0];
  return[h("section.duo",{style:`--n:${all.length}`},all.map(side),top&&h("a.badge",{href:"#versus"},all.length===2?`${top.n}% taste match`:`Closest match: ${top.p.user} and ${top.q.user}, ${top.n}%`)),
    h("section.block.reel",{...tone("cream"),"data-drift":"","aria-hidden":"true"},row(reel.slice(0,18)),row(reel.slice(18))),
    h("section.doors",{},[["#draft","Anime draft","Build the perfect anime out of shows you've finished. Play the daily draft for a spot in the ranking, or bid against your friends.","yellow"],["#songs","Songs quiz","Know it from one second of the song? Beat your friends to it, then rate every song.","green"],["#gallery","Gallery","Every anime your group has built.","pink"]]
      .map(([href,t,d,c])=>h("a.block.door",{href,...tone(c)},h("h2",{"data-in":""},t),h("p",{},d)))),
    block("cream",h("h2.title",{"data-in":""},"Club awards"),h("div.g3",{},awards(all).map(a=>h("div.award",{style:paint(a.p.color),"data-in":"pop"},h("p",{},a.t),h("h3",{},a.p.user),h("p",{},a.say)))))];
}
// Needs the songs and ratings, which arrive a little later
const tasteHere=user=>{const b=tasteBlock(user);b.id="taste";b.dataset.user=user;return b};
export const fillTaste=()=>{const b=document.getElementById("taste");if(b)b.replaceWith(tasteHere(b.dataset.user))};
export function statsPage(user){
  const p=person(user)||DB.people[0],s=profile(p),maxG=s.genres[0]?.n||1,other=p.color==="#ff4d5e"?"cobalt":"coral";
  const take=t=>h("div.fight",{"data-in":""},pic(t.a),h("div",{},h("h3",{},t.a.t),h("p.mute.small",{},`MyAnimeList says ${t.a.m.toFixed(1)}`)),h("b.solo",{},t.score));
  const part=(t,...kids)=>h("div",{},h("h2.title",{"data-in":""},t),...kids);
  const switcher=h("div.row",{},DB.people.map(q=>h("a.btn",{href:"#stats-"+q.user,"aria-current":q===p?"page":null},q.user)));
  const first=block("cream",h("h2.title",{"data-in":""},"All the details"),h("div.g4.figs",{},[[num(s.done.length),"finished"],[num(s.eps),"episodes"],[s.mean.toFixed(2),"average score"],[Math.round(s.dropRate*100)+"%","dropped"]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("b",{},b),t))));first.id="details";
  return[recap(s,switcher),first,
    block("yellow",h("div.g2.wide",{},part("Most watched genres",bars(s.genres.slice(0,8).map(g=>({...g,v:g.n})),maxG,g=>`${g.n}, avg ${g.avg.toFixed(1)}`)),
      part("Most likely to be dropped",bars(s.drops.slice(0,8).map(g=>({...g,v:g.rate})),Math.max(...s.drops.map(g=>g.rate),.01),g=>Math.round(g.rate*100)+"%")))),
    block("green",h("div.g2.wide",{},part("Liked it more than everyone",s.takes.slice(0,5).map(take)),part("Liked it less than everyone",s.takes.slice(-5).reverse().map(take)))),
    block("pink",h("div.g2.wide",{},part("Favorite studios",bars(s.studios.slice(0,6).map(g=>({...g,v:g.avg})),10,g=>`${g.avg.toFixed(1)} from ${g.n}`)),part("By decade",bars(s.decades.slice(-6).map(g=>({...g,v:g.avg})),10,g=>`${g.avg.toFixed(1)} from ${g.n}`)))),
    tasteHere(p.user),
    s.tens.length>0&&block(other,h("h2.title",{"data-in":""},"The 10s"),h("div.wall",{},s.tens.map(r=>cover(r.a)))),
    block("cream",h("p",{},"Seasons and films count separately, the way MyAnimeList lists them. Studios need at least 4 scored entries, decades at least 5, and dropped genres at least 3."))];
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
// Ratings on one line from 1 to 10. People with the same rating sit next to each other.
const scale=by=>h("div.scale",{style:`--tie:${Math.max(...by.map(x=>by.filter(y=>y.score===x.score).length))}`,role:"img","aria-label":by.map(x=>`${x.p.user} ${x.score}`).join(", ")},[...new Set(by.map(x=>x.score))].map(n=>h("span.at",{style:`left:${(n-1)/9*100}%`},by.filter(x=>x.score===n).map(x=>h("span",{style:paint(x.p.color)},h("b",{},n),h("small",{},x.p.user[0]))))));
export function versusPage(){
  const P=DB.people;if(P.length<2)return block("yellow",h("h1",{},"Versus needs two people"));
  const g=group(P),key=()=>h("p.row.key",{},P.map(who)),part=l=>h("div",{},l.map(z=>h("div.fight.all",{"data-in":""},pic(z.a),h("h3",{},z.a.t),scale(z.by)))),half=l=>{const e=evenly(l,2);return[part(e.slice(0,e.length/2)),part(e.slice(e.length/2))]};
  const rated=l=>l.map(x=>`${x.p.user} ${x.score}`).join(", ");
  const first=block("cream",h("h2",{"data-in":""},"All the details"),h("p.lead",{},"A match is based on how closely two people's scores rise and fall together across everything they both rated."),
    h("div.g3",{style:"margin-top:24px"},g.pairs.map(x=>h("div.card-l",{"data-in":"pop"},h("div.score",{style:"font-size:44px"},`${x.match}%`),h("h3",{},`${x.p.user} and ${x.q.user}`),h("p",{},`${x.both.length} shows both rated, ${x.done} both finished.`)))));first.id="details";
  return[versusRecap(g),first,
    g.fights[0]&&block("yellow",h("h2.title",{"data-in":""},"Biggest fights"),key(),h("div.g2.wide.fights",{},half(g.fights))),
    g.loves[0]&&block("green",h("h2.title",{"data-in":""},P.length>2?"You all love":"You both love"),h("div.covers.six",{},evenly(g.loves,6).map(z=>cover(z.a,h("span.mute",{},rated(z.by)))))),
    g.odd.some(o=>o.l.length)&&block("cobalt",h("h2.title",{"data-in":""},"The odd one out"),h("div.g3",{},g.odd.filter(o=>o.l.length).map(o=>h("div.card-l.paper",{"data-in":"pop"},h("h3",{},who(o.p)),o.l.map(z=>h("div.odd-row",{},pic(z.a),h("div",{},h("b",{},z.a.t),h("p.small",{},`${o.p.user} gave it ${z.by.find(x=>x.p===o.p).score}. ${rated(z.by.filter(x=>x.p!==o.p))}.`)))))))),
    block("pink",h("h2.title",{"data-in":""},"What to watch next"),h("div.g"+Math.min(3,P.length)+".wide",{},g.recs.map(r=>h("div",{},h("h3",{style:"margin-bottom:14px"},who(r.p)),r.l.length?h("div.covers",{},evenly(r.l,3).map(z=>cover(z.a,h("span.mute",{},rated(z.by))))):h("p",{},"Nothing left. You've seen it all.")))))].filter(Boolean);
}
