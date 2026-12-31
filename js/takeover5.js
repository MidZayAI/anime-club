// Four more shows that take over the page before their film. takeover.js says how these work.
import {TAU,abs,floor,in3,io,max,min,mix,out3,part,rnd,sin,cos,span} from "./reveal.js";

// ---- Spy x Family: this page is a secret. Everything on it gets a black bar, and then it goes through the shredder.
export const BARS=[.45,.6,.75,.9,1.05,1.32,1.47,1.62,1.77,1.92],SHRED=[2.55,3.85];
export const spy={dim:7000,black:4.8,hush:[SHRED[1],.35],buzz:[0,450,30,120,30,120,30,120,30,120,30,240,30,120,30,120,30,120,30,120,30,600,1300],
  make(x,W,H){const n=x.n=W>H?14:9;x.bars=[...x.page.querySelectorAll("*")].filter(e=>[...e.childNodes].some(c=>c.nodeType===3&&c.data.trim())).map(e=>{const a=document.createRange();a.selectNodeContents(e);return a.getBoundingClientRect()}).filter(b=>b.width>8&&b.height>5&&b.height<H*.3&&b.top>-5&&b.bottom<H+5).slice(0,40).sort((a,b)=>a.top-b.top).map(b=>{const e=document.createElement("i"),k=b.height*.86;e.style.cssText=`position:absolute;left:${b.left-6}px;top:${b.top+(b.height-k)/2}px;width:${b.width+12}px;height:${k}px;background:#050507;transform-origin:0 50%`;x.page.append(e);return e});
    x.all=document.createElement("div");x.all.style.cssText="position:absolute;inset:0";x.page.before(x.all);x.all.append(x.page);x.strips=Array.from({length:n},()=>{const e=x.page.cloneNode(true);x.page.after(e);e.style.opacity=.001;return e})},
  song:(at,{dip,sink,v})=>{BARS.forEach((s,i)=>{at(s,()=>dip(v*.2,.005));at(s+.06,()=>dip(v*(.95-i*.035),.03))});at(SHRED[0],()=>dip(v*.35,1.2))},
  draw(F,t,x){const {g,W,H,u}=F,S=H*.52,n=x.n,run=part(t,SHRED[0]-.1,SHRED[0])*(1-part(t,4.15,4.3)),j=floor(t*50),late=max(0,t-SHRED[1]),d=t<SHRED[0]?0:S*part(t,...SHRED)**1.15+late*S*.95+H*3.4*late*late,look=`grayscale(${(part(t,.2,1.2)*.9).toFixed(1)}) sepia(${(part(t,.2,1.2)*.35).toFixed(1)}) brightness(${mix(1,.9,part(t,0,1)).toFixed(1)})`,buzz=span(j,-1,1)*run*2.5*u;
    x.bars.forEach((e,i)=>{const s=BARS[floor(i/x.bars.length*BARS.length)]+(i%3)*.03;e.style.transform=`scaleX(${out3(part(t,s,s+.07))})`});
    if(x.f!==look)x.all.style.filter=x.f=look; // on all of them at once
    x.page.style.transform=`translate(${buzz}px,${d}px)`;x.page.style.clipPath=d?`inset(0 0 ${H-max(0,S-d)}px 0)`:"none";x.page.style.opacity=d>=S?0:1;
    x.strips.forEach((e,i)=>{if(!d){e.style.opacity=.001;return}e.style.opacity=1;const w=W/n,o=i-(n-1)/2,len=min(1,d/S),sway=(sin(t*3.1+i*1.7)*.05-o*.012)*len;e.style.clipPath=`inset(${max(0,S-d)}px ${W-(i+1)*w+w*.05}px 0 ${i*w+w*.05}px)`;e.style.transformOrigin=`${(i+.5)*w}px ${max(0,S-d)}px`;e.style.transform=`translate(${o*w*.13*len+sin(i*5+t*2)*4*u*len+late*o*w*.35}px,${d+late*late*H*span(i,0,1.2)}px) rotate(${sway+late*span(i+4,-.5,.5)}rad)`});
    // the machine
    const m=out3(part(t,2.12,2.36))*(1-in3(part(t,4.2,4.5)));if(m>0){const h=H*.1,Y=S-h*.5;F.on(()=>{g.translate(buzz*1.5,(1-m)*-H*.75);g.fillStyle="#000000";g.globalAlpha=.4;g.fillRect(-W,Y+h,W*3,h*.35);g.globalAlpha=1;const v=g.createLinearGradient(0,Y,0,Y+h);v.addColorStop(0,"#4a5058");v.addColorStop(.12,"#23272d");v.addColorStop(.8,"#14171b");v.addColorStop(1,"#050608");g.fillStyle=v;g.fillRect(-W,Y,W*3,h);g.fillStyle="#020203";g.fillRect(W*.02,Y+h*.1,W*.96,h*.14);g.fillStyle="#737b86";for(let i=0;i<=n*3;i++)g.fillRect(i*W/n/3-1.5*u,Y+h*.86,3*u,h*.14);g.fillStyle=t>SHRED[0]-.1&&t<4.2?"#ff3131":"#4a1515";g.beginPath();g.arc(W*.95,Y+h*.52,h*.09,0,TAU);g.fill()});if(t>SHRED[0]-.1&&t<4.2)F.glow(W*.95,Y+h*.52,h*.6,"#ff2020",.7);
      F.on(()=>{g.fillStyle="#e9e2cf";for(let i=0;i<46;i++){const q=(t*span(i,1.1,2)+rnd(i+4))%1,z=span(i+8,2,6)*u;g.globalAlpha=(1-q)*.9;g.save();g.translate(rnd(i*3+floor(t*span(i,1.1,2)+rnd(i+4)))*W,S+h*.5+q*q*H*.5);g.rotate(q*9+i);g.fillRect(-z,-z*.3,z*2,z*.6);g.restore()}},{a:run})}
    const b=BARS.reduce((a,s)=>a+(t<s?0:1-part(t,s,s+.06)),0);if(b)F.fill("#ffffff",.07*b);F.fill("#000000",part(t,4.35,this.black))}};

// ---- Kaguya-sama: love is war, and the page is the board. Red moves, blue answers, and nobody gives in.
export const MOVES=[.55,1.25,1.85,2.35,2.75,3.07,3.32,3.52,3.68,3.82],MATE=4.05;
const RED=["#b80f2a","#e8354a"],BLUE=["#14235e","#3f63c8"];
export const kagu={dim:6900,black:4.85,hush:[MATE,.06],buzz:[0,550,50,650,50,550,50,450,50,350,50,270,50,200,50,150,50,110,50,90,50,180,400],
  song:(at,{dip,v})=>MOVES.forEach((s,i)=>{at(s,()=>dip(v*.3,.008));at(s+.09,()=>dip(v*(1-i*.07),.08))}),
  draw(F,t,x){const {g,W,H,u,tall}=F,cols=tall?5:10,rows=tall?10:6,w=W/cols,h=H/rows,last=MOVES.reduce((a,s,i)=>t>=s?i:a,-1),hit=last<0?0:1-part(t,MOVES[last],MOVES[last]+.12),j=floor(t*50);
    x.page.style.filter=`brightness(${mix(1,.6,part(t,0,1.2))}) saturate(${mix(1,.6,part(t,0,1))})`;x.page.style.transform=`translate(${span(j,-1,1)*hit*5*u}px,${span(j+3,-1,1)*hit*5*u}px) scale(1.012)`;
    g.save();g.translate(span(j,-1,1)*hit*5*u,span(j+3,-1,1)*hit*5*u);
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const id=r*cols+c;let now=null,was=null,p=1;MOVES.forEach((s,i)=>{const d=i%2,X=tall?.5:d?1:0,Y=tall?(d?1:0):.5,dist=Math.hypot(((c+.5)/cols-X)*(tall?.5:1),((r+.5)/rows-Y)*(tall?1:.5)),reach=.28+i*.17+span(id+i*70,-.09,.09);if(dist>reach)return;const at=s+dist*mix(.42,.14,i/9);if(t<at)return;was=now;now=d?BLUE:RED;p=part(t,at,at+mix(.26,.12,i/9))});
      const dm=Math.hypot((c+.5)/cols-.5,(r+.5)/rows-.5),end=part(t,MATE+dm*.45,MATE+dm*.45+.2);if(end>0){was=now||RED;now=["#000000","#000000"];p=end}if(!now)continue;
      const k=abs(cos(p*Math.PI)),col=p<.5?was:now;if(!col&&p<.5)continue;const lift=sin(p*Math.PI);g.save();g.translate((c+.5)*w,(r+.5)*h-lift*h*.12);g.scale((was||p>=.5?k:0)*(1+lift*.1),1+lift*.1);g.fillStyle=col[0];g.fillRect(-w/2,-h/2,w+1,h+1);if(col[0]!=="#000000"){g.strokeStyle="#00000055";g.lineWidth=3*u;g.strokeRect(-w/2,-h/2,w,h);const R=min(w,h)*.33;g.fillStyle="#00000040";g.beginPath();g.arc(0,R*.12,R,0,TAU);g.fill();g.fillStyle=col[1];g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.strokeStyle="#f3d58a";g.lineWidth=2.5*u;g.beginPath();g.arc(0,0,R*.8,0,TAU);g.stroke()}if(lift>.02){g.fillStyle="#ffffff";g.globalAlpha=.4*lift;g.fillRect(-w/2,-h/2,w,h)}g.restore()}
    g.restore();if(last>=0&&t<MATE){const d=last%2,v=tall?g.createLinearGradient(0,d?H:0,0,d?H*.4:H*.6):g.createLinearGradient(d?W:0,0,d?W*.4:W*.6,0),c=d?"#4d7dff":"#ff3550";v.addColorStop(0,c+"cc");v.addColorStop(1,c+"00");F.on(()=>{g.fillStyle=v;g.fillRect(0,0,W,H)},{a:.75*(1-part(t,MOVES[last],MOVES[last]+.35)),mode:"lighter"})}
    if(t>MATE)F.fill("#ffffff",.5*(1-part(t,MATE,MATE+.09)));F.fill("#000000",part(t,4.6,this.black))}};

// ---- Bocchi the Rock!: feedback. The page squashes into four strings that get louder and louder, until somebody pulls the plug.
export const FLAT=[1.5,2.15],PLUG=4.05;
const BAND=["#ff7ab8","#ffd23f","#4f8cff","#ff4848"];
export const bocchi={dim:6900,black:4.95,hush:[PLUG,.03],buzz:[0,1500,60,90,60,80,80,70,80,60,100,50,100,40,120,30,140,20,900],
  make(x,W,H){x.rows=BAND.map((_,i)=>{const e=i?x.page.cloneNode(true):x.page;if(i)x.page.after(e);e.style.clipPath=`inset(${i*25}% 0 ${75-i*25}% 0)`;e.style.transformOrigin=`50% ${i*25+12.5}%`;return e})},
  song:(at,{dip,bend,v})=>{at(.1,()=>dip(v*.8,.6));for(let i=0;i<9;i++){at(.7+i*.11,()=>dip(v*(i%2?.7:.35),.05))}at(FLAT[0],()=>dip(v*.22,.7));at(2.4,()=>dip(.03,1.4))},
  draw(F,t,x){const {g,W,H,u}=F,amp=part(t,.25,1.5),f=in3(part(t,...FLAT)),loud=part(t,2.05,PLUG),off=t-PLUG,j=floor(t*50);
    x.rows.forEach((e,i)=>{const y=max(.004,1-f);e.style.opacity=f>=1?0:1;e.style.transform=`translate(${sin(t*(31+i*7)+i*2)*amp*amp*H*.03*(1+f)}px,${sin(t*47+i)*amp*3*u}px) scale(${1+.02*amp},${y})`;e.style.filter=`brightness(${mix(1,.75,amp)+1.6*f}) saturate(${1-.5*amp})`});
    if(t>FLAT[0]){const a=part(t,FLAT[0]+.2,FLAT[1]);F.on(()=>{g.lineJoin="round";BAND.forEach((c,i)=>{const y=H*mix((i*2+1)/8,.5,.55*loud*(off<0?1:1-out3(part(off,0,.05)))),A=off<0?H*(.004+.4*loud**1.9)*(1+.25*sin(t*9+i)):H*.22*Math.exp(-off*42)*cos(off*120),k=3+i*1.5+loud*8,sp=t*(17+i*3+loud*16);for(const [w,al] of[[20,.22],[7,.9],[2.2,1]]){g.globalAlpha=al*a*(off<0?1:max(0,1-off/.62));g.strokeStyle=w<3?"#ffffff":c;g.lineWidth=w*u*(off<0?1+loud:max(.2,1-off));g.beginPath();for(let q=0;q<=150;q++){const p=q/150,env=sin(p*Math.PI)**.6,v=sin(p*k*TAU+sp)*.6+sin(p*k*2.7*TAU-sp*1.6+i)*.3*(1+loud)+(loud>.45?(rnd(q+j*3+i*200)-.5)*(loud-.45)*1.3:0);g[q?"lineTo":"moveTo"](p*W,y+v*env*A)}g.stroke()}})},{mode:"lighter"});
      if(off<0&&loud>.3){for(let i=0;i<4;i++)F.glow(W*(i+.5)/4,H/2,H*.55*loud,BAND[i],.28*loud);F.fill("#ffffff",.22*max(0,loud-.75)*4*rnd(j))}}
    if(off>=0){F.fill("#ffffff",.6*(1-part(off,0,.05)));F.fill("#000000",part(off,.4,.75))}}};

// ---- Bunny Girl Senpai: one thing after the other is forgotten. It starts to snow, and in the end nobody remembers who that was.
const GONE=i=>.75+2.7*((i*.618+.11)%1),ASK=3.65,SKY="#1c1a3e";
export const mai={dim:7800,black:5.95,hush:[3.1,.6],buzz:[0,3700,40,1100,20,90,20,90,20,90,20,90,20,90,20],
  song:(at,{dip,sink,v})=>{at(.3,()=>dip(v*.7,1.2));at(.9,()=>sink?.(700,2.2));at(1.8,()=>dip(v*.35,1.2))},
  draw(F,t,x){const {g,W,H,u,tall}=F,c=io(part(t,.1,2.2)),all=part(t,3,3.75);x.page.style.filter=`saturate(${1-.75*c}) brightness(${1-.12*c})`;x.page.style.transform=`scale(${1+.03*part(t,0,4)})`;x.page.style.opacity=1-all;
    // first it's only a white shape, and then there never was anything
    x.bits.forEach((b,i)=>{const s=GONE(i),q=part(t,s,s+.28),z=part(t,s+.28,s+.85);b.e.style.filter=q?`brightness(${1-q}) invert(${q}) blur(${(z*5).toFixed(1)}px)`:"none";b.e.style.opacity=1-z});
    F.fill(SKY,.5*c+.5*all);F.on(()=>{const v=g.createLinearGradient(0,H*.35,0,H);v.addColorStop(0,"#ff8f7a00");v.addColorStop(1,"#d0719a");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:.5*c*(1-part(t,3.4,5.2))});
    x.bits.forEach((b,i)=>{const s=GONE(i),a=part(t,s,s+.25)*(1-part(t,s+.28,s+.9));if(a)F.on(()=>{g.shadowColor="#ffffff";g.shadowBlur=26*u;g.fillStyle="#ffffff";g.beginPath();g.roundRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h,10*u);g.fill()},{a:.85*a})});
    x.bits.forEach((b,i)=>{const q=t-GONE(i)-.28;if(q<0||q>1.3)return;for(let k=0;k<7;k++){const z=span(i*9+k,1.5,4.5)*u;F.on(()=>{g.fillStyle="#ffffff";g.beginPath();g.arc(b.x+span(i*9+k+3,-.5,.5)*b.w+sin(q*3+k)*8*u,b.y+span(i*9+k+5,-.5,.5)*b.h-q*H*.05*span(k,.5,1.6),z,0,TAU);g.fill()},{a:(1-q/1.3)*.8})}});
    F.on(()=>{g.fillStyle="#ffffff";for(let i=0;i<(tall?80:150);i++){const z=span(i,.4,1.6),y=((rnd(i*3)+t*.075*z)%1.1-.05)*H,X=((rnd(i*7)+.02*sin(t*.9*z+i)+t*.012)%1.05)*W;g.globalAlpha=min(1,z*.65);g.beginPath();g.arc(X,y,z*2.7*u,0,TAU);g.fill()}},{a:part(t,.9,2.6)*(1-part(t,5.3,5.9))});
    // somebody asks. The letters go too
    if(t>ASK){const s=`Who is ${x.who}?`,n=s.length;let size=tall?W*.13:H*.115;g.font=`600 ${size}px ${getComputedStyle(document.body).fontFamily}`;const k=min(1,W*.84/g.measureText(s).width);size*=k;g.font=`600 ${size}px ${getComputedStyle(document.body).fontFamily}`;g.textBaseline="middle";g.textAlign="left";const full=g.measureText(s).width;[...s].forEach((ch,i)=>{const out=4.75+((i*.618+.35)%1)*.75,a=part(t,ASK+i*.03,ASK+.4+i*.03)*(1-part(t,out,out+.22));F.on(()=>{g.fillStyle="#ffffff";g.fillText(ch,W/2-full/2+g.measureText(s.slice(0,i)).width,H*.48-H*.012*part(t,out,out+.22))},{a})})}
    F.fill("#000000",part(t,5.3,this.black))}};
