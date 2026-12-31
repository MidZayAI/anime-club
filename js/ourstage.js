// The stages that come from your own ratings (q.r, introOf in bonus.js): one point short, group anthem, only one fan, ours not theirs, exact same score, splits the room, banned.
// Like the six moods in bigstage.js, everything is worked out from the time alone. d: seconds since the song hit. b: from beat to beat. x.votes: [{n: name, v: score, c: their color, on: text on it}].
// pre: it already moves before the song hits, for that many seconds (ENTER in mix.js). The others come after the build-up.
import {BODY,HEAD,PI,TAU,abs,clamp,cos,floor,hypot,io,max,min,mix,out3,out5,part,rnd,sin,span} from "./reveal.js";
import {canvas,fits,frac,has,mixHex,once,put,soft} from "./bigstage.js";

export const PRE={same:1.5,split:.9,banned:1.4};
// The moments that wait for the beat, in seconds after the drop. Sounds and pictures both use them
const step=b=>b<.42?b*2:b; // from one 10 to the next
export const shortAt=(b,n)=>n*step(b);
export const fuseAt=b=>(b<.42?4:b<.75?3:2)*b;
export const fillAt=b=>(b<.42?6:b<.62?4:3)*b;
/* The sounds that belong to those moments: [seconds after the drop, name, loudness, speed, side] */
export const cuesOf=(k,b,n)=>k==="short"?[...Array.from({length:n},(_,i)=>[i*step(b),"n-ten",.62,1+i*.09,n>1?-.5+i/(n-1):0]),[shortAt(b,n),"n-crack",.8,1,.4]]:k==="anthem"?[[fuseAt(b),"n-fuse",.8,1,0]]:k==="ours"?[[fillAt(b),"n-fill",.85,1,0]]:[];

// The words under every one of them: what the ratings say, and then the song
function foot(F,x,p,head,{col="#ffffff",dark=.92,from=.56}={}){if(p<=0)return;const{g,W,H,u,tall}=F,w=W*(tall?.92:.8);
  F.on(()=>{const v=g.createLinearGradient(0,H*from,0,H*(tall?.74:.8));v.addColorStop(0,"#05030a00");v.addColorStop(1,"#05030a");g.fillStyle=v;g.fillRect(-W,H*from,W*3,H)},{a:dark*p});
  const s=fits(g,head,(tall?92:84)*u,w),e=out5(p),y=H*(tall?.7:.745);F.text(head,W/2,y+(1-e)*30*u,s,{col,a:p});
  const q=clamp(p*1.6-.6);F.text(x.song,W/2,y+(tall?92:82)*u,(tall?58:50)*u,{fit:w,a:q});F.text(`${x.by}   ·   ${x.show}`,W/2,y+(tall?150:132)*u,(tall?36:28)*u,{font:BODY,weight:700,track:"0em",fit:w,col:"#ffffffc8",a:q})}
// A big number or word, painted once, so it can be broken
const glyph=(s,size,col)=>once(`glyph${s}${Math.round(size)}${col}`,()=>{const c=canvas(size*(.4+s.length*.86),size*1.25),g=c.getContext("2d");g.font=`800 ${size}px ${HEAD}`;g.letterSpacing="-0.06em";g.textAlign="center";g.textBaseline="middle";g.fillStyle=col;g.fillText(s,c.width/2,c.height/2);return c});
// Something falls to pieces around the point where it was hit. t: seconds since then
function shatter(F,c,x,y,t,seed){const{g,u,H}=F,w=c.width,h=c.height,n=13,R=hypot(w,h),px=w*.58,py=h*.42,at=i=>(i+.7*(rnd(seed+i%n)-.5))/n*TAU,mid=i=>R*span(seed+i%n+50,.13,.3);
  for(let i=0;i<n;i++)for(const far of[0,1]){const a=at(i),b=at(i+1)+(i===n-1?TAU*0:0),A=i===n-1?at(0)+TAU:b,m0=mid(i),m1=mid(i+1),pts=far?[[a,m0],[a,R],[A,R],[A,m1]]:[[0,0],[a,m0],[A,m1]],m=(a+A)/2,r=far?R*.36:R*.12,v=(far?260:520)*span(seed+i*3+far,.6,1.5)*u,dx=cos(m)*v*t,dy=sin(m)*v*t-120*u*t+1500*u*t*t*.5,q=clamp(1.5-t*1.2);if(q<=0||y+dy>H*1.4)continue;
    F.on(()=>{const ox=px+cos(m)*r,oy=py+sin(m)*r;g.translate(x-w/2+ox+dx,y-h/2+oy+dy);g.rotate(t*span(seed+i*7+far,-5,5));g.translate(-ox,-oy);g.beginPath();pts.forEach(([k,l],j)=>g[j?"lineTo":"moveTo"](px+cos(k)*l,py+sin(k)*l));g.closePath();g.clip();g.drawImage(c,0,0)},{a:q})}}
// Cracks that stay, out of one point. p: how far they've run
function cracks(F,x,y,R,seed,p,col="#ffffff",w=3){const{g,u}=F;g.save();g.strokeStyle=col;g.lineJoin="bevel";for(let i=0;i<9;i++){let a=(i+rnd(seed+i)*.7)/9*TAU,X=x,Y=y;const L=R*span(seed+i*3,.5,1.1)*p;g.lineWidth=w*u*span(seed+i,.5,1.3);g.beginPath();g.moveTo(X,Y);for(let j=0;j<6;j++){a+=(rnd(seed+i*11+j)-.5)*.75;X+=cos(a)*L/6;Y+=sin(a)*L/6;g.lineTo(X,Y);if(j===2||j===4){const q=a+(j===2?.8:-.8);g.moveTo(X,Y);g.lineTo(X+cos(q)*L*.17,Y+sin(q)*L*.17);g.moveTo(X,Y)}}g.stroke()}g.restore()}
const cover_=(F,x,o)=>put(F.g,has(x.wide)&&!F.tall?x.wide:x.cover,0,0,F.W,F.H,o);
const back=(F,x,a,n=28)=>{F.fill("#06040c");F.on(()=>{const p=soft(has(x.wide)&&!F.tall?x.wide:x.cover,n);if(p)put(F.g,p,-30,-30,F.W+60,F.H+60)},{a})};
const spark=(F,x,y,d,n,seed,cols,R)=>{const{g,u}=F;F.on(()=>{g.lineCap="round";for(let i=0;i<n;i++){const l=span(seed+i,.35,.9),t=d/l;if(t<0||t>1)continue;const a=rnd(seed+i*3)*TAU,r=R*span(seed+i*5,.4,1.2),e=out3(t)*r,s=out3(max(0,t-.09))*r;g.strokeStyle=cols[i%cols.length];g.globalAlpha=1-t;g.lineWidth=3.4*u*(1-t)+.5;g.beginPath();g.moveTo(x+cos(a)*s,y+sin(a)*s+260*u*t*t);g.lineTo(x+cos(a)*e,y+sin(a)*e+260*u*t*t);g.stroke()}},{mode:"lighter"})};

export const OURS={
  // A wall for everyone. The 10s come on one by one, and the last one breaks into a 9
  short:{draw(F,d,x){const{g,W,H,u,tall}=F,v=x.votes,n=v.length,s=step(x.b),T=shortAt(x.b,n),hit=d-T,k=x.kick(d),L=(tall?H*.62:W)/n,lean=tall?0:H*.1;
    let q=0;for(let i=0;i<n;i++)q=max(q,d>=i*s?Math.exp(-8*(d-i*s)):0);F.shake(x.calmer(12*q+(hit>0?34*Math.exp(-5*hit):0)),d);F.fill("#05030a");
    v.forEach((p,i)=>{const t=d-i*s,last=i===n-1,on=t<0?0:1,pop=t<0?1:1+1.5*Math.exp(-22*t),cx=tall?W/2:(i+.5)*L,cy=tall?(i+.5)*L:H*.33,size=min(tall?L*.72:H*.46,tall?W*.5:L*.56),dead=last?part(hit,0,.12):0;
      g.save();g.beginPath();if(tall)g.rect(-W,i*L+(i?3*u:-H),W*3,L-(i?3*u:-H));else{const a=i?i*L+4*u:-W,b=last?W*2:(i+1)*L-4*u;g.moveTo(a+lean,-H);g.lineTo(b+lean,-H);g.lineTo(b+lean,0);g.lineTo(b-lean,H);g.lineTo(b-lean,H*2);g.lineTo(a-lean,H*2);g.lineTo(a-lean,H);g.lineTo(a+lean,0)}g.clip();
      const c=dead?mixHex(p.c,"#23222b",.86*dead):p.c;g.fillStyle=on?c:mixHex("#08060d",p.c,.1);g.fillRect(-W,-H,W*3,H*3);
      if(on){const X=tall?0:i*L-lean,w=tall?W:L+2*lean,Y=tall?i*L:0,h=tall?L:H;F.on(()=>put(g,x.cover,X,Y,w,h,{fx:.3+.4*(n>1?i/(n-1):.5),fy:.3,z:1.12+.02*min(d,6)}),{a:.5,mode:"luminosity"});F.on(()=>{const v=g.createLinearGradient(0,Y,0,Y+h);v.addColorStop(0,"#00000000");v.addColorStop(1,"#000000b0");g.fillStyle=v;g.fillRect(X-W,Y,w+2*W,h)});F.glow(cx,cy,size*1.15,dead?"#8f93a8":"#ffffff",(last&&dead?.16:.24+.22*k+.7*Math.exp(-7*t)));F.fill("#ffffff",.85*Math.exp(-13*t))}
      if(last&&hit>0){cracks(F,cx+size*.12,cy-size*.08,max(L,H*.6),7,out5(part(hit,0,.16)),"#ffffffa0",2.6);F.on(()=>{const z=mix(1.16,1,out5(part(hit,0,.5)));g.translate(cx,cy);g.scale(z,z);g.drawImage(...(c=>[c,-c.width/2,-c.height/2])(glyph("9",size,"#ffffff")))},{a:part(hit,0,.05)})}
      else if(on)F.on(()=>{const shiver=last&&hit>-.25?sin(d*95)*5*u*part(hit,-.25,0):0;g.translate(cx+shiver,cy);g.scale(pop,pop);const c=glyph("10",size,"#ffffff");g.drawImage(c,-c.width/2,-c.height/2)},{a:part(t,0,.05)});
      F.text(p.n,cx,cy+size*(tall?.52:.62),(tall?40:46)*u,{fit:(tall?W:L)*.7,a:on?part(t,.08,.3):.35,col:on?"#ffffff":p.c});g.restore();
      if(last&&hit>0)shatter(F,glyph("10",size,"#ffffff"),cx,cy,hit,11);
      if(last&&hit>0)spark(F,cx+size*.12,cy-size*.08,hit,46,90,["#ffffff",p.c,"#cfd6ff"],H*.55)});
    F.flash("#ffffff",.75*Math.exp(-11*d)+(hit>0?.7*Math.exp(-12*hit):0));foot(F,x,part(hit,.45,1),"One point short",{from:tall?.5:.5})}},

  // Everyone's light comes from another side. They push against each other, and become one
  anthem:{draw(F,d,x){const{g,W,H,u,tall}=F,v=x.votes,T=fuseAt(x.b),t=d-T,k=x.kick(d),cx=W/2,cy=H*(tall?.32:.315),n=v.length,from=[[-.03,.12],[1.03,.12],[.5,-.06],[.02,.62],[.98,.62]].slice(0,5),at=i=>n===2?[[-.03,.33],[1.03,.33]][i]:from[i%5];
    F.shake(x.calmer(t<0?9*(.4+part(d,0,T))+14*Math.exp(-6*d):30*Math.exp(-5*t)),d);const ch=tall?H*.4:H*.455,cw=ch*.7;
    if(t<0){back(F,x,.12);v.forEach((p,i)=>{const[X0,Y0]=at(i),X=X0*W,Y=Y0*H,e=out5(part(d,0,.16)),a=Math.atan2(cy-Y,cx-X),l=hypot(cx-X,cy-Y)*e,wob=1+.16*sin(d*41+i*2)+.35*k,w=(46+60*part(d,0,T))*u*wob;
        F.on(()=>{g.translate(X,Y);g.rotate(a);for(const[z,c,q]of[[3.4,p.c,.28],[1.7,p.c,.75],[.6,"#ffffff",.95]]){g.globalAlpha=q;const v=g.createLinearGradient(0,-w*z/2,0,w*z/2);v.addColorStop(0,c+"00");v.addColorStop(.5,c);v.addColorStop(1,c+"00");g.fillStyle=v;g.fillRect(0,-w*z/2,l,w*z)}
          g.globalAlpha=.7;g.fillStyle="#ffffff";for(let j=0;j<14;j++){const q=frac(rnd(i*20+j)+d*span(j,1.6,3));g.fillRect(l*q,(rnd(j*3+i)-.5)*w*1.7,70*u*span(j,.5,1.4),2.6*u)}},{mode:"lighter"});
        F.glow(X+cos(a)*20*u,Y+sin(a)*20*u,300*u,p.c,.8)});
      const r=(90+150*part(d,.1,T)+26*k)*u;F.glow(cx,cy,r*2.6,"#ffffff",.75*part(d,.06,.2));v.forEach((p,i)=>{const a=d*5+i/n*TAU;F.glow(cx+cos(a)*r*.6,cy+sin(a)*r*.6,r*1.7,p.c,.75*part(d,.06,.2))});F.glow(cx,cy,r*.9,"#ffffff",part(d,.06,.2));for(let i=0;i<4;i++)spark(F,cx,cy,frac(d*1.9+i/4)*.6,14,i*40+floor(d*1.9+i/4)*17,[...v.map(p=>p.c),"#ffffff"],H*.5);
      v.forEach((p,i)=>{const[X0,Y0]=at(i),q=part(d,.1+i*.06,.35+i*.06),side=X0<.3?-1:X0>.7?1:0,X=side?side<0?W*.05:W*.95:cx,Y=side?(Y0*H+(tall?64:86)*u):H*.05;F.on(()=>{F.text(`${p.n}  ${p.v}`,X,Y+(side?(tall?40:50)*u:0),(tall?44:50)*u,{align:side<0?"left":side?"right":"center",fit:W*.42,edge:"#05030a"})},{a:q})})}
    else{back(F,x,.7);F.fill("#05030a",.25);F.on(()=>{g.translate(cx,cy);g.rotate(d*.07);g.translate(-cx,-cy);F.rays(cx,cy,tall?22:34,5,{from:.02,to:1.3,w:.045,col:"#fff4d6",a:.17+.2*k})},{});F.glow(cx,cy,ch*(1.35+.12*k),"#fff1c4",.75);
      // the colors run around it as one ring
      const R=hypot(cw,ch)/2+(26+12*k)*u;F.on(()=>{const N=72;g.lineWidth=15*u*(1+.4*k);for(let i=0;i<N;i++){const f=frac(i/N+d*.12)*n,j=floor(f),c=mixHex(v[j].c,v[(j+1)%n].c,io(f-j));g.strokeStyle=c;g.beginPath();g.arc(cx,cy,R,i/N*TAU,(i+1.15)/N*TAU);g.stroke()}},{a:part(t,0,.2)});F.halo(cx,cy,R,46*u,"#ffffff",.32+.2*k);
      v.forEach((p,i)=>{const q=part(t,i*.07,.9+i*.07);if(q<1)F.ring(cx,cy,out3(q)*W*.75,(34-28*q)*u,p.c,1-q)});
      const z=mix(1.35,1,out5(part(t,0,.5)))*(1+.018*k);F.on(()=>{g.translate(cx,cy);g.scale(z,z);g.shadowColor="#000000a0";g.shadowBlur=40*u;g.fillStyle="#ffffff";g.beginPath();g.roundRect(-cw/2-7*u,-ch/2-7*u,cw+14*u,ch+14*u,16*u);g.fill();g.shadowColor="transparent";g.beginPath();g.roundRect(-cw/2,-ch/2,cw,ch,11*u);g.clip();put(g,x.cover,-cw/2,-ch/2,cw,ch)});
      spark(F,cx,cy,t,90,300,[...v.map(p=>p.c),"#ffffff"],H*.95);F.flash("#fffaf0",Math.exp(-6*t));foot(F,x,part(t,.4,.95),"Group anthem")}
    F.flash("#ffffff",.8*Math.exp(-10*d))}},

  // A cinema. The others get up and leave, and one person stays
  fan:{draw(F,d,x){const{g,W,H,u,tall}=F,p=x.votes[0],c=p.c,k=x.kick(d,2),on=d<.07?d/.07:d<.16?.3:1,cx=W/2,sw=tall?W*.88:min(W*.48,H*.82),sh=sw*(tall?.58:.5),cy=tall?H*.205:H*.045+sh/2,full=io(part(d,2.8,4.6)),others=x.votes.slice(1),names=H*(tall?.375:.5);
    F.fill(mixHex("#040308",c,.07));F.glow(cx,cy,sw*(1.05+.06*k),c,.6*on);const z=1.03+.012*d,img=has(x.wide)?x.wide:x.cover;
    F.on(()=>{g.beginPath();g.roundRect(cx-sw/2,cy-sh/2,sw,sh,6*u);g.clip();g.fillStyle="#000000";g.fillRect(cx-sw/2,cy-sh/2,sw,sh);F.on(()=>put(g,img,cx-sw/2,cy-sh/2,sw,sh,{z,fy:.35}),{a:on});F.on(()=>{g.fillStyle=c;g.fillRect(cx-sw/2,cy-sh/2,sw,sh)},{a:(1-full)*.95,mode:"color"});F.on(()=>{g.fillStyle=c;g.fillRect(cx-sw/2,cy-sh/2,sw,sh)},{a:(1-full)*.3,mode:"multiply"})});
    // the light of the screen on the floor, and on every empty seat
    const fy=cy+sh/2;F.on(()=>{const v=g.createLinearGradient(0,fy,0,H*.74);v.addColorStop(0,c+"66");v.addColorStop(1,c+"00");g.fillStyle=v;g.beginPath();g.moveTo(cx-sw/2,fy);g.lineTo(cx+sw/2,fy);g.lineTo(cx+sw*.95,H*.74);g.lineTo(cx-sw*.95,H*.74);g.fill()},{a:(.7+.3*k)*on,mode:"lighter"});
    const rows=tall?[[.415,40],[.468,54],[.53,72]]:[[.545,40],[.6,54],[.67,72]],dark=mixHex("#07060b",c,.05),rim=mixHex("#1b1922",c,.55);
    // side: which way someone goes. From the seat next to the fan to the exit
    const side=i=>(i%2?1:-1),gone=i=>side(i)*mix(.66+.16*floor(i/2),1.02,io(part(d,1.15+i*.12,2.9+i*.12)));
    rows.forEach(([Y,s0],j)=>{const s=s0*u,w=s*1.22,m=Math.ceil(W/w/2)+1;for(let i=-m;i<=m;i++){const X=cx+i*w,y=Y*H,near=1-min(1,abs(X-cx)/(sw*.9));if(j===1&&i===0){
          F.glow(X,y-s*.5,s*(3+.35*k),c,.75*on);g.save();g.fillStyle="#020104";g.beginPath();g.arc(X,y-s*.62,s*.36,0,TAU);g.fill();g.beginPath();g.roundRect(X-s*.66,y-s*.24,s*1.32,s*1.5,s*.45);g.fill();g.strokeStyle=mixHex(c,"#ffffff",.35);g.lineWidth=3*u;g.globalAlpha=on;g.beginPath();g.arc(X,y-s*.62,s*.36,PI*1.08,PI*1.92);g.stroke();g.beginPath();g.arc(X-s*.21,y+s*.21,s*.45,PI,PI*1.45);g.moveTo(X+s*.45,y-s*.22);g.arc(X+s*.21,y+s*.21,s*.45,PI*1.58,PI*2);g.stroke();
          const a=.32*sin(PI*d/x.b),hx=X+s*.78,hy=y-s*.35;g.strokeStyle="#020104";g.lineWidth=s*.24;g.lineCap="round";g.beginPath();g.moveTo(X+s*.52,y+s*.15);g.lineTo(hx,hy);g.stroke();g.translate(hx,hy);g.rotate(a);g.strokeStyle=c;g.lineWidth=s*.2;g.beginPath();g.moveTo(0,-s*.1);g.lineTo(0,-s*.95);g.stroke();g.strokeStyle="#ffffff";g.lineWidth=s*.09;g.stroke();g.restore();F.glow(hx+sin(a)*s*.55,hy-s*.55,s*1.3,c,.9*on);continue}
        g.fillStyle=dark;g.beginPath();g.roundRect(X-w*.44,y-s*.16,w*.88,s*1.5,s*.2);g.fill();g.strokeStyle=rim;g.globalAlpha=(.15+.85*near)*on;g.lineWidth=2.2*u;g.beginPath();g.moveTo(X-w*.44,y+s*.12);g.arcTo(X-w*.44,y-s*.16,X-w*.2,y-s*.16,s*.2);g.lineTo(X+w*.24,y-s*.16);g.arcTo(X+w*.44,y-s*.16,X+w*.44,y+s*.12,s*.2);g.stroke();g.globalAlpha=1}
      if(j===1)others.forEach((o,i)=>{const X=cx+gone(i)*W*(tall?.42:.4),up=out3(part(d,.85+i*.12,1.25+i*.12)),walk=part(d,1.15+i*.12,2.9+i*.12),go=walk>0&&walk<1?abs(sin(d*9+i)):0,y=Y*H-up*s*.75-go*s*.1;F.on(()=>{g.fillStyle="#060509";g.beginPath();g.arc(X,y-s*.62,s*.36,0,TAU);g.fill();g.beginPath();g.roundRect(X-s*(.66-.12*up),y-s*.24,s*(1.32-.24*up),s*(1.5+.8*up),s*.45);g.fill();g.strokeStyle="#a9a7b5";g.lineWidth=2.6*u;g.beginPath();g.arc(X,y-s*.62,s*.36,PI*1.08,PI*1.92);g.stroke();const w=s*(.66-.12*up);g.beginPath();g.arc(X-w+s*.45,y+s*.21,s*.45,PI,PI*1.42);g.stroke();g.beginPath();g.arc(X+w-s*.45,y+s*.21,s*.45,PI*1.58,PI*2);g.stroke()},{a:on*(1-part(d,2.7+i*.12,3.1+i*.12))})})});
    // what everyone gave it. The others' scores go with them, and stay by the exits
    others.forEach((o,i)=>{const X=cx+gone(i)*W*(tall?.33:.36);F.on(()=>{F.text(`${o.n}  ${o.v}`,X,names,(tall?38:36)*u,{col:"#b9b7c4",edge:"#05030a",fit:W*(tall?.3:.24)})},{a:part(d,.25,.5)*(1-.35*part(d,2.6,3.2))})});
    F.on(()=>{const q=1+.5*Math.exp(-9*max(0,d-.15));g.translate(cx,names);g.scale(q,q);F.text(tall?String(p.v):`${p.n}  ${p.v}`,0,0,(tall?64:58)*u,{col:mixHex(c,"#ffffff",.25),edge:"#05030a"})},{a:part(d,.15,.25)});
    // dust in the light
    F.on(()=>{g.fillStyle="#ffffff";for(let i=0;i<34;i++){const X=cx+(rnd(i)-.5)*sw*1.3+sin(d*.5+i)*14*u,Y=mix(fy,H*.66,frac(rnd(i*3)-d*.03));g.globalAlpha=.4*rnd(i*7)*(.5+.5*sin(d*1.3+i));g.beginPath();g.arc(X,Y,span(i,.8,2.4)*u,0,TAU);g.fill()}},{mode:"lighter"});
    F.flash(mixHex(c,"#ffffff",.5),.9*Math.exp(-9*d));foot(F,x,part(d,2,2.6),`${p.n} is the only fan`,{from:tall?.55:.62,dark:.96})}},

  // A place full of pale lights. Everybody else's go out, yours stay, and then they fill all of it
  ours:{draw(F,d,x){const{g,W,H,u,tall}=F,v=x.votes,n=v.length,T=fillAt(x.b),t=d-T,k=x.kick(d),cx=W/2,hy=H*(tall?.4:.43),sw=tall?W*.8:min(W*.42,H*.78),sh=sw*(tall?.72:.52),sy=hy-sh-26*u,on=part(t,0,.35),left=part(d,T*.1,T*.8);
    F.shake(x.calmer((t>0?26*Math.exp(-4.5*t):0)+7*Math.exp(-7*d)),d);F.fill("#05040a");const f=g.createLinearGradient(0,hy,0,H);f.addColorStop(0,"#05040a");f.addColorStop(.12,mixHex("#10131f","#05040a",left));f.addColorStop(1,"#05040a");g.fillStyle=f;g.fillRect(-W,hy,W*3,H*2);
    if(on)v.forEach((p,i)=>F.glow((i+.5)/n*W,hy,W*.62/n+H*.3,p.c,(.55+.25*k)*on,.75));
    // beams from both sides of the stage, in your colors
    if(on)F.on(()=>{const m=tall?6:10;for(let i=0;i<m;i++){const s=i%2?1:-1,X=cx+s*(sw/2+20*u),a=s*(.35+.16*floor(i/2))+.22*sin(d*TAU/x.b/8+i*1.7),l=H*1.1,w=W*.045,c=v[i%n].c,q=g.createLinearGradient(X,hy,X+sin(a)*l,hy-cos(a)*l);q.addColorStop(0,c+"d8");q.addColorStop(.8,c+"00");g.fillStyle=q;g.beginPath();g.moveTo(X-5*u,hy);g.lineTo(X+5*u,hy);g.lineTo(X+sin(a)*l+w,hy-cos(a)*l);g.lineTo(X+sin(a)*l-w,hy-cos(a)*l);g.fill()}},{a:on*(.5+.4*k),mode:"lighter"});
    // the screen, gray until you're there
    F.glow(cx,sy+sh/2,sw*(1.05+.05*k),on?"#ffffff":"#7f9be0",on?.16+.1*k:.5-.36*left);put(g,has(x.wide)?x.wide:x.cover,cx-sw/2,sy,sw,sh,{z:1.03+.05*out3(part(t,0,4))});
    if(on<1){F.on(()=>{g.fillStyle="#1c3a8c";g.fillRect(cx-sw/2,sy,sw,sh)},{a:.8*(1-on),mode:"color"});F.on(()=>{g.fillStyle="#05040a";g.fillRect(cx-sw/2,sy,sw,sh)},{a:(.05+.4*left)*(1-on)})}
    F.on(()=>{const v=g.createLinearGradient(0,hy,0,hy+H*.2);v.addColorStop(0,on?"#ffffff":"#8fa8e8");v.addColorStop(1,"#00000000");g.fillStyle=v;g.beginPath();g.moveTo(cx-sw/2,hy);g.lineTo(cx+sw/2,hy);g.lineTo(cx+sw*.8,hy+H*.2);g.lineTo(cx-sw*.8,hy+H*.2);g.fill()},{a:on?.1:.2*(1-left*.8),mode:"lighter"});
    g.fillStyle="#0d0b13";g.fillRect(cx-sw*.72,hy-26*u,sw*1.44,30*u);g.fillStyle=on?mixHex("#2a2733","#ffffff",.6*on):"#2a2733";g.fillRect(cx-sw*.72,hy-26*u,sw*1.44,3*u);
    // thousands of lights. Everyone else's go out from the outside in, and yours come on from the inside out
    const R=tall?30:20,mine=v.map((p,i)=>[cx+(i-(n-1)/2)*W*(tall?.27:.17),.42]);for(let r=0;r<R;r++){const z=(r+.6)/R,y0=mix(hy+20*u,H*1.02,z**1.45),gap=mix(15,62,z)*u*(tall?1.05:1),m=Math.ceil(W/gap)+2,s=mix(7,30,z)*u*(tall?1.5:1);
      for(let i=0;i<m;i++){const id=r*131+i,X=(i-.5+.7*(rnd(id)-.5)+(r%2)*.5)*gap;let far=9;for(const[a,b]of mine)far=min(far,hypot((X-a)/W*1.1,(z-b)*.9));const a=part(t-far*.95,0,.14),out=T*(.2+.5*(1-min(1,far*1.5))+.18*rnd(id*7)),old=t<far*.95?1-part(d,out,out+.12):0;if(a<=0&&old<=0)continue;
        const q=clamp(X/W+.09*(rnd(id*3)-.5),0,.999),wave=sin(TAU*(d/x.b/2-z*.35)+X/W*2.2),up=wave*s*(a?.75:.3),e=s*1.25*(a?1+1.6*Math.exp(-6*max(0,t-far*.95)):.85+.7*part(d,out-.05,out)),c=a?v[floor(q*n)].c:"#8ea4dc";
        g.globalAlpha=a?a*(.62+.38*max(0,wave)):old*(.42+.2*max(0,wave));g.globalCompositeOperation="lighter";g.drawImage(dot(c),X-e,y0-up-e,e*2,e*2)}}g.globalAlpha=1;g.globalCompositeOperation="source-over";
    // yours, the only ones left
    if(t<.5)v.forEach((p,i)=>{const[X,z]=mine[i],y=mix(hy+20*u,H*1.02,z**1.45)-abs(sin(PI*d/x.b))*14*u,a=(.35+.65*left)*(1-part(t,.1,.5)),s=(26+30*left+12*k)*u;F.glow(X,y,s*5,p.c,.55*a);F.on(()=>g.drawImage(dot(p.c),X-s*1.6,y-s*1.6,s*3.2,s*3.2),{a,mode:"lighter"});F.text(p.n,X,y+(tall?70:62)*u,(tall?40:40)*u,{a:part(d,T*.55,T*.8)*(1-part(t,0,.12)),col:mixHex(p.c,"#ffffff",.5),fit:W*(tall?.25:.15)})});
    if(t>0){v.forEach((p,i)=>{const q=part(t,i*.06,.8+i*.06);if(q<1)F.on(()=>{g.translate(cx,hy);g.scale(1,.5);F.ring(0,0,out3(q)*W*.9,(40-32*q)*u,p.c,1-q)},{})});F.flash("#ffffff",.85*Math.exp(-8*t))}
    F.flash("#ffffff",.55*Math.exp(-12*d));foot(F,x,part(t,.55,1.1),"Ours, not theirs",{dark:.86,from:.52})}},

  // Everyone's number spins, and all of them stop on the same one
  same:{pre:true,draw(F,d,x){const{g,W,H,u,tall}=F,v=x.votes,n=v.length,num=v[0].v,k=x.kick(d),on=d>=0?1:0,w=tall?min(W*.29,W*.86/n):min(W*.23,W*.8/n),h=min(tall?H*.3:H*.43,w*1.45),cy=H*(tall?.32:.305),gap=w*.09,left=W/2-(n*w+(n-1)*gap)/2,s=min(h*.62,w*.72),in_=part(d,-1.5,-1.2);
    F.shake(x.calmer(d<0?5*part(d,-1.5,0):30*Math.exp(-6*d)),d);back(F,x,on?.8-.45*part(d,.1,.8):.16);if(on)F.fill("#05030a",.3);if(on)F.rays(W/2,cy,tall?26:44,9,{from:.12,to:1.2,w:.011,col:"#ffffff",a:.12+.4*Math.exp(-3*d)});
    v.forEach((p,i)=>{const X=left+i*(w+gap),e=out5(clamp(in_*1.5-i*.18)),Y=cy-h/2+(1-e)*(i%2?1:-1)*H,sp=d<0?-d*[13,17,21,15,19][i%5]*(1+.2*-d):0,off=d<0?sp:.34*Math.exp(-8*d)*cos(d*34),fast=d<0;
      F.glow(X+w/2,cy,w*(.95+.12*k),p.c,on?.55+.3*k:.3);g.save();g.beginPath();g.roundRect(X,Y,w,h,w*.09);g.fillStyle=on?p.c:mixHex("#0c0a12",p.c,.16);g.fill();g.clip();
      const f=off-floor(off);for(let j=-2;j<=2;j++){const c=((num-1-floor(off)+j)%10+10)%10+1,y=Y+h/2+(j+f)*s*1.28;for(const[o,a]of fast?[[-.34,.2],[-.17,.4],[0,.6],[.17,.4],[.34,.2]]:[[0,1]])if(a)F.text(String(c),X+w/2,y+o*s+s*.05,s,{track:"-0.06em",col:"#ffffff",a,fit:w*.86})}
      F.on(()=>{const v=g.createLinearGradient(0,Y,0,Y+h);v.addColorStop(0,"#000000d0");v.addColorStop(.3,"#00000000");v.addColorStop(.7,"#00000000");v.addColorStop(1,"#000000d0");g.fillStyle=v;g.fillRect(X,Y,w,h)},{a:on?.5:1});g.restore();
      g.strokeStyle=on?"#ffffff":p.c;g.lineWidth=(on?6+5*Math.exp(-6*d):4)*u;g.beginPath();g.roundRect(X,Y,w,h,w*.09);g.stroke();F.text(p.n,X+w/2,cy+h/2+(tall?46:42)*u,(tall?38:38)*u,{fit:w,a:e})});
    if(on){const q=part(d,0,.45);F.on(()=>{g.fillStyle="#ffffff";const l=W*1.3*out3(q),t=(26*(1-q)+2)*u;g.fillRect(W/2-l/2,cy-t/2,l,t)},{a:1-q,mode:"lighter"});for(const e of[left,left+n*w+(n-1)*gap])spark(F,e,cy,d,34,floor(e),["#ffffff",...v.map(p=>p.c)],H*.6);F.flash("#ffffff",.9*Math.exp(-9*d));foot(F,x,part(d,.45,1),"Exact same score",{from:.58,dark:.8})}}},

  // The picture tears between the two scores, and both sides push
  split:{pre:true,draw(F,d,x){const{g,W,H,u,tall}=F,hi=x.votes[0],lo=x.votes.at(-1),k=x.kick(d,2),B=x.b*2,m=floor(max(0,d)/B),dir=i=>i<0?0:i%2?-1:1,amp=(tall?.05:.075),to=i=>dir(i)*amp*(1+.25*(i%3)),push=d<0?0:mix(to(m-1),to(m),out5(min(1,frac(d/B)*B/.3))),L=tall?W:H,at=(tall?.33:.5)+push,jag=(q,s,z)=>{let r=0;for(const[f,a]of[[7,1],[17,.5],[41,.28]]){const p=q*f,i=floor(p);r+=a*(mix(rnd(i*3+s+f),rnd(i*3+3+s+f),p-i)-.5)}return r*z};
    const base=tall?H:W,edge=(q,s,o=0)=>at*base+jag(q,5,base*.055)+o+jag(q,s,16*u)+(d>0?sin(q*22+d*31)*2.2*u*(1+3*Math.exp(-7*frac(d/B)*B)):0)+(tall?0:(q-.5)*-H*.12),path=(side,s,o)=>{g.beginPath();const far=side<0?-base:base*2;for(let i=0;i<=70;i++){const q=-.05+1.1*i/70,e=edge(q,s,o),a=q*L;g[i?"lineTo":"moveTo"](tall?a:e,tall?e:a)}g.lineTo(tall?L*1.1:far,tall?far:L*1.1);g.lineTo(tall?-L*.1:far,tall?far:-L*.1);g.closePath()};
    F.shake(x.calmer(d<0?4*part(d,-.9,0):30*Math.exp(-6*d)+15*Math.exp(-8*frac(d/B)*B)),d);F.fill("#05030a");
    if(d<0){F.on(()=>cover_(F,x,{z:1.04}),{a:.5*part(d,-.9,-.6)});const p=io(part(d,-.75,0)),w=(5+9*p)*u;for(const[z,c,a]of[[7,"#ffffff",.16],[1,"#ffffff",1]])F.on(()=>{g.strokeStyle=c;g.lineWidth=w*z;g.lineJoin="bevel";g.beginPath();for(let i=0;i<=70*p;i++){const q=-.05+1.1*i/70,e=edge(q,0);g[i?"lineTo":"moveTo"](tall?q*L:e,tall?e:q*L)}g.stroke()},{a});return}
    const gap=(14+22*Math.exp(-7*frac(d/B)*B))*u*out5(part(d,0,.15));
    for(const[p,s]of[[hi,-1],[lo,1]]){g.save();path(s,s<0?21:77,s*(gap-9*u));g.fillStyle="#f3ede2";g.shadowColor="#000000";g.shadowBlur=24*u;g.fill();g.shadowColor="transparent";path(s,s<0?33:91,s*(gap+5*u));g.clip();g.fillStyle=p.c;g.fillRect(-W,-H,W*3,H*3);const lean=s*(tall?0:gap*.7)+push*base*.5;
      F.on(()=>{g.translate(tall?0:lean,tall?lean:0);put(g,has(x.wide)&&!tall?x.wide:x.cover,-W*.14,-H*.14,W*1.28,H*1.28)},{a:s<0?.72:.5,mode:"luminosity"});if(s>0){F.fill("#0a0810",.5)}else F.glow(tall?W/2:W*.2,H*.2,H*.75,"#ffffff",.12+.16*k);g.restore()}
    // loose bits of paper out of the tear
    for(let i=0;i<34;i++){const l=span(i,.8,1.7),t=frac(max(0,d-rnd(i*9)*.05)/l/(i<18?99:1)),q=rnd(i*5),e=edge(q,1),X=tall?q*L:e,Y=tall?e:q*L,a=(i%2?1:-1)*span(i*3,120,420)*u*t*l;if(d<.01||i<18&&d>l)continue;const tt=i<18?d/l:t;F.on(()=>{g.translate(X+(tall?a*.4:(i%2?1:-1)*span(i*3,120,420)*u*out3(tt)),Y+(tall?(i%2?1:-1)*60*u*tt:0)+380*u*tt*tt);g.rotate(i+tt*span(i,-7,7));g.fillStyle="#f3ede2";const s=span(i*7,5,15)*u;g.beginPath();g.moveTo(-s,-s*.4);g.lineTo(s*.7,-s*.7);g.lineTo(s,s*.5);g.lineTo(-s*.5,s*.6);g.fill()},{a:1-tt})}
    for(const[p,s,l]of[[hi,-1,x.hi],[lo,1,x.lo_]]){const X=tall?W*.5:W*(s<0?.235:.765)+push*W*.4,Y=tall?H*(s<0?.135:.475)+push*H*.6:H*.31,z=1+(d>0?1.6*Math.exp(-18*d):0)+(dir(m)===-s?.1*Math.exp(-6*frac(d/B)*B):0)*1,size=(tall?230:340)*u;F.on(()=>{g.translate(X,Y);g.scale(z,z);g.shadowColor="#000000a0";g.shadowBlur=30*u;F.text(String(p.v),0,0,size,{track:"-0.06em"});F.text(l,0,size*.62,(tall?42:44)*u,{fit:tall?W*.8:W*.31})},{a:part(d,0,.05)})}
    F.flash("#ffffff",.95*Math.exp(-10*d));foot(F,x,part(d,.6,1.15),"Splits the room",{from:tall?.52:.5})}},

  // Tape gets pulled tight across the cover, and then it's stamped shut
  banned:{pre:true,draw(F,d,x){const{g,W,H,u,tall}=F,ch=tall?H*.44:H*.58,cw=ch*.7,cx=W/2,cy=H*(tall?.33:.355),hit=max(0,d),slams=[-1.05,-.7,-.35];let q=0;for(const s of slams)if(d>=s)q=max(q,Math.exp(-11*(d-s)));
    F.shake(x.calmer(9*q+(d>=0?40*Math.exp(-5.5*d):0)),d);back(F,x,.32);F.fill("#1a0606",.55,"multiply");F.gray(.6);const press=d>=0?1-.05*Math.exp(-7*d)*cos(d*30):1;
    F.on(()=>{g.translate(cx,cy);g.scale(press,press);g.shadowColor="#000000";g.shadowBlur=50*u;g.fillStyle="#0a080c";g.fillRect(-cw/2,-ch/2,cw,ch);g.shadowColor="transparent";put(g,x.cover,-cw/2,-ch/2,cw,ch);F.on(()=>{g.fillStyle="#808080";g.fillRect(-cw/2,-ch/2,cw,ch)},{a:d>=0?.95:.55,mode:"saturation"});F.on(()=>{g.fillStyle="#000000";g.fillRect(-cw/2,-ch/2,cw,ch)},{a:.3+.2*part(d,0,.2)});if(d>=0){g.beginPath();g.rect(-cw/2,-ch/2,cw,ch);g.clip()}if(d>=0)cracks(F,cw*.05,0,ch*.8,31,out5(part(d,0,.14)),"#000000b0",3.4)},{a:part(d,-1.4,-1.15)});
    // the tape: slack until it snaps
    const th=(tall?74:66)*u,strip=once(`tape${Math.round(th)}x${floor(W)}`,()=>{const l=hypot(W,H)*1.15,c=canvas(l,th),q=c.getContext("2d");q.fillStyle="#f6c512";q.fillRect(0,0,l,th);q.fillStyle="#141217";for(const y of[0,th*.84])for(let X=-th;X<l;X+=th*.5){q.beginPath();q.moveTo(X,y+th*.16);q.lineTo(X+th*.16,y);q.lineTo(X+th*.4,y);q.lineTo(X+th*.24,y+th*.16);q.fill()}q.font=`800 ${th*.5}px ${HEAD}`;q.textBaseline="middle";q.letterSpacing="-0.02em";const w=q.measureText("BANNED").width+th*.9;for(let X=th*.3;X<l;X+=w)q.fillText("BANNED",X,th*.53);return c});
    slams.forEach((s,i)=>{const t=d-s;if(t<-.3)return;const a=[-.16,.13,-.05][i],y=cy+[-.26,.02,.28][i]*ch,p=part(t,-.3,0),sag=t<0?(1-p*p)*150*u:26*u*Math.exp(-9*t)*cos(t*70),l=strip.width,m=40,from=i%2?1:-1,slide=(1-io(p))*from*l;F.on(()=>{g.translate(cx+slide,y);g.rotate(a);g.shadowColor="#000000b0";g.shadowBlur=18*u;g.shadowOffsetY=9*u;for(let j=0;j<m;j++){const z=j/m,e=(sin(PI*z))*sag;g.drawImage(strip,z*l,0,l/m+1,th,(z-.5)*l,e-th/2,l/m+1.2,th);if(j===0){g.shadowColor="transparent"}}});if(t>=0&&t<.3)F.on(()=>{g.translate(cx,y);g.rotate(a);g.fillStyle="#ffffff";g.fillRect(-W,-th*.5,W*2,th)},{a:.7*(1-t/.3),mode:"lighter"})});
    if(d>-.13){const w=tall?W*.86:min(W*.5,H*.98),s=once(`stamp${Math.round(w)}`,()=>{const c=canvas(w,w*.34),q=c.getContext("2d"),e=w*.024;q.strokeStyle=q.fillStyle="#ff1f2d";q.lineWidth=e;q.beginPath();q.roundRect(e,e,w-2*e,w*.34-2*e,e*1.6);q.stroke();q.lineWidth=e*.35;q.beginPath();q.roundRect(e*2.1,e*2.1,w-4.2*e,w*.34-4.2*e,e);q.stroke();const f=fits(q,"BANNED",w*.22,w*.84);q.font=`800 ${f}px ${HEAD}`;q.letterSpacing="-0.04em";q.textAlign="center";q.textBaseline="middle";q.fillText("BANNED",w/2,w*.177);q.globalCompositeOperation="destination-out";for(let i=0;i<520;i++){q.globalAlpha=.3+.7*rnd(i);q.beginPath();q.arc(rnd(i*3)*w,rnd(i*7)*w*.34,(rnd(i*5)**4)*w*.011+.4,0,TAU);q.fill()}return c}),z=d<0?mix(1,3.4,(-d/.13)**1.3):1+.05*Math.exp(-12*d);
      F.on(()=>{g.translate(cx,cy);g.rotate(-.13);g.scale(z,z);g.shadowColor="#000000";g.shadowBlur=(d<0?60:10)*u;g.drawImage(s,-s.width/2,-s.height/2)},{a:part(d,-.13,-.05)})}
    if(d>=0){for(let i=0;i<26;i++){const a=i/26*TAU,e=out3(part(d,0,.9)),r=(ch*.35+span(i,160,420)*u*e);F.on(()=>{const s=span(i*3,90,210)*u*(.5+e);g.drawImage(dot("#8c7f74"),cx+cos(a)*r*1.25-s,cy+sin(a)*r*.75-s,s*2,s*2)},{a:.3*(1-part(d,.1,1.1))})}spark(F,cx,cy,d,40,500,["#ff4d4d","#ffb199","#ffffff"],H*.7);F.flash("#ff2a2a",.55*Math.exp(-8*d));foot(F,x,part(d,.55,1.1),x.line,{from:.55})}}}};
const dot=col=>once("dot"+col,()=>{const c=canvas(48,48),g=c.getContext("2d"),v=g.createRadialGradient(24,24,0,24,24,24);v.addColorStop(0,mixHex(col,"#ffffff",.75));v.addColorStop(.16,mixHex(col,"#ffffff",.25));v.addColorStop(.3,col+"90");v.addColorStop(1,col+"00");g.fillStyle=v;g.fillRect(0,0,48,48);return c});
