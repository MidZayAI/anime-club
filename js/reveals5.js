// More reveal entrances: Bocchi the Rock!, Chainsaw Man, Bunny Girl Senpai and A Silent Voice. reveals.js explains how a film works.
import {calmer,hypot,TAU,PI,abs,min,max,sin,cos,floor,part,mix,out3,out5,in3,io,rnd,span} from "./reveal.js";
import {put,sky,sparks} from "./reveals2.js";
import {crop,pool} from "./reveals3.js";

const HUSH=.5,last=(l,t)=>{let i=-1;while(i+1<l.length&&t>=l[i+1])i++;return i};
// Somebody from the chest up, as one flat shape. x: the middle, y: the bottom, s: how tall
function bust(g,x,y,s,seed=0){const w=s*span(seed,.36,.42);g.beginPath();g.ellipse(x,y-s*.76,s*.165,s*.215,0,0,TAU);g.fill();g.beginPath();g.moveTo(x-s*.07,y-s*.62);g.lineTo(x-s*.075,y-s*.5);g.bezierCurveTo(x-w*.8,y-s*.46,x-w,y-s*.4,x-w*1.05,y);g.lineTo(x+w*1.05,y);g.bezierCurveTo(x+w,y-s*.4,x+w*.8,y-s*.46,x+s*.075,y-s*.5);g.lineTo(x+s*.07,y-s*.62);g.fill()}

// ---- Bocchi the Rock!: stage fright. An amp warms up, everybody stares, and then she plays.
const PINK="#ff7eb6",SKY="#39a8ff",STICKS=[6,6.4,6.8,7.2],MEMBER=["#3d7dff","#ffd23d","#ff3d4f",PINK];
function amp(F,t){const {g,W,H,u,tall}=F,s=min(W*1.05,H*1.25),on=t>1.3?.75+.25*sin(t*50)*rnd(floor(t*24)):0,x=W/2,y=H*.5;sky(F,[[0,"#050407"],[1,"#120d14"]]);g.save();g.translate(x,y);const z=1+.03*t;g.scale(z,z);
  g.fillStyle="#17131a";g.beginPath();g.roundRect(-s*.62,-s*.2,s*1.24,s*.4,s*.02);g.fill();g.strokeStyle="#c9a24a";g.lineWidth=s*.005;g.beginPath();g.roundRect(-s*.6,-s*.18,s*1.2,s*.36,s*.015);g.stroke();
  for(let i=0;i<4;i++){const X=mix(-.17,.36,i/3)*s,turn=mix(-2.3,2.3,i===0?io(part(t,1.75,2.75)):span(i,.3,.7));g.fillStyle="#08060a";g.beginPath();g.arc(X,0,s*.066,0,TAU);g.fill();g.strokeStyle="#4b4350";g.lineWidth=s*.005;g.stroke();g.strokeStyle="#e8dcc0";g.lineWidth=s*.009;g.beginPath();g.moveTo(X+sin(turn)*s*.022,-cos(turn)*s*.022);g.lineTo(X+sin(turn)*s*.06,-cos(turn)*s*.06);g.stroke();g.fillStyle="#c9a24a";for(let j=0;j<=10;j++){const b=mix(-2.3,2.3,j/10);g.beginPath();g.arc(X+sin(b)*s*.09,-cos(b)*s*.09,s*.004,0,TAU);g.fill()}}
  const jx=-s*.4;g.fillStyle="#8d8794";g.beginPath();g.arc(jx,0,s*.04,0,TAU);g.fill();g.fillStyle="#050406";g.beginPath();g.arc(jx,0,s*.022,0,TAU);g.fill();
  const p=in3(part(t,.3,.62)),X=mix(-s*1.1,jx-s*.1,p),Y=mix(s*.12,0,p);g.strokeStyle="#060508";g.lineWidth=s*.03;g.lineCap="round";g.beginPath();g.moveTo(X-s*.1,Y);g.bezierCurveTo(X-s*.3,Y,X-s*.3,s*.5,X-s*.5,s*.9);g.stroke();g.strokeStyle="#3b3340";g.lineWidth=s*.006;g.stroke();g.fillStyle="#d9c07a";g.beginPath();g.roundRect(X-s*.12,Y-s*.026,s*.14,s*.052,s*.01);g.fill();g.fillStyle="#efe6cf";g.fillRect(X+s*.02,Y-s*.012,s*.075,s*.024);
  const lx=s*.5;g.fillStyle=on?"#ff3a52":"#3a0b14";g.beginPath();g.arc(lx,0,s*.025,0,TAU);g.fill();F.glow(lx,0,s*.5,"#ff2f4a",on);F.glow(lx,0,s*.09,"#ffd0d6",on);F.glow(jx,0,s*.3,"#ffffff",.9*part(t,.6,.62)*(1-part(t,.62,.85)));g.restore();
  F.glow(x,y,s*.8,"#ff4a60",.2*on);F.dark(.55)}
// All those eyes. Every one that opens looks at her
function eyes(F,t){const {g,W,H,u,tall}=F,p=part(t,4.5,6);sky(F,[[0,"#07060d"],[1,"#120a1c"]]);const cs=tall?3:5,n=tall?24:25;for(let i=0;i<n;i++){const a=4.5+1.35*(i/n)**.7,k=out3(part(t,a,a+.12));if(k<=0)continue;const b=(i*7)%n,c=b%cs,r=floor(b/cs),X=W*((c+.5+span(b,-.14,.14)+(r%2?.12:-.12))/cs),Y=H*(tall?.13+.095*r:.17+.155*r)+span(b+9,-14,14)*u,s=span(b+3,24,42)*u*(1+.2*p),dx=(W/2-X)*.012,dy=(H*.55-Y)*.012;
  for(const e of[-1,1]){g.save();g.translate(X+e*s*.95,Y);g.fillStyle="#fbf4ff";g.beginPath();g.ellipse(0,0,s*.62,s*.42*k,0,0,TAU);g.fill();g.clip();g.fillStyle="#1a0f22";g.beginPath();g.arc(dx/2,dy/2,s*.2,0,TAU);g.fill();g.restore()}}
  F.on(()=>{const v=g.createRadialGradient(W/2,H*.95,0,W/2,H*.95,H*.6);v.addColorStop(0,"#07060d");v.addColorStop(.6,"#07060de0");v.addColorStop(1,"#07060d00");g.fillStyle=v;g.fillRect(0,0,W,H)});const j=calmer(3*u)*sin(t*63);F.glow(W/2,H*.75,H*.42,PINK,.45);put(F,"bocchi",.53,1,W/2+j,H*(tall?.88:.95),H*(tall?.24:.42),{col:"#160a18",glow:[PINK,1]});F.dark(.7)}
const BAND=[[.03,.06,.2,.36],[.265,.06,.22,.36],[.53,.04,.2,.38],[.775,.06,.21,.4]];
function burst(F,d,x,y,cols){const {g,W,H}=F,R=hypot(W,H);sky(F,[[0,cols[0]],[1,cols[1]]]);F.on(()=>{for(let i=0;i<44;i++){const b=(i+rnd(i))/44*TAU+d*.05,k=span(i+9,.01,.05);g.fillStyle=cols[2+i%(cols.length-2)];const r=R*span(i+floor(d*12)*3,.1,.2);g.beginPath();g.moveTo(x+cos(b)*r,y+sin(b)*r);g.lineTo(x+cos(b-k)*R,y+sin(b-k)*R);g.lineTo(x+cos(b+k)*R,y+sin(b+k)*R);g.fill()}},{a:.8});F.glow(x,y,H*.7,"#ffffff",.6)}
export const bocchi={art:["bocchi","bocchi-band","bocchi-stage","bocchi-neon","bocchi-logo"],hit:8,len:18,still:16,beat:.3158,cues:[8,12,16],
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,[C1,C2,C3]=this.cues.map(n=>n*B);F.fill("#000000");
    if(d<0){
      if(t<3)amp(F,t);
      else if(t<4.5){const p=part(t,3,4.5);g.save();g.translate(sin(t*57)*calmer(2.5*u),cos(t*71)*calmer(2*u));const z=mix(1,1.1,p);g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);crop(F,"bocchi-band",tall?[.79,.02,.19,.6]:[.77,.1,.22,.34],0,0,W,H);F.gray(.8);F.fill("#2a1f55",.62,"multiply");g.restore();F.glow(W*.5,H*1.05,H*.6,PINK,.25);F.dark(1)}
      else if(t<6)eyes(F,t);
      else if(t<this.hit-HUSH){const p=part(t,6,7.5);STICKS.forEach((a,i)=>{const q=t-a;if(q<0)return;const k=1-part(q,0,.25);g.save();g.beginPath();const w=W/4,h=H*.82/4,X=i*w,Y=H*.09+i*h;tall?g.rect(0,Y,W,h):g.rect(X,0,w,H);g.clip();const z=1.02+.07*k+.05*p;tall?(g.translate(W/2,Y+h/2),g.scale(z,z),g.translate(-W/2,-Y-h/2)):(g.translate(X+w/2,H/2),g.scale(z,z),g.translate(-X-w/2,-H/2));
          const [bx,by,bw,bh]=BAND[i];crop(F,"bocchi-band",tall?[bx,by+.02,bw,bh*.7]:[bx,0,bw,1],tall?0:X,tall?Y:0,tall?W:w,tall?h:H,tall?.3:.5);F.on(()=>{g.fillStyle="#808080";g.fillRect(0,0,W,H)},{mode:"saturation"});F.on(()=>{g.fillStyle=MEMBER[i];g.fillRect(0,0,W,H)},{mode:"multiply"});F.on(()=>{g.fillStyle="#000000";g.fillRect(0,0,W,H)},{a:.42*(1-k)});F.on(()=>{g.fillStyle="#ffffff";g.fillRect(0,0,W,H)},{a:.7*k*k});g.restore();
          g.fillStyle="#000000";tall?g.fillRect(0,Y+h-3*u,W,6*u):g.fillRect(X+w-3*u,0,6*u,H)});F.dark(.5)}
      else{const p=part(t,7.5,8);F.on(()=>{g.strokeStyle=PINK;g.lineWidth=3*u;g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke()},{a:.9});F.glow(W/2,H/2,80*u*(1+p),PINK,.7)}
      F.bars(1);F.grain(t,.8);return}
    const end=d>=6,cut=d>=C1&&d<C3?(d<C2?1:2):0,x=end&&!tall?W*.74:W*.5,beat=1-(d%B)/B;
    F.on(()=>{F.shake(calmer(26*(1-part(d,0,.6))+5*beat*beat),d);
      if(cut===1){const q=(d-C1)/(C2-C1);F.shot("bocchi-stage",{x:.5,y:tall?.42:.36,z:mix(1.25,1.05,out3(q))+.02*beat});for(let i=0;i<4;i++)F.glow(W*(.12+.25*i),0,H*.7,MEMBER[i],.35+.25*beat);F.flash("#ffffff",.9*(1-part(q,0,.18)));return}
      if(cut===2){const q=(d-C2)/(C3-C2);F.shot("bocchi-neon",{x:.52,y:.42,z:tall?mix(1.02,1.1,q):mix(1.2,1.06,out3(q))});F.fill(MEMBER[floor(d/B)%4],.22,"overlay");F.flash("#ffffff",.9*(1-part(q,0,.18)));return}
      burst(F,d,x,H*.34,["#0f59d8","#4f8dff","#ffffff","#7fd0ff","#ff9cc8","#1f3fc0"]);
      if(d<1.4)for(let i=0;i<7;i++){const b=i/7*TAU+.4,k=floor(d*22);F.bolt(x,H*.4,x+cos(b)*W*.8,H*.4+sin(b)*H*.9,i*50+k*9,5*u,i%2?PINK:SKY,.9*(1-part(d,.4,1.4)))}
      const k=out5(part(d,0,.45)),h=(tall?H*.66:H*.99)*(1+.012*beat+.012*d);put(F,"bocchi",tall?.5:.5,1,tall?W*.44:x,H*(tall?.82:1.02)+(1-k)*H*.4,h*(1.5-.5*k),{glow:["#ffffff",.8]});sparks(F,d,26,70,"#ffffff",{speed:-3,size:1.5})});
    if(tall&&!cut)F.on(()=>{const v=g.createLinearGradient(0,H*.7,0,H*.84);v.addColorStop(0,"#0a1c5000");v.addColorStop(1,"#0a1c50");g.fillStyle=v;g.fillRect(0,H*.7,W,H*.3)});
    if(d>=C3)pool(F,tall?W/2:W*.2,H*(tall?(end?.12:.84):end?.24:.8),tall?W*.7:W*.36,"#0a1c50",.9*part(d,C3,C3+.1));
    if(d>=C3-.18){if(end)F.logo("bocchi-logo",3,{x:tall?W/2:W*.24,y:H*(tall?.13:.24),w:tall?W*.86:W*.4,glow:PINK,title:info.title});else F.logo("bocchi-logo",d-C3,{x:W/2,y:H*(tall?.86:.82),w:min(W*.9,1000*u),glow:PINK,title:info.title})}
    F.plate(d-6,info,{ink:"#0a1440"});F.bars(1-out3(part(d,0,.12)));F.flash("#ffffff",1-part(d,.03,.25));if(end)F.flash(PINK,.7*(1-part(d,6,6.22)));F.grain(t,.35)}};

// ---- Chainsaw Man: the cord. Once, twice, and the third time it starts.
const ORANGE="#ff7a1a",GORE="#a80b12",PULL=[4.5,5.3,6.1];
function telly(F,t){const {g,W,H,u,tall}=F,z=1+.04*t,q=F.shot("chain-tv",{x:.5,y:.46,z});if(!q)return;const on=part(t,.45,.6),x=q.X+q.w*.205,y=q.Y+q.h*.145,w=q.w*.592,h=q.h*.605;g.save();g.beginPath();g.moveTo(x+w*.01,y+h*.02);g.quadraticCurveTo(x+w*.5,y-h*.015,x+w*.99,y+h*.02);g.lineTo(x+w*.965,y+h*.97);g.quadraticCurveTo(x+w*.5,y+h*1.01,x+w*.035,y+h*.97);g.closePath();g.clip();g.fillStyle="#050b0b";g.fillRect(x,y-9,w,h+18);
    if(on>0){const k=floor(t*20),rows=64,open=max(.02,out3(part(t,.45,.75)));g.save();g.translate(0,y+h/2);g.scale(1,open);g.translate(0,-y-h/2);for(let j=0;j<rows;j++){let X=x,i=0;while(X<x+w){const s=span(j*91+i*7+k*13,.004,.03)*w,b=floor(rnd(j*17+i*31+k*5)*200+30);g.fillStyle=`rgb(${b*.72|0},${b},${b*.95|0})`;g.fillRect(X,y+j*h/rows,s+1,h/rows+1);X+=s;i++}}g.fillStyle="#d8fff4";g.globalAlpha=.25;g.fillRect(x,y+((t*.7)%1.2-.1)*h,w,h*.1);g.restore();
      const v=g.createRadialGradient(x+w/2,y+h/2,h*.2,x+w/2,y+h/2,w*.62);v.addColorStop(0,"#00000000");v.addColorStop(1,"#001a18cc");g.globalAlpha=1;g.fillStyle=v;g.fillRect(x,y,w,h)}g.restore();
    F.fill("#000000",.96*(1-on));F.glow(W/2,H*.45,W*.5,"#38d8c0",.28*on*(.75+.25*rnd(floor(t*17))));F.flash("#d8fff4",.5*part(t,.44,.47)*(1-part(t,.47,.7)))}
// A saw's blade with its chain. o: how far the chain has run
function blade(F,x,y,h,r,o,lit,hot){const {g,W}=F,L=hypot(W,F.H)*1.3,s=h*.34;g.save();g.translate(x,y);g.rotate(r);const v=g.createLinearGradient(0,-h/2,0,h/2);v.addColorStop(0,"#0d0a0c");v.addColorStop(.16,"#6f6a70");v.addColorStop(.32,"#2a2629");v.addColorStop(.7,"#3d383c");v.addColorStop(.88,"#8b8288");v.addColorStop(1,"#0d0a0c");g.fillStyle=v;g.fillRect(-L,-h/2,L*2,h);F.on(()=>{const v=g.createLinearGradient(-L*.4,0,L*.4,0);v.addColorStop(0,"#7a060c");v.addColorStop(.5,"#7a060c00");v.addColorStop(1,"#ff7a1a");g.fillStyle=v;g.fillRect(-L,-h/2,L*2,h)},{a:.55*lit});
  for(const e of[-1,1])for(let X=-L+((e*o)%s+s)%s;X<L;X+=s){g.save();g.translate(X,e*h/2);g.scale(-e,e);g.fillStyle="#1b1619";g.fillRect(-s*.46,-h*.03,s*.8,h*.1);g.fillStyle=hot?"#ffb070":"#cfc6ca";g.beginPath();g.moveTo(-s*.4,h*.05);g.lineTo(-s*.28,h*.24);g.lineTo(s*.12,h*.05);g.fill();g.fillStyle="#6a6166";g.beginPath();g.moveTo(-s*.28,h*.24);g.lineTo(-s*.2,h*.05);g.lineTo(s*.12,h*.05);g.fill();g.restore()}
  g.restore()}
// The handle on its cord. p: how far it's pulled
function cord(F,p,lit){const {g,W,H,u,tall}=F,x=W*(tall?.5:.3)+sin(p*9)*4*u,y=mix(H*.34,H*.7,p),s=H*(tall?.08:.13);g.strokeStyle="#0a0809";g.lineWidth=17*u;g.lineCap="round";g.beginPath();g.moveTo(x-W*.06,-20);g.quadraticCurveTo(x-W*.03*(1-p),y*.6,x,y);g.stroke();g.strokeStyle="#8d8388";g.lineWidth=9*u;g.stroke();g.strokeStyle="#3a3437";g.setLineDash([5*u,9*u]);g.lineWidth=9*u;g.stroke();g.setLineDash([]);
  for(const [w,c] of[[.42,"#0a0809"],[.3,"#4a4347"],[.1,lit?ORANGE:"#c8bdc2"]]){g.strokeStyle=c;g.lineWidth=s*w;g.beginPath();g.ellipse(x,y+s,s*.78,s,0,0,TAU);g.stroke()}}
export const chain={art:["chain-tv","chain-hall","chain-denji","chain-city","chain-saw","chain-aki","chain-makima","chain-logo"],hit:8,len:18,still:16,beat:.5882,cues:[4,5,6,8],
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,[C1,C2,C3,C4]=this.cues.map(n=>n*B);F.fill("#000000");
    if(d<0){
      if(t<2.6){telly(F,t);F.dark(.9)}
      else if(t<4.5){const i=t<3.6?0:1,p=i?part(t,3.6,4.5):part(t,2.6,3.6);i?F.shot("chain-denji",{x:.53,y:.42,z:mix(tall?1.05:1.5,tall?1.15:1.68,p)}):F.shot("chain-hall",{x:tall?.47:.47,y:tall?.42:.4,z:mix(1.02,1.14,p)});F.gray(.45);F.fill("#063a38",.4,"multiply");F.glow(W*.2,H*.4,H*.9,"#38d8c0",.14*(.6+.4*rnd(floor(t*17))));F.dark(1)}
      else if(t<this.hit-HUSH){const i=last(PULL,t),q=t-PULL[i],run=i===2,o=(run?q*1500+q*q*2600:900*(1-Math.exp(-q*6)))*u,lit=run?1:1-part(q,.1,.6),p=out5(part(q,0,.1))*(1-out3(part(q,.16,.5)));
        F.on(()=>{F.shake(calmer(run?6+22*part(q,0,1.4):12*(1-part(q,0,.5))),t);sky(F,[[0,"#060304"],[1,mixHex(run?part(q,0,1.4):lit*.4)]]);F.smoke(t*3,{n:9,col:run?"#7a1a0c":"#2a2024",a:.8,y:.75,size:1.2,speed:4});const z=run?1+.55*in3(part(q,0,1.4)):1;blade(F,W*(tall?.5:.62),H*(tall?.6:.56),H*(tall?.17:.34)*z,-.42,o,lit,run&&q>.5);if(run||lit>.2){F.rays(W*.62,H*.56,run?26:9,floor(t*30),{from:.03,to:run?.75:.4,w:.004,col:"#ffb45a",a:lit})}F.glow(W*.62,H*.56,H*.8,ORANGE,.45*lit);if(!run||q<.5)cord(F,p,run)});F.flash("#ffd9a0",.75*(1-part(q,0,.08)));F.dark(.75)}
      else{const p=part(t,7.5,8);F.on(()=>{g.fillStyle="#d8fff4";g.fillRect(W/2-W*.16*(1-out3(p)),H/2-2*u,W*.32*(1-out3(p)),4*u)},{a:1-p*.3});F.glow(W/2,H/2,60*u,"#d8fff4",.6*(1-p))}
      F.bars(1);F.grain(t,1);return}
    const end=d>=6,cut=d<C1||d>=C4?0:d<C2?1:d<C3?2:3,beat=1-(d%B)/B;
    F.on(()=>{F.shake(calmer(34*(1-part(d,0,.7))+(d>=C4?24*(1-part(d,C4,C4+.4)):0)+(d<C4?4*beat:0)),d);
      if(cut===1){const q=(d-C1)/(C2-C1);F.shot("chain-aki",{x:.5,y:tall?.35:.3,z:mix(1.15,1.02,out3(q))});F.flash("#ffffff",.9*(1-part(q,0,.3)));return}
      if(cut===2){const q=(d-C2)/(C3-C2);F.shot("chain-makima",{x:.42,y:tall?.42:.41,z:mix(1,1.1,q)});F.flash("#ff1a24",.9*(1-part(q,0,.3)));return}
      if(cut===3){const q=(d-C3)/(C4-C3);F.shot("chain-saw",{x:tall?.62:.55,y:.42,z:mix(1.35,1.08,out3(part(q,0,.5)))+.05*q});F.rays(W*.5,H*.5,14,floor(d*24),{from:.1,to:.9,w:.003,col:"#ffb45a",a:.6});sparks(F,d,50,20,"#ffb45a",{speed:-5,wind:1.4,size:1.5});F.glow(W*.6,H*.4,H*.8,ORANGE,.2+.25*beat);F.flash("#ffd9a0",.9*(1-part(q,0,.12)));return}
      const p=out5(part(d,0,1)),land=d>=C4?out5(part(d,C4,C4+.4)):1;F.shot("chain-city",{x:end&&!tall?.36:.46,y:mix(.24,.42,p),z:end&&!tall?1.4+.01*(d-6):d>=C4?mix(1.35,1.06,land)+.01*d:mix(2.1,1.1,p)+.02*d});F.fall(d,16,60,s=>{g.fillStyle=GORE;g.beginPath();g.ellipse(0,0,4*s,11*s,0,0,TAU);g.fill()},{speed:4,wind:.7,size:1.5,near:true,a:.8});
      if(d<1)sparks(F,d+2,60,20,"#ffb45a",{speed:-7,wind:1.6,size:1.7,a:1-part(d,.5,1)})});
    if(d<.6){const p=in3(part(d,.05,.5)),R=hypot(W,H),q=part(d,0,.05);for(const e of[-1,1])F.on(()=>{g.translate(W/2,H/2);g.rotate(-.42);g.translate(e*R*.15*p,e*R*.75*p);g.fillStyle="#000000";g.beginPath();g.moveTo(-R,0);for(let i=0;i<=40;i++)g.lineTo(-R+R*2*i/40,(i%2?1:-1)*9*u);g.lineTo(R,e*R*1.6);g.lineTo(-R,e*R*1.6);g.fill()});F.on(()=>{g.translate(W/2,H/2);g.rotate(-.42);g.fillStyle="#fff1d0";g.fillRect(-R,-(9+70*q)*u*(1-part(d,.1,.4)),R*2*q,2*(9+70*q)*u*(1-part(d,.1,.4)))},{mode:"lighter"})}
    if(d>=C4)pool(F,tall?W/2:end?W*.24:W/2,H*(tall?(end?.12:.76):end?.25:.78),tall?W*.72:W*.4,"#240306",.88*part(d,C4,C4+.1));
    if(d>=C4-.18){if(end)F.logo("chain-logo",3,{x:tall?W/2:W*.25,y:H*(tall?.13:.25),w:tall?W*.86:W*.42,glow:"#ff2a1a",title:info.title});else F.logo("chain-logo",d-C4,{x:W/2,y:H*(tall?.76:.78),w:min(W*.9,1050*u),glow:"#ff2a1a",title:info.title})}
    F.plate(d-6,info,{ink:"#1a0204"});F.bars(1-out3(part(d,.1,.3)));if(end)F.flash("#ff2a1a",.8*(1-part(d,6,6.22)));F.grain(t,.6)}};
const mixHex=p=>`rgb(${mix(12,120,p)|0},${mix(6,22,p)|0},${mix(6,8,p)|0})`;

// ---- Bunny Girl Senpai: nobody sees her. A railway crossing at dusk, and a girl who fades out of the world.
const DUSK=[[0,"#1c1b4a"],[.45,"#7a4a8c"],[.72,"#ff9a7a"],[1,"#2a1c44"]],AQUA="#6fd8ff",NAVY="#0b2350";
function crossing(F,t){const {g,W,H,u,tall}=F,s=min(W*.7,H*.5),x=W*(tall?.5:.36),y=H*.42;sky(F,DUSK);F.glow(W*.7,H*.68,H*.5,"#ffd0a0",.7);g.fillStyle="#140f26";g.fillRect(0,H*.76,W,H);for(let i=0;i<5;i++){const X=W*(i/4);g.fillRect(X,H*.2+i%2*H*.06,6*u,H*.6)}g.strokeStyle="#140f26";g.lineWidth=2.5*u;for(const k of[0,.03])for(let i=0;i<4;i++){g.beginPath();g.moveTo(W*i/4,H*(.24+k+i%2*.06));g.quadraticCurveTo(W*(i+.5)/4,H*(.32+k),W*(i+1)/4,H*(.24+k+(i+1)%2*.06));g.stroke()}
  g.fillStyle="#0d0a18";g.fillRect(x-s*.025,y-s*.5,s*.05,H);for(const r of[.62,-.62]){g.save();g.translate(x,y-s*.42);g.rotate(r);g.fillStyle="#e8c64a";g.fillRect(-s*.3,-s*.035,s*.6,s*.07);g.fillStyle="#17131f";for(let i=-2;i<=2;i++)g.fillRect(i*s*.13-s*.03,-s*.035,s*.06,s*.07);g.restore()}g.fillStyle="#0d0a18";g.fillRect(x-s*.3,y-s*.035,s*.6,s*.07);
  const on=floor(t/.42)%2,f=1-(t%.42)/.42;for(const e of[0,1]){const X=x+(e?1:-1)*s*.27,k=e===on?.6+.4*f:0;g.fillStyle="#0d0a18";g.beginPath();g.arc(X,y,s*.15,0,TAU);g.fill();g.fillStyle=k?"#ff3b3b":"#3a0c14";g.beginPath();g.arc(X,y,s*.095,0,TAU);g.fill();F.glow(X,y,s*.85,"#ff2a35",k);F.glow(X,y,s*.17,"#ffe0d8",k)}
  const p=part(t,1.7,3);if(p>0&&p<1){const L=W*3.4,X=mix(W*1.05,-L,p);g.fillStyle="#1b2a44";g.fillRect(X,H*.3,L,H*.55);g.fillStyle="#2d8f7a";g.fillRect(X,H*.62,L,H*.05);for(let i=0;i<26;i++){const a=X+L*(i+.15)/26,w=L/26*.7;if(a>W||a+w<0)continue;g.fillStyle="#ffeec4";g.fillRect(a,H*.36,w,H*.2);g.fillStyle="#1b2a44";bust(g,a+w*span(i,.25,.75),H*.56,H*.17,i)}F.fill("#ffe0b0",.08+.08*rnd(floor(t*24)),"lighter")}F.dark(.8)}
// People walking past. None of them look
function passers(F,t,near,col,a){const {g,W,H}=F;F.on(()=>{g.fillStyle=col;for(let i=0;i<(near?6:9);i++){const e=i%2?1:-1,s=H*(near?span(i,.46,.66):span(i+30,.42,.55)),X=(((rnd(i*3+(near?1:50))+e*t*span(i+4,.12,.2)*(near?2:1))%1.5+1.5)%1.5-.25)*W;bust(g,X,H*(near?1.04:.93)+sin(t*7+i)*H*.006,s,i)}},{a})}
export const mai={art:["mai-stand","mai-class","mai-platform","mai-lamp","mai-faces","mai-logo"],hit:8,len:18,still:16,beat:.625,cues:[4,6,8],
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,[C1,C2,C3]=this.cues.map(n=>n*B);F.fill("#000000");
    if(d<0){
      if(t<3)crossing(F,t);
      else if(t<6){const p=part(t,3,6),a=1-.93*part(t,3.7,5.9)-.12*(rnd(floor(t*14))>.72?1:0)*part(t,3.7,4.2),h=H*(tall?.8:.98)*(1+.05*p),X=W*.5,Y=H*(tall?.98:1.1);sky(F,[[0,"#3a3f63"],[.7,"#8d7f9c"],[1,"#2a2740"]]);F.glow(X,H*.4,H*.7,"#d9d0ff",.5);passers(F,t,false,"#4c4a69",.8);
        const n=28;for(let i=0;i<n;i++){const k=part(p,.25+.5*rnd(i+3),.6+.4*rnd(i+3)),off=calmer((rnd(i+floor(t*12)*7)-.5)*k*W*.1);F.on(()=>{g.beginPath();g.rect(-W,H*i/n,W*3,H/n+1);g.clip();put(F,"mai-stand",.5,1,X+off,Y,h,{shade:.12,shadeCol:"#3a3f63"})},{a:max(.05,a)*(1-.75*k)})}
        passers(F,t,true,"#12101f",.94);F.gray(.5*p);F.dark(.8)}
      else if(t<this.hit-HUSH){const i=t<6.8?0:1,p=i?part(t,6.8,7.5):part(t,6,6.8),z=mix(1,1.12,p);g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);crop(F,"mai-faces",i?(tall?[.56,.1,.2,.7]:[.54,.2,.34,.42]):(tall?[.22,.05,.2,.7]:[.16,.06,.34,.44]),0,0,W,H);F.fill(i?"#3558b0":"#5a5a78",.45,"multiply");if(!i)F.gray(.6);g.restore();if(i)F.glow(W*.4,H*.45,H*.7*p,AQUA,.5*p);F.flash("#ffffff",.6*(1-part(p,0,.16)));F.dark(.9)}
      else{const p=part(t,7.5,8);put(F,"mai-stand",.5,1,W/2,H*(tall?.88:.96),H*(tall?.62:.8),{col:"#000000",glow:["#bfe9ff",.25+.6*p]})}
      F.bars(1);F.grain(t,.8);return}
    const end=d>=6,cut=d>=C1&&d<C3?(d<C2?1:2):0,r=out3(part(d,0,1.5));
    const lights=(n,seed,a)=>{for(let i=0;i<n;i++){const X=((rnd(seed+i)+d*.012*span(i,.4,1.4))%1.1-.05)*W,Y=((rnd(seed+i+40)-d*.02*span(i+9,.5,1.5)+9)%1.1-.05)*H;F.glow(X,Y,span(i+seed+70,24,120)*u,i%3?AQUA:"#fff0c8",a*(.55+.45*sin(d*2+i)))}};
    F.on(()=>{
      if(cut===1){const q=(d-C1)/(C2-C1);F.shot("mai-platform",{x:mix(.6,.68,q),y:tall?.35:.3,z:mix(1.22,1.12,out3(q))});F.glow(0,H*.65,H*.9,"#ffffff",.5);lights(12,90,.4);F.flash("#ffffff",1-part(q,0,.35));return}
      if(cut===2){const q=(d-C2)/(C3-C2);F.shot("mai-lamp",{x:tall?mix(.2,.75,io(q)):.5,y:.6,z:tall?1.02:mix(1.22,1.02,out3(q))});F.glow(W*.5,H*.36,H*.6,"#ffd9a0",.45);lights(10,130,.35);F.flash("#fff0d8",1-part(q,0,.35));return}
      const z=end&&!tall?1.42+.006*(d-6):tall?1.02+.008*d:1.03+.014*d;F.shot("mai-class",{x:tall?.54:end?.36:.5,y:.42,z});
      if(d<1.8){const R=r*hypot(W,H)*1.1,x=W/2,y=H*.42;F.gray(1,()=>g.arc(x,y,max(0,R),0,TAU,true));F.on(()=>{g.fillStyle="#10162e";g.beginPath();g.rect(-W,-H,W*3,H*3);g.arc(x,y,max(0,R),0,TAU,true);g.fill("evenodd")},{a:.6*(1-r)});for(const [w,a] of[[110,.16],[64,.25],[26,.4],[7,.95]])F.ring(x,y,R,w*u,a>.9?"#ffffff":AQUA,a*(1-part(d,1.1,1.7)))}
      lights(20,10,.5*part(d,.3,1));F.glow(W*.92,H*.2,H*.9,"#dffaff",.35)});
    if(d>=C3)pool(F,tall?W/2:end?W*.22:W/2,H*(tall?(end?.1:.8):end?.25:.8),tall?W*.72:W*.4,NAVY,.9*part(d,C3,C3+.4));
    if(d>=C3-.18){if(end)F.logo("mai-logo",3,{x:tall?W/2:W*.23,y:H*(tall?.11:.25),w:tall?W*.84:W*.4,hard:false,glow:"#ffffff",title:info.title});else F.logo("mai-logo",d-C3,{x:W/2,y:H*.8,w:min(W*.88,800*u),hard:false,glow:"#ffffff",title:info.title})}
    F.plate(d-6,info,{ink:NAVY});F.bars(1-out3(part(d,0,.5)));F.flash("#ffffff",.95*(1-part(d,.05,.6)));if(end)F.flash("#ffffff",.8*(1-part(d,6,6.3)));F.grain(t,.2)}};

// ---- A Silent Voice: the crosses. One on every face, and each one makes the world quieter.
const CROSS=["#7b8fe6","#5468c8"],MARKS=[.5,.95,1.35,1.7,1.98,2.2,2.36,2.48];
// A blue cross. k: how far it's painted, 0 to 1
function mark(F,x,y,s,r,k=1,a=1){const {g}=F;F.on(()=>{g.translate(x,y);g.rotate(r);for(const i of[0,1]){const q=part(k,i*.5,.5+i*.5);if(!q)continue;g.save();g.rotate(i?-PI/4:PI/4);g.fillStyle="#22306a33";g.fillRect(-s+s*.05,-s*.17+s*.07,s*2*q,s*.36);const v=g.createLinearGradient(0,-s*.18,0,s*.18);v.addColorStop(0,CROSS[0]);v.addColorStop(1,CROSS[1]);g.fillStyle=v;g.beginPath();g.moveTo(-s,-s*.17);g.lineTo(-s+s*2*q,-s*.2);g.lineTo(-s+s*1.96*q,s*.17);g.lineTo(-s*.96,s*.2);g.fill();g.restore()}},{a})}
export const voice={art:["voice-crosses","voice-hands","voice-sun","voice-bridge","voice-sparks","voice-logo"],hit:8,len:18,still:16,beat:.3101,cues:[8,12,16],
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,[C1,C2,C3]=this.cues.map(n=>n*B);F.fill("#000000");
    if(d<0){const deep=part(t,2.6,5.6);
      if(t<2.8){sky(F,[[0,"#ffffff"],[1,"#cfd6df"]]);const z=1+.03*t;g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);const pos=tall?[[.5,.6,.3],[.18,.44,.23],[.82,.42,.23],[.3,.86,.36],[.76,.9,.38],[.52,.32,.17],[.1,.24,.15],[.88,.22,.15]]:[[.5,.98,.72],[.2,.88,.58],[.8,.9,.6],[.35,.72,.42],[.66,.7,.42],[.07,.68,.4],[.93,.7,.42],[.505,.56,.3]];
        pos.map((p,i)=>[p,i]).sort((a,b)=>a[0][2]-b[0][2]).forEach(([[x,y,s],i])=>{const S=s*H,q=part(t,MARKS[i],MARKS[i]+.16);g.fillStyle=["#aab4c2","#b7bfca","#9fa9b8"][i%3];bust(g,x*W,y*H+S*.12,S,i);mark(F,x*W,y*H+S*.12-S*.76,S*.23,span(i,-.2,.2),q)});g.restore();F.on(()=>{const v=g.createLinearGradient(0,H*.5,0,H);v.addColorStop(0,"#eef1f500");v.addColorStop(1,"#eef1f5");g.fillStyle=v;g.fillRect(0,0,W,H)});F.gray(.15)}
      else if(t<4.6){const p=part(t,2.8,4.6);g.save();for(let i=0;i<(calmer(1)?24:1);i++){const n=calmer(1)?24:1;g.save();g.beginPath();g.rect(-W,H*i/n,W*3,H/n+1);g.clip();g.translate(sin(t*2.4+i*.5)*5*u*p*calmer(1),0);F.shot("voice-crosses",{x:.49,y:.52,z:mix(tall?1.02:1.1,tall?1.12:1.28,p)});g.restore()}g.restore();F.fill("#3f6fb8",.25+.4*p,"multiply")}
      else if(t<6.2){const p=part(t,4.6,6.2),k=calmer(3*(1-part(p,.6,1)));g.save();g.translate(sin(t*49)*k*u,cos(t*61)*k*u);F.shot("voice-hands",{x:.55,y:.45,z:mix(1.35,1.6,p)});g.restore();F.gray(.6);F.fill("#24508f",.6,"multiply")}
      else if(t<this.hit-HUSH){const p=part(t,6.2,7.5);sky(F,[[0,"#17386b"],[1,"#050d20"]]);const s=min(W,H)*.34,j=calmer(9*in3(p))*u;F.glow(W/2,H*.46,H*.9*p,"#cfe6ff",.75*p);mark(F,W/2+sin(t*67)*j,H*.46+cos(t*83)*j,s*(1+.12*p),.04+.05*sin(t*40)*in3(p));F.on(()=>{g.strokeStyle="#ffffff";g.lineWidth=4*u;g.lineCap="round";g.beginPath();for(let i=0;i<11;i++){const b=i*2.4,L=s*1.1*part(p,.2+i*.06,.45+i*.05);let X=W/2,Y=H*.46;g.moveTo(X,Y);for(let j=1;j<=5;j++){const r=L*j/5,c=b+span(i*9+j,-.35,.35);g.lineTo(W/2+cos(c)*r,H*.46+sin(c)*r)}}g.stroke()},{a:.95,mode:"lighter"})}
      else{F.fill("#030812");const p=part(t,7.62,8);mark(F,W/2,H*.46+in3(p)*H*.05,min(W,H)*.25,.04+.35*in3(p),1,.6)}
      if(t>2.8&&t<7.5){F.on(()=>{for(let i=0;i<16;i++){const X=W*rnd(i),Y=H*(1.1-((t*span(i+5,.08,.2)+rnd(i+8))%1.2)),r=span(i+3,4,17)*u;g.strokeStyle="#ffffff";g.lineWidth=1.6*u;g.beginPath();g.arc(X+sin(t*2+i)*8*u,Y,r,0,TAU);g.stroke()}},{a:.4*deep});F.dark(.75)}
      if(t<7.5)F.bars(1);F.grain(t,.4);return}
    const end=d>=6,cut=d>=C1&&d<C3?(d<C2?1:2):0,beat=1-(d%B)/B;
    // Every cross falls off
    const falling=(n,seed,a)=>{for(let i=0;i<n;i++){const z=span(seed+i,.5,1.7),q=d,X=W*(.5+span(seed+i*3,-.62,.62))+span(seed+i*5,-160,160)*q*u,Y=H*span(seed+i*7,-.5,.75)-span(seed+i*9,100,420)*q*u+900*q*q*u*z*.7;if(Y<H*1.2)mark(F,X,Y,62*z*u,i+q*span(seed+i*11,-5,5),1,a)}};
    F.on(()=>{F.shake(calmer(16*(1-part(d,0,.5))+3*beat*beat),d);
      if(cut===1){const q=(d-C1)/(C2-C1);F.shot("voice-bridge",{x:tall?mix(.36,.62,io(q)):.47,y:tall?.35:.42,z:tall?1.03:mix(1.25,1.1,out3(q))});blossom(F,d,24,40);F.flash("#ffffff",.9*(1-part(q,0,.2)));return}
      if(cut===2){const q=(d-C2)/(C3-C2);F.shot("voice-sparks",{x:.52,y:.4,z:mix(1.18,1.04,out3(q))});sparks(F,d,40,60,"#ffe3a0",{speed:3,wind:.05,size:1.5});F.glow(W/2,H*.3,H*.8,"#ffcf7a",.2+.2*beat);F.flash("#fff0c8",.9*(1-part(q,0,.2)));return}
      const p=out5(part(d,0,1.2)),k=tall?mix(1.5,1.04,p):end?1.55+.006*(d-6):mix(2.2,1.16,p)+.01*d;F.shot("voice-sun",{x:tall?.5:end?.355:.5,y:tall?.45:end?.42:.45,z:k});F.glow(W*(end&&!tall?.8:.55),H*.05,H*.9,"#fffbe0",.5);F.rays(W*(end&&!tall?.8:.55),H*.02,16,7,{from:.1,to:1.3,w:.03,col:"#ffffff",a:.22});blossom(F,d,14,90)});
    if(d<3.2&&!cut)falling(46,200,1);
    if(d>=C3)pool(F,tall?W/2:end?W*.22:W/2,H*(tall?(end?.12:.8):end?.26:.8),tall?W*.72:W*.4,"#0a4a78",.85*part(d,C3,C3+.3));
    if(d>=C3-.18){if(end)F.logo("voice-logo",3,{x:tall?W/2:W*.23,y:H*(tall?.13:.26),w:tall?W*.82:W*.38,hard:false,glow:"#bfe6ff",title:info.title});else F.logo("voice-logo",d-C3,{x:W/2,y:H*.8,w:min(W*.84,820*u),hard:false,glow:"#bfe6ff",title:info.title})}
    F.plate(d-6,info,{ink:"#073354"});F.bars(1-out3(part(d,0,.15)));F.flash("#ffffff",1-part(d,.02,.3));if(end)F.flash("#ffffff",.8*(1-part(d,6,6.22)));F.grain(t,.2)}};
const blossom=(F,t,n,seed)=>F.fall(t,n,seed,(s,i)=>{const {g}=F;g.fillStyle=i%3?"#ffe3ec":"#ffffff";g.beginPath();g.moveTo(0,-8*s);g.bezierCurveTo(8*s,-6*s,6*s,6*s,0,8*s);g.bezierCurveTo(-6*s,6*s,-8*s,-6*s,0,-8*s);g.fill()},{speed:1.1,wind:.3,size:1.2});
