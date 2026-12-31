// More shows that take over the page before their film. takeover.js says how these work.
import {move} from "./glitch.js";
import {TAU,floor,in3,io,max,min,mix,out3,part,rnd,sin,cos,span} from "./reveal.js";

// ---- Jujutsu Kaisen: nobody is there, and still something cuts the page to pieces. Four slashes, then too many to count.
// All of it is on the beat of KAIKAIKITAN (185 a minute): the drop is eight of these after the last hit
const B=60/185,END=3.85;
export const SLASHES=[9,7,5,4].map(n=>END-n*B),STORM=[END-3*B,END];const GAP=3*B/30;
const LINES=[[.5,.46,-.42],[.44,.55,.95],[.6,.5,2.75],[.5,.6,.08]]; // where each one goes through, and its angle
const side=([x,y,b],X,Y,W,H)=>(X-x*W)*-sin(b)+(Y-y*H)*cos(b);
function split(p,l,W,H){const a=[],b=[];p.forEach((q,i)=>{const n=p[(i+1)%p.length],s=side(l,...q,W,H),e=side(l,...n,W,H);(s>=0?a:b).push(q);if(s*e<0){const k=s/(s-e),m=[mix(q[0],n[0],k),mix(q[1],n[1],k)];a.push(m);b.push(m)}});return[a,b].filter(x=>x.length>2)}
export const jujutsu={dim:6900,black:4.75,hush:[STORM[1],.06],buzz:[0,930,60,590,60,590,60,265,60,265,30,40,30,40,30,40,30,40,30,40,30,40,30,40,30,40,30,40,260],
  // One copy of the page for every piece
  make(x,W,H){let l=[[[0,0],[W,0],[W,H],[0,H]]];for(const c of LINES)l=l.flatMap(p=>split(p,c,W,H));l=l.filter(p=>Math.abs(p.reduce((a,q,i)=>{const n=p[(i+1)%p.length];return a+q[0]*n[1]-n[0]*q[1]},0))>W*H*.006);
    x.all=document.createElement("div");x.all.style.cssText="position:absolute;inset:0";x.page.before(x.all);x.all.append(x.page);x.cuts=l.map((p,i)=>{const e=i?x.page.cloneNode(true):x.page,X=p.reduce((a,q)=>a+q[0],0)/p.length,Y=p.reduce((a,q)=>a+q[1],0)/p.length;if(i)x.page.after(e);return{e,p:`polygon(${p.map(([a,b])=>`${a.toFixed(1)}px ${b.toFixed(1)}px`).join()})`,X,Y,s:LINES.map(c=>side(c,X,Y,W,H)>=0?1:-1)}})},
  song:(at,{dip,v})=>{at(0,()=>dip(v*.6,.7));SLASHES.forEach((s,i)=>{at(s,()=>dip(0,.006));at(s+.13,()=>dip(v*(.62-i*.08),.04))});for(let i=0;i<9;i++){at(STORM[0]+i*B/3,()=>dip(0,.005));at(STORM[0]+i*B/3+.05,()=>dip(v*.4,.01))}},
  draw(F,t,x){const {g,W,H,u}=F,cold=io(part(t,0,.85)),storm=part(t,...STORM),end=t-STORM[1],j=floor(t*45),open=SLASHES.map((s,i)=>t<s?0:out3(part(t,s,s+.16))*(.02+.006*i)+.008*(t-s));
    const grade=`grayscale(${(cold*.8).toFixed(1)}) brightness(${mix(1,.68,cold).toFixed(1)}) contrast(1.2)`;
    if(x.f!==grade)x.all.style.filter=x.f=grade; // on all of them at once: much less work than one each
    x.cuts.forEach((c,i)=>{const first=t<SLASHES[0];if(first&&i){c.e.style.opacity=.001;return}c.e.style.opacity=1;c.e.style.clipPath=first?"none":c.p;let X=0,Y=0,r=0;SLASHES.forEach((s,k)=>{const o=open[k]*H*c.s[k];X+=-sin(LINES[k][2])*o+cos(LINES[k][2])*o*.9;Y+=cos(LINES[k][2])*o+sin(LINES[k][2])*o*.9});
      if(storm){const dx=c.X-W/2,dy=c.Y-H/2;X+=dx*.09*storm+(end<0?span(j+i*7,-1,1)*H*.008:0);Y+=dy*.09*storm+(end<0?span(j+i*7+3,-1,1)*H*.008:0);r=span(i+4,-.05,.05)*storm}
      if(end>0){X+=(c.X-W/2)*end*.9;Y+=H*(.1*end+2.1*end*end)*span(i+12,.7,1.3);r+=span(i+20,-1.3,1.3)*end}
      c.e.style.transformOrigin=`${c.X}px ${c.Y}px`;c.e.style.transform=`translate(${X}px,${Y}px) rotate(${r}rad)`;c.e.style.willChange="transform"});
    // red from below, like it's standing on something else now
    const red=part(t,.3,2.6);F.on(()=>{const v=g.createLinearGradient(0,H,0,H*.2);v.addColorStop(0,"#a3001499");v.addColorStop(1,"#a3001400");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:red*(end>0?1-part(end,.2,.8):1)});
    const slash=(X,Y,b,q,w)=>{if(q<0||q>1)return;const L=Math.hypot(W,H),a=(1-q)**1.5,k=out3(min(1,q*5));F.on(()=>{g.translate(X,Y);g.rotate(b);for(const [h,c,m] of[[w*5,"#ff1f3a",.35],[w,"#ffffff",1]]){g.globalAlpha=a*m;g.fillStyle=c;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo(-L+L*k,-h*(1-q),-L+2*L*k,0);g.quadraticCurveTo(-L+L*k,h*(1-q),-L,0);g.fill()}})};
    SLASHES.forEach((s,i)=>slash(LINES[i][0]*W,LINES[i][1]*H,LINES[i][2],(t-s)/.3,9*u));for(let i=0;i<30;i++)slash(W*span(i+5,.15,.85),H*span(i+9,.15,.85),span(i+2,0,Math.PI),(t-STORM[0]-i*GAP)/.16,6*u);
    const hit=SLASHES.reduce((a,s)=>a+(t<s?0:1-part(t,s,s+.07)),0);if(hit)F.fill("#ffffff",.22*hit);if(end>=0){F.fill("#ffffff",.8*(1-part(end,0,.1)));F.fill("#000000",in3(part(end,.35,.88)))}}};

// ---- Naruto: it was never real. The sky turns red, and everything on the page comes apart into crows.
const LEAVE=i=>1.05+rnd(i+17)*2.1;
function crow(g,s,flap){const w=sin(flap),e=-s*(.1+.42*w),p=-s*(.02+.62*w),q=1-.16*Math.abs(w);g.beginPath();for(const d of[1,-1]){g.moveTo(0,-s*.09);g.quadraticCurveTo(d*s*.22,e-s*.1,d*s*.5*q,e-s*.03);g.quadraticCurveTo(d*s*.85*q,(e+p)/2-s*.07,d*s*1.16*q,p);g.lineTo(d*s*.93*q,p+s*.05);g.lineTo(d*s*1.02*q,p+s*.16);g.lineTo(d*s*.77*q,p+s*.13);g.lineTo(d*s*.8*q,p+s*.27);g.lineTo(d*s*.55*q,mix(e,p,.4)+s*.2);g.quadraticCurveTo(d*s*.3,e*.5+s*.2,0,s*.12);g.closePath()}
  g.moveTo(-s*.09,0);g.quadraticCurveTo(-s*.1,-s*.17,-s*.03,-s*.23);g.lineTo(s*.05,-s*.34);g.lineTo(s*.07,-s*.2);g.quadraticCurveTo(s*.11,0,s*.05,s*.16);g.lineTo(s*.12,s*.4);g.lineTo(0,s*.35);g.lineTo(-s*.12,s*.41);g.lineTo(-s*.05,s*.16);g.closePath();g.fill()}
export const naruto={dim:7300,black:5.15,hush:[4.05,.75],buzz:[0,1050,20,80,20,60,20,60,20,50,20,50,20,40,20,40,20,40,20,30,20,30,20,30,20,20,20,20,20,20,20,20,20,20,600],
  song:(at,{dip,bend,v})=>{at(.5,late=>bend(.52,3.3,late));at(2.4,()=>dip(v*.65,1.4))},
  draw(F,t,x){const {g,W,H,u,tall}=F,red=io(part(t,.05,1.15)),end=part(t,4,this.black-.15),MX=W*(tall?.5:.74),MY=H*(tall?.2:.27),R=min(W,H)*.15;x.page.style.filter=`grayscale(${red}) brightness(${mix(1,.95,red)}) contrast(${1+.3*red})`;x.page.style.transform=`scale(${1+.05*part(t,0,5)}) rotate(${sin(t*.8)*.5*red}deg)`;
    x.bits.forEach((p,i)=>{const s=LEAVE(i),q=t-s;p.e.style.filter=q>-.4?`brightness(${1-part(q,-.4,-.05)})`:"none";p.e.style.opacity=q>.02?0:1});
    F.fill("#c4000e",.42*red);F.on(()=>{const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,"#2a0004");v.addColorStop(.6,"#2a000400");g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3)},{a:red});
    // the moon
    F.glow(MX,MY,R*3.4,"#ff2a1a",.8*red);F.on(()=>{g.fillStyle="#ffe3d2";g.beginPath();g.arc(MX,MY,R*out3(red),0,TAU);g.fill();g.fillStyle="#e0301c";g.globalAlpha*=.55;g.fill()},{a:red});
    g.fillStyle="#070103";
    // every thing becomes a few of them, which first burst out and then all fly the same way
    x.bits.forEach((p,i)=>{const s=LEAVE(i),q=t-s;if(q<0||q>2.6)return;const n=max(3,min(9,floor(p.w*p.h/(W*H)*160)));for(let k=0;k<n;k++){const id=i*11+k,a=span(id,-Math.PI,0),v=span(id+3,.12,.5)*H,X=p.x+span(id+5,-.45,.45)*p.w+cos(a)*v*out3(min(1,q*1.4))+q*q*W*.16*(id%3?1:-1),Y=p.y+span(id+8,-.4,.4)*p.h+sin(a)*v*out3(min(1,q*1.2))-q*q*H*.22,z=(span(id+2,20,58)+q*30)*u*min(1,.35+q*5);g.save();g.translate(X,Y);g.rotate(sin(q*2+id)*.35);g.scale(id%3?1:-1,1);crow(g,z*.8,q*span(id,15,22)+id);g.restore()}});
    // and at the end they're everywhere
    for(let i=0;i<64;i++){const s=3.1+i/64*1.55,q=(t-s)/span(i+9,.55,.85);if(q<0||q>1)continue;const d=i%2?1:-1,z=span(i+4,120,430)*u*(1+1.6*(i/64)**2)*(1+.5*q);g.save();g.translate(W*(d>0?mix(-.3,1.3,q):mix(1.3,-.3,q)),H*(span(i+21,.02,1.05)-.16*sin(q*Math.PI)));g.scale(d,1);g.rotate(span(i+30,.1,.7));crow(g,z*.75,t*13+i);g.restore()}
    F.fall(t,tall?14:22,60,(s,i)=>{g.fillStyle="#0a0204";g.beginPath();g.ellipse(0,0,s*4,s*17,0,0,TAU);g.fill()},{speed:1.7,wind:.2,a:part(t,1.2,2)});F.fill("#000000",end**1.6)}};

// ---- Demon Slayer: the page is only paper, and somebody lit it.
const burnt=document.createElement("canvas");let field=null;
const wave=(x,y)=>{const f=(n,X,Y)=>{const a=floor(X),b=floor(Y),p=X-a,q=Y-b,s=p*p*(3-2*p),r=q*q*(3-2*q),c=(i,j)=>rnd(n+(a+i)*57+(b+j)*131);return mix(mix(c(0,0),c(1,0),s),mix(c(0,1),c(1,1),s),r)};return f(1,x*5,y*5)*.55+f(70,x*12,y*12)*.28+f(300,x*30,y*30)*.17};
function paper(W,H){const w=W>H?200:110,h=Math.round(w*H/W),k=w+"x"+h;if(field?.k===k)return field;const d=new Float32Array(w*h),S=max(W,H);let top=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x/w*W/S,Y=y/h*H/S,e=min(Math.hypot(X,(H/S-Y)*1.1),Math.hypot(W/S-X,Y)*1.15+.1,(H/S-Y)*1.5+.06),v=e+wave(X,Y)*.34;d[y*w+x]=v;top=max(top,v)}burnt.width=w;burnt.height=h;return field={k,w,h,d,top,pic:burnt.getContext("2d").createImageData(w,h)}}
export const slayer={res:1100,dim:7100,black:4.95,hush:[3.7,.9],buzz:[60,300,20,200,20,180,30,160,30,140,40,120,40,100,50,90,60,80,60,70,70,60,80,60,90],
  make(x,W,H){paper(W,H)},
  song:(at,{dip,v})=>{at(.1,()=>dip(v*.8,.5));for(let i=0;i<9;i++){const s=1.4+i*.27;at(s,()=>dip(v*(.32-i*.02),.03));at(s+.05+i*.007,()=>dip(v*(.74-i*.06),.05))}},
  draw(F,t,x){const {g,W,H,u,tall}=F,b=paper(W,H),p=mix(.07,b.top+.02,part(t,.1,4.45)**1.3),q=b.pic.data;x.page.style.filter=`sepia(${.75*part(t,.2,2.6)}) brightness(${mix(1,.72,part(t,.2,2.4))+.05*sin(t*23)*sin(t*9)}) contrast(1.08)`;x.page.style.transform=`scale(${1-.02*part(t,.5,4)})`;
    x.bits.forEach((c,i)=>{const X=min(b.w-1,max(0,floor(c.x/W*b.w))),Y=min(b.h-1,max(0,floor(c.y/H*b.h))),k=part(p-b.d[Y*b.w+X],-.16,.02);move(c,0,-k*H*.02,span(i+2,-.09,.09)*k)});
    for(let i=0,n=b.d.length;i<n;i++){const d=b.d[i]-p,o=i*4;if(d<0){const e=max(0,1+d/.035);q[o]=255*e*e;q[o+1]=70*e*e*e;q[o+2]=6*e;q[o+3]=255}else if(d<.014){q[o]=255;q[o+1]=mix(236,150,d/.014);q[o+2]=mix(170,30,d/.014);q[o+3]=255}else if(d<.03){const e=(d-.014)/.016;q[o]=mix(255,60,e);q[o+1]=mix(150,16,e);q[o+2]=mix(30,4,e);q[o+3]=mix(255,235,e)}else if(d<.13){const e=(d-.03)/.1;q[o]=mix(60,46,e);q[o+1]=mix(16,20,e);q[o+2]=4;q[o+3]=235*(1-e)**1.4}else q[o+3]=0}
    const c=burnt.getContext("2d");c.putImageData(b.pic,0,0);g.imageSmoothingQuality="high";g.drawImage(burnt,0,0,W,H);
    // flames that stand on the edge, and what the heat carries away
    const live=min(1,t*3)*(1-part(t,3.9,4.6));let n=0;for(let i=0;i<420&&n<(tall?34:56);i++){const X=floor(rnd(i*3+1)*b.w),Y=floor(rnd(i*7+2)*b.h),d=b.d[Y*b.w+X]-p;if(d<-.05||d>.02)continue;n++;const s=H*span(i,.035,.085)*(.7+.3*sin(t*span(i,9,17)+i)),a=X/b.w*W,e=Y/b.h*H;F.on(()=>{const w=s*.55,k=sin(t*7+i)*w*.9;for(const [m,z,f] of[["#ff4a08",1,.32],["#ff9a24",.7,.4],["#ffe08a",.4,.5]]){g.globalAlpha=f*live;g.fillStyle=m;g.beginPath();g.moveTo(a-w*z,e);g.bezierCurveTo(a-w*z*1.1,e-s*z*.7,a+k*z*.2-w*z*.3,e-s*z*.7,a+k*z,e-s*z*1.5);g.bezierCurveTo(a+k*z*.6+w*z*.3,e-s*z*.8,a+w*z*1.2,e-s*z*.6,a+w*z,e);g.quadraticCurveTo(a,e+w*z*.8,a-w*z,e);g.fill()}},{mode:"lighter"});F.glow(a,e,s*1.6,"#ff6a14",.2*live)}
    F.on(()=>{for(let i=0;i<(tall?60:110);i++){const z=span(i+3,.5,1.5),k=(rnd(i)+t*.32*z)%1,X=(rnd(i*5)+.05*sin(t*2*z+i))*W,Y=H*(1.08-1.2*k),s=span(i+8,1.6,5)*u*z*(1-k*.5);g.fillStyle=i%3?"#ff8a2a":"#ffd98a";g.globalAlpha=part(t,.3,1.5)*(1-part(t,4.3,4.9))*(1-k)*.95;g.fillRect(X,Y,s,s)}},{mode:"lighter"});
    F.fill("#000000",part(t,4.35,this.black))}};

// ---- Sword Art Online: the winner's health runs out. Then everything turns to blue glass and breaks.
export const HURT=[.55,1.2,1.75,2.2,2.6],BREAK=3.05;
const LEFT=[1,.79,.52,.3,.12,0],shard=i=>BREAK+rnd(i+6)*.2;
export const sao={dim:6800,black:4.75,hush:[HURT[4],.04],buzz:[0,550,60,590,60,490,70,380,80,320,120,330,300],
  song:(at,{dip,v})=>HURT.slice(0,4).forEach((s,i)=>{at(s,()=>dip(v*.12,.006));at(s+.12,()=>dip(v*(.92-i*.13),.16))}),
  draw(F,t,x){const {g,W,H,u,tall}=F,n=HURT.filter(s=>t>=s).length,last=n?HURT[n-1]:-9,hit=n?1-part(t,last,last+.3):0,j=floor(t*50),dead=t>=HURT[4],blue=io(part(t,HURT[4]+.05,BREAK-.05)),hp=mix(LEFT[max(0,n-1)],LEFT[n],out3(part(t,last,last+.28))),low=hp<.3&&!dead;
    x.page.style.transform=dead?"none":`translate(${span(j,-1,1)*hit*H*.012}px,${span(j+4,-1,1)*hit*H*.012}px)`;x.page.style.filter=dead?`grayscale(${blue}) brightness(${mix(.8,.95,blue)}) contrast(1.1)`:`brightness(${mix(1,.72,n/5)}) saturate(${1-.12*n})`;
    x.bits.forEach((p,i)=>{p.e.style.opacity=t>=shard(i)?0:1;if(dead)move(p,0,-H*.012*part(t,HURT[4],BREAK),0)});const gone=part(t,BREAK+.05,BREAK+.5);F.fill("#0a4fb8",.5*blue*(1-gone));F.fill("#01060f",gone);
    if(hit&&!dead)F.on(()=>{const v=g.createRadialGradient(W/2,H/2,min(W,H)*.25,W/2,H/2,max(W,H)*.65);v.addColorStop(0,"#ff000000");v.addColorStop(1,"#ff1030");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:.55*hit});if(low)F.on(()=>{const v=g.createRadialGradient(W/2,H/2,min(W,H)*.35,W/2,H/2,max(W,H)*.68);v.addColorStop(0,"#ff000000");v.addColorStop(1,"#d0001c");g.fillStyle=v;g.fillRect(0,0,W,H)},{a:.35+.25*sin(t*18)});
    // glass
    x.bits.forEach((p,i)=>{const s=shard(i),q=t-s,m=max(5,min(70,floor(p.w*p.h/(W*H)*620)));if(t>BREAK-.3&&q<0){F.on(()=>{g.strokeStyle="#9fe8ff";g.lineWidth=2*u;g.strokeRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);g.fillStyle="#58c8ff33";g.fillRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h)},{a:part(t,BREAK-.3,BREAK),mode:"lighter"});return}if(q<0||q>1.5)return;
      F.on(()=>{for(let k=0;k<m;k++){const id=i*23+k,a=span(id,0,TAU),v=span(id+1,.03,.42)*H*out3(min(1,q)),X=p.x+span(id+2,-.5,.5)*p.w+cos(a)*v,Y=p.y+span(id+3,-.5,.5)*p.h+sin(a)*v-q*q*H*.2,z=span(id+4,10,52)*u*(1-q/1.7),r=q*span(id+5,-6,6)+id;g.globalAlpha=(1-q/1.5)*span(id+6,.45,1);g.fillStyle=["#2e9bff","#7fdcff","#d9f7ff"][id%3];g.beginPath();for(let e=0;e<3;e++)g[e?"lineTo":"moveTo"](X+cos(r+e*2.1)*z*(e%2?1:.7),Y+sin(r+e*2.1)*z*abs2(cos(q*7+id)));g.fill()}},{mode:"lighter"})});
    const w=t-BREAK;if(w>=0){F.fill("#d9f7ff",.75*(1-part(w,0,.14)));F.ring(W/2,H/2,out3(part(w,0,.8))*max(W,H)*.8,16*u*(1-part(w,0,.8)),"#7fdcff",1-part(w,0,.8))}
    // the bar
    const on=out3(part(t,.1,.45))*(1-part(t,BREAK,BREAK+.06));if(on){const bw=tall?W*.86:W*.5,bh=30*u*(tall?1.5:1),X=(W-bw)/2,Y=H*(tall?.44:.45)+(1-on)*H*.05,c=hp>.5?"#7ee04a":hp>.25?"#ffc928":"#ff2d3f",sh=hit*span(j+8,-1,1)*10*u;F.on(()=>{g.translate(sh,-sh);g.fillStyle="#04101ce6";g.beginPath();g.roundRect(X-18*u,Y-64*u,bw+36*u,bh+92*u,10*u);g.fill();g.strokeStyle="#9fd4f088";g.lineWidth=2*u;g.stroke();g.fillStyle="#ffffff22";g.fillRect(X,Y,bw,bh);g.fillStyle="#ffffff";g.fillRect(X,Y,bw*LEFT[max(0,n-1)]*(1-part(t,last+.1,last+.4))+bw*hp*part(t,last+.1,last+.4),bh);g.fillStyle=c;g.fillRect(X,Y,bw*hp,bh)},{a:on});F.text(x.who,X+sh,Y-32*u,34*u*(tall?1.25:1),{align:"left",a:on,fit:bw*.6});F.text(`${Math.round(hp*14500)} / 14500`,X+bw+sh,Y-32*u,26*u*(tall?1.2:1),{align:"right",a:on,col:hp<.3?"#ff6a78":"#d9ecf7",track:"0em",fit:bw*.38})}
    F.fill("#000000",part(t,BREAK+1.05,this.black))}};
const abs2=v=>.25+.75*Math.abs(v);
