// The end of a draft: a showdown one slot at a time, then everyone's finished cards with their scores.
import {DB,block,h,paint} from "./core.js";
import {GLITCH,SLOTS,breakdown,slotName,tenth} from "./auction.js";
import {tally} from "./stage.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";

// Only a game that was just played here gets the showdown. Opening a finished one goes straight to the result.
const ready=new Set(),shows=new Map();
export const arm=key=>ready.add(key);
const f=n=>(n<0?"-":"")+Math.abs(n).toFixed(1),plusMinus=n=>(n<0?"-":"+")+Math.abs(n).toFixed(1),clamp=x=>Math.max(0,Math.min(1,x)),total=l=>tenth(l.reduce((s,n)=>s+n,0));

// When everything happens. Each slot: the cards land, the score counts up, then combos, then glitches, then the totals move.
function schedule(sides){
  let at=300;const solo=sides.length<2,sums=sides.map(()=>0),beats=SLOTS.map(([k,,worth])=>{
    const cards=sides.map((s,i)=>{const row=s.s.rows.find(r=>r.p.slot===k);if(!row)return null;const steps=breakdown(row,slotName(k,s.g.genres[s.u]?.g)),part=kind=>total(steps.filter(x=>x[2]===kind).map(x=>x[1])),before=sums[i];sums[i]=tenth(before+row.points);
      const combo=steps.find(x=>x[2]==="combo"),glitch=steps.find(x=>x[2]==="glitch");return{row,combo,glitch,first:tenth(row.points-part("combo")-part("glitch")),second:tenth(row.points-part("glitch")),last:row.points,before}});
    const combo=cards.some(c=>c?.combo),glitch=cards.some(c=>c?.glitch),spin=combo?1650:1150,settle=glitch?spin+900:combo?1500:1050,top=Math.max(...cards.map(c=>c?.last??-99)),won=!solo&&top>0&&cards.filter(c=>c?.last===top).length===1?cards.findIndex(c=>c?.last===top):-1;
    const b={k,worth,cards,at,spin,settle,won,len:settle+(solo?900:1050)};at+=b.len;return b});
  const lines=Math.max(...sides.map(s=>s.plus.length));beats.push({extra:true,at,before:[...sums],len:900+lines*550+900});return beats}

function duel(o,show){
  const {sides}=o,beats=schedule(sides),end=beats.at(-1).at+beats.at(-1).len,most=Math.max(60,o.best||0,...sides.map(s=>s.final)),said=key=>!show.said.has(key)&&show.said.add(key);
  const bars=sides.map(s=>h("div.race",{style:paint(s.color)},h("span",{},s.who),h("strong",{},"0.0"),h("i",{},h("i")),o.best>0&&h("em",{style:`left:${100*o.best/most}%`},h("span",{},`Best ${f(o.best)}`)))),stage=h("div.ring-side",{"aria-live":"off"});
  const root=block("#14121f",h("div.showdown",{style:`--n:${sides.length}`},h("div.races",{},bars),stage,h("button.skip",{onclick:()=>finish()},"Skip")));
  let cur=null,parts=[],seen=false;
  const finish=()=>{if(show.over)return;show.over=true;root.remove();o.draw()};
  const set=(i,n)=>{const b=bars[i];b.children[1].textContent=f(n);b.children[2].firstChild.style.transform=`scaleX(${clamp(n/most)})`};
  const build=(b,t)=>{const late=`--late:${-Math.round(t)}ms`;
    if(b.extra){parts=sides.map(s=>s.plus.map(([why,n])=>h("p",{},h("span",{},why),h("b",{},plusMinus(n)))));stage.replaceChildren(h("h1.slot-name",{style:late},"Bonuses"),h("div.cards",{},sides.map((s,i)=>h("div.extras",{style:paint(s.color)},h("h3",{},s.who),parts[i]))));return}
    parts=b.cards.map((c,i)=>{const s=sides[i];if(!c)return null;const card=tally(s.g,c.row.p,0),num=card.querySelector("strong"),combo=c.combo&&h("span.chip.combo",{},c.combo[0].replace(/^Combo, /,"")),bug=c.glitch&&h("span.chip.bug",{},"x?"),won=h("span.won",{},`Wins ${slotName(b.k,s.g.genres[s.u]?.g)}`);
      return{card,num,combo,bug,won,box:h("div.corner",{style:`${paint(s.color)};--i:${i};${late}`},card,h("div.chips",{},combo,bug),sides.length>1&&won)}});
    stage.replaceChildren(h("h1.slot-name",{style:late},slotName(b.k,sides.length<2?sides[0].g.genres[sides[0].u]?.g:null),b.worth>1&&h("span",{},`x${b.worth}`)),h("div.cards",{},parts.map(p=>p?.box||h("div.corner"))))};
  const paintAt=(b,t)=>{const n=beats.indexOf(b);
    if(b.extra){sides.forEach((s,i)=>{let sum=b.before[i];s.plus.forEach(([,x],j)=>{const on=t>500+j*550;parts[i][j].classList.toggle("on",on);if(on)sum=tenth(sum+x)});if(t>500+s.plus.length*550)sum=s.final;set(i,sum)});const j=Math.floor((t-500)/550);if(j>=0&&sides.some(s=>s.plus[j])&&said("x"+j))sfx.combo();return}
    if(said("in"+n))sfx.flip(n%4);if(t>450&&t<900)sfx.tick&&Math.floor(t/90)!==show.tick&&(show.tick=Math.floor(t/90),sfx.tick((t-450)/450));
    b.cards.forEach((c,i)=>{const p=parts[i];if(!c)return;
      const combo=c.combo&&t>1150,land=c.glitch&&t>b.spin+650,v=land||(!c.glitch&&(combo||!c.combo)&&t>900)?c.last:combo?c.second:c.first*(1-(1-clamp((t-450)/450))**3);
      p.num.textContent=f(tenth(v));p.num.classList.toggle("minus",v<0);p.combo?.classList.toggle("on",!!combo);if(combo&&said("combo"+n))sfx.combo();
      if(p.bug){const x=clamp((t-b.spin)/650),i=Math.floor(11*(1-(1-x)**1.7)),got=c.row.times.find(y=>y[1]==="glitch")[0];p.bug.classList.toggle("on",t>b.spin-150);p.bug.textContent=land?`Glitch x${got}`:t>b.spin?`x${GLITCH[i*5%6]}`:"x?";
        if(land){p.card.classList.add(got<1?"torn":"lucky");if(said("bug"+n+"-"+i+got))sfx.rolled(got)}}
      const done=clamp((t-b.settle)/350);set(i,tenth(c.before+c.last*done));p.won.classList.toggle("on",b.won===i&&t>b.settle+120)});
    if(b.won>=0&&t>b.settle+120&&said("won"+n))sfx.shine(0)};
  const tick=()=>{if(show.over)return;if(root.isConnected)seen=true;else if(seen)return;
    const t=performance.now()-show.t0;if(t>=end)return finish();
    const b=beats.findLast(x=>t>=x.at);if(b){if(b!==cur){cur=b;build(b,t-b.at)}paintAt(b,t-b.at)}
    requestAnimationFrame(tick)};
  tick();return root}

// How one card got its score, as points won and lost.
function math(side,row){
  const steps=breakdown(row,slotName(row.p.slot,side.g.genres[side.u]?.g)),box=h("dialog.math",{style:paint(side.color),"aria-label":`How ${DB.anime[row.p.id].t} scored`,onclick:e=>{if(e.target===box)box.close()},onclose:()=>box.remove()},
    h("div.math-in",{},tally(side.g,row.p,row.points),h("div",{},h("h2",{},DB.anime[row.p.id].t),h("p",{},`${slotName(row.p.slot,side.g.genres[side.u]?.g)}, $${row.p.c}`),
      h("dl",{},steps.map(([why,n,kind])=>h("div"+(n<0?".less":""),{},h("dt",{},why),h("dd",{},kind==="base"?f(n):plusMinus(n)))),h("div.all",{},h("dt",{},"Score"),h("dd",{},f(row.points)))),h("button.go",{onclick:()=>box.close()},"Close"))));
  document.body.append(box);box.showModal()}

/* sides: one per player {who, name, color, g, u, s: scoreBuild, plus: [[why, points]], final}. best: a line to beat, for solo games.
   draw: shows this page again. cheer: runs once, when the winner is known. head, lead, after, below: the rest of the final page. */
export function finale(o){
  const key=o.key;if(!shows.has(key))shows.set(key,{t0:performance.now(),over:!ready.has(key)||calm(),said:new Set(),quiet:!ready.has(key)});
  const show=shows.get(key);if(!show.over)return duel(o,show);
  if(!show.cheered){show.cheered=true;if(!show.quiet)setTimeout(o.cheer,250)}
  const sides=[...o.sides].sort((a,b)=>b.final-a.final);
  return[block("yellow",h("div.stack",{},h("div.center",{},h("h1",{},o.head),h("p.lead",{},o.lead)),
    sides.map(s=>h("section.result",{style:paint(s.color)},h("div.result-top",{},h("div",{},h("h2",{},s.name),h("p",{},s.s.id.title)),h("div.score.total",{},f(s.final))),
      h("div.spread",{},SLOTS.map(([k])=>{const row=s.s.rows.find(r=>r.p.slot===k),name=slotName(k,s.g.genres[s.u]?.g);return h("div",{},h("span.slot-of",{},name),row?tally(s.g,row.p,row.points,{tag:"button",on:{"aria-label":`${name}: ${DB.anime[row.p.id].t}, ${f(row.points)} points. Show the math`,onclick:()=>math(s,row)}}):h("div.ph"))})),
      h("p.adds",{},h("span",{},h("b",{},f(s.s.slots))," from cards"),s.plus.map(([why,n])=>h("span",{},h("b",{},plusMinus(n)),` ${why}`))))),
    h("p.center.mute",{},"Tap a card to see how it scored."),o.after)),o.below].flat().filter(Boolean)}
