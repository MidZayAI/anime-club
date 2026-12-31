// More shows that take over the page before their film. takeover.js says how these work.
import {move} from "./glitch.js";
import {TAU,floor,in3,io,max,min,mix,out3,part,rnd,sin,cos,span} from "./reveal.js";

// ---- Your Lie in April: the song forgets its notes. They fall off the sheet into the water, and where one is missing the song is silent.
// All of it is on the beat of Hikaru nara (160 a minute): the last note is in the water at SPLASH, and the drop is four beats later
const B=60/160,CUT=4.65,SPLASH=CUT+2*B;
export const FALLS=[9,8,7,6,5.5,5,4.5,4,3.5,3.25,3,2.75,2.5].map(n=>CUT-n*B),SNAPS=[2,1.5,1,.5,0].map(n=>CUT-n*B),LAST=SPLASH-.5;
const ORDER=[8,3,11,5,1,9,12,2,6,10,0,4,7]; // which note goes when. The last one stays in the middle
function note(g,x,y,s,r,kind,col){g.save();g.translate(x,y);g.rotate(r);g.fillStyle=g.strokeStyle=col;g.beginPath();g.ellipse(0,0,s*.62,s*.44,-.38,0,TAU);g.fill();g.lineWidth=s*.13;g.beginPath();g.moveTo(s*.55,-s*.1);g.lineTo(s*.55,-s*3.1);g.stroke();if(kind){g.beginPath();g.moveTo(s*.55,-s*3.1);g.bezierCurveTo(s*.7,-s*2.2,s*1.75,-s*2,s*1.25,-s*.95);g.bezierCurveTo(s*1.4,-s*1.75,s*.8,-s*1.9,s*.55,-s*2.2);g.fill()}g.restore()}
export const april={dim:7400,black:5.7,hush:[3.76,.12],buzz:[0,1275,30,370,30,320,30,270,30,220,30,190,30,160,30],
  song:(at,{dip,v})=>FALLS.forEach((s,i)=>{const back=s+.1+i*.013,v2=v*(1-i*.055);at(s,()=>dip(0,.008));if(back<(FALLS[i+1]||0)-.03)at(back,()=>dip(v2,.02))}),
  draw(F,t,x){const {g,W,H,u,tall}=F,gray=io(part(t,.2,3.4)),dark=part(t,.1,1.1);x.page.style.filter=`grayscale(${gray}) brightness(${mix(1,.3,dark)*(1-part(t,3.6,4.8))})`;x.page.style.transform=`scale(${1+.03*part(t,0,5)})`;
    const gap=H*(tall?.038:.06),top=H*.36,sea=H*.9,on=out3(part(t,.15,1.05)),y=(l,X,t)=>top+l*gap+sin(X/W*4.2+t*.9)*H*.018;F.fill("#060a1c",.35*dark);
    // the water they fall into
    F.on(()=>{const v=g.createLinearGradient(0,sea-H*.06,0,H);v.addColorStop(0,"#0a1230");v.addColorStop(1,"#02040c");g.fillStyle=v;g.fillRect(0,sea-H*.02,W,H*.2)},{a:.85*dark});
    for(let l=0;l<5;l++){const s=SNAPS[l],q=t-s,ivory=`rgba(${mix(255,190,gray)|0},${mix(240,196,gray)|0},${mix(214,214,gray)|0},${.8*(q>0?1-part(q,.1,.75):1)})`;g.strokeStyle=ivory;g.lineWidth=max(1.4,2.6*u);
      if(q<0){const near=max(0,1-(-q)/.35)*3+FALLS.reduce((a,f)=>a+(t>f&&t<f+.3?Math.exp(-(t-f)*12):0),0);g.beginPath();for(let i=0;i<=64;i++){const X=W*on*i/64,Y=y(l,X,t)+sin(X/W*Math.PI*(3+l))*sin(t*90+l)*near*3.2*u;g[i?"lineTo":"moveTo"](X,Y)}g.stroke()}
      else for(const d of[-1,1]){g.beginPath();for(let i=0;i<=30;i++){const k=i/30,cut=W*(.35+.3*rnd(l+4)),X=d<0?cut*(1-k):cut+(W-cut)*k,loose=(1-k)**2,Y=y(l,X,t)+loose*(H*1.6*q*q)+sin(k*14-q*40)*loose*24*u*Math.exp(-q*3);g[i?"lineTo":"moveTo"](X+d*-loose*q*W*-.12,Y)}g.stroke()}}
    for(let i=0;i<13;i++){const k=ORDER.indexOf(i),X=W*(.05+.9*(i+.5)/13),line=[3,1.5,2,0,2.5,1,3.5,2,.5,3,1,2.5,1.5][i],born=.25+.75*(i/13),s=gap*(tall?.7:.62)*out3(part(t,born,born+.25));if(t<born)continue;const f=k===12?LAST:FALLS[k],q=t-f,Y=y(line,X,t),land=Math.sqrt((sea-Y)/(H*1.7)),lit=k===12?1:1-part(t,f-.5,f);
      if(q<land){const fy=q>0?H*1.7*q*q:0;if(lit>0)F.glow(X,Y+fy,s*4,i%2?"#ffb3d1":"#ffd98a",.55*lit);note(g,X+(q>0?q*span(i,-.08,.08)*W:0),Y+fy,s,q>0?q*span(i+7,-3,3):sin(t*3+i)*.05,i%3===1,q>0&&k!==12?"#9aa3b8":mix(0,1,lit)>.5?"#fff6e2":"#c3c8d6")}
      else{const r=q-land;for(let j=0;j<2;j++){const R=out3(part(r,j*.12,1.1+j*.1));if(R>0&&R<1){g.strokeStyle=`rgba(190,208,255,${.6*(1-R)})`;g.lineWidth=2*u;g.beginPath();g.ellipse(X,sea+H*.03,W*.09*R,H*.014*R,0,0,TAU);g.stroke()}}}}
    F.fill("#000000",io(part(t,5.2,this.black)))}};

// ---- Initial D: the lights are out on the mountain. Two cars go by, and the third comes straight at you.
export const PASS=[[.35,1.3,1],[1.65,2.4,-1]],MEET=4;
export const ini={dim:7000,black:5.15,hush:[3.1,.85],buzz:[0,600,220,1000,200,900,60,30,90,20,130,10,400],
  song:(at,{dip,v})=>{at(.1,()=>dip(v*.6,.4));PASS.forEach(([a,b],i)=>{at(a+.2,()=>dip(v*.15,.25));at(b-.1,()=>dip(v*(.5-i*.15),.3))})},
  draw(F,t,x){const {g,W,H,u,tall}=F,night=part(t,0,.4),p=part(t,2.55,MEET),near=p**2.2,after=t-MEET,j=floor(t*50),a=near*(after<0?1:0)*H*.014;x.page.style.transform=after<0?`translate(${span(j,-1,1)*a}px,${span(j+5,-1,1)*a}px) scale(${1+.12*in3(p)})`:"none";x.page.style.filter=`saturate(${mix(1,.75,night)})`;x.page.style.opacity=after>.4?0:1;
    // what the cars drag along
    x.bits.forEach((b,i)=>{let X=0,Y=0,r=0;for(const [s,e,d] of PASS){const c=mix(-.35,1.35,part(t,s,e)),when=s+(e-s)*((d>0?b.x/W:1-b.x/W)+.35)/1.7,q=t-when;if(q>0&&q<1.2&&c){const k=Math.exp(-q*4.2)*sin(q*13);X+=d*k*W*.05;Y-=Math.abs(k)*H*span(i,.005,.02);r+=d*k*span(i+3,.05,.13)}}
      if(after>0){const dx=b.x-W/2,dy=b.y-H*.5,n=Math.hypot(dx,dy)||1,v=after*W*1.9;X+=dx/n*v;Y+=dy/n*v;r+=span(i+8,-5,5)*after}move(b,X,Y,r)});
    F.fill("#010208",.93*night);
    const show=(X,Y,rx,ry,k)=>F.on(()=>{g.translate(X,Y);g.scale(rx,ry);const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,`rgba(0,0,0,${k})`);v.addColorStop(.55,`rgba(0,0,0,${k*.75})`);v.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=v;g.fillRect(-1,-1,2,2)},{mode:"destination-out"});
    const road=H*(tall?.8:.8);for(const [s,e,d] of PASS){if(t<s||t>e+.35)continue;const q=part(t,s,e),X=(d>0?mix(-.35,1.35,q):mix(1.35,-.35,q))*W,R=W*(tall?.7:.36);show(X+d*R*.75,H*.5,R,H*.62,.98);
      F.on(()=>{const v=g.createLinearGradient(X,0,X+d*W*.75,0);v.addColorStop(0,"#fff3cf88");v.addColorStop(1,"#fff3cf00");g.fillStyle=v;g.beginPath();g.moveTo(X,road-8*u);g.lineTo(X+d*W*.75,H*.12);g.lineTo(X+d*W*.75,H*1.08);g.lineTo(X,road+8*u);g.fill()},{a:.4,mode:"lighter"});
      for(const o of[0,.035]){F.glow(X-d*W*o,road-o*H*.12,120*u,"#fff1c9",1);F.glow(X-d*W*o,road-o*H*.12,30*u,"#ffffff",1);const T=X-d*W*(.17+o),v=g.createLinearGradient(T,0,T-d*W*.55,0);v.addColorStop(0,"#ff2a1ecc");v.addColorStop(1,"#ff2a1e00");g.fillStyle=v;g.fillRect(min(T,T-d*W*.55),road-6*u-o*H*.12,W*.55,7*u);F.glow(T,road-o*H*.12,70*u,"#ff2a1e",.95)}}
    if(p>0&&after<0){const z=1/(1.02-p*.98),sep=W*(tall?.03:.016)*z,s=26*u*z**.95,X=W/2+sin(t*2.6)*W*.12*(1-p),Y=H*mix(.42,.52,p);show(X,Y,W*(.1+.75*near),H*(.12+1*near),.9*part(p,.1,.7));for(const d of[-1,1]){F.glow(X+d*sep,Y,s*4.2,"#ffe9b8",min(1,.5+p));F.glow(X+d*sep,Y,s*1.3,"#ffffff",1);F.glow(X+d*sep,Y,s*7,"#fff3d6",.5*p,.05)}F.rays(X,Y,26,floor(t*24),{from:.12,to:.5+p*.8,w:.004,col:"#fff1cf",a:.35*near});F.fill("#fff8e6",.9*in3(part(t,MEET-.2,MEET)))}
    if(after>=0){F.fill("#000000",part(after,.02,.35));F.fill("#fff8e6",.9*(1-part(after,0,.3)));const z=1/(.09+after*2.2),X=W/2+W*.2*in3(part(after,.2,1.1)),Y=H*.5;for(const d of[-1,1]){F.glow(X+d*W*.03*z,Y,60*u*z**.8,"#ff1f14",1-part(after,.75,1.1));F.glow(X+d*W*.03*z,Y,16*u*z**.8,"#ffb0a0",1-part(after,.75,1.1))}}}};

// ---- Dan Da Dan: the phone rings and won't stop. Then something above the page wants it.
export const RINGS=[[0,1.2],[1.65,2.45]],BEAM=2.95,GONE=5.05;
const RISE=i=>BEAM+.12+rnd(i+31)*.95;
export const dan={dim:7300,black:5.4,hush:[4.35,.6],buzz:[1200,450,800,500,60,40,60,40,60,40,60,40,60,40,60,40,60,40,60,40,500],
  song:(at,{dip,bend,v})=>{RINGS.forEach(([a,b])=>{at(a,()=>dip(v*.35,.03));at(b,()=>dip(v*.85,.2))});at(RINGS[1][1],()=>dip(.03,.03));at(BEAM,late=>{dip(v*.75,.05);bend(1.9,1.8,late)})},
  draw(F,t,x){const {g,W,H,u,tall}=F,ring=RINGS.some(([a,b])=>t>=a&&t<b),k=floor(t*30),up=t-BEAM,open=out3(part(up,0,.22))*(1-in3(part(t,GONE-.22,GONE))),amp=ring?H*.008*(t>1.5?1.7:1):up>0&&t<GONE?H*.004:0;
    x.page.style.transform=`translate(${(k%2?1:-1)*amp}px,${span(k,-1,1)*amp*.6}px) rotate(${ring?(k%2?.25:-.25):0}deg)`;const wait=part(t,2.45,2.5);x.page.style.filter=up>0?`brightness(${mix(.55,.8,open)}) hue-rotate(${70*open}deg) saturate(1.5)`:`brightness(${mix(ring?.82+.12*sin(t*12):1,.45,wait)}) saturate(${mix(1,.4,wait)})`;
    const cx=W/2;x.bits.forEach((p,i)=>{const s=RISE(i),q=t-s,L=GONE-s-.1,e=part(q,0,L);let X=ring?span(k+i,-1,1)*3*u:0,Y=0,r=0;if(q>-.5&&q<0){Y=-sin((q+.5)*TAU*2)*5*u*(q+.5);r=sin(q*50)*.02}if(q>=0){const c=e**2.3;X=(cx-p.x)*io(e)+sin(q*5+i)*W*.05*(1-e);Y=-(p.y+H*.25)*c;r=span(i+3,-1,1)*q*q*2.6}p.e.style.scale=1-.72*e;move(p,X,Y,r)});
    if(ring)F.on(()=>{for(let i=0;i<3;i++){const q=(t*1.7+i/3)%1;F.ring(W/2,H*.5,H*(.1+.8*q),10*u*(1-q),"#ff4fa8",.5*(1-q))}});
    if(up>0&&open>0){const w0=W*(tall?.3:.13)*open,w1=W*(tall?.85:.46)*open,flick=.85+.15*sin(t*31);F.on(()=>{const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,"#d8fff0ee");v.addColorStop(.35,"#4dffc3a0");v.addColorStop(1,"#12d6a055");g.fillStyle=v;g.beginPath();g.moveTo(cx-w0,-H*.02);g.lineTo(cx+w0,-H*.02);g.lineTo(cx+w1,H*1.05);g.lineTo(cx-w1,H*1.05);g.fill()},{a:.62*flick,mode:"lighter"});
      for(const d of[-1,1]){g.strokeStyle="#ff5fc0";g.lineWidth=5*u;F.on(()=>{g.beginPath();g.moveTo(cx+d*w0,-H*.02);g.lineTo(cx+d*w1,H*1.05);g.stroke()},{a:.8,mode:"lighter"})}
      F.glow(cx,0,W*(tall?.8:.4),"#c9ffee",open,.45);F.glow(cx,H*1.02,w1*1.5,"#37ffbd",.6*open,.3);for(let i=0;i<5;i++){const q=(up*1.15+i/5)%1;F.on(()=>{g.strokeStyle="#eafff8";g.lineWidth=3.5*u;g.beginPath();g.ellipse(cx,H*(1.05-1.1*q),mix(w1,w0,q),mix(w1,w0,q)*.16,0,0,TAU);g.stroke()},{a:.5*sin(q*Math.PI),mode:"lighter"})}
      F.on(()=>{for(let i=0;i<60;i++){const q=(rnd(i)+up*span(i+9,.35,1.1))%1,X=cx+span(i+70,-1,1)*mix(w1,w0,q),s=span(i+20,3,11)*u*(1-q*.6);g.save();g.translate(X,H*(1.02-1.1*q));g.rotate(up*4+i);g.fillStyle=i%4?"#0b2a24":"#ff7fcb";g.fillRect(-s/2,-s/2,s,s*.7);g.restore()}},{a:.9*open})}
    if(up>0)F.fill("#e8fff8",.75*(1-part(up,0,.22)));const end=part(t,GONE-.12,GONE);if(end){F.fill("#000000",end);const q=part(t,GONE-.05,GONE+.3);F.on(()=>{g.fillStyle="#d8fff0";g.fillRect(cx-2.5*u,0,5*u,H*(1-in3(q)))},{a:1-q,mode:"lighter"})}}};

// ---- A Silent Voice: the page fills with water and sinks, and so does the song.
function koi(g,x,y,s,dir,t,seed){const n=15,at=i=>[x-dir*i*s*.125,y+sin(t*4.4+seed-i*.3)*s*.0011*i*i],w=i=>s*.2*Math.sin(Math.min(1,(i+1.4)/5.5)*Math.PI/2)*(1-.86*(i/n)**1.5);g.fillStyle="#fbeee2";const [a,b]=at(4);for(const d of[-1,1]){g.beginPath();g.ellipse(a-dir*s*.1,b+d*s*.24,s*.2,s*.075,d*dir*-.7,0,TAU);g.fill()}for(let i=n;i>=0;i-=.25){const [X,Y]=at(i);g.beginPath();g.arc(X,Y,Math.max(.5,w(i)),0,TAU);g.fill()}
  const [c,d]=at(n-.6),[e,f]=at(n+3.2);g.beginPath();g.moveTo(c,d);g.quadraticCurveTo((c+e)/2,f-s*.04,e,f-s*.2);g.quadraticCurveTo(e+dir*s*.17,f,e,f+s*.2);g.quadraticCurveTo((c+e)/2,f+s*.04,c,d);g.fill();g.fillStyle="#ff6a2b";for(const i of (seed%2?[[1,2.4],[6,8.6],[11.4,12.4]]:[[.2,1],[3.8,6.4],[9.4,11]]).flatMap(([a,b])=>Array.from({length:(b-a)*5+1},(_,k)=>a+k/5))){const [X,Y]=at(i);g.beginPath();g.arc(X,Y,Math.max(.5,w(i)*.8),0,TAU);g.fill()}}
export const voice={res:1200,dim:8000,black:6,hush:[4,1.7],buzz:[0,3300,40,180,40,900,40,180,40],
  song:(at,{dip,sink,v})=>{at(.3,late=>sink(170,3.1,late));at(2.2,()=>dip(v*.7,1.6))},
  draw(F,t,x){const {g,W,H,u,tall}=F,lv=H*mix(1.06,-.12,io(part(t,.15,3.3))),deep=part(t,3,5.6),wave=X=>lv+sin(X/W*9+t*2.6)*H*.012+sin(X/W*17-t*3.4)*H*.007;x.page.style.filter=`brightness(${mix(1,.75,part(t,.3,3))*(1-.8*deep)}) saturate(${mix(1,.6,part(t,.5,3.5))})`;const sway=part(t,1.8,3.4);x.page.style.transform=`translate(${sin(t*1.3)*W*.008*sway}px,${sin(t*1.9)*H*.006*sway}px) skewX(${sin(t*1.7)*1.1*sway}deg) scale(${1+.04*sway})`;
    x.bits.forEach((p,i)=>{const q=max(0,(p.y-lv)/H),w=min(1,q*5),n=max(0,t-1);p.e.style.opacity=1-part(t,3.3+rnd(i)*.8,4.6+rnd(i)*.8);move(p,sin(t*1.4+i*1.7)*W*.014*w,(sin(t*1.8+i)*H*.013-H*.035*n*rnd(i+4))*w,sin(t*1.1+i*2.1)*.09*w)});
    // the water
    F.on(()=>{const v=g.createLinearGradient(0,lv,0,lv+H*1.1);v.addColorStop(0,"#5fc7d8a0");v.addColorStop(.25,"#1c7f9fb4");v.addColorStop(1,"#052a45e0");g.fillStyle=v;g.beginPath();g.moveTo(0,H*1.1);for(let i=0;i<=40;i++)g.lineTo(W*i/40,wave(W*i/40));g.lineTo(W,H*1.1);g.fill();g.save();g.clip();F.on(()=>{for(let i=0;i<7;i++){const X=W*(.05+i*.16+.03*sin(t*.7+i)),w=W*span(i,.03,.09),v=g.createLinearGradient(0,max(0,lv),0,H);v.addColorStop(0,"#d9fbff");v.addColorStop(1,"#d9fbff00");g.fillStyle=v;g.globalAlpha=.16+.1*sin(t*1.6+i*2);g.beginPath();g.moveTo(X,lv);g.lineTo(X+w,lv);g.lineTo(X+w*2.6-W*.12,H);g.lineTo(X-w*.4-W*.12,H);g.fill()}},{mode:"lighter",a:1-deep});
      for(let i=0;i<(tall?3:5);i++){const s=span(i+3,1.7,3),q=part(t,s,s+3.3);if(q>0&&q<1){const d=i%2?1:-1,z=span(i+8,.7,1.3);F.on(()=>koi(g,W*(d>0?mix(-.2,1.3,q):mix(1.2,-.3,q)),H*(span(i+12,.25,.85)+.05*sin(q*5+i)),(tall?100:112)*u*z,d,t,i),{a:.85*(1-deep)})}}
      g.strokeStyle="#e9fdff";for(let i=0;i<54;i++){const s=span(i+40,.4,3.6),q=(t-s)*span(i,.28,.6);if(q<0||q>1.15)continue;const X=W*rnd(i*3)+sin(t*4+i)*8*u,Y=H*(1.05-1.1*q);if(Y<lv)continue;g.globalAlpha=.6*(1-deep);g.lineWidth=1.8*u;g.beginPath();g.arc(X,Y,span(i+90,3,15)*u,0,TAU);g.stroke()}g.restore()});
    if(lv>-H*.05){F.on(()=>{g.strokeStyle="#f2feff";g.lineWidth=4*u;g.beginPath();for(let i=0;i<=40;i++)g[i?"lineTo":"moveTo"](W*i/40,wave(W*i/40));g.stroke()},{a:.8})}
    // it sinks: the light above gets smaller and further away
    if(deep){const v=g.createLinearGradient(0,-H*.2,0,H);v.addColorStop(0,"#021526");v.addColorStop(1,"#00040a");F.on(()=>{g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3)},{a:min(1,deep*1.15)});F.glow(W/2,-H*.02,max(W,H)*mix(.75,.1,io(deep)),"#a9ecff",.85*(1-part(t,5.3,5.95)),.6)}F.fill("#000000",part(t,5.5,this.black))}};
