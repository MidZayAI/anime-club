// The end of a draft: one slot for each press, every player's card turns over and its points land on their total, the two big slots last. After that, everyone's finished lineup.
import {DB,block,h,paint} from "./core.js";
import {GLITCH,breakdown,slotName,tenth} from "./auction.js";
import {STAGE,stampOn,tally} from "./stage.js";
import {getScore,sfx} from "./sound.js";
import {cue} from "./openings.js";
import {calm} from "./motion.js";

// Only a game that was just played here gets the big ending. Opening a finished one goes straight to the result.
const ready=new Set(),shows=new Map();
export const arm=key=>ready.add(key);
const f=n=>(n<0?"-":"")+Math.abs(n).toFixed(1),plusMinus=n=>(n<0?"-":"+")+Math.abs(n).toFixed(1),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;

// How long everything takes. In each beat the cards turn over, count up, and get their stamps. Then Double, if it came up: the worst show of whoever has it steps forward and lands twice (TWICE). The votes come last.
const COUNT=300,ROLL=750,LATE=9e8,TWICE=1250;
function schedule(sides){
  const beats=[0,1,2,3,4,5,6,7].map(j=>{const cards=sides.map(s=>s.s.rows[7-j]),bug=cards.some(c=>c?.p.special?.kind==="glitch");return{cards,bug,len:1400+(bug?ROLL:0)}}),plus=Math.max(...sides.map(s=>s.plus.length));
  if(sides.some(s=>s.s.rows.some(r=>r.twice))){beats.push({twice:true,cards:[],len:3400});getScore("open-twice").catch(()=>{})}
  return plus?[...beats,{votes:true,cards:[],len:700+plus*550}]:beats}

// Nothing moves on until someone presses. o.stage: a game with friends, where the host presses for everyone: {n: beats shown, at: when the last one started, now, next: only for the host, host: their name}. Without it, the page keeps count itself.
function reveal(o,show){
  const {sides,stage}=o,beats=schedule(sides),own=show.own??={n:0,at:0},most=Math.max(1,o.best||0,...sides.map(s=>s.final)),said=k=>!show.said.has(k)&&!!show.said.add(k);
  const pos=()=>stage?{n:Math.min(stage.n,beats.length),t:stage.now()-stage.at}:{n:own.n,t:performance.now()-own.at};
  const view=sides.map(s=>{const race=h("div.race",{style:paint(s.color)},h("span",{},s.who),h("strong",{},"0.0"),h("i",{},h("i")),o.best>0&&h("em",{style:`left:${100*o.best/most}%`},h("span",{},`Best ${f(o.best)}`)));
    const cards=[0,1,2,3,4,5,6,7].map(j=>{const row=s.s.rows[7-j];return row?h("div.end-card",{},h("p",{},slotName(row.p.slot),row.big&&h("b",{},"x2")),h("div.take-card",{},tally(s.g,row.p,0),stampOn(row))):h("div.end-card")}),extra=s.plus.map(([why,n])=>h("p.extra",{},h("span",{},why),h("b",{},plusMinus(n))));
    const shut=h("div.end-card.unseen",{},h("p",{}),h("div.take-card",{},h("div.lot.tally.down",{},h("span.art",{},h("span",{},"?")))));
    return{race,cards,extra,shut,box:h("div.end-side",{style:paint(s.color)},h("p.end-making",{},h("b",{},s.who),h("span",{},s.s.title)),h("div.end-stack",{},shut,cards),extra)}});
  const press=()=>{const {n}=pos();if(next.disabled||n>=beats.length)return;next.disabled=true;if(stage)Promise.resolve(stage.next(n+1)).catch(()=>{next.disabled=false});else{own.n++;own.at=performance.now()}};
  const next=!stage||stage.next?h("button.go",{id:"reveal","data-quiet":"",onclick:press},"Reveal"):null;
  const root=block(STAGE,h("div.showdown",{style:`--n:${sides.length}`},h("div.races",{},view.map(v=>v.race)),h("div.end-sides",{},view.map(v=>v.box)),h("div.end-foot",{},next||h("p",{},`${stage.host} reveals the scores`),!stage&&h("button.skip",{onclick:()=>finish()},"Skip"))));root.classList.add("ending");
  let seen=false;const finish=()=>{if(show.over)return;show.over=true;root.remove();o.draw()};
  const on=(e,x=true)=>e?.classList.toggle("on",x);
  const tick=()=>{if(show.over)return;if(root.isConnected)seen=true;else if(seen)return;
    const {n,t}=pos(),cur=beats[n-1];if(n>=beats.length&&t>=cur.len+900)return finish();
    if(next){next.disabled=n>=beats.length||(n>0&&t<cur.len);const say=beats[n]?.votes?"Add the votes":n?"Next":"Reveal";if(next.textContent!==say)next.textContent=say}
    const top=Math.min(n,8)-1,sums=sides.map(()=>0);view.forEach(v=>on(v.shut,!n));
    // Double. b2: which beat it is, two: how long ago it began
    const b2=beats.findIndex(b=>b.twice),two=b2<0||n<=b2?-1:n-1>b2||calm()?LATE:t,now2=n-1===b2&&b2>0;if(b2>0&&now2&&!calm())cue("open-twice","twice"+o.key,()=>pos().t,{hit:TWICE/1000,len:3.6});root.classList.toggle("twice",now2);
    beats.forEach((b,j)=>{const x=j<n-1?LATE:j===n-1?calm()?LATE:t:-1,hear=k=>x<b.len+600&&said(k);if(b.votes||b.twice)return;if(x>=0&&hear("in"+j))sfx.flip(j%4);
      b.cards.forEach((row,i)=>{const e=view[i].cards[j],its=now2&&sides[i].s.rows.findIndex(r=>r.twice),pts=row?row.twice||row.points:0;on(e,j===(now2&&its>=0?7-its:top));if(!row||x<0)return;
        if(row.twice){const boom=two>=TWICE;e.classList.toggle("worst",now2);e.classList.toggle("boom",now2&&boom);on(e.querySelector(".twice"),boom);if(two>=0){e.querySelector("strong").textContent=f(boom?row.points:row.twice);if(boom)sums[i]+=row.twice}}
        const num=e.querySelector("strong"),bug=row.times.find(y=>y[1]==="Glitch"),late=COUNT+(b.bug?ROLL:0),flat=row.plus.reduce((a,[n])=>a+n,0),stamp=late+450,k=ease((x-late)/380),v=(pts-flat)*k+(x>=stamp?flat:0);
        if(j===top&&!now2&&!(row.twice&&two>=0)){num.textContent=bug&&x>COUNT&&x<late?`x${GLITCH[Math.floor(x/70)%GLITCH.length]}`:f(x>stamp?pts:tenth(v));e.querySelectorAll(".fit:not(.twice)").forEach((y,m)=>on(y,x>=stamp+m*250));
          if(bug&&x>=late){e.querySelector(".lot").classList.add(bug[0]<1?"torn":"lucky");if(hear("bug"+i+j))sfx.rolled(bug[0])}if(row.fit&&x>=stamp&&hear("fit"+i+j))row.fit>1?sfx.slam(1):row.fit>0?sfx.combo():sfx.gross();if(row.p.steal&&x>=stamp&&hear("steal"+i+j))sfx.steal()}
        sums[i]+=v});
      if(x>COUNT+(b.bug?ROLL:0)&&hear("sum"+j))sfx.tick(j/8)});
    const votes=cur?.votes?calm()?LATE:t:-1;
    sides.forEach((s,i)=>{let total=votes>=0?s.s.total:tenth(sums[i]);const v=view[i];
      if(votes>=0)s.plus.forEach(([,n],j)=>{const go=votes>300+j*550;on(v.extra[j],go);if(go){total=tenth(total+n);if(votes<LATE&&said("x"+j))sfx.combo()}});
      v.race.children[1].textContent=f(total);v.race.children[2].firstChild.style.transform=`scaleX(${clamp(total/most)})`});
    requestAnimationFrame(tick)};
  tick();return root}

// How one card got its score, as points won and lost.
function math(side,row){
  const steps=breakdown(row,slotName(row.p.slot)),box=h("dialog.math",{style:paint(side.color),"aria-label":`How ${DB.anime[row.p.id].t} scored`,onclick:e=>{if(e.target===box)box.close()},onclose:()=>box.remove()},
    h("div.math-in",{},tally(side.g,row.p,row.points),h("div",{},h("h2",{},DB.anime[row.p.id].t),h("p",{},`${slotName(row.p.slot)}, $${row.p.c}`),
      h("dl",{},steps.map(([why,n,kind])=>h("div"+(n<0?".less":""),{},h("dt",{},why),h("dd",{},kind==="base"?f(n):plusMinus(n)))),h("div.all",{},h("dt",{},"Score"),h("dd",{},f(row.points)))),h("button.go",{onclick:()=>box.close()},"Close"))));
  document.body.append(box);box.showModal()}

/* sides: one per player {who, color, g, u, s: scoreBuild, plus: [[why, points]], final}. best: a line to beat, for solo games.
   draw: shows this page again. cheer: runs once, when the winner is known. head, lead, after, below: the rest of the final page. */
export function finale(o){
  const key=o.key;if(!shows.has(key))shows.set(key,{t0:performance.now(),over:!ready.has(key)||calm(),said:new Set(),quiet:!ready.has(key)});
  const show=shows.get(key),v=o.stage;
  // With friends the room knows how far the reveal is, so coming back in the middle of it gives nothing away.
  // It can also have ended between two redraws, so this is worked out every time.
  if(!show.over||!show.staged){const l=schedule(o.sides),n=v?v.n:show.own?.n||0,t=v?v.now()-v.at:performance.now()-(show.own?.at||0),ended=n>=l.length&&t>=l.at(-1).len+900;
    if(v&&!show.staged){show.staged=true;show.over=show.quiet=ended}else if(ended)show.over=true}
  if(!show.over)return reveal(o,show);
  if(!show.cheered){show.cheered=true;if(!show.quiet)setTimeout(o.cheer,250)}
  const sides=[...o.sides].sort((a,b)=>b.final-a.final);
  return[block(STAGE,h("div.stack",{},h("div.center",{},h("h1",{},o.head),o.lead&&h("p.lead",{},o.lead)),o.after,
    sides.map(s=>h("section.result",{style:paint(s.color)},h("div.result-top",{},h("div",{},h("h2",{},s.who),h("p",{},s.s.title,s.plus.map(([why,n])=>`, ${plusMinus(n)} from ${why}`))),h("div.score.total",{},f(s.final))),
      h("div.spread",{},s.s.rows.map(row=>h("div"+(row.big?".big":""),{},h("span.slot-of",{},slotName(row.p.slot),row.big&&h("b",{},"x2")),h("div.take-card",{},tally(s.g,row.p,row.points,{tag:"button",on:{"aria-label":`${slotName(row.p.slot)}: ${DB.anime[row.p.id].t}, ${f(row.points)} points. Show the math`,onclick:()=>math(s,row)}}),stampOn(row))))))))),o.below].flat().filter(Boolean)}
