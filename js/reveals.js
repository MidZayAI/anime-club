// The reveal entrances, one film per show. Each has a signal only that show could have, a teaser of quick cuts, half a second of nothing, and then the drop.
// The soundtracks (tools/filmscore.py) follow the same times. sounds: anything that depends on who's playing, [second, what].
// t: seconds since it began, d: seconds since the song hit. beat: of the song, so the cuts land on the music. Nothing before the drop may say the name.
import {film,ready,loaded,picture,calmer,TAU,PI,min,max,sin,cos,floor,part,mix,out3,out5,in3,io,rnd,span,HAND} from "./reveal.js";
import {sfx} from "./sound.js";
import {bebop,titan,slayer,naruto} from "./reveals2.js";
import {girl,doll,mob,spy} from "./reveals3.js";
import {hori,kagu,ghoul,sao} from "./reveals4.js";
import {bocchi,chain,mai,voice} from "./reveals5.js";
import {smoke,dan,fri,ini} from "./reveals6.js";

const HUSH=.5;

// ---- Jujutsu Kaisen: power. Two lights circle each other, meet, and he walks out of it.
const RED="#ff2338",BLUE="#1f7bff",VIO="#9a3cff";
function lights(F,t,x,y,R,s,a=1){const {u}=F,at=k=>{const b=t*1.5+t*t*.13+k;return[x+cos(b)*R,y+sin(b)*R*.42]};
  for(const [col,k] of[[BLUE,0],[RED,PI]]){for(let i=14;i>0;i--){const b=(t-i*.028)*1.5+(t-i*.028)**2*.13+k;F.glow(x+cos(b)*R,y+sin(b)*R*.42,s*(1-i/16)*.8,col,a*.22*(1-i/15))}const [X,Y]=at(k);F.glow(X,Y,s*2.6,col,a*.5);F.glow(X,Y,s,col,a);F.glow(X,Y,s*.42,"#ffffff",a);if(floor(t*9+k)%3===0)F.bolt(X,Y,X+span(floor(t*20)+k*9,-130,130)*u,Y+span(floor(t*20)+k*5,-90,90)*u,floor(t*20)+k,1.4*u,col,a*.8)}}
const jujutsu={art:["gojo","gojo-face","sukuna","jujutsu-logo"],hit:8,len:18,still:16,beat:.6486,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat;F.fill("#000000");
    if(d<0){
      if(t<3){const p=part(t,.2,3);F.smoke(t,{n:9,col:"#3a2270",a:.35*p,y:.62,size:1.3});lights(F,t,W/2,H/2,min(W,H)*mix(.44,.3,p),75*u*(.5+.5*p),part(t,.15,.9));F.dark(1)}
      else if(t<4.35){const p=part(t,3,4.35);F.on(()=>{F.shot("gojo-face",{x:tall?.52:.5,y:tall?.86:.74,z:tall?mix(2.1,1.95,p):mix(1.25,1.12,p)});F.fill("#12063a",.62,"multiply");F.fill("#000000",.5);const l=W*mix(-.1,1.1,p);F.on(()=>{F.glow(l,H*.45,H*.9,BLUE,.55);F.glow(W-l,H*.6,H*.9,RED,.55)},{mode:"lighter"})});F.dark(1,.55)}
      else if(t<5.9){const p=part(t,4.35,5.9),o=out5(part(t,4.6,4.95))*(1-.94*(part(t,5.32,5.37)-part(t,5.37,5.46)));g.save();g.beginPath();g.ellipse(W/2,H/2,W*.75,(tall?W*.5:H*.36)*o+1,0,0,TAU);g.clip();F.shot("sukuna",{x:.5,y:.215,z:tall?mix(1.95,2.1,p):mix(2.5,2.8,p)});F.fill(RED,.28,"color-dodge");g.restore();F.glow(W/2,H/2,W*.5,RED,.16*o);F.dark(1,.5)}
      else if(t<this.hit-HUSH){const p=part(t,5.9,7.5),R=min(W*.42,H*.5)*(1-in3(p)*.72);F.glow(W/2-R,H*.45,H*.75,BLUE,.75);F.glow(W/2+R,H*.45,H*.75,RED,.75);F.smoke(t,{n:10,col:"#000000",a:.7,y:.9,size:1.1});const h=H*mix(1.3,1.42,p),y=H*.13+h;F.who("gojo",{x:W/2,y,h,col:"#020006",glow:["#b88cff",.75]});
        F.on(()=>{g.beginPath();g.rect(0,0,W,y-h+h*.077);g.clip();F.who("gojo",{x:W/2,y,h,shade:.45})});F.smoke(t+9,{n:8,col:"#0b0418",a:.8,y:1,size:1.2});lights(F,t*1.6,W/2,H*.5,R,60*u,.9);F.dark(.8)}
      else{const p=part(t,7.5,8);F.glow(W/2,H*.45,46*u*(1-p*.6),VIO,.9);F.glow(W/2,H*.45,12*u,"#ffffff",1)}
      F.bars(1);F.grain(t,.8);return}
    // The drop
    const end=d>=6,close=d>=B*4&&d<B*8,push=d;
    F.on(()=>{F.shake(calmer(30*(1-part(d,0,.9))+(d>B*8?20*(1-part(d,B*8,B*8+.5)):0)),d);
      if(close){const p=part(d,B*4,B*8);F.shot("gojo-face",{x:mix(.44,.5,p),y:.44,z:mix(1.05,1.14,p)});F.fill("#6a2bff",.4,"color");F.fill("#6a2bff",.25,"overlay");F.glow(W*.1,H*.5,H*.9,BLUE,.35);F.glow(W*.95,H*.5,H*.9,RED,.3);F.dark(.75);return}
      const x=end&&!tall?W*.76:W/2,cy=H*.42,s=sin(d*.35);
      F.on(()=>{const v=g.createRadialGradient(x,cy,0,x,cy,max(W,H)*.8);v.addColorStop(0,"#7c2cff");v.addColorStop(.35,"#3a0f96");v.addColorStop(.75,"#12043a");v.addColorStop(1,"#05010f");g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3)});
      F.rays(x,cy,46,floor(d*12),{from:.2,to:1,w:.01,col:"#b98cff",a:.3*(1-part(d,0,3)*.6)});
      const R=min(W,H)*(.2+.36*out5(part(d,0,.7)))*(1+.02*sin(d*9));F.glow(x,cy,R*2.5,VIO,.95);F.on(()=>{g.fillStyle="#12021f";g.beginPath();g.arc(x,cy,R*.9,0,TAU);g.fill()});F.halo(x,cy,R*.98,70*u,VIO,1);F.ring(x,cy,R*.93,9*u,"#efdcff",1);
      for(let i=0;i<5;i++){const k=floor(d*14)+i*31,b=span(k,0,TAU);F.bolt(x+cos(b)*R*.9,cy+sin(b)*R*.9,x+cos(b+span(k+1,-.5,.5))*R*2.1,cy+sin(b+.2)*R*1.7,k,2.2*u,i%2?"#ff5a86":"#6aa0ff",rnd(k+2)>.45?.9:0)}
      F.debris(x,cy,d,11,46,false,s);F.smoke(d+4,{n:12,col:"#5b23b8",a:.6,y:.92,size:1.4,mode:"lighter"});
      const grow=out5(part(d,.06,.75)),h=(end?H*(tall?1.05:1.6):H*mix(1.62,1.86,part(d,0,6)))*mix(.25,1,grow),top=mix(cy-h*.1,end?H*(tall?.17:.05):H*.05,grow);F.who("gojo",{x:x+s*10*u,y:top+h,h,a:part(d,.02,.1),shade:.75*(1-part(d,.15,1)),shadeCol:"#1a0540",glow:["#c79bff",.95]});
      F.debris(x,cy,d,77,30,true,s);F.smoke(d+20,{n:9,col:"#1a0838",a:.85,y:1.02,size:1.3});F.dark(.7)});
    for(const [a,w] of[[0,40],[.1,22],[.24,10]])F.halo(W/2,H*.42,out3(part(d,a,a+1.1))*max(W,H)*.95,w*3.2*u,"#c9a0ff",.75*(1-part(d,a,a+1.1)));
    if(d>=B*8-.18){if(end)F.logo("jujutsu-logo",3,{x:tall?W/2:W*.31,y:H*(tall?.1:.3),w:tall?W*.84:W*.47,glow:VIO,title:info.title});else F.logo("jujutsu-logo",d-B*8,{y:H*.7,glow:VIO,title:info.title})}
    F.plate(d-6,info,{ink:"#0c0322"});F.bars(1-out3(part(d,0,.25)));F.flash("#ffffff",1-part(d,.02,.24));if(end)F.flash("#e2c4ff",.6*(1-part(d,6,6.25)));F.grain(t,.6)}};

// ---- Death Note: dread. A pen in the dark, and it's writing your names.
const WROTE=[.9,4.75],PAPER="#e9e2cf",BLOOD="#c8001a";
function page(F,x,y,w,h,names,t){const {g}=F,l=names.length,row=h/(l*2+3),size=row*1.5;g.save();g.translate(x,y);g.fillStyle=PAPER;g.fillRect(-w/2,-h/2,w,h);g.strokeStyle="#5b567055";g.lineWidth=max(1,h*.0022);g.beginPath();for(let i=1;i<l*2+3;i++){g.moveTo(-w/2,-h/2+i*row);g.lineTo(w/2,-h/2+i*row)}g.stroke();g.strokeStyle="#b4303a66";g.beginPath();g.moveTo(-w*.4,-h/2);g.lineTo(-w*.4,h/2);g.stroke();
  let tip=null;names.forEach((n,i)=>{const p=part(t,i,i+.86);if(p<=0)return;g.font=`400 ${size}px ${HAND}`;g.textAlign="left";g.textBaseline="alphabetic";const full=g.measureText(n).width,k=min(1,w*.7/full),X=-w*.35,Y=-h/2+row*(2*i+3)-row*.18;g.save();g.beginPath();g.rect(X-9,Y-size*1.4,full*k*p+9+size*.1*p,size*2.2);g.clip();g.translate(X,Y);g.scale(k,k);g.fillStyle="#15121c";g.fillText(n,0,0);g.restore();if(t<i+1)tip=[X+full*k*p,Y-size*.25+sin(t*46)*size*.24*(p<1?1:0)-size*(p>=1?.8*part(t,i+.86,i+1):0),size]});g.restore();return tip&&[tip[0]+x,tip[1]+y,tip[2]]}
function pen(F,[x,y,s]){const {g}=F;g.save();g.translate(x,y);F.on(()=>{g.translate(s*.3,s*.35);g.rotate(-.62);g.fillStyle="#000000";g.fillRect(0,-s*.12,s*9,s*.34)},{a:.28});g.rotate(-.85);g.fillStyle="#b9bcc8";g.beginPath();g.moveTo(0,0);g.lineTo(s*.75,-s*.17);g.lineTo(s*.75,s*.17);g.fill();g.fillStyle="#15131d";g.beginPath();g.roundRect(s*.7,-s*.22,s*9,s*.44,s*.1);g.fill();g.fillStyle="#5a5670";g.fillRect(s*.9,-s*.15,s*9,s*.06);g.fillStyle="#8d8fa0";g.fillRect(s*2.4,-s*.23,s*.12,s*.46);g.restore()}
function apple(F,x,y,s,r){const {g}=F;g.save();g.translate(x,y);g.rotate(r);const v=g.createRadialGradient(-s*.35,-s*.35,s*.05,0,0,s*1.15);v.addColorStop(0,"#ff6a5c");v.addColorStop(.25,"#d8101f");v.addColorStop(.7,"#7c0310");v.addColorStop(1,"#1d0004");g.fillStyle=v;g.beginPath();g.moveTo(0,-s*.68);g.bezierCurveTo(s*.45,-s*1.12,s*1.22,-s*.72,s*1.02,s*.12);g.bezierCurveTo(s*.86,s*.86,s*.4,s*1.14,0,s*.93);g.bezierCurveTo(-s*.4,s*1.14,-s*.86,s*.86,-s*1.02,s*.12);g.bezierCurveTo(-s*1.22,-s*.72,-s*.45,-s*1.12,0,-s*.68);g.fill();g.strokeStyle="#2b1206";g.lineWidth=s*.09;g.lineCap="round";g.beginPath();g.moveTo(0,-s*.64);g.quadraticCurveTo(s*.02,-s*1,s*.2,-s*1.2);g.stroke();F.on(()=>{g.fillStyle="#ffffff";g.beginPath();g.ellipse(-s*.48,-s*.36,s*.13,s*.27,.5,0,TAU);g.fill()},{a:.75});g.restore()}
const tear=(F,side,gap)=>{const {g,W,H}=F;g.beginPath();g.moveTo(side<0?-W:W*2,-H);for(let i=0;i<=26;i++)g.lineTo(W/2+span(i*7,-.03,.03)*W+(i/26-.5)*W*.12,-H*.05+i/26*H*1.1);g.lineTo(side<0?-W:W*2,H*2);g.closePath()};
const writers=x=>(x.names.length?x.names:["You"]).slice(0,4);
const death={sounds:x=>writers(x).map((_,i,l)=>{const s=(WROTE[1]-WROTE[0])/l.length;return[WROTE[0]+i*s,at=>sfx.pen(s*.86,at)]}),art:["light","l-eyes","ryuk","death-logo"],hit:8,len:18,still:16,beat:.6316,
  draw(F,t,d,info){const {g,W,H,u,tall}=F,B=this.beat,names=writers(info),w=tall?W*1.02:min(W*.86,H*1.5),h=tall?H*.62:H*1.02,wrote=t=>part(t,...WROTE)*names.length;F.fill("#000000");
    if(d<0){
      if(t<4.95){const p=part(t,0,4.95),lit=part(t,.5,1.6);F.on(()=>{const z=mix(1.35,1.12,io(p));g.translate(W/2,H/2);g.rotate(-.05);g.scale(z,z);g.translate(-W/2,-H/2);const tip=page(F,W/2,H/2,w,h,names,wrote(t));if(tip)pen(F,tip)},{a:lit});F.fill("#6b7394",.75,"multiply");
        F.on(()=>{const X=W*(.42+.05*sin(t*.7)),v=g.createRadialGradient(X,H*.46,0,X,H*.46,max(W*.5,H*.62));v.addColorStop(0,"#00000000");v.addColorStop(.45,"#00000066");v.addColorStop(1,"#000000fa");g.fillStyle=v;g.fillRect(0,0,W,H)})}
      else if(t<5.75){const p=part(t,4.95,5.75);F.glow(W/2,H*.2,H*.8,"#6d7390",.35);apple(F,W/2,mix(-H*.25,H*1.3,p**1.15),H*(tall?.13:.2),p*2.4)}
      else if(t<6.7){const p=part(t,5.75,6.7);F.shot("l-eyes",{x:tall?.355:.5,y:tall?.36:.33,z:tall?mix(1,1.1,p):mix(1.55,1.75,p)});F.dark(.9,.55)}
      else if(t<this.hit-HUSH){const o=out5(part(t,6.85,7.1)),s=H*(tall?.62:1.25);g.save();g.beginPath();for(const X of[-.21,.216])g.ellipse(W/2+X*s,H*.46,s*.105,s*.1*o+.5,0,0,TAU);g.clip();const p=picture("ryuk"),k=s*1.085;if(p.naturalWidth)g.drawImage(p,W/2-k*.516,H*.46-k*.265,k,k*720/781);g.restore();F.glow(W/2,H*.46,s*.5,"#ffc21a",.1*o)}
      F.bars(1);F.grain(t,1);return}
    // The drop: the page tears, and there they are. Then hard cuts on the beat, black, white and red
    const end=d>=6,k=floor(d/B),cut=d<B*4?0:d<B*8?k-3:0,lh=H*(tall?.52:end?.86:.9)*(1+.012*d),lx=end&&!tall?W*.72:W*.5,ly=H*(tall&&end?.78:1.01);
    F.on(()=>{F.shake(calmer(16*(1-part(d,0,.6))),d);
      if(cut){const bg=[null,"#ffffff","#000000",BLOOD,"#000000"][cut],ink=["","#000000",BLOOD,"#000000","#ffffff"][cut];F.fill(bg);
        if(cut===4){F.shot("ryuk",{x:.5,y:.32,z:tall?1.05:1.12});F.fill(BLOOD,.55,"overlay")}else if(cut===2){F.shot("l-eyes",{x:.5,y:.33,z:1.3});F.fill(BLOOD,1,"multiply")}else{const h=max(H*(cut===3?1.1:.98)*(tall?.62:1),tall?0:W*.6),w=h*828/641;F.who("light",{x:tall?W*.5:cut===3?W-w*.39:w*.39,y:H*1.03+(h-H*.98)*(tall?0:.6),h,col:ink,flip:cut===3})}return}
      const rise=out3(part(d,.35,3.2)),s=H*(tall?.7:1.18);F.fill("#04040a");F.glow(lx,H*.35,H*.9,"#8a0a18",.35*rise);
      F.on(()=>{const p=picture("ryuk");if(p.naturalWidth){const X=lx+(tall?0:W*.02)-s*.54,Y=mix(H*.32,H*(tall?.02:-.1),rise);g.drawImage(p,X,Y,s*1.085,s)}},{a:.2+.8*rise,mode:"lighter"});
      F.fall(d,18,5,(s,i)=>{g.fillStyle="#08070c";g.beginPath();g.moveTo(-34*s,0);g.quadraticCurveTo(0,-13*s,36*s,0);g.quadraticCurveTo(0,11*s,-34*s,0);g.fill();g.strokeStyle="#4a4458";g.lineWidth=1.4*s;g.beginPath();g.moveTo(-38*s,0);g.lineTo(34*s,0);g.stroke()},{speed:1.3,size:1.2});
      F.smoke(d+3,{n:10,col:"#200308",a:.8,y:.95,size:1.2});F.who("light",{x:lx,y:ly,h:lh,glow:["#ff3344",.6],shade:.35*(1-part(d,.2,1.4)),shadeCol:"#000000"});F.dark(.75);
    });
    if(d<.95){const o=in3(part(d,.02,.85))**.62;for(const s of[-1,1]){g.save();g.translate(s*o*W*.75,o*H*.15);g.rotate(s*o*.22);tear(F,s);g.save();g.clip();g.translate(W/2,H/2);g.rotate(-.05);g.scale(1.12,1.12);g.translate(-W/2,-H/2);F.fill(PAPER);page(F,W/2,H/2,w,h,names,99);g.restore();g.strokeStyle="#ffffff";g.lineWidth=7*u;tear(F,s);g.stroke();g.restore()}}
    const at=B*8;if(d>=at-.18){if(end)F.logo("death-logo",3,{x:tall?W/2:W*.29,y:H*(tall?.13:.27),w:tall?W*.86:W*.46,glow:BLOOD,title:info.title});else F.logo("death-logo",d-at,{y:H*(tall?.86:.72),glow:BLOOD,title:info.title})}
    F.plate(d-6,info,{ink:"#080006"});F.bars(1-out3(part(d,0,.2)));if(d<.12)F.flash("#ffffff",.8*(1-d/.12));if(end)F.flash(BLOOD,.8*(1-part(d,6,6.2)));F.grain(t,.9)}};

// ---- Your Lie in April: beauty. No color at all, until she plays.
function petal(g){return(s,i)=>{g.fillStyle=["#ffc4dc","#ffd9e8","#ff9fc4","#fff1f6"][i%4];g.beginPath();g.moveTo(0,-13*s);g.bezierCurveTo(12*s,-11*s,11*s,9*s,0,13*s);g.bezierCurveTo(-11*s,9*s,-12*s,-11*s,0,-13*s);g.fill()}}
function keys(F,t,press){const {g,W,H,u,tall}=F,n=tall?7:13,w=W*1.16/n,x0=-W*.08,top=H*.16,bot=H*.9,mid=floor(n/2);F.on(()=>{const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,"#0a0a0d");v.addColorStop(1,"#26262c");g.fillStyle=v;g.fillRect(0,0,W,H);
    for(let i=0;i<n;i++){const dn=i===mid?press:0,X=x0+i*w,b=bot+dn*24*u,l=g.createLinearGradient(0,top,0,b);l.addColorStop(0,"#4a4a50");l.addColorStop(.5,dn>.1?"#d8d8dc":"#a5a5ab");l.addColorStop(1,dn>.1?"#ffffff":"#cfcfd4");g.fillStyle="#08080a";g.fillRect(X,top,w,b-top+20*u);g.fillStyle=l;g.beginPath();g.roundRect(X+2*u,top,w-4*u,b-top,[0,0,9*u,9*u]);g.fill()}
    for(let i=0;i<n;i++)if([0,1,3,4,5].includes((i+(tall?0:4))%7)){const X=x0+(i+1)*w-w*.3;g.fillStyle="#000000";g.beginPath();g.roundRect(X,top,w*.6,(bot-top)*.6,[0,0,7*u,7*u]);g.fill();g.fillStyle="#34343b";g.beginPath();g.roundRect(X+w*.08,top,w*.44,(bot-top)*.56,[0,0,5*u,5*u]);g.fill()}});return[x0+(mid+.5)*w,H*.72]}
const april={art:["piano","violinist","kaori","april-sky","kaori-smile","april-logo"],hit:8,len:18,still:16,beat:.375,
  draw(F,t,d,info){const {g,W,H,u,tall}=F;F.fill("#000000");
    if(d<0){
      if(t<3.3){const p=part(t,0,3.3),z=mix(1.04,1.14,p);F.shot("piano",{x:tall?.56:.55,y:.5,z});F.gray();F.fill("#05060c",.45+.55*(1-part(t,.1,1.3)));
        for(let i=0;i<4;i++){const q=part(t,.75*i+.35,.75*i+2.1);if(q>0&&q<1)F.on(()=>{g.translate(W*.5,H*.74);g.scale(1,.2);F.ring(0,0,W*.5*out3(q),5*u*(1-q)+1,"#ffffff",.6*(1-q))})}F.dark(.95)}
      else if(t<4.6){const q=out3(part(t,3.6,3.72))*(1-.5*part(t,4.2,4.6)),z=mix(1.05,1.16,part(t,3.3,4.6));F.on(()=>{g.translate(W/2,H/2);g.rotate(-.09);g.scale(z,z);g.translate(-W/2,-H/2);const [x,y]=keys(F,t,q);F.glow(x,y,H*.6*q,"#ffffff",.5*q);const r=part(t,3.62,4.6);if(r>0)F.ring(x,y,H*.7*out3(r),4*u*(1-r),"#ffffff",.8*(1-r))});F.dark(.95,.6)}
      else if(t<6.2){const p=part(t,4.6,6.2),h=H*(tall?.8:.95),x=W*mix(.47,.51,p),y=H*(tall?1.05:1.06);F.fill("#0b0c11");F.glow(W*.52,H*.36,H*.85,"#c9ccda",.6);F.on(()=>{for(let i=0;i<3;i++)F.who("violinist",{x,y,h,col:"#0a0b10"});F.who("violinist",{x,y,h,shade:.93,shadeCol:"#07080d",glow:["#ffffff",part(t,4.7,5.6)]})});F.gray();F.fall(t,30,3,s=>{g.fillStyle="#ffffff";g.beginPath();g.arc(0,0,2.4*s,0,TAU);g.fill()},{speed:-.4,a:.5});F.dark(.9)}
      else if(t<this.hit-HUSH){const p=part(t,6.2,7.5);F.shot("april-sky");F.fill("#15161c",.55);F.shot("kaori",{x:tall?.66:.64,y:tall?.6:.52,z:mix(tall?1.9:2.35,tall?2.05:2.55,p)});F.gray();F.fill("#0a0b10",.38+.2*p);F.dark(.9,.55)}
      else{const p=part(t,7.5,8);F.fill("#000000");F.glow(W*.45,H*.62,30*u+90*u*in3(p),"#fff3c8",.35+.6*p)}
      F.bars(1);F.grain(t,.7);return}
    // The drop: color runs out from the violin until it has the whole screen
    const smile=d>=2.62*1.15&&d<4.5,end=d>=6,z=(tall?1.04:end?1.02:mix(1.16,1.03,out3(part(d,0,3)))),r=1-(1-part(d,.02,2.2))**2;
    if(smile){const p=part(d,3,4.5);F.shot("kaori-smile",{x:.5,y:.4,z:mix(1.12,1.04,p)});F.fill("#fff2d0",.12,"screen")}
    else{F.shot("april-sky",{z:1.15,x:.5+.05*sin(d*.3)});F.on(()=>{g.translate(W*.8,-H*.1);for(let i=0;i<7;i++){const b=1.75+i*.17+.05*sin(d*.5+i*2),l=hypotOf(W,H)*1.3,k=.045+.02*sin(d*.7+i);const v=g.createLinearGradient(0,0,cos(b)*l,sin(b)*l);v.addColorStop(0,"#fffbe0b0");v.addColorStop(1,"#fffbe000");g.fillStyle=v;g.beginPath();g.moveTo(0,0);g.lineTo(cos(b-k)*l,sin(b-k)*l);g.lineTo(cos(b+k)*l,sin(b+k)*l);g.fill()}},{a:.75*part(d,.4,1.6),mode:"screen"});
      F.fall(d,26,40,petal(g),{near:false,wind:.5});const q=F.shot("kaori",{x:tall?.62:.5,y:tall?.5:.42-.02*part(d,0,6),z});
      if(d<2.2&&q){const x=q.X+q.w*(tall?.55:.4),y=q.Y+q.h*.68,R=r*hypotOf(W,H)*1.15;F.gray(1,()=>g.arc(x,y,max(0,R),0,TAU,true));F.on(()=>{g.fillStyle="#0a0b10";g.beginPath();g.rect(-W,-H,W*3,H*3);g.arc(x,y,max(0,R),0,TAU,true);g.fill("evenodd")},{a:.6*(1-r)});for(const [w,c,a] of[[190,"#ffd98a",.55],[70,"#ffc4dc",.6],[14,"#ffffff",.9]])F.halo(x,y,R,w*u,c,a*(1-part(d,1.3,2.1)));F.glow(x,y,H*.7,"#fff2b8",.9*(1-part(d,.1,1.1)))}}
    F.fall(d+3,34,90,petal(g),{near:true,wind:.8,size:1.7,speed:1.2,a:part(d,.1,.8)});F.fall(d,40,300,s=>{g.fillStyle="#fffbe6";g.beginPath();g.arc(0,0,3*s,0,TAU);g.fill()},{speed:-.7,a:.8*part(d,.2,1)});
    if(smile)F.flash("#ffffff",.9*(1-part(d,3.01,3.5)));else if(d>=4.5&&!end)F.flash("#ffffff",.9*(1-part(d,4.5,5)));
    if(d>=4.5&&!end){F.on(()=>{const v=g.createLinearGradient(0,H*.45,0,H);v.addColorStop(0,"#5a1f4a00");v.addColorStop(1,"#3a1236d0");g.fillStyle=v;g.fillRect(0,0,W,H)});F.logo("april-logo",d-4.6,{y:H*.78,hard:false,glow:"#ff8fc0",title:info.title,w:min(W*.88,1050*u)})}
    if(end){F.on(()=>{const v=g.createRadialGradient(tall?W/2:W*.2,H*.08,0,tall?W/2:W*.2,H*.08,W*.55);v.addColorStop(0,"#7a2358c0");v.addColorStop(1,"#7a235800");g.fillStyle=v;g.fillRect(0,0,W,H)});F.logo("april-logo",9,{x:tall?W/2:W*.27,y:H*(tall?.13:.15),w:tall?W*.84:W*.42,hard:false,glow:"#ff8fc0",title:info.title})}
    F.plate(d-6,info,{ink:"#3a0f33"});F.bars(1-out3(part(d,.1,1.2)));F.grain(t,.25)}};
const hypotOf=(a,b)=>Math.hypot(a,b);

export const REVEALS={jujutsu,death,april,bebop,titan,slayer,naruto,girl,doll,mob,spy,hori,kagu,ghoul,sao,bocchi,chain,mai,voice,smoke,dan,fri,ini}; // which show gets which: FILMS in mix.js
// A show's other loved songs: the same film, but its cuts land on the beat of this song, and it has a soundtrack of its own (TUNES in tools/filmscore.py)
const TUNES={d976040302:["silhouette",.3276],d1100592452:["haruka-kanata",.342],a489777848:["ask-dna",.3225],d1581982082:["koi-no-yukue",.428],d3423410251:["ao-to-kirameki",.3464],d3902497081:["daddy",.4344],d2044744337:["karakara",.3154],d4381161651:["mob-99",.3152],d472698952:["guren-no-yumiya",.3316],d1236495642:["boku-no-sensou",.4168],d975905312:["kimi-no-sei",.6896],d3540533651:["iris-out",.444]};
export const tuneOf=(film,song)=>TUNES[song]?{film:Object.assign(Object.create(REVEALS[film]),{beat:TUNES[song][1]}),score:film+"-"+TUNES[song][0]}:{film:REVEALS[film],score:film};
export {film,ready,loaded};
