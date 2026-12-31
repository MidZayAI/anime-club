// The table while something is being sold, in both drafts: two players pulling at the page (the tug of war), "Going once, going twice", all in, and the sale.
// All of it follows from the bids and the time alone, so every screen shows the same and a refresh lands in the middle of it. The back canvas is behind everything, the front one is behind the bid buttons.
import {h} from "./core.js";
import {sfx} from "./sound.js";
import {calm} from "./motion.js";
import {beatsNow} from "./beats.js";
import {beat,muffle,where} from "./clips.js";

const {PI,sin,cos,abs,min,max,floor,exp,hypot,atan2}=Math,TAU=PI*2,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,part=(x,a,b)=>clamp((x-a)/(b-a)),soft=x=>x*x*(3-2*x),out3=x=>1-(1-x)**3;
const rnd=n=>{const x=sin(n*127.1+311.7)*43758.5453;return x-floor(x)},rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),shade=(c,k,a=1)=>`rgba(${rgb(c).map(x=>Math.round(k<=1?x*k:x+(255-x)*(k-1))).join()},${a})`;

// ---- the rules
export const WAR=4,WAR3=6,ALLIN=20,BOOM=520; // bids in a row between the same two before it's a tug of war, or between the same three. The least an all in has to be, and when it lands
/* bids: [{u, c, at, all}]. Two players who keep bidding against each other fight over the page. A third who bids breaks in and takes a piece of it. Three who take turns from the start split it at once.
   Each step: to, where the point stands after that bid, [0,0] in the middle of the page. A bid shoves it away from whoever made it: left, right and third are the sides. joined: when the third came in */
export function warOf(bids){
  let w=null;const turns=(i,n,k)=>{if(i<n-1)return null;const l=bids.slice(i-n+1,i+1).map(b=>b.u),who=[...new Set(l)];return who.length===k&&who.every(u=>l.filter(x=>x===u).length>=2)&&l.every((u,j)=>!j||l[j-1]!==u)?who:null};
  bids.forEach((b,i)=>{const raise=max(1,b.c-(bids[i-1]?.c||0)),push=.08+.17*min(1,raise/10)+.05*min(1,b.c/50),add=(from,to)=>w.steps.push({...b,push,from,to});
    if(w&&[w.left,w.right,w.third].includes(b.u)){const[x,y]=w.steps.at(-1).to,k=b.u===w.left?[1,.35]:b.u===w.right?[-1,.35]:[0,-1];return add([x,y],[clamp(x+k[0]*push,-.27,.27),w.third?clamp(y+k[1]*push,-.24,.2):0])}
    if(w&&!w.third){const from=w.steps.at(-1).to;w.third=b.u;w.joined=b.at;return add(from,[from[0]*.4,0])}
    w=null;const two=turns(i,WAR,2),three=two?null:turns(i,WAR3,3),who=two||three;if(who){w={left:who[0],right:who[1],third:who[2]||null,joined:who[2]?b.at:0,since:b.at,steps:[]};add([0,0],[0,0])}});
  return w}
// 0: nothing yet, 1: going once, 2: going twice. Never in the first moments after a bid
export const callOf=(left,len)=>{const from=min(3000,len*.6);return left>=from||left<=0?0:left>from/2?1:2};
const callTimes=(ends,len)=>{const from=min(3000,len*.6);return[ends-from,ends-from/2]};

// ---- the beat of the song that's playing. data/beats.json: {song: [seconds from beat to beat, where the first one is]}. A song without one moves the light with how hard it hits
export function pulse(){const w=where();if(!w)return 0;const b=beatsNow()[w.id];if(!b)return .8*beat();const p=(w.at-b[1])/b[0],k=p-floor(p);return k>.93?(k-.93)/.07:exp(-3*k)}

// ---- the two layers. They stay the same through every redraw
const back=document.createElement("canvas"),front=document.createElement("canvas");back.className="tt-back";front.className="tt-front";for(const c of[back,front])c.setAttribute("aria-hidden","true");
let cur=null,running=false,zips=[],heard=new Set();
/* o: {key, bids, colors: {uid: color}, now(), next: ms after a bid, ends, out: who gave up, alone: nobody can answer the last bid, sold: {at, u, kind} or null, card, price, row(uid): how to find them on the page, glow: whether a song is playing}
   kind: steal, fair, dear, over, see saleOf in mix.js */
export function table(o){if(cur?.key!==o.key){heard=new Set();zips=[]}cur=o;o.war=warOf(o.bids);o.cues=cuesOf(o);if(!running){running=true;requestAnimationFrame(loop)}return[back,front]}
export const glow=()=>h("i.tt-glow",{"aria-hidden":"true"});
// The card that gets snatched leaves a streak behind it
export function zip(a,b,color){if(!calm())zips.push({a,b,color,at:performance.now()+90})}
export const FREEZE=500,SNATCH=1100,CRACK=380; // big price: how long everything holds before the hammer. steal: when the card goes. overpaid: when the price breaks

export const shown=()=>cur&&{war:cur.war&&{left:cur.war.left,right:cur.war.right,third:cur.war.third,to:cur.war.steps.at(-1).to,n:cur.war.steps.length},call:cur.sold?0:callOf(cur.ends-cur.now(),cur.next),kind:cur.sold?.kind||"",heard:[...heard].map(k=>k.slice(cur.key.length))}; // for tests
const lateBid=(o,i)=>{const p=o.bids[i-1];return p?callOf(p.at+o.next-o.bids[i].at,o.next):0};
// The heartbeat after an all in, faster and faster until the hammer
const beatsTo=(o,at)=>{const l=[],ends=o.alone?at+2300:o.ends;if(!(ends<1/0))return l;let t=ends-120,gap=330;while(t>at+BOOM+(o.alone?300:900)){l.unshift(t);t-=gap;gap+=70}return l};
function cuesOf(o){
  const l=[],n=o.bids.length,top=o.bids.at(-1),add=(at,key,f)=>l.push({at,key:o.key+key,f});
  if(top){const k=n-1,s=o.war?.steps.at(-1);if(lateBid(o,k))add(top.at,"smash"+k,()=>sfx.table("smash"));if(top.all){add(top.at,"all"+k,()=>{sfx.table("all");o.glow?.()&&muffle(BOOM/1000)});if(!o.sold)beatsTo(o,top.at).forEach((t,i)=>add(t,"heart"+k+"-"+i,()=>sfx.table("heart",{hard:o.alone?.4+.2*i:1-(o.ends-t)/o.next})))}if(s)add(top.at,"war"+k,()=>sfx.table(o.war.joined===top.at&&o.war.steps.length>1?"break":o.war.steps.length===1?"split":"shove",{hard:s.push*3.3,side:s.u===o.war.left?1:s.u===o.war.right?-1:0}));
    if(!o.sold)callTimes(o.ends,o.next).forEach((t,i)=>add(t,"call"+k+i,()=>sfx.table(i?"twice":"once")))}
  if(o.sold){const k=o.sold.kind;add(o.sold.at+(k==="dear"?FREEZE:0),"sold",()=>sfx.table(k==="dear"?"slam":"hammer"));if(k==="dear")add(o.sold.at,"hold",()=>sfx.table("hold"));if(k==="over")add(o.sold.at+CRACK,"crack",()=>sfx.table("crack"));if(k==="steal")add(o.sold.at+SNATCH,"snatch",()=>sfx.table("snatch"));if(o.war)add(o.sold.at+60,"flood",()=>sfx.table("flood"))}
  return l}

function size(c,scale){const b=c.parentElement.getBoundingClientRect(),w=Math.round(b.width*scale),q=Math.round(b.height*scale);if(c.width!==w||c.height!==q){c.width=w;c.height=q}return{x:b.left,y:b.top,W:b.width,H:b.height}}
const spot=(find,b)=>{const e=find&&(typeof find==="string"?document.querySelector(find):find());if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return{x:r.left-b.x,y:r.top-b.y,w:r.width,h:r.height}};
function loop(){
  if(!cur||!back.isConnected){running=false;cur=null;return}requestAnimationFrame(loop);
  const o=cur,now=o.now(),still=calm();for(const c of o.cues)if(now>=c.at&&!heard.has(c.key)){heard.add(c.key);if(now-c.at<400)c.f()}
  const light=document.querySelector(".tt-glow");if(light){const p=still||!o.glow?.()||o.sold?.kind==="dear"&&now-o.sold.at<FREEZE?0:pulse();const card=document.getElementById("mix-cover"),gone=card&&(card.classList.contains("gone")||card.style.visibility==="hidden");light.style.opacity=gone?0:(.42+.58*p).toFixed(3);light.style.transform=`scale(${(1+.035*p).toFixed(4)})`}
  shake(o,now,still);paintBack(o,now,still);paintFront(o,now,still)}

// ---- the tug of war: the page belongs to two players, and every bid moves the line
let dirty=false;const left_=new Map(); // when this page saw somebody drop out of a fight between three
function paintBack(o,now,still){
  const g=back.getContext("2d"),w=o.war,all=o.bids.at(-1)?.all?o.bids.at(-1):null;if(!w&&!all){if(dirty){g.clearRect(0,0,back.width,back.height);dirty=false}return}
  dirty=true;const b=size(back,1);g.clearRect(0,0,b.W,b.H);if(w)paintWar(g,o,w,b,now,still);if(all)paintRisk(g,o,all,b,now,still)}
function paintWar(g,o,w,{W,H},now,still){
  const s=o.sold,gone=s?(now-s.at-(s.kind==="dear"?FREEZE:0))/1000:-1,n=w.steps.length,last=w.steps.at(-1),t=max(0,(now-last.at)/1000),since=(now-w.since)/1000,enter=still?1:out3(clamp(since/.32)),spring=still||n===1?0:exp(-7.5*t)*cos(17*t),at=i=>last.to[i]+(last.from[i]-last.to[i])*spring;
  const near=still?0:exp(-5*t),hue=u=>o.colors[u]||"#888888",slant=min(H*.13,W*.12),mid=W*(.5+at(0));
  // The point where three pieces meet. With two it's far below the page, so only the slanted line is left
  let X=mid-slant*1.7,Y=H*1.35,top=mid+slant,end=H*.24;if(w.third){const e=still?1:clamp((now-w.joined)/420),k=e<1?mix(0,1.07,e**2.2):1+.07*exp(-8*(e<1?0:(now-w.joined-420)/1000));X=mix(X,mid,k);Y=mix(Y,H*(.47+at(1)),k);top=mix(top,mid+slant*.6,k)}
  // Somebody who drops out loses their piece to the other two, and whoever wins gets everything
  const to=(p,q,r,k)=>{X=mix(X,p,k);Y=mix(Y,q,k);top=mix(top,r,k)},far=u=>u===w.left?[-W*.35,Y,-W*.4]:u===w.right?[W*1.35,Y,W*1.4]:[mid-slant*1.7,H*1.4,mid+slant];
  if(w.third&&!s)for(const u of[w.left,w.right,w.third]){const id=o.key+n+u;if(!o.out?.includes(u)||[w.left,w.right,w.third].filter(x=>o.out.includes(x)).length>1){left_.delete(id);continue}if(!left_.has(id))left_.set(id,t<.6?now:now-9999);to(...far(u),still?1:soft(clamp((now-left_.get(id))/450)))}
  if(gone>0){const k=still?1:soft(clamp(gone/.42)),u=s.u;if(u===w.left)to(W*1.6,H*1.6,W*1.7,k);else if(u===w.right)to(-W*.6,H*1.6,-W*.7,k);else if(u===w.third)to(mid,-H*.7,mid,k)}
  const fade=gone>0?1-.62*part(gone,.7,1.7):1,N=14,tear=(k,i)=>still||i===N?0:(rnd(i*7.3+k*31+n)-.5)*(6+44*near*last.push*3)*(1+.4*sin(now/47+i));
  // Three edges, from the point outwards: up, to the left and to the right. They're torn where the last push hit them
  const ray=(k,x,y)=>Array.from({length:N+1},(_,i)=>{const u=i/N,z=i?tear(k,i):0;return k?[mix(X,x,u),mix(Y,y,u)+z]:[mix(X,x,u)+z,mix(Y,y,u)]}),up=ray(0,top,min(0,Y)),L=ray(1,-12,Y+end),R=ray(2,W+12,Y+end),low=H+Math.abs(Y)+end+20;
  g.save();g.globalAlpha=fade;g.beginPath();g.rect(0,0,W,H*.5*enter);g.rect(0,H*(1-.5*enter),W,H*.5*enter);g.clip();
  const piece=(c,pts,x0,y0,x1,y1)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();const f=g.createLinearGradient(x0,y0,x1,y1);f.addColorStop(0,shade(c,.3,.86));f.addColorStop(.65,shade(c,.46,.9));f.addColorStop(1,shade(c,.78,.95));g.fillStyle=f;g.fill()},cx=clamp(X,1,W-1),cy=clamp(Y,1,H-1);
  piece(hue(w.left),[[-12,-12],...[...up].reverse(),...L],0,0,w.third?cx:W*(.5+at(0)),w.third?cy*.6:0);piece(hue(w.right),[[W+12,-12],...[...up].reverse(),...R],W,0,w.third?cx:W*(.5+at(0)),w.third?cy*.6:0);if(w.third)piece(hue(w.third),[[-12,low],...[...L].reverse(),...R,[W+12,low]],cx,H,cx,cy);
  // Streaks run from whoever just bid into the others
  const col=hue(last.u),v=last.u===w.left?[1,.12]:last.u===w.right?[-1,.12]:[0,-1];if(!still&&!s)for(let i=0;i<30;i++){const u=t*(1.5+rnd(i)*1.6)-rnd(i+50)*.25;if(u<0||u>1)continue;const len=(v[0]?W:H)*(.05+.12*rnd(i+9))*(1-u),go=(v[0]?W:H)*.42*out3(u)*last.push*3.4,z=rnd(i+n*13),px=v[0]?mix(top,X,clamp(z*H/max(1,Y)))+v[0]*(go-len):W*z,py=v[0]?H*z+v[1]*go:Y+end*abs(z-.5)*2-go;g.strokeStyle=shade(col,1.5,.85*(1-u));g.lineWidth=2+4*rnd(i+21);g.lineCap="round";g.beginPath();g.moveTo(px,py);g.lineTo(px+v[0]*len,py+v[1]*len);g.stroke()}
  g.globalCompositeOperation="lighter";g.lineJoin="round";for(const[wide,a]of[[26+50*near,.16],[9+14*near,.4],[3,1]]){g.beginPath();for(const l of w.third?[up,L,R]:[up])l.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=wide===3?"rgba(255,255,255,.95)":shade(col,1.35,a);g.lineWidth=wide;g.stroke()}
  g.restore()}
let broken={};
function cracks(id,c,{W,H},X,Y,h_){id+=Math.round(W)+"x"+Math.round(H)+Math.round(Y/24);if(broken.id===id)return broken.e;const e=document.createElement("canvas"),g=e.getContext("2d");e.width=W;e.height=H;g.lineCap=g.lineJoin="round";const all=[];
  for(let i=0;i<17;i++){let an=TAU*(i+.7*rnd(i+3))/17,r=h_*.3,x=X+cos(an)*r,y=Y+sin(an)*r*.8;const pts=[[x,y]],end=hypot(W,H)*.52*(.35+.65*rnd(i+40));for(let k=0;r<end&&k<16;k++){const l=26+54*rnd(i*9+k);an+=(rnd(i*5+k*3)-.5)*.75;x+=cos(an)*l;y+=sin(an)*l;r+=l;pts.push([x,y])}all.push(pts)}
  // From wide to thin in four steps
  for(const[wide,f,dx]of[[17,shade(c,1.2,.22),0],[13,"rgba(5,3,12,.92)",0],[4.5,shade(c,1.6,.85),2.5]])for(let q=0;q<4;q++){g.beginPath();for(const pts of all){const n=pts.length-1,a=floor(n*q/4),z=floor(n*(q+1)/4);g.moveTo(pts[a][0]+dx,pts[a][1]+dx);for(let k=a+1;k<=z;k++)g.lineTo(pts[k][0]+dx,pts[k][1]+dx)}g.lineWidth=max(1,wide*(1-q/4.6));g.strokeStyle=f;g.stroke()}
  broken={id,e};return e}
// After an all in: the table stays cracked, and the edges of the page beat like a heart until somebody answers
function paintRisk(g,o,bid,b,now,still){const c=o.colors[bid.u],t=(now-bid.at-BOOM)/1000,p=spot(o.price,b);if(t<0&&p&&t>-.25&&!still)cracks(o.key+bid.at,c,b,p.x+min(p.w,p.h*1.6)*.5,p.y+p.h*.5,p.h);if(t<0||!p||o.sold&&now-o.sold.at>500)return;const{W,H}=b,X=p.x+min(p.w,p.h*1.6)*.5,Y=p.y+p.h*.5,A=o.sold?1-(now-o.sold.at)/500:1;
  // The cracks are painted once, a little before they're needed, and then only uncovered from the price outwards
  const e=cracks(o.key+bid.at,c,b,X,Y,p.h),reach=hypot(W,H)*(still?1:out3(clamp(t/.16)));g.save();if(!still&&t<.2){g.beginPath();g.arc(X,Y,reach,0,TAU);g.clip()}g.globalAlpha=A;g.drawImage(e,0,0,W,H);g.globalAlpha=1;
  const l=beatsTo(o,bid.at),prev=l.filter(x=>x<=now).at(-1),dt=prev?(now-prev)/1000:9,beat_=still||o.sold?0:exp(-6*dt)+.7*(dt>.13?exp(-7*(dt-.13)):0),glow_=still?.3:.55*exp(-3*t)+.2+.6*beat_,f=g.createRadialGradient(W/2,H/2,min(W,H)*.42,W/2,H/2,hypot(W,H)*.54);f.addColorStop(0,shade(c,1,0));f.addColorStop(1,shade(c,1.1,min(.95,glow_)*A));g.fillStyle=f;g.fillRect(0,0,W,H);g.restore()}

// ---- in front: the words on the price, the money, and the sale
const FACE="Unbounded,system-ui,sans-serif",words=new Map();
// A word as a picture, so it can break into pieces. px: how tall the letters are
function word(text,px,fill){const k=[text,px,fill].join();if(words.has(k))return words.get(k);if(words.size>24)words.clear();const c=document.createElement("canvas"),g=c.getContext("2d"),D=2;g.font=`800 ${px}px ${FACE}`;const w=Math.ceil(g.measureText(text).width*.94+px*1.1),q=Math.ceil(px*1.75);c.width=w*D;c.height=q*D;g.scale(D,D);
  g.fillStyle="#0b0914";g.beginPath();g.roundRect(px*.12,px*.12,w-px*.24,q-px*.24,px*.3);g.fill();g.lineWidth=max(2,px*.09);g.strokeStyle=fill;g.stroke();g.font=`800 ${px}px ${FACE}`;if("letterSpacing"in g)g.letterSpacing=`${-px*.055}px`;g.textAlign="center";g.textBaseline="middle";g.fillStyle=fill;g.fillText(text,w/2-px*.02,q/2+px*.05);
  if(document.fonts?.check(`800 ${px}px Unbounded`)!==false)words.set(k,{c,w,h:q});return{c,w,h:q}}
/* Where words go: on the top edge of the price, over the small facts, so the number itself always stays readable */
function seat(p,b,text,big,fill){let px=clamp(p.h*.3,25,42)*big;for(let i=0;i<9;i++){const d=word(text,Math.round(px),fill);if(d.w<=min(b.W-16,max(b.W-p.x+24,b.W*.52))||px<15){const x=clamp(p.h<70?p.x+p.w/2:p.x+d.w/2-10,d.w/2+6,b.W-d.w/2-6),y=max(d.h/2+4,p.h<70?p.y-d.h*.42:p.y+p.h*.02-d.h*.18);return{...d,x,y}}px*=.9}return null}
const putWord=(g,d,s,turn,a=1,dx=0)=>{g.save();g.globalAlpha=a;g.translate(d.x+dx,d.y);g.rotate(turn);g.scale(s,s);g.drawImage(d.c,-d.w/2,-d.h/2,d.w,d.h);g.restore()};
const landing=t=>t<.13?mix(2.7,.93,(t/.13)**2):t<.24?mix(.93,1,(t-.13)/.11):1;
function shatter(g,d,turn,t,seed){const X=9,Y=3,a=1-part(t,.4,.75);if(a<=0)return;for(let i=0;i<X;i++)for(let j=0;j<Y;j++){const k=seed+i*17+j*5,cx=(i+.5)/X-.5,cy=(j+.5)/Y-.5,w=d.w/X,q=d.h/Y,jx=n=>(rnd(k+n)-.5)*w*.5,vx=cx*620+(rnd(k)-.5)*260,vy=-150-260*rnd(k+1)+cy*180;
  g.save();g.globalAlpha=a;g.translate(d.x,d.y);g.rotate(turn);g.translate(cx*d.w+vx*t,cy*d.h+vy*t+900*t*t);g.rotate((rnd(k+2)-.5)*13*t);g.beginPath();g.moveTo(-w*.56+jx(3)*.3,-q*.56);g.lineTo(w*.56,-q*.5+jx(4)*.2);g.lineTo(w*.5+jx(5)*.3,q*.56);g.lineTo(-w*.56,q*.5);g.closePath();g.clip();g.drawImage(d.c,-(cx+.5)*d.w,-(cy+.5)*d.h,d.w,d.h);g.restore()}}
const ring=(g,x,y,r,w,c,a)=>{if(a<=0)return;g.save();g.globalAlpha=a;g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,max(1,r),0,TAU);g.stroke();g.restore()};
let full=false;
function paintFront(o,now,still){
  const n=o.bids.length,top=o.bids.at(-1),age=top?(now-top.at)/1000:99,s=o.sold,sold=s?(now-s.at)/1000:-1,left=o.ends-now,call=!s&&top&&!(top.all&&age<1.9)?callOf(left,o.next):0,broke=n?lateBid(o,n-1):0;
  const live=call||!still&&(broke&&age<.8||!s&&top?.all&&age<1.9||zips.length||s&&sold<1.6&&s.kind!=="steal"&&s.u),g=front.getContext("2d");if(!live){if(full){g.clearRect(0,0,front.width,front.height);full=false}return}
  full=true;const D=min(2,devicePixelRatio||1),b=size(front,D);g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,b.W,b.H);const p=spot(o.price,b);
  if(p){
    if(call){const from=callTimes(o.ends,o.next)[call-1],t=still?9:(now-from)/1000,d=seat(p,b,call>1?"Going twice":"Going once",call>1?1.28:1,call>1?"#ffd60a":"#ffffff");if(d){const shake=call>1&&!still?sin(now/21)*1.6*part(left,700,0):0;putWord(g,d,landing(t),call>1?.045:-.05,min(1,t/.05),shake)}}
    if(!still&&broke&&age<.8){const d=seat(p,b,broke>1?"Going twice":"Going once",broke>1?1.28:1,broke>1?"#ffd60a":"#ffffff");if(d)shatter(g,d,broke>1?.045:-.05,age,n*7)}
    if(!still&&!s&&top?.all&&age<1.9)allIn(g,o,b,p,top,age);
    if(!still&&s&&s.u)sale(g,o,b,p,s,sold)}
  zips=zips.filter(z=>performance.now()-z.at<520);front.style.zIndex=zips.length?4:"";for(const z of zips){const t=(performance.now()-z.at)/520;if(t<=0)continue;const A=[z.a.left+z.a.width/2-b.x,z.a.top+z.a.height/2-b.y],B=[z.b.left+z.b.width/2-b.x,z.b.top+z.b.height/2-b.y],ang=atan2(B[1]-A[1],B[0]-A[0]),len=hypot(B[0]-A[0],B[1]-A[1]),head=min(1,t*3.4),tail=soft(clamp(t*1.5-.35));
    g.save();g.translate(...A);g.rotate(ang);g.globalAlpha=(1-t)**.6;g.globalCompositeOperation="lighter";for(let i=0;i<22;i++){const y=(rnd(i+3)-.5)*z.a.height*.8,k=1-.86*head,x0=len*tail*(.7+.3*rnd(i)),x1=len*head;if(x1<=x0)continue;const f=g.createLinearGradient(x0,0,x1,0);f.addColorStop(0,shade(z.color,1,0));f.addColorStop(1,i%4?shade(z.color,1.3,.9):"rgba(255,255,255,.95)");g.strokeStyle=f;g.lineWidth=3+13*rnd(i+8)*(1-t);g.beginPath();g.moveTo(x0,y*(1-.86*tail));g.lineTo(x1,y*k);g.stroke()}g.restore()}}
/* Everything on the table: a wall of chips in their color crashes across the page and into the price, and the price comes down so hard that the table cracks (paintRisk). The page holds its breath before that, and shakes after it */
const chips=new Map();function chip(c){if(chips.has(c))return chips.get(c);const e=document.createElement("canvas"),g=e.getContext("2d");e.width=e.height=128;g.translate(64,64);const disc=(r,f)=>{g.fillStyle=f;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()};disc(62,shade(c,.45));disc(58,shade(c,1.08));g.lineWidth=17;g.strokeStyle="#fff";for(let i=0;i<6;i++){g.beginPath();g.arc(0,0,49,i*TAU/6,i*TAU/6+.5);g.stroke()}disc(38,shade(c,.62));disc(33,shade(c,1.22));g.fillStyle="#fff";g.font=`800 38px ${FACE}`;g.textAlign="center";g.textBaseline="middle";g.fillText("$",0,3);chips.set(c,e);return e}
const HIT=BOOM/1000;
function allIn(g,o,b,p,bid,t){const{W,H}=b,r=spot(()=>o.row(bid.u),b),c=o.colors[bid.u],pic=chip(c),X=p.x+min(p.w,p.h*1.6)*.5,Y=p.y+p.h*.52,side=r&&r.x+r.w/2>W*.55?1:-1,S=clamp(min(W,H)*.05,17,38),big=max(p.h,90),k=t-HIT;
  const put=(x,y,q,turn,flat,a=1)=>{g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(turn);g.scale(1,flat);g.drawImage(pic,-q,-q,q*2,q*2);g.restore()};
  // It gets dark around the price before it lands
  const dim=k<0?.7*part(t,0,.3):.7*(1-part(k,0,.12));if(dim>0){const f=g.createRadialGradient(X,Y,big*.7,X,Y,hypot(W,H)*.7);f.addColorStop(0,"rgba(6,4,16,0)");f.addColorStop(1,`rgba(6,4,16,${dim})`);g.fillStyle=f;g.fillRect(0,0,W,H)}
  if(k<0){for(let i=0;i<130;i++){const z=rnd(i+3),row=rnd(i+60),late=.09*rnd(i+17)+.07*abs(row-.5),u=clamp((t-late)/(HIT-.03-late)),q=S*(.7+.75*rnd(i+31)),x0=W/2+side*(W*.62+W*.42*z),y0=H*(1.12*row-.06),mx=W/2-side*W*(.74*z-.33),my=y0-H*.09*sin(z*PI),e=u<.62?out3(u/.62)*.98:1,f=u<.62?0:((u-.62)/.38)**2.6,x=mix(mix(x0,mx,e),X,f),y=mix(mix(y0,my,e),Y,f);if(u<=0)continue;put(x,y,q*(1-.35*f),rnd(i)*6-side*u*7,.45+.55*abs(cos(u*7+i)))}return}
  if(k<.09){g.fillStyle=`rgba(255,255,255,${.62*(1-k/.09)})`;g.fillRect(0,0,W,H)}
  for(let i=0;i<3;i++)ring(g,X,Y,big*(.4+(6.2-i*1.4)*out3(clamp((k-i*.05)/.6))),(30-9*i)*(1-k/.72),i?shade(c,1.3):"#ffffff",.95-k*1.5);
  for(let i=0;i<46;i++){const an=-PI*(.02+.96*rnd(i+2)),v=(.55+.9*rnd(i+12))*min(W,H)*1.45,x=X+cos(an)*v*k,y=Y+sin(an)*v*k+min(H,900)*2.3*k*k;if(y>H+60)continue;put(x,y,S*(.5+.6*rnd(i+31)),rnd(i)*6+k*(9*rnd(i+8)-4),.3+.7*abs(cos(k*13*rnd(i+4)+i)))}
  g.save();g.globalCompositeOperation="lighter";g.lineCap="round";for(let i=0;i<30;i++){const v=.4+.6*rnd(i),u=clamp(k/(.22+.3*rnd(i+2)));if(u>=1)continue;const an=TAU*rnd(i+5),r0=big*(.5+5*v*out3(u)),l=big*1.2*(1-u)*v;g.strokeStyle=i%2?shade(c,1.4,1-u):`rgba(255,255,255,${1-u})`;g.lineWidth=2+6*rnd(i+11)*(1-u);g.beginPath();g.moveTo(X+cos(an)*r0,Y+sin(an)*r0);g.lineTo(X+cos(an)*(r0+l),Y+sin(an)*(r0+l));g.stroke()}g.restore();
  const d=seat(p,b,"All in",2.35,shade(c,1.18));if(d&&p.h>70&&p.x+p.w+d.w<W-10){d.x=p.x+p.w+d.w/2-4;d.y=max(d.h/2+4,p.y+p.h*.5)}if(d&&k>.1)putWord(g,d,landing(k-.1)*(1+.03*exp(-6*k)*sin(k*60)),-.06,min(1,(k-.1)/.04)*(1-part(k,1.05,1.3)))}
// The price pulls back while the chips come, and slams down. Everything but the bid buttons jumps
let shaken=[];
function shake(o,now,still){const top=o.bids.at(-1),k=top?.all&&!o.sold?(now-top.at-BOOM)/1000:9;for(const e of shaken)e.style.transform="";shaken=[];if(still||k>.75||k<-BOOM/1000)return;const set=(e,v)=>{if(e){e.style.transform=v;shaken.push(e)}},price=document.querySelector(o.price);
  set(price,k<0?`translate(${(sin(now/17)*3*(1+k/.52)).toFixed(1)}px,0) scale(${(1+.22*part(k,-.5,0)).toFixed(3)})`:`scale(${(k<.07?mix(2.3,.8,(k/.07)**2):k<.17?mix(.8,1.08,(k-.07)/.1):mix(1.08,1,part(k,.17,.3))).toFixed(3)})`);
  if(k>=0){const q=26*exp(-6.5*k),v=`translate(${(sin(k*83)*q*.6).toFixed(1)}px,${(cos(k*71)*q).toFixed(1)}px)`;for(const e of document.querySelectorAll(".pb-card,.pb-facts,.pb-below,.dg .g-mid,.dg .g-top"))set(e,v)}}
function sale(g,o,b,p,s,t){const c=o.colors[s.u]||"#ffffff",big=max(p.h,96),X=p.x+min(p.w,p.h*1.6)*.5,Y=p.y+p.h*.52;
  if(s.kind==="dear"){const hit=t-FREEZE/1000,a=hit<0?.72*part(t,0,.12):.72*(1-part(hit,0,.3)),f=g.createRadialGradient(X,Y,big*.8,X,Y,hypot(b.W,b.H)*.75);f.addColorStop(0,"rgba(8,5,20,0)");f.addColorStop(1,`rgba(8,5,20,${a})`);g.fillStyle=f;g.fillRect(0,0,b.W,b.H);if(hit<0)return;
    for(let i=0;i<3;i++)ring(g,X,Y,big*(.4+(5.4-i)*out3(clamp((hit-i*.07)/.8))),(22-6*i)*(1-hit/.95),i?shade(c,1.3):"#ffffff",.95-hit*1.1);
    g.save();g.globalCompositeOperation="lighter";for(let i=0;i<34;i++){const v=.35+.65*rnd(i),u=clamp(hit/(.45+.5*rnd(i+2)));if(u>=1)continue;const an=TAU*rnd(i+5),r0=big*(.5+4.2*v*out3(u)),l=big*.7*(1-u)*v;g.strokeStyle=i%3?shade(c,1.35,1-u):`rgba(255,240,200,${1-u})`;g.lineWidth=1.5+4*rnd(i+11)*(1-u);g.beginPath();g.moveTo(X+cos(an)*r0,Y+sin(an)*r0);g.lineTo(X+cos(an)*(r0+l),Y+sin(an)*(r0+l));g.stroke()}g.restore();return}
  if(s.kind==="over"){const k=t-CRACK/1000;if(k<0||k>1)return;for(let i=0;i<30;i++){const vx=(rnd(i)-.5)*430,vy=-60-300*rnd(i+3),q=2+7*rnd(i+6);g.save();g.globalAlpha=1-k;g.translate(p.x+p.w*rnd(i+9)+vx*k*.6,Y+vy*k+920*k*k);g.rotate(rnd(i)*9*k);g.fillStyle=i%3?"#d9d2ea":"#8b829e";g.beginPath();g.moveTo(-q,-q*.6);g.lineTo(q,-q*.2);g.lineTo(q*.1,q);g.closePath();g.fill();g.restore()}return}
  ring(g,X,Y,p.h*(.5+1.9*out3(clamp(t/.4))),8*(1-t/.45),"#ffffff",.75-t*1.8)}
