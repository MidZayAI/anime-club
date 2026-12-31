// Before a film (lightsOut in playlist.js) the page seems to crash: a hit, a moment of nothing wrong, and then it tears apart. It works on copies of the page, so the real one stays as it is underneath.
import {h} from "./core.js";
import {calm} from "./motion.js";

export const HITS=[[0,.2],[.46,1.24]],STEP=.045; // when it's broken, in seconds. The song (jam in clips.js) and the noise (lights in tools/filmscore.py) use the same times
const rnd=n=>{const x=Math.sin(n*91.7+13.1)*43758.5453;return x-Math.floor(x)},span=(n,a,b)=>a+(b-a)*rnd(n);
// How broken it is at t, 0 to 1.3
const force=t=>t<0?0:t<HITS[0][1]?1.1-2*t:t>=HITS[1][0]&&t<HITS[1][1]?.55+.75*((t-HITS[1][0])/(HITS[1][1]-HITS[1][0]))**1.4:0;
// The names (ids) stay, for the looks: the real page comes first, so that is what everything else finds
export function copy(){const b=getComputedStyle(document.body),w=h("div.gl-page",{style:`width:${document.documentElement.clientWidth}px;top:${-scrollY}px;background:${b.backgroundColor};color:${b.color}`});for(const e of document.querySelectorAll("body>header,body>main"))w.append(e.cloneNode(true));return w}
// Moves a thing on a copy. The page keeps its own transforms
export const move=(p,x,y,r)=>{p.e.style.translate=`${x}px ${y}px`;p.e.style.rotate=r+"rad"};
/* since(): seconds since it began. Call it a little before that, less than 0: the copies take a moment. Everyone sees the same, because every step depends only on the time. */
export function glitch(since){
  if(calm()||since()>HITS[1][1])return()=>{};
  const red=h("div.gl-tint.r",{},copy(),h("i")),cyan=h("div.gl-tint.c",{},copy(),h("i")),cuts=Array.from({length:3},()=>h("div.gl-cut",{},copy())),snow=h("canvas.gl-snow",{width:192,height:108}),pic=h("div.gl-pic",{},red,cyan,...cuts),box=h("div.crash-fx",{"aria-hidden":"true",inert:true},pic,snow);
  document.body.append(box);for(const a of box.getAnimations({subtree:true}))try{a.finish()}catch{a.pause()} // copies would play their entrances again
  const g=snow.getContext("2d"),px=g.createImageData(192,108);let last=-1,gone=false;
  const frame=()=>{if(gone)return;const t=since();if(t>=HITS[1][1])return stop();requestAnimationFrame(frame);const k=Math.floor(t/STEP);if(k===last)return;last=k;const e=force(t),W=innerWidth,H=innerHeight;box.style.opacity=e?1:.001;if(!e)return;
    const first=[0,10,22].includes(k),jump=k%5===0||e>1.1,x=span(k,-1,1)*W*.05*e,y=jump?span(k+40,-1,1)*H*.09*e:0,roll=t>1.02?((t-1.02)*2.6%1)*H:0; // near the end the picture rolls, like an old tv that lost its signal
    pic.style.transform=`translate(${x}px,${y+roll}px) scale(${1+.09*e*rnd(k+3)}) skewX(${span(k+7,-9,9)*e*(jump?1:.25)}deg)`;pic.style.filter=first?"invert(1) contrast(1.5)":e>.9?"contrast(1.35) saturate(1.8)":"none";
    const s=span(k+11,.4,1)*W*.032*e;red.style.transform=`translate(${-s}px,${s*.18}px)`;cyan.style.transform=`translate(${s}px,${-s*.18}px)`;
    cuts.forEach((c,i)=>{const n=k*7+i*31,a=span(n,0,92),b=span(n+1,3,10+18*e),on=rnd(n+2)<.65+.35*e;c.style.visibility=on?"visible":"hidden";if(!on)return;c.style.clipPath=`inset(${a}% -60% ${Math.max(0,100-a-b)}% -60%)`;c.style.transform=`translateX(${span(n+3,-1,1)*W*.34*e}px)`;c.style.filter=rnd(n+4)<.3?`hue-rotate(${span(n+5,60,300)}deg) saturate(3)`:rnd(n+4)>.88?"invert(1)":"none"});
    // static, and blocks of dead picture
    const d=px.data;let r=(k+1)*7919|0;for(let i=0;i<d.length;i+=4){r=r*1103515245+12345&0x7fffffff;const v=r>>16&255,row=(i>>2)/192|0,band=rnd((row/6|0)+k*5)<.3*e;d[i]=d[i+1]=d[i+2]=v;d[i+3]=v>(band?90:200)?(band?235:90):0}g.putImageData(px,0,0);
    for(let i=0;i<4+9*e;i++){const n=k*13+i*17;g.fillStyle=["#ff0050","#00fff0","#ffffff","#000000","#000000","#2b00ff"][Math.floor(rnd(n)*6)];g.fillRect(Math.floor(rnd(n+1)*192/8)*8-16,Math.floor(rnd(n+2)*108/3)*3,8*Math.ceil(rnd(n+3)*(3+7*e)),Math.ceil(rnd(n+4)*(1+4*e)))}};
  const stop=()=>{gone=true;box.remove()};frame();setTimeout(()=>gone||navigator.vibrate?.([200,260,60,40,60,40,90,30,120,20,260]),Math.max(0,-since()*1000));return stop}
