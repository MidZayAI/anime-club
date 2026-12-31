// Puts any moment of a draft on the page without playing up to it, to look at it or measure it. Used by tools/check.py.
import {DB,loadRest,pageColor} from "/js/core.js";import * as A from "/js/auction.js";import {STAGE,VERSION,auctionRoom,fresh,playing} from "/js/stage.js";import {eventOf,secret} from "/js/events.js";import {game} from "/tools/test/sim.js";
await loadRest();
// phase and cat: where to stop. k: how many have picked. me: whose screen. bids: how many bids are in. after: ms into it. opts: for game().
export function scene({phase="bid",cat=3,k=0,me=0,bids=3,after=0,event,opts={}}={}){
  if(event)for(let i=0;;i++){const seed="e"+Math.random(),e=eventOf({seed,events:"always",solo:opts.solo});if(e.kind===event){opts={...opts,seed,events:"always"};cat=e.cat;break}}
  const n=opts.solo?1:opts.n||3,{st}=game({n,strat:Array(n).fill("smart"),...opts}),order=st.meta.order,end=Object.keys(st.left).length&&9e15;
  if(["pitch","pitched"].includes(phase)){st.lots={};st.left={};if(phase==="pitch")st.genres={}}
  const late=key=>+key[1]>cat,at=key=>+key[1]===cat;
  if(!["vote","done","over"].includes(phase)){for(const o of[st.lots,st.left])for(const key in o)if(late(key))delete o[key];const key="c"+cat,l=st.lots[key];
    if(["event","reveal","bid"].includes(phase)&&l&&!(phase==="event"&&secret(event,opts.solo))){delete l.sold;l.bids=phase==="bid"?l.bids.slice(0,bids):[]}
    for(const x in st.left)if(at(x)){const i=+x.match(/_(\d)/)[1],placed=x.endsWith("p");if(["event","reveal","bid","open"].includes(phase)||(phase==="pick"&&i>=k)||(["place","mystery"].includes(phase)&&(i>k||(i===k&&placed))))delete st.left[x]}
    if(phase==="mystery"||phase==="place"){const p=st.left[`c${cat}_${k}`],ids=A.read(st,9e15).ids;if(p&&phase==="mystery"&&!A.read(st,9e15).dark)p.id=ids.at(-1)}}
  // Bids and picks happen a few seconds apart, so every clock is mid-way
  let now=1e7;const seen=x=>{const g=A.read(st,x);return g.phase===phase&&(g.cat===cat||g.cat<0||phase==="over")};
  if(!["vote","done","over"].includes(phase)){const last=Math.max(0,...[...Object.values(st.genres),...Object.values(st.left),...Object.values(st.lots).flatMap(l=>[l.sold,...l.bids])].filter(Boolean).map(x=>x.at||0));now=last;let i=0;while(!seen(now)&&i++<6000)now+=50;if(!seen(now))throw Error(`never got to ${phase} in round ${cat}`)}
  else now=9e12;
  st.meta={...st.meta,v:VERSION,game:"draft",host:order[0],phase:["vote","done"].includes(phase)?phase:"play"};
  const names=["yMarsss","sgout","JomDom"];st.players=Object.fromEntries(order.map((u,i)=>[u,{uid:u,name:opts.solo?st.meta.mine:st.meta.lists[i],list:opts.solo?st.meta.mine:st.meta.lists[i],online:true}]));
  const app=document.getElementById("app"),timers=[],uid=order[me]??"guest",base=now+after,t0=performance.now();
  const room={code:"TEST"+Math.random(),state:st,uid,solo:!!opts.solo,isHost:()=>false,me:()=>st.players[uid]||null,players:()=>Object.values(st.players),now:()=>base+(window.frozen?0:performance.now()-t0),stamp:()=>Math.round(room.now()),
    put:async m=>{for(const k in m){const path=k.split("/");let o=st;while(path.length>1)o=o[path.shift()]??={};o[path[0]]=m[k]}room.redraw()},gallery(){},redraw(){timers.splice(0).forEach(clearInterval);const page=(st.meta.phase==="play"?playing:auctionRoom)(room,t=>timers.push(t));app.replaceChildren(...[page].flat(9).filter(Boolean))}};
  window.stopScene?.();window.stopScene=()=>timers.splice(0).forEach(clearInterval);document.querySelector(".fx")?.remove();fresh(room.code);room.redraw();pageColor(STAGE);app.classList.remove("enter");scrollTo(0,0);return room}
