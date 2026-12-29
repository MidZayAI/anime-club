// Charts for the Stats and Compare pages, drawn here without a library. Each one is an element with set(data): call it again with new numbers and everything moves to its new place.
// They draw themselves in when they come on screen, answer to a mouse, a finger and the arrow keys, and stand still when someone asked for less motion.
import {h} from "./core.js";
import {calm} from "./motion.js";
import {sfx} from "./sound.js";

export const s=(t,x={},...k)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",t);for(const a in x)if(x[a]!=null)e.setAttribute(a,x[a]);e.append(...k.filter(y=>y!=null&&y!==false));return e};
// People's colors on the dark panels. Checked for contrast and for color blindness.
const ON_DARK={"#2347ff":"#5c7cff","#00d68f":"#00a86b"};
export const lit=c=>ON_DARK[c]||c;

// ---- shared pieces
let tip=null;
export function tell(x,y,...kids){tip??=h("div.tip",{role:"status"});if(!tip.isConnected)document.body.append(tip);tip.replaceChildren(...kids.flat(9).filter(Boolean));tip.hidden=false;
  const w=tip.offsetWidth,t=tip.offsetHeight,top=y-t-16;tip.style.transform=`translate(${Math.round(Math.max(8,Math.min(innerWidth-w-8,x-w/2)))}px,${Math.round(top<8?y+20:top)}px)`}
export const untell=()=>{if(tip)tip.hidden=true};
addEventListener("scroll",untell,{passive:true});
// Runs f once, when el is on screen
export function seen(el,f,part=.2){if(calm()||!("IntersectionObserver" in window))return f();const io=new IntersectionObserver(l=>{if(l.some(x=>x.isIntersecting)){io.disconnect();f()}},{threshold:part});io.observe(el)}
const wake=el=>{seen(el,()=>requestAnimationFrame(()=>el.classList.add("on")));return el};
// Keeps one element for each item, so a change moves it instead of drawing it again
export function join(box,l,key,make,move){
  const m=box._items??=new Map(),old=new Set(m.keys());
  l.forEach((d,i)=>{const k=key(d);let e=m.get(k);if(!e){e=make(d,i);m.set(k,e)}if(box.children[i]!==e)box.insertBefore(e,box.children[i]||null);old.delete(k);move(e,d,i)});
  for(const k of old){m.get(k).remove();m.delete(k)}}
// An svg that knows its width. draw(svg, width, data, on): on turns true when it comes on screen.
function plot(cls,label,draw){
  const g=s("svg",{role:"img",tabindex:0}),el=h("div.plot."+cls,{},g);let data=null,on=calm(),w=0;const run=()=>{if(data&&w)draw(g,w,data,on)};
  new ResizeObserver(([e])=>{const n=Math.round(e.contentRect.width);if(n&&n!==w){w=n;run()}}).observe(el);
  if(!on)seen(el,()=>{on=true;requestAnimationFrame(run)});el.svg=g;el.set=d=>{data=d;g.setAttribute("aria-label",label(d));run()};return el}
// Points find you: the nearest one to the pointer lights up, and the arrow keys walk through them.
function near(el,{say,pick,reach=30}){
  const g=el.svg;let at=-1;const ring=s("circle",{class:"ring",r:9});el.points=[];
  const show=i=>{at=i;const p=el.points[i];if(!p){ring.remove();g.style.cursor="";return untell()}ring.setAttribute("cx",p.x);ring.setAttribute("cy",p.y);ring.setAttribute("r",(p.r||5)+4);g.append(ring);g.style.cursor=pick?"pointer":"";const b=g.getBoundingClientRect();tell(b.left+p.x,b.top+p.y-(p.r||5),say(p.d))};
  const find=e=>{const b=g.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=-1,d=reach;el.points.forEach((p,i)=>{const n=Math.hypot(p.x-x,p.y-y);if(n<d){d=n;best=i}});return best};
  g.addEventListener("pointermove",e=>{const i=find(e);if(i!==at)show(i)});g.addEventListener("pointerleave",()=>show(-1));g.addEventListener("blur",()=>show(-1));
  g.addEventListener("click",e=>{const i=find(e);if(i>=0){show(i);pick?.(el.points[i].d)}});
  g.addEventListener("keydown",e=>{const n=el.points.length,step={ArrowRight:1,ArrowLeft:-1}[e.key];if(step&&n){e.preventDefault();show((at+step+n)%n)}else if(e.key==="Enter"&&at>=0)pick?.(el.points[at].d);else if(e.key==="Escape")show(-1)})}

// ---- the genre wheel. Slices are as wide as the number of shows and reach out as far as they score. Spin it, or tap a slice.
export function wheel({pick,say}){
  const turn=s("g",{class:"wh-turn"}),svg=s("svg",{viewBox:"-212 -226 424 438",tabindex:0,role:"group","aria-label":"Genre wheel. Left and right arrows pick a genre."},turn,s("path",{class:"wh-pin",d:"M-15,-222 L15,-222 L0,-190 Z"})),mid=h("button.wh-mid",{type:"button","data-quiet":"",onclick:()=>choose(null)}),el=h("div.wheel",{},svg,mid);
  let l=[],a=0,sel=null,raf=0,last=null,drag=null;wake(el);
  const put=()=>turn.setAttribute("transform",`rotate(${a.toFixed(2)})`),under=()=>{const t=((-a%360)+360)%360;return l.find(x=>t>=x.from&&t<x.to)||l[0]};
  const tick=()=>{const k=under()?.k;if(k!==last){if(last!=null)sfx.tick(.4);last=k}};
  const choose=(x,quiet)=>{sel=x?.k??null;for(const p of turn.children)p.classList.toggle("off",!!sel&&p.dataset.k!==sel);mid.replaceChildren(...say(x));mid.disabled=!x;if(!quiet)pick(sel)};
  const spinTo=x=>{cancelAnimationFrame(raf);const from=a,want=-(x.from+x.to)/2,by=((want-from)%360+540)%360-180,t0=performance.now(),len=calm()?0:260+Math.abs(by)*2.4;
    (function go(t){const k=len?Math.min(1,Math.max(0,(t-t0)/len)):1;a=from+by*(1-(1-k)**3);put();tick();if(k<1)raf=requestAnimationFrame(go);else{sfx.slot();choose(x)}})(t0)};
  const fling=v=>{cancelAnimationFrame(raf);let t0=performance.now();(function go(t){const dt=Math.min(40,t-t0);t0=t;a+=v*dt;v*=.984**(dt/8);put();tick();if(Math.abs(v)>.03)raf=requestAnimationFrame(go);else spinTo(under())})(t0)};
  const angle=e=>{const b=svg.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height*226/438,e.clientX-b.left-b.width/2)*180/Math.PI};
  svg.addEventListener("pointerdown",e=>{cancelAnimationFrame(raf);drag={at:angle(e),t:performance.now(),v:0,moved:0,on:e.target.closest("[data-k]")?.dataset.k};svg.setPointerCapture(e.pointerId)});
  svg.addEventListener("pointermove",e=>{if(!drag)return;const n=angle(e),d=((n-drag.at)%360+540)%360-180,t=performance.now();drag.moved+=Math.abs(d);drag.v=.6*drag.v+.4*d/Math.max(1,t-drag.t);drag.at=n;drag.t=t;if(drag.moved>4){a+=d;put();tick()}});
  const drop=()=>{const d=drag;drag=null;if(!d)return;const x=l.find(y=>y.k===d.on);if(d.moved<=4)return x&&(x.k===sel?choose(null):spinTo(x));if(calm()||performance.now()-d.t>90)spinTo(under());else fling(Math.max(-2.4,Math.min(2.4,d.v)))};
  svg.addEventListener("pointerup",drop);svg.addEventListener("pointercancel",()=>drag=null);
  svg.addEventListener("keydown",e=>{const step={ArrowRight:1,ArrowLeft:-1}[e.key];if(step){e.preventDefault();const i=l.findIndex(x=>x.k===sel);spinTo(l[(i+step+l.length)%l.length])}else if(e.key==="Escape")choose(null)});
  el.spin=()=>calm()?spinTo(l[Math.floor(Math.random()*l.length)]):fling(1.3+Math.random()*1.1);
  el.set=(rows,now=null)=>{const all=rows.reduce((n,x)=>n+x.n,0),lo=Math.min(...rows.map(x=>x.avg)),hi=Math.max(...rows.map(x=>x.avg)),least=360*.035,spare=360-least*rows.length;let t=0;
    l=rows.map(x=>{const w=least+spare*x.n/all,o={...x,from:t,to:t+w,r:142+(hi>lo?(x.avg-lo)/(hi-lo):.5)*46};t+=w;return o});
    const P=(r,d)=>{const x=(d-90)*Math.PI/180;return`${(Math.cos(x)*r).toFixed(1)},${(Math.sin(x)*r).toFixed(1)}`};
    turn.replaceChildren(...l.map((x,i)=>{const big=x.to-x.from>180?1:0,m=(x.from+x.to)/2,wide=x.to-x.from;return s("g",{"data-k":x.k,class:"wh-slice",style:`--i:${i}`},s("path",{d:`M${P(74,x.from)} L${P(x.r,x.from)} A${x.r},${x.r} 0 ${big} 1 ${P(x.r,x.to)} L${P(74,x.to)} A74,74 0 ${big} 0 ${P(74,x.from)} Z`,style:`--lift:${((x.avg-lo)/(hi-lo||1)*100).toFixed(0)}%`}),
      s("text",{transform:`rotate(${m-90}) translate(${x.r-9} 0)`,"text-anchor":"end",dy:".35em","font-size":Math.max(10,Math.min(16,wide*.62,(x.r-88)/x.k.length*1.62))},x.k))}));
    put();last=under()?.k;choose(l.find(x=>x.k===now)||null,true)};
  return el}

// ---- a dot for every show, stacked up over the year it came out. Bigger and brighter dots scored higher.
export function timeline({say,pick}){
  const el=plot("dots",d=>`${d.rows.length} shows by year, from ${d.from} to ${d.to}`,(g,w,{rows,from,to,dim},on)=>{
    const years=to-from+1,cell=w/years,by=new Map();for(const r of rows){const y=Math.max(from,r.a.y);by.get(y)?.push(r)??by.set(y,[r])}
    const most=Math.max(1,...[...by.values()].map(x=>x.length)),want=w<600?230:280;let R=Math.min(8,Math.max(2.6,cell/2-.8)),cols=1;
    for(;R>2.6;R-=.2){cols=Math.max(1,Math.floor((cell-1)/(2*R+1)));if(Math.ceil(most/cols)*(2*R+1.2)<=want)break}
    const H=Math.max(120,Math.ceil(most/cols)*(2*R+1.2)+34),pts=[];g.setAttribute("viewBox",`0 0 ${w} ${H}`);g.style.height=H+"px";
    g._axis??=g.appendChild(s("g",{class:"axis"}));g._dots??=g.appendChild(s("g"));
    const each=w<600?10:5,marks=[];for(let y=Math.ceil(from/each)*each;y<=to;y+=each)marks.push(y);
    g._axis.replaceChildren(s("line",{x1:0,x2:w,y1:H-24,y2:H-24}),...marks.map(y=>s("text",{x:(y-from+.5)*cell,y:H-6,"text-anchor":"middle"},y===from&&rows.some(r=>r.a.y<from)?`${y} or before`:y)));
    for(const [y,l] of by){l.sort((p,q)=>q.score-p.score);const row=Math.min(cols,l.length);l.forEach((r,i)=>pts.push({d:r,r:R,x:(y-from+.5)*cell+((i%cols)-(row-1)/2)*(2*R+1),y:H-24-R-3-Math.floor(i/cols)*(2*R+1.2)}))}
    join(g._dots,pts,p=>p.d.a.id,p=>{const c=s("circle",{class:"dot-s"});c.style.transform=`translate(${p.x}px,${H-24}px) scale(0)`;return c},(c,p,i)=>{const q=p.d.score?.42+.58*Math.max(0,(p.d.score-3)/7):.5;c.setAttribute("r",R);c.classList.toggle("none",!p.d.score);c.classList.toggle("ten",p.d.score===10);c.classList.toggle("dim",dim(p.d));c.style.setProperty("--q",Math.round(Math.max(0,(p.d.score-2)/8)*100)+"%");c.style.transitionDelay=`${Math.round(p.x/w*500+(H-p.y)*.6)}ms`;c.style.transform=on?`translate(${p.x}px,${p.y}px) scale(${q})`:`translate(${p.x}px,${H-24}px) scale(0)`});
    if(on)setTimeout(()=>g._dots.classList.add("quick"),1500);
    el.points=pts.filter(p=>!dim(p.d))});
  near(el,{say,pick,reach:24});return el}

// ---- how often each score from 1 to 10 was given. The line across each column: everyone else's share for the same number.
export function scores({pick}){
  const el=wake(h("div.scores",{}));el.set=({mine,other,sel,name})=>{const n=mine.reduce((a,b)=>a+b,0),m=other?.reduce((a,b)=>a+b,0),ref=mine.map((_,i)=>m?other[i]/m*n:0),top=Math.max(1,...mine,...ref);
    join(el,mine.map((v,i)=>({v,i,r:ref[i]})),x=>x.i,x=>h("button",{type:"button","data-quiet":"",onclick:()=>pick(x.i+1)},h("span"),h("i"),h("u"),h("b",{},x.i+1)),(b,x)=>{b.style.cssText=`--v:${x.v/top};--r:${x.r/top};--i:${x.i}`;b.children[0].textContent=x.v;b.children[2].hidden=!m;b.disabled=!x.v;b.setAttribute("aria-pressed",String(sel===x.i+1));b.setAttribute("aria-label",`${x.v} rated ${x.i+1}${m?`, ${name} would be ${Math.round(x.r)}`:""}`)})};
  return el}

// How far to push marks so none covers another. x: where they belong, in pixels
function apart(x,gap){const o=x.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]),p=o.map(q=>q[0]);for(let n=0;n<12;n++)for(let i=1;i<p.length;i++){const by=gap-(p[i]-p[i-1]);if(by>.1){p[i-1]-=by/2;p[i]+=by/2}}const out=[];o.forEach(([v,i],k)=>out[i]=p[k]-v);return out}
// ---- a line from 1 to 10 with a mark for each opinion. dec: always with a decimal. rows: {k, art, t, sub, marks: [{v, c, name, me}], go}
export function lines(){
  const el=h("div.lines",{});let now=[],width=0;new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width);if(w!==width){width=w;el.set(now)}}).observe(el);
  el.set=rows=>join(el,now=rows,r=>r.k,()=>wake(h("div.ln",{},h("div.ln-art"),h("div.ln-t"),h("div.ln-track"))),(e,r)=>{
    const [art,t,track]=e.children,v=r.marks.map(m=>m.v);if(e._k!==r.k){e._k=r.k;art.replaceChildren(r.art);t.replaceChildren(h("b",{},r.t),h("span",{},r.sub))}
    e.style.setProperty("--a",(Math.min(...v)-1)/9);e.style.setProperty("--b",(Math.max(...v)-1)/9);if(!track.firstChild)track.append(h("i"));
    const W=track.clientWidth||260,at=apart(r.marks.map(m=>(m.v-1)/9*W),30);
    join(track._marks??=track.appendChild(h("div")),r.marks,m=>m.name,()=>h("span"),(m,d,i)=>{m.className=d.me?"me":"";m.style.cssText=`--x:${(d.v-1)/9};--c:${d.c||"#8b8799"};--n:${at[i].toFixed(1)}`;m.title=`${d.name}: ${d.v}`;m.textContent=Number.isInteger(d.v)&&!r.dec?d.v:d.v.toFixed(1)});
    track.setAttribute("role","img");track.setAttribute("aria-label",r.marks.map(m=>`${m.name} ${m.v}`).join(", "))});
  return el}

// ---- bars. rows: {k, v, say, ref}: v and ref from 0 to 1. ref is where the group is.
export function bars(){const el=wake(h("div.brs",{}));el.set=rows=>join(el,rows,r=>r.k,()=>h("div.br",{},h("span"),h("div",{},h("i"),h("u")),h("b")),(e,r,i)=>{e.style.cssText=`--v:${r.v};--r:${r.ref??0};--i:${i}`;e.children[0].textContent=r.t||r.k;e.children[1].children[1].hidden=r.ref==null;e.children[2].textContent=r.say});return el}

// ---- two scores against each other, 1 to 10 both ways. Above the line: the song beats the show.
const name=x=>typeof x==="function"?x():x;
export function versus({say,pick,x,y}){
  const el=plot("scatter",d=>`${d.length} dots: ${name(x)} against ${name(y)}`,(g,w,rows,on)=>{
    const W=Math.min(w,560),H=Math.round(W*.72),L=34,B=32,at=(v,n)=>L+14+(v-1)/9*(W-L-28)+n,up=v=>H-B-10-(v-1)/9*(H-B-22);g.setAttribute("viewBox",`0 0 ${W} ${H}`);g.style.height=H+"px";g.style.width=W+"px";
    g._axis??=g.appendChild(s("g",{class:"axis"}));g._dots??=g.appendChild(s("g"));
    g._axis.replaceChildren(...[2,4,6,8,10].flatMap(v=>[s("line",{x1:L,x2:W,y1:up(v),y2:up(v)}),s("text",{x:L-8,y:up(v)+5,"text-anchor":"end"},v),s("text",{x:at(v,0),y:H-B+16,"text-anchor":"middle"},v)]),s("line",{class:"even",x1:at(1,0),y1:up(1),x2:at(10,0),y2:up(10)}),s("text",{x:W,y:H-1,"text-anchor":"end"},name(x)),s("text",{x:L,y:11},name(y)));
    const by={},pts=rows.map(d=>{const k=d.x+"-"+d.y,n=by[k]=(by[k]??-1)+1,r=2.1*Math.sqrt(n),t=n*2.4;return{d,r:5,x:at(d.x,Math.cos(t)*r*2.4),y:up(d.y)+Math.sin(t)*r*2.4}});
    join(g._dots,pts,p=>p.d.k,p=>{const c=s("circle",{class:"dot-s",r:5});c.style.transform=`translate(${at(5.5,0)}px,${up(5.5)}px) scale(0)`;return c},(c,p,i)=>{c.style.setProperty("--q",Math.round(Math.max(0,(p.d.y-1)/9)*100)+"%");c.style.transitionDelay=`${i*2%500}ms`;if(on)c.style.transform=`translate(${p.x}px,${p.y}px)`});
    el.points=pts});near(el,{say,pick,reach:20});return el}

// ---- lines over a game, or over many. series: {name, c, me, pts}. marks: the numbers on the left, the last one is the top. The names sit at the ends, and a line follows the pointer.
export function curves({unit=v=>v,ends,say,marks=()=>[0,50,100]}){
  const el=plot("curves",d=>d.map(x=>`${x.name}: ${x.pts.map(v=>unit(v)).join(", ")}`).join(". "),(g,w,all,on)=>{
    const H=w<600?230:270,R=84,B=30,T=14,n=all[0].pts.length-1,ticks=marks(all),top=ticks.at(-1)||1,X=i=>6+i/n*(w-R-6),Y=v=>H-B-v/top*(H-B-T);g.setAttribute("viewBox",`0 0 ${w} ${H}`);g.style.height=H+"px";
    g._axis??=g.appendChild(s("g",{class:"axis"}));g._l??=g.appendChild(s("g"));g._hit??=g.appendChild(s("g",{class:"cross"}));
    g._axis.replaceChildren(...ticks.flatMap(v=>[s("line",{x1:0,x2:w-R,y1:Y(v),y2:Y(v)}),s("text",{x:0,y:Y(v)-5},unit(v))]),s("text",{x:0,y:H-8},ends[0]),s("text",{x:w-R,y:H-8,"text-anchor":"end"},ends[1]));
    const spots=all.map(x=>({x,y:Y(x.pts[n])})).sort((a,b)=>a.y-b.y);spots.forEach((p,i)=>{if(i&&p.y-spots[i-1].y<18)p.y=spots[i-1].y+18});const over=spots.length?Math.max(0,spots.at(-1).y-(H-B)):0;
    join(g._l,all,x=>x.name,x=>s("g",{class:"curve"},s("path",{pathLength:1}),s("circle",{r:4.5}),s("text")),(e,x)=>{const [p,c,t]=e.children;e.classList.toggle("me",!!x.me);e.classList.toggle("on",on);e.style.setProperty("--c",x.c);p.setAttribute("d",x.pts.map((v,i)=>`${i?"L":"M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(""));c.setAttribute("cx",X(n));c.setAttribute("cy",Y(x.pts[n]));t.setAttribute("x",X(n)+11);t.setAttribute("y",spots.find(q=>q.x===x).y+5-over);t.textContent=x.name});
    const mine=all.filter(x=>x.me);for(const x of mine)g._l.append(g._l._items.get(x.name));
    const show=i=>{if(i==null){g._hit.replaceChildren();return untell()}g._hit.replaceChildren(s("line",{x1:X(i),x2:X(i),y1:T,y2:H-B}),...all.map(x=>s("circle",{cx:X(i),cy:Y(x.pts[i]),r:5,style:`--c:${x.c}`})));const b=g.getBoundingClientRect();tell(b.left+X(i),b.top+Math.min(...all.map(x=>Y(x.pts[i])))-4,h("b",{},say(i/n,i)),all.map(x=>h("span.key-l",{style:`--c:${x.c}`},`${x.name} ${unit(x.pts[i])}`)))};
    let at=null;g.onpointermove=e=>show(at=Math.max(0,Math.min(n,Math.round((e.clientX-g.getBoundingClientRect().left-6)/(w-R-6)*n))));g.onpointerleave=g.onblur=()=>show(at=null);
    g.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();show(at=Math.max(0,Math.min(n,(at??(d>0?-1:n+1))+d)))}}});
  return el}

// ---- a ring that fills up to a share, with the number inside
export function ring(){
  const c=s("circle",{r:52,pathLength:1,class:"rg-v",transform:"rotate(-90)"}),b=h("b"),el=wake(h("div.rg",{},s("svg",{viewBox:"-62 -62 124 124","aria-hidden":"true"},s("circle",{r:52,class:"rg-b"}),c),b));
  el.set=(v,text)=>{el.style.setProperty("--v",v);b.textContent=text};return el}

// ---- people as circles, tied together. The more they agree, the closer they sit and the thicker the string. Drag one, pluck a string, or tap.
// set({nodes: [{k, c, img}], links: [{a, b, v: 0 to 1, say}], sel: null or two names}). With sel, those two come forward and the rest step back.
export function strings({tap,link}){
  const g=s("svg",{"aria-hidden":"true"}),el=h("div.strings",{},g),N=new Map(),L=new Map();let d=null,W=0,H=0,on=calm(),raf=0,held=null,warm=0;
  const R=()=>W<480?46:66,pull=(o,x,y,k,rub,t)=>{o.vx=(o.vx+(x-o.x)*k*t)*Math.exp(-rub*t);o.vy=(o.vy+(y-o.y)*k*t)*Math.exp(-rub*t);o.x+=o.vx*t;o.y+=o.vy*t};
  function homes(){
    const r=R(),back=d.sel?d.nodes.filter(n=>!d.sel.includes(n.k)):[],l=d.nodes.filter(n=>!back.includes(n)),at=new Map(),cx=W/2,cy=H/2;
    if(l.length===3){ // a triangle whose sides follow how well they match
      const v=(a,b)=>d.links.find(x=>[x.a,x.b].includes(a.k)&&[x.a,x.b].includes(b.k))?.v||0,all=d.links.map(x=>x.v),lo=Math.min(...all),hi=Math.max(...all),far=(a,b)=>1.3-.5*(hi>lo?(v(a,b)-lo)/(hi-lo):.5),[a,b,c]=[[0,1,2],[0,2,1],[1,2,0]].map(o=>o.map(i=>l[i])).sort((p,q)=>far(q[0],q[1])-far(p[0],p[1]))[0],ab=far(a,b),ac=far(a,c),bc=far(b,c),x=(ab*ab+ac*ac-bc*bc)/(2*ab),p=[[0,0],[ab,0],[x,-Math.sqrt(Math.max(.05,ac*ac-x*x))]];
      const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),t=Math.max(...ys)-Math.min(...ys),k=Math.min((W-2*r-14)/w,(H-2*r-44)/t),kx=Math.min((W-2*r-14)/w,k*1.3),ky=Math.min((H-2*r-44)/t,k*1.8);p.forEach((q,i)=>at.set([a,b,c][i].k,[cx+(q[0]-Math.min(...xs)-w/2)*kx,cy-14+(q[1]-Math.min(...ys)-t/2)*ky,1]))}
    else l.forEach((n,i)=>{const t=(l.length===2?Math.PI:-Math.PI/2)+i/l.length*2*Math.PI;at.set(n.k,[cx+Math.cos(t)*(W/2-r-16),cy-8+Math.sin(t)*(H/2-r-26),d.sel?1.12:1])});
    back.forEach((n,i)=>at.set(n.k,[cx+(i-(back.length-1)/2)*r*1.4,H-r*.75,.5]));
    for(const [k,[x,y,z]] of at)Object.assign(N.get(k),{hx:x,hy:y,hz:z})}
  function paintAll(){
    for(const [k,o] of N)o.e.style.transform=`translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%) scale(${o.z.toFixed(3)})`;
    for(const o of L.values()){const a=N.get(o.a),b=N.get(o.b),qx=2*o.x-(a.x+b.x)/2,qy=2*o.y-(a.y+b.y)/2;for(const p of o.e.children)p.setAttribute("d",`M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`);
      for(const [q,v] of [["x1",a.x],["y1",a.y],["x2",b.x+.1],["y2",b.y+.1]])o.f.setAttribute(q,v.toFixed(1));o.t.style.transform=`translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%)`}}
  function step(t){let move=0;
    for(const o of N.values()){if(held?.o===o){o.vx=o.vy=0;o.x+=(held.x-o.x)*.5;o.y+=(held.y-o.y)*.5}else{const by=held?.12:0;pull(o,o.hx+(held?(held.o.x-held.o.hx)*by:0),o.hy+(held?(held.o.y-held.o.hy)*by:0),130,7,t)}o.vz=(o.vz+(o.hz-o.z)*160*t)*Math.exp(-13*t);o.z+=o.vz*t;const e=R()*o.z;o.x=Math.max(e,Math.min(W-e,o.x));move+=Math.abs(o.vx)+Math.abs(o.vy)+Math.abs(o.hz-o.z)*50}
    for(const o of L.values()){const a=N.get(o.a),b=N.get(o.b);pull(o,(a.x+b.x)/2,(a.y+b.y)/2,420,5,t);move+=Math.abs(o.vx)+Math.abs(o.vy)}
    return move}
  function run(){if(!d||!W||!on)return;if(calm()){for(const o of N.values())Object.assign(o,{x:held?.o===o?held.x:o.hx,y:held?.o===o?held.y:o.hy,z:o.hz});for(const o of L.values()){const a=N.get(o.a),b=N.get(o.b);o.x=(a.x+b.x)/2;o.y=(a.y+b.y)/2}return paintAll()}
    warm=performance.now();if(raf)return;let was=warm;raf=requestAnimationFrame(function go(t){let dt=Math.min(.05,Math.max(.001,(t-was)/1000)),m=0;was=t;for(;dt>0;dt-=1/120)m=step(Math.min(dt,1/120));paintAll();raf=el.isConnected&&(held||m>1.5||t-warm<300)?requestAnimationFrame(go):0})}
  function draw(){if(!d||!W)return;g.setAttribute("viewBox",`0 0 ${W} ${H}`);homes();run()}
  new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width),t=Math.round(e.contentRect.height);if(w&&(w!==W||t!==H)){const first=!W;W=w;H=t;if(first)for(const o of [...N.values(),...L.values()]){o.x=W/2;o.y=H/2}draw()}}).observe(el);
  if(!on)seen(el,()=>{on=true;el.classList.add("on");draw()});else el.classList.add("on");
  function grab(k){return e=>{if(e.button)return;const o=N.get(k),b=el.getBoundingClientRect();held={o,x:o.x,y:o.y,dx:e.clientX-b.left-o.x,dy:e.clientY-b.top-o.y,far:0};o.e.setPointerCapture(e.pointerId);o.e.classList.add("held");run()}}
  const move=e=>{if(!held)return;const b=el.getBoundingClientRect(),r=R()*.6,x=Math.max(r,Math.min(W-r,e.clientX-b.left-held.dx)),y=Math.max(r,Math.min(H-r,e.clientY-b.top-held.dy));held.far=Math.max(held.far,Math.hypot(x-held.o.hx,y-held.o.hy));held.x=x;held.y=y;run()};
  const drop=()=>{if(!held)return;const o=held;o.o.e.classList.remove("held");held=null;o.o.moved=o.far>7;if(o.far>40)sfx.slot();run()};
  el.set=x=>{d=x;for(const n of x.nodes){let o=N.get(n.k);if(!o){const img=h("img",{alt:"",draggable:"false"}),e=h("button.mn",{type:"button","data-quiet":"",onclick:()=>{if(o.moved){o.moved=false;return}tap(n.k)}},h("span",{},img),h("b",{},n.k));o={e,img,x:W/2,y:H/2,z:.2,vx:0,vy:0,vz:0,hx:0,hy:0,hz:1};N.set(n.k,o);e.addEventListener("pointerdown",grab(n.k));e.addEventListener("pointermove",move);e.addEventListener("pointerup",drop);e.addEventListener("pointercancel",drop);el.append(e)}
      o.e.style.setProperty("--c",n.c);if(o.img.getAttribute("src")!==n.img)o.img.src=n.img;o.e.classList.toggle("off",!!x.sel&&!x.sel.includes(n.k));o.e.classList.toggle("wait",x.wait===n.k);o.e.setAttribute("aria-label",x.name(n.k))}
    x.links.forEach((l,i)=>{const k=l.a+"|"+l.b;let o=L.get(k);if(!o){const id="str"+Math.random().toString(36).slice(2),f=s("linearGradient",{id,gradientUnits:"userSpaceOnUse"},s("stop",{offset:.2}),s("stop",{offset:.8})),e=s("g",{class:"str"},s("path",{class:"str-b"}),s("path",{stroke:`url(#${id})`})),t=h("button.ml",{type:"button","data-quiet":"",onclick:()=>link(l.a,l.b)});o={a:l.a,b:l.b,e,t,f,x:W/2,y:H/2,vx:0,vy:0};L.set(k,o);g.append(f,e);el.prepend(t);el.prepend(g);
        e.addEventListener("pointerenter",()=>{if(calm()||held)return;const a=N.get(o.a),b=N.get(o.b),n=Math.hypot(b.x-a.x,b.y-a.y)||1,w=Math.random()<.5?520:-520;o.vx+=-(b.y-a.y)/n*w;o.vy+=(b.x-a.x)/n*w;run()})}
      const c=u=>x.nodes.find(n=>n.k===u).c,thick=5+l.v*17;o.f.children[0].setAttribute("stop-color",c(l.a));o.f.children[1].setAttribute("stop-color",c(l.b));o.e.children[0].style.strokeWidth=thick+8;o.e.children[1].style.strokeWidth=thick;o.t.textContent=l.say;o.t.setAttribute("aria-label",`${l.a} and ${l.b}: ${l.say}`);
      const far=!!x.sel&&!(x.sel.includes(l.a)&&x.sel.includes(l.b));o.e.classList.toggle("off",far);o.t.classList.toggle("off",far);o.t.disabled=!!x.sel});draw()};
  return el}

// ---- who has what: a circle for each person, and a tap on any part shows what's in it. Two or three people.
// set({people: [{k, c}], n: {"a+b": how many}, sel}). Names in a key are in the order of people. The sizes of the parts don't matter, the numbers do.
export function overlap({pick,name}){
  const el=wake(h("div.venn",{})),id="v"+Math.random().toString(36).slice(2);
  el.set=({people:P,n,sel})=>{const two=P.length===2,C=two?[[-88,0],[88,0]]:[[0,-84],[-96,72],[96,72]],r=two?158:150,on=document.activeElement?.closest?.(".vn")?.dataset.k;
    const keys=[...P.map((_,i)=>[i]),...(two?[]:[[0,1],[0,2],[1,2]]),P.map((_,i)=>i)],mix=l=>l.length===P.length?"#fff":l.length===1?P[l[0]].c:`color-mix(in oklab,${P[l[0]].c},${P[l[1]].c})`;
    const spot=l=>{if(l.length===P.length)return[0,two?0:18];if(two)return[C[l[0]][0]*1.95,0];if(l.length===1)return[C[l[0]][0]*1.62,C[l[0]][1]*(l[0]?1.42:1.72)];const [a,b]=l;return[(C[a][0]+C[b][0])*.86,(C[a][1]+C[b][1])*.86+(a?14:-6)]};
    const part=l=>{const k=l.map(i=>P[i].k).join("+"),[x,y]=spot(l);let shape=s("circle",{cx:C[l[0]][0],cy:C[l[0]][1],r,fill:"currentColor"});for(const i of l.slice(1))shape=s("g",{"clip-path":`url(#${id}${i})`},shape);
      const e=s("g",{class:"vn"+(sel===k?" sel":"")+(l.length===P.length?" all":""),"data-k":k,role:"button",tabindex:0,"aria-pressed":String(sel===k),"aria-label":`${name(l.map(i=>P[i].k))}: ${n[k]||0}`,style:`color:${mix(l)}`},shape,s("text",{x,y:y+(l.length===1?16:9),"text-anchor":"middle","font-size":l.length===1?34:30},n[k]||0),l.length===1&&s("text",{x,y:y-14,"text-anchor":"middle","font-size":17,class:"vn-n"},P[l[0]].k),l.length===P.length&&s("text",{x,y:y+28,"text-anchor":"middle","font-size":15,class:"vn-n"},two?"both":"all three"));
      const go=()=>pick(k);e.addEventListener("click",go);e.addEventListener("keydown",x=>{if(x.key==="Enter"||x.key===" "){x.preventDefault();go()}});return e};
    el.replaceChildren(s("svg",{viewBox:two?"-256 -168 512 336":"-256 -240 512 468",role:"group","aria-label":"Who has seen what"},s("defs",{},...C.map(([x,y],i)=>s("clipPath",{id:id+i},s("circle",{cx:x,cy:y,r})))),...keys.map(part)));el.classList.toggle("picked",!!sel);
    if(on)[...el.querySelectorAll(".vn")].find(x=>x.dataset.k===on)?.focus()};
  return el}

// ---- a ranking that moves. rows: {k, n, art, t, sub, from, to, say, marks: [{v, c, name}]}: a bar from one score to another, with everyone's own on it.
export function ranking(){
  const el=h("ol.rank",{});el.set=rows=>{const y0=new Map();if(!calm()&&el.isConnected)for(const e of el.children)y0.set(e,e.offsetTop);
    join(el,rows,r=>r.k,()=>h("li.rk",{},h("b.rk-n"),h("div.rk-art"),h("div.rk-t",{},h("b"),h("span")),h("div.rk-bar",{role:"img"},h("i"),h("div")),h("strong")),(e,r)=>{const [n,art,t,bar,v]=e.children;n.textContent=r.n;e.classList.toggle("top",r.n<=3);if(!art.firstChild)art.append(r.art());t.children[0].textContent=r.t;t.children[1].textContent=r.sub;v.replaceChildren(r.say);
      bar.style.cssText=`--a:${r.from/10};--b:${r.to/10}`;bar.setAttribute("aria-label",r.marks.map(m=>`${m.name} ${m.v}`).join(", "));const same=m=>r.marks.filter(x=>x.v===m.v);join(bar.lastChild,r.marks,m=>m.name,m=>h("span",{title:m.name}),(x,m)=>{const l=same(m);x.style.cssText=`--x:${m.v/10};--c:${m.c};--n:${l.indexOf(m)-(l.length-1)/2}`;x.title=`${m.name}: ${m.v}`})});
    if(y0.size)[...el.children].forEach((e,i)=>{const from=y0.get(e),by=from==null?null:from-e.offsetTop;if(by===0)return;e.animate(by==null?[{opacity:0,transform:"translateX(40px)"},{opacity:1,transform:"none"}]:[{transform:`translateY(${Math.max(-900,Math.min(900,by))}px)`,zIndex:by>0?2:1},{transform:"none",zIndex:by>0?2:1}],{duration:560,delay:Math.min(i*14,260),easing:"cubic-bezier(.3,1.15,.4,1)",fill:"backwards"})})};
  return el}

// ---- two sides pushing against each other. rows: {k, t, sub, a, b, ca, cb, na, nb}
export function tugs(){const el=wake(h("div.tugs",{}));el.set=rows=>join(el,rows,r=>r.k,()=>h("div.tug",{},h("div.tug-t",{},h("b"),h("span")),h("strong"),h("div.tug-b",{role:"img"},h("i"),h("i")),h("strong")),(e,r,i)=>{const [t,a,bar,b]=e.children,sum=r.a+r.b;e.style.cssText=`--a:${sum?r.a/sum:.5};--ca:${r.ca};--cb:${r.cb};--i:${i}`;t.children[0].textContent=r.t;t.children[1].textContent=r.sub||"";a.textContent=r.a;b.textContent=r.b;a.classList.toggle("ahead",r.a>r.b);b.classList.toggle("ahead",r.b>r.a);bar.setAttribute("aria-label",`${r.na} ${r.a}, ${r.nb} ${r.b}`)});return el}
