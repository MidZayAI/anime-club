// The film tools for the reveal entrances: a teaser, the drop, and then the character. reveals.js has the films, this has what they're made of.
// Every frame is worked out from the time alone, so a refresh or a slow phone lands in the right spot. t: seconds since it began, d: seconds since the song hit.
import {calm} from "./motion.js";
export const {min,max,abs,sin,cos,PI,floor,hypot}=Math,TAU=PI*2;
export const clamp=(x,a=0,b=1)=>min(b,max(a,x)),part=(t,a,b)=>clamp((t-a)/(b-a)),mix=(a,b,p)=>a+(b-a)*p,out3=p=>1-(1-p)**3,out5=p=>1-(1-p)**5,in3=p=>p**3,io=p=>p<.5?4*p**3:1-(2-2*p)**3/2;
export const rnd=n=>{const x=sin(n*127.1+311.7)*43758.5453;return x-floor(x)},span=(n,a,b)=>a+(b-a)*rnd(n);
// Reduced motion: no shaking
export const calmer=k=>calm()?0:k;
export const HEAD="Unbounded,system-ui,sans-serif",BODY="Figtree,system-ui,sans-serif",HAND="'Segoe Script','Bradley Hand','Snell Roundhand','Dancing Script',cursive";

// ---- the pictures, loaded a song ahead
const pics=new Map();
export function picture(n){let p=pics.get(n);if(!p){p=new Image();p.decoding="async";p.src=`img/reveal/${n}.webp`;pics.set(n,p)}return p}
const round=Math.round,made=new Map(),canvas=(w,h)=>{const c=document.createElement("canvas");c.width=max(1,round(w));c.height=max(1,round(h));return c};
// Unpacked once and kept that way, so the first frame that shows one isn't late
export const loaded=l=>Promise.all(l.map(async n=>{const p=picture(n);if(!p.decode)return;try{await p.decode()}catch{return}const c=canvas(p.naturalWidth,p.naturalHeight);c.getContext("2d").drawImage(p,0,0);c.naturalWidth=c.width;c.naturalHeight=c.height;pics.set(n,c)}));
const once=(k,f)=>{let c=made.get(k);if(!c){c=f();if(c)made.set(k,c)}return c};
const alpha=(c,a)=>c+round(clamp(a)*255).toString(16).padStart(2,"0");
// One color in the shape of a picture, and a soft light around it
const flat=(n,col)=>once("flat"+n+col,()=>{const p=picture(n);if(!p.naturalWidth)return null;const c=canvas(p.naturalWidth,p.naturalHeight),x=c.getContext("2d");x.drawImage(p,0,0);x.globalCompositeOperation="source-in";x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return c});
const rim=(n,col,b)=>once("rim"+n+col+b,()=>{const p=picture(n);if(!p.naturalWidth)return null;const k=.5,c=canvas(p.naturalWidth*k+b*2,p.naturalHeight*k+b*2),x=c.getContext("2d");x.shadowColor=col;x.shadowBlur=b*.7;x.shadowOffsetX=9999;x.drawImage(p,b-9999,b,p.naturalWidth*k,p.naturalHeight*k);return c});
const spot=col=>once("spot"+col,()=>{const c=canvas(256,256),x=c.getContext("2d"),v=x.createRadialGradient(128,128,0,128,128,128);for(const [k,a] of[[0,1],[.12,.72],[.3,.32],[.6,.09],[1,0]])v.addColorStop(k,alpha(col,a));x.fillStyle=v;x.fillRect(0,0,256,256);return c});
const puff=col=>once("puff"+col,()=>{const c=canvas(320,320),x=c.getContext("2d");for(let i=0;i<46;i++){const a=span(i,0,TAU),r=span(i+50,0,92),s=span(i+90,26,66),X=160+cos(a)*r,Y=160+sin(a)*r,v=x.createRadialGradient(X,Y,0,X,Y,s);v.addColorStop(0,alpha(col,.13));v.addColorStop(1,alpha(col,0));x.fillStyle=v;x.fillRect(0,0,320,320)}return c});
const noise=()=>once("noise",()=>{const c=canvas(256,256),x=c.getContext("2d"),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=26}x.putImageData(d,0,0);return c});

export function tools(g,W,H){
  const u=min(W,H*1.25)/900,tall=H>W*1.1,F={g,W,H,u,tall,
    on(f,{a=1,mode="source-over"}={}){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);g.globalCompositeOperation=mode;f();g.restore()},
    fill(c,a=1,mode){F.on(()=>{g.fillStyle=c;g.fillRect(-W,-H,W*3,H*3)},{a,mode})},
    // A picture that fills the screen. x, y: what the camera looks at, in parts of the picture. z: how close, 1 just fills it.
    shot(n,{x=.5,y=.5,z=1,a=1,mode,r=0}={}){const p=picture(n);if(!p.naturalWidth)return;const k=max(W/p.naturalWidth,H/p.naturalHeight)*z,w=p.naturalWidth*k,h=p.naturalHeight*k,X=clamp(W/2-x*w,W-w,0),Y=clamp(H/2-y*h,H-h,0);F.on(()=>{if(r){g.translate(W/2,H/2);g.rotate(r);g.translate(-W/2,-H/2)}g.drawImage(p,X,Y,w,h)},{a,mode});return{X,Y,w,h}},
    // A cut-out character. x: the middle, y: the feet, h: how tall. col: only its shape in one color. glow: [color, how much]
    who(n,{x,y,h,a=1,col,shade=0,shadeCol="#05010c",glow,mode,flip}){const p=picture(n);if(!p.naturalWidth)return;const w=h*p.naturalWidth/p.naturalHeight,at=(i,X,Y,w,h)=>i&&g.drawImage(i,X,Y,w,h);F.on(()=>{g.translate(x,y);if(flip)g.scale(-1,1);
      if(glow){const b=44,c=rim(n,glow[0],b),k=w/(p.naturalWidth*.5);F.on(()=>at(c,-w/2-b*k,-h-b*k,c.width*k,c.height*k),{a:glow[1],mode:"lighter"})}
      at(col?flat(n,col):p,-w/2,-h,w,h);if(shade>0)F.on(()=>at(flat(n,shadeCol),-w/2,-h,w,h),{a:shade})},{a,mode})},
    glow(x,y,r,col,a=1,sy=1){F.on(()=>g.drawImage(spot(col),x-r,y-r*sy,r*2,r*2*sy),{a,mode:"lighter"})},
    // Smoke that drifts sideways and rises. y: around where, in parts of the screen
    smoke(t,{n=14,col="#ffffff",a=.5,y=.8,size=1,seed=0,speed=1,mode}={}){F.on(()=>{for(let i=0;i<n;i++){const s=span(i+seed,.55,1.25)*size*620*u,x=((rnd(i*3+seed)+t*speed*span(i+seed+7,-.03,.05)+9)%1.3-.15)*W,Y=(y+span(i+seed+20,-.16,.2)+sin(t*.4+i)*.015)*H;g.save();g.translate(x,Y);g.rotate(i+t*.07*speed*(i%2?1:-1));g.drawImage(puff(col),-s/2,-s/2,s,s);g.restore()}},{a,mode})},
    ring(x,y,r,w,col,a=1){if(r<=0||a<=0)return;F.on(()=>{g.strokeStyle=col;g.lineWidth=max(.5,w);g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()},{a,mode:"lighter"})},
    // A soft ring of light. w: how wide it fades out on both sides
    halo(x,y,r,w,col,a=1){if(r<=0||a<=0)return;const i=max(0,r-w),o=r+w,v=g.createRadialGradient(x,y,i,x,y,o);v.addColorStop(0,alpha(col,0));v.addColorStop(clamp((r-i)/(o-i),.01,.99),col);v.addColorStop(1,alpha(col,0));F.on(()=>{g.fillStyle=v;g.beginPath();g.arc(x,y,o,0,TAU);g.arc(x,y,i,0,TAU,true);g.fill()},{a,mode:"lighter"})},
    // Lines that all come from one point. from, to: how far out they are
    rays(x,y,n,seed,{from=.1,to=1.2,w=.008,col="#ffffff",a=1,mode="lighter"}={}){const R=hypot(W,H);F.on(()=>{g.fillStyle=col;g.beginPath();for(let i=0;i<n;i++){const b=(i+rnd(seed+i))/n*TAU,k=w*span(seed+i*3,.3,1.5),r=R*from*span(seed+i*7,.6,1.6),e=R*to*span(seed+i*5,.6,1.1);if(e<=r)continue;g.moveTo(x+cos(b)*r,y+sin(b)*r);g.lineTo(x+cos(b-k)*e,y+sin(b-k)*e);g.lineTo(x+cos(b+k)*e,y+sin(b+k)*e)}g.fill()},{a,mode})},
    bolt(x,y,X,Y,seed,w,col,a=1){if(a<=0)return;const l=[[x,y]];for(let i=1;i<10;i++){const p=i/10,j=(1-abs(p-.5)*1.4)*hypot(X-x,Y-y)*.11;l.push([mix(x,X,p)+span(seed+i,-j,j),mix(y,Y,p)+span(seed+i+40,-j,j)])}l.push([X,Y]);F.on(()=>{g.lineJoin="round";for(const [k,c] of[[5,alpha(col,.35)],[2,col],[.8,"#ffffff"]]){g.strokeStyle=c;g.lineWidth=w*k;g.beginPath();l.forEach(([p,q],i)=>g[i?"lineTo":"moveTo"](p,q));g.stroke()}},{a,mode:"lighter"})},
    // Broken stone thrown out of one point, which then hangs in the air. near: only the ones in front, or behind
    debris(x,y,d,seed,n,near,cam=0,cols=["#191022","#33204a","#7a4fd0"]){for(let i=0;i<n;i++){const z=span(seed+i,.35,1.5);if((z>1)!==near)continue;const b=span(seed+i*3,0,TAU),R=span(seed+i*7,.16,.62)*hypot(W,H)*z*(out5(part(d,0,1.5))+.035*d),X=x+cos(b)*R+cam*z*60*u,Y=y+sin(b)*R*.8-d*3*u*z,s=span(seed+i*5,9,40)*u*z,r=b*3+d*span(seed+i*9,-.25,.25)+out3(part(d,0,1))*4,k=5+i%3;
      g.save();g.translate(X,Y);g.rotate(r);const p=Array.from({length:k},(_,j)=>{const c=j/k*TAU;return[cos(c)*s*span(seed+i*11+j,.6,1.2),sin(c)*s*span(seed+i*13+j,.5,1)]});for(const [c,h] of[[cols[0],0],[cols[1],1],[cols[2],2]]){g.fillStyle=c;g.beginPath();if(h<1)p.forEach(([a,b],j)=>g[j?"lineTo":"moveTo"](a,b));else if(h<2){g.moveTo(0,0);for(const [a,b] of p.slice(0,3))g.lineTo(a,b)}else{g.moveTo(...p[0]);g.lineTo(...p[1]);g.lineTo(p[1][0]*.84,p[1][1]*.84);g.lineTo(p[0][0]*.84,p[0][1]*.84)}g.closePath();g.fill()}g.restore()}},
    // Things that fall and turn: petals, feathers, ash. draw(size, i) paints one around 0, 0
    fall(t,n,seed,draw,{speed=1,size=1,wind=.12,a=1,near}={}){for(let i=0;i<n;i++){const z=span(seed+i,.4,1.6);if(near!=null&&(z>1.15)!==near)continue;const y=((rnd(seed+i*3)+t*speed*.09*z+20)%1.25-.12)*H,x=((rnd(seed+i*7)+t*wind*z*.4+.03*sin(t*1.3+i)+20)%1.2-.1)*W;F.on(()=>{g.translate(x,y);g.rotate(t*span(seed+i*5,-1.4,1.4)+i);g.scale(1,.35+.65*abs(cos(t*span(seed+i*9,.7,1.9)+i)));draw(z*size*u,i)},{a:a*min(1,z)})}},
    text(s,x,y,size,{font=HEAD,weight=800,col="#ffffff",align="center",fit,edge,a=1,base="middle",track="-0.04em"}={}){F.on(()=>{g.letterSpacing=track;g.font=`${weight} ${size}px ${font}`;let k=1;if(fit){const w=g.measureText(s).width;k=min(1,fit/w)}g.translate(x,y);g.scale(k,k);g.textAlign=align;g.textBaseline=base;if(edge){g.lineJoin="round";g.lineWidth=size*.16;g.strokeStyle=edge;g.strokeText(s,0,0)}g.fillStyle=col;g.fillText(s,0,0)},{a})},
    // The show's own name. hard: it slams into the picture, otherwise it comes up like light. t: seconds since it landed
    logo(n,t,{x=W/2,y=H*.72,w=min(W*.86,860*u),hard=true,glow="#ffffff",title=""}){if(t<-.18)return;const p=picture(n),h=p.naturalWidth?w*p.naturalHeight/p.naturalWidth:w*.18,k=hard?mix(5,1,in3(part(t,-.18,0)))+.03*max(0,t)*.25:1.04-.04*out3(part(t,0,1.6)),a=hard?part(t,-.18,-.06):out3(part(t,0,1.1));
      if(hard&&t>=0&&t<.7){F.glow(x,y,w*(.5+t),glow,.9*(1-t/.7),.4);F.on(()=>{g.fillStyle="#ffffff";const l=w*(.7+1.6*out3(part(t,0,.5))),q=7*u*(1-t/.7);g.fillRect(x-l/2,y-q/2,l,q)},{a:1-t/.7,mode:"lighter"})}
      F.on(()=>{g.translate(x,y);g.scale(k,k);if(p.naturalWidth){const c=rim(n,glow,40),q=w/(p.naturalWidth*.5);if(c)F.on(()=>g.drawImage(c,-w/2-40*q,-h/2-40*q,c.width*q,c.height*q),{a:.55});g.drawImage(p,-w/2,-h/2,w,h)}else F.text(title,0,0,90*u,{fit:w})},{a})},
    // Who it is: the song, who made it, and who loves it, like a wrestler walking in
    plate(t,{song,by,line,col="#ffd60a",on="#0b0714",tens},{ink="#07040d"}={}){if(t<0)return;const X=tall?W*.05:W*.055,w=tall?W*.9:min(W*.64,1000*u),s=(tall?100:112)*u,y=H-(tall?150:86)*u-H*(tall?.06:.05),p=out5(part(t,0,.45)),q=out5(part(t,.14,.6)),r=out5(part(t,.3,.8));
      F.on(()=>{const v=g.createLinearGradient(0,H*.5,0,H);v.addColorStop(0,alpha(ink,0));v.addColorStop(.6,alpha(ink,.78));v.addColorStop(1,alpha(ink,.96));g.fillStyle=v;g.fillRect(-W,H*.5,W*3,H*.6)},{a:p});
      F.on(()=>{g.fillStyle=col;g.beginPath();const h=s*1.62;g.moveTo(X,y-h*.62);g.lineTo(X+15*u,y-h*.62);g.lineTo(X+15*u-h*.16,y+h*.62);g.lineTo(X-h*.16,y+h*.62);g.fill()},{a:p});
      F.on(()=>{g.beginPath();g.rect(X+10*u,-H,W*2,H*3);g.clip();F.text(song,X+34*u-(1-p)*w*.7,y-s*.26,s,{align:"left",fit:w-40*u});F.text(by,X+36*u-(1-q)*w*.7,y+s*.62,s*.42,{align:"left",font:BODY,weight:700,track:"0em",fit:w-40*u,a:q})});
      if(line||tens){const size=s*.36,label=tens?tens.map(n=>n+" 10").join("   "):line;g.save();g.font=`800 ${size}px ${HEAD}`;g.letterSpacing="-0.03em";const tw=min(g.measureText(label).width,w-60*u);g.restore();const bx=X+18*u,by_=y-s*1.55;F.on(()=>{g.translate(-(1-r)*w,0);g.fillStyle=tens?"#ffd60a":col;g.beginPath();g.moveTo(bx,by_-size*.95);g.lineTo(bx+tw+44*u,by_-size*.95);g.lineTo(bx+tw+30*u,by_+size*.95);g.lineTo(bx-14*u,by_+size*.95);g.fill();F.text(label,bx+15*u,by_+size*.04,size,{align:"left",col:tens?"#0b0714":on,fit:tw,track:"-0.03em"})},{a:r})}},
    flash(col,a){F.fill(col,a)},
    dark(a=1,k=.62){F.on(()=>{const v=g.createRadialGradient(W/2,H*.5,min(W,H)*.25,W/2,H*.5,hypot(W,H)*k);v.addColorStop(0,"#00000000");v.addColorStop(1,"#000000f0");g.fillStyle=v;g.fillRect(-W,-H,W*3,H*3)},{a})},
    // Black above and below, like a film. p: 0 open, 1 closed in
    bars(p){const h=H*(tall?.09:.1)*p;g.fillStyle="#000000";g.fillRect(-W,-H,W*3,H+h);g.fillRect(-W,H-h,W*3,H*2)},
    grain(t,a=1){F.on(()=>{const s=floor(t*18);g.translate(-rnd(s)*256,-rnd(s+1)*256);g.fillStyle=g.createPattern(noise(),"repeat");g.fillRect(0,0,W+256,H+256)},{a})},
    // Takes the color out of everything drawn so far, except inside hole
    gray(a=1,hole){F.on(()=>{g.fillStyle="#808080";g.beginPath();g.rect(-W,-H,W*3,H*3);if(hole)hole();g.fill("evenodd")},{a,mode:"saturation"})},
    shake(k,t){if(k>0)g.translate(sin(t*71)*k*u,cos(t*83)*k*u*.8)}};return F}

// Everything that takes long to make is made before the film starts, a little at a time
// go(step): says the pictures are there, and then whether to carry on
export async function ready(f,info,go=()=>true){await loaded(f.art);if(!f.art.every(n=>picture(n).naturalWidth))return false;go("art");const k=min(1,1700/innerWidth),w=round(innerWidth*k),H=round(innerHeight*k),c=canvas(w,H),g=c.getContext("2d");c.style.cssText="position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none";document.body.append(c);for(const t of[.5,1,2.1,3.4,4.8,5.3,6.5,7.2,8.03,8.2,8.6,9.6,10.2,11,12.4,12.7,14.1,15,f.still]){await new Promise(ok=>setTimeout(ok,90));if(!go())break;g.save();try{f.draw(tools(g,w,H),t,t-f.hit,info)}catch{}g.restore()}c.remove();return true}
// f: the film. info: what it's about. since(): seconds since it began. from: black until then. Draws itself for as long as it's on the page
export function film(f,info,since,over,from=0){
  const el=document.createElement("canvas"),g=el.getContext("2d");el.className="rv-c";el.setAttribute("aria-hidden","true");let up=false;f.art.forEach(picture);
  const frame=t=>{const b=el.getBoundingClientRect(),w=round(b.width)||innerWidth,h=round(b.height)||innerHeight,D=min(devicePixelRatio||1,1700/w,2),cw=round(w*D),ch=round(h*D);if(el.width!==cw||el.height!==ch){el.width=cw;el.height=ch}
    g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.save();if(t<from){g.fillStyle="#000000";g.fillRect(0,0,w,h)}else f.draw(tools(g,w,h),t,t-f.hit,info);g.restore()};
  const go=()=>{if(up&&!el.isConnected)return over?.();up=el.isConnected||up;if(el.isConnected)frame(calm()?f.still:since());if(!calm())requestAnimationFrame(go);else setTimeout(go,400)};requestAnimationFrame(go);return Object.assign(el,{frame})}
