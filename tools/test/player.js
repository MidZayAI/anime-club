// Test only. Plays the real page by clicking it, and watches for anything broken. window.mode, kept across refreshes:
//   normal, rich (bids nearly everything), low (always gives up), sleep (never answers), mystery (takes the face-down show), script (same choices every time), off
const W=ms=>new Promise(r=>setTimeout(r,ms)),$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],R=n=>Math.floor(Math.random()*n);
const B=t=>$$("#app button,#app a").find(b=>b.innerText.trim().startsWith(t)&&!b.disabled),say=t=>console.error("CHECK "+t),seen=new Set();
const once=t=>{if(!seen.has(t)){seen.add(t);say(t)}};
const T=window.T={W,B,$,$$,log:JSON.parse(sessionStorage.t_log||"[]"),get mode(){return sessionStorage.t_mode||"off"},set mode(m){sessionStorage.t_mode=m},note(x){T.log.push(x);sessionStorage.t_log=JSON.stringify(T.log)},
  async until(f,ms=60000){for(let t=0;t<ms;t+=100){const v=typeof f==="string"?B(f):f();if(v)return v;await W(100)}throw Error("waited too long for "+f)},
  async tap(t){(await T.until(t)).click();await W(300)},
  // Which screen is showing, for screenshots and for noticing a stuck page
  phase(){const h=$("#app h1,#app h2")?.innerText||"";return $(".fx.sig,.fx.big10")?"takeover":$(".how")?"mix-rules":$(".ent")?"mix-enter-"+$(".ent").className.match(/ (?:e|scn)-(\w+)/)[1]:$(".pb.is-sold")?"mix-sold":$(".pb")?"mix-bid":$(".crown")?"mix-crown":$(".tw-splash")?"mix-splash":$(".tw")?"mix-twist"+($(".is-sold")?"-sold":""):$(".arena")?"mix-fight":$(".showdown")?"showdown":$(".pitches button")?"pitch":$(".pitches")?"pitched":$(".event")?"event":$(".placing .casting")?"cast":$(".placing .lineup")?"slots":$(".placing")?"gamble":$(".bidding")?"bid":$(".rivals")?"heist":$(".pickable")?"pick":$(".takes")?"taken":$(".unveil")?"mystery":$(".mk")?"solo":$(".sec")?"seconds":$(".story")?"story-"+$(".story").dataset.kind:$(".q-bonus")?"bonus":$(".opts")?($(".ask.turned")?"song-answer":"song"):$(".lots")?"reveal":/wins|tie|got them|so close|takes it|first (score|place)|today$|new record|best yet|good try|all done/i.test(h)?"results":/would you watch/i.test(h)?"vote":h.toLowerCase().replace(/[^a-z]+/g,"-").slice(0,24)||"other"},
  state(){if($('.pb:not(.is-sold) #mix-cover .sc-spec')||$('.ent .sc-spec'))once('the quality shows before the sale');return T.phase()+"|"+$("#app").innerText.replace(/\d+s\b/g,"").length+"|"+($(".g-round,.track .now")?.innerText||"")+"|"+($(".fts")?.innerText.length||"")+($(".chips")?.innerText||"")+"|"+T.log.length}};

setInterval(()=>{const a=$("#app"),h=T.phase();if(!a)return;
  if(Math.max(innerWidth,document.documentElement.scrollWidth)>testWidth+1&&!$(".fx")&&!document.body.classList.contains("quake"))once("too wide: "+h);
  // Nothing may give away a hidden number or a badge before it's time, and nobody sees prices when they play together
  if($(".lots")&&$$(".chip-p").length>1&&$(".lots .tag"))once("a price shows on the table");if($(".lots")&&/out of 10/.test($(".lots").innerText))once("a hidden score shows on the table");
  // Before the sale only the best show is face up, and a stamp never shows before a show is placed
  const alone=$$(".chip-p").length<2;if($(".at-bid,.at-reveal")&&!alone&&$$(".dg .lots .flip:not(.shut) .lot:not(.down)").length>1)once("a face-down show is face up during the bidding");
  if($(".dg .fit,.placing .fit")&&!$(".takes"))once("a stamp shows too early: "+h);
  if($(".fit")&&$(".dg")&&/fits/i.test($(".chips")?.innerText||""))once("a stamp shows on the players");
  if(/\bundefined\b|\bNaN\b|\[object/.test(a.innerText))once("broken text: "+h+" ("+a.innerText.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object).{0,30}/)[0]+")");
  for(const b of $$("#app .play,.q-hero"))if(b.getBoundingClientRect().width<Math.min(testWidth,700)*.85)once("squashed: "+b.className+" on "+h);
  // The page hides anything that sticks out, so measure the pieces themselves once they have stopped moving
  if($(".fx")||document.body.classList.contains("quake")||a.classList.contains("enter"))return;
  // A round fits the window: nothing scrolls, and the middle never covers the players or the buttons
  const mid=$(".g-mid>*");if(mid&&!$(".placing")&&!mid.getAnimations({subtree:true}).some(x=>x.playState==="running"&&x.effect.getTiming().iterations!==Infinity)){const p=$(".g-mid").getBoundingClientRect(),d=document.documentElement;
    if(d.scrollHeight>innerHeight+1||$(".dg").scrollHeight>$(".dg").clientHeight+1)once("a round scrolls: "+h);for(const e of mid.querySelectorAll(".lot,.pitch,.rival,h1")){const r=e.getBoundingClientRect();if(r.height&&(r.top<p.top-16||r.bottom>p.bottom+16)){once(`${e.className||e.tagName} doesn't fit on ${h}: ${Math.round(r.top-p.top)}, ${Math.round(p.bottom-r.bottom)}`);break}}}
  const pl=$(".placing");if(pl&&pl.scrollHeight>pl.clientHeight+1)once("choosing a slot scrolls");
  for(const b of $$("#app button,#app h1,#app h2,.bidding,.chips,.lots,.lineup,.board,.duo-pic")){if(b.closest(".recap,.scene,.shut,.pre,[data-in],.dealt,.in,.q-in,.in-up,.in-big,.in-side")||b.getAnimations().length)continue;
    if(b.closest(".crash-fx,.takeover"))continue;const r=b.getBoundingClientRect();if(r.width&&(r.left<-2||r.right>testWidth+2))once("sticks out: "+(b.id||b.className||b.tagName)+" on "+h)}},400);

const caps=[9,14,3,20,7,11,18,5];let key="",cap=0,rnd=0;
async function step(){const mode=T.mode;if(mode==="off"||mode==="sleep")return;const fixed=mode==="script";
  const pi=$$("button.pitch:not(:disabled)");if(pi.length){pi[fixed?0:R(pi.length)].click();T.note("pitch");return W(800)}
  if($(".peek")){$(".peek #back").click();return W(300)}if(!fixed&&!$(".placing")&&$(".chip-p")&&Math.random()<.03){$$(".chip-p").at(-1).click();T.note("peek");return W(500)}
  // The full-screen choice: any slot you can use, sometimes changing its mind first. Every one has to be on screen and clickable where it is.
  if($(".placing")){const back=$("#back"),free=()=>$$(".placing .ls.can");if($(".leaving"))return;
    if(back&&!fixed&&Math.random()<.12){back.click();T.note("back");return W(500)}
    if($(".placing .lineup")){await W(700);for(const x of free()){x.scrollIntoView({block:"center"});const r=x.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(hit&&$(".placing")&&!x.contains(hit)&&x.isConnected&&!$("#take")?.contains(hit))once("can't click the slot "+x.id+", covered by "+(hit.id||hit.className||hit.tagName))}
      const now=free();if(!now.length)return;now[fixed?0:R(now.length)].click();await W(120)}
    // Casting: every face is a main character with a name that fits, and one or two of them get the part
    if($(".casting")){await W(400);const l=$$(".placing .star");if(!l.length)return;if(l.some(x=>{const n=x.querySelector("b");return n.scrollWidth>n.clientWidth+1}))once("a character's name is cut off: "+l.map(x=>x.innerText).join(", "));
      if($("#take").disabled||!$(".star[aria-pressed=true]")){l[fixed?0:R(l.length)].click();await W(120);if(!fixed&&Math.random()<.5){$$(".star[aria-pressed=false]")[0]?.click();await W(120)}T.note("cast")}}
    const go=$("#take");if(!go||go.disabled)return;const pay=go.innerText.match(/ (?:for|pay) \$(\d+)$/)?.[1],on=$("#place-card .tag")?.innerText;if(pay){if(on&&on.replace("Pay ","")!=="$"+pay)once(`price on the card is ${on}, on the button $${pay}`);sessionStorage.t_paid=JSON.stringify([...JSON.parse(sessionStorage.t_paid||"[]"),[+sessionStorage.t_pick,+pay]])}
    go.click();go.click();T.note(pay?"pick":"place");return W(800)}
  // The winner of a heist chooses between a steal and the table
  const hs=$("#steal"),ht=$("#table");if(hs&&ht){(mode==="low"||!fixed&&Math.random()<.3?ht:hs).click();T.note("heist");return W(400)}
  const p=$$(".pickable");if(p.length){const last=p.find(x=>x.getAttribute("aria-label").startsWith("The mystery show")),x=mode==="mystery"&&last||p[fixed?0:R(p.length)];sessionStorage.t_pick=x.dataset.pick;x.click();return W(250)}
  const b=$("#bid0"),out=$("#pass");if(b&&(!b.disabled||!out.disabled)){const k=$(".g-round")?.innerText;if(k!==key){key=k;rnd=T.log.filter(x=>x==="pick").length;cap=mode==="rich"?60:mode==="low"?0:fixed?(caps[rnd%8]+(sessionStorage["club-uid"]==="a"?0:rnd%2?4:-2)):Math.random()<.15?0:R(27)}
    const now=+$(".now-bid").innerText.slice(1),open=!$(".now-bid.hit");
    if(fixed&&open&&(rnd%2?"b":"a")!==sessionStorage["club-uid"])return;
    if(now<cap&&!b.disabled){const five=$("#bid1");(!fixed&&five&&!five.disabled&&cap-now>6&&Math.random()<.5?five:b).click();T.note("bid")}else{out.click();T.note("out")}return W(300)}
  const nx=$("#reveal:not(:disabled)");if(nx){nx.click();T.note("reveal");return W(300)}
  const mk=$$(".mk:not(:disabled):not(.out)");if(mk.length){(mk.find(x=>x.matches(".galaxy"))||mk[R(mk.length)]).click();await W(150);const g=$("#app .buy:not(:disabled)")||$("#app .go:not(:disabled)");g?.click();T.note("buy");return W(500)}
  const ps=$$(".pick-set:not(:disabled)");if(ps.length){ps[R(ps.length)].click();T.note("vote");return W(400)}
  // The playlist draft. lazy: bids, but sits out the surprise rounds
  const ok=$(".how-foot .go");if(ok){ok.click();T.note("ready");return W(500)}
  // Surprise rounds. low never pays for anything
  const th=$$(".po-throw"),kp=$(".po-keep");if(kp&&mode!=="lazy"){if(th.length&&mode!=="low"&&Math.random()<.75){th[R(th.length)].click();T.note("throw")}else{kp.click();T.note("keep")}return W(400)}
  const lk=$(".bl-pick~.go");if(lk&&mode!=="lazy"){if(mode!=="low")for(let i=R(4);i>0;i--)$$(".bl-step")[2+R(2)].click();else for(let i=0;i<2;i++)$$(".bl-step")[0].click();if(!lk.disabled)lk.click();T.note("secret");return W(500)}
  const dr=$(".dr-go:not(:disabled)");if(dr&&mode!=="lazy"&&mode!=="low"){if(+dr.innerText.match(/\d+/)[0]<8+R(12)){dr.click();T.note("drop")}return W(300)}
  const fl=$(".fl-go .go");if(fl&&mode!=="lazy"){(Math.random()<.75?fl:$(".fl-keep")).click();T.note("flip");return W(500)}
  const mb=$$(".mix-bid:not(:disabled)");if(mb.length&&mode!=="low"){const now=+($(".pb-price strong")?.innerText||"$0").slice(1);if(now>R(26)||Math.random()<.2){$(".mix-out").click();T.note("out")}else{mb[Math.random()<.04?mb.length-1:R(Math.min(3,mb.length))].click();T.note("bid")}return W(350)}
  const sb=$$(".sec-bid:not(:disabled)");if(sb.length){if(Math.random()<.45){$(".sec-out").click();T.note("out")}else{const tw=$$(".sec-twists button:not(:disabled)");if(tw.length&&Math.random()<.4){tw[R(tw.length)].click();await W(120)}const l=$$(".sec-bid:not(:disabled)");if(l.length){l[R(Math.min(4,l.length))].click();T.note("bid")}}return W(500)}
  const fi=$("#find-show:not(:disabled)");if(fi){if(!fi.value){fi.value=["naruto","bocchi","clannad","shigatsu","one"][R(5)];fi.dispatchEvent(new Event("input",{bubbles:true}));return W(300)}const l=$$(".find-list button");if(l.length){l[R(l.length)].click();T.note("answer")}else{fi.value="a";fi.dispatchEvent(new Event("input",{bubbles:true}))}return W(400)}
  const o=$$(".opts button:not(:disabled):not([aria-pressed=true])");if(o.length){o[R(o.length)].click();T.note("answer");return W(400)}
  const n=B("Next song")||B("See results");if(n){n.click();T.note("next");return W(600)}}
(async()=>{for(;;){await W(350+R(250));try{await step()}catch(e){once("player: "+e.message)}}})();
