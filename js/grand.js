// The giant entrances in the playlist draft, for the big songs of these shows: something only that show would do, and then its name.
// A song every one of you gave a 10 goes on from there: your 10s come down one by one, and crash into one.
// Every one is a few layers (style.css under "giant entrances") and one drawing on top, worked out from the time alone, so a redraw carries on where it was.
import {DB,h} from "./core.js";
import {calm} from "./motion.js";

const SHOWS={1:"bebop",14075:"glass",23273:"april",28851:"water",34822:"moon",41457:"steel",42897:"petals",48736:"dress",50265:"spy",62076:"smoke",
  38000:"slayer",40748:"curse",1735:"ninja",50346:"night",47917:"band",30296:"blade",59:"boot",37982:"rain",20507:"shrine",30503:"shrine",37510:"psycho",8676:"snow",37999:"court",11757:"link",32262:"note",22319:"ghoul"};
// Every season and movie of a show gets the same one. "nova" is for a perfect 10 from any other show.
let made=null;
export function grandOf(id){made??=Object.fromEntries(Object.entries(SHOWS).map(([i,k])=>[DB.anime[i]?.f??i,k]));return SHOWS[id]||made[DB.anime[id]?.f]||""}

const hide={"aria-hidden":"true"},many=(n,f)=>Array.from({length:n},(_,i)=>f(i)),i=(cls,style,...k)=>h("i"+cls,style?{style}:{},...k),art=(cls,style)=>i(".g-art"+cls,style);
const PIECES=["0 0,38% 0,50% 46%","38% 0,72% 0,50% 46%","72% 0,100% 0,100% 22%,50% 46%","100% 22%,100% 61%,50% 46%","100% 61%,100% 100%,78% 100%,50% 46%","78% 100%,44% 100%,50% 46%","44% 100%,12% 100%,50% 46%","12% 100%,0 100%,0 70%,50% 46%","0 70%,0 34%,50% 46%","0 34%,0 0,50% 46%"];
const LAYERS={
  // Its own opening titles: hard cuts, flat colors, tiny type
  bebop:s=>[art(".last"),...many(5,n=>i(".bb-cut.c"+n,null,...many([1,2,4,1,3][n],m=>i("",`--i:${m}`)))),i(".bb-bars"),h("p.bb-type",hide,`${s.n} — ${s.by} — `.repeat(12)),h("b.bb-jam",hide,"Let's jam")],
  // Everything is gray until the first note
  april:()=>[art(".gray"),art(".color"),i(".ap-wave"),i(".ap-spot")],
  // Cut open, photographed from every side
  dress:()=>[art(".last"),i(".dr-cloth.l"),i(".dr-cloth.r"),...many(4,n=>h("div.dr-shot.s"+n,hide,i(""))),i(".dr-flash")],
  // Down the barrel, then the file
  spy:()=>[i(".sp-dots"),art(".scope"),i(".sp-ring"),h("b.sp-stamp",hide,"Top secret"),i(".sp-tape.a"),i(".sp-tape.b")],
  // One lighter in the dark, and the sign comes on
  smoke:()=>[art(".last"),i(".sm-fire"),h("div.sm-sign",hide,...[..."SUPER"].map((c,n)=>h("b",{style:`--i:${n}`},c)))],
  // The counter stops at 86
  steel:()=>[art(".last"),i(".st-sun"),i(".st-beam"),i(".st-hud"),h("div.st-roll",hide,h("div",{},...many(12,n=>h("b",{},String(n===11?86:(n*37+4)%85+1).padStart(2,"0")))))],
  // Time runs backwards: the pieces fly back together
  glass:()=>[i(".te-wheel"),i(".te-tree"),...many(10,n=>art(".te-bit",`clip-path:polygon(${PIECES[n]});--a:${n*36+18}deg;--i:${n}`)),i(".te-shine")],
  // Every X falls off, one face after another
  water:()=>[art(".wa-deep"),art(".wa-clear"),...many(3,n=>i(".wa-ring",`--i:${n}`)),...many(12,n=>i(".wa-x",`--i:${n};--x:${[14,38,63,87,26,50,75,12,37,62,88,50][n]}%;--y:${[20,14,22,16,48,42,52,78,74,80,72,20][n]}%`))],
  // It fills the sky
  moon:()=>[i(".mo-sky"),i(".mo-moon"),art(".mo-art"),i(".mo-sea"),h("p.mo-words",hide,[..."月が綺麗"].map((c,n)=>h("b",{style:`--i:${n}`},c)))],
  // Blue and pink run into each other, and there's paint everywhere
  petals:()=>[art(".last"),...many(5,n=>i(".ho-paint",`--i:${n};--x:${[50,18,82,30,70][n]}%;--y:${[50,28,34,80,74][n]}%;--p:${["#fff","#ffd84d","#7be0c3","#5bb8ef","#ff8fb8"][n]}`)),art(".ho-half.l"),art(".ho-half.r"),i(".ho-heart")],
  // One breath, one swing: the checkered cloth parts along the cut
  slayer:()=>[art(".last"),i(".kn-cloth.a"),i(".kn-cloth.b")],
  // Red and blue meet
  curse:()=>[art(".cu-art"),i(".cu-void")],
  ninja:()=>[art(".last"),i(".ni-sun"),...many(5,n=>art(".ni-strip",`--i:${n}`))],
  // One window after another, until the whole city is awake
  night:()=>[i(".nt-sky"),i(".nt-moon"),art(".nt-art")],
  // Four strings, four members
  band:()=>[art(".last"),...many(4,n=>art(".ba-col",`--i:${n};--p:${["#ff7fb0","#ffd23f","#4a86ff","#ff4b4b"][n]}`))],
  blade:()=>[art(".last"),art(".bl-half.a"),art(".bl-half.b"),i(".bl-cut")],
  // She wakes up, piece by piece
  boot:()=>[art(".last"),h("div.bo-grid",hide,many(40,n=>i("",`--i:${n*17%40}`))),h("div.bo-bar",hide,h("b",{},"Hello"),i(""))],
  // Behind the glass, in the rain
  rain:()=>[art(".ra-deep"),art(".ra-clear"),i(".ra-bolt")],
  // Gate after gate after gate
  shrine:()=>[art(".last"),...many(9,n=>h("div.to-gate",{style:`--i:${n}`},i(".x"),i(".y"),i(".l"),i(".r"))),i(".ra-bolt")],
  // The counter that shouldn't reach the end
  psycho:()=>[art(".ps-art"),i(".ps-aura"),h("div.ps-count",hide,...["12%","38%","64%","87%","99.9%","100%"].map((c,n)=>h("b",{style:`--i:${n}`},c)))],
  snow:()=>[art(".sn2-art"),i(".sn2-glow")],
  // The board turns over, square by square
  court:()=>[art(".last"),h("div.co-board",hide,many(40,n=>i(((n%8)+(n>>3))%2?".d":"",`--i:${(n%8)+(n>>3)}`))),i(".co-rays")],
  link:()=>[i(".li-white"),art(".li-art"),h("div.li-hp",hide,i(""))],
  // Two names on a page, and an arrow through both
  note:()=>[art(".no-art"),i(".no-page.a"),i(".no-page.b")],
  // A thousand, minus seven
  ghoul:()=>[art(".gh-art"),h("div.gh-count",hide,...[1000,993,986,979,972,965,958,951].map((c,n)=>h("b",{style:`--i:${n}`},String(c))))],
  nova:()=>[art(".last"),i(".nv-rays"),i(".nv-ring"),i(".nv-ring.b")]};

// ---- the drawings. t: seconds since the drop. r(n): always the same number between 0 and 1 for n.
const r=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)},TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
const blob=(x,X,Y,R,color,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");x.globalAlpha=a;x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R)};
const at=(x,X,Y,a,sx,sy,f)=>{x.save();x.translate(X,Y);x.rotate(a);x.scale(sx,sy);f();x.restore()};
const petal=x=>{x.beginPath();x.moveTo(0,-1);x.bezierCurveTo(.9,-.7,.8,.6,0,1);x.bezierCurveTo(-.8,.6,-.9,-.7,0,-1);x.fill()};
const heart=x=>{x.beginPath();x.moveTo(0,.9);x.bezierCurveTo(-1.5,-.1,-.8,-1.2,0,-.45);x.bezierCurveTo(.8,-1.2,1.5,-.1,0,.9);x.fill()};
// Thrown out of one point: speed, drag and gravity. n: which one. Gives where it is after a seconds.
const thrown=(n,a,w,H,{up=0,spread=TAU,v=1,g=.5,from=[.5,.5]})=>{const d=-Math.PI/2+up+(r(n)-.5)*spread,s=Math.min(w,H)*v*(.5+r(n+.4)*1.3),k=(1-Math.exp(-1.8*a))/1.8*1.8;return[from[0]*w+Math.cos(d)*s*k,from[1]*H+Math.sin(d)*s*k+H*g*.3*a*a]};
// Falling across the whole screen, for as long as it lasts
const fall=(n,t,w,H,{speed=.22,wind=.06}={})=>{const y=(r(n)+t*speed*(.6+r(n+.2)*.9))%1.2-.1,x=(r(n+.5)+t*wind*(.5+r(n+.7))+.03*Math.sin(t*1.7+n))%1.1-.05;return[x*w,y*H]};
const DRAW={
  bebop(x,w,H,t,N){ // stars streak past, and a red ship cuts through them
    x.lineCap="round";for(let n=0;n<N;n++){const z=(r(n)+t*.5)%1,a=r(n+.3)*TAU,d=z*z*Math.hypot(w,H)*.62;x.globalAlpha=clamp(z*2)*clamp((t-2)*2);x.strokeStyle="#fff";x.lineWidth=1+2*z;x.beginPath();x.moveTo(w/2+Math.cos(a)*d,H/2+Math.sin(a)*d);x.lineTo(w/2+Math.cos(a)*d*1.12,H/2+Math.sin(a)*d*1.12);x.stroke()}
    const p=(t-2.3)/1.1;if(p>0&&p<1.3){const X=-.2*w+p*1.4*w,Y=H*(.72-.5*p),s=Math.min(w,H)*.13;x.globalAlpha=.9;x.strokeStyle="#ffd9a0";x.lineWidth=s*.12;x.beginPath();x.moveTo(X-w*.7,Y+H*.25);x.lineTo(X,Y);x.stroke();
      at(x,X,Y,-.42*H/w-.12,s,s,()=>{x.globalAlpha=1;x.fillStyle="#d8232a";x.beginPath();x.moveTo(1.5,0);x.lineTo(-.7,-.2);x.lineTo(-1.1,-.85);x.lineTo(-1.2,-.1);x.lineTo(-1.1,.45);x.lineTo(-.4,.22);x.fill();x.fillStyle="#ffe9c9";x.beginPath();x.ellipse(.45,-.04,.3,.09,.05,0,TAU);x.fill()})}},
  april(x,w,H,t,N){ // a keyboard along the bottom: every key that goes down lights up a color, and petals blow through
    const keys=w<700?14:28,k=w/keys,top=H*.86,cols=["#ff8fc0","#ffd86b","#8fd0ff","#b6f0c0","#d6a8ff"];
    for(let n=0;n<keys;n++){let p=0;for(let j=0;j<9;j++){const hitAt=j<2?.02+Math.abs(n-keys/2)*.028+j*.9:1.6+j*.42+r(j*7)*.1,on=j<2||Math.abs(((n+j*5)%11)-(j%5))<1;if(on&&t>hitAt)p=Math.max(p,Math.exp(-2.6*(t-hitAt)))}
      if(p>.03){const g=x.createLinearGradient(0,top,0,top-H*.75);g.addColorStop(0,cols[n%5]);g.addColorStop(1,cols[n%5]+"00");x.globalCompositeOperation="lighter";x.globalAlpha=p*.75;x.fillStyle=g;x.fillRect(n*k+k*.12,top-H*.75,k*.76,H*.75);x.globalCompositeOperation="source-over"}
      x.globalAlpha=1;x.fillStyle="#fbf8f2";x.fillRect(n*k+1,top+p*H*.02,k-2,H);x.globalAlpha=p*.6;x.fillStyle=cols[n%5];x.fillRect(n*k+1,top+p*H*.02,k-2,H)}
    x.globalAlpha=1;x.fillStyle="#15131c";for(let n=0;n<keys;n++)if(![2,6].includes(n%7))x.fillRect(n*k+k*.68,top,k*.62,H*.085);
    for(let n=0;n<N;n++){const [X,Y]=fall(n,t+3,w,H,{speed:.2,wind:.16}),s=6+r(n+.9)*13;x.globalAlpha=clamp(t*2)*.95;x.fillStyle=n%4?"#ffc3da":"#fff0f6";at(x,X,Y,t*2+n,s*Math.cos(t*2.4+n)*.8,s,()=>petal(x))}},
  dress(x,w,H,t,N){ // sequins burst out of the cut, and a needle sews a frame around her
    for(let n=0;n<N*1.6;n++){const [X,Y]=thrown(n,t-.12,w,H,{v:1.1,g:.32,from:[.5,.45]});if(t<.12)break;const s=3+r(n+.6)*6,f=Math.abs(Math.sin(t*(5+r(n)*6)+n));x.globalAlpha=clamp(5-t*.7)*(.35+.65*f);x.fillStyle=["#ffd24d","#ff6fa8","#fff","#ffb3cf","#c9a2ff"][n%5];x.beginPath();x.ellipse(X,Y,s*(.3+f*.7),s,0,0,TAU);x.fill()}
    const p=ease((t-.8)/2.6),m=Math.min(w,H)*.045,W=w-2*m,V=H-2*m,L=2*(W+V),spot=d=>d<W?[m+d,m]:d<W+V?[m+W,m+d-W]:d<2*W+V?[m+W-(d-W-V),m+V]:[m,m+V-(d-2*W-V)];if(p<=0)return;
    x.lineCap="round";x.lineWidth=Math.max(4,m*.16);const step=m*1.05;for(let d=0;d<L*p;d+=step*1.6){const e=[W,W+V,2*W+V].find(c=>c>d&&c<d+step),a=spot(d),b=spot(Math.min(L*p,e??d+step));x.globalAlpha=.35;x.strokeStyle="#4a0f2a";x.beginPath();x.moveTo(a[0],a[1]+3);x.lineTo(b[0],b[1]+3);x.stroke();x.globalAlpha=1;x.strokeStyle="#fff";x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}
    if(p<.999){const a=spot(L*p),b=spot(Math.min(L-1,L*p+20));at(x,...a,Math.atan2(b[1]-a[1],b[0]-a[0])+.25*Math.sin(t*16),m*2.4,m*2.4,()=>{x.fillStyle="#eef3fa";x.beginPath();x.moveTo(1,0);x.lineTo(-.1,-.05);x.lineTo(-.1,.05);x.fill()})}},
  spy(x,w,H,t,N){ // it's raining peanuts
    if(t<1.5)return;for(let n=0;n<N*.75;n++){const a=t-1.5-r(n+.1)*3.5;if(a<0)continue;const [X]=fall(n,a,w,H,{wind:.01}),y=-40+H*(.32*a+.22*a*a),s=9+r(n+.8)*12;if(y>H+40)continue;at(x,X,y,a*(3+r(n)*4)*(n%2?1:-1),s,s,()=>{x.globalAlpha=1;x.fillStyle="#a8672c";x.beginPath();x.arc(-.55,0,.66,0,TAU);x.arc(.6,0,.74,0,TAU);x.fill();x.fillStyle="#e0a35c";x.beginPath();x.arc(-.58,-.08,.52,0,TAU);x.arc(.56,-.08,.6,0,TAU);x.fill();x.strokeStyle="#a8672c";x.lineWidth=.08;x.beginPath();x.moveTo(-.9,-.1);x.lineTo(1,-.1);x.moveTo(-.55,-.45);x.lineTo(-.55,.3);x.moveTo(.6,-.5);x.lineTo(.6,.35);x.stroke()})}},
  smoke(x,w,H,t,N){ // a flame, sparks, and smoke that rolls up over everything
    const f=Math.max(0,1-t/1.5),c=Math.min(w,H);x.globalCompositeOperation="lighter";if(f>0){blob(x,w/2,H*.62,c*(.5+.9*f),"#ffb347",f*.9);at(x,w/2,H*.62,.05*Math.sin(t*30),c*.13*(1+f),c*.42*f*(1+.08*Math.sin(t*41)),()=>{x.globalAlpha=f;x.fillStyle="#fff3c4";x.beginPath();x.moveTo(0,-1.2);x.bezierCurveTo(.9,-.1,.8,.6,0,.7);x.bezierCurveTo(-.8,.6,-.9,-.1,0,-1.2);x.fill()})}
    for(let n=0;n<N;n++){const a=t-r(n+.2)*.3,[X,Y]=thrown(n,a,w,H,{v:.8,g:.5,spread:3.6,from:[.5,.62]}),l=1-a/(1+r(n+.6)*1.4);if(a<0||l<=0)continue;x.globalAlpha=l;x.fillStyle=n%3?"#ff9d3c":"#fff0b8";x.beginPath();x.arc(X,Y,1.5+2.5*l,0,TAU);x.fill()}
    x.globalCompositeOperation="source-over";for(let n=0;n<34;n++){const a=(t*.85+r(n)*6)%6,k=a/6;if(t<a*.8-.4)continue;const X=w*(.5+(r(n+.3)-.5)*(.4+1.1*k)+.05*Math.sin(t*.8+n)),Y=H*(1.05-k*1.15);blob(x,X,Y,c*(.16+.42*k),n%3?"#cfd6e6":"#a9b3cc",.3*Math.sin(Math.PI*k)*clamp(t*2)*(1-.72*clamp((t-1.5)/1.6)))}
    blob(x,w/2,H*.98,c*.05,"#ff5a1f",clamp((t-1)*2)*(.7+.3*Math.sin(t*3)))},
  steel(x,w,H,t,N){ // red spider lilies grow out of the battlefield, and the wind takes them
    const m=w<700?16:34;x.lineCap="round";for(let n=0;n<m;n++){const g=ease((t-1-r(n+.4)*1.3)/1.5);if(g<=0)continue;const X=w*((n+.5)/m+(r(n)-.5)*.05),L=H*(.16+.24*r(n+.7))*g,sway=.12*Math.sin(t*1.8+n*.7)+.08,Y=H+6-L,x1=X+sway*L,s=H*(.035+.035*r(n+.2))*g;
      x.globalAlpha=1;x.strokeStyle="#0c1511";x.lineWidth=3;x.beginPath();x.moveTo(X,H+6);x.quadraticCurveTo(X,H-L*.5,x1,Y);x.stroke();x.strokeStyle=n%3?"#e0202a":"#ff4a3d";x.lineWidth=Math.max(2,s*.11);
      for(let j=0;j<9;j++){const a=-Math.PI*(j/8)+(r(n*9+j)-.5)*.2,q=s*1.25;x.beginPath();x.moveTo(x1,Y);x.quadraticCurveTo(x1+Math.cos(a)*q*1.1,Y+Math.sin(a)*q*.7,x1+Math.cos(a)*q*1.1,Y+Math.sin(a)*q*1.1-q*.35);x.stroke()}}
    for(let n=0;n<N;n++){const k=clamp((t-.9)*1.2);if(!k)break;const X=((r(n)+t*(.2+r(n+.2)*.3))%1.15-.07)*w,Y=((r(n+.5)-t*.03+.03*Math.sin(t*3+n)+2)%1)*H,s=5+r(n+.9)*10;x.globalAlpha=k*.95;x.fillStyle=n%5?"#e3222c":"#ffd9d0";at(x,X,Y,t*3+n,s*.4,s*1.5,()=>petal(x))}
    for(let n=0;n<N;n++){const a=t-.02,l=1-a/(.7+r(n+.6)*.9),[X,Y]=thrown(n+500,a,w,H,{v:1.3,g:.4,from:[.5,.48]});if(a<0||l<=0)continue;x.globalCompositeOperation="lighter";x.globalAlpha=l;x.fillStyle=n%2?"#9fd0ff":"#fff";x.fillRect(X,Y,2+6*l,2);x.globalCompositeOperation="source-over"}},
  glass(x,w,H,t,N){ // a storm of golden butterflies out of the middle
    x.globalCompositeOperation="lighter";for(let n=0;n<N*1.1;n++){const a=t-.1-r(n+.1)*2.2;if(a<0)continue;const d=r(n)*TAU+a*(.5+r(n+.3)*.5)*(n%2?1:-1),R=Math.min(w,H)*(.08+.34*a*(.5+r(n+.2)*.8)),X=w/2+Math.cos(d)*R*1.35,Y=H*.46+Math.sin(d)*R-a*a*4,s=7+r(n+.8)*15,f=Math.abs(Math.cos(a*(9+r(n)*5)))*.9+.1,l=clamp(7-a)*.95;if(X<-40||X>w+40||Y<-40||Y>H+40)continue;
      x.globalAlpha=l;x.fillStyle=["#ffc75a","#ff9a4d","#c79bff","#fff0c2"][n%4];at(x,X,Y,d+Math.PI/2*(n%2?1:-1)+Math.PI/2,s,s,()=>{for(const e of[-1,1]){x.beginPath();x.moveTo(0,.1);x.bezierCurveTo(e*f*.4,-1.3,e*f*1.7,-1,e*f*1.2,0);x.bezierCurveTo(e*f*1.3,.9,e*f*.3,1,0,.1);x.fill()}})}},
  water(x,w,H,t,N){ // fireworks over the river, and their reflections
    x.globalCompositeOperation="lighter";const shots=[[2.2,.24,.24],[2.7,.76,.2],[3.3,.5,.14],[4,.16,.34],[4.4,.86,.32],[5.1,.36,.18],[5.7,.66,.26],[6.4,.5,.2],[7.1,.2,.2],[7.5,.8,.18]],hues=["#ffe28a","#8fd8ff","#ff9ec7","#c4ffb8","#ffffff"];
    shots.forEach(([s,X,Y],j)=>{const u=t-s+.5;if(u>0&&u<.5){x.globalAlpha=.8;x.strokeStyle="#fff";x.lineWidth=3;const y=H*(1-(1-Y)*ease(u*2));x.beginPath();x.moveTo(w*X,y);x.lineTo(w*X,y+H*.06);x.stroke()}const a=t-s;if(a<0||a>2.4)return;const l=1-a/2.4;if(a<.12)blob(x,w*X,H*Y,Math.min(w,H)*.6,"#ffffff",.5);
      for(let n=0;n<N*.62;n++){const d=n*2.39996,R=Math.min(w,H)*(.12+.24*Math.sqrt(r(n+j*50)))*(1-Math.exp(-3*a))*1.25,px=w*X+Math.cos(d)*R,py=H*Y+Math.sin(d)*R+H*.05*a*a;x.globalAlpha=l*(.6+.4*Math.sin(a*30+n));x.strokeStyle=hues[(j+(n%3?0:1))%5];x.lineWidth=2.6*l+.6;x.beginPath();x.moveTo(px,py);x.lineTo(px-Math.cos(d)*R*.1*l,py-Math.sin(d)*R*.1*l-H*.012*a);x.stroke();if(n%2){x.globalAlpha*=.3;x.fillStyle=x.strokeStyle;x.fillRect(px-8,H*2-py*.86-H*.12+4*Math.sin(t*5+n),16,2)}}});
    for(let n=0;n<N;n++){const a=t-.02,l=1-a/1.5,[X,Y]=thrown(n+900,a,w,H,{v:1.05,g:1.4,spread:3.4,from:[.5,.75]});if(l<=0)break;x.globalAlpha=l*.9;x.fillStyle="#d6f3ff";x.beginPath();x.arc(X,Y,2+5*r(n+.3)*l,0,TAU);x.fill()}},
  moon(x,w,H,t,N){ // petals in the moonlight, and its light on the water
    x.globalCompositeOperation="lighter";for(let n=0;n<26;n++){const y=H*(.86+.14*r(n)),k=clamp((t-.6)*.8),W=Math.min(w,H)*(.08+.3*r(n+.4))*(.7+.3*Math.sin(t*2.2+n));x.globalAlpha=k*.4;x.fillStyle="#fff2c0";x.fillRect(w/2-W+20*Math.sin(t+n*2),y,2*W,2)}
    x.globalCompositeOperation="source-over";for(let n=0;n<N;n++){const [X,Y]=fall(n,t+2,w,H,{speed:.13,wind:-.05}),s=6+r(n+.9)*12;x.globalAlpha=clamp(t*1.5)*.95;x.fillStyle=n%3?"#ffd3e2":"#fff4f8";at(x,(X+w)%(w*1.1),Y,t*1.4+n,s*Math.cos(t*1.8+n)*.8,s,()=>petal(x))}},
  petals(x,w,H,t,N){ // hearts and confetti out of where they met
    for(let n=0;n<N*1.5;n++){const j=n%3,a=t-[.32,1.2,2.6][j],[X,Y]=thrown(n,a,w,H,{v:1.05,g:.42,from:[[.5,.5],[.2,.5],[.8,.5]][j]});if(a<0||Y>H+40)continue;const s=6+r(n+.8)*13;x.globalAlpha=clamp(4.5-a);x.fillStyle=["#ff5f9e","#fff","#5bb8ef","#ffd84d","#7be0c3"][n%5];at(x,X,Y,a*(2+r(n)*4)+n,s*(n%2?1:Math.cos(a*7+n)),s,()=>n%2?heart(x):x.fillRect(-.7,-.45,1.4,.9))}}};
const bolt=(x,n,x0,y0,x1,y1,W)=>{x.beginPath();x.moveTo(x0,y0);const L=Math.hypot(x1-x0,y1-y0);for(let j=1;j<9;j++){const k=j/9;x.lineTo(x0+(x1-x0)*k+(r(n*31+j)-.5)*L*.13,y0+(y1-y0)*k+(r(n*17+j)-.5)*L*.13)}x.lineTo(x1,y1);for(const[w,c,a]of[[W*5,"#4aa8ff",.25],[W*2,"#9fd8ff",.7],[W,"#fff",1]]){x.globalAlpha=a;x.lineWidth=w;x.strokeStyle=c;x.stroke()}};
const star5=x=>{x.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,q=j%2?.42:1;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.fill()};
Object.assign(DRAW,{
  slayer(x,w,H,t,N){ // the swing is water, and turns to fire on the way back
    const c=Math.min(w,H);for(const[s,cols,dir]of[[.05,["#0b4fae","#2f8fe6","#9fe0ff","#ffffff"],1],[1.35,["#b01c0c","#ff5a1f","#ffb03a","#fff3c4"],-1]]){const a=t-s,p=ease(a/.8),o=clamp(1-(a-.9)/1.1);if(a<0||o<=0)continue;x.lineCap="round";for(let n=0;n<15;n++){const R=c*(.4+.018*n+.02*Math.sin(t*5+n)),e=-2.6*dir,len=4.6*p*(1-n*.012);x.globalAlpha=o*.9;x.strokeStyle=cols[n%4];x.lineWidth=c*(.011+.016*r(n+3));x.save();x.translate(w/2,H*.52);x.rotate(-.35*dir);x.scale(w/H>1?1.75:1,w/H>1?.95:1.45);x.beginPath();x.arc(0,0,R,e,e+len*dir,dir<0);x.stroke();x.restore()}
      for(let n=0;n<N;n++){const d=(-2.6+4.6*p*r(n))*dir,R=c*(.5+.35*r(n+.4)*a);x.globalAlpha=o*r(n+.2);x.fillStyle=cols[1+n%3];x.beginPath();x.arc(w/2+Math.cos(d)*R*(w/H>1?1.75:1),H*.52+Math.sin(d)*R*(w/H>1?.95:1.45),c*.003+c*.014*r(n+.9),0,TAU);x.fill()}}
    x.globalCompositeOperation="lighter";for(let n=0;n<N&&t>1.5;n++){const X=(r(n)+.03*Math.sin(t*2+n))*w,Y=(1.05-((r(n+.5)+t*(.12+.2*r(n+.2)))%1.1))*H;blob(x,X,Y,4+9*r(n+.7),"#ff9a3c",.8*clamp(t-1.5))}},
  curse(x,w,H,t,N){ // two lights circle each other, fall in, and nothing is left but purple
    const c=Math.min(w,H),p=clamp(t/1.15);x.globalCompositeOperation="lighter";if(p<1){const R=c*.62*(1-p*p),a=t*7;for(const[s,k]of[[0,"#2f7bff"],[Math.PI,"#ff2f45"]]){for(let j=0;j<14;j++){const b=a-j*.11+s;blob(x,w/2+Math.cos(b)*R*1.2,H/2+Math.sin(b)*R*.7,c*(.26-.013*j),k,.5*(1-j/14))}blob(x,w/2+Math.cos(a+s)*R*1.2,H/2+Math.sin(a+s)*R*.7,c*.09,"#ffffff",1)}}
    else{const a=t-1.15,o=clamp(1.7-a);blob(x,w/2,H/2,Math.max(w,H)*(.3+ease(a)*.9),"#8a2bff",o);blob(x,w/2,H/2,c*(.2+a*.3),"#ffffff",o);x.strokeStyle="#d9a8ff";for(let j=0;j<4;j++){const R=Math.max(w,H)*ease((a-j*.12)/1.4);x.globalAlpha=clamp(1-(a-j*.12)/1.3);x.lineWidth=c*.02*(1-j*.2);x.beginPath();x.arc(w/2,H/2,Math.max(0,R),0,TAU);x.stroke()}
      x.lineCap="round";for(let n=0;n<10&&a<1.6;n++)if(r(n+Math.floor(t*9))>.55){const d=r(n)*TAU;bolt(x,n+Math.floor(t*9),w/2,H/2,w/2+Math.cos(d)*w*.6,H/2+Math.sin(d)*H*.6,2)}
      for(let n=0;n<N;n++){const X=r(n)*w,Y=(1.05-((r(n+.5)+t*(.1+.2*r(n+.2)))%1.1))*H;blob(x,X,Y,5+12*r(n+.7),"#a54bff",.7)}}},
  ninja(x,w,H,t,N){ // steel stars cross the screen, and the leaves follow
    const c=Math.min(w,H);for(let n=0;n<9;n++){const a=(t-.04-n*.16)/.55;if(a<0||a>1.15)continue;const L=n%2?-1:1,X=w/2+L*(a-.5)*w*1.4,Y=H*(.12+.76*r(n+.4))+(a-.5)*H*.2*L;x.globalAlpha=.55;x.strokeStyle="#fff";x.lineWidth=3;x.beginPath();x.moveTo(X-L*w*.4,Y-H*.06*L*L);x.lineTo(X,Y);x.stroke();at(x,X,Y,t*28*L,c*.12,c*.12,()=>{x.globalAlpha=1;x.fillStyle="#20242e";x.beginPath();for(let j=0;j<8;j++){const b=j*Math.PI/4,q=j%2?.3:1;x.lineTo(Math.cos(b)*q,Math.sin(b)*q)}x.fill();x.fillStyle="#cdd6e4";x.beginPath();x.arc(0,0,.16,0,TAU);x.fill()})}
    for(let n=0;n<N*1.3;n++){const b=t*(1.1+r(n)*.8)+r(n+.3)*TAU,R=c*(.18+.75*r(n+.6))*(.35+ease(t/2.4)),X=w/2+Math.cos(b)*R*1.4,Y=H*.5+Math.sin(b)*R*.75,s=6+r(n+.9)*12;x.globalAlpha=clamp(t*1.4)*.95;x.fillStyle=["#4fae3a","#8bd04a","#2f8a3e"][n%3];at(x,X,Y,b+n,s*.55,s*1.4,()=>petal(x))}},
  night(x,w,H,t,N){ // windows light up across the city, and the bats come out
    const m=w<700?9:20;for(let n=0;n<m;n++){const W=w/m,T=H*(.26+.34*r(n+.2))*(.55+.45*ease(t/.7))*(1-.8*ease((t-2.7)/1.2)),X=n*W;x.globalAlpha=1;x.fillStyle=n%2?"#0d0b26":"#15123a";x.fillRect(X-1,H-T,W+2,T);const cw=W/5;for(let a=0;a<4;a++)for(let b=0;b<Math.floor(T/(cw*1.7));b++){const on=.15+2.1*r(n*71+a*13+b*7);if(t>on&&r(n+a*3+b*11)>.3){x.globalAlpha=clamp((t-on)*6)*.95;x.fillStyle=["#ffe08a","#ffb7e6","#9fd8ff"][(n+a+b)%3];x.fillRect(X+cw*(a+.65),H-T+cw*(.7+b*1.7),cw*.62,cw*.95)}}}
    for(let n=0;n<N*.6;n++){const a=t-1.1-r(n)*1.5;if(a<0)continue;const X=w*(.5+(r(n+.2)-.5)*2.2*ease(a/2.6)*1.1+.02*Math.sin(t*3+n)),Y=H*(.75-.16*a-.5*r(n+.4)*ease(a/2)),s=8+16*r(n+.7),f=Math.sin(t*(13+r(n)*6)+n);if(Y<-40)continue;x.globalAlpha=1;x.fillStyle="#08061a";at(x,X,Y,0,s,s,()=>{for(const e of[-1,1]){x.beginPath();x.moveTo(0,.2);x.quadraticCurveTo(e*.6,-.9*f-.2,e*1.7,-.7*f);x.quadraticCurveTo(e*1.2,.1,e*.9,.05-.2*f);x.quadraticCurveTo(e*.5,.4,0,.35);x.fill()}})}
    x.globalCompositeOperation="lighter";[.4,1.3,2.2,4,5.6].forEach((s,j)=>{const a=(t-s)/.8;if(a<0||a>1)return;const X=w*(.15+.3*j%1+a*.35),Y=H*(.06+.05*j+a*.16);x.globalAlpha=1-a;x.strokeStyle="#fff";x.lineWidth=2.5;x.beginPath();x.moveTo(X,Y);x.lineTo(X-w*.12,Y-H*.055);x.stroke()})},
  band(x,w,H,t,N){ // the strings are hit, and they don't stop
    const cols=["#ff7fb0","#ffd23f","#4a86ff","#ff4b4b","#ffffff","#ffffff"];x.globalCompositeOperation="lighter";const o=clamp(3.6-t)*.9+.1;for(let j=0;j<6;j++){const y=H*(.2+.12*j),p=Math.max(...[.0,.42,.84,1.26,1.9,2.6,3.3,4.1,5,6].map(s=>t>s+j*.02?Math.exp(-3.2*(t-s-j*.02)):0));for(const[W,a]of[[9,.25],[3,1]]){x.globalAlpha=a*o;x.strokeStyle=cols[j];x.lineWidth=W;x.beginPath();for(let k=0;k<=60;k++){const u=k/60;x.lineTo(u*w,y+Math.sin(Math.PI*u)*Math.sin(u*(9+j*3)+t*46)*H*.085*p)}x.stroke()}}
    x.globalCompositeOperation="source-over";for(let n=0;n<N;n++){const a=t-[.02,.86,1.92][n%3],[X,Y]=thrown(n,a,w,H,{v:1.1,g:.5});if(a<0||Y>H+30)continue;const s=7+r(n+.8)*13;x.globalAlpha=clamp(4-a);x.fillStyle=cols[n%5];at(x,X,Y,a*4+n,s,s,()=>n%2?star5(x):(x.beginPath(),x.ellipse(-.3,.5,.45,.32,-.4,0,TAU),x.fill(),x.fillRect(.02,-1,.16,1.5)))}},
  blade(x,w,H,t,N){ // lightning down the blade
    x.lineCap="round";x.lineJoin="round";x.globalCompositeOperation="lighter";for(let n=0;n<9;n++){const s=n*.23,a=t-s;if(a<0||a>.34)continue;const X=w*(.08+.84*r(n+.3));bolt(x,n*5+Math.floor(a*14),X,-10,X+(r(n)-.5)*w*.35,H*(.6+.45*r(n+.5)),4*(1-a*2.4)+1)}
    for(let n=0;n<14;n++){const s=.55+n*.09,a=(t-s)/.26;if(a<0||a>1)continue;const d=r(n+.2)*Math.PI,X=w*(.25+.5*r(n)),Y=H*(.25+.5*r(n+.6)),L=Math.max(w,H)*.6*ease(a*1.5);x.globalAlpha=1-a;x.strokeStyle="#e6f6ff";x.lineWidth=7*(1-a);x.beginPath();x.moveTo(X-Math.cos(d)*L,Y-Math.sin(d)*L);x.lineTo(X+Math.cos(d)*L,Y+Math.sin(d)*L);x.stroke()}
    for(let n=0;n<N;n++){const X=r(n)*w+Math.sin(t*2+n)*12,k=(r(n+.5)+t*(.25+.35*r(n+.2)))%1.1;blob(x,X,(1.05-k)*H,(1-k*.8)*Math.min(w,H)*.05*(.5+r(n+.7)),n%3?"#2f8bff":"#8fe0ff",.6*clamp(t-.6))}},
  boot(x,w,H,t,N){ // ribbons and feathers when she opens her eyes
    x.lineCap="round";for(let j=0;j<4;j++){const p=ease((t-1.2-j*.15)/1.6);if(p<=0)continue;x.globalAlpha=.85;x.strokeStyle=["#ff9ec7","#fff","#c3b0ff","#ffd0e4"][j];x.lineWidth=Math.min(w,H)*(.03-.005*j);x.beginPath();for(let k=0;k<=50*p;k++){const u=k/50;x.lineTo(-20+u*(w+40),H*(.18+.17*j)+Math.sin(u*7+t*1.4+j*1.7)*H*.09)}x.stroke()}
    for(let n=0;n<N*.8;n++){const [X,Y]=fall(n,t,w,H,{speed:.12,wind:.03}),s=9+14*r(n+.9);x.globalAlpha=clamp((t-1.3)*1.4)*.95;x.fillStyle=n%4?"#fff":"#ffd3e6";at(x,X,Y,Math.sin(t*1.5+n)*.9+n,s*.42,s*1.3,()=>petal(x))}},
  rain(x,w,H,t,N){ // it pours, and drops run down the glass
    x.lineCap="round";const o=t<2.2?1:.55;for(let n=0;n<N*2.6;n++){const v=1.5+r(n+.2)*1.4,y=((r(n)+t*v)%1.2-.1)*H,X=(r(n+.5)*1.2-.1)*w-y*.08,L=H*(.05+.07*r(n+.7));x.globalAlpha=o*(.25+.5*r(n+.4));x.strokeStyle="#cfe6ff";x.lineWidth=1+1.6*r(n+.3);x.beginPath();x.moveTo(X,y);x.lineTo(X-L*.08,y+L);x.stroke()}
    for(let n=0;n<N*.5;n++){const k=(r(n)+t*(.05+.12*r(n+.4)))%1,X=r(n+.6)*w+6*Math.sin(k*20+n),Y=k*H*1.1,s=4+9*r(n+.8);x.globalAlpha=.55;x.strokeStyle="#e8f4ff";x.lineWidth=s*.5;x.beginPath();x.moveTo(X,Y-H*.09);x.lineTo(X,Y);x.stroke();x.fillStyle="#f4faff";x.globalAlpha=.85;x.beginPath();x.ellipse(X,Y,s*.6,s,0,0,TAU);x.fill()}
    x.strokeStyle="#dff0ff";for(let n=0;n<N*.6;n++){const a=(t*1.6+r(n)*5)%1,X=r(n+Math.floor(t*1.6+r(n)*5))*w,Y=H*(.84+.15*r(n+.3));x.globalAlpha=(1-a)*.7;x.lineWidth=1.5;x.beginPath();x.ellipse(X,Y,a*34,a*9,0,0,TAU);x.stroke()}},
  shrine(x,w,H,t,N){ // paper charms in the wind of it
    for(let n=0;n<N*.7;n++){const z=((r(n)+t*.38)%1),b=r(n+.3)*TAU,d=z*z*Math.max(w,H)*.75,s=(4+22*z*z)*(.7+r(n+.6)*.6);x.globalAlpha=clamp(z*4)*clamp(t*3)*clamp((8-t)/2);at(x,w/2+Math.cos(b)*d,H*.48+Math.sin(b)*d,b+t*2+n,s*.55*Math.cos(t*4+n),s*1.25,()=>{x.fillStyle="#fffdf2";x.fillRect(-1,-1,2,2);x.fillStyle="#d8232a";x.fillRect(-.16,-.7,.32,1.4);x.fillRect(-.6,-.35,1.2,.22)})}},
  psycho(x,w,H,t,N){ // everything that isn't nailed down starts to float
    const c=Math.min(w,H);x.globalCompositeOperation="lighter";for(let j=0;j<7;j++){const p=(t*.55+j/7)%1;x.globalAlpha=(1-p)*.8*clamp(3.2-t*.35);x.strokeStyle=`hsl(${j*52+t*80} 100% 62%)`;x.lineWidth=c*.03*(1-p)+2;x.beginPath();for(let k=0;k<=72;k++){const b=k/72*TAU,R=Math.max(w,H)*.7*p*(1+.09*Math.sin(b*7+t*5+j)+.05*Math.sin(b*13-t*7));x.lineTo(w/2+Math.cos(b)*R,H*.48+Math.sin(b)*R)}x.stroke()}
    x.globalCompositeOperation="source-over";for(let n=0;n<N*.6;n++){const s=c*(.012+.04*r(n+.7)),a=ease((t-.1-r(n)*1.2)/2.4),X=w*r(n+.2),Y=H*(1.1-a*(.25+.9*r(n+.5)))+Math.sin(t*2+n)*8;if(a<=0)continue;x.globalAlpha=1;at(x,X,Y,t*(r(n)-.5)*2+n,s,s,()=>{x.fillStyle=n%2?"#3a3550":"#55507a";x.beginPath();for(let j=0;j<7;j++){const b=j/7*TAU;x.lineTo(Math.cos(b)*(.7+.5*r(n*7+j)),Math.sin(b)*(.7+.5*r(n*3+j)))}x.fill()})}},
  snow(x,w,H,t,N){ // strings of lights come on, and it starts to snow
    const cols=["#ffd84d","#ff5a5a","#6fe39a","#7cc4ff","#ff9ede"];for(let j=0;j<3;j++){const y0=H*(.04+.1*j),m=w<700?9:19;x.globalAlpha=1;x.strokeStyle="#12301f";x.lineWidth=3;x.beginPath();const Y=u=>y0+Math.sin(((u*3+j*.33)%1)*Math.PI)*H*.1;for(let k=0;k<=90;k++)x.lineTo(k/90*w,Y(k/90));x.stroke();x.save();x.globalCompositeOperation="lighter";for(let n=0;n<m;n++){const u=(n+.5)/m,on=t>.05+(n+j*4)*.045,g=on?.65+.35*Math.sin(t*6+n*2+j):0;if(!g)continue;blob(x,u*w,Y(u)+7,Math.min(w,H)*.065*g,cols[(n+j)%5],.95);blob(x,u*w,Y(u)+7,9,"#ffffff",1)}x.restore()}
    x.fillStyle="#fff";for(let n=0;n<N*2;n++){const [X,Y]=fall(n,t,w,H,{speed:.14,wind:.03});x.globalAlpha=clamp((t-.3)*1.2)*(.5+.5*r(n+.1));x.beginPath();x.arc(X,Y,1.5+5*r(n+.9)**2,0,TAU);x.fill()}
    const p=ease((t-1.1)/.6);if(p>0&&t<2.9){at(x,w/2,H*.4,(1-p)*3,Math.min(w,H)*.24*p,Math.min(w,H)*.24*p,()=>{x.globalAlpha=clamp((2.9-t)*3);x.fillStyle="#ffe27a";star5(x)});blob(x,w/2,H*.4,Math.min(w,H)*.7,"#ffe27a",.6*clamp((2.9-t)*3)*p)}},
  court(x,w,H,t,N){ // both sides open fire, with hearts
    for(let n=0;n<N*1.2;n++){const L=n%2?1:-1,a=t-1-r(n+.1)*2.6;if(a<0)continue;const X=w*(L<0?0:1)-L*a*w*(.35+.5*r(n)),Y=H*(.92-(.9+.5*r(n+.4))*a+.62*a*a),s=7+15*r(n+.8);if(Y>H+30||X<-40||X>w+40)continue;x.globalAlpha=.95;x.fillStyle=L<0?"#ff3d63":"#ffd9a0";at(x,X,Y,Math.sin(a*4+n)*.5,s,s,()=>heart(x))}},
  link(x,w,H,t,N){ // LINK START: through the tunnel, and out the other side
    const o=clamp((2.1-t)*2.4),D=Math.max(w,H);if(o>0){x.lineCap="butt";for(let n=0;n<N*3;n++){const z=(r(n)+t*(.9+.5*r(n+.2))+t*t*.3)%1,b=r(n+.3)*TAU,q=z**3,R0=D*.04+D*q*.95,R1=R0+D*(.02+.3*q);x.globalAlpha=o*clamp(z*3);x.strokeStyle=["#ff3b5c","#ffd23f","#2fd07a","#2f9bff","#a04bff","#111827"][n%6];x.lineWidth=2+D*.022*q;x.beginPath();x.moveTo(w/2+Math.cos(b)*R0,H/2+Math.sin(b)*R0);x.lineTo(w/2+Math.cos(b)*R1,H/2+Math.sin(b)*R1);x.stroke()}}
    for(let n=0;n<N;n++){const a=t-1.9,[X,Y]=thrown(n,a,w,H,{v:1.2,g:-.25});if(a<0)break;const s=5+13*r(n+.8);x.globalAlpha=clamp(4-a)*.9;x.fillStyle=n%3?"#8fe3ff":"#fff";at(x,X,Y,a*3+n,s*Math.abs(Math.cos(a*3+n))+1,s,()=>{x.beginPath();x.moveTo(0,-1);x.lineTo(.9,.6);x.lineTo(-.8,.5);x.fill()})}},
  note(x,w,H,t,N){ // the arrow lands, and love is everywhere, ready or not
    const p=ease((t-.75)/.3),c=Math.min(w,H);if(t<2.4){x.globalAlpha=clamp((2.4-t)*3);const b=ease(t/.4)*(1+.06*Math.sin(t*16));for(const[e,k]of[[-1,"#ff5f9e"],[1,"#b98cff"]]){x.fillStyle=k;at(x,w/2+e*c*.2,H*.42,e*.12,c*.21*b,c*.21*b,()=>heart(x))}
      if(t>.75){const X=-.4*w+p*w*1.2;x.strokeStyle="#fff7d9";x.lineCap="round";x.lineWidth=c*.022;x.beginPath();x.moveTo(X-w*.55,H*.42+w*.1);x.lineTo(X,H*.42-w*.03);x.stroke();x.fillStyle="#ffd23f";at(x,X,H*.42-w*.03,-.23,c*.06,c*.06,()=>{x.beginPath();x.moveTo(1.3,0);x.lineTo(-.7,-.8);x.lineTo(-.7,.8);x.fill()})}}
    for(let n=0;n<N*1.4;n++){const a=t-1-r(n+.1)*.4,[X,Y]=thrown(n,a,w,H,{v:1,g:.25,from:[.5,.42]});if(a<0||Y>H+30)continue;const s=6+14*r(n+.8);x.globalAlpha=clamp(5-a);x.fillStyle=["#ff5f9e","#fff","#ffb3d1","#b98cff"][n%4];at(x,X,Y,Math.sin(a*3+n)*.7,s,s,()=>heart(x))}},
  ghoul(x,w,H,t,N){ // they tear out of the dark, one after another
    const c=Math.min(w,H);x.lineCap="round";x.lineJoin="round";for(let j=0;j<8;j++){const L=j%2?1:-1,p=ease((t-.05-j*.13)/.9)*(1-ease((t-2.4)/.8));if(p<=0)continue;const y0=H*(.62+.05*(j>>1)),X=u=>w/2+L*u*w*.62*(.7+.12*j%.5),Y=u=>y0-Math.sin(u*(2.2+.35*j)+t*1.5+j)*H*(.1+.33*u)-u*H*(.12*(j%4)-.06);for(const[W,k]of[[1,"#4a0310"],[.72,"#b80f22"],[.26,"#ff5a5f"]]){for(let k2=0;k2<22*p;k2++){const u=k2/22;x.globalAlpha=1;x.strokeStyle=k;x.lineWidth=Math.max(1,c*.085*(1-u*.93)*W);x.beginPath();x.moveTo(X(u),Y(u));x.lineTo(X(u+1/22),Y(u+1/22));x.stroke()}}}
    for(let n=0;n<N;n++){const X=r(n)*w,k=(r(n+.5)+t*(.09+.15*r(n+.2)))%1.1;x.globalAlpha=.9*clamp(t);x.fillStyle=n%3?"#c11428":"#0c0508";at(x,X+20*Math.sin(t+n),k*H,t*2+n,4+6*r(n+.8),8+10*r(n+.3),()=>petal(x))}},
  nova(x,w,H,t,N){ // a star goes off
    const c=Math.min(w,H);x.globalCompositeOperation="lighter";const f=clamp(1.3-t);if(f)blob(x,w/2,H*.46,Math.max(w,H)*(.25+t*.5),"#fff2c0",f);x.lineCap="round";for(let n=0;n<N*2.2;n++){const a=t-[.02,.02,1.4,2.95][n%4],l=1-a/(1.5+1.6*r(n+.6)),[X,Y]=thrown(n,a,w,H,{v:1.35,g:.35,from:[.5,.46]}),[U,V]=thrown(n,Math.max(0,a-.06),w,H,{v:1.35,g:.35,from:[.5,.46]});if(a<0||l<=0)continue;x.globalAlpha=l;x.strokeStyle=["#ffd23f","#ffffff","#ff8a3d","#7fd4ff"][n%4];x.lineWidth=1.5+3.5*l;x.beginPath();x.moveTo(U,V);x.lineTo(X,Y);x.stroke()}
    for(let n=0;n<N*.6;n++){const f2=.5+.5*Math.sin(t*4+n*3),X=r(n)*w,Y=r(n+.5)*H*.8,s=c*.02*f2;x.globalAlpha=f2*clamp(t-1);x.strokeStyle="#fff7d9";x.lineWidth=2;x.beginPath();x.moveTo(X-s,Y);x.lineTo(X+s,Y);x.moveTo(X,Y-s);x.lineTo(X,Y+s);x.stroke()}}});
function drawing(k,since){
  const c=h("canvas.g-draw",hide),x=c.getContext("2d"),f=DRAW[k];
  const go=()=>{if(!c.isConnected)return;const w=innerWidth,H=innerHeight,q=Math.min(1.5,devicePixelRatio||1);if(c.width!==Math.round(w*q)){c.width=Math.round(w*q);c.height=Math.round(H*q)}
    x.setTransform(q,0,0,q,0,0);x.globalCompositeOperation="source-over";x.globalAlpha=1;x.clearRect(0,0,w,H);const t=since();if(t>=0){x.save();f(x,w,H,t,w<700?46:90);x.restore()}requestAnimationFrame(go)};
  if(!calm())requestAnimationFrame(go);return c}

// k: which one (q.t). since(): seconds from the drop. The 10 lands about three seconds in, and stays until the bidding.
export const CRASH=5.6; // seconds from the drop to the moment the 10s become one
export function grand(k,{song,title,claim,since,tag,tens}){
  const name=h("h1.g-name",{style:`--fit:${title.length>30?.58:title.length>17?.76:1}`},h("span",{},title)),by=h("p.g-song",{},h("b",{},song.n),` ${song.by}`),who=h("p.g-who",{role:"status"},claim);
  return[h("div.g-scene",hide,...LAYERS[k](song)),drawing(k,since),i(".g-shade"),
    tens&&h("div.g-tens",hide,...tens.map(([n,c],j)=>h("div",{style:`--i:${j};--n:${tens.length};--c:${c}`},h("b",{},"10"),h("span",{style:`--fit:${Math.min(1,7/n.length).toFixed(2)}`},n)))),tens&&drawing("nova",()=>since()-CRASH),tens&&i(".g-crash"),
    h("div.g-lock",{},tens?h("div.g-ten",{"aria-label":"10 out of 10"},h("b",hide,"10"),h("span",hide,"/10")):h("p.g-tag",{},tag),name,who,by)]}
