// Test only. Plays the real page by clicking it, and watches for anything broken. window.mode, kept across refreshes:
//   normal, rich (bids nearly everything), low (always gives up), sleep (never answers), mystery (takes the face-down show), script (same choices every time), off
const W=ms=>new Promise(r=>setTimeout(r,ms)),$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],R=n=>Math.floor(Math.random()*n);
const B=t=>$$("#app button,#app a").find(b=>b.innerText.trim().startsWith(t)&&!b.disabled),say=t=>console.error("CHECK "+t),seen=new Set();
const once=t=>{if(!seen.has(t)){seen.add(t);say(t)}};
const T=window.T={W,B,$,$$,log:JSON.parse(sessionStorage.t_log||"[]"),get mode(){return sessionStorage.t_mode||"off"},set mode(m){sessionStorage.t_mode=m},note(x){T.log.push(x);sessionStorage.t_log=JSON.stringify(T.log)},
  async until(f,ms=60000){for(let t=0;t<ms;t+=100){const v=typeof f==="string"?B(f):f();if(v)return v;await W(100)}throw Error("waited too long for "+f)},
  async tap(t){(await T.until(t)).click();await W(300)},
  // Which screen is showing, for screenshots and for noticing a stuck page
  phase(){const h=$("#app h1,#app h2")?.innerText||"";return /(tonight|today)'s house rule/i.test($("#app").innerText)?"rule":$(".nova")?"takeover":$(".bidding")?"bid":$(".pickable")?"pick":$(".unveil")?"mystery":$(".genre")?"genre":$(".mk")?"solo":$(".block-lot")?"place":$(".opts")?($(".card.turned")?"song-answer":"song"):$(".lots")?($(".turn")?"watch":"reveal"):/wins|tie|got them|so close|takes it|first (score|place)|today$|new record|best yet|good try|all done/i.test(h)?"results":/would you watch/i.test(h)?"vote":h.toLowerCase().replace(/[^a-z]+/g,"-").slice(0,24)||"other"},
  state(){return T.phase()+"|"+$("#app").innerText.replace(/\d+s\b/g,"").length+"|"+($(".route .now,.track .now")?.innerText||"")+"|"+($(".purses")?.innerText||"")+"|"+T.log.length}};

setInterval(()=>{const a=$("#app"),h=T.phase();if(!a)return;
  if(Math.max(innerWidth,document.documentElement.scrollWidth)>testWidth+1&&!$(".fx")&&!document.body.classList.contains("quake"))once("too wide: "+h);
  if(/\bundefined\b|\bNaN\b|\[object/.test(a.innerText))once("broken text: "+h);
  // The page hides anything that sticks out, so measure the pieces themselves once they have stopped moving
  if($(".fx")||document.body.classList.contains("quake")||a.classList.contains("enter"))return;
  for(const b of $$("#app button,#app h1,#app h2,.bidding,.purses,.lots,.board,.duo-pic")){if(b.closest(".slots,.cast,.route,.recap,.scene,.shut,.pre,[data-in],.dealt,.in")||b.getAnimations().length)continue;
    const r=b.getBoundingClientRect();if(r.width&&(r.left<-2||r.right>testWidth+2))once("sticks out: "+(b.id||b.className||b.tagName)+" on "+h)}},400);

const caps=[9,14,3,20,7,11,18,5],round=()=>Number($$(".purses>*")[0]?.innerText.match(/(\d) of 8/)?.[1]??$$(".route .done,.route s").length);let key="",cap=0,rnd=0;
async function step(){const mode=T.mode;if(mode==="off"||mode==="sleep")return;const fixed=mode==="script";
  const put=B("Put it in");if(put){put.click();T.note("place");return W(700)}
  if($(".genre:not(:disabled)")&&!$(".genre[aria-pressed=true]")){const a=$$(".genre");a[fixed?0:R(a.length)].click();T.note("genre");return W(800)}
  const p=$$(".pickable");if(p.length){const last=p.find(x=>x.getAttribute("aria-label").startsWith("The mystery show"));(mode==="mystery"&&last||p[fixed?0:R(p.length)]).click();await W(150);
    if(!fixed&&Math.random()<.3){const s=$$(".slots button");s[R(s.length)]?.click();await W(100)}const go=$("#take"),card=$(".pickable[aria-pressed=true]");if(go&&!go.disabled){const pay=go.innerText.match(/\$(\d+)$/)?.[1],on=card?.querySelector(".tag")?.innerText;if(on!=="Pay $"+pay)once(`price on the card is ${on}, on the button $${pay}`);sessionStorage.t_paid=JSON.stringify([...JSON.parse(sessionStorage.t_paid||"[]"),[+card.dataset.pick,+pay]]);go.click()}T.note("pick");return W(800)}
  const b=$("#bid0"),out=$("#pass");if(b&&(!b.disabled||!out.disabled)){const k=$(".route .now")?.innerText;if(k!==key){key=k;rnd=T.log.filter(x=>x==="pick").length;cap=mode==="rich"?60:mode==="low"?0:fixed?(caps[rnd%8]+(sessionStorage["club-uid"]==="a"?0:rnd%2?4:-2)):Math.random()<.15?0:R(27)}
    const now=+$(".now-bid").innerText.slice(1),open=!$(".now-bid.hit");
    if(fixed&&open&&(rnd%2?"b":"a")!==sessionStorage["club-uid"])return;
    if(now<cap&&!b.disabled){const five=$("#bid1");(!fixed&&five&&!five.disabled&&cap-now>6&&Math.random()<.5?five:b).click();T.note("bid")}else{out.click();T.note("out")}return W(300)}
  const mk=$$(".mk:not(:disabled):not(.out)");if(mk.length){(mk.find(x=>x.matches(".galaxy"))||mk[R(mk.length)]).click();await W(150);const g=$("#app .buy:not(:disabled)")||$("#app .go:not(:disabled)");g?.click();T.note("buy");return W(500)}
  const o=$$(".opts button:not(:disabled)");if(o.length){o[R(o.length)].click();T.note("answer");return W(400)}
  const n=B("Next song")||B("See results");if(n){n.click();T.note("next");return W(600)}}
(async()=>{for(;;){await W(350+R(250));try{await step()}catch(e){once("player: "+e.message)}}})();
