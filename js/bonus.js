// What a playlist earns for how it's put together, the secret goals, what a group's ratings turn a song into, and everyone's DJ type. No screens here.
import {DB,avg} from "./core.js";

/* Every function here gets songs as mix.js works them out:
   {song, show, info: the round it came up in, base: what the song itself is worth, like: what its owner thinks of it, love: 0 to 10, c: price} */
export const BONUS_MAX=10,GOAL=3;
const decade=x=>x.show.y&&Math.floor(x.show.y/10)*10;
const most=(l,f)=>{const m={};for(const x of l)for(const k of[f(x)].flat())if(k)m[k]=(m[k]||0)+1;return Object.entries(m).sort((a,b)=>b[1]-a[1])[0]||["",0]};
const hated=x=>x.info?.e==="rust",gem=x=>!!x.song.lb?.some(l=>l==="under"||l==="deep"),big=x=>!!x.info?.e&&!hated(x);
export const needOf=n=>Math.max(3,Math.ceil(n*2/3)); // how many songs make a theme
const top2=l=>new Set(l.slice().sort((a,b)=>b.base-a.base).slice(0,2));

// Every bonus: name, what it asks for, points, whether this playlist has it. fans: for every player with a list, whether they love a song.
export function bonuses(l,n,fans=[]){
  const need=needOf(n),best=top2(l),full=l.length>=Math.min(n,3),nice=x=>x.love>=5&&(x.like==null||x.like>=6),near=f=>l.some((x,i)=>f(x,l[i+1])||l[i+1]&&f(l[i+1],x)),ages=Math.min(4,Math.max(2,Math.round(n*.6)));
  const era=most(l,decade),genre=most(l,x=>(x.show.g||[]).filter(g=>g!=="Award Winning")),artist=most(l,x=>x.song.by),theme=artist[1]>1?`Two by ${artist[0]}`:genre[1]>=need?`${genre[1]} ${genre[0]} songs`:era[1]>=need?`${era[1]} songs from the ${era[0]}s`:"";
  return[
    ["frame","Start and finish","Your two best songs go first and last",2,full&&best.has(l[0])&&best.has(l.at(-1))],
    ["skips","No skips","Every song is well liked",2,l.length>=n&&l.every(nice)],
    ["theme","Theme",theme||`${need} songs of one genre or decade, or 2 by one artist`,2,!!theme],
    ["travel","Time traveler",`Songs from ${ages} decades`,2,new Set(l.map(decade).filter(Boolean)).size>=ages],
    ["deep","Deep cut","A hidden gem right next to a big song",2,near((a,b)=>b&&gem(a)&&big(b))],
    ["all","For everyone",n<5?"A favorite of every player":"Two favorites of every player",2,fans.length>1&&fans.every(f=>l.filter(f).length>1||n<5&&l.some(f))],
    ["redeem","Redemption","A hated song, then one of your best two",3,l.some((x,i)=>hated(x)&&l[i+1]&&best.has(l[i+1]))]
  ].map(([k,t,d,pts,on])=>({k,t,d,pts,on:!!on}))}

/* Secret goals: what it says, whether a song counts, how many you need, and how many have to come up before it's dealt.
   me: {list, uid}. g: a genre, for the goal that needs one. */
const GOALS={
  ten:{say:"A song from a show somebody else gave 10/10",hit:(x,me)=>x.tens.some(u=>u!==me.list),n:1,least:2},
  old:{say:"Two songs from before 2010",hit:x=>x.show.y&&x.show.y<2010,n:2,least:4},
  fresh:{say:"Two songs from 2022 or later",hit:x=>x.show.y>=2022,n:2,least:4},
  genre:{say:g=>`Two ${g==="Sci-Fi"?"sci-fi":g.toLowerCase()} songs`,hit:(x,me,g)=>x.show.g?.includes(g),n:2,least:4},
  hated:{say:"A hated song. Yes, on purpose",hit:hated,n:1,least:1},
  shiny:{say:"A gold, prismatic or glitched song",hit:x=>["gold","prism","glitch"].includes(x.info?.k),n:1,least:2},
  thief:{say:"A song from someone else's signature show",hit:(x,me)=>x.info?.k==="signature"&&x.info.o!==me.list,n:1,least:1},
  main:{say:"A main event song",hit:x=>x.info?.e==="main",n:1,least:1},
  cheap:{say:"Two songs for $3 or less each",hit:x=>x.c>0&&x.c<=3,n:2,money:true},
  rich:{say:"One song for $35 or more",hit:x=>x.c>=35,n:1,money:true},
  gem:{say:"Two hidden gems",hit:gem,n:2,least:4}};
export const goalSays=g=>{const x=GOALS[g?.k];return x?typeof x.say==="function"?x.say(g.g):x.say:""};
export function goalOf(g,l,me){const x=GOALS[g?.k];if(!x)return null;const has=l.filter(y=>x.hit(y,me,g.g)).length;return{has:Math.min(has,x.n),n:x.n,ok:has>=x.n}}
// One for everyone, never the same one twice while there are others left. all: every song that will come up.
const NARROW=["Romance","Sci-Fi","Sports","Horror","Mystery","Supernatural","Slice of Life","Suspense"];
export function dealGoals(players,all,shuffled){
  const used=new Set(),out={},genres=shuffled(NARROW.filter(g=>all.filter(x=>x.show.g?.includes(g)).length>=4));
  for(const p of players){const can=shuffled(Object.keys(GOALS)).filter(k=>GOALS[k].money||(k!=="genre"||genres.length)&&all.filter(x=>GOALS[k].hit(x,p,genres[0])).length>=GOALS[k].least),k=can.find(k=>!used.has(k))||can[0];used.add(k);out[p.uid]=k==="genre"?{k,g:genres[0]}:{k}}
  return out}

/* What the group's own ratings make of a song, once two of you have rated it.
   anthem: 8.5 or more with nobody under 8. split: 5 or more apart. banned: 3.5 or less. */
export function groupOf(taste,id){
  const l=Object.entries(taste||{}).map(([u,x])=>[u,+x?.[id]||0]).filter(x=>x[1]);if(l.length<2)return null;
  const v=l.map(x=>x[1]),hn=Math.max(...v),ln=Math.min(...v),n=Math.round(avg(v)*10)/10,who=x=>l.filter(y=>y[1]===x).map(y=>y[0]);
  return hn-ln>=5?{k:"split",hn,ln,hi:who(hn),lo:who(ln)}:avg(v)>=8.5&&ln>=8?{k:"anthem",n,by:l.map(x=>x[0])}:avg(v)<=3.5?{k:"banned",n,by:l.map(x=>x[0])}:null}

// Everyone's DJ type, from how they spent and what they got. Nobody gets the same one, as long as there are enough.
const DJS=[
  ["The high roller",(l,c)=>c.max>=30?c.max/12:0,(l,c)=>`$${c.max} on one song`],
  ["The bargain hunter",(l,c)=>l.length>2&&c.mean&&c.mean<=10?12/c.mean:0,(l,c)=>`$${c.mean.toFixed(0)} a song on average`],
  ["The headliner",l=>l.filter(big).length*1.1,l=>`${l.filter(big).length} big songs on one bill`],
  ["The crate digger",l=>l.filter(gem).length*1.2,l=>`${l.filter(gem).length} songs nobody talks about enough`],
  ["The villain",l=>l.filter(hated).length*2.4,l=>"Paid real money for a song people hate"],
  ["The thief",(l,c,me)=>l.filter(x=>x.info?.k==="signature"&&x.info.o!==me.list).length*2.6,(l,c,me)=>`Stole from ${l.find(x=>x.info?.k==="signature"&&x.info.o!==me.list)?.info.o}`],
  ["The time traveler",l=>new Set(l.map(decade).filter(Boolean)).size>2?1.7:0,l=>`From ${Math.min(...l.map(x=>x.show.y||9999))} to ${Math.max(...l.map(x=>x.show.y||0))}`],
  ["The crowd pleaser",l=>Math.max(0,avg(l.map(x=>x.love))-5)*.7,()=>"Songs almost everyone loves"],
  ["The one with taste",l=>Math.max(0,avg(l.map(x=>x.like??6))-6)*.8,l=>"Bought what they already love"],
  ["The saver",(l,c)=>c.left>45?c.left/26:0,(l,c)=>`Went home with $${c.left}`],
  ["The wildcard",()=>.1,()=>"Nobody knows what the plan was"],["The mystery guest",()=>.05,()=>"Came, saw, bid a little"]];
export function djsOf(all){ // [{uid, me, l, left}]
  const opts=all.flatMap(p=>{const paid=p.l.map(x=>x.c),c={max:Math.max(0,...paid),mean:avg(paid)||0,left:p.left};return DJS.map(([t,f,d],i)=>({uid:p.uid,i,t,v:p.l.length?f(p.l,c,p.me)||0:i===DJS.length-1?.05:0,d:()=>d(p.l,c,p.me)}))}).sort((a,b)=>b.v-a.v),out={},used=new Set();
  for(const o of opts)if(!out[o.uid]&&!used.has(o.i)&&o.v>0){used.add(o.i);out[o.uid]=[o.t,o.d()]}
  for(const p of all)out[p.uid]??=["The wildcard","Nobody knows what the plan was"];return out}
