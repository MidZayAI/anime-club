// What a group's ratings turn a song into, and everyone's DJ type. No screens here.
import {DB,avg} from "./core.js";

/* Every function here gets songs as mix.js works them out:
   {song, show, info: the round it came up in, like: what its owner thinks of it, love: 0 to 10, c: price} */
const decade=x=>x.show.y&&Math.floor(x.show.y/10)*10;
const hated=x=>x.info?.e==="rust",gem=x=>!!x.song.lb?.some(l=>l==="under"||l==="deep"),big=x=>!!x.info?.e&&!hated(x);

/* What the group's own ratings make of a song, once two of you have rated it.
   anthem: 8.5 or more with nobody under 8. split: 5 or more apart. banned: 3.5 or less. */
export function groupOf(taste,id){
  const l=Object.entries(taste||{}).map(([u,x])=>[u,+x?.[id]||0]).filter(x=>x[1]);if(l.length<2)return null;
  const v=l.map(x=>x[1]),hn=Math.max(...v),ln=Math.min(...v),n=Math.round(avg(v)*10)/10,who=x=>l.filter(y=>y[1]===x).map(y=>y[0]);
  return hn-ln>=5?{k:"split",hn,ln,hi:who(hn),lo:who(ln)}:avg(v)>=8.5&&ln>=8?{k:"anthem",n,by:l.map(x=>x[0])}:avg(v)<=3.5?{k:"banned",n,by:l.map(x=>x[0])}:null}

/* Which intro the ratings give a song (js/ourstage.js), the first that fits. pop: how popular it is outside the group, 0 to 10.
   short: only 10s and a single 9. anthem, split, banned: as above. same: all of you gave it the same number, 4 to 9. ours: 8 or more, but 3 points less out there. fan: a 9 or 10 from one of you, and 6 or less from all the others, at least two. That's more than a split room. */
export function introOf(taste,id,pop){
  const all=DB.people.map(p=>[p.user,+taste?.[p.user]?.[id]||0]),l=all.filter(x=>x[1]),v=l.map(x=>x[1]),full=l.length>1&&l.length===all.length,g=groupOf(taste,id);
  const k=full&&v.filter(x=>x===9).length===1&&v.every(x=>x>8)?"short":full&&v.length>2&&v.filter(x=>x>8).length===1&&v.every(x=>x>8||x<7)?"fan":g?g.k:full&&v[0]>3&&v[0]<10&&v.every(x=>x===v[0])?"same":l.length>1&&avg(v)>=8&&avg(v)-pop>=3?"ours":"";
  return k&&{k,l:["short","split","fan"].includes(k)?l.sort((a,b)=>b[1]-a[1]):l}}

// Everyone's DJ type, from how they spent and what they got. Nobody gets the same one, as long as there are enough.
const DJS=[
  ["The high roller",(l,c)=>c.max>=30?c.max/12:0,(l,c)=>`$${c.max} on one song`],
  ["The bargain hunter",(l,c)=>l.length>2&&c.mean&&c.mean<=10?12/c.mean:0,(l,c)=>`$${c.mean.toFixed(0)} a song on average`],
  ["The headliner",l=>l.filter(big).length*1.1,l=>`${l.filter(big).length} big songs on one bill`],
  ["The crate digger",l=>l.filter(gem).length*1.2,l=>`${l.filter(gem).length} songs nobody talks about enough`],
  ["The villain",l=>l.filter(hated).length*2.4,l=>"Paid real money for a song people hate"],
  ["The thief",(l,c,me)=>l.filter(x=>x.info?.o&&x.info.o!==me.list).length*2.6,(l,c,me)=>`Stole from ${l.find(x=>x.info?.o&&x.info.o!==me.list)?.info.o}`],
  ["The time traveler",l=>new Set(l.map(decade).filter(Boolean)).size>2?1.7:0,l=>`From ${Math.min(...l.map(x=>x.show.y||9999))} to ${Math.max(...l.map(x=>x.show.y||0))}`],
  ["The crowd pleaser",l=>Math.max(0,avg(l.map(x=>x.love))-5)*.7,()=>"Songs almost everyone loves"],
  ["The one with taste",l=>Math.max(0,avg(l.map(x=>x.like??6))-6)*.8,l=>"Bought what they already love"],
  ["The saver",(l,c)=>c.left>45?c.left/26:0,(l,c)=>`Went home with $${c.left}`],
  ["The wildcard",()=>.1,()=>"Nobody knows what the plan was"],["The mystery guest",()=>.05,()=>"Came, saw, bid a little"]];
export function djsOf(all){ // [{uid, me, l, left}]
  const opts=all.flatMap(p=>{const paid=p.l.map(x=>x.c),c={max:Math.max(0,...paid),mean:avg(paid)||0,left:p.left};return DJS.map(([t,f,d],i)=>({uid:p.uid,i,t,v:p.l.length?f(p.l,c,p.me)||0:i===DJS.length-1?.05:0,d:()=>d(p.l,c,p.me)}))}).sort((a,b)=>b.v-a.v),out={},used=new Set();
  for(const o of opts)if(!out[o.uid]&&!used.has(o.i)&&o.v>0){used.add(o.i);out[o.uid]=[o.t,o.d()]}
  for(const p of all)out[p.uid]??=["The wildcard","Nobody knows what the plan was"];return out}
