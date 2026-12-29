// Typing a show, for Bid on seconds without choices. Every show on the site is in the list, so it never says which ones can come up. Any season counts.
import {DB,h} from "./core.js";
import {flat,title} from "./quiz.js";

let other=null,names=null; // other: names people also use, from data/titles.json (tools/titles.py)
export const loadNames=()=>other??=fetch("data/titles.json"+(window.FILES?.["titles.json"]?"?v="+window.FILES["titles.json"]:"")).then(r=>r.json()).catch(()=>({})).then(t=>{names=index(t);return names});
const words=t=>t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g,"").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
// One row for each show and name: [show, the name, without spaces, its words, first letters]
function index(t){const out=[],seen=new Set();for(const id in DB.anime){const f=DB.anime[id].f;for(const n of[DB.anime[id].t,...(t[id]||[])]){const k=f+flat(n);if(seen.has(k))continue;seen.add(k);const w=words(n);out.push([f,n,flat(n),w,w.map(x=>x[0]).join("")])}}return out}
// The shows that fit best, best first: {f, as: the name that matched, when it isn't the title}
export function find(text,n=6){
  const q=flat(text||"").trim(),qw=words(text||"");if(!names||!qw.length)return[];const best=new Map();
  for(const [f,name,all,w,first] of names){
    let s=all===q?100:all.startsWith(q)?80:q.length>1&&first===q?76:qw.every((x,i)=>w[i]?.startsWith(x))?70:qw.every(x=>w.some(y=>y.startsWith(x)))?60:q.length>2&&all.includes(q)?45:q.length>3&&near(all,q)?30:0;if(!s)continue;
    s+=Math.min(6,Math.log10(1+(DB.anime[f].p||0)))-all.length/60;if(!(best.get(f)?.s>=s))best.set(f,{f,s,as:name===title(f)?"":name})}
  return[...best.values()].sort((a,b)=>b.s-a.s).slice(0,n)}
// One wrong, missing or extra letter near the start still finds it
function near(all,q){for(let i=0;i<q.length;i++){const a=q.slice(0,i),z=q.slice(i+1);if(all.startsWith(a+z)||all.startsWith(a)&&(all.slice(i+1).startsWith(z)&&z.length>1||all.slice(i+1).startsWith(q.slice(i))))return true}return false}

// ui.typed keeps the text through redraws. pick(show) is called once.
export function searchBox(ui,pick,off){
  const list=h("div.find-list",{role:"listbox","aria-label":"Shows"}),input=h("input.find-in",{id:"find-show",type:"text",placeholder:"Type the show",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"done",maxlength:60,value:ui.typed||"","aria-label":"Type the show",disabled:off});
  let at=0,l=[];const mark=()=>[...list.children].forEach((b,i)=>b.setAttribute("aria-selected",String(i===at)));
  const fill=()=>{l=find(input.value);at=0;list.replaceChildren(...l.map(x=>h("button",{type:"button",role:"option",onclick:()=>pick(x.f)},h("img",{src:DB.anime[x.f].c,alt:""}),h("span",{},title(x.f),x.as&&h("small",{},x.as)))));mark()};
  input.oninput=()=>{ui.typed=input.value;fill()};
  input.onkeydown=e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();at=Math.max(0,Math.min(l.length-1,at+(e.key==="ArrowDown"?1:-1)));mark()}else if(e.key==="Enter"){e.preventDefault();if(l[at])pick(l[at].f)}};
  loadNames().then(()=>input.value&&fill());if(input.value)fill();
  const box=h("div.find",{},input,list);box.open=()=>{if(!input.disabled)return;input.disabled=false;if(matchMedia("(hover:hover)").matches)input.focus({preventScroll:true})};return box}
