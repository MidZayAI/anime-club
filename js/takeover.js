// Before its film, a show breaks into the page while the old song still plays, each in its own way. Then it's black and silent until the film starts.
// Everything happens on a copy of the page with a canvas on top. Each frame is worked out from the time alone. Films without one of these get the crash (glitch.js).
// dim: how long all of it takes. black: when nothing is left to see. hush: when the song is gone, and how long it takes to go. song(at, x): what happens to it before that. The sounds are take_* in tools/filmscore.py and use the same times.
import {TEMPO} from "./tempo.js";
import {h} from "./core.js";
import {calm} from "./motion.js";
import {copy,move} from "./glitch.js";
import {HAND,TAU,abs,floor,in3,io,max,min,mix,out3,part,rnd,sin,cos,span,tools} from "./reveal.js";
import {april,dan,ini,voice} from "./takeover2.js";
import {jujutsu,naruto,sao,slayer} from "./takeover3.js";
import {bebop,chain,ghoul,mob} from "./takeover4.js";
import {bocchi,kagu,mai,spy} from "./takeover5.js";
import {doll,girl,hori,smoke} from "./takeover6.js";

// The things on the page: whatever is small enough to be one. x, y: the middle of it
function pieces(root){const W=innerWidth,H=innerHeight,out=[],walk=e=>{for(const c of e.children){if(out.length>=44)return;const r=c.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>H)continue;const s=getComputedStyle(c);if(s.visibility==="hidden"||c.getAttribute("aria-hidden")==="true"&&r.width>W*.6)continue;
    const panel=s.backgroundColor!=="rgba(0, 0, 0, 0)"&&r.height<H*.42&&r.top>H*.12;if(c.children.length&&!panel&&(r.width>W*.62||r.height>H*.62))walk(c);else if(r.height<H*.9){if(s.display==="inline")c.style.display="inline-block";out.push({e:c,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})}}};walk(root);return out}

// ---- Attack on Titan: something enormous walks up to the page. Every step throws everything into the air, and at the last one it all falls down.
export const STOMPS=[0,.85,1.6,2.25,2.8,3.25];
const thump=(t,s)=>t<s?0:Math.exp(-(t-s)*7);
const titan={res:900,dim:6500,black:4.45,hush:[3.27,.5],buzz:[90,760,130,620,170,480,220,330,280,170,700],
  song:(at,{dip,v})=>STOMPS.forEach((s,i)=>{at(s,()=>dip(v*max(0,.45-i*.09),.012));at(s+.16,()=>dip(v*(1-i*.13),.22))}),
  draw(F,t,x){const {g,W,H,u}=F,last=STOMPS[5];let k=0,n=-1;STOMPS.forEach((s,i)=>{k+=thump(t,s)*(.3+i*.16);if(t>=s)n=i});const gone=t-last;
    const j=floor(t*50),a=min(k,1.4)*H*.022;x.page.style.transform=`translate(${span(j,-1,1)*a}px,${span(j+9,-.4,1)*a*1.5}px) rotate(${span(j+4,-.5,.5)*min(k,1.4)*.8}deg) scale(${1+.03*k})`;x.page.style.filter=`brightness(${mix(1,.5,part(t,.6,3.2))}) sepia(${part(t,1.6,3.1)*.75})`;
    x.bits.forEach((p,i)=>{let y=0,r=0;for(let q=0;q<5;q++){const l=span(i*5+q,.26,.4)*(.8+q*.12),f=(t-STOMPS[q])/l;if(f>0&&f<1){y-=4*f*(1-f)*H*span(i*3+q,.012,.05)*(.6+q*.65);r+=sin(f*Math.PI)*span(i*7+q,-.05,.05)*(1+q*.8)}}
      if(gone>0){const v=span(i+80,.25,.6)*H;y+=-v*gone+H*2.3*gone*gone;r+=span(i+60,-2.6,2.6)*gone}move(p,gone>0?span(i+40,-.35,.35)*W*gone:0,y,r)});
    // the ground breaks from below, further with every step
    if(n>1){const X=W*.56,Y=H*1.02,grow=n-1+out3(part(t,STOMPS[n],STOMPS[n]+.14))-1,R=Math.hypot(W,H)*.27*grow;g.lineCap="round";g.lineJoin="round";for(const [w,c] of[[9,"#000000d0"],[2.6,"#ff8a3cc0"]]){g.strokeStyle=c;for(let i=0;i<11;i++){let b=-Math.PI*(i+.5)/11,px=X,py=Y;const L=R*span(i+5,.55,1.25);g.lineWidth=w*u*(1.2-i%3*.25);g.beginPath();g.moveTo(px,py);for(let q=0;q<9;q++){const l=L/9,o=b+(q%2?1:-1)*span(i*13+q,.15,.75);px+=cos(o)*l;py+=sin(o)*l;g.lineTo(px,py);if(q===4||q===6){g.lineTo(px+cos(o+.9)*l*.7,py+sin(o+.9)*l*.7);g.moveTo(px,py)}}g.stroke()}}}
    // dust that every step shakes loose
    STOMPS.forEach((s,q)=>{const d=t-s;if(d<0||d>1.5)return;g.fillStyle="#d8b48c";for(let i=0;i<16+q*9;i++){const z=span(i+q*50,.4,1.5),X=rnd(i*3+q*7)*W,Y=-10+H*(.12*d+1.05*d*d)*z;g.globalAlpha=.75*(1-d/1.5);g.fillRect(X+sin(i+d*3)*6,Y,z*5*u,z*5*u)}g.globalAlpha=1});
    // its shadow comes over the page, and then the steam
    const s=part(t,1.5,3.25);if(s){const v=g.createLinearGradient(0,-H*.4+H*.5*s,0,H*.35+H*.8*s);v.addColorStop(0,"#050102");v.addColorStop(1,"#05010200");F.on(()=>{g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3)},{a:.85*s})}
    const m=part(t,2.1,3.7),veil=part(t,last+.3,last+.75);if(m){F.glow(W*.5,H*1.02,H*(.6+.5*m),"#ff5a1a",.75*m,.6);F.smoke(t,{n:9,col:"#c98a6a",a:m*(.3+.7*veil),y:mix(1.25,.85,m)-.25*veil,size:1.5,speed:3});F.smoke(t+9,{n:8,col:"#3a130b",a:m*(.25+.75*veil),y:mix(1.3,.8,m)-.3*veil,size:1.7,speed:4})}
    if(gone>=0)F.fill("#ffd9a8",.55*(1-part(gone,0,.12)));F.fill("#000000",in3(part(t,last+.4,this.black)))}};

// ---- Death Note: the page goes cold and a hand writes the winner's name on it. The heart beats three more times.
const WRITE=[.35,2.05],B=60/190,BEATS=[3.85-4*B,3.85-2*B,3.85],/* on the beat of the WORLD, 190 a minute: the drop is eight of these after the last one */pulse=(t,s)=>t<s?0:Math.exp(-(t-s)*9)+(t<s+.19?0:.65*Math.exp(-(t-s-.19)*10));
const death={dim:7000,black:4.95,hush:[3.85,.35],buzz:[0,2587,60,130,45,397,60,130,45,397,90,130,60],
  song:(at,{dip,v})=>{at(0,()=>dip(v*.5,.35));at(WRITE[1],()=>dip(.02,.16));BEATS.slice(0,2).forEach((b,i)=>{at(b,()=>dip(v*(.6-i*.25),.015));at(b+.13,()=>dip(.05,.05));at(b+.19,()=>dip(v*(.4-i*.18),.015));at(b+.34,()=>dip(.02,.12))})},
  draw(F,t,x){const {g,W,H,tall}=F,c=io(part(t,0,.9)),b=BEATS.reduce((a,s,i)=>a+pulse(t,s)*(.6+i*.25),0),dead=t>BEATS[2]+B;x.page.style.filter=`grayscale(${c}) brightness(${mix(1,.36,c)*(1+.35*b)}) contrast(${1+.35*c})`;x.page.style.transform=`scale(${1+.035*b+.02*part(t,0,4)})`;x.page.style.opacity=dead?0:1;
    if(!dead){F.on(()=>{g.strokeStyle="#aeb7d0";g.lineWidth=max(1,H*.0016);g.beginPath();for(let y=H*.09;y<H;y+=H*.082){g.moveTo(0,y);g.lineTo(W*c,y)}g.stroke()},{a:.3*c});const v=g.createRadialGradient(W/2,H*.5,H*mix(.7,.12,part(t,.4,3.8)),W/2,H*.5,max(W,H)*mix(1,.62,part(t,.4,3.8)));v.addColorStop(0,"#00000000");v.addColorStop(1,"#000000f4");g.fillStyle=v;g.fillRect(0,0,W,H);if(b>.02)F.fill("#c8001a",min(.34,.3*b),"screen")}else F.fill("#000000");
    // the name: it's the last thing left
    let size=tall?W*.3:min(H*.36,W*.2);g.font=`400 ${size}px ${HAND}`;const w=g.measureText(x.who).width,k=min(1,W*.8/w);size*=k;const full=w*k,X=W/2-full/2,Y=H*.55,p=part(t,...WRITE);if(p>0)F.on(()=>{g.translate(W/2,H/2);g.scale(1+.05*b,1+.05*b);g.rotate(-.05);g.translate(-W/2,-H/2);g.beginPath();g.rect(X-size*.4,Y-size*1.5,size*.4+full*p+(p>=1?size:size*.06*sin(t*50)),size*3);g.clip();g.font=`400 ${size}px ${HAND}`;g.textAlign="left";g.textBaseline="alphabetic";g.lineJoin="round";g.strokeStyle="#000000";g.lineWidth=size*.12;g.strokeText(x.who,X,Y);g.fillStyle=g.strokeStyle=dead?"#d8001c":"#f4f1ea";g.lineWidth=size*.022;g.fillText(x.who,X,Y);g.strokeText(x.who,X,Y)},{a:1-part(t,4.35,this.black)})}};

// ---- Frieren: time runs away. Days and nights pass faster and faster, flowers grow over the page, and everything on it fades.
const DAYS=t=>t*.42+.095*t*t; // how many days have gone by
const fri={res:1200,dim:7700,black:5.6,hush:[3.1,2.3],bend:[.42,4.4],
  song:(at,{dip,v})=>at(.2,()=>dip(v*.8,2)),
  draw(F,t,x){const {g,W,H,u,tall}=F,n=DAYS(t),day=.5+.5*cos(n*TAU),old=io(part(t,.2,4)),dusk=max(0,1-abs(day-.5)*2.6);x.page.style.filter=`grayscale(${old*.95}) sepia(${old*.3}) brightness(${mix(1,mix(.5,1.02,day),part(t,0,.8))})`;x.page.style.transform=`scale(${1+.05*io(part(t,0,5.6))})`;
    x.bits.forEach((p,i)=>{const s=span(i,1.1,3.6),q=io(part(t,s,s+1.3));p.e.style.opacity=1-q;move(p,span(i+9,-.01,.03)*W*q,-H*.05*q,span(i+5,-.05,.05)*q)});
    const L=part(t,0,.8)*(1-part(t,4.4,5.4)),sun=n%1,sx=mix(1.25,-.25,((sun+.5)%1-.0)),sy=.62-.5*sin(((sun+.5)%1)*Math.PI);F.fill("#0b1b4a",.5*(1-day)*L,"multiply");F.fill("#ff9a4a",.2*dusk*L,"screen");F.glow(sx*W,sy*H,H*.75,"#ffe2a8",.75*L);
    if(day<.5)F.on(()=>{g.fillStyle="#ffffff";for(let i=0;i<70;i++){const s=span(i+200,.8,2.4)*u;g.fillRect(((rnd(i*3)-t*.03+1)%1)*W,rnd(i*7)*H*.6,s,s)}},{a:(1-day*2)*.8*L});
    // the flowers
    const fade=1-part(t,4.7,this.black),N=tall?46:96;for(let layer=0;layer<3;layer++)for(let i=layer;i<N;i+=3){const z=.65+layer*.32,X=(i+rnd(i+2))/N*W*1.04-W*.02,b=span(i*3,.5,2.9),q=out3(part(t,b,b+1.9));if(q<=0)continue;const len=H*span(i*5,.16,.4)*z*q*(tall?.8:1),way=sin(t*1.5+X*.006+i*.4)*.13+span(i*11,-.18,.18),tx=X+len*way,ty=H*1.02-len,lit=mix(.45,1,day);
      F.on(()=>{g.strokeStyle=layer?"#2f5a3a":"#1c3a2b";g.lineWidth=3.4*u*z;g.lineCap="round";g.beginPath();g.moveTo(X,H*1.02);g.quadraticCurveTo(X,H*1.02-len*.6,tx,ty);g.stroke();g.fillStyle=layer?"#3a6d45":"#234a34";for(const d of[-1,1]){const lx=mix(X,tx,.4),ly=H*1.02-len*.45;g.beginPath();g.ellipse(lx+d*len*.07,ly,len*.085,len*.022,d*-.6,0,TAU);g.fill()}
        const o=out3(part(t,b+1.05,b+1.9)),s=span(i*13,15,27)*u*z*o;if(o>0){g.translate(tx,ty);g.rotate(way+span(i,-.4,.4));g.fillStyle=["#4f74d8","#6f95f2","#9db9ff"][layer];for(let a=0;a<5;a++){g.rotate(TAU/5);g.beginPath();g.ellipse(0,-s*.62,s*.36,s*.62,0,0,TAU);g.fill()}g.fillStyle="#fff3c4";g.beginPath();g.arc(0,0,s*.22,0,TAU);g.fill()}},{a:fade*(.55+.45*lit)})}
    F.fall(t,tall?22:44,31,(s,i)=>{g.fillStyle=i%3?"#a9c1ff":"#ffffff";g.beginPath();g.ellipse(0,0,8*s,4.4*s,0,0,TAU);g.fill()},{speed:.8,wind:.5,a:part(t,.4,1.6)*(1-part(t,5,this.black))});
    F.on(()=>F.fill("#000000",io(part(t,4.1,5.2))*.94),{mode:"multiply"});F.fill("#000000",part(t,5,this.black))}};

export const TAKES={titan,death,fri,april,ini,dan,voice,jujutsu,naruto,slayer,sao,bebop,chain,ghoul,mob,spy,kagu,bocchi,mai,girl,doll,hori,smoke};
// Every takeover is on the beat of the song that comes after it, and the drop is a few whole beats after its last hit. tools/tempo.py works that out (tempo.js). In here the times are those from the code, and it says when each one really is.
export function timing(k,score=k){const f=TAKES[k],x=TEMPO[score]||TEMPO[k],at=[[0,0],...x.at],go=(t,a,b)=>{if(t<=0)return t;let i=at.length-2;while(i>0&&at[i][a]>t)i--;const p=at[i],q=at[i+1],last=at.at(-1);return t>=last[a]?t-last[a]+last[b]:p[b]+(t-p[a])*(q[b]-p[b])/(q[a]-p[a])},real=t=>go(t,0,1),code=t=>go(t,1,0);
  const black=real(f.black),out=[];let t=0;for(const d of f.buzz||[]){const a=real(t/1000),b=real((t+=d)/1000);out.push(Math.round((b-a)*1000))}
  const die=real(f.hush[0]),gone=real(f.hush[0]+f.hush[1]);return{...x,real,code,black,die,out:gone,buzz:out,next:max(gone+.1,min(black+.05,x.drop-x.rise[0]-.2))}} // next: the next round begins in time for its song to rise, but never before the old one is gone
// since(): seconds since it began, less than 0 when it's still being prepared. who: whose name it is. song: dip, bend and how loud. Returns a way to stop it
export function takeover(k,clock,who,song,time=timing(k)){
  const f=TAKES[k],since=()=>time.code(clock()),ids=[],at=(s,go)=>{const late=clock()-time.real(s);if(late<.4)ids.push(setTimeout(()=>go(max(0,late)),max(0,-late*1000)))};let gone=false,box=null;const stop=()=>{gone=true;ids.forEach(clearTimeout);box?.remove()};
  f.song?.(at,song);if(f.bend)at(0,late=>song.bend(...f.bend,late));if(calm()||since()>f.black)return stop;at(0,()=>f.buzz&&navigator.vibrate?.(time.buzz));
  const page=h("div.tk-pic",{},copy()),c=h("canvas"),g=c.getContext("2d");box=h("div.takeover",{"aria-hidden":"true",inert:true},page,c);document.body.append(box);for(const a of box.getAnimations({subtree:true}))try{a.finish()}catch{a.pause()}
  const W=innerWidth,H=innerHeight,D=min(devicePixelRatio||1,(f.res||1500)/max(W,H),1.6);c.width=W*D;c.height=H*D;const x={page,who:who||"You",bits:f===death||f===jujutsu?[]:pieces(page.firstChild)};f.make?.(x,W,H);
  const frame=()=>{if(gone)return;const t=since();if(t>=f.black+.15)return stop();requestAnimationFrame(frame);box.style.opacity=t<0?.001:1;/* before it starts, one from near the end: so everything it needs is ready */g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.save();f.draw(tools(g,W,H),t<0?f.black*.8:t,x);g.restore()};frame();return stop}
