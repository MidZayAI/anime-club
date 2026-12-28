// The draft page and the Gallery. The auction is in stage.js, the daily draft in solo.js.
import {DB,block,h,paint,pic,store} from "./core.js";
import {list,slotsFor} from "./market.js";
import {VERSION,auctionRoom,board,fresh,outdated} from "./stage.js";
import {dailyWall,practice,soloHome,soloRoom} from "./solo.js";
import {createRoom,whoBar} from "./room.js";
import {slipIn} from "./frame.js";
import {draftLobby} from "./draftlobby.js";

export function draftHome(go){
  const solo=soloHome(),err=h("p.err",{role:"alert"}),code=h("input",{id:"join-code",maxlength:4,placeholder:"ABCD",autocomplete:"off",class:"letters"});
  const start=()=>createRoom("draft",{v:VERSION}).then(go,()=>err.textContent="Couldn't make a room. Check your connection.");
  return{fill:solo.fill,nodes:[block("yellow",h("div.stack.center",{},whoBar(()=>solo.fill()),h("h1",{"data-in":""},"Build the perfect anime"),h("p.lead",{},"Fill every slot, from soundtrack to story, with shows from your lists. What each one is really good at stays hidden until the end."),
      h("div.row",{style:"margin-top:12px"},solo.play,h("button.go",{onclick:start},"Draft with friends"),h("button",{onclick:()=>practice()},"Practice")),
      h("form.row",{onsubmit:e=>{e.preventDefault();const c=code.value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?go(c):err.textContent="Room codes are 4 letters."}},h("label",{for:"join-code"},"Have a code?"),code,h("button",{},"Join")),err)),
    block("pink",solo.day),
    block("cobalt",h("h2.title",{"data-in":""},"With friends: the auction"),h("div.g3",{},[["Bid","Each round has one auction, for first pick. The winner takes any show, then everyone else picks. Every show has a price. The winner pays that or their bid, whichever is higher. Everyone else pays it or half their own last bid. You can only take what you can afford."],["Gamble","The last show in every round is face down. Anyone can pick it, but it only turns over once it's yours, and you have to keep it."],["Pick a genre","Halfway through, the game reads your picks and offers three genres. Yours gets its own slot, and shows that fit it earn up to 20 points."],["Steal","Everyone has signature shows, and each person's look different. Take a friend's and it's worth more to you than to them."],["Build combos","Shows that belong together multiply each other's points. A card tells you when it would start or grow a combo, and when it would help a rival."],["Spot the variants","Plain cards can turn up silver, gold or prismatic, for a small bonus. Glitched cards are a coin flip: x-1, x0, x0.5, x1.5, x2 or x3, and nobody knows which until the end. x-1 takes points off your total."]].map(([t,d])=>h("div.card-l",{"data-in":"pop"},h("h2",{},t),h("p",{},d))))),
    block("green",h("h2.title",{"data-in":""},"House rules and records"),h("p.lead",{style:"margin-bottom:28px"},"Every daily draft has one house rule. With friends, the host can pick one, draw one or turn them off. Hold the best daily or practice score for each."),solo.rules),
    block("pink",h("h2.title",{"data-in":""},"How you score"),h("div.g3",{},[["10/10","from you adds 4 points to a slot, and 1/10 takes 4 away. Ratings are compared with how you usually rate, so a harsh rater's 7 can count as an 8."],["x1.5","for Animation and Story. Main character/s, Ending and your genre slot are x1.25, the rest x1."],["x2","for four shows from one studio or one year, or eight that fit one genre. Smaller combos start at two from a studio (x1.25), three from a year (x1.5) or five of a genre (x1.15)."],["+4","for a signature show or a shared favorite, and +5 if you stole it. A shared favorite is a show two or more of you love. Silver adds 1, gold 2 and prismatic 3."],["Wild","Great picks count for more and weak ones for less. A 15 counts as 14, a 10 as 7 and a 5 as only 2."],["No cap","Scores can pass 100. With friends, if guests or a third player vote, votes add up to 66.7 more. Tap any card at the end to see how it scored."]].map(([b,t])=>h("div.card-l",{"data-in":"pop"},h("div.score",{style:"font-size:clamp(36px,5vw,52px)"},b),h("p",{},t)))),
      h("p",{style:"margin-top:24px"},h("b",{},"The daily draft "),"scores the same way, without the bidding. You pay each show's price from a much smaller budget."),
      h("p",{style:"margin-top:24px"},h("a.btn",{href:"#gallery"},"See past builds")))]}}

export function draftRoom(room,later){
  const {meta}=room.state;if(meta.solo)return soloRoom(room,later);if(room.solo)return outdated();if(meta.phase!=="lobby"||meta.v!==VERSION)return auctionRoom(room,later);
  const joining=slipIn(room);if(joining)return block("yellow",h("h1",{},"Anime draft"),h("p.lead",{},`Joining as ${joining}…`));
  fresh(room.code);return room.me()?draftLobby(room):auctionRoom(room,later)}

// The first drafts had themes and other slots. The ones made with friends are online, the solo ones only in the browser that made them.
const THEMES={best:"The greatest anime of all time",romance:"The best romance",sad:"The saddest anime ever",hype:"The most hype battle anime",comfy:"The comfiest anime",funny:"The funniest anime",dark:"The darkest anime",fantasy:"The ultimate fantasy epic",scifi:"The best sci-fi",school:"The best school anime",weird:"The weirdest anime"};
const poster=(name,color,picks,meta,extra)=>h("div.poster",{style:paint(color)},h("h3",{style:"font-size:24px;font-weight:800"},name),h("div.grid"+(meta.quick?".quick":""),{},slotsFor(meta).map(([k,label])=>{const p=picks.find(x=>x.slot===k),a=p&&DB.anime[p.id],c=a&&p.ch!=null&&a.ch?.[p.ch];
  return h("figure",{},a?pic(a,{src:c?c[1]:a.c}):h("div.ph"),h("div",{style:"opacity:.85"},label,p?.c!=null&&` $${p.c}`),h("div",{},a?(c?`${c[0]} (${a.t})`:a.t):"Empty"))})),extra);

export function galleryPage(all){
  const newest=l=>l.sort((a,b)=>b.at-a.at),rooms=newest(list(all).filter(g=>g.theme==="auction")).slice(0,60),daily=dailyWall(),old=newest([...list(all),...store.get("club-solo",[]).map(g=>({...g,alone:true}))].filter(g=>THEMES[g.theme]));
  if(!rooms.length&&!old.length&&!daily.length)return block("pink",h("div.stack.center",{},h("h1",{},"Gallery"),h("p.lead",{},"No builds yet. Finish a draft and your anime lands here."),h("a.btn.go",{href:"#draft"},"Start a draft")));
  const parts=[[daily,"Daily drafts","",x=>x],[rooms,"Drafts with friends","",g=>board({name:String(g.name),color:g.color,picks:list(g.picks),genre:g.genre},h("p",{},`${g.title}, by ${g.by}. ${g.final} points${g.won?", winner":""}`))],
    [old,"Older builds","From before the auction and the daily draft.",g=>poster(String(g.name),g.color,list(g.picks),{quick:g.quick},h("p",{},`${THEMES[g.theme]}, ${g.alone?"drafted alone":"by "+g.by}. ${g.final} points${g.won?", winner":""}`))]].filter(p=>p[0].length);
  return parts.map(([l,t,note,show],i)=>block(["pink","cream","green"][i],!i&&h("h1.title",{},"Gallery"),h("h2.title",{},t),note&&h("p.lead",{style:"margin-bottom:24px"},note),h("div.g2.odd",{},l.map(show))))}
