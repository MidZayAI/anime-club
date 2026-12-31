// More reveal entrances: Domestic Girlfriend, My Dress-Up Darling, Mob Psycho 100 and Spy x Family. reveals.js explains how a film works.
import {calmer,picture,hypot,TAU,PI,abs,min,max,sin,cos,floor,part,mix,out3,out5,in3,io,rnd,span,BODY} from "./reveal.js";
import {put,sky,sparks} from "./reveals2.js";

const HUSH=.5;
// Part of a picture (x, y, w, h in parts of it) that fills a box on the screen
export const crop=(F,n,[x,y,w,h],X,Y,W,H,v=.5)=>{const p=picture(n);if(!p.naturalWidth)return;const a=p.naturalWidth,b=p.naturalHeight,k=max(W/(w*a),H/(h*b)),sw=W/k,sh=H/k;F.g.drawImage(p,x*a+(w*a-sw)/2,y*b+(h*b-sh)*v,sw,sh,X,Y,W,H)};

// A soft dark spot, so whatever is on top of it can be read
export const pool=(F,x,y,r,col,a=1)=>F.on(()=>{const v=F.g.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,col);v.addColorStop(.45,col+"cc");v.addColorStop(1,col+"00");F.g.fillStyle=v;F.g.fillRect(x-r,y-r,r*2,r*2)},{a});

// ---- Domestic Girlfriend: heartbreak. Rain on a window, until the glass can't take it anymore.
const CRIM="#e0102e",RAIN="#a9c4e8";
function rain(F,t,n,col,a,{speed=1,tilt=.06,len=1}={}){const {g,W,H,u}=F;F.on(()=>{g.strokeStyle=col;for(const near of[0,1]){g.lineWidth=(near?2.6:1.3)*u;g.beginPath();for(let i=near;i<n;i+=2){const z=near?1.5:1,l=span(i,40,110)*u*z*len,y=((rnd(i+7)+t*speed*span(i+3,.9,1.5)*z)%1.2-.1)*H,x=((rnd(i)+y/H*tilt+1)%1.1-.05)*W;g.moveTo(x,y);g.lineTo(x-tilt*l,y-l)}g.stroke()}},{a})}
// Drops that sit on the glass, and now and then one runs down
function wet(F,t,n,a){const {g,W,H,u}=F;F.on(()=>{for(let i=0;i<n;i++){const run=i%4===0,q=(t*span(i,.05,.16)+rnd(i+5))%1,x=rnd(i+11)*W+(run?sin(q*20+i)*5*u:0),y=(run?q*1.15-.05:rnd(i+17))*H,s=span(i+23,2.5,8)*u;if(run){g.fillStyle="#cfe0ff22";g.fillRect(x-s*.35,y-H*.22,s*.7,H*.22)}g.fillStyle="#0a142455";g.beginPath();g.ellipse(x,y,s,s*1.25,0,0,TAU);g.fill();g.fillStyle="#e6f0ffcc";g.beginPath();g.ellipse(x-s*.25,y-s*.4,s*.32,s*.42,0,0,TAU);g.fill()}},{a})}
function cracks(F,x,y,p,seed=0){const {g,W,H,u}=F,R=hypot(W,H)*.75;F.on(()=>{g.lineJoin="round";for(const [w,c] of[[7,"#bcd6ff44"],[2.2,"#ffffff"]]){g.strokeStyle=c;g.lineWidth=w*u;g.beginPath();for(let i=0;i<13;i++){const b=(i+rnd(seed+i)*1.3)/13*TAU,L=R*p*span(seed+i+20,.55,1.1);g.moveTo(x,y);for(let k=1;k<=8;k++){const q=k/8,j=span(seed+i*9+k,-.09,.09)*(1-q*.4);g.lineTo(x+cos(b+j)*L*q,y+sin(b+j)*L*q)}}for(let i=0;i<22;i++){const b=rnd(seed+i+300)*TAU,L=R*p*span(seed+i+330,.1,.75),c=b+span(seed+i+360,-.9,.9),l=R*p*span(seed+i+390,.06,.22),X=x+cos(b)*L,Y=y+sin(b)*L;g.moveTo(X,Y);g.lineTo(X+cos(c)*l*.5+5*u,Y+sin(c)*l*.5);g.lineTo(X+cos(c+.25)*l,Y+sin(c+.25)*l)}g.stroke()}},{a:.85,mode:"lighter"})}
function shards(F,x,y,d,n,seed,tint){const {g,W,H,u}=F,R=hypot(W,H)*.62;for(let i=0;i<n;i++){const b=(i*2.399)%TAU,r0=R*((i+.5)/n)**.6,z=span(seed+i,.6,2.4),go=out3(part(d,0,1.7)),r=r0*(1+go*z*1.7)+d*24*u*z,s=span(seed+i*3,50,150)*u*(1+go*z*.8),a=1-part(d,.7+rnd(i)*.5,1.9);if(a<=0)continue;g.save();g.translate(x+cos(b)*r,y+sin(b)*r+d*d*150*u*z);g.rotate(b+d*span(seed+i*5,-3,3));g.scale(1,.25+.75*abs(cos(d*span(seed+i*7,1,4))));g.globalAlpha*=a;g.beginPath();g.moveTo(-s*.5,-s*span(i+1,.1,.5));g.lineTo(s*span(i+2,.3,.6),-s*.25);g.lineTo(s*span(i+3,-.1,.3),s*.55);g.closePath();const v=g.createLinearGradient(-s*.5,-s*.5,s*.5,s*.5);v.addColorStop(0,"#ffffffcc");v.addColorStop(.4,tint);v.addColorStop(1,"#ffffff55");g.fillStyle=v;g.fill();g.strokeStyle="#ffffff";g.lineWidth=1.6*u;g.stroke();g.restore()}}
// One of them on each side of the window
function pair(F,z,gap=0){const {g,W,H,tall}=F;for(const [n,s] of[["girl-hina",0],["girl-rui",1]]){const a=tall?W:W/2,b=tall?H/2:H;g.save();g.beginPath();tall?g.rect(0,s*b,W,b):g.rect(s*a,0,a,H);g.clip();g.translate((tall?0:s*a)+a/2,(tall?s*b:0)+b/2);g.scale(z,z);g.translate(-a/2,-b/2);crop(F,n,s?[.3,.04,.46,.8]:[.3,.04,.48,.8],0,0,a,b);g.restore()}}
export const girl={art:["girl-rui","girl-hina","girl-classroom","girl-logo"],hit:8,len:18,still:16,beat:.4651,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3.2){const p=part(t,.2,3.2);F.shot("girl-classroom",{x:.5,y:.2,z:mix(1.16,1.04,p)});F.gray();F.fill("#2c447a",.75,"multiply");F.glow(W*.1,H*.1,H,"#7fa6e8",.3);F.fill("#000000",1-part(t,.2,1.8));rain(F,t,70,RAIN,.35*part(t,0,.8));wet(F,t,60,.8*part(t,.4,1.6));F.dark(.95)}
      else if(t<4.6){const p=part(t,3.2,4.6);F.shot("girl-rui",{x:tall?.51:.5,y:.4,z:mix(1.3,1.42,p)});F.fill("#1a2c55",.45,"multiply");rain(F,t,80,RAIN,.5);wet(F,t,46,.7);F.dark(.9)}
      else if(t<6){const p=part(t,4.6,6),z=tall?1.35:2.1;F.on(()=>{const q=F.shot("girl-hina",{x:tall?.62:.62,y:.42,z:z*mix(1,1.05,p)});F.gray(.75);F.fill("#25365e",.4,"multiply");if(q){const X=q.X+q.w*.548,y0=q.Y+q.h*.34,y1=q.Y+q.h*.62,m=in3(part(t,4.8,5.9))*.8+.2*part(t,4.8,5.9),Y=mix(y0,y1,m);F.on(()=>{g.strokeStyle="#eaf3ff";g.lineWidth=4*u;g.lineCap="round";g.beginPath();g.moveTo(X,y0);g.lineTo(X+3*u,Y);g.stroke()},{a:.45});F.glow(X+3*u,Y,34*u,"#dceaff",.9)}});F.dark(.95,.55)}
      else if(t<this.hit-HUSH){const p=part(t,6,7.5),z=mix(1.06,1.22,in3(p));F.on(()=>{F.shake(calmer(3+16*in3(p)),t);pair(F,z);F.gray(.8);F.fill("#1f3262",.45,"multiply");F.fill(CRIM,.35*in3(p),"overlay")});rain(F,t,90,RAIN,.5,{speed:1.3});const k=[6.1,6.6,7,7.25].reduce((m,a,i)=>t>a?max(m,[.16,.36,.62,1][i]*out5(part(t,a,a+.12))):m,0);cracks(F,W/2,H*.47,k,3);F.dark(.85)}
      else{const p=part(t,7.5,8);F.glow(W/2,mix(H*.3,H*.62,p**2),20*u,"#dceaff",.95)}
      F.bars(1);F.grain(t,.9);return}
    const end=d>=6,cry=d>=B*8&&d<B*12,x=end&&!tall?W*.7:W*.52;
    F.on(()=>{F.shake(calmer(24*(1-part(d,0,.7))+(d>=B*12?14*(1-part(d,B*12,B*12+.4)):0)),d);
      if(cry){const p=part(d,B*8,B*12);F.shot("girl-hina",{x:tall?.52:.52,y:.4,z:mix(tall?1.2:1.45,tall?1.1:1.2,out3(p))});F.fill(CRIM,.22,"overlay");rain(F,d*.35,60,"#ffe4d0",.5,{len:.5});F.dark(.7);return}
      if(d<B*8){pair(F,mix(1.02,1.1,part(d,0,4)),W*.02);F.fill(CRIM,.16,"overlay");F.glow(W/2,H*.4,H,"#ff5a5a",.3+.2*(1-(d%B)/B));F.on(()=>{const v=tall?g.createLinearGradient(0,H*.4,0,H*.6):g.createLinearGradient(W*.42,0,W*.58,0);v.addColorStop(0,"#ff2a4000");v.addColorStop(.5,"#ff2a40");v.addColorStop(1,"#ff2a4000");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:.5,mode:"lighter"})}
      else{F.shot("girl-hina",{x:tall?.54:end?.37:.4,y:tall?.42:.4,z:(tall?1.12:1.38)*(1+.008*d)});F.fill(CRIM,.14,"overlay");F.fill("#5a0820",.25,"multiply");pool(F,tall?W/2:W*.12,tall?H*.95:H*.4,tall?H*.6:W*.44,"#1d0208",.85);if(tall)pool(F,W/2,0,H*.4,"#1d0208",.8)}
      rain(F,d*.4,90,"#ffe4e4",.5,{len:.55});F.dark(.7)});
    if(d<1.9)shards(F,W/2,H*.47,d,64,5,"#ff9ab055");
    if(d>=B*12-.18){if(end)F.logo("girl-logo",3,{x:tall?W/2:W*.25,y:H*(tall?.13:.26),w:tall?W*.7:W*.38,glow:CRIM,title:info.title});else F.logo("girl-logo",d-B*12,{x:tall?W/2:W*.3,y:H*(tall?.76:.66),w:min(W*.8,680*u),glow:"#ffffff",title:info.title})}
    F.plate(d-6,info,{ink:"#1d0208"});F.bars(1-out3(part(d,0,.2)));F.flash("#ffffff",1-part(d,.02,.2));if(end)F.flash(CRIM,.8*(1-part(d,6,6.22)));if(cry)F.flash("#fff0e0",.6*(1-part(d,B*8,B*8+.18)));F.grain(t,.7)}};

// ---- My Dress-Up Darling: sparkle. A needle in the dark, and then the curtain opens.
const PINK="#ff5fa8",LEMON="#ffe14a",MINT="#5fe3e0",CREAM="#fff6fb";
function star(g,s,k=4,q=.28){g.beginPath();for(let i=0;i<k*2;i++){const r=i%2?s*q:s,b=i/k*PI-PI/2;g[i?"lineTo":"moveTo"](cos(b)*r,sin(b)*r)}g.closePath()}
function heart(g,s){g.beginPath();g.moveTo(0,s*.9);g.bezierCurveTo(-s*1.5,-s*.1,-s*.75,-s*1.15,0,-s*.42);g.bezierCurveTo(s*.75,-s*1.15,s*1.5,-s*.1,0,s*.9);g.closePath()}
const confetti=(F,t,n,seed,o)=>F.fall(t,n,seed,(s,i)=>{const {g}=F;g.fillStyle=[PINK,LEMON,MINT,"#ffffff","#b98cff"][i%5];if(i%3===0)star(g,15*s,5,.45);else if(i%3===1)heart(g,10*s);else{g.beginPath();g.roundRect(-9*s,-4*s,18*s,8*s,2*s)}g.fill()},{speed:1.5,size:1.3,wind:.3,...o});
const twinkle=(F,t,n,seed,a,col="#ffffff")=>{const {g,W,H,u}=F;for(let i=0;i<n;i++){const q=(t*span(seed+i,.5,1.1)+rnd(seed+i*3))%1,k=floor(t*span(seed+i,.5,1.1)+rnd(seed+i*3));F.on(()=>{g.translate(rnd(seed+i*7+k)*W,rnd(seed+i*11+k)*H);g.fillStyle=col;star(g,span(i,14,40)*u*sin(q*PI),4,.13);g.fill()},{a})}};
// A ribbon that waves its way across. p: how much of it is there
function ribbon(F,t,p,y,amp,w,col,col2,seed){const {g,W,H,u}=F,n=46;for(let i=0;i<n*p;i++){const f=q=>[(q/n*1.3-.15)*W,y*H+sin(q*.22+t*2.4+seed)*amp*H+sin(q*.09+seed*2)*amp*H*.7],[x,Y]=f(i),[X,Z]=f(i+1.15),k=cos(i*.22+t*2.4+seed),h=w*u*(.35+.65*abs(k));g.fillStyle=k>0?col:col2;const e=w*u*(.35+.65*abs(cos((i+1.15)*.22+t*2.4+seed)));g.beginPath();g.moveTo(x,Y-h/2);g.lineTo(X,Z-e/2);g.lineTo(X,Z+e/2);g.lineTo(x,Y+h/2);g.fill()}}
function drape(F,open,t){const {g,W,H}=F,n=7;for(const s of[-1,1])for(let i=0;i<n;i++){const w=W/2/n,x=s<0?i*w*(1-open*.92)-open*W*.04:W-(i+1)*w*(1-open*.92)+open*W*.04,ww=w*(1-open*.6)+2+sin(t*2+i)*2,v=g.createLinearGradient(x,0,x+ww,0);v.addColorStop(0,"#5c0a34");v.addColorStop(.45,"#e0357f");v.addColorStop(.7,"#a31a58");v.addColorStop(1,"#4a0628");g.fillStyle=v;g.fillRect(x,-H*.1,ww,H*1.2)}}
const STITCH=.3;
export const doll={art:["marin","doll-mirror","doll-phone","doll-sky","doll-logo"],hit:8,len:18,still:16,beat:.4615,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3.3){const y=H*.6,k=max(0,(t-.4)/STITCH),n=floor(k),x0=W*(tall?.12:.22),st=(tall?58:74)*u,cam=min(0,W*.62-(x0+k*st)),q=k%1,dip=t>.4?abs(sin(q*PI)):1;sky(F,[[0,"#08050c"],[.6,"#1a0d1e"],[1,"#2b1430"]]);F.on(()=>{g.translate(cam,0);g.fillStyle="#3b1c40";g.fillRect(-W,y,W*5,H);g.fillStyle="#6a3266";g.fillRect(-W,y,W*5,4*u);
          g.lineCap="round";g.strokeStyle=PINK;g.lineWidth=7*u;for(let i=0;i<n;i++){g.beginPath();g.moveTo(x0+i*st+9*u,y+15*u);g.lineTo(x0+(i+1)*st-9*u,y+15*u);g.stroke()}
          const X=x0+n*st+io(q)*st,Y=y-(1-dip)*0-mix(0,150*u,1-dip);F.glow(X,y,170*u,"#ff9ad0",.5*(1-dip));g.strokeStyle="#ff9ad0";g.lineWidth=3*u;g.beginPath();g.moveTo(X,Y-105*u);g.quadraticCurveTo(X-190*u,Y-300*u,X-130*u,-H*.1);g.stroke();
          const v=g.createLinearGradient(X-9*u,0,X+9*u,0);v.addColorStop(0,"#7f8596");v.addColorStop(.4,"#ffffff");v.addColorStop(1,"#69708a");g.fillStyle=v;g.beginPath();g.moveTo(X,Y+14*u);g.lineTo(X-8*u,Y-90*u);g.lineTo(X-8*u,Y-420*u);g.lineTo(X+8*u,Y-420*u);g.lineTo(X+8*u,Y-90*u);g.fill();g.fillStyle="#2b1430";g.beginPath();g.ellipse(X,Y-105*u,2.6*u,12*u,0,0,TAU);g.fill()},{a:part(t,.1,.6)});F.dark(1)}
      else if(t<4.6){const p=part(t,3.3,4.6);sky(F,[[0,"#12060f"],[1,"#3a1030"]]);ribbon(F,t,out3(p),.3,.12,120,PINK,"#a02562",1);ribbon(F,t+3,out3(part(p,.15,1)),.55,.15,100,LEMON,"#b8912a",3);ribbon(F,t+6,out3(part(p,.3,1)),.78,.1,130,MINT,"#2b8c94",5);twinkle(F,t,9,50,.8);F.dark(.85)}
      else if(t<6){const lit=[4.75,4.95,5.15,5.35].filter(a=>t>a).length/4;F.shot("doll-mirror",{x:tall?.56:.72,y:.36,z:tall?mix(1.05,1.12,part(t,4.6,6)):mix(1.7,1.82,part(t,4.6,6))});F.fill("#1a0820",.85-.4*lit,"multiply");const n=tall?7:6;for(const s of[0,1])for(let i=0;i<n;i++){const on=t>4.75+(i/n)*.7,X=s?W*(tall?.93:.94):W*(tall?.07:.06),Y=H*(.16+i/(n-1)*.68);F.glow(X,Y,(on?90:14)*u,on?"#ffd9a0":"#5a4a50",on?.95:.6);F.on(()=>{g.fillStyle=on?"#fffbe8":"#4a3c48";g.beginPath();g.arc(X,Y,15*u,0,TAU);g.fill()})}F.dark(.8)}
      else if(t<this.hit-HUSH){const p=part(t,6,7.5);drape(F,0,t);F.fill("#000000",.55);F.on(()=>{const r=min(W*.46,H*.42)*(1.1-.35*p);g.beginPath();g.ellipse(W/2,H*.5,r,r,0,0,TAU);g.clip();drape(F,0,t);F.glow(W/2,H*.5,r*1.4,"#ffd0e8",.55);const h=H*(tall?.52:1);put(F,"marin",.42,.45,W/2,H*.5,h,{shade:.86,shadeCol:"#22040f",glow:["#ffd0e8",.9]})});twinkle(F,t,6+floor(p*14),90,.9,"#ffe9f4");F.dark(.7)}
      else F.on(()=>{const p=part(t,7.5,8);g.translate(W/2,H*.48);g.rotate(p*.5);g.fillStyle="#ffffff";star(g,(16+50*in3(p))*u,4,.1);g.fill()});
      F.bars(1);F.grain(t,.7);return}
    const end=d>=6,cut=d>=B*8&&d<B*12?(d<B*10?1:2):0,x=tall?W*.5:end?W*.71:d>=B*12?W*.66:W*.5,y=H*.46;
    F.on(()=>{F.shake(calmer(10*(1-part(d,0,.4))+(d>=B*12?12*(1-part(d,B*12,B*12+.35)):0)),d);
      if(cut){const q=(d-B*(cut===1?8:10))/(B*2);F.shot(cut===1?"doll-phone":"doll-sky",cut===1?{x:tall?.36:.5,y:.4,z:mix(1.22,1.08,out3(q))}:{x:tall?.3:.45,y:.55,z:mix(1.08,1.2,q)});confetti(F,d,24,300,{near:true});F.flash("#ffffff",1-part(q,0,.18));return}
      F.fill(CREAM);const cols=[PINK,"#ff8fc4",LEMON,"#fff0a0",MINT,"#a8f0ee"];F.on(()=>{for(let i=0;i<24;i++){const b=i/24*TAU+d*.18,c=b+TAU/24+.004,R=hypot(W,H)*out5(part(d,0,.5));g.fillStyle=cols[i%6];g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(b)*R,y+sin(b)*R);g.lineTo(x+cos(c)*R,y+sin(c)*R);g.fill()}});F.glow(x,y,H*.85,"#ffffff",.95);
      F.on(()=>{const v=1+.05*(1-(d%B)/B);g.translate(x,y);g.scale(v,v);g.fillStyle="#ffffff";heart(g,H*(tall?.34:.66));g.fill();g.strokeStyle=PINK;g.lineWidth=9*u;g.setLineDash([30*u,18*u]);g.lineDashOffset=-d*60*u;heart(g,H*(tall?.31:.61));g.stroke();g.setLineDash([])});
      confetti(F,d,30,120,{near:false});const k=out5(part(d,.03,.6)),hop=abs(sin(d/B*PI))*10*u,h=H*(tall?.98:1.3);put(F,"marin",.42,.4,x,y+H*(tall?.04:.03)-hop+(1-k)*H*.5,h*(1+.01*d),{glow:["#ffffff",1]});confetti(F,d+4,26,200,{near:true,size:1.8});twinkle(F,d,12,400,.95)});
    if(d<.7)drape(F,out5(part(d,0,.65)),t);
    if(d>=B*12)pool(F,tall?W/2:W*.25,H*(tall?(end?.12:.74):end?.24:.6),tall?W*.7:W*.36,"#8a1450",(end?.9:.8)*part(d,B*12,B*12+.1));
    if(d>=B*12-.18){if(end)F.logo("doll-logo",3,{x:tall?W/2:W*.25,y:H*(tall?.16:.27),w:tall?W*.62:W*.34,glow:"#b81a63",title:info.title});else F.logo("doll-logo",d-B*12,{x:tall?W/2:W*.27,y:H*(tall?.74:.62),w:min(W*.74,600*u),glow:"#b81a63",title:info.title})}
    F.plate(d-6,info,{ink:"#5a0c36"});F.bars(1-out3(part(d,0,.2)));F.flash("#ffffff",1-part(d,.03,.3));if(end)F.flash("#ffffff",.8*(1-part(d,6,6.22)));F.grain(t,.2)}};

// ---- Mob Psycho 100: overload. The number goes up, and nobody wants to be there when it's full.
const NEON=["#ff2f9e","#22d3ff","#b6ff3a","#ffd21f","#8a4bff"];
const LEVELS=[[0,0],[.5,3],[1.1,11],[1.7,19],[2.4,28],[3,34],[4.3,52],[5.6,67],[6,74],[6.35,81],[6.65,87],[6.9,92],[7.1,95],[7.25,97],[7.38,98],[7.46,99]];
const level=t=>LEVELS.reduce((m,[a,v])=>t>=a?v:m,0);
// The number, with its colors slipping apart. k: how badly
function meter(F,n,x,y,s,k,t,a=1){const fit=n<100?F.W*.86:0,j=i=>calmer(span(floor(t*16)+i,-1,1)*k*s*.09);F.on(()=>{F.on(()=>F.text(n+"%",x+j(1)-k*s*.04,y+j(2),s,{col:"#ff2f9e",weight:900,fit}),{mode:"lighter"});F.on(()=>F.text(n+"%",x+j(3)+k*s*.04,y+j(4),s,{col:"#22d3ff",weight:900,fit}),{mode:"lighter"});F.text(n+"%",x,y,s,{col:"#ffffff",weight:900,fit})},{a})}
// "100%" as one picture: text this big is too slow to draw again at every size
let full=null;
function burst(F,x,y,s,a){if(a<=0)return;if(!full){full=document.createElement("canvas");full.width=1500;full.height=560;const g=full.getContext("2d");g.font='900 440px Unbounded,sans-serif';g.letterSpacing="-0.04em";g.textAlign="center";g.textBaseline="middle";for(const [col,dx,dy] of[["#ff2f9e",-18,-9],["#22d3ff",18,9],["#ffffff",0,0]]){g.fillStyle=col;g.fillText("100%",750+dx,290+dy,1420)}}
  const k=s/440;F.on(()=>F.g.drawImage(full,x-750*k,y-290*k,1500*k,560*k),{a})}
// Rings that never keep their shape, in every color at once
function waves(F,x,y,t,cols,n,wob=1,a=1){const {g,W,H}=F,R=hypot(W,H)*.75;F.on(()=>{for(let i=n;i>=0;i--){const k=(i+(t*2.2)%1)/n,c=(i-floor(t*2.2))%cols.length;g.fillStyle=cols[(c+cols.length*99)%cols.length];g.beginPath();for(let j=0;j<=54;j++){const b=j/54*TAU,r=R*k*k**.35*(1+wob*(.09*sin(b*5+t*3+i)+.06*sin(b*9-t*4+i*2)));g[j?"lineTo":"moveTo"](x+cos(b)*r,y+sin(b)*r)}g.fill()}},{a})}
const rise=(F,t,n,seed,a)=>F.fall(t,n,seed,(s,i)=>{const {g}=F;g.fillStyle=["#14121c","#2a2438","#3d3452"][i%3];g.beginPath();for(let j=0;j<5;j++){const b=j/5*TAU;g.lineTo(cos(b)*17*s*span(i*5+j,.6,1.3),sin(b)*17*s*span(i*7+j,.6,1.3))}g.fill()},{speed:-1.3,wind:0,size:1.3,a});
export const mob={art:["mob","mob-neon","mob-city","mob-eyes","mob-head","mob-power","mob-logo"],hit:8,len:18,still:16,beat:.3571,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,S=min(W,H*1.2);F.fill("#000000");
    if(d<0){const n=level(t),a=LEVELS.reduce((m,[a])=>t>=a?a:m,0),kick=1-part(t,a,a+.25);
      if(t<3){const p=part(t,0,3);F.shot("mob-neon",{x:.5,y:mix(.1,.62,io(p)),z:tall?1.05:1.02});F.fill("#000000",.35+.3*(1-p));meter(F,n,W/2,H*(tall?.3:.5),S*(.16+.03*kick),.15+.5*kick,t,part(t,.15,.6));F.dark(.9)}
      else if(t<4.3){const p=part(t,3,4.3);F.shot("mob-city",{x:.52,y:mix(.6,.42,p),z:mix(1.35,1.2,p)});F.fill("#0a0622",.6,"multiply");rise(F,t,34,40,1);meter(F,n,W*(tall?.5:.8),H*(tall?.76:.72),S*.17,.2+.6*kick,t);F.dark(.85)}
      else if(t<5.6){const p=part(t,4.3,5.6),o=out5(part(t,4.65,4.8));F.shot("mob-eyes",{x:.54,y:tall?.3:.3,z:mix(tall?1.25:1.02,tall?1.35:1.1,p)});F.fill("#000000",.8*(1-o));rise(F,t,20,60,.9);meter(F,n,W*(tall?.5:.17),H*(tall?.76:.72),S*.17,.2+.8*kick,t);F.dark(.9)}
      else if(t<this.hit-HUSH){const p=part(t,5.6,7.5);F.on(()=>{F.shake(calmer(4+26*in3(p)),t);waves(F,W/2,H/2,t*(1+p),["#0d0620","#2a0f52","#0d0620","#0a3a5a","#0d0620","#5a0f48"],11,1.2);F.fill("#000000",.35*(1-p));for(let i=0;i<5;i++){const k=floor(t*22)+i*13,b=span(k,0,TAU);F.bolt(W/2+cos(b)*S*.2,H/2+sin(b)*S*.2,W/2+cos(b)*W*.7,H/2+sin(b)*H*.7,k,2.6*u,NEON[i],p)}rise(F,t*1.5,44,80,1);meter(F,n,W/2,H/2,S*mix(.3,.52,p)*(1+.12*kick),.4+1.2*p,t)});F.dark(.7)}
      else F.text("99%",W/2,H/2,S*.07,{col:"#ffffff",weight:900,a:.9-.5*part(t,7.5,8)});
      F.bars(1);F.grain(t,1);return}
    const end=d>=6,cut=d<B*8?0:d<B*10?1:d<B*12?2:0,x=end&&!tall?W*.7:W*.5,y=H*(tall?.56:.46);
    F.on(()=>{F.shake(calmer(34*(1-part(d,0,1))+(d>=B*12?18*(1-part(d,B*12,B*12+.4)):0)),d);
      if(cut){const q=(d-B*(cut===1?8:10))/(B*2);F.shot(cut===1?"mob-head":"mob-power",cut===1?{x:tall?.52:.5,y:.4,z:mix(1.3,1.12,out3(q))}:{x:tall?.62:.5,y:.4,z:mix(1.05,1.18,q)});rise(F,d*1.6,30,20,1);F.flash(cut===1?LEMON:"#22d3ff",.9*(1-part(q,0,.16)));return}
      waves(F,x,y,d,NEON,12,1);F.glow(x,y,H*.9,"#ffffff",.75);F.debris(x,y,d,17,40,false,0,["#1a1428","#40345c","#8f7cc0"]);
      const k=out5(part(d,.04,.7)),h=H*(tall?1:1.2)*(1+.012*d),bob=sin(d*1.6)*10*u;F.on(()=>{for(let i=0;i<3;i++)for(const [w,q] of[[40,.16],[22,.24],[7,.7]])F.ring(x,y,H*(.25+.12*i)*k*(1+.04*sin(d*11+i)),w*u,NEON[(i+floor(d*8))%5],q)},{mode:"lighter"});
      if(d<1.1)burst(F,x+calmer(span(floor(t*16),-1,1)*S*.03),y,S*(.5+.9*out5(part(d,0,.9))),1-part(d,.5,1.05));
      put(F,"mob",.5,.42,x,y+bob+H*(tall?.0:.02)+(1-k)*H*.2,h,{a:part(d,.1,.35),glow:["#ffffff",1]});F.debris(x,y,d,99,24,true,sin(d*.5),["#120e1c","#2f2646","#7a68a8"]);
      for(let i=0;i<4;i++){const s=floor(d*18)+i*21,b=span(s,0,TAU);F.bolt(x+cos(b)*H*.2,y+sin(b)*H*.2,x+cos(b)*H*.6,y+sin(b)*H*.55,s,2.4*u,NEON[i],.85)}F.dark(.45)});
    if(d>=B*12-.18){if(end)F.logo("mob-logo",3,{x:tall?W/2:W*.26,y:H*(tall?.13:.25),w:tall?W*.8:W*.42,glow:"#12041f",title:info.title});else F.logo("mob-logo",d-B*12,{y:H*(tall?.76:.72),w:min(W*.86,780*u),glow:"#12041f",title:info.title})}
    F.plate(d-6,info,{ink:"#12041f"});F.bars(1-out3(part(d,0,.12)));F.flash("#ffffff",1-part(d,.02,.18));if(end)F.flash("#ff2f9e",.7*(1-part(d,6,6.2)));F.grain(t,.6)}};

// ---- Spy x Family: undercover. A secret file, three shadows, and the best family in town.
const TEAL="#5f9184",DEEP="#16302b",BLOOD="#b3121f",SAND="#ece3cc";
// EYES: the middle of each one's eyes, how wide and high the black bar is, and how much it tilts
const PANES=[[.0,.02,.33,.96],[.345,.02,.315,.96],[.675,.02,.325,.96]],EYES=[[.151,.197,.155,.075,-.36],[.505,.335,.185,.12,0],[.835,.245,.15,.09,.43]];
function paper(F,t,p){const {g,W,H,u,tall}=F,w=tall?W*.86:min(W*.62,H*1.12),h=tall?H*.56:H*.74,x=-w/2,y=-h/2,s=h/13;g.fillStyle="#00000066";g.fillRect(x+12*u,y+14*u,w,h);g.fillStyle=SAND;g.fillRect(x,y,w,h);g.fillStyle="#d9cda9";g.fillRect(x,y,w,s*1.5);
  F.on(()=>{for(let i=0;i<8;i++){const q=part(p,i*.105,i*.105+.13);if(q<=0)continue;let X=x+s;const Y=y+s*(3+i*1.12),e=x+w-s*(i%3===2?4:1.2);for(let j=0;X<x+s+(e-x-s)*q;j++){const l=min(span(i*17+j,.6,2.4)*s,e-X);g.fillStyle=rnd(i*31+j*3)<.34?"#17130f":"#8d8468";g.fillRect(X,Y,l,rnd(i*31+j*3)<.34?s*.62:s*.26);X+=l+s*.3}}});
  const k=part(t,2.3,2.42);if(k>0)F.on(()=>{g.translate(w*.2,h*.22);g.rotate(-.2);const z=mix(2.4,1,k);g.scale(z,z);g.strokeStyle=BLOOD;g.lineWidth=s*.2;const b=min(w*.62,s*9);g.strokeRect(-b/2,-s*1.05,b,s*2.1);F.text("TOP SECRET",0,s*.06,s*1.35,{col:BLOOD,weight:900,fit:b-s})},{a:k*.9})}
const iris=(F,x,y,r)=>{const {g,W,H}=F;g.fillStyle="#000000";g.beginPath();g.rect(-W,-H,W*3,H*3);g.arc(x,y,max(0,r),0,TAU,true);g.fill("evenodd")};
const slats=(F,t,a,b,ang=-.35)=>{const {g,W,H}=F,R=hypot(W,H),w=R*.09;F.fill(a);g.save();g.translate(W/2,H/2);g.rotate(ang);g.fillStyle=b;for(let i=-9;i<9;i++)g.fillRect(-R,(i*2+(t*.35)%2)*w*.5*2,R*2,w);g.restore()};
export const spy={art:["forgers","spy-three","spy-shadow","spy-anya","spy-logo"],hit:8,len:18,still:16,beat:.4,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3.1){const p=part(t,.3,2.2);sky(F,[[0,"#0b1512"],[1,"#1d332d"]]);F.on(()=>{const z=mix(1.18,1.04,io(part(t,0,3.1)));g.translate(W/2,H/2);g.rotate(-.06);g.scale(z,z);paper(F,t,p)},{a:part(t,.1,.7)});F.on(()=>{const X=W*(.4+.08*sin(t*.9)),v=g.createRadialGradient(X,H*.45,0,X,H*.45,max(W*.5,H*.6));v.addColorStop(0,"#00000000");v.addColorStop(.5,"#00000055");v.addColorStop(1,"#000000f5");g.fillStyle=v;g.fillRect(0,0,W,H)})}
      else if(t<4.6){const i=t<3.55?0:t<4?1:2,q=t-[3.1,3.55,4][i];F.shot("spy-shadow",{x:tall?[.68,.3,.48][i]:.5,y:.6,z:tall?1.12:1.18+.03*i+q*.05});if(!tall)F.on(()=>{const X=W*[.73,.28,.45][i],v=g.createRadialGradient(X,H*.5,H*.1,X,H*.5,H*.5);v.addColorStop(0,"#00000000");v.addColorStop(1,"#000000ee");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:i<2?1:1-part(t,4.2,4.4)});F.flash("#ffffff",.5*(1-part(q,0,.08)));F.dark(.8)}
      else if(t<6.1){sky(F,[[0,"#0d1714"],[1,"#243d36"]]);for(let i=0;i<3;i++){const a=4.6+i*.42,k=part(t,a,a+.12);if(k<=0)continue;const w=(tall?W*.52:min(W*.25,H*.46)),h=w*1.28,X=tall?W*(.36+.28*(i%2)):W*(.23+.27*i),Y=tall?H*(.25+.25*i):H*(.5+(i%2?.03:-.02)),r=[-.09,.05,-.04][i];F.on(()=>{g.translate(X,Y);g.rotate(r);const z=mix(1.7,1,out3(k));g.scale(z,z);g.fillStyle="#00000077";g.fillRect(-w/2+9*u,-h/2+12*u,w,h);g.fillStyle="#f4f0e4";g.fillRect(-w/2,-h/2,w,h);const m=w*.07,iw=w-m*2,ih=h-m*2-w*.17,[px,py,pw,ph]=PANES[i],P=picture("spy-three"),pr=(P.naturalWidth||16)/(P.naturalHeight||9);crop(F,"spy-three",[px,py,pw,pw*pr*ih/iw],-iw/2,-h/2+m,iw,ih);F.on(()=>{g.fillStyle="#808080";g.fillRect(-iw/2,-h/2+m,iw,ih)},{mode:"saturation"});const [ex,ey,ew,eh,tilt]=EYES[i],K=iw/pw;g.fillStyle="#0b0b0b";F.on(()=>{g.translate(-iw/2+(ex-px)*K,-h/2+m+(ey-py)*K/pr);g.rotate(tilt);g.fillRect(-ew*K/2,-eh*K/pr/2,ew*K,eh*K/pr)});g.fillStyle=BLOOD;g.beginPath();g.arc(0,-h/2+m*.4,m*.5,0,TAU);g.fill()},{a:k})}F.dark(.8)}
      else if(t<this.hit-HUSH){const p=part(t,6.1,7.5);F.shot("spy-anya",{x:tall?.77:.7,y:.42,z:tall?mix(1.05,1.15,p):mix(1.6,1.85,p)});F.fill("#122621",.72,"multiply");const X=W*(tall?.2:.46),Y=H*(tall?.42:.45);iris(F,X,Y,mix(hypot(W,H)*.6,min(W,H)*.16,io(p)));F.ring(X,Y,mix(hypot(W,H)*.6,min(W,H)*.16,io(p)),4*u,"#ffffff",.7);F.on(()=>{const R=mix(hypot(W,H)*.6,min(W,H)*.16,io(p));g.strokeStyle="#ffffff";g.lineWidth=2.5*u;g.beginPath();for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(X+a*R*.82,Y+b*R*.82);g.lineTo(X+a*R*1.25,Y+b*R*1.25)}g.stroke()},{a:.8})}
      else F.glow(W/2,H*.45,12*u,"#ff2a2a",.95*(floor((t-7.5)*8)%2?.25:1));
      F.bars(1);F.grain(t,.9);return}
    const end=d>=6,trio=d<B*8,x=end&&!tall?W*.7:W*.5;
    F.on(()=>{F.shake(calmer((trio?16*(1-part(d%(B*2),0,.22)):0)+(d>=B*8?18*(1-part(d,B*8,B*8+.4)):0)),d);
      if(trio){const n=min(3,floor(d/(B*2))+1),all=d>=B*6;F.fill(DEEP);for(let i=0;i<n;i++){const q=out5(part(d,i*B*2,i*B*2+.22)),s=tall?H/3:W/3,only=!all&&i===n-1,sl=(tall?W:H)*.07;g.save();g.beginPath();if(tall){const y0=i*s,dy=(1-q)*(i%2?1:-1)*W;g.translate(dy,0);g.moveTo(0,y0+(i?sl:0));g.lineTo(W,y0-(i?sl:0));g.lineTo(W,y0+s-(i<2?sl:0)-5*u);g.lineTo(0,y0+s+(i<2?sl:0)-5*u);g.clip();crop(F,"spy-three",[[0,.04,.33,.42],[.345,.1,.315,.42],[.675,.03,.325,.42]][i],0,y0-sl,W,s+sl*2)}else{const x0=i*s;g.translate(0,(1-q)*(i%2?1:-1)*H);g.moveTo(x0+(i?sl:-sl),0);g.lineTo(x0+s+(i<2?sl:sl*2)-6*u,0);g.lineTo(x0+s-(i<2?sl:-sl)-6*u,H);g.lineTo(x0-(i?sl:sl),H);g.clip();const z=1.04+.02*d;g.translate(x0+s/2,H/2);g.scale(z,z);g.translate(-x0-s/2,-H/2);crop(F,"spy-three",PANES[i],x0-sl,0,s+sl*2,H,.12)}if(only)F.flash("#ffffff",.6*(1-part(d,i*B*2,i*B*2+.14)));g.restore()}return}
      slats(F,d,TEAL,"#6d9f92");const R=min(W*.55,H*.5)*out5(part(d,B*8,B*8+.45));F.on(()=>{g.fillStyle=SAND;g.beginPath();g.arc(x,H*.47,R,0,TAU);g.fill();g.strokeStyle=BLOOD;g.lineWidth=10*u;g.beginPath();g.arc(x,H*.47,R*.9,0,TAU);g.stroke()});
      const h=H*(tall?.64:.9)*(1+.006*d),k=out5(part(d,B*8,B*8+.4));F.who("forgers",{x:x+10*u,y:H*(tall?.8:1)+(end?H*(tall?.01:.03):0),h:h*mix(.6,1,k),col:"#0d1f1b",a:.35});F.who("forgers",{x,y:H*(tall?.79:.985),h:h*mix(.6,1,k),glow:["#ffffff",.5]});
      sparks(F,d,26,70,"#fff2c4",{size:1.2,speed:.9});F.dark(.35)});
    if(d>=B*8-.18){if(end)F.logo("spy-logo",3,{x:tall?W/2:W*.25,y:H*(tall?.11:.24),w:tall?W*.84:W*.4,glow:DEEP,title:info.title});else F.logo("spy-logo",d-B*8,{y:H*(tall?.86:.8),w:min(W*.86,820*u),glow:DEEP,title:info.title})}
    F.plate(d-6,info,{ink:"#0c1f1a"});F.bars(1-out3(part(d,0,.15)));if(d<.12)F.flash("#ffffff",1-d/.12);if(end)F.flash("#ffffff",.8*(1-part(d,6,6.2)));F.grain(t,.6)}};
