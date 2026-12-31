// The looping scenes in the showing of a playlist draft. Everything is drawn from the time alone, so everybody in the room sees the same thing, and a refresh lands in the same place.
// A scene is a function that paints one moment: (P, t, o). P: the painter below. t: seconds. o: {beat: 0 to 1 since the last beat, n: beats so far, v: which version, r: fixed random numbers, title, names, maker}.
import {calm} from "./motion.js";

const TAU=Math.PI*2,{sin,cos,min,max,abs,floor,PI}=Math,mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>max(a,min(b,x)),ease=x=>x<0?0:x>1?1:x*x*(3-2*x),out=x=>1-(1-clamp(x))**3;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0},rand=seed=>{let a=hash(seed);return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// The same row of random numbers every frame
const rows=new Map(),row=(k,n)=>{const id=k+n;if(!rows.has(id)){const r=rand(id);rows.set(id,Array.from({length:n},()=>[r(),r(),r(),r()]))}return rows.get(id)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,k)=>{const x=rgb(a),y=rgb(b);k=clamp(k);return"#"+x.map((v,i)=>Math.round(mix(v,y[i],k)).toString(16).padStart(2,"0")).join("")},fade=(h,a)=>`rgba(${rgb(h)},${a})`;

/* The painter. The picture is 1600 by 900. A wide screen crops a little; a tall one shows a narrower part of the middle, with more sky and more ground (x0, y0, x1, y1 are what can be seen). */
function painter(cv){
  const c=cv.getContext("2d"),layer=document.createElement("canvas"),lc=layer.getContext("2d"),glows=new Map();
  const P={c,x0:0,y0:0,x1:1600,y1:900,s:1,
    begin(){const w=cv.width,h=cv.height,tall=w/h<.95,s=tall?w/860:max(w/1600,h/900);P.s=s;const W=w/s,H=h/s;P.x0=800-W/2;P.x1=800+W/2;const more=H-900;P.y0=tall?-more*.62:-more/2;P.y1=P.y0+H;P.tall=tall;c.setTransform(s,0,0,s,-P.x0*s,-P.y0*s);c.globalAlpha=1;c.globalCompositeOperation="source-over"},
    // A slow camera: closer and to the side
    cam(z,x=0,y=0,f=()=>{},px=800,py=450){c.save();c.translate(px,py);c.scale(z,z);c.translate(-px+x,-py+y);f();c.restore()},
    grad(y0,y1,...l){const g=c.createLinearGradient(0,y0,0,y1);l.forEach((x,i)=>Array.isArray(x)?g.addColorStop(x[0],x[1]):g.addColorStop(i/(l.length-1),x));return g},
    sky(...l){c.fillStyle=P.grad(P.y0,max(640,P.y1*.7),...l);c.fillRect(P.x0-200,P.y0-200,P.x1-P.x0+400,P.y1-P.y0+400)},
    rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)},
    dot(x,y,r,f){cur.fillStyle=f;cur.beginPath();cur.arc(x,y,max(0,r),0,TAU);cur.fill()},
    // Soft light. Drawn once for each color, then only stretched.
    glow(x,y,r,col,a=1,add=true){if(r<=0||a<=0)return;let g=glows.get(col);if(!g){g=document.createElement("canvas");g.width=g.height=128;const k=g.getContext("2d"),q=k.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,fade(col,1));q.addColorStop(.25,fade(col,.55));q.addColorStop(.55,fade(col,.17));q.addColorStop(1,fade(col,0));k.fillStyle=q;k.fillRect(0,0,128,128);glows.set(col,g)}
      c.save();c.globalAlpha*=min(1,a);if(add)c.globalCompositeOperation="lighter";c.drawImage(g,x-r,y-r,2*r,2*r);c.restore()},
    path(pts,f,close=true){cur.beginPath();pts.forEach(([x,y],i)=>i?cur.lineTo(x,y):cur.moveTo(x,y));if(close)cur.closePath();cur.fillStyle=f;cur.fill()},
    line(pts,w,f,cap="round"){cur.beginPath();pts.forEach(([x,y],i)=>i?cur.lineTo(x,y):cur.moveTo(x,y));cur.lineWidth=w;cur.strokeStyle=f;cur.lineCap=cap;cur.lineJoin="round";cur.stroke()},
    // Rolling land: base height, how high it rolls, how long the waves are
    hills(y,amp,len,seed,f,dx=0){c.beginPath();c.moveTo(P.x0-60,P.y1+80);for(let x=P.x0-60;x<=P.x1+60;x+=14){const u=(x+dx)/len+seed*7.3;c.lineTo(x,y-amp*(.5+.5*sin(u)*.6+.32*sin(u*2.3+1)+.14*sin(u*5.1)))}c.lineTo(P.x1+60,P.y1+80);c.closePath();c.fillStyle=f;c.fill()},
    // Big summer clouds, lit from one side
    cloud(x,y,w,seed,lit,shade){const l=row("cloud"+seed,15);c.save();c.beginPath();c.rect(x-w,y-w*1.2,w*2,w*1.2);c.clip();for(const pass of[0,1])l.forEach(([p,q,s],i)=>{const u=(i+.5)/15*2-1,h=(1-u*u)**.8,cx=x+u*w*.52+(p-.5)*w*.1,cy=y-h*w*.34*(.35+q*.75),r=w*(.075+.11*h*(.5+s*.6));P.dot(cx+(pass?-r*.14:0),cy+(pass?-r*.16:r*.06),r*(pass?.93:1),pass?lit:shade)});c.restore()},
    stars(t,a=1,n=130){for(const[x,y,z,q]of row("stars",n)){c.globalAlpha=a*(.35+.65*q)*(.65+.35*sin(t*(1+2*z)+q*9));P.dot(mix(P.x0,P.x1,x),mix(P.y0,560,y),.8+z*1.7,"#fff")}c.globalAlpha=1},
    // Petals, leaves, sparks or snow, drifting forever
    drift(t,n,{col="#ffc4d8",vx=-60,vy=70,size=9,seed="d",sway=26,a=1,round=false}={}){const W=P.x1-P.x0+200,H=P.y1-P.y0+200;row(seed,n).forEach(([p,q,z,w])=>{const k=.45+z*.9,x=P.x0-100+(((p*W+vx*k*t+sway*sin(t*1.3+w*9))%W)+W)%W,y=P.y0-100+(((q*H+vy*k*t)%H)+H)%H,s=size*(.5+z*.8);c.globalAlpha=a*(.5+.5*z);if(round)return P.dot(x,y,s,col);c.save();c.translate(x,y);c.rotate(t*(1+w*2)+w*9);c.scale(1,.35+.65*abs(sin(t*2+w*7)));c.fillStyle=col;c.beginPath();c.moveTo(-s,0);c.quadraticCurveTo(0,-s*.9,s,0);c.quadraticCurveTo(0,s*.7,-s,0);c.fill();c.restore()});c.globalAlpha=1},
    rays(x,y,n,len,col,a,turn=0){c.save();c.globalCompositeOperation="lighter";for(let i=0;i<n;i++){const w=turn+i/n*TAU,q=.03+.035*(i%3);const g=c.createRadialGradient(x,y,0,x,y,len);g.addColorStop(0,fade(col,a));g.addColorStop(1,fade(col,0));c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(w-q)*len,y+sin(w-q)*len);c.lineTo(x+cos(w+q)*len,y+sin(w+q)*len);c.fill()}c.restore()},
    // Somebody or something lit by the scene: drawn on its own layer, tinted, with a bright edge on the side of the light
    lit(box,draw,{tint="#1a1440",k=.45,rim="",edge=4,ex=-1,ey=-1,ground=0}={}){const[x,y,w,h]=box,s=P.s*c.getTransform().a/P.s,W=Math.ceil(w*s)+8,H=Math.ceil(h*s)+8;if(W<4||H<4||W>5000||H>5000)return;if(layer.width<W||layer.height<H){layer.width=max(layer.width,W);layer.height=max(layer.height,H)}
      lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-over";lc.globalAlpha=1;lc.clearRect(0,0,layer.width,layer.height);lc.setTransform(s,0,0,s,4-x*s,4-y*s);const old=P.c;P.c=lc;cur=lc;draw();P.c=old;cur=old;
      lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-atop";if(ground){const g=lc.createLinearGradient(0,0,0,H);g.addColorStop(.35,fade(tint,k));g.addColorStop(1,fade(tint,min(1,k+ground)));lc.fillStyle=g}else lc.fillStyle=fade(tint,k);lc.fillRect(0,0,W,H);
      if(rim){lc.globalCompositeOperation="source-over";const e=edge*s;tmp.width=W;tmp.height=H;const q=tmp.getContext("2d");q.drawImage(layer,0,0,W,H,0,0,W,H);q.globalCompositeOperation="source-in";q.fillStyle=rim;q.fillRect(0,0,W,H);q.globalCompositeOperation="destination-out";q.drawImage(layer,0,0,W,H,-ex*e,-ey*e,W,H);lc.drawImage(tmp,0,0)}
      c.drawImage(layer,0,0,W,H,x-4/s,y-4/s,W/s,H/s)}};
  let cur=c;return P}
const tmp=document.createElement("canvas");

/* People. h: their height, x and y: where their feet are. dir: 1 looks right, -1 left. look: hair (long, bob, tail, short, spiky), wear (girl, boy, yukata, dress), colors.
   pose: angles in radians, 0 hangs straight down, more is forward. legs: [[thigh, knee], [thigh, knee]], arms the same, lean. wind: how far hair and cloth blow back. */
const RUN=f=>({legs:[f,f+PI].map(a=>[.18+.78*sin(a),-(.28+1.15*max(0,cos(a+.25)))]),arms:[f+PI,f].map(a=>[.95*sin(a),1.35]),lean:.2,up:.028*abs(sin(f+.5))});
const WALK=f=>({legs:[f,f+PI].map(a=>[.36*sin(a),-(.08+.5*max(0,cos(a+.2)))]),arms:[f+PI,f].map(a=>[.3*sin(a),.18]),lean:.02,up:.008*abs(sin(f))});
const STAND=t=>({legs:[[.05,-.03],[-.05,-.03]],arms:[[.06,.12],[-.06,.12]],lean:.01*sin(t),up:.002*sin(t*1.7)});
function person(P,{x,y,h=360,dir=1,back=false,look={},pose,wind=.3,t=0,head=0,blush=false,scarf}){
  const c=P.c,{hair="long",wear="girl",skin="#ffdcc4",hairc="#2c2238",top="#fbfbff",low="#2f3f73",accent="#d9475c",shoe="#3a2a2a"}=look,H=h,p={...STAND(t),...pose};
  c.save();c.translate(x,y-(p.up||0)*H);c.scale(dir,1);const hip=[0,-.485*H],L=p.lean||0,up=(d,s=0)=>[hip[0]+sin(L)*d*H+cos(L)*s*H,hip[1]-cos(L)*d*H+sin(L)*s*H],neck=up(.33),hd=up(.415+.0,.012),R=.072*H,W=.2*H*wind;
  const limb=(from,a,b,l1,l2,w1,w2,f1,f2=f1)=>{const k=[from[0]+sin(a)*l1*H,from[1]+cos(a)*l1*H],e=[k[0]+sin(a+b)*l2*H,k[1]+cos(a+b)*l2*H];P.line([from,k],w1*H,f1);P.line([k,e],w2*H,f2);return[k,e]};
  const flow=sin(t*3.1)*.5+sin(t*5.3+1)*.25,girlish=wear!=="boy",sleeve=wear==="yukata"?low:top,legc=wear==="boy"?low:skin;
  const leg=(i)=>{const s=back?(i?-.028:.028):0,[a,b]=p.legs[i],from=[hip[0]+s*H,hip[1]+.01*H],[k,e]=limb(from,a,b,.235,.225,wear==="boy"?.066:.054,wear==="boy"?.05:.038,legc),d=a+b;if(wear==="girl")P.line([[mix(k[0],e[0],.42),mix(k[1],e[1],.42)],e],.042*H,"#f4f4fa");
    const q=back?0:.05*H;P.line([[e[0],e[1]+.004*H],[e[0]+cos(d*.8)*q,e[1]+.008*H-sin(d*.8)*q]],.036*H,shoe)};
  const arm=i=>{const s=back?(i?-.085:.085):(i?-.012:.012),from=up(.285,s),[a,b]=p.arms[i],long=wear==="yukata"||scarf||look.long,[k,e]=limb(from,a+L*.4,b,.155,.15,.046,.034,sleeve,long?sleeve:skin);P.dot(e[0],e[1],.021*H,skin);if(wear==="yukata")P.path([[from[0]-.02*H,from[1]],[k[0]+.03*H,k[1]],[k[0]+.01*H,k[1]+.12*H],[k[0]-.06*H,k[1]+.1*H]],low)};
  // Hair that hangs behind the body
  const strands=(n,len,spread,from=0)=>{for(let i=0;i<n;i++){const u=n>1?i/(n-1):.5,sx=back?mix(-R*.95,R*.95,u):mix(-R*1.02,R*.1,u)+from,ex=sx+(back?(u-.5)*spread*H:0)-W*(1-.35*u)*(1.1+.35*flow+.2*sin(t*4+i)),ey=len*H*(1-.1*abs(u-.45))-W*.32;c.beginPath();c.moveTo(hd[0]+sx-.018*H,hd[1]-R*.35);c.quadraticCurveTo(hd[0]+sx-.03*H-W*.12,hd[1]+ey*.55,hd[0]+ex,hd[1]+ey);c.quadraticCurveTo(hd[0]+sx+.028*H-W*.1,hd[1]+ey*.55,hd[0]+sx+.026*H,hd[1]-R*.3);c.fillStyle=hairc;c.fill()}};
  if(!back){if(hair==="long")strands(6,.31,0);if(hair==="bob")strands(6,.105,0);if(hair==="tail"){const a=[hd[0]-R*.8,hd[1]-R*.55];c.beginPath();c.moveTo(a[0],a[1]-R*.25);c.quadraticCurveTo(a[0]-.1*H-W*.5,a[1]-.03*H+flow*.02*H,a[0]-.07*H-W*1.25,a[1]+.2*H-W*.35+flow*.02*H);c.quadraticCurveTo(a[0]-.03*H-W*.4,a[1]+.1*H,a[0],a[1]+R*.35);c.fillStyle=hairc;c.fill()}}
  if(!back)arm(1);leg(1);leg(0);
  // Body
  if(wear==="yukata"){const sw=.012*H*flow;P.path([up(.31,-.055),up(.31,.06),up(.0,.07),[.085*H+sw,-.06*H],[-.085*H+sw*2-W*.2,-.06*H],up(.0,-.07)],low);const f=look.print||"#fff";row("print",16).forEach(([a,b,s])=>{const v=b,xx=mix(-.055,.055,a)*H*(1+v*.5);P.dot(xx,mix(-.76,-.09,v)*H,.006*H+s*.008*H,f)});P.path([up(.13,-.062),up(.13,.066),up(.05,.068),up(.05,-.066)],accent);if(back)P.path([up(.17,-.05),up(.17,.05),up(.03,.045),up(.03,-.045)],blend(accent,"#ffffff",.25))}
  else{const w=wear==="boy"?(back?.072:.058):.056,sh=wear==="boy"?.084:.066,soft=(l,f,q=.022)=>{P.path(l,f);P.line([...l,l[0]],q*H,f)};if(wear==="boy")soft([up(.02,-w*.86),up(.02,w*.86),[hip[0]+w*.86*H,hip[1]+.035*H],[hip[0]-w*.86*H,hip[1]+.035*H]],low);soft([up(.315,-sh*(back?1:.72)),up(.325,sh*(back?1:.68)),up(.03,w*(back?.95:.86)),up(-.015,w*(back?.95:.86)),up(-.015,-w*(back?.95:.86)),up(.03,-w*(back?.95:.86))],top);
    if(girlish){const n=8,b=.115*H,top_=up(.045,0),l=[[top_[0]-.062*H,top_[1]],[top_[0]+.062*H,top_[1]]],len=wear==="dress"?.31:.185,q=[];for(let i=0;i<=n;i++){const u=1-i/n;q.push([hip[0]+mix(-b*1.05-W*.55,b*.95-W*.25,u)+sin(t*4+i*1.3)*.006*H*(1+wind*2),hip[1]+(len-.05)*H-(1-u)*W*.22+(i%2?.008*H:0)])}P.path([...l,...q],wear==="dress"?top:low);if(wear==="girl")for(let i=1;i<n;i+=2)P.line([[mix(l[1][0],l[0][0],i/n),top_[1]+.02*H],[q[i][0],q[i][1]-.006*H]],.004*H,blend(low,"#000000",.25))}
    if(wear==="girl"){if(back)P.path([up(.325,-.066),up(.325,.066),up(.225,.052),up(.225,-.052)],low);else{P.path([up(.33,-.05),up(.325,.05),up(.245,.02),up(.27,-.055)],low);P.path([up(.26,.045),up(.215,.075),up(.205,.03),up(.235,.012)],accent)}}}
  // Neck and head
  P.line([neck,[hd[0],hd[1]+R*.5]],.04*H,blend(skin,"#8a5a50",.18));if(back){arm(0);arm(1)}
  c.save();c.translate(hd[0],hd[1]);c.rotate(L*.5+head);
  if(back){c.fillStyle=hairc;c.beginPath();c.ellipse(0,-R*.08,R*1.08,R*1.16,0,0,TAU);c.fill();c.restore();if(hair==="long")strands(7,.29,.05);else if(hair==="bob")strands(7,.1,.02);else if(hair==="tail"){P.dot(hd[0],hd[1]-R*.7,R*.34,accent);strands(3,.24,.03)}else if(hair==="bun"){P.dot(hd[0],hd[1]-R*1.05,R*.55,hairc);P.dot(hd[0]+R*.5,hd[1]-R*1.1,R*.2,accent)}else for(let i=0;i<7;i++){const a=PI*.12+i/6*PI*.76;P.path([[hd[0]+cos(a-.22)*R*.9,hd[1]+sin(a-.22)*R*.7],[hd[0]+cos(a)*R*1.25-W*.1,hd[1]+sin(a)*R*1.35],[hd[0]+cos(a+.22)*R*.9,hd[1]+sin(a+.22)*R*.7]],hairc)}}
  else{c.fillStyle=skin;c.beginPath();c.moveTo(-R*.55,-R*.6);c.quadraticCurveTo(R*.95,-R*1.05,R*.93,-R*.05);c.lineTo(R*1.03,R*.18);c.lineTo(R*.9,R*.3);c.quadraticCurveTo(R*.82,R*.92,R*.34,R*1);c.quadraticCurveTo(-R*.4,R*.9,-R*.62,R*.2);c.fill();
    if(blush){c.globalAlpha=.55;c.fillStyle="#ff6f7f";c.beginPath();c.ellipse(R*.5,R*.4,R*.23,R*.12,0,0,TAU);c.fill();c.globalAlpha=1}
    const shut=(t*.7%3)<.09;c.fillStyle="#2a1c33";c.beginPath();c.ellipse(R*.62,R*.1,R*.1,shut?R*.03:R*.23,0,0,TAU);c.fill();if(!shut)P.dot(R*.65,R*.02,R*.05,"#fff");P.line([[R*.44,-R*.2],[R*.76,-R*.17]],R*.07,hairc);P.line([[R*.66,R*.62],[R*.8,R*.6]],R*.05,"#b0585e");
    // Hair on top: the back of the head, then a fringe
    c.fillStyle=hairc;c.beginPath();c.moveTo(R*.86,-R*.32);c.quadraticCurveTo(R*.95,-R*1.2,-R*.05,-R*1.22);c.quadraticCurveTo(-R*1.2,-R*1.15,-R*1.1,-R*.05);c.quadraticCurveTo(-R*1.08,R*.5,-R*.72,R*(hair==="short"||hair==="spiky"?.62:.95));c.lineTo(-R*.32,R*.55);c.quadraticCurveTo(-R*.12,R*.1,-R*.08,-R*.28);c.lineTo(R*.1,R*.06);c.lineTo(R*.3,-R*.38);c.lineTo(R*.46,-R*.02);c.lineTo(R*.6,-R*.42);c.lineTo(R*.78,-R*.08);c.closePath();c.fill();
    if(hair==="spiky"||hair==="short")for(let i=0;i<5;i++){const a=PI*1.02+i*.36;P.path([[cos(a-.2)*R*1.02,sin(a-.2)*R*1.1],[cos(a)*R*(hair==="spiky"?1.55:1.3)-W*.25,sin(a)*R*(hair==="spiky"?1.5:1.28)],[cos(a+.2)*R*1.02,sin(a+.2)*R*1.1]],hairc)}
    c.globalAlpha=.22;P.line([[-R*.5,-R*.78],[R*.25,-R*.86]],R*.13,"#ffffff");c.globalAlpha=1;c.restore()}
  if(scarf){P.path([up(.355,-.05),up(.355,.05),up(.3,.055),up(.3,-.055)],scarf);const e=up(.31,-.04);P.path([e,[e[0]-.12*H-W,e[1]+.02*H+flow*.03*H],[e[0]-.13*H-W,e[1]+.08*H+flow*.03*H],[e[0],e[1]+.05*H]],scarf)}
  if(!back)arm(0);c.restore()}
// Somebody in the light of the scene. box is worked out from their size.
const cast=(P,who,light)=>{const h=who.h||360;P.lit([who.x-h*.75,who.y-h*1.14,h*1.5,h*1.2],()=>person(P,who),light)};
const twos=t=>floor(t*12)/12; // people move twelve times a second, like drawn animation. Everything behind them is smooth.
const GIRLS=[{hair:"long",hairc:"#2d2140",accent:"#e2495f"},{hair:"bob",hairc:"#8a4b2c",accent:"#2f8fd6"},{hair:"tail",hairc:"#c2793a",accent:"#e2495f"},{hair:"long",hairc:"#5a3040",accent:"#f0b429"}],BOYS=[{hair:"short",hairc:"#231d2c",wear:"boy",low:"#2b3252"},{hair:"spiky",hairc:"#4a3324",wear:"boy",low:"#33384a"},{hair:"spiky",hairc:"#1f2640",wear:"boy",low:"#2a2f45"}];
const pair=o=>({girl:{wear:"girl",...GIRLS[o.v%GIRLS.length]},boy:BOYS[(o.v>>2)%BOYS.length]});

// ---- times of day: sky from top to bottom, light, shade for people, land far and near
const DAY={sky:["#2467c9","#5aa9ee","#bfe6fb"],light:"#fff6d8",tint:"#2b4a86",k:.12,rim:"#fffbe8",far:"#7fb4d6",mid:"#4f9a6f",near:"#2f7a4e",sea:["#3f93d8","#1f6cb8"],lit:"#ffffff",shade:"#c4dcf2"};
const GOLD={sky:["#3b4a9c","#e8798a","#ffc27a"],light:"#ffd68a",tint:"#4a1f55",k:.42,rim:"#ffe2a0",far:"#a85f86",mid:"#6d3f6a",near:"#3b2350",sea:["#f39a6d","#7b4a86"],lit:"#ffd9b0",shade:"#c9728a"};
const DUSK={sky:["#141b4d","#54418f","#e07f9c"],light:"#ffb3c0",tint:"#171347",k:.55,rim:"#ff9fbe",far:"#4c3f80",mid:"#2d2a60",near:"#191842",sea:["#7a5aa6","#242559"],lit:"#b98fc4",shade:"#5a4a8c"};
const NIGHT={sky:["#050a24","#0f1c4e","#2c3a7c"],light:"#cfe0ff",tint:"#0a0d30",k:.62,rim:"#a9c4ff",far:"#1c2a5e",mid:"#111b45",near:"#0a112e",sea:["#22367c","#0a1236"],lit:"#3a4a8a",shade:"#1c2860"};
const water=(P,y,S,t,sun=800)=>{P.rect(P.x0-100,y,P.x1-P.x0+200,P.y1-y+100,P.grad(y,max(900,P.y1),...S.sea));const c=P.c;c.save();c.globalCompositeOperation="lighter";row("sea",90).forEach(([a,b,z,w])=>{const d=b*b,yy=y+4+d*(P.y1-y),near=1-min(1,abs(a-.5)*2),xx=mix(P.x0,P.x1,a),glint=max(0,sin(t*(1.2+z*2)+w*9)),toward=1-min(1,abs(xx-sun)/(130+d*420));c.globalAlpha=glint*(.1+.7*toward);P.rect(xx-(14+50*d)*(.5+z)/2,yy,(14+50*d)*(.5+z),1.5+3.5*d,S.light)});c.restore();c.globalAlpha=1};
const pole=(P,x,y,h,f)=>{P.line([[x,y],[x,y-h]],h*.022,f,"butt");for(const[u,w]of[[.93,.17],[.84,.13]])P.line([[x-w*h,y-u*h],[x+w*h,y-u*h]],h*.013,f,"butt");P.rect(x+h*.02,y-h*.78,h*.045,h*.09,f)};
const wires=(P,x,gap,y,h,f,dx)=>{const c=P.c,o=((dx%gap)+gap)%gap;for(let i=-2;i<(P.x1-P.x0)/gap+3;i++){const a=P.x0-o+i*gap;pole(P,a,y,h,f);for(const[u,w]of[[.93,.17],[.93,-.17],[.84,.13]]){c.beginPath();c.moveTo(a+w*h,y-u*h);c.quadraticCurveTo(a+w*h+gap/2,y-u*h+h*.12,a+w*h+gap,y-u*h);c.lineWidth=h*.006;c.strokeStyle=f;c.stroke()}}};
const tree=(P,x,y,h,f,lit,t,seed)=>{P.line([[x,y],[x-h*.02,y-h*.45]],h*.07,blend(f,"#000000",.4),"butt");P.line([[x,y-h*.3],[x+h*.16,y-h*.55]],h*.035,blend(f,"#000000",.4));const l=row("tree"+seed,16);for(const q of[0,1])l.forEach(([a,b,z],i)=>{const w=a*TAU,r=h*(.11+z*.07);P.dot(x+cos(w)*h*.27*b**.5+sin(t*1.2+i)*h*.004-q*r*.2,y-h*.68+sin(w)*h*.2*b**.5-q*r*.28,r*(q?.72:1),q?lit:f)})};
const grass=(P,y,n,h,f,t,seed="g",x0=P.x0-20,x1=P.x1+20)=>{const c=P.c;c.fillStyle=f;c.beginPath();row(seed,n).forEach(([a,b,z])=>{const x=mix(x0,x1,a),w=3+z*4,s=sin(t*1.8+x*.01+b*3)*h*.18+h*.12,q=h*(.5+z*.7);c.moveTo(x-w,y+4);c.quadraticCurveTo(x+s*.3,y-q*.6,x+s,y-q);c.quadraticCurveTo(x+w+s*.3,y-q*.5,x+w,y+4)});c.fill()};
const flash=(P,a,f="#ffffff")=>{if(a>0){P.c.globalAlpha=min(1,a);P.rect(P.x0-50,P.y0-50,P.x1-P.x0+100,P.y1-P.y0+100,f);P.c.globalAlpha=1}};
// One firework: a rocket goes up, bursts, hangs and falls. u: 0 to 1 through its life.
const PAL=["#ff6f91","#ffd35a","#7fe3ff","#c79bff","#8dffb0","#ff9f55"];
function burst(P,x,y,R,u,col,seed,kind=0){const c=P.c;if(u<0||u>1)return;const e=out(u*1.7),a=u<.55?1:1-(u-.55)/.45,n=kind===1?70:54;c.save();c.globalCompositeOperation="lighter";P.glow(x,y,R*(1.5-u*.4),col,.75*(1-u)**1.4);
  row("fw"+seed%7,n).forEach(([p,q,z,w],i)=>{const an=i/n*TAU+p*.1,rr=kind===2?R*(.92+q*.08):R*(.25+.75*q**.5),k=e*rr,x1=x+cos(an)*k,y1=y+sin(an)*k*.98+u*u*R*(kind===1?.75:.32),b=max(0,e-.22)*rr,x0=x+cos(an)*b,y0=y+sin(an)*b*.98+max(0,u-.08)**2*R*(kind===1?.7:.3);c.globalAlpha=a*(u>.4?.45+.55*max(0,sin(u*60+w*20)):1);P.line([[x0,y0],[x1,y1]],R*(kind===1?.007:.011),z>.72?"#ffffff":col);P.dot(x1,y1,R*.013,"#fff")});c.restore();c.globalAlpha=1}
const rocket=(P,x,y0,y1,u,col)=>{if(u<=0||u>=1)return;const y=mix(y0,y1,out(u)),c=P.c;c.globalAlpha=1-u*.4;P.line([[x+sin(u*18)*2,y+70*(1-u)+12],[x,y]],3,col);P.glow(x,y,26,"#fff3c4",.9);c.globalAlpha=1};
// A show of them on the beat: one goes off every second beat, a big one every eighth
function fireworks(P,t,o,{x=800,y=250,w=620,R=190,from=640}={}){let light=0,tone="#ffffff";const per=o.per*2;for(let i=floor(t/per)+1;i>=max(0,floor(t/per)-3);i--){const [a,b,z,k]=row("show"+o.v,64)[i%64],at=i*per,big=i%4===0,col=PAL[(i*5+o.v)%PAL.length],px=x+(big?(a-.5)*.3:(i%2?1:-1)*(.25+a*.65))*w*(P.tall?.5:1),py=y+(big?-10:(b-.4)*150),life=big?2.6:1.9;rocket(P,px,from,py,(t-at+.75)/.75,col);const u=(t-at)/life;if(u>=0&&u<1){burst(P,px,py,R*(big?1.5:.72+z*.35),u,col,i,big?1+(i>>2)%2:floor(k*3));const l=(1-u)**2*(big?1:.6);if(l>light){light=l;tone=col}}}return{light,tone}}
const crowdRow=(P,y,h,n,f,t,seed,bob=0)=>{for(const[a,b,z,w]of row(seed,n)){const x=mix(P.x0-30,P.x1+30,a),q=h*(.84+b*.3),yy=y-bob*abs(sin(w*9))*5;P.dot(x,yy-q,q*.135,f);if(z>.6)P.dot(x+q*.02,yy-q*1.14,q*.065,f);const c=P.c;c.fillStyle=f;c.beginPath();c.moveTo(x-q*.3,yy+h);c.bezierCurveTo(x-q*.31,yy-q*.62,x-q*.22,yy-q*.76,x-q*.06,yy-q*.8);c.lineTo(x-q*.055,yy-q*.95);c.lineTo(x+q*.055,yy-q*.95);c.lineTo(x+q*.06,yy-q*.8);c.bezierCurveTo(x+q*.22,yy-q*.76,x+q*.31,yy-q*.62,x+q*.3,yy+h);c.fill();}};

// ================ Summer romance ================
const ROMANCE={
  // A slope down to the sea. They pass each other, and the wind takes her hat.
  meet:[(P,t,o)=>{const S=[DAY,GOLD][o.v>>1&1],{girl,boy}=pair(o),u=t/12,k=twos(t),gust=ease((t-3.2)/1.2)*(1-ease((t-9)/3)*.6);
    P.sky(...S.sky);P.glow(1180,120,520,S.light,.5);P.cam(1.04+.05*u,-30*u,0,()=>{P.cloud(420-t*5,480,620,3,S.lit,S.shade);P.cloud(1220-t*7,505,520,8,S.lit,S.shade,.95);water(P,470,S,t,1180);P.hills(486,46,210,2,S.far,900);
      // The road, its wall and rail
      P.path([[P.x0-80,P.y1+60],[P.x0-80,640],[P.x1+80,560],[P.x1+80,P.y1+60]],blend(S===DAY?"#c9c4bd":"#9a6a78","#ffffff",.1));P.path([[P.x0-80,640],[P.x1+80,560],[P.x1+80,590],[P.x0-80,672]],S===DAY?"#eef1f4":"#d99a8f");for(let i=0;i<15;i++){const x=i*130-60;P.line([[x,652-x*.05+8],[x,590-x*.05]],7,"#ffffff","butt")}P.line([[P.x0-80,600],[P.x1+80,518]],8,"#ffffff","butt");
      P.c.globalAlpha=.28;P.path([[P.x0-80,P.y1+60],[P.x0-80,800],[P.x0+260,770],[P.x0+520,P.y1+60]],S.tint);P.c.globalAlpha=1;
      wires(P,0,760,700,560,blend(S.near,"#101830",.4),380);
      const gx=mix(1090,560,ease(u*1.35)),bx=mix(430,960,ease(u*1.35)),L={tint:S.tint,k:S.k,rim:S.rim,ex:1,edge:3.5},pass=clamp(1-abs(t-6)/2.4),stop=ease((t-7.2)/1.3),look=t>9;
      cast(P,{x:bx,y:826,h:430,dir:look?-1:1,look:{...boy,top:"#ffffff"},t:k,wind:.25+gust*.5,pose:stop>.6?{...STAND(k)}:WALK(k*5.4),blush:look},L);
      cast(P,{x:gx,y:850,h:400,dir:look?1:-1,look:{...girl,wear:"dress",top:S===DAY?"#ffffff":"#fff0e0"},t:k,wind:.3+gust*.9,pose:stop>.6?{...STAND(k),arms:[[2.5,.7],[-.1,.15]]}:{...WALK(k*5.2),...(gust>.3?{arms:[[2.6,.6],[-.2,.2]]}:{})},blush:look},L);
      // The hat
      const hu=clamp((t-3.6)/8.4),hx=gust>.05?mix(gx-10,1330,hu**1.2)+sin(t*2)*30*hu:gx-6,hy=hu>0?mix(438,120,out(hu*1.2))+sin(t*2.6)*26*hu:436,c=P.c;c.save();c.translate(hx,hy);c.rotate(hu>0?sin(t*2.2)*.6+hu*5:-.08);c.fillStyle="#ffe9a8";c.beginPath();c.ellipse(0,6,56,12,0,0,TAU);c.fill();c.beginPath();c.ellipse(0,-6,29,24,0,PI,TAU);c.fill();P.rect(-29,-9,58,9,girl.accent);c.restore()});
    P.drift(t,26,{col:S===DAY?"#ffffff":"#ffe0b0",vx:-190-gust*320,vy:24,size:6,a:.75,seed:"meet"});P.glow(1180,60,760,S.light,.22+.05*sin(t))},
  // An empty classroom. The curtain lifts, and somebody already sits at the window.
  (P,t,o)=>{const S=[DAY,GOLD][o.v>>1&1],{girl,boy}=pair(o),u=t/12,k=twos(t),c=P.c,wall=S===DAY?"#d8e2ea":"#c98f86",dark=S===DAY?"#7d8fa6":"#6a3f5c";
    P.cam(1.02+.08*u,-20*u,10*u,()=>{P.rect(P.x0-90,P.y0-90,P.x1-P.x0+180,P.y1-P.y0+180,wall);
      // Windows full of sky
      for(let i=-1;i<4;i++){const x=120+i*440;c.save();c.beginPath();c.rect(x,130,400,470);c.clip();c.fillStyle=P.grad(130,600,...S.sky.slice(0,3));c.fillRect(x,130,400,470);P.cloud(x+140-t*4+i*70,560,430,i+4,S.lit,S.shade);P.hills(590,34,130,i,S.far);c.restore();for(const q of[0,200,400])P.rect(x+q-7,130,14,470,S===DAY?"#f7fafc":"#f3c6a5");P.rect(x-7,122,414,16,S===DAY?"#f7fafc":"#f3c6a5");P.rect(x-20,598,440,20,S===DAY?"#f7fafc":"#e8b090")}
      P.rect(P.x0-90,618,P.x1-P.x0+180,P.y1-500,P.grad(618,P.y1,dark,blend(dark,"#20142c",.55)));
      c.save();c.globalCompositeOperation="lighter";for(let i=0;i<4;i++){const x=60+i*440;c.globalAlpha=.2+.05*sin(t+i);P.path([[x,618],[x+380,618],[x+60,P.y1+60],[x-420,P.y1+60]],S.light)}c.restore();
      const desk=(x,y,s)=>{const f=S===DAY?"#c89a63":"#a5645a";P.path([[x-90*s,y],[x+90*s,y],[x+104*s,y+18*s],[x-104*s,y+18*s]],f);for(const q of[-84,84])P.line([[x+q*s,y+18*s],[x+q*s*1.04,y+150*s]],6*s,blend(dark,"#000000",.4),"butt")};
      desk(300,640,.9);desk(1330,640,.9);
      const L={tint:S.tint,k:S.k+.16,rim:S.rim,ex:0,ey:-1,edge:4};
      // She sits sideways at the window and turns
      const turn=ease((t-5.5)/1.2);P.line([[640,640],[640,850]],9,"#5a4638","butt");P.line([[735,742],[735,850]],9,"#5a4638","butt");P.line([[628,742],[748,742]],14,S===DAY?"#c89a63":"#a5645a");cast(P,{x:690,y:985,h:520,dir:turn>.5?-1:1,look:girl,t:k,wind:.35+.35*max(0,sin(t*.9)),pose:{legs:[[1.45,-1.5],[1.35,-1.45]],arms:turn>.5?[[.35,.75],[.25,.8]]:[[.7,.95],[.55,.9]],lean:.03},head:-.06+.05*sin(t*.6),blush:turn>.6},L);desk(900,700,1.05);
      // The curtain
      const cx=1180,w=210+90*sin(t*.8);c.globalAlpha=.86;c.beginPath();c.moveTo(cx+170,110);c.lineTo(cx-70,110);for(let i=0;i<=10;i++){const v=i/10;c.lineTo(cx-70-v*v*w-sin(t*2.2+v*5)*26*v,110+v*500-v*v*70)}for(let i=10;i>=0;i--){const v=i/10;c.lineTo(cx+170-v*20-sin(t*1.8+v*4)*12*v,110+v*520)}c.fillStyle=P.grad(110,620,"#ffffff",S===DAY?"#e3eefa":"#ffdcc0");c.fill();for(let i=1;i<5;i++){c.beginPath();for(let j=0;j<=10;j++){const v=j/10,x=mix(cx-70-v*v*w-sin(t*2.2+v*5)*26*v,cx+170-v*20,i/5),y=110+v*510-v*v*70*(1-i/5);j?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=fade(S.shade,.7);c.lineWidth=5;c.stroke()}c.globalAlpha=1;
      // He stops in the door, close to us
      cast(P,{x:mix(170,300,ease(u*2)),y:1130,h:860,dir:1,back:true,look:boy,t:k,wind:.15},{tint:S.tint,k:S.k+.4,rim:S.rim,ex:1,ey:-.4,edge:5})});
    P.drift(t,40,{col:S.light,vx:-14,vy:-9,size:2.6,round:true,a:.7,sway:16,seed:"dust"})}],

  // From the river bank: two backs, a sky full of fireworks, and all of it again in the water
  fireworks:[(P,t,o)=>{const{girl}=pair(o),k=twos(t),c=P.c,u=t/12;P.sky("#040720","#0c1542","#2a2a6a");P.stars(t,.7);P.cam(1.0+.05*u,0,14*u,()=>{const F=fireworks(P,t,o,{x:800,y:230,w:760,R:200,from:600});
      P.hills(600,54,170,5,"#0a1034");row("town",60).forEach(([a,b,z])=>{c.globalAlpha=.5+.5*sin(t*z+b*9)*.4;P.rect(mix(P.x0,P.x1,a),574+b*26,4,4,z>.5?"#ffd37a":"#ffeec4")});c.globalAlpha=1;
      water(P,602,NIGHT,t,800);c.save();c.beginPath();c.rect(P.x0-90,604,P.x1-P.x0+180,240);c.clip();c.globalAlpha=.5;c.translate(0,1206);c.scale(1,-1);for(let i=0;i<9;i++){c.save();c.beginPath();c.rect(P.x0-90,330+i*32,P.x1-P.x0+180,26);c.clip();c.translate(sin(t*2+i)*9,0);fireworks(P,t,o,{x:800,y:380,w:760,R:190,from:602});c.restore()}c.restore();c.globalAlpha=1;
      P.path([[P.x0-90,P.y1+60],[P.x0-90,790],[500,762],[1100,762],[P.x1+90,790],[P.x1+90,P.y1+60]],"#0a0d26");grass(P,790,150,46,"#0d1230",t);
      const near=ease((t-5)/4),L={tint:"#0a0a30",k:.5-.22*F.light,rim:F.light>.08?F.tone:"#8aa0ff",ex:0,ey:-1,edge:4};
      cast(P,{x:mix(705,722,near),y:905,h:440,back:true,look:{...BOYS[(o.v>>2)%3],wear:"yukata",low:"#26345e",accent:"#c9ccd8",print:"#3a4a7c"},t:k,wind:.12,head:.06*near,pose:{...STAND(k),arms:[[.1,.1],[-.12,.05]]}},L);
      cast(P,{x:mix(890,866,near),y:905,h:404,back:true,look:{...girl,hair:"bun",wear:"yukata",low:["#e86a8a","#5a6fd0","#f2f0ff"][o.v%3],accent:["#ffe08a","#ffd35a","#e2495f"][o.v%3],print:["#ffd9e4","#dfe6ff","#ff9fb4"][o.v%3]},t:k,wind:.12,head:-.2*near,pose:STAND(k+1)},L);
      grass(P,P.y1+16,90,96,"#050818",t,"g2");P.glow(800,250,1100,F.tone,.16*F.light)})},
  // A festival street under lanterns. They're holding hands so they don't lose each other.
  (P,t,o)=>{const{girl}=pair(o),k=twos(t),c=P.c,u=t/12;P.sky("#080824","#1b1550","#5a2a6a");P.stars(t,.5,70);P.cam(1.02+.1*u,0,0,()=>{const F=fireworks(P,t,o,{x:800,y:170,w:560,R:165,from:470});
      // The gate at the end
      const g="#c23a3f",gate=(x,y,s)=>{P.path([[x-190*s,y-250*s],[x-215*s,y-282*s],[x+215*s,y-282*s],[x+190*s,y-250*s]],blend(g,"#2a0a20",.25));P.rect(x-150*s,y-215*s,300*s,20*s,g);for(const q of[-120,120])P.rect(x+(q-13)*s,y-250*s,26*s,250*s,g);P.rect(x-16*s,y-250*s,32*s,40*s,g)};P.hills(520,40,120,3,"#120e36");gate(800,560,.95);P.glow(800,470,340,"#ff9a5a",.5);
      P.path([[P.x0-90,P.y1+80],[690,556],[910,556],[P.x1+90,P.y1+80]],P.grad(556,P.y1,"#8a4a4e","#2a1636"));
      // Stalls on both sides, getting closer
      for(const side of[-1,1])for(let i=0;i<5;i++){const z=1/(1+(4-i)*.85),x=800+side*(110+560*z),y=556+350*z*z*1.05+20*z,w=330*z,q=250*z,col=["#e2495f","#2f8fd6","#f0a429","#3aa876","#b05fd0"][(i+(side>0?2:0))%5];P.rect(x-w/2,y-q*.62,w,q*.66,"#2b1530");P.rect(x-w/2,y-q*.28,w,q*.3,blend(col,"#2a1030",.45));P.glow(x,y-q*.45,w*.62,"#ffb45e",.65);for(let j=0;j<6;j++)P.path([[x-w*.56+j*w*1.12/6,y-q],[x-w*.56+(j+1)*w*1.12/6,y-q],[x-w*.62+(j+1)*w*1.24/6,y-q*.64],[x-w*.62+j*w*1.24/6,y-q*.64]],j%2?"#fff1e0":col);for(let j=0;j<5;j++)P.dot(x-w*.4+j*w*.2,y-q*.36,8*z+3,["#ff8fa8","#ffe08a","#9fe0ff"][j%3])}
      // Lanterns on ropes
      for(let i=0;i<4;i++){const z=.35+i*.24,y=330-i*92,w=300+i*260;c.beginPath();c.moveTo(800-w,y-30*z);c.quadraticCurveTo(800,y+70*z,800+w,y-30*z);c.strokeStyle="#1a0c26";c.lineWidth=3*z+1;c.stroke();const n=7+i;for(let j=0;j<=n;j++){const v=j/n,x=800-w+2*w*v,yy=y-30*z+100*z*2*v*(1-v)+sin(t*1.5+j+i)*3,p=1+.12*(1-o.beat)*((j+o.n)%2?1:0);P.glow(x,yy+20*z,64*z*p,"#ff7a3c",.75);c.fillStyle=j%3===1?"#fff0cf":"#ff5a3c";c.beginPath();c.ellipse(x,yy+20*z,15*z,20*z,0,0,TAU);c.fill();P.rect(x-8*z,yy-2*z,16*z,4*z,"#2a1020");P.rect(x-8*z,yy+38*z,16*z,4*z,"#2a1020")}}
      crowdRow(P,610,64,26,"#2a1434",t,"c1",.6);
      const bob=k*4.6,L={tint:"#1c0a34",k:.4,rim:F.light>.25?F.tone:"#ffb46a",ex:0,ey:-1,edge:4};
      cast(P,{x:698,y:900,h:455,back:true,look:{...BOYS[(o.v>>2)%3],wear:"yukata",low:"#2a3a66",accent:"#d8dbe6",print:"#41528a"},t:k,wind:.1,pose:{...WALK(bob),arms:[[.42,-.1],[-.2,.1]],legs:WALK(bob).legs.map(l=>l.map(x=>x*.25))}},L);
      cast(P,{x:884,y:905,h:415,back:true,look:{...girl,hair:"bun",wear:"yukata",low:["#f07a98","#6a7fe0","#fff3f3"][o.v%3],accent:["#ffe08a","#ffd35a","#e2495f"][o.v%3],print:["#ffe3ea","#e4eaff","#ff9fb4"][o.v%3]},t:k,wind:.1,head:-.14*sin(t*.7),pose:{...WALK(bob+1),arms:[[.12,.1],[-.46,.1]],legs:WALK(bob+1).legs.map(l=>l.map(x=>x*.25))}},L);
      crowdRow(P,P.y1+150,250,7,"#0f0720",t,"c3",.5)});P.drift(t,30,{col:"#ffb46a",vx:16,vy:-40,size:3,round:true,a:.8,seed:"em"})}],

  // The school roof at sunset. The wind, the fence, and nobody else.
  confess:[(P,t,o)=>{const S=[GOLD,DUSK][o.v>>1&1],{girl,boy}=pair(o),k=twos(t),c=P.c,u=t/12,say=ease((t-4)/1.5),hb=(1-o.beat)**3;
    P.sky(...S.sky);const sy=mix(430,500,u);if(S===DUSK)P.stars(t,.45,80);P.cam(1.0+.16*ease(u),0,-18*u,()=>{P.rays(800,sy,14,1200,S.light,.16,t*.03);P.glow(800,sy,560,S.light,.75);P.dot(800,sy,92,S===GOLD?"#fff3cf":"#ffd0c8");P.cloud(330-t*3,470,520,11,S.lit,S.shade,.9);P.cloud(1320-t*4,450,600,6,S.lit,S.shade,.9);
      row("city",46).forEach(([a,b,z],i)=>{const x=mix(P.x0-40,P.x1+20,i/46),h=40+b*120*(z>.75?1.6:1);P.rect(x,590-h,(P.x1-P.x0)/38,h+60,blend(S.far,S.mid,z));for(let j=0;j<3;j++)if(row("win",46)[i][j]>.5)P.rect(x+8+j*9,590-h+14+j*17,5,7,fade(S.light,.8))});
      // Fence
      const f=blend(S.near,"#000000",.2);c.save();c.globalAlpha=.75;c.strokeStyle=f;c.lineWidth=2;c.beginPath();for(let x=P.x0-400;x<P.x1+300;x+=26){c.moveTo(x,350);c.lineTo(x+330,680);c.moveTo(x+330,350);c.lineTo(x,680)}c.save();c.beginPath();c.rect(P.x0-100,350,P.x1-P.x0+200,330);c.clip();c.beginPath();for(let x=P.x0-400;x<P.x1+300;x+=26){c.moveTo(x,350);c.lineTo(x+330,680);c.moveTo(x+330,350);c.lineTo(x,680)}c.stroke();c.restore();c.restore();for(let x=80;x<1700;x+=240)P.line([[x,330],[x,690]],9,f,"butt");P.line([[P.x0-90,350],[P.x1+90,350]],8,f,"butt");
      P.rect(P.x0-90,680,P.x1-P.x0+180,P.y1-600,P.grad(680,P.y1,blend(S.mid,S.light,.35),S.near));c.save();c.globalCompositeOperation="lighter";c.globalAlpha=.35;P.path([[720,682],[880,682],[1040,P.y1+60],[560,P.y1+60]],S.light);c.restore();
      c.globalAlpha=.45;for(const[x,w]of[[620,-150],[985,150]])P.path([[x-28,850],[x+28,850],[x+w+70,P.y1+90],[x+w-70,P.y1+90]],S.tint);c.globalAlpha=1;
      const L=e=>({tint:S.tint,k:S.k+.06,rim:S.rim,ex:e,ey:-.4,edge:5}),bow=say*(1-ease((t-7.4)/1));
      cast(P,{x:620,y:862,h:470,dir:1,look:{...boy,top:"#ffffff"},t:k,wind:.35,blush:true,pose:{...STAND(k),lean:.34*bow,arms:[[.1+.5*bow,.1],[-.08,.12]]},head:.2*bow},L(1));
      cast(P,{x:975,y:862,h:432,dir:-1,look:girl,t:k,wind:.65+.2*sin(t*1.3),blush:t>5,pose:{...STAND(k+2),arms:t>5.4?[[.55,2.1],[.5,2.0]]:[[.1,.15],[-.05,.1]]},head:t>8?.1:-.02},L(-1));
      P.glow(800,600,260+190*hb,"#ff8fa8",say*(.12+.3*hb))});
    P.drift(t,34,{col:S===GOLD?"#ffd9c0":"#ffb3cf",vx:-170,vy:46,size:8,a:.9,seed:"pet"})},
  // Under the big tree on the hill, fireflies all around
  (P,t,o)=>{const S=[DUSK,NIGHT][o.v>>1&1],{girl,boy}=pair(o),k=twos(t),c=P.c,u=t/12,hb=(1-o.beat)**3,near=ease((t-6)/2.5);
    P.sky(...S.sky);P.stars(t,.85,170);const m=S===NIGHT;P.glow(m?1130:470,200,300,m?"#cfe0ff":"#ffc0b0",.6);if(m)P.dot(1130,200,54,"#f4f7ff");P.cam(1.02+.12*ease(u),0,-12*u,()=>{P.hills(600,70,260,4,S.far);P.hills(660,50,200,6,S.mid);row("vill",30).forEach(([a,b,z])=>{P.glow(mix(P.x0,P.x1,a),640+b*30,12,"#ffd37a",.8*(.7+.3*sin(t*z*3+b*9)))});
      c.beginPath();c.moveTo(P.x0-90,P.y1+80);c.lineTo(P.x0-90,870);c.quadraticCurveTo(800,650,P.x1+90,870);c.lineTo(P.x1+90,P.y1+80);c.fillStyle=P.grad(700,P.y1,blend(S.near,"#2f7a5e",.28),S.near);c.fill();
      // The tree
      const bark=blend(S.near,"#1a0f22",.4),w=sin(t*.9)*6;c.beginPath();c.moveTo(1080,790);c.quadraticCurveTo(1120,560,1060,330);c.lineTo(1150,300);c.quadraticCurveTo(1190,560,1260,790);c.fillStyle=bark;c.fill();P.line([[1110,430],[930,250]],36,bark);P.line([[1140,400],[1330,230]],34,bark);for(const q of[0,1])row("crown",46).forEach(([a,b,z],i)=>{const an=a*TAU,r=70+z*62;P.dot(1090+cos(an)*430*b**.6+w*(1+z)-q*18,190+sin(an)*170*b**.6-q*24,r*(q?.72:1),q?blend(S.near,"#4f8f8a",.34):blend(S.near,"#1f4a52",.4))});
      // Lights hanging from it
      for(let i=0;i<9;i++){const x=720+i*84,y=350+40*sin(i*2.1)+(i%3)*22,s=sin(t*1.1+i)*7;P.line([[x,y-120],[x+s,y]],1.6,fade("#ffffff",.35));P.glow(x+s,y+8,46*(1+.25*hb*((i+o.n)%2)),"#ffcf7a",.85);P.dot(x+s,y+8,7,"#fff4d0")}
      grass(P,800,140,40,blend(S.near,"#2f7a5e",.35),t,"gt",P.x0,P.x1);
      const L=e=>({tint:S.tint,k:S.k-.14,rim:"#ffd59a",ex:e*.3,ey:-1,edge:4});
      cast(P,{x:mix(650,676,near),y:850,h:440,dir:1,look:{...boy,top:"#ffffff"},t:k,wind:.2,blush:true,pose:{...STAND(k),arms:near>.1?[[.4+.62*near,.25],[-.05,.1]]:[[.06,.12],[-.06,.12]]}},L(1));
      cast(P,{x:mix(960,908,near),y:850,h:404,dir:-1,look:{...girl,wear:"dress",top:"#fff4f0"},t:k,wind:.28,blush:true,pose:{...STAND(k+1),arms:near>.1?[[.4+.62*near,.2],[-.05,.1]]:[[.5,2.1],[.45,2]]},head:.05*near},L(-1));
      P.glow(792,650,120+150*hb,"#ffd08a",near*(.25+.5*hb))});
    row("fly",44).forEach(([a,b,z,w])=>{const x=mix(P.x0,P.x1,a)+sin(t*(.4+z*.5)+w*9)*70,y=mix(430,P.y1,b)+cos(t*(.5+w*.4)+z*9)*46,on=max(0,sin(t*(1+z)+w*12));P.glow(x,y,20+z*16,"#d8ff8a",on*.9);P.dot(x,y,2.4,fade("#fbffd8",on))})}],

  // Along the tracks, with the train right beside them
  station:[(P,t,o)=>{const S=[DAY,GOLD,GOLD,DUSK][o.v>>1&3],{girl,boy}=pair(o),k=twos(t),c=P.c,sp=t*620,who=o.v&1?girl:boy;
    P.sky(...S.sky);P.glow(1080,430,620,S.light,.7);P.cloud(300-t*9,540,680,2,S.lit,S.shade);P.cloud(1300-t*12,560,600,9,S.lit,S.shade);P.cam(1.03,sin(t*13)*2,cos(t*11)*2,()=>{P.hills(560,80,300,1,S.far,sp*.05);P.hills(600,56,170,3,S.mid,sp*.14);
      // Town rushing by
      const W=2300,near=row("houses",18);near.forEach(([a,b,z],i)=>{const x=P.x0-300+(((i*130-sp*.3)%W)+W)%W,h=60+b*70,f=blend(S.mid,S.near,.4+z*.5);P.rect(x,640-h,112,h+20,f);P.path([[x-10,640-h],[x+56,640-h-38],[x+122,640-h]],blend(f,"#000000",.25));P.rect(x+22,640-h+22,20,18,fade(S.light,z>.4?.9:.25));P.rect(x+66,640-h+22,20,18,fade(S.light,b>.5?.9:.25))});
      // The train
      const tr=mix(-260,520,ease(t/12)),y=684,body=["#f4f6fa","#ffe9c9","#e9eef8"][o.v%3],band=["#2f8fd6","#e2495f","#3aa876"][o.v%3];for(let i=-1;i<4;i++){const x=tr+i*745-400;P.rect(x,y-214,732,196,S===DAY?body:blend(body,S.tint,.35));P.rect(x,y-96,732,26,band);P.rect(x+6,y-222,720,12,blend(S.near,"#000000",.2));for(let j=0;j<7;j++){const wx=x+34+j*98;P.rect(wx,y-188,78,74,S===DAY?"#9fd0ee":"#ffe3a0");c.globalAlpha=.5;P.path([[wx+16,y-188],[wx+40,y-188],[wx+18,y-114],[wx,y-114],[wx,y-140]],"#ffffff");c.globalAlpha=1;if(row("rider",30)[(i+2)*7+j]?.[0]>.6)P.path([[wx+22,y-114],[wx+28,y-146],[wx+50,y-146],[wx+56,y-114]],blend(S.tint,"#000000",.3))}for(let j=0;j<4;j++)P.dot(x+90+j*182,y-12,20,"#1d1c2a")}
      // One of them at the window
      const wx=tr+1090+34+98-400;P.rect(wx,y-188,78,74,"#fff2c8");c.save();c.beginPath();c.rect(wx,y-188,78,74);c.clip();person(P,{x:wx+38,y:y+118,h:300,dir:-1,look:o.v&1?boy:girl,t:k,wind:.1,pose:{...STAND(k),arms:[[2.6,.3],[0,0]]}});c.restore();
      P.rect(P.x0-90,y+6,P.x1-P.x0+180,10,"#5a5a6c");wires(P,0,680,y+40,520,blend(S.near,"#0a0a18",.4),sp*.75);
      P.rect(P.x0-90,y+38,P.x1-P.x0+180,P.y1-y+60,P.grad(y+38,P.y1,blend(S.mid,S.light,.25),S.near));const M=2100;row("dash",26).forEach(([a,b,z])=>{const x=P.x0-300+(((a*M-sp*(.9+b*.6))%M)+M)%M;c.globalAlpha=.5;P.rect(x,y+66+b*(P.y1-y-60),90+z*160,3+b*7,blend(S.near,S.light,.5));c.globalAlpha=1});
      const f=k*13.5;c.globalAlpha=.35;c.fillStyle=S.tint;c.beginPath();c.ellipse(760,872,130,15,0,0,TAU);c.fill();c.globalAlpha=1;
      cast(P,{x:760+sin(t*.8)*24,y:866,h:480,dir:1,look:{...who,...(who===boy?{top:"#ffffff"}:{})},t:k,wind:1,pose:RUN(f)},{tint:S.tint,k:S.k,rim:S.rim,ex:1,ey:-.5,edge:5});
      row("near",12).forEach(([a,b,z])=>{const x=P.x0-400+(((a*3000-sp*2.2)%3000)+3000)%3000;grass(P,P.y1+10,9,120+b*70,blend(S.near,"#000000",.35),t,"n"+floor(b*9),x,x+170)})});
    c.save();c.globalCompositeOperation="lighter";row("speed",18).forEach(([a,b,z])=>{const x=P.x1+300-((t*2600*(.6+z)+a*4000)%(P.x1-P.x0+1200));c.globalAlpha=.16+.1*z;P.rect(x,mix(P.y0,P.y1,b),220+z*260,2+z*2,"#ffffff")});c.restore();c.globalAlpha=1},
  // The platform. The doors are about to close.
  (P,t,o)=>{const S=[GOLD,DUSK,NIGHT,DUSK][o.v>>1&3],{girl,boy}=pair(o),k=twos(t),c=P.c,u=t/12,dash=ease((t-.2)/6.6),got=t>6.9,hb=(1-o.beat)**3;
    P.sky(...S.sky);if(S!==GOLD)P.stars(t,.6,90);P.glow(260,460,640,S.light,.7);P.cam(1.02+.13*ease((t-5)/5),0,0,()=>{P.hills(560,60,220,7,S.far);P.hills(600,40,150,2,S.mid);
      // The train on the right, light pouring out of the open door
      const body=S===NIGHT?"#aeb8d8":"#f1dccb";P.rect(890,250,1300,470,P.grad(250,720,body,blend(body,S.tint,.35)));P.rect(890,560,1300,40,["#e2495f","#2f8fd6"][o.v&1]);P.rect(890,238,1300,20,blend(S.near,"#000000",.3));for(const x of[1240,1470])P.rect(x,320,180,180,"#ffeebc");P.rect(960,300,196,420,P.grad(300,720,"#fff0c4","#ffd79a"));P.rect(1050,300,3,420,"#e8c88a");for(const x of[946,1156])P.rect(x,300,14,420,blend(body,"#000000",.3));P.glow(1058,520,380,"#ffcf80",.28);for(let j=0;j<4;j++){P.line([[980+j*48,300],[980+j*48+sin(t*2+j)*3,362]],3,"#a5865a");c.strokeStyle="#a5865a";c.lineWidth=5;c.beginPath();c.arc(980+j*48+sin(t*2+j)*4,374,12,0,TAU);c.stroke()}
      // Roof, clock and platform
      P.path([[P.x0-90,150],[900,205],[900,238],[P.x0-90,196]],blend(S.near,"#000000",.25));for(const x of[180,560])P.rect(x,190,22,560,blend(S.near,"#000000",.15));for(const x of[330,700]){P.rect(x-60,212,120,9,"#fff8dd");P.glow(x,222,190,"#ffe9b0",.5)}P.line([[440,190],[440,262]],5,S.near);P.dot(440,300,40,blend(S.near,"#000000",.2));P.dot(440,300,33,"#fffaf0");P.line([[440,300],[440+sin(t*.5)*22,300-cos(t*.5)*22]],4,"#22202c");P.line([[440,300],[454,290]],5,"#22202c");
      P.path([[P.x0-90,740],[P.x1+90,740],[P.x1+90,P.y1+80],[P.x0-90,P.y1+80]],P.grad(740,P.y1,blend(S.mid,S.light,.38),S.near));P.rect(P.x0-90,752,P.x1-P.x0+180,16,"#ffd35a");c.save();c.globalCompositeOperation="lighter";c.globalAlpha=.4;P.path([[960,742],[1156,742],[1080,P.y1+80],[640,P.y1+80]],"#ffdf9a");c.restore();
      const L=e=>({tint:S.tint,k:S.k,rim:e>0?"#ffe6ac":S.rim,ex:e,ey:-.3,edge:5}),hx=mix(120,800,dash),pull=ease((t-7)/1.4);
      cast(P,{x:1050,y:752,h:400,dir:-1,look:o.v&1?boy:girl,t:k,wind:.2,blush:got,pose:{...STAND(k),lean:got?.18:0,arms:got?[[1.35,.05],[-.1,.2]]:t>4.2?[[1.1,.5],[-.1,.2]]:[[.4,2],[.35,2]]}},{tint:"#4a2a50",k:.2,rim:"#fff2c8",ex:1,ey:-.3,edge:4});
      cast(P,{x:hx+70*pull,y:852,h:470,dir:1,look:o.v&1?girl:{...boy,top:"#ffffff"},t:k,wind:got?.35:1,blush:got,pose:got?{...STAND(k),lean:.12,arms:[[1.42,.12],[-.3,.3]],legs:[[.35,-.3],[-.35,-.15]]}:RUN(k*13)},L(1));
      if(got)P.glow(958,560,80+110*hb+260*max(0,1-(t-6.9)*1.4),"#ffd890",.5);
      crowdRow(P,P.y1+165,280,5,blend(S.near,"#000000",.45),t,"pl",.2)});
    P.drift(t,26,{col:S.rim,vx:-120,vy:30,size:6,a:.7,seed:"sta"});flash(P,.7*max(0,1-abs(t-6.95)*5),"#fff6dd")}]};

// ================ The OP and the ED: the same cuts for every anime, with its own scenes and colors ================
const TONES={romance:["#ff6f91","#ffd35a","#4aa8e8","#fff3e6"],tournament:["#ff5a3c","#ffd60a","#1c1c2e","#fff6e0"],end:["#e0364c","#ff9f55","#15122e","#ffe9dc"],world:["#3aa876","#ffd35a","#2a4a9c","#f2fff0"],club:["#ffb02e","#ff6f91","#3a9bd8","#fffbe8"],haunted:["#8b5cff","#7fe3b0","#120f2a","#efe8ff"],space:["#4a7bff","#7fe3ff","#0a0d30","#eaf4ff"],goodbye:["#7f9bd8","#ffc4d8","#2a2f5c","#f6f2ff"],band:["#ff3f7f","#ffe14a","#1a1230","#fff0f6"]};
function word(P,s,x,y,size,f,{edge="",w=0,wide=1500}={}){const c=P.c;c.font=`800 ${size*.86}px Unbounded,"Arial Black",sans-serif`;c.textAlign="center";c.textBaseline="middle";const k=min(1,min(wide,(P.x1-P.x0)*.9)/c.measureText(s).width);c.save();c.translate(x,y);c.scale(k,k);if(edge){c.lineJoin="round";c.lineWidth=w;c.strokeStyle=edge;c.strokeText(s,0,0)}c.fillStyle=f;c.fillText(s,0,0);c.restore()}
/* An idea's signature scene (moment, which of the two, the second to stop at) for its title card and its picture, and the quiet ones its credits roll over */
const COVER={romance:["fireworks",0,5.3],tournament:["walkout",0,4],end:["sacrifice",1,4],world:["party",1,4],club:["festival",0,3.3],haunted:["last",1,7],space:["drift",0,5],goodbye:["farewell",0,8],band:["stage",1,4.15]};
const QUIET={tournament:[["training",0],["training",1]],end:[["hope",0],["before",0]],world:[["camp",1],["party",1]],club:[["walk",0],["walk",1]],haunted:[["last",1],["last",0]],space:[["message",1],["drift",1]],goodbye:[["farewell",1],["promise",1]],band:[["rehearse",1],["rehearse",0]]};
// One of its scenes as part of something bigger
const part=(P,t,o,[slot,v])=>{P.c.save();SCENES[o.idea][slot][v](P,t,{...o,slot});P.c.restore();P.c.globalAlpha=1};
// Fast cuts on the beat, flat colors, pieces of its scenes, and the title
function opening(P,t,o){const[a,b,d,l]=TONES[o.idea]||TONES.romance,k=twos(t),c=P.c,{girl,boy}=pair(o),cut=floor(o.n/4),i=(cut+o.v)%6,u=(o.n%4+o.beat)/4,last=t>13.2,hit=(1-o.beat)**3,W=P.x1-P.x0,X=P.x0;
  if(cut<1||last){const v=last?clamp((t-13.2)/2.4):clamp(t/3);if(o.idea!=="romance"&&SCENES[o.idea]){part(P,COVER[o.idea][2]-1+t*.6,o,COVER[o.idea]);P.rect(X-9,P.y0-9,W+18,P.y1-P.y0+18,"rgba(8,5,24,.42)");const z=out(v*2.2);c.globalAlpha=z;word(P,o.title,800,450-40*(1-z),190,"#ffffff",{edge:blend(a,"#000000",.12),w:34});c.globalAlpha=1;return flash(P,last?1-v*2.4:0)}P.sky(blend(d,"#0a1030",.15),blend(d,l,.45),blend(b,l,.5));P.rays(800,640,18,1500,l,.2,t*.05);P.glow(800,620,700,b,.6);P.cloud(300-t*8,640,760,5,l,blend(l,d,.35));P.cloud(1330-t*10,660,700,9,l,blend(l,d,.35));P.hills(700,60,260,3,blend(d,a,.3));P.hills(790,50,190,6,blend(d,"#000000",.25));
    for(const[w,x,y]of[[girl,680,0],[boy,900,1]])cast(P,{x,y:812,h:270-y*-18,back:true,look:w,t:k,wind:.7},{tint:d,k:.45,rim:l,ex:0,ey:-1,edge:3});const z=out(v*2.2);c.globalAlpha=z;word(P,o.title,800,330-40*(1-z),190,"#ffffff",{edge:blend(a,"#000000",.12),w:34});c.globalAlpha=1;P.drift(t,40,{col:l,vx:-150,vy:50,size:8,seed:"op"});return flash(P,last?1-v*2.4:0)}
  if(i===0){ // Her face to the wind, over a turning sun
    P.rect(X-9,P.y0-9,W+18,P.y1-P.y0+18,b);for(let j=0;j<16;j++){const w=j/16*TAU+t*.12;P.path([[800,470],[800+cos(w)*1700,470+sin(w)*1700],[800+cos(w+.2)*1700,470+sin(w+.2)*1700]],blend(b,l,.55))}P.dot(800,470,330+26*hit,a);cast(P,{x:mix(740,830,u),y:1560,h:1240,dir:1,look:girl,t:k,wind:.75},{tint:d,k:.08,rim:l,ex:1,ey:-.6,edge:8})}
  else if(i===1){ // Running across flat color
    P.rect(X-9,P.y0-9,W+18,P.y1-P.y0+18,a);row("stripe",10).forEach(([p,q,z],j)=>{const x=X+(((p*2600-t*900*(.5+z))%2600)+2600)%2600-500;P.path([[x,P.y0],[x+130+z*160,P.y0],[x-340+130+z*160,P.y1],[x-340,P.y1]],j%2?blend(a,l,.25):b)});for(const[j,w,x]of[[1,boy,1010],[0,girl,650]])cast(P,{x,y:860,h:620-j*40,dir:1,look:j?{...w,top:"#ffffff"}:w,t:k,wind:1,pose:RUN(k*13+j*2)},{tint:d,k:.06,rim:l,ex:1,ey:-.5,edge:6})}
  else if(i===2){ // Three slices of the story
    P.rect(X-9,P.y0-9,W+18,P.y1-P.y0+18,l);const L=Object.values(SCENES[o.idea]||SCENES.romance),n=P.tall?2:3,g=16;for(let j=0;j<n;j++){const x0=X+W*j/n,x1=X+W*(j+1)/n,sl=P.tall?20:70,inn=out((u*4-j*.45)*1.4);c.save();c.beginPath();c.moveTo(x0+sl+g/2,P.y0-9);c.lineTo(x1+sl-g/2,P.y0-9);c.lineTo(x1-sl-g/2,P.y1+9);c.lineTo(x0-sl+g/2,P.y1+9);c.clip();c.translate((x0+x1)/2-800,(j%2?1:-1)*(1-inn)*(P.y1-P.y0));L[(j+cut)%L.length][(o.v+j)%2](P,3.2+j*2.6+u*1.5,{...o,v:o.v+j});c.restore()}}
  else if(i>3){ // A moment from the story
    const L=Object.entries(SCENES[o.idea]||SCENES.romance),m=L[(cut*2+o.v+i)%L.length][0];P.cam(1.04+.06*u,0,0,()=>part(P,3+u*2.2,o,[m,(cut+o.v)%2]))}
  else{ // Both of them, back to back
    P.rect(X-9,P.y0-9,W+18,P.y1-P.y0+18,d);P.rect(X-9,P.y0-9,W/2+9,P.y1-P.y0+18,blend(d,a,.75));for(let j=0;j<26;j++){const[p,q,z]=row("conf",26)[j];P.dot(mix(X,P.x1,p),mix(P.y0,P.y1,(q+t*.12*(1+z))%1),5+z*13+6*hit,j%2?b:l)}const s=mix(60,0,out(u*2));cast(P,{x:655-s,y:1240,h:980,dir:-1,look:girl,t:k,wind:.4,pose:{...STAND(k),arms:[[.6,1.9],[.5,1.8]]}},{tint:d,k:.1,rim:l,ex:-1,ey:-.4,edge:7});cast(P,{x:945+s,y:1270,h:1050,dir:1,look:{...boy,top:"#ffffff"},t:k,wind:.4},{tint:d,k:.12,rim:l,ex:1,ey:-.4,edge:7})}
  flash(P,.55*max(0,1-u*7))}
// Somebody walks home while the names go by
function ending(P,t,o){const night=o.v&1,S=night?DUSK:GOLD,[a,b,d,l]=TONES[o.idea]||TONES.romance,k=twos(t),c=P.c,{girl,boy}=pair(o),sp=t*74,left=P.tall?800:470,q=QUIET[o.idea]?.[o.v%2];
  if(q&&SCENES[o.idea]){const f=()=>part(P,2+t*.75,o,q);P.tall?f():P.cam(1.15,-115,0,f,800,900);const g=P.tall?c.createLinearGradient(0,P.y0,0,560):c.createLinearGradient(700,0,P.x1,0);g.addColorStop(P.tall?.7:.45,"rgba(8,5,24,.62)");g.addColorStop(P.tall?1:0,"rgba(8,5,24,0)");c.fillStyle=g;c.fillRect(P.x0-9,P.y0-9,P.x1-P.x0+18,P.y1-P.y0+18)}else{
  P.sky(blend(S.sky[0],d,.3),blend(S.sky[1],a,.2),blend(S.sky[2],b,.25));if(night)P.stars(t,.6,100);P.glow(left+260,520,560,S.light,.7);P.dot(left+260,mix(500,540,t/24),70,blend(S.light,"#ffffff",.5));P.cloud(500-t*3,640,560,4,S.lit,S.shade,.8);P.hills(600,70,280,2,S.far,sp*.1);P.hills(660,46,180,5,S.mid,sp*.3);wires(P,0,620,772,470,blend(S.near,"#000000",.25),sp*.8);P.rect(P.x0-20,770,P.x1-P.x0+40,P.y1-700,P.grad(770,P.y1,blend(S.near,S.light,.14),blend(S.near,"#000000",.3)));grass(P,776,130,34,S.near,t,"ed");
  const L={tint:S.tint,k:S.k+.1,rim:S.rim,ex:1,ey:-.5,edge:4};c.globalAlpha=.4;P.path([[left-60,838],[left+130,838],[left-150,P.y1+60],[left-420,P.y1+60]],"#0c0820");c.globalAlpha=1;cast(P,{x:left+92,y:838,h:372,dir:1,look:{...boy,top:"#ffffff"},t:k,wind:.25,pose:WALK(k*4.4)},L);cast(P,{x:left-72,y:842,h:346,dir:1,look:girl,t:k,wind:.35,pose:WALK(k*4.4+1.4)},L)}
  // Credits
  const x=P.tall?800:1190,rest=o.names.filter(n=>n!==o.maker),who=i=>rest[(o.v+i)%rest.length]||o.maker,lines=[["",o.title],["Music",o.maker],["Directed by",who(0)],["Story",who(1)],["Art",who(0)],["Special thanks",o.names.join(", ")],["","The End"]],end=P.tall?430:P.y1;c.save();c.beginPath();c.rect(P.x0,P.y0,P.x1-P.x0,(P.tall?500:P.y1)-P.y0);c.clip();c.textAlign="center";lines.forEach(([q,n],i)=>{const y=end-20+i*150-t*62-(P.tall?-90:180),z=clamp((end+60-y)/160)*clamp((y-P.y0-20)/160);if(z<=0)return;c.globalAlpha=z;if(q){c.font='600 27px Figtree,sans-serif';c.fillStyle=fade("#ffffff",.8);c.fillText(q,x,y-38)}word(P,n,x,y+6,q?46:66,"#ffffff",{wide:640})});c.restore();c.globalAlpha=1;P.drift(t,22,{col:S.rim,vx:-60,vy:36,size:6,a:.7,seed:"edp"})}

export const SCENES={romance:ROMANCE};
// If there's no scene for something: its colors, a horizon, and light on the beat
function plain(P,t,o){const[a,b,d,l]=TONES[o.idea]||TONES.romance,h=hash(o.slot)%5,hit=(1-o.beat)**3;P.sky(blend(d,"#05060f",.25),blend(d,a,.45),blend(a,b,.5));P.stars(t,.5,70);P.rays(800,600,16,1400,l,.1+.06*hit,t*.04+h);P.glow(800,600,560+90*hit,b,.7);P.cloud(300+h*90-t*6,730,700,h,blend(a,l,.5),blend(d,a,.5),.8);P.hills(700,90,260,h,blend(d,a,.25),t*12);P.hills(800,60,180,h+3,blend(d,"#000000",.35),t*26);P.drift(t,34,{col:l,vx:-90,vy:30,size:7,seed:"pl"})}
export const hasScenes=k=>!!SCENES[k];
const pick=(idea,slot,v)=>slot==="op"?opening:slot==="ed"?ending:SCENES[idea]?.[slot]?.[v&1]||plain;

// ---- on the page: one canvas that keeps painting while it can be seen. A new song gets a new scene, with a short fade between them.
const finish=(P,t)=>{const c=P.c,w=P.x1-P.x0,h=P.y1-P.y0,g=c.createRadialGradient(800,P.y0+h*.46,min(w,h)*.42,800,P.y0+h*.5,max(w,h)*.72);g.addColorStop(0,"rgba(5,4,18,0)");g.addColorStop(1,"rgba(5,4,18,.4)");c.fillStyle=g;c.fillRect(P.x0,P.y0,w,h)};
export function paint(P,{idea,slot,v=0,t,per=.5,title="",names=["?"],maker=""}){P.begin();const n=max(0,floor(t/per)),r=pick(idea,slot,v);r(P,t,{idea,slot,v:v>>1,per,n,beat:max(0,t/per-n),title,names,maker});P.c.globalAlpha=1;finish(P,t)}
/* o: {idea, slot, seed, look: which of the two scenes comes first this game, from: when this song started, now(), pulse(): seconds from beat to beat, title, names, maker} */
export function sceneOf(ui,o){
  let v=ui.view;if(!v){const cv=document.createElement("canvas");cv.className="sh-scene";cv.setAttribute("role","img");v=ui.view={cv,P:painter(cv),old:null}}
  const id=o.slot+o.from;if(v.id!==id){v.old=v.o?v.cv.width&&snapshot(v.cv):null;v.id=id;v.since=o.now();v.v=(hash(o.seed+o.slot)&0xffe)|((o.look||0)+hash(o.slot)&1)}v.o=o;v.cv.setAttribute("aria-label",`${o.title}, a drawn scene`);
  if(!v.on){v.on=true;let last=0;const frame=at=>{if(!v.cv.isConnected&&++v.gone>30){v.on=false;return}if(v.cv.isConnected)v.gone=0;requestAnimationFrame(frame);if(at-last<30||document.hidden||!v.cv.isConnected)return;last=at;draw(v)};v.gone=0;requestAnimationFrame(frame)}
  return v.cv}
const snapshot=cv=>{const s=document.createElement("canvas");s.width=cv.width;s.height=cv.height;s.getContext("2d").drawImage(cv,0,0);return s};
function draw(v){const{cv,P,o}=v,b=cv.getBoundingClientRect(),k=min(1.5,devicePixelRatio||1,1500/max(1,b.width)),w=Math.round(b.width*k),h=Math.round(b.height*k);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const t=max(0,(o.now()-o.from)/1000);paint(P,{...o,v:v.v,t:calm()?6:t,per:clamp(o.pulse(),.34,.8)});
  const x=(o.now()-v.since)/500;if(v.old&&x<1){const c=P.c;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1-ease(x);c.drawImage(v.old,0,0,w,h);c.globalAlpha=1}else v.old=null}
// The picture on an idea: one moment of a scene, or its colors
// For looking at scenes without a game
export function still(w,h,o){const cv=document.createElement("canvas");cv.width=w;cv.height=h;paint(painter(cv),o);return cv}
// For stories.js, which has the other ideas' scenes
export {DAY,DUSK,GOLD,NIGHT,PAL,RUN,STAND,WALK,blend,burst,cast,clamp,crowdRow,ease,fade,flash,grass,mix,out,pair,person,pole,row,tree,twos,water,wires,word};
export const painterFor=painter;
