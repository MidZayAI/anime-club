// Movement is added on top of pages that already show everything, so a page still reads if none of this runs.
//   data-in="up|left|right|pop|growx|growy"  slides or grows in when scrolled to
//   data-count="2851"                        counts up to the number already in the text
//   data-wait="600"                          extra delay in ms
//   data-roll                                a glitched card's multiplier spins before it lands on the one already in the text
//   data-chime                               plays the combo sound when it slides in
//   data-sync                                counts data-wait from when the page opened, not from when it scrolls into view
//   .scene                                   its contents wait until the whole scene is on screen
import {sfx} from "./sound.js";
export const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp=x=>Math.max(0,Math.min(1,x));
const finals=new WeakMap();let opened=0;const hold=el=>Math.max(0,(+el.dataset.wait||0)-("sync" in el.dataset?performance.now()-opened:0));
let watcher=null,scenes=null,onScroll=null,run=0;

function countUp(el){
  const end=+el.dataset.count,text=finals.get(el)??el.textContent,dec=(el.dataset.count.split(".")[1]||"").length,len=+el.dataset.len||1200,wait=hold(el),my=run,t0=performance.now()+wait;let last=0;
  const show=v=>el.textContent=v.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec});
  const step=t=>{if(my!==run||!el.isConnected)return;const x=clamp((t-t0)/len);if(x>=1){el.textContent=text;return}
    if(t>=t0){show(end*(1-(1-x)**3));if("tick" in el.dataset&&t-last>75){last=t;sfx.tick(x)}}requestAnimationFrame(step)};
  requestAnimationFrame(step)}
function roll(el){
  const text=finals.get(el)??el.textContent,my=run,t0=performance.now()+hold(el),all=["x0","x0.5","x1","x1.5","x2","x3"];let shown=-1;
  const step=t=>{if(my!==run||!el.isConnected)return;const x=clamp((t-t0)/620);if(x>=1){el.textContent=text;el.classList.add("landed");sfx.rolled(+text.slice(1));return}
    const n=Math.floor(11*(1-(1-x)**1.7));if(t>=t0&&n!==shown){shown=n;el.textContent=all[n*5%6]}requestAnimationFrame(step)};requestAnimationFrame(step)}
function reveal(el){
  if("roll" in el.dataset)roll(el);if("chime" in el.dataset){const my=run;setTimeout(()=>my===run&&el.isConnected&&sfx.combo(),hold(el))}
  if(el.dataset.count!=null)countUp(el);
  if(el.dataset.in!=null){const wait=hold(el);if("sync" in el.dataset)el.style.setProperty("--wait",wait+"ms");el.classList.remove("pre");setTimeout(()=>el.removeAttribute("data-in"),1900+wait)}}
export function still(){run++;watcher?.disconnect();scenes?.disconnect();watcher=scenes=null;if(onScroll){removeEventListener("scroll",onScroll);removeEventListener("resize",onScroll);onScroll=null}}

export function animate(root){
  still();if(calm()||!("IntersectionObserver" in window))return;
  opened=performance.now();const parts=[...root.querySelectorAll("[data-in],[data-count],[data-roll]")],nth=new Map();
  for(const el of parts){
    if(el.dataset.in!=null){const n=nth.get(el.parentNode)||0;nth.set(el.parentNode,n+1);el.style.setProperty("--i",Math.min(n,14));if(el.dataset.wait)el.style.setProperty("--wait",el.dataset.wait+"ms");el.classList.add("pre")}
    if(el.dataset.count!=null){finals.set(el,el.textContent);el.textContent=el.textContent.replace(/[1-9]/g,"0")}
    if("roll" in el.dataset){finals.set(el,el.textContent);el.textContent="x?"}}
  watcher=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){watcher?.unobserve(e.target);reveal(e.target)}}),{rootMargin:"0px 0px -7% 0px"});
  scenes=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){scenes?.unobserve(e.target);e.target.querySelectorAll("[data-in],[data-count],[data-roll]").forEach(reveal);if(scrollY>40)sfx.scene(+e.target.dataset.n||0)}}),{threshold:.4});
  root.querySelectorAll(".scene").forEach(s=>scenes.observe(s));
  parts.filter(p=>!p.closest(".scene")).forEach(p=>watcher.observe(p));

  // --e: 0 to 1 while a scene arrives, --p: 0 to 1 while the next one covers it
  const recap=root.querySelector(".recap"),all=recap?[...recap.querySelectorAll(".scene")]:[],segs=recap?[...recap.querySelectorAll(".segs i")]:[],drift=[...root.querySelectorAll("[data-drift]")];
  if(!recap&&!drift.length)return;let due=false;
  const update=()=>{due=false;const vh=innerHeight;
    if(recap){let top=recap.getBoundingClientRect().top;const end=top+recap.offsetHeight;
      all.forEach((s,i)=>{const e=clamp((vh-top)/vh),p=clamp(-top/s.offsetHeight);s.style.setProperty("--e",e.toFixed(3));s.style.setProperty("--p",i<all.length-1?p.toFixed(3):0);segs[i]?.style.setProperty("--p",clamp(1-(top-vh*.5)/vh).toFixed(3));top+=s.offsetHeight});
      recap.classList.toggle("on",end>vh*.6&&recap.getBoundingClientRect().top<=4)}
    for(const d of drift){const r=d.getBoundingClientRect();d.style.setProperty("--e",clamp((vh-r.top)/(vh+r.height)).toFixed(3))}};
  onScroll=()=>{if(!due){due=true;requestAnimationFrame(update)}};
  addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",onScroll);update()}

export function confetti(){
  if(calm())return;const box=document.createElement("div");box.className="confetti";box.setAttribute("aria-hidden","true");
  const colors=["#2347ff","#ff4d5e","#ffd60a","#00d68f","#ff9be0","#fff"];
  for(let i=0;i<70;i++){const b=document.createElement("i");b.style.cssText=`left:${Math.random()*100}%;background:${colors[i%6]};--x:${Math.random()*160-80}px;--r:${Math.random()*900-450}deg;animation-delay:${Math.random()*.5}s;animation-duration:${1.8+Math.random()*1.4}s;border-radius:${i%3?3:50}px`;box.append(b)}
  document.body.append(box);setTimeout(()=>box.remove(),4000)}
