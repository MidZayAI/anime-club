// More reveal entrances: Cowboy Bebop, Attack on Titan, Demon Slayer and Naruto. reveals.js explains how a film works.
import {calmer,picture,hypot,TAU,PI,min,max,sin,cos,floor,part,mix,out3,out5,in3,io,rnd,span,HEAD} from "./reveal.js";

const HUSH=.5;
// A cut-out with one point of it, fx and fy in parts of the picture, at X, Y on the screen
export const put=(F,n,fx,fy,X,Y,h,o={})=>{const p=picture(n);if(!p.naturalWidth)return;const w=h*p.naturalWidth/p.naturalHeight;F.who(n,{x:X-(fx-.5)*w*(o.flip?-1:1),y:Y+(1-fy)*h,h,...o})};
export const sky=(F,stops,x0=0,y0=0,x1=0,y1=F.H)=>{const v=F.g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([k,c])=>v.addColorStop(k,c));F.g.fillStyle=v;F.g.fillRect(-F.W,-F.H,F.W*3,F.H*3)};
export const sparks=(F,t,n,seed,col,o)=>F.fall(t,n,seed,s=>{F.g.fillStyle=col;F.g.beginPath();F.g.arc(0,0,2.6*s,0,TAU);F.g.fill()},{speed:-1.6,...o});

// ---- Cowboy Bebop: cool. Flat color, hard cuts, and nobody is in a hurry.
const RED="#d4141c",BLUE="#2f6fc4",GOLD="#f5b81c",NIGHT="#0b0b12",COUNT=[5.55,6.15,6.75];
function bands(F,t,cols,a,seed){const {g,W,H}=F,R=hypot(W,H);g.save();g.translate(W/2,H/2);g.rotate(a);let y=-R*.6;for(let i=0;y<R*.6;i++){const h=R*span(seed+i,.03,.2),k=out5(part(t,i*.02,.22+i*.03));g.fillStyle=cols[i%cols.length];g.fillRect(i%2?R*(.75-1.5*k):-R*.75,y,R*1.5*k,h+1);y+=h}g.restore()}
const dots=(F,x,y,R,col,a=1)=>F.on(()=>{const {g,u}=F,q=15*u;g.fillStyle=col;g.beginPath();for(let i=-R;i<R;i+=q)for(let j=-R;j<R;j+=q){const d=hypot(i,j)/R;if(d>=1)continue;const r=q*.62*(1-d)**.55;g.moveTo(x+i+r,y+j);g.arc(x+i,y+j,r,0,TAU)}g.fill()},{a});
export const bebop={art:["spike","bebop-gun","bebop-lighter","bebop-ship","bebop-logo"],hit:8,len:18,still:16,beat:.428,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3.1){const lit=out3(part(t,1.75,2.05)),p=part(t,1.7,3.1),fx=tall?.5:.66,y=H*.72;F.on(()=>{F.shot("bebop-lighter",{x:tall?.66:.52,y:.6,z:tall?mix(1.05,1.12,p):mix(1.12,1.2,p)});F.fill("#000000",.12+.05*sin(t*31))},{a:lit});F.glow(W*fx,y,H*.55,"#ff9a3a",lit*(.32+.05*sin(t*23)));
        for(const a of[.55,1.15])if(t>a&&t<a+.22){const q=part(t,a,a+.22);F.glow(W*fx,y,H*.16,"#ffd9a0",.9*(1-q));F.on(()=>{g.strokeStyle="#ffe2b0";g.lineWidth=2.4*u;g.beginPath();for(let i=0;i<13;i++){const b=span(i+a*99,-2.9,-.2),r=span(i+a*31,50,190)*u*out3(q);g.moveTo(W*fx+cos(b)*r*.6,y+sin(b)*r*.6);g.lineTo(W*fx+cos(b)*r,y+sin(b)*r)}g.stroke()},{a:1-q,mode:"lighter"})}F.dark(.8)}
      else if(t<4.3){const p=part(t,3.1,4.3);F.shot("bebop-ship",{x:mix(.42,.6,p),y:.5,z:mix(1.5,1.32,p)});F.fill("#123a8a",.6,"color");F.fill("#0a2466",.35,"multiply");F.dark(.7)}
      else if(t<COUNT[0]){const p=part(t,4.3,COUNT[0]);F.fill(RED);bands(F,t-4.3,[RED,"#a80d14"],-.32,4);put(F,"spike",.74,.24,W*mix(tall?.6:.52,tall?.52:.6,p),H*.46,H*(tall?1.05:1.7),{col:NIGHT});F.fill("#000000",1-part(t,4.3,4.36))}
      else if(t<this.hit-HUSH){const i=COUNT.findLastIndex(a=>t>=a),q=t-COUNT[i],[bg,ink]=[[BLUE,"#f6f1e4"],[GOLD,NIGHT],[NIGHT,RED]][i];F.fill(bg);bands(F,q,[[BLUE,"#255aa4"],[GOLD,"#e59f10"],[NIGHT,"#17171f"]][i],[.3,-.24,.1][i],i*30+9);
        if(i<2){const X=W*(tall?.5:i?.76:.24);put(F,"spike",.74,.24,(tall?W*.5:W*(i?.28:.72))+(i?1:-1)*q*50*u,tall?H*.7:H*.48,H*(tall?.6:1.4),{col:i?RED:NIGHT,flip:!!i});F.text(String(3-i),X,H*(tall?.32:.53),H*(tall?.3:.8)*(1.12-.12*out5(part(q,0,.18))),{col:"#f6f1e4",weight:900})}
        else{F.shot("bebop-gun",{x:tall?.36:.4,y:.42,z:1.05+q*.35});F.fill(RED,.75,"multiply");F.text("1",W*(tall?.5:.84),H*(tall?.76:.5),H*(tall?.3:.6),{col:"#f6f1e4",weight:900})}}
      else{const p=part(t,7.5,8);F.glow(W/2,H*.55,34*u*(1-p),"#ff9a3a",.9*(1-p));F.on(()=>{g.strokeStyle="#9a9aa8";g.lineWidth=3*u;g.beginPath();for(let i=0;i<=30;i++)g.lineTo(W/2+sin(i*.35+t*3)*i*.7*u,H*.55-i*7*u*p);g.stroke()},{a:.5*p})}
      F.bars(1);F.grain(t,1);return}
    const end=d>=6,cut=d<B*8?floor(d/(B*2)):4,q=d-cut*B*2;
    F.on(()=>{F.shake(calmer(cut<4?12*(1-part(q,0,.2)):0),d);
      if(cut<4){const [bg,two,ang]=[[RED,"#e8323a",-.3],[BLUE,"#3f83db",.22],[GOLD,"#ffcf4a",-.12],[NIGHT,"#17171f",.35]][cut];F.fill(bg);bands(F,q,[bg,two],ang,cut*17);const k=out5(part(q,0,.3)),s=q*46*u;
        if(cut===0)put(F,"spike",.72,.32,W*(tall?.56:.6)-(1-k)*W*.7+s,H*.42,H*(tall?.94:1.25));
        else if(cut===1){put(F,"spike",.74,.24,W*(tall?.4:.32)+(1-k)*W*.7-s,H*(tall?.3:.44),H*(tall?1:1.7),{flip:true,col:NIGHT});put(F,"spike",.72,.32,W*(tall?.6:.74)+(1-k)*W-s*1.6,H*(tall?.66:.46),H*(tall?.66:1.05),{flip:true})}
        else if(cut===2){for(let i=0;i<3;i++){g.save();g.beginPath();tall?g.rect(0,H*i/3,W,H/3):g.rect(W*i/3,0,W/3,H);g.clip();F.fill([GOLD,RED,"#f6f1e4"][i]);put(F,"spike",.76,.24,(tall?W*.5:W*(i+.5)/3)+(1-k)*(i%2?-1:1)*W*.4+s*.5,tall?H*(i+.5)/3:H*.46,H*(tall?.66:1.35),i===1?{}:{col:[NIGHT,"",BLUE][i]});g.restore()}}
        else{F.shot("bebop-gun",{x:tall?.36:.45,y:.45,z:1.3-.18*k+q*.06});F.fill("#ff2a30",.5,"overlay");F.dark(.5)}
        if(q>B*.98&&cut!==3)F.on(()=>{const y=H*.5;g.fillStyle="#f6f1e4";g.beginPath();g.moveTo(-W*.1,y+H*.36);g.lineTo(W*1.1,y+H*.2);g.lineTo(W*1.1,y+H*.23);g.lineTo(-W*.1,y+H*.42);g.fill()},{a:part(q,B*.98,B*1.1)});return}
      const x=end&&!tall?W*.72:W*.5,y=H*(tall&&!end?.4:.44),R=min(W*.62,H*.56)*(.6+.4*out5(part(d,B*8,B*8+.5)));sky(F,[[0,"#07070d"],[1,"#141426"]]);F.on(()=>{g.fillStyle="#ffffff";for(let i=0;i<90;i++){const s=span(i+3,.6,2.4)*u;g.globalAlpha=.3+.6*abs1(sin(d*1.3+i));g.fillRect((rnd(i)*1.2-.1)*W-d*3*u*s,rnd(i+400)*H,s,s)}});
      dots(F,x,y,R*1.28,"#7a0a10");F.on(()=>{g.fillStyle=RED;g.beginPath();g.arc(x,y,R,0,TAU);g.fill()});F.smoke(d,{n:7,col:"#5b5b78",a:.16,y:.7,size:1.1});
      const ax=tall?.71:.6,h=H*(tall?.96:1.06)*(1+.008*d);put(F,"spike",ax,.34,x+(tall?-W*.02:0)-10*u*sin(d*.4),tall?H*(end?.42:.4):H*.36,h);
      F.on(()=>{g.strokeStyle="#d9d9e6";g.lineWidth=2.6*u;g.lineCap="round";const p=picture("spike"),w=h*(p.naturalWidth||1.2)/(p.naturalHeight||1),X=x+(tall?-W*.02:0)-10*u*sin(d*.4)+(.905-ax)*w,Y=(tall?H*(end?.42:.4):H*.36)+(.4-.34)*h;g.beginPath();for(let i=0;i<=40;i++)g.lineTo(X+sin(i*.28-d*2.4)*i*.8*u,Y-i*7*u);g.stroke()},{a:.35})});
    const at=B*8;if(d>=at-.18){if(end)F.logo("bebop-logo",3,{x:tall?W/2:W*.24,y:H*(tall?.15:.26),w:tall?W*.62:W*.33,glow:RED,title:info.title});else F.logo("bebop-logo",d-at,{x:W*(tall?.5:.27),y:H*(tall?.76:.7),w:min(W*.74,600*u),glow:RED,title:info.title})}
    F.plate(d-6,{...info},{ink:"#07070d"});F.bars(1-out3(part(d,0,.15)));if(d<.1)F.flash("#ffffff",1-d/.1);if(end)F.flash(GOLD,.9*(1-part(d,6,6.18)));F.grain(t,.9)}};
const abs1=Math.abs;

// ---- Attack on Titan: doom. Something very big is walking this way.
const STEPS=[.5,1.45,2.3,3.05,3.75,4.35],FIRE="#ff6a1a",STOP=6.14,SLAM=6.4;
const thud=t=>STEPS.reduce((m,a)=>t<a?m:max(m,(1-part(t,a,a+.5))*(.35+a*.15)),0);
// The wall, seen from its foot or from the top of it
function wall(F,y,a=1,lit=0){const {g,W,H,u}=F;F.on(()=>{const v=g.createLinearGradient(0,y,0,H);v.addColorStop(0,lit?"#4a3028":"#191416");v.addColorStop(.25,"#1c1516");v.addColorStop(1,"#070506");g.fillStyle=v;g.fillRect(-W,y,W*3,H*2);g.fillStyle=lit?"#c4743c":"#3a2a26";g.fillRect(-W,y,W*3,5*u);g.strokeStyle="#00000088";g.lineWidth=2.5*u;g.beginPath();const rh=52*u;for(let r=0;y+r*rh<H*1.1;r++){g.moveTo(-W*.1,y+r*rh);g.lineTo(W*1.1,y+r*rh);for(let i=0;i<W/(130*u)+2;i++){const X=(i+(r%2)*.5+span(r*9+i,-.08,.08))*130*u-60*u;g.moveTo(X,y+r*rh);g.lineTo(X,y+(r+1)*rh)}}g.stroke()},{a})}
const steam=(F,t,o={})=>F.smoke(t,{n:14,col:"#ffd9c4",a:.35,y:.75,size:1.5,speed:2.2,...o});
export const titan={art:["colossal","scout","titan-eyes","titan-eren","titan-wall","titan-logo"],hit:8,len:18,still:16,beat:.414,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){const k=thud(t);
      if(t<3.05){F.on(()=>{F.shake(calmer(26*k),t);const y=H*.74;F.glow(W/2,y,H*.8,"#8a2c10",.25+.35*part(t,.3,3)+.25*k,.5);wall(F,y);
          for(let i=0;i<26;i++){const x=(.06+.88*rnd(i))*W;let b=0;for(const a of STEPS){const q=(t-a)/span(i+a*9,.22,.5);if(q>0&&q<1)b=max(b,4*q*(1-q)*span(i*3+a,22,90)*(.4+a*.25))}const s=span(i+60,4,12)*u;g.save();g.translate(x,y-s*.5-b*u);g.rotate(i+b*.05);g.fillStyle="#7d5a48";g.fillRect(-s/2,-s/2,s,s*.8);g.restore()}
          F.fall(t,24,8,s=>{g.fillStyle="#b08a74";g.fillRect(0,0,3*s,3*s)},{speed:1.6*(.3+k),wind:0,a:.5})});F.dark(1)}
      else if(t<4.35){const p=part(t,3.05,4.35);F.on(()=>{F.shake(calmer(30*k),t);sky(F,[[0,"#1b0705"],[.6,"#a8320f"],[1,"#ffb14a"]]);F.smoke(t,{n:12,col:"#260a06",a:.8,y:.35,size:1.5,speed:2});F.glow(W/2,H*.85,H*.9,FIRE,.7);sparks(F,t,40,5,"#ffd27a",{size:1.1});const h=H*(tall?.6:.92)*mix(1,1.1,p);F.who("scout",{x:W/2,y:H*1.04,h,col:"#0a0303"})});F.dark(.75)}
      else if(t<5.75){const o=out3(part(t,4.75,5.15)),p=part(t,4.35,5.75);F.on(()=>{F.shot("titan-eyes",{x:tall?.37:.5,y:tall?.42:.46,z:tall?mix(1.1,1.2,p):mix(1.15,1.28,p)});F.fill("#000000",.12);F.dark(.9,.55)},{a:o});const q=picture("titan-eyes");if(q.naturalWidth){F.glow(W/2,H*.42,H*.5,"#1fe08a",.14*o)}}
      else if(t<this.hit-HUSH){const p=part(t,5.75,7.5),r=out3(part(t,5.75,7.3)),y=H*(tall?.72:.7),b=t<6.25?1-part(t,5.75,6.25):0;F.on(()=>{F.shake(calmer(10+20*in3(p)),t);sky(F,[[0,"#120303"],[.55,"#6a1508"],[1,"#ff7a2a"]]);F.glow(W*.6,H*.5,H*1.1,"#ff5a1a",.6*p);if(b>0)for(let i=0;i<4;i++)F.bolt(W*(.6+span(floor(t*24)+i,-.05,.05)),-H*.05,W*.6,y,floor(t*24)+i*9,6*u,"#ffc64a",b);
          steam(F,t,{col:"#7a2a16",a:.8,y:.45});const h=H*(tall?.62:.95),w=h*1500/907;F.who("colossal",{x:W-w/2+W*.02,y:mix(y+h*.98,y+h*(tall?.3:.36),r),h,shade:.9,shadeCol:"#0a0202",glow:["#ff7a30",.6]});F.smoke(t+7,{n:9,col:"#2a0b06",a:.8,y:.72,size:1.1,speed:2});wall(F,y,1,1)});F.dark(.7);F.flash("#ffe0a0",.9*(1-part(t,5.75,5.95)))}
      else F.glow(W/2,H*.5,16*u,FIRE,.9*(1-part(t,7.5,7.95)));
      F.bars(1);F.grain(t,1);return}
    if(d>=STOP&&d<SLAM){F.bars(1);return} // the whole band stops here, so everything does
    const end=d>=SLAM,eren=d>=B*8&&d<STOP,b=d%(B*2),kick=1-part(b,0,.18),s=d-SLAM;
    F.on(()=>{F.shake(calmer(end?34*(1-part(s,0,.8)):34*(1-part(d,0,.9))+7*kick),d);
      if(eren){const p=part(d,B*8,STOP);F.shot("titan-eren",{x:tall?.62:.6,y:.3,z:mix(tall?1.05:1.3,tall?1.25:1.75,io(p))});F.fill("#04101a",.35*(1-p),"multiply");F.glow(W*.5,H*.4,H*.9,"#19c79a",.12+.12*kick);F.dark(.8);return}
      sky(F,[[0,"#2a0906"],[.45,"#a62c0c"],[1,"#ffb347"]]);F.glow(W*.65,H*.45,H*1.2,"#ff7a2a",.75);F.smoke(d+5,{n:12,col:"#40100a",a:.7,y:.25,size:1.5,speed:2.5});F.debris(W*.6,H*.6,d,31,40,false,0,["#241815","#5a4238","#b98a68"]);
      const h=H*(tall?(end?.66:.72):1.14)*(1+.012*d),w=h*1500/907,rise=out5(part(d,0,.6)),x=W-w/2+W*(tall?.03:.02)+(1-rise)*W*.1;F.who("colossal",{x,y:H*(tall?(end?.7:.8):1.02)+(1-rise)*H*.4,h,glow:["#ffb060",.7],shade:.5*(1-part(d,.05,.6)),shadeCol:"#1a0503"});
      steam(F,d+2,{y:tall?.7:.98,a:.16});const y=H*(tall?.76:.86);if(!end){wall(F,y,1,1);F.who("scout",{x:W*(tall?.3:.24),y:y+16*u,h:H*(tall?.17:.3),shade:.25,shadeCol:"#1a0503",glow:["#ff8a3a",.5]})}
      F.debris(W*.6,H*.6,d,90,24,true,sin(d*.4),["#1a1210","#4a352c","#a87c5c"]);sparks(F,d,46,9,"#ffcf70",{size:1.3,speed:-2.4,wind:.6});F.smoke(d+11,{n:7,col:"#1a0705",a:.8,y:1.04,size:1.2,speed:2});F.dark(.7)});
    F.halo(W*.6,H*.5,out3(part(d,0,1))*max(W,H),150*u,"#ffc070",.8*(1-part(d,0,1)));
    if(end){F.logo("titan-logo",s,{x:tall?W/2:W*.33,y:H*(tall?.13:.24),w:tall?W*.9:W*.56,glow:FIRE,title:info.title})}
    F.plate(s-.25,info,{ink:"#120403"});F.bars(1-out3(part(d,0,.2)));F.flash("#fff0d0",1-part(d,.02,.22));if(end)F.flash("#ffd9a0",.95*(1-part(s,0,.25)));if(eren)F.flash("#ffffff",.6*(1-part(d,B*8,B*8+.15)));F.grain(t,.9)}};

// ---- Demon Slayer: fury. Snow, one breath, and a blade that catches fire.
const EMBER="#ff5a14";
const snow=(F,t,o)=>F.fall(t,70,20,s=>{F.g.fillStyle="#ffffff";F.g.beginPath();F.g.arc(0,0,3.4*s,0,TAU);F.g.fill()},{speed:1.1,wind:-.5,a:.8,...o});
// A tongue of fire along a path. at(p): where it is, p from 0 to 1. w: how thick
function blaze(F,t,at,n,w,seed=0,a=1){const {u}=F;for(let i=0;i<n;i++){const p=i/(n-1),[x,y]=at(p),f=span(floor(t*16)+i*7+seed,.65,1.25),r=w*(.35+.65*sin(PI*min(1,p*1.15+.05)))*f;F.glow(x+span(floor(t*16)+i*3+seed,-.25,.25)*w,y-r*.25,r*1.25,"#c81a05",.5*a);F.glow(x,y,r*.8,EMBER,.55*a)}
  // The tongues, blown back and up, from dark to bright
  const g=F.g,m=n*2;for(const [k,col] of[[1,"#e8300a"],[.66,"#ff7a18"],[.36,"#ffc65a"]])F.on(()=>{g.fillStyle=col;g.beginPath();for(let i=0;i<m;i++){const p=i/(m-1),[x,y]=at(p),[X,Y]=at(max(0,p-.05)),e=sin(PI*min(1,p*1.1+.03)),f=span(floor(t*14)+i*5+seed,.45,1.35)*k*e,b=max(1,hypot(x-X,y-Y)),vx=(X-x)/b,vy=(Y-y)/b,q=w*.24*k*(.4+e*.6),o=span(i+seed,-.8,.8);g.moveTo(x-vy*q,y+vx*q);g.quadraticCurveTo(x+vx*w*f*.6-vy*q*1.3,y+vy*w*f*.6+vx*q*1.3,x+vx*w*f*1.5-vy*w*o*f*.6,y+vy*w*f*1.5+vx*w*o*f*.6-w*.35*f);g.quadraticCurveTo(x+vx*w*f*.5+vy*q*1.3,y+vy*w*f*.5-vx*q*1.3,x+vy*q,y-vx*q)}g.fill()},{a:.8*a})}
function blade(F,p,fire,t){const {g,W,H,u}=F,L=W*1.25,h=(F.tall?38:58)*u;g.save();g.translate(W/2,H/2);g.rotate(F.tall?-.62:-.2);const x0=-L/2+(1-p)*L*.95;const v=g.createLinearGradient(0,-h,0,h);v.addColorStop(0,"#05060a");v.addColorStop(.52,"#1d2029");v.addColorStop(.56,"#c9d4e4");v.addColorStop(.75,"#6a7488");v.addColorStop(1,"#eef4ff");g.fillStyle=v;g.beginPath();g.moveTo(x0,h*.75);g.quadraticCurveTo(x0+h*1.4,-h*.2,x0+h*3,-h*.8);g.lineTo(L,-h*.8);g.lineTo(L,h);g.lineTo(x0+h,h);g.fill();const s=x0+L*(t*.9%1.1);F.on(()=>{g.beginPath();g.rect(x0,-h*.8,L*2,h*1.8);g.clip();F.glow(s,h*.6,h*3,"#ffffff",.7)});if(fire>0){F.on(()=>{g.beginPath();g.rect(x0,-h*.8,L*2,h*1.8);g.clip();F.fill("#ff2a08",.6*fire,"overlay")});blaze(F,t,q=>[L*.55-q*fire*L*1.05,h*.7-20*u],44,h*2.1,3)}g.restore()}
export const slayer={art:["tanjiro","slayer-snow","slayer-eye","slayer-night","slayer-fire","slayer-logo"],hit:8,len:18,still:16,beat:.444,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3){const p=part(t,0,3);F.on(()=>{F.shot("slayer-snow",{x:.505,y:.8,z:mix(1.9,1.75,p)});F.fill("#0b1622",.35);const b=part(t,1.1,2.8);if(b>0&&b<1)F.on(()=>{for(let i=0;i<7;i++){const q=b*span(i,.7,1.2);F.glow(W*.5+(30+190*q)*u*(i%2?1:.6),H*.3+span(i+9,-30,30)*u*(1+q)-40*q*u,(120+260*q)*u,"#c8dcec",.1*(1-b)*min(1,b*5))}})},{a:part(t,.15,1.3)});snow(F,t,{a:.9*part(t,0,.6)});F.dark(.85)}
      else if(t<4.4){const p=part(t,3,4.4);F.shot("slayer-night",{x:tall?.36:.45,y:mix(.12,.24,p),z:tall?1.25:1.6});F.fill("#050a18",.35);F.smoke(t,{n:8,col:"#0a0f1c",a:.7,y:.95,size:1.3});F.dark(.9)}
      else if(t<5.75){const o=out5(part(t,4.6,4.9))*(1-.95*(part(t,5.2,5.25)-part(t,5.25,5.34)));g.save();g.beginPath();g.ellipse(W/2,H/2,W*.8,H*(tall?.3:.42)*o+1,0,0,TAU);g.clip();F.shot("slayer-eye",{x:tall?.17:.3,y:.5,z:mix(1.15,1.28,part(t,4.4,5.75))});F.fill("#ff0a28",.18,"overlay");g.restore();F.dark(.95,.55)}
      else if(t<this.hit-HUSH){const f=io(part(t,6.45,7.4));sky(F,[[0,"#020308"],[1,"#0c0a12"]]);F.glow(W/2,H/2,H*.9,EMBER,.35*f);snow(F,t,{a:.35*(1-f)});F.on(()=>{F.shake(calmer(9*f),t);blade(F,out5(part(t,5.75,6.35)),f,t-5.75)});if(f>0)sparks(F,t,50,7,"#ffb04a",{a:f,speed:-2.4});F.dark(.7)}
      else snow(F,t,{a:.5*(1-part(t,7.5,7.95))});
      F.bars(1);F.grain(t,.8);return}
    const end=d>=6,face=d>=B*6&&d<B*9,x=end&&!tall?W*.72:W*.5,cy=H*(tall?.42:.46);
    F.on(()=>{F.shake(calmer(28*(1-part(d,0,.8))+(face?8:0)+(d>=B*9?20*(1-part(d,B*9,B*9+.5)):0)),d);
      if(face){const p=part(d,B*6,B*9);F.shot("slayer-fire",{x:tall?.56:.5,y:.45,z:mix(1.35,1.08,out3(p))});F.fill("#ff3a08",.25,"overlay");sparks(F,d,40,70,"#ffe08a",{speed:-3,size:1.4});F.dark(.7);return}
      const v=g.createRadialGradient(x,cy,0,x,cy,max(W,H)*.8);v.addColorStop(0,"#ff7a1e");v.addColorStop(.3,"#b81e06");v.addColorStop(.7,"#3a0505");v.addColorStop(1,"#0c0204");g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3);F.rays(x,cy,40,floor(d*12),{from:.25,to:1,w:.012,col:"#ffb05a",a:.28});
      const grow=out5(part(d,.05,.8)),R=min(W*(tall?.62:.5),H*.52)*mix(.3,1,grow),spin=d*2.1,arc=(k,r)=>p=>{const b=spin+k+p*3.6,q=R*r*(1+.12*sin(p*7+d*3));return[x+cos(b)*q*1.15,cy+sin(b)*q*.86]};blaze(F,d,arc(0,1),40,120*u,1);blaze(F,d,arc(PI,1.12),40,105*u,50);
      const h=H*(tall?(end?.62:.7):1.16)*mix(.5,1,grow)*(1+.01*d);put(F,"tanjiro",.42,.42,x+sin(d*.5)*9*u,cy-H*(tall?0:.02),h,{a:part(d,.02,.12),shade:.6*(1-part(d,.1,.7)),shadeCol:"#2a0302",glow:["#ff8a30",.8]});
      blaze(F,d+3,p=>[x+(p-.5)*W*(tall?1.5:1),H*(tall?(end?.76:.82):1.0)+sin(p*9+d*4)*30*u],30,170*u,90);sparks(F,d,60,33,"#ffd070",{speed:-3,wind:.4,size:1.4});F.dark(.7)});
    if(d<.7){const p=out5(part(d,0,.12)),q=in3(part(d,.12,.7));F.on(()=>{g.translate(W/2,H/2);g.rotate(tall?-.62:-.32);const L=hypot(W,H)*1.2;g.fillStyle="#ffffff";g.beginPath();g.moveTo(-L/2,0);g.lineTo(-L/2+L*p*.6,-34*u*(1-q));g.lineTo(-L/2+L*p,0);g.lineTo(-L/2+L*p*.6,34*u*(1-q));g.fill()},{a:1-q,mode:"lighter"})}
    if(d>=B*9-.18){if(end)F.logo("slayer-logo",3,{x:tall?W/2:W*.24,y:H*(tall?.16:.3),w:tall?W*.44:min(W*.25,H*.46),glow:EMBER,title:info.title});else F.logo("slayer-logo",d-B*9,{x:W*(tall?.5:.24),y:H*(tall?.74:.6),w:min(W*.56,H*.62),glow:EMBER,title:info.title})}
    F.plate(d-6,info,{ink:"#140304"});F.bars(1-out3(part(d,0,.25)));F.flash("#fff2dc",.9*(1-part(d,.06,.3)));if(face)F.flash("#ffffff",.7*(1-part(d,B*6,B*6+.14)));if(end)F.flash("#ffb060",.7*(1-part(d,6,6.22)));F.grain(t,.7)}};

// ---- Naruto: freedom. One feather, two people running at each other, and then the sky.
const SKY="#1f8fe8";
function feather(F,x,y,s,r,col="#2f8ff0"){const {g}=F;g.save();g.translate(x,y);g.rotate(r);const v=g.createLinearGradient(-s,0,s,0);v.addColorStop(0,"#ffffff");v.addColorStop(.35,col);v.addColorStop(1,"#0d3f8c");g.fillStyle=v;g.beginPath();g.moveTo(-s,0);g.bezierCurveTo(-s*.4,-s*.36,s*.6,-s*.34,s*1.05,0);g.bezierCurveTo(s*.6,s*.26,-s*.3,s*.3,-s,0);g.fill();g.strokeStyle="#eaf6ff";g.lineWidth=s*.035;g.beginPath();g.moveTo(-s*1.25,s*.05);g.quadraticCurveTo(0,-s*.06,s,0);for(let i=0;i<7;i++){const q=-s*.6+i*s*.22;g.moveTo(q,0);g.lineTo(q+s*.2,(i%2?-1:1)*s*.17)}g.globalAlpha*=.65;g.stroke();g.restore()}
function bird(F,x,y,s,f,col){const {g}=F,w=sin(f)*.75;g.save();g.translate(x,y);g.fillStyle=col;g.beginPath();g.moveTo(-s*.5,0);g.quadraticCurveTo(0,-s*.17,s*.55,-s*.05);g.quadraticCurveTo(0,s*.17,-s*.5,0);for(const k of[-1,1]){g.moveTo(-s*.12,0);g.quadraticCurveTo(k*s*.55-s*.1,-s*(.5*w+.35),k*s*1.15-s*.2,-s*w*.75);g.quadraticCurveTo(k*s*.5,-s*(.2*w),s*.2,0)}g.fill();g.restore()}
function heaven(F,t,d,x,y){const {W,H,u}=F;sky(F,[[0,"#0a57c9"],[.5,SKY],[1,"#bfe9ff"]]);F.glow(x,y,H*1.1,"#ffffff",.5);F.rays(x,y,26,7,{from:.1,to:1.1,w:.02,a:.16});
  for(let i=0;i<22;i++){const q=(rnd(i)+d*.16)%1,b=rnd(i+30)*TAU,r=(.12+q*q*1.1)*hypot(W,H)*.75,s=(160+900*q)*u*span(i+60,.6,1.2);F.on(()=>F.g.drawImage(cloud(),x+cos(b)*r-s/2,y+sin(b)*r*.8+H*.12-s*.3,s,s*.6),{a:min(1,q*4)*(1-part(q,.8,1))*.95})}}
let puffy=null;const cloud=()=>{if(puffy)return puffy;const c=document.createElement("canvas");c.width=480;c.height=288;const x=c.getContext("2d");for(let i=0;i<60;i++){const a=rnd(i)*TAU,r=rnd(i+70)*.8,X=240+cos(a)*r*170,Y=165+sin(a)*r*55-max(0,1-abs1(cos(a)*r))*45,s=span(i+140,30,72),v=x.createRadialGradient(X,Y-s*.2,0,X,Y,s);v.addColorStop(0,"#ffffffb8");v.addColorStop(.6,"#f2faff66");v.addColorStop(1,"#d8eeff00");x.fillStyle=v;x.fillRect(0,0,480,288)}return puffy=c};
const flock=(F,d,n,seed,x,y,cols,size)=>{const {W,H,u}=F;for(let i=0;i<n;i++){const a=span(seed+i,0,1.5),p=(d-a)/span(seed+i*3,1.6,3);if(p<=0||p>1)continue;const b=span(seed+i*5,-PI,PI),r=(p**1.6)*hypot(W,H)*.75;bird(F,x+cos(b)*r,y+sin(b)*r*.8,(10+90*p*p)*size*u,d*13+i*2,cols[i%cols.length])}};
function halves(F,p,light,dark){const {g,W,H,tall}=F,k=tall?.16:.34,top=()=>{g.beginPath();g.moveTo(-W,-H);g.lineTo(W*2,-H);g.lineTo(W*2,H*(.5-k*1.5));g.lineTo(-W,H*(.5+k*1.5));g.fill()};F.fill("#07080c");g.save();g.fillStyle="#f4f6f8";top();g.clip();light();g.restore();g.save();g.beginPath();g.moveTo(-W,H*(.5+k*1.5));g.lineTo(W*2,H*(.5-k*1.5));g.lineTo(W*2,H*2);g.lineTo(-W,H*2);g.clip();dark();g.restore()}
export const naruto={art:["naruto-leap","naruto-orb","naruto-run","sasuke","naruto-split","naruto-logo"],hit:8,len:18,still:16,beat:.395,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,S=min(W,H);F.fill("#000000");
    if(d<0){
      if(t<3.2){const p=part(t,.2,2.6),y=mix(-H*.1,H*.7,p),x=W*.5+sin(p*9)*S*.2*(1-p*.7);F.glow(W/2,H*.35,H*.9,"#9fc4e8",.22*part(t,0,1.2));sky2(F);feather(F,x,min(y,H*.7),78*u,sin(p*9+1)*.55*(1-p));F.on(()=>feather(F,x,H*1.42-min(y,H*.7),78*u,-sin(p*9+1)*.55*(1-p)),{a:.22*p});
        for(let i=0;i<3;i++){const q=part(t,2.6+i*.16,3.6+i*.16);if(q>0)F.on(()=>{g.translate(x,H*.71);g.scale(1,.2);F.ring(0,0,W*.4*out3(q),4*u*(1-q)+1,"#cfe8ff",.8*(1-q))})}F.dark(.85)}
      else if(t<5){const p=part(t,3.2,5),k=out5(part(t,3.2,3.6)),h=H*(tall?.42:.62);halves(F,p,()=>F.who("naruto-run",{x:W*(tall?.66:.72)+(1-k)*W*.6-p*60*u,y:H*(tall?.6:.9),h:h*1.2,col:"#0a0b10"}),()=>F.who("sasuke",{x:W*(tall?.34:.28)-(1-k)*W*.6+p*60*u,y:H*(tall?1.05:1.28),h:h*1.12,col:"#e8edf4"}))}
      else if(t<6.3){const p=part(t,5,6.3),b=H*(tall?.13:.19);for(const [Y,x,y,z,q] of[[H*(tall?.36:.31),.5,.155,tall?3.1:2.7,part(t,5,5.18)],[H*(tall?.64:.69),.755,.55,tall?3.1:2.7,part(t,5.5,5.68)]]){if(!q)continue;g.save();g.beginPath();g.rect(0,Y-b*out5(q),W,b*2*out5(q));g.clip();g.translate(0,Y-H/2);const z2=z*mix(1,1.06,p),P=picture("naruto-split");if(P.naturalWidth){const K=max(W/P.naturalWidth,H/P.naturalHeight)*z2,w=P.naturalWidth*K,h=P.naturalHeight*K;g.drawImage(P,W/2-x*w,H/2-y*h,w,h)}F.gray();g.restore()}}
      else if(t<this.hit-HUSH){const p=part(t,6.3,7.5),q=in3(p),gap=mix(tall?.62:.44,.1,q)*W,h=H*(tall?.36:.7),y=H*(tall?.68:.88);sky(F,[[0,"#02040a"],[.7,"#0b1d3a"],[1,"#04060c"]]);F.rays(W/2,H*.5,50,floor(t*18),{from:.2,to:1.1,w:.006,a:.35*p});F.glow(W/2,H*.5,H*(.3+.8*q),"#9fdcff",.3+.6*q);F.on(()=>{F.shake(calmer(16*p),t);F.who("sasuke",{x:W/2-gap,y,h,col:"#05070c",glow:["#5f8cff",.8]});F.who("naruto-run",{x:W/2+gap,y,h,col:"#05070c",glow:["#ff9a3a",.8]});const l=W/2-gap+h*.3,r=W/2+gap-h*.36,Y=y-h*.62;F.glow(l,Y,90*u,"#6a8cff",1);for(let i=0;i<4;i++){const k=floor(t*22)+i*7;F.bolt(l,Y,l+span(k,-170,170)*u,Y+span(k+3,-150,150)*u,k,2.2*u,"#7fa4ff",.9)}F.glow(r,Y,100*u,"#5fd0ff",1);F.halo(r,Y,34*u,14*u,"#e6fbff",1)});F.dark(.7);F.flash("#ffffff",part(t,7.38,7.5))}
      else{const p=part(t,7.5,8);feather(F,W/2,H*.48+p*18*u,46*u,.2-p*.3)}
      F.bars(1);F.grain(t,.7);return}
    const end=d>=6,both=d>=B*8&&d<B*12,x=end&&!tall?W*.7:W*.5,y=H*.44;
    if(both){const p=part(d,B*8,B*12),o=out5(part(d,B*8,B*8+.4));F.fill("#ffffff");F.shot("naruto-split",{x:tall?mix(.5,.74,io(p)):mix(.56,.5,p),y:.36,z:tall?1.12:mix(1.3,1.16,p)});F.fall(d,20,60,(s,i)=>feather(F,0,0,18*s,i),{speed:2.4,wind:1.6,size:1.5});F.flash("#ffffff",1-o)}
    else F.on(()=>{F.shake(calmer(14*(1-part(d,0,.6))+(d>=B*12?16*(1-part(d,B*12,B*12+.4)):0)),d);heaven(F,t,d,x,y);flock(F,d%4.4,26,5,x,y,["#ffffff","#0f4fb0","#e8f6ff"],1);
      if(end){const h=H*(tall?.68:1.08)*(1+.01*(d-6)),p=picture("naruto-orb"),w=h*(p.naturalWidth||1)/(p.naturalHeight||1.26),Y=H*(tall?.84:1.12);F.who("naruto-orb",{x,y:Y,h,glow:["#ffffff",.7]});const X=x-w/2+w*.2,Z=Y-h+h*.44;F.glow(X,Z,h*.3,"#7fe0ff",.6+.15*sin(d*17));for(let i=0;i<3;i++)F.on(()=>{g.translate(X,Z);g.rotate(d*(5+i*2)+i*2);g.scale(1,.42);F.ring(0,0,h*(.13+.035*i),3*u,"#f0fcff",.7)})}
      else{const k=out5(part(d,.02,.7)),h=H*(tall?.74:1.12)*mix(.08,1,k)*(1+.035*d);put(F,"naruto-leap",.52,.4,x+sin(d*.9)*12*u,y+H*(tall?.04:.03)-14*u*sin(d*1.2),h,{r:0,glow:["#ffffff",.8]});F.rays(x,y,34,floor(d*14)+90,{from:.55,to:1.1,w:.006,a:.55*(1-part(d,.4,2.4)*.7)})}
      F.fall(d+2,14,120,(s,i)=>feather(F,0,0,24*s,i),{near:true,wind:.9,speed:1.1,size:1.6});});
    if(d>=B*12-.18){if(end)F.logo("naruto-logo",3,{x:tall?W/2:W*.25,y:H*(tall?.14:.25),w:tall?W*.62:W*.36,glow:"#ffffff",title:info.title});else F.logo("naruto-logo",d-B*12,{y:H*(tall?.74:.7),w:min(W*.8,760*u),glow:"#ffffff",title:info.title})}
    F.plate(d-6,info,{ink:"#062a66"});F.bars(1-out3(part(d,0,.4)));F.flash("#ffffff",1-part(d,.05,.45));if(end)F.flash("#ffffff",.8*(1-part(d,6,6.25)));F.grain(t,.3)}};
function sky2(F){const {g,W,H}=F;F.on(()=>{const v=g.createLinearGradient(0,H*.7,0,H);v.addColorStop(0,"#5f7f9c55");v.addColorStop(1,"#00000000");g.fillStyle=v;g.fillRect(0,H*.71,W,H*.3)})}
