// Which drawn scene suits a song (scenes.js, stories.js). No screens here.
import {DB} from "./core.js";

/* The anime we drew, and their moments: a key for its scenes, what kind it is, what happens, and the kind of song that suits it (hype, somber, romantic, eerie, playful, epic, dreamy: md in data/songs.json). */
export const IDEAS={
  romance:["Summer romance",[["meet","chill","First meeting",[0,-.4,1,-.5,.5,0,.4]],["fireworks","chill","Fireworks night",[-.2,.1,.8,-.2,0,.4,.9]],["confess","sad","The confession",[0,.3,1.2,-.3,-.3,.2,.3]],["station","hype","Running to the station",[.5,.2,1.1,-.6,0,.5,.1]]]],
  tournament:["Tournament arc",[["training","chill","Training montage",[1,-.6,0,-.2,.3,.3,0]],["walkout","hype","Walking out",[.6,-.2,-.3,.3,0,1,0]],["lose","sad","Losing badly",[0,1,-.2,.2,-.6,.5,0]],["final","hype","The final fight",[1,0,-.2,.2,-.5,1.2,0]]]],
  end:["End of the world",[["before","chill","The last normal day",[-.5,.3,0,-.4,.4,-.4,.8]],["falls","hype","Everything falls",[.4,.2,-.3,.9,-.5,1,0]],["sacrifice","sad","A hero's sacrifice",[0,1,.1,.1,-.6,1,0]],["hope","chill","One last hope",[.1,.4,.3,-.6,0,.8,.5]]]],
  world:["Another world",[["wake","sad","Waking up there",[-.4,-.1,0,.5,0,.3,1]],["party","hype","The party sets out",[.4,-.7,0,-.5,.7,.7,0]],["camp","chill","A night by the campfire",[-.9,.5,.2,-.2,.1,-.2,.8]],["boss","hype","The boss battle",[1,-.1,-.3,.7,-.4,.9,0]]]],
  club:["After-school club",[["goof","chill","Goofing around",[.2,-.6,0,0,1.3,0,0]],["festival","hype","The culture festival",[.7,-.4,.4,-.5,.7,.1,.1]],["argue","sad","A big argument",[.5,.8,.2,.2,-.7,0,-.3]],["walk","chill","The walk home",[-.6,.4,.4,-.3,.2,-.2,.7]]]],
  haunted:["Haunted town",[["wrong","chill","Something's wrong",[-.5,.1,-.3,1.3,-.2,0,.3]],["chase","hype","The chase",[1,0,-.3,1,-.3,.1,-.2]],["truth","sad","The truth comes out",[0,.8,-.1,.8,-.4,.4,0]],["last","chill","The last night",[-.1,.6,0,.7,-.3,.6,.4]]]],
  space:["Space crew",[["liftoff","hype","Liftoff",[.8,-.4,0,-.4,0,.9,.1]],["drift","chill","Drifting through space",[-.7,.2,0,.2,0,0,1.2]],["ambush","hype","Ambush",[.9,-.3,-.4,.7,-.2,.6,-.2]],["message","sad","A message from home",[-.6,.8,.5,-.4,-.1,.1,.5]]]],
  goodbye:["Last goodbye",[["happy","chill","Happy days",[-.1,-.3,.5,-.6,.7,-.3,.2]],["news","sad","The bad news",[-.4,1,-.1,.5,-.6,.1,0]],["promise","hype","The promise",[0,.5,.7,-.2,-.4,.6,.1]],["farewell","sad","The farewell",[-.5,1.2,.3,-.3,-.4,.1,.6]]]],
  band:["Band on the rise",[["rehearse","chill","The first rehearsal",[.5,-.3,.1,-.3,.7,-.3,0]],["empty","sad","Playing to nobody",[.2,.7,.1,0,-.2,-.3,.3]],["breakup","sad","The band breaks up",[.5,.9,0,.4,-.6,.1,-.2]],["stage","hype","The big stage",[1,-.2,.1,-.2,.2,.8,.1]]]]};
// Where a song ranks among all of them for some wishes, 0 to 10. So every place has equally many songs that fit it.
let from=null,ranks=new Map();
function rankOf(key,wants,song){
  if(from!==DB.songs){from=DB.songs;ranks=new Map()}
  let rank=ranks.get(key);if(!rank){const v=DB.songs.map(s=>[s,wants.reduce((n,w,j)=>n+w*(s.md?.[j]??40),0)]).sort((a,b)=>a[1]-b[1]);ranks.set(key,rank=new Map(v.map(([s],n)=>[s,10*n/(v.length-1)])))}
  return rank.get(song)??5}
// The anime and the moment that suit a song best. n picks among the best few, so a song doesn't always get the same one.
export function momentFor(song,n=0){
  const all=Object.entries(IDEAS).flatMap(([idea,[,ms]])=>ms.map(([slot,,,wants])=>({idea,slot,v:rankOf(idea+slot,wants,song)}))).sort((a,b)=>b.v-a.v);return all[n%3]}
