// The scrolling recap at the top of the stats and versus pages. The numbers come from profile() and versus() in stats.js.
import {favorites,h,num,pic,tone} from "./core.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";

const art=a=>a.l||a.c;
export const count=(n,dec=0,attrs={})=>h("span",{"data-count":n.toFixed(dec),...attrs},n.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));
const img=(a,where)=>pic(a,{src:art(a),where:where||"pop",lazy:false});
const trio=rows=>h("div.trio",{},rows.map(r=>img(r.a)));
const scene=(color,shape,...kids)=>h("section.scene.block",tone(color),shape&&h("div.shape."+shape),h("div.wrap",{},...kids));
const jump=()=>document.getElementById("details")?.scrollIntoView({behavior:calm()?"auto":"smooth"});
const wrapUp=(label,list)=>{const s=list.filter(Boolean);s.forEach((x,i)=>x.dataset.n=i);return h("div.recap",{"aria-label":label},h("div.segs",{"aria-hidden":"true"},s.map(()=>h("i"))),s)};

export function recap(s,switcher){
  const {p}=s,cool=p.color==="#2347ff",longest=s.p.rows.filter(r=>!r.a.x&&r.a.c).sort((a,b)=>b.eps*(b.a.d||24)-a.eps*(a.a.d||24))[0];
  const hoursOf=r=>r.eps*(r.a.d||24)/60,of=g=>favorites(s.done.filter(r=>r.a.g.includes(g)),3);
  const hot=s.takes.slice().sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))[0],studio=s.studios[0],top=Math.max(...s.hist),gap=s.crowdGap;
  const card=(kick,name,line,rows,side)=>h("div.paper",{"data-in":side},h("p.kick",{},kick),h("h2",{},name),h("p",{},line),trio(rows));
  return wrapUp(`${p.user}'s recap`,[
    scene(p.color,"sun",h("div.row",{style:"justify-content:space-between"},switcher,h("button",{onclick:jump},"Skip to the details")),h("h1",{"data-in":""},p.user),h("div",{},h("div.big",{},count(s.hours)),h("p.kick",{},"hours of anime")),
      h("div.fan",{},favorites(s.rated,5).map((r,i)=>img(r.a,i%2?"right":"left")))),
    longest&&scene("yellow","ring",h("div.take",{},img(longest.a,"left"),h("div.stack",{},h("div",{},h("div.big",{},count(s.hours/24)),h("p.kick",{},"days, with no sleep")),h("p.say",{"data-in":"right"},`${longest.a.t} took ${num(hoursOf(longest))} hours of that.`)))),
    s.best&&s.guilty&&s.best!==s.guilty&&scene("pink","slab",h("p.say",{"data-in":""},"Loves one. Can't quit the other."),h("div.split",{},card("Really loves",s.best.k,`${s.best.avg.toFixed(1)} average`,of(s.best.k),"left"),card("Won't stop watching",s.guilty.k,`${s.guilty.n} finished, ${s.guilty.avg.toFixed(1)} average`,of(s.guilty.k),"right"))),
    s.rated.length&&scene("green","ring",h("div.g2.wide",{style:"align-items:end"},h("div",{},h("p.kick",{},"Average score"),h("div.big",{style:"font-size:clamp(64px,13vw,168px)"},count(s.mean,1)),h("p.say",{"data-in":"",style:"font-size:clamp(20px,2.6vw,32px);margin-top:12px"},`${Math.abs(gap).toFixed(1)} points ${gap<0?"harsher":"kinder"} than everyone else`)),
      h("div.hist",{style:"height:min(36vh,320px)"},s.hist.map((n,i)=>h("div",{},n,h("i",{"data-in":"growy",style:`height:${n/top*80}%`}),i+1))))),
    hot&&scene("cream","slab",h("p.kick",{},"Biggest hot take"),h("div.take",{},img(hot.a,"left"),h("div.stack",{},h("h2",{"data-in":""},hot.a.t),h("div.duel",{},h("div",{},h("b",{},count(hot.score)),p.user),h("div",{},h("b",{},count(hot.a.m,1)),"everyone else"))))),
    studio&&s.decade&&scene(cool?"coral":"cobalt","sun",h("p.say",{"data-in":""},"Best place, best time."),h("div.split",{},card("Favorite studio",studio.k,`${studio.avg.toFixed(1)} average from ${studio.n}`,favorites(s.done.filter(r=>r.a.s?.includes(studio.k)),3),"left"),card("Favorite decade",s.decade.k,`${s.decade.avg.toFixed(1)} average from ${s.decade.n}`,favorites(s.done.filter(r=>Math.floor(r.a.y/10)*10+"s"===s.decade.k),3),"right"))),
    s.tens.length>0&&scene("yellow","ring",h("div.row",{style:"align-items:baseline;gap:20px"},h("div.big",{style:"font-size:clamp(64px,12vw,150px)"},count(s.tens.length)),h("p.say",{"data-in":"right"},s.tens.length===1?"perfect 10":"perfect 10s")),h("div.tens",{},favorites(s.tens,16).map(r=>img(r.a)))),
    scene(p.color,"sun",summary(s))]);
}

// Everyone on a ring, joined by lines that get thicker the better they match. pairs come best first.
function web({P,pairs}){
  const W=640,H=P.length>2?470:230,at=P.map((_,i)=>{const a=(P.length===2?Math.PI:-Math.PI/2)+i/P.length*2*Math.PI;return[W/2+Math.cos(a)*225,(P.length===3?300:H/2)+Math.sin(a)*(P.length===3?215:150)]}),pos=p=>at[P.indexOf(p)];
  const s=(t,x,...k)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",t);for(const a in x)e.setAttribute(a,x[a]);e.append(...k);return e};
  const line=(x,i)=>{const [a,b]=[pos(x.p),pos(x.q)],k=P.length>3?.36:.5,m=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],top=!i;return[s("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#121216","stroke-width":4+x.match/7,"stroke-linecap":"round",opacity:top?1:.45}),
    s("g",{transform:`translate(${m[0]} ${m[1]})`},s("rect",{x:-62,y:-31,width:124,height:62,rx:31,fill:top?"#121216":"#fff",stroke:"#121216","stroke-width":5}),s("text",{y:12,"text-anchor":"middle",fill:top?"#ffd60a":"#121216","font-size":34},`${x.match}%`))]};
  const L=pairs.map(line);
  return s("svg",{viewBox:`0 0 ${W} ${H}`,class:"web",role:"img","aria-label":pairs.map(x=>`${x.p.user} and ${x.q.user} match ${x.match}%`).join(", ")},...L.map(l=>l[0]),
    ...P.map((p,i)=>s("g",{transform:`translate(${at[i][0]} ${at[i][1]})`},s("circle",{r:72,fill:p.color,stroke:"#121216","stroke-width":6}),s("text",{y:9,"text-anchor":"middle",fill:p.on,"font-size":Math.min(26,Math.floor(138/p.user.length))},p.user))),...L.map(l=>l[1]))}
export function versusRecap(g){
  const {P,pairs,fights,loves}=g,top=pairs[0],f=fights[0],by=f&&f.by.slice().sort((a,b)=>a.score-b.score),wide=innerWidth>760;
  return wrapUp("Versus",[
    scene("yellow","sun",h("div.versus-top",{},h("div.stack",{},h("h1",{"data-in":""},"Versus"),h("p.kick",{style:"font-size:clamp(19px,2.2vw,28px);line-height:1.25"},P.length>2?`${top.p.user} and ${top.q.user} are the closest match`:"How well do you match?"),h("div",{},h("button",{onclick:jump},"Skip to the details"))),web(g))),
    f&&scene("pink","slab",h("p.kick",{},"Biggest fight"),h("div.take",{},img(f.a,"left"),h("div.stack",{},h("h2",{"data-in":""},f.a.t),h("div.duel"+(by.length>2?".many":""),{},f.by.map(x=>h("div",{},h("b",{},count(x.score)),h("span.dot",{style:`--c:${x.p.color}`}),x.p.user))),h("p.kick",{"data-in":""},`${by[0].p.user}, explain yourself. Or was it ${by.at(-1).p.user}?`)))),
    loves[0]&&scene("green","ring",h("p.say",{"data-in":""},P.length>2?"At least you all agree on these.":"At least you agree on these."),h("div.tens",{style:"grid-template-columns:repeat(4,minmax(0,1fr));max-width:min(100%,86vh);gap:14px"},loves.slice(0,loves.length>=8&&wide?8:4).map(z=>img(z.a))))]);
}

// A shareable picture of someone's numbers, drawn on a canvas so it can be saved.
function summary(s){
  const W=1080,H=1350,c=h("canvas.sum",{width:W,height:H,role:"img","data-in":"pop","aria-label":`${s.p.user}: ${num(s.hours)} hours, ${num(s.done.length)} finished, ${s.mean.toFixed(1)} average score`});
  const x=c.getContext("2d"),ink="#121216",fav=favorites(s.rated,4);
  const fit=(t,size,max,face="Unbounded")=>{do x.font=`800 ${size}px ${face},sans-serif`;while(x.measureText(t).width>max&&(size-=2)>18)};
  const load=a=>new Promise(ok=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=art(a)+"?card"});
  const draw=pics=>{
    x.fillStyle="#ffd60a";x.fillRect(0,0,W,H);x.save();x.translate(W/2,430);x.fillStyle="#ff8a3d";for(let i=0;i<18;i++){x.rotate(Math.PI/9);x.beginPath();x.moveTo(0,0);x.lineTo(1400,-122);x.lineTo(1400,122);x.fill()}x.restore();
    x.textBaseline="alphabetic";x.fillStyle=ink;fit(s.p.user,92,W-120);x.fillText(s.p.user,60,140);
    pics.forEach((p,i)=>{x.save();x.translate(60+i*245+112,360);x.rotate((i%2?3:-3)*Math.PI/180);x.beginPath();x.roundRect(-112,-168,224,336,24);x.clip();x.fillStyle=fav[i].a.col||s.p.color;x.fillRect(-112,-168,224,336);if(p){const k=Math.max(224/p.width,336/p.height);x.drawImage(p,-p.width*k/2,-p.height*k/2,p.width*k,p.height*k)}x.restore()});
    x.fillStyle=s.p.color;x.beginPath();x.roundRect(40,580,W-80,710,48);x.fill();x.fillStyle=s.p.on;
    fit(num(s.hours),190,W-200);x.fillText(num(s.hours),84,770);x.font="800 40px Figtree,sans-serif";x.fillText("hours of anime",92,830);
    [["Finished",num(s.done.length)],["Average score",s.mean.toFixed(1)],["Loves",s.best?.k||"-"],["Favorite studio",s.studios[0]?.k||"-"],["Best decade",s.decade?.k||"-"],["Perfect 10s",String(s.tens.length)]].forEach(([k,v],i)=>{const X=92+(i%2)*460,Y=920+Math.floor(i/2)*124;x.font="600 30px Figtree,sans-serif";x.fillText(k,X,Y);fit(v,44,420);x.fillText(v,X,Y+52)});
    x.font="800 26px Figtree,sans-serif";x.textAlign="right";x.fillText("Anime club",W-84,640);x.textAlign="left"};
  draw([]);
  Promise.all([Promise.all(fav.map(r=>load(r.a))),document.fonts.load("800 40px Unbounded"),document.fonts.load("800 40px Figtree"),document.fonts.load("600 30px Figtree")].map(p=>p.catch(()=>[]))).then(([pics])=>draw(pics));
  const b=h("button.go",{onclick:()=>{try{c.toBlob(f=>{if(!f)return b.textContent="Couldn't save the picture";const a=h("a",{href:URL.createObjectURL(f),download:`${s.p.user}-anime-recap.png`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);b.textContent="Saved";sfx.right()},"image/png")}catch{b.textContent="Couldn't save the picture"}}},"Save as picture");
  return h("div.stack.center",{},c,h("div.row",{},b,h("button",{onclick:jump},"See all the details")));
}
