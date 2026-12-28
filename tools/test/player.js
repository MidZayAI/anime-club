// Test only. Plays the real page by clicking it, and watches for anything broken. window.mode, kept across refreshes:
//   normal, rich (bids nearly everything), low (always gives up), sleep (never answers), mystery (takes the face-down show), script (same choices every time), off
const W=ms=>new Promise(r=>setTimeout(r,ms)),$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],R=n=>Math.floor(Math.random()*n);
const B=t=>$$("#app button,#app a").find(b=>b.innerText.trim().startsWith(t)&&!b.disabled),say=t=>console.error("CHECK "+t),seen=new Set();
const once=t=>{if(!seen.has(t)){seen.add(t);say(t)}};
const T=window.T={W,B,$,$$,log:JSON.parse(sessionStorage.t_log||"[]"),get mode(){return sessionStorage.t_mode||"off"},set mode(m){sessionStorage.t_mode=m},note(x){T.log.push(x);sessionStorage.t_log=JSON.stringify(T.log)},
  async until(f,ms=60000){for(let t=0;t<ms;t+=100){const v=typeof f==="string"?B(f):f();if(v)return v;await W(100)}throw Error("waited too long for "+f)},
  async tap(t){(await T.until(t)).click();await W(300)},
  // Which screen is showing, for screenshots and for noticing a stuck page
  phase(){const h=$("#app h1,#app h2")?.innerText||"";return /(tonight|today)'s house rule/i.test($("#app").innerText)?"rule":$(".nova")?"takeover":$(".ent")?"mix-enter-"+$(".ent").className.match(/e-(\w+)/)[1]:$(".mix-price")?($(".crack")?"mix-sold":"mix-bid"+($(".pl").className.match(/look\.?(?: )(\w+)|pl-(?!hero)(\w+)/)||[]).slice(1).filter(Boolean).map(x=>"-"+x).join("")):$(".mix-open")?"mix-reveal"+($(".pl").className.match(/out-(?!plain)\w+/)?.[0].slice(3)||""):$(".pl-cols")?"mix-order":$(".pl-turn")?"mix-show":$(".rate-sets")?"mix-rate":$(".pl-mid")?"mix-hall":$(".showdown")?"showdown":$(".placing .tile")?"slots":$(".placing")?"gamble":$(".bidding")?"bid":$(".pickable")?"pick":$(".unveil")?"mystery":$(".genre")?"genre":$(".mk")?"solo":$(".block-lot")?"place":$(".sec")?"seconds":$(".story")?"story-"+$(".story").dataset.kind:$(".q-bonus")?"bonus":$(".opts")?($(".ask.turned")?"song-answer":"song"):$(".lots")?($(".turn")?"watch":"reveal"):/wins|tie|got them|so close|takes it|first (score|place)|today$|new record|best yet|good try|all done/i.test(h)?"results":/would you watch/i.test(h)?"vote":h.toLowerCase().replace(/[^a-z]+/g,"-").slice(0,24)||"other"},
  state(){return T.phase()+"|"+$("#app").innerText.replace(/\d+s\b/g,"").length+"|"+($(".route .now,.track .now")?.innerText||"")+"|"+($(".purses")?.innerText||"")+"|"+T.log.length}};

setInterval(()=>{const a=$("#app"),h=T.phase();if(!a)return;
  if(Math.max(innerWidth,document.documentElement.scrollWidth)>testWidth+1&&!$(".fx")&&!document.body.classList.contains("quake"))once("too wide: "+h);
  if(/\bundefined\b|\bNaN\b|\[object/.test(a.innerText))once("broken text: "+h);
  for(const b of $$("#app .play,.q-hero"))if(b.getBoundingClientRect().width<Math.min(testWidth,700)*.85)once("squashed: "+b.className+" on "+h);
  // The page hides anything that sticks out, so measure the pieces themselves once they have stopped moving
  if($(".fx")||document.body.classList.contains("quake")||a.classList.contains("enter"))return;
  for(const b of $$("#app button,#app h1,#app h2,.bidding,.purses,.lots,.board,.duo-pic")){if(b.closest(".cast,.route,.recap,.scene,.shut,.pre,[data-in],.dealt,.in,.q-in,.in-up,.in-big,.in-side")||b.getAnimations().length)continue;
    const r=b.getBoundingClientRect();if(r.width&&(r.left<-2||r.right>testWidth+2))once("sticks out: "+(b.id||b.className||b.tagName)+" on "+h)}},400);

const caps=[9,14,3,20,7,11,18,5],round=()=>Number($$(".purses>*")[0]?.innerText.match(/(\d) of 8/)?.[1]??$$(".route .done,.route s").length);let key="",cap=0,rnd=0;
async function step(){const mode=T.mode;if(mode==="off"||mode==="sleep")return;const fixed=mode==="script";
  if($(".genre:not(:disabled)")&&!$(".genre[aria-pressed=true]")){const a=$$(".genre");a[fixed?0:R(a.length)].click();T.note("genre");return W(800)}
  // The full-screen choice: any open slot, sometimes changing its mind first. Every slot has to be on screen and clickable where it is.
  if($(".placing")){const tiles=$$("button.tile"),back=$("#back");if($(".leaving"))return;
    if(back&&!fixed&&Math.random()<.12){back.click();T.note("back");return W(500)}
    if(tiles.length){await W(700);for(const x of $$("button.tile")){x.scrollIntoView({block:"center"});const r=x.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(hit&&$(".placing")&&!x.contains(hit)&&x.isConnected&&!$("#take")?.contains(hit))once("can't click the slot "+x.id+", covered by "+(hit.id||hit.className||hit.tagName))}
      const now=$$("button.tile");if(!now.length)return;(fixed?now.find(x=>x.querySelector(".here"))||now[0]:now[R(now.length)]).click();await W(120)}
    const go=$("#take");if(!go||go.disabled)return;const pay=go.innerText.match(/ for \$(\d+)$/)?.[1],on=$("#place-card .tag")?.innerText;if(pay){if(on!=="Pay $"+pay)once(`price on the card is ${on}, on the button $${pay}`);sessionStorage.t_paid=JSON.stringify([...JSON.parse(sessionStorage.t_paid||"[]"),[+sessionStorage.t_pick,+pay]])}
    go.click();go.click();T.note(pay?"pick":"place");return W(800)}
  const p=$$(".pickable");if(p.length){const last=p.find(x=>x.getAttribute("aria-label").startsWith("The mystery show")),x=mode==="mystery"&&last||p[fixed?0:R(p.length)];sessionStorage.t_pick=x.dataset.pick;x.click();return W(250)}
  const b=$("#bid0"),out=$("#pass");if(b&&(!b.disabled||!out.disabled)){const k=$(".route .now")?.innerText;if(k!==key){key=k;rnd=T.log.filter(x=>x==="pick").length;cap=mode==="rich"?60:mode==="low"?0:fixed?(caps[rnd%8]+(sessionStorage["club-uid"]==="a"?0:rnd%2?4:-2)):Math.random()<.15?0:R(27)}
    const now=+$(".now-bid").innerText.slice(1),open=!$(".now-bid.hit");
    if(fixed&&open&&(rnd%2?"b":"a")!==sessionStorage["club-uid"])return;
    if(now<cap&&!b.disabled){const five=$("#bid1");(!fixed&&five&&!five.disabled&&cap-now>6&&Math.random()<.5?five:b).click();T.note("bid")}else{out.click();T.note("out")}return W(300)}
  const mk=$$(".mk:not(:disabled):not(.out)");if(mk.length){(mk.find(x=>x.matches(".galaxy"))||mk[R(mk.length)]).click();await W(150);const g=$("#app .buy:not(:disabled)")||$("#app .go:not(:disabled)");g?.click();T.note("buy");return W(500)}
  // Move a few songs around, then lock it in. Now and then rate a song while it plays.
  if($(".pl-order")&&B("Lock it in")){if(T.log.filter(x=>x==="move").length<3){const m=$$(".pl-order :is(.up,.down):not(:disabled)");if(m.length){m[R(m.length)].click();T.note("move");return W(300)}}B("Lock it in").click();T.note("order");return W(500)}
  if($(".rate-sets")){const set=$$(".rate-set").find(x=>x.querySelector(".nums button:not(:disabled)")&&!x.querySelector(".nums [aria-pressed=true]"));if(set){set.querySelectorAll(".nums button")[R(10)].click();return W(300)}const p=$$(".pick-best:not(:disabled)");if(p.length&&!$(".pick-best[aria-pressed=true]")){p[R(p.length)].click();return W(300)}const g=B("Lock it in");if(g){g.click();T.note("rate");return W(500)}}
  if($(".pl-rate")&&!$(".pl-rate [aria-pressed=true]")&&Math.random()<.3){$$(".pl-rate button")[R(10)].click();T.note("song");return W(300)}
  const mb=$$(".mix-bid:not(:disabled)");if(mb.length&&mode!=="low"){const now=+($(".mix-price strong")?.innerText||"$0").slice(1);if(now>R(26)||Math.random()<.2){$(".mix-out").click();T.note("out")}else{mb[Math.random()<.04?mb.length-1:R(Math.min(3,mb.length))].click();T.note("bid")}return W(350)}
  const sb=$$(".sec-bid:not(:disabled)");if(sb.length){if(Math.random()<.45){$(".sec-out").click();T.note("out")}else{sb[R(sb.length)].click();T.note("bid")}return W(500)}
  const o=$$(".opts button:not(:disabled):not([aria-pressed=true])");if(o.length){o[R(o.length)].click();T.note("answer");return W(400)}
  const n=B("Next song")||B("See results");if(n){n.click();T.note("next");return W(600)}}
(async()=>{for(;;){await W(350+R(250));try{await step()}catch(e){once("player: "+e.message)}}})();
