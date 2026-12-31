// Draws the fight at the end of a playlist draft. frame(t) paints one moment from the time alone, so everyone sees the same fight and a refresh lands in the middle of it.
// Every hit has a wind-up, lands at LAND of its time, freezes for a moment, and then the card that hit goes back. The five moves look different (HITS).
import {KO,LAND,timeline} from "./fight.js";
import {REWARD} from "./twists.js";

const {PI,sin,cos,abs,min,max,floor,sqrt,hypot,atan2}=Math,TAU=PI*2,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,part=(x,a,b)=>clamp((x-a)/(b-a));
const out3=x=>1-(1-x)**3,in3=x=>x**3,soft=x=>x*x*(3-2*x),back=x=>1+2.7*(x-1)**3+1.7*(x-1)**2;
const rnd=n=>{const x=sin(n*127.1+311.7)*43758.5453;return x-floor(x)},span=(n,a,b)=>a+(b-a)*rnd(n);
export const MOVE_COLOR={hype:"#ff7a1a",chill:"#38d0ff",sad:"#5b7bff",fun:"#ffd60a",eerie:"#c04bff"};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),alpha=(c,a)=>`rgba(${rgb(c).join()},${a})`,dark=(c,k)=>`rgb(${rgb(c).map(x=>Math.round(x*k)).join()})`;
const FREEZE={hit:70,back:150,big:140,crit:190,miss:0,heal:0},SIZE={hit:1,back:1.35,big:1.5,crit:1.9};

// What every moment starts from: which song stands on each side and what it has left
export function script(f){
  const tl=timeline(f),hp=f.teams.map(t=>t.songs.map(s=>s.max)),kos=f.teams.map(()=>0);
  for(const [n,x] of tl.l.entries()){const {c,h}=x,side=h&&(h.by===c.a?0:1);x.n=n;x.on=[{t:c.a,j:c.i},{t:c.b,j:c.j}];if(x.k==="in"&&c.stay!=null){const o=x.on.find(o=>o.t===c.stay);hp[o.t][o.j]+=c.rest}for(const o of x.on){o.key=o.t+"_"+o.j;o.s=f.teams[o.t].songs[o.j];o.from=hp[o.t][o.j]}
    if(x.k==="hit"){x.side=side;x.hurt=h.k==="heal"?side:1-side;const o=x.on[x.hurt];hp[o.t][o.j]=h.hp;x.move=x.on[side].s.move;x.land=x.at+x.len*LAND}
    if(x.k==="ko"){x.side=side;x.hurt=1-side;kos[h.by]+=KO+(x.on[1-side].s.bounty?REWARD:0);x.move=x.on[side].s.move}
    if(x.k==="in")x.fresh=x.on.map(o=>c.stay!==o.t);
    for(const o of x.on)o.to=hp[o.t][o.j];x.pts=[...kos];x.last=x.c===f.clashes.at(-1);x.fin=n===tl.l.length-1;x.win=f.teams[c.a].uid===f.rank[0]?0:1}
  return tl}

export function brawl(f,{colors,art,calm=false}){
  const tl=script(f),el=document.createElement("canvas"),g=el.getContext("2d"),cards=new Map();let W=0,H=0,D=1,u=1,cw=0,ch=0;
  el.className="bw-c";el.setAttribute("aria-hidden","true");
  // ---- a card, painted once: the picture, a frame in its player's color, and its cracks
  const card=o=>{let c=cards.get(o.key);if(c)return c;const img=new Image(),pic=document.createElement("canvas"),w=pic.width=320,h=pic.height=480,q=pic.getContext("2d"),col=colors[o.t];
    const paint=()=>{q.clearRect(0,0,w,h);q.save();q.beginPath();q.roundRect(0,0,w,h,22);q.clip();q.fillStyle=dark(col,.35);q.fillRect(0,0,w,h);if(img.naturalWidth){const k=max(w/img.naturalWidth,h/img.naturalHeight),a=img.naturalWidth*k,b=img.naturalHeight*k;q.drawImage(img,(w-a)/2,(h-b)/2,a,b)}
      const v=q.createLinearGradient(0,0,w,h);v.addColorStop(0,"#ffffff40");v.addColorStop(.3,"#fff0");v.addColorStop(1,"#00000055");q.fillStyle=v;q.fillRect(0,0,w,h);q.restore();q.lineWidth=14;q.strokeStyle=col;q.beginPath();q.roundRect(7,7,w-14,h-14,17);q.stroke();q.lineWidth=3;q.strokeStyle="#fff";q.beginPath();q.roundRect(14,14,w-28,h-28,11);q.stroke();
      if(o.s.bounty||o.s.boost){q.fillStyle=o.s.bounty?"#ffd60a":"#37e07f";q.fillRect(0,h-92,w,92);q.fillStyle="#0b0714";q.font="800 40px Unbounded,system-ui,sans-serif";q.textAlign="center";q.textBaseline="middle";q.fillText(o.s.bounty?"Bounty +10":"2x health",w/2,h-45,w-34)}};
    paint();img.onload=paint;img.src=art(o.s);
    const seed=o.t*31+o.j*7+3,X=4,Y=6,p=(i,j)=>[(i/X+(i&&i<X?span(seed+i*13+j*29,-.09,.09):0))-.5,(j/Y+(j&&j<Y?span(seed+i*17+j*41,-.06,.06):0))-.5],shards=[];
    for(let i=0;i<X;i++)for(let j=0;j<Y;j++){const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);for(const l of rnd(seed+i*3+j*5)<.5?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]])shards.push({l,x:(l[0][0]+l[1][0]+l[2][0])/3,y:(l[0][1]+l[1][1]+l[2][1])/3})}
    const cracks=[0,1,2,3,4,5,6].map(i=>{let x=span(seed+i,-.1,.25),y=span(seed+i*2,-.2,.15),a=i/7*TAU+span(seed+i*5,-.3,.3);const l=[[x*.2,y*.2]];for(let k=0;k<5;k++){a+=span(seed+i*11+k,-.7,.7);x=l.at(-1)[0]+cos(a)*.13;y=l.at(-1)[1]+sin(a)*.09;l.push([clamp(x,-.5,.5),clamp(y,-.5,.5)])}return l});
    cards.set(o.key,c={pic,shards,cracks,seed});return c};
  const put=(o,p,{ghost,flat}={})=>{const c=card(o);g.save();g.translate(p.x,p.y);g.rotate(p.r||0);g.scale(p.sx??1,p.sy??1);g.globalAlpha=(p.a??1)*(ghost??1);
    if(flat){g.fillStyle=flat;g.beginPath();g.roundRect(-cw/2,-ch/2,cw,ch,cw*.07);g.fill();g.restore();return}
    if(ghost)g.globalCompositeOperation="lighter";g.drawImage(c.pic,-cw/2,-ch/2,cw,ch);
    if(!ghost){const left=p.hp??1,n=left<.25?7:left<.5?4:left<.75?2:0;if(n){g.lineJoin="round";for(const [w,s] of[[5*u,"#0b0914"],[1.8*u,"#fff"]]){g.lineWidth=w;g.strokeStyle=s;g.beginPath();for(const l of c.cracks.slice(0,n))l.forEach(([x,y],i)=>g[i?"lineTo":"moveTo"](x*cw,y*ch));g.stroke()}}
      if(p.flash>0){g.globalAlpha=p.flash;g.fillStyle="#fff";g.beginPath();g.roundRect(-cw/2,-ch/2,cw,ch,cw*.07);g.fill()}}
    g.restore()};
  // ---- effects. age: ms since they began. s: size.
  const poly=(l,fill)=>{g.beginPath();l.forEach(([x,y],i)=>g[i?"lineTo":"moveTo"](x,y));g.closePath();g.fillStyle=fill;g.fill()};
  const star=(x,y,r,n,seed,fill,inner=.36)=>poly(Array.from({length:n*2},(_,i)=>{const a=i/n/2*TAU+rnd(seed)*3,k=i%2?inner*span(seed+i,.8,1.2):span(seed+i,.6,1.25);return[x+cos(a)*r*k,y+sin(a)*r*k]}),fill);
  const burst=(x,y,age,s,col,seed)=>{if(age<0||age>520)return;const p=age/520,grow=out3(part(age,0,110)),fade=1-part(age,120,330);
    if(fade>0){g.save();g.globalAlpha=fade;star(x,y,150*u*s*(.45+.55*grow),11,seed,col);star(x,y,112*u*s*(.45+.55*grow),11,seed+1,"#ffe9a8");star(x,y,78*u*s*(.45+.55*grow),9,seed+2,"#fff");g.restore()}
    g.save();g.globalCompositeOperation="lighter";g.lineWidth=max(1,20*u*s*(1-p)**2);g.strokeStyle=alpha(col,.9*(1-p));g.beginPath();g.ellipse(x,y,210*u*s*out3(p),165*u*s*out3(p),0,0,TAU);g.stroke();
    for(let i=0;i<floor(12+9*s);i++){const a=span(seed+i*3,0,TAU),v=span(seed+i*7,130,330)*u*s,d=v*out3(p),l=v*.28*(1-p),X=x+cos(a)*d,Y=y+sin(a)*d+90*u*p*p;poly([[X+cos(a)*l,Y+sin(a)*l],[X-sin(a)*4*u*(1-p),Y+cos(a)*4*u*(1-p)],[X-cos(a)*l*.5,Y-sin(a)*l*.5],[X+sin(a)*4*u*(1-p),Y-cos(a)*4*u*(1-p)]],i%3?col:"#fff")}g.restore()};
  // One cut: a blade of light that opens along its length and closes again
  const slash=(x,y,age,a,len,col,wide=1)=>{if(age<0||age>380)return;const open=out3(part(age,0,70)),shut=in3(part(age,110,380)),l=len*u,w=30*u*wide*(1-shut);g.save();g.translate(x,y);g.rotate(a);g.globalCompositeOperation="lighter";
    for(const [k,c,z] of[[2.3,alpha(col,.5),1.05],[1.2,col,1],[.55,"#fff",.97]]){const s=-l*z/2+l*z*shut*.6,e=-l*z/2+l*z*open;if(e<=s)continue;g.beginPath();g.moveTo(s,0);g.quadraticCurveTo((s+e)/2,-w*k-34*u*wide,e,0);g.quadraticCurveTo((s+e)/2,w*k*.5-34*u*wide,s,0);g.fillStyle=c;g.fill()}g.restore()};
  const beam=(x,y,X,Y,on,off,col,s,t)=>{if(on<=0||off>=1)return;const a=atan2(Y-y,X-x),l=(hypot(X-x,Y-y)+(on>=1?W:0))*on,w=64*u*s*(1-in3(off))*(1+.12*sin(t/17));g.save();g.translate(x,y);g.rotate(a);g.globalCompositeOperation="lighter";
    for(const [k,c] of[[2,alpha(col,.28)],[1.25,alpha(col,.75)],[.62,"#fff"]]){const h=w*k/2;g.beginPath();g.moveTo(0,-h*.35);g.quadraticCurveTo(h*1.4,-h*1.15,h*2.6,-h);for(let i=1;i<=10;i++)g.lineTo(h*2.6+(l-h*2.6)*i/10,-h*(1+.1*sin(i*2.1-t/28)));g.lineTo(l+h*.7,0);for(let i=10;i>0;i--)g.lineTo(h*2.6+(l-h*2.6)*i/10,h*(1+.1*sin(i*1.7+t/25)));g.quadraticCurveTo(h*1.4,h*1.15,0,h*.35);g.closePath();g.fillStyle=c;g.fill()}g.restore()};
  const orb=(x,y,p,r,col,t)=>{if(p<=0)return;g.save();g.globalCompositeOperation="lighter";const R=r*u*p*(1+.08*sin(t/22)),v=g.createRadialGradient(x,y,0,x,y,R*2.4);v.addColorStop(0,"#fff");v.addColorStop(.3,col);v.addColorStop(1,alpha(col,0));g.fillStyle=v;g.fillRect(x-R*2.4,y-R*2.4,R*4.8,R*4.8);
    g.strokeStyle=col;for(let i=0;i<9;i++){const k=(t/330+rnd(i))%1,a=i/9*TAU+rnd(i+4),d=R*(4.6*(1-k)+.7);g.globalAlpha=k*.9;g.lineWidth=3.5*u*k;g.beginPath();g.moveTo(x+cos(a)*d,y+sin(a)*d);g.lineTo(x+cos(a)*(d+38*u*k),y+sin(a)*(d+38*u*k));g.stroke()}g.restore()};
  // Three claws of shadow
  const claw=(x,y,age,dir,s,col)=>{for(let i=0;i<3;i++)slash(x+(i-1)*46*u*s*dir,y+(i-1)*14*u,age-i*28,PI/2+dir*.42,330*s,col,.95)};
  const lines=(x,y,p,col,seed,n=64)=>{if(p<=0||calm)return;const R=hypot(W,H);g.save();g.globalAlpha=min(1,p*1.5);g.fillStyle=col;g.beginPath();for(let i=0;i<n;i++){const a=(i+rnd(seed+i))/n*TAU,w=span(seed+i*3,.006,.026),r=min(W,H*1.5)*span(seed+i*7,.32,.6)*(1.35-.4*p);g.moveTo(x+cos(a)*r,y+sin(a)*r);g.lineTo(x+cos(a-w)*R,y+sin(a-w)*R);g.lineTo(x+cos(a+w)*R,y+sin(a+w)*R)}g.fill();g.restore()};
  // Flames around a card
  const aura=(p,col,s,t,seed)=>{if(s<=0)return;g.save();g.translate(p.x,p.y);g.rotate(p.r||0);g.globalCompositeOperation="lighter";const n=30,at=(i,k)=>{const a=i/n*TAU,x=cos(a),y=sin(a),b=1/max(abs(x)/(cw*.5),abs(y)/(ch*.5)),fl=(i%2?.35+.65*abs(sin(t/90+i*1.9+seed)):0)*(y<0?1.5:.6);return[x*b*(1.04+.05*k),y*b*(1.03+.04*k)-fl*62*u*s*k]};
    for(const [k,a] of[[1.35,.2],[.95,.38],[.5,.6]]){const l=Array.from({length:n},(_,i)=>at(i,k));g.beginPath();l.forEach(([x,y],i)=>{const [X,Y]=l[(i+1)%n];i?g.quadraticCurveTo(x,y,(x+X)/2,(y+Y)/2):g.moveTo((x+X)/2,(y+Y)/2)});g.closePath();g.fillStyle=alpha(col,a*min(1,s));g.fill()}g.restore()};
  const ring=(x,y,age,s,col)=>{if(age<0||age>460)return;const p=age/460;g.save();g.globalCompositeOperation="lighter";for(const k of[1,.66]){g.strokeStyle=alpha(k===1?col:"#ffffff",(1-p)*.9);g.lineWidth=16*u*s*(1-p)*k;g.beginPath();g.ellipse(x,y,330*u*s*out3(p)*k,62*u*s*out3(p)*k,0,0,TAU);g.stroke()}
    for(let i=0;i<14;i++){const d=span(i*5+7,-1,1),h=span(i*3+2,.4,1);g.globalCompositeOperation="source-over";g.fillStyle=alpha("#cfc6e6",(1-p)*.5);g.beginPath();g.arc(x+d*300*u*s*out3(p),y-h*80*u*s*sin(p*PI*.8),(9+15*h)*u*s*(1-p*.6),0,TAU);g.fill()}g.restore()};
  const rubble=(x,y,age,s)=>{if(age<0||age>800)return;const p=age/800;for(let i=0;i<13;i++){const v=span(i*9+1,-1,1),h=span(i*4+3,.5,1),X=x+v*300*u*s*p**.7,Y=y-h*300*u*s*(p*2.2-2.6*p*p),r=span(i*7+2,7,20)*u*s;if(Y>y+30*u)continue;g.save();g.translate(X,Y);g.rotate(v*9*p);poly([[-r,-r*.4],[r*.2,-r],[r,r*.3],[-r*.3,r]],i%2?"#4b3d63":"#2a2039");g.restore()}};
  const word=(txt,x,y,size,fill,p,tilt=-.08)=>{if(p<=0||p>=1)return;const s=p<.12?mix(2.1,1,out3(p/.12)):1;g.save();g.translate(x,y-34*u*out3(p));g.rotate(tilt);g.scale(s,s);g.globalAlpha=1-part(p,.76,1);g.font=`800 ${size}px Unbounded,system-ui,sans-serif`;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";g.lineWidth=size*.26;g.strokeStyle="#0b0914";g.strokeText(txt,0,0);g.fillStyle=fill;g.fillText(txt,0,0);g.restore()};

  const home=s=>({x:W/2+(s?1:-1)*(W>700?min(W*.24,cw*1.4):W*.27),y:H*.5});
  const idle=(s,t)=>{const h=home(s);return{...h,y:h.y+sin(t/520+s*2)*7*u,r:(s?1:-1)*.035+sin(t/700+s)*.012}};
  // The card that hits, up to the moment it lands (q: 0 to 1) and after it (r: 0 to 1)
  const HITS={
    // Up, and down on their head
    hype:(a,b,q,r,dir,big)=>{const top={x:mix(a.x,b.x,.75),y:-ch*.5},over={x:b.x-dir*cw*.25,y:b.y-ch*.42};if(!big)return dash(a,b,q,r,dir);if(q<1)return q<.6?{x:mix(a.x,top.x,out3(part(q,.16,.6))),y:mix(a.y+30*u*soft(part(q,0,.16)),top.y,out3(part(q,.16,.6))),r:dir*.2*q,sx:.94,sy:1.08}:{x:mix(top.x,over.x,in3(part(q,.72,1))),y:mix(top.y,over.y,in3(part(q,.72,1))),r:dir*.32,sx:.86,sy:1.18};return hop(over,a,r,dir*.32)},
    // Stays where it is and shoots
    chill:(a,b,q,r,dir)=>cast(a,q,r,dir),
    // Straight through them
    sad:(a,b,q,r,dir)=>{const far={x:b.x+dir*cw*.72,y:b.y};if(q<1)return q<.62?{x:a.x-dir*46*u*out3(q/.62),y:a.y+14*u*soft(q/.62),r:-dir*.16*out3(q/.62),sx:.95,sy:1.03}:{x:mix(a.x-dir*46*u,far.x,in3(part(q,.72,1))),y:a.y,r:dir*.14,sx:1.16,sy:.88};return r<.45?{...far,x:far.x+dir*10*u*r,r:dir*.05}:hop(far,a,part(r,.45,1),0)},
    // Here, there, and suddenly in front of them
    fun:(a,b,q,r,dir)=>{const l=[a,{x:mix(a.x,b.x,.4),y:a.y-ch*.34},{x:mix(a.x,b.x,.2),y:a.y+ch*.24},{x:b.x-dir*cw*.62,y:b.y}];if(q<1){const k=min(2.999,part(q,.12,1)*3),i=floor(k),e=soft(part(k-i,.45,1));return{x:mix(l[i].x,l[i+1].x,e),y:mix(l[i].y,l[i+1].y,e),r:dir*(i%2?-.2:.2)*sin(e*PI)+(i===2?dir*.16*e:0),sx:1+.16*sin(e*PI),sy:1-.1*sin(e*PI)}}return hop(l[3],a,r,dir*.16)},
    eerie:(a,b,q,r,dir)=>cast(a,q,r,dir)};
  const dash=(a,b,q,r,dir)=>{const to={x:b.x-dir*cw*.62,y:b.y};if(q<1)return q<.55?{x:a.x-dir*44*u*out3(q/.55),y:a.y,r:-dir*.15*out3(q/.55),sx:.94,sy:1.03}:{x:mix(a.x-dir*44*u,to.x,in3(part(q,.6,1))),y:mix(a.y,to.y,part(q,.6,1)),r:mix(-dir*.15,dir*.2,part(q,.6,1)),sx:1.1,sy:.94};return hop(to,a,r,dir*.2)};
  const hop=(from,a,r,rot)=>{const e=soft(part(r,.1,.85));return{x:mix(from.x,a.x,e),y:mix(from.y,a.y,e)-sin(e*PI)*70*u,r:mix(rot,a.r||0,e)}};
  const cast=(a,q,r,dir)=>q<1?{x:a.x-dir*26*u*soft(part(q,0,.75))+dir*40*u*in3(part(q,.82,1)),y:a.y-22*u*soft(part(q,0,.7)),r:-dir*.13*soft(part(q,0,.75))+dir*.24*in3(part(q,.82,1))}:{x:a.x+dir*14*u*(1-soft(r)),y:a.y-22*u*(1-soft(r)),r:dir*.11*(1-soft(r))};

  // ---- the place: each side in its player's color, light rushing past, a floor
  function stage(x,t,q,hot,won=0){const [a,b]=x.on.map(o=>colors[o.t]),lean=(x.side==null?0:(x.side?-1:1)*W*.09*hot)*(1-won)+(x.win?-1:1)*W*1.1*won,v=g.createLinearGradient(0,0,0,H);g.fillStyle="#0b0714";g.fillRect(-W,-H,W*3,H*3);
    const mid=W/2+lean,sl=H*.16,side=(l,c)=>{poly(l,dark(c,.42))};side([[-W,-H],[mid+sl*3,-H],[mid-sl*3,H*2],[-W,H*2]],a);side([[W*2,-H],[mid+sl*3,-H],[mid-sl*3,H*2],[W*2,H*2]],b);
    g.save();g.globalCompositeOperation="lighter";for(let i=0;i<46;i++){const y=rnd(i)*H*1.1,s=y<H/2?1:-1,z=span(i+50,.35,1),l=span(i*3,160,520)*u*z,sp=(1.1+hot*2.6)*z,left=i%2,X=left?mid-((t*sp*u+rnd(i*7)*W)%(W*.8)):mid+((t*sp*u+rnd(i*7)*W)%(W*.8));g.fillStyle=alpha(left?a:b,.16+.24*z*(.5+hot));g.beginPath();g.moveTo(X-l/2,y);g.lineTo(X,y-3.6*u*z);g.lineTo(X+l/2,y);g.lineTo(X,y+3.6*u*z);g.fill()}
    g.beginPath();for(let k=0;k<2;k++)for(let i=0;i<=16;i++){const j=k?16-i:i,y=-H*.1+H*1.2*j/16,X=mid+sl*3*(1-2*(y+H)/(H*3))+(rnd(j+floor(t/55)*17)-.5)*30*u*(calm?0:1)+(k?7*u:0);g[i||k?"lineTo":"moveTo"](X,y)}g.fillStyle="#fff";g.globalAlpha=.75;g.fill();g.restore();
    v.addColorStop(0,"#0b0714c0");v.addColorStop(.35,"#0b071400");v.addColorStop(.7,"#0b071400");v.addColorStop(1,"#0b0714e6");g.fillStyle=v;g.fillRect(-W,-H*.2,W*3,H*1.4);
    for(const s of[0,1]){if(won)break;const h=home(s);g.fillStyle="#0009";g.beginPath();g.ellipse(h.x,h.y+ch*.6,cw*.62,cw*.1,0,0,TAU);g.fill()}}

  function frame(t){
    if(!W)return;const l=tl.l;let i=l.findIndex(x=>t<x.at+x.len);const over=i<0;if(over)i=l.length-1;const x=l[max(0,i)],p=over?1:clamp((t-x.at)/x.len),ms=t-x.at,hit=x.k==="hit"?x.h.k:null,strike=hit&&hit!=="heal"&&!over,age=hit?t-x.land:-1,fz=FREEZE[hit]||0,dir=x.side?-1:1,size=SIZE[hit]||1,heavy=["big","crit","back"].includes(hit),end=x.last&&x.k==="ko";
    const q=hit?clamp((t-x.at)/(x.len*LAND)):0,r=hit&&age>=0?clamp((age-fz)/(x.len*(1-LAND)-fz)):0,tick=floor(t/50),pose=[idle(0,t),idle(1,t)],col=x.move?MOVE_COLOR[x.move]:"#fff",me=x.side,foe=1-me,on=x.on;
    pose.forEach((o,s)=>o.hp=(hit&&age<0?on[s].from:on[s].to)/on[s].s.max);
    let shake=0,zoom=1,cx=W/2,cy=H/2,hot=0,P=null,gone=null;
    if(strike){const a=pose[me],b=pose[foe],style=hit==="back"?"eerie":x.move;Object.assign(a,HITS[style](a,b,q,r,dir,heavy));hot=heavy?(age<0?soft(q):1-part(age,fz,fz+350)):.35*q*(age<0);
      if(hit==="miss"){const e=age<0?soft(part(q,.72,1)):1-soft(part(r,.35,.9));b.y-=ch*.3*e;b.x+=dir*cw*.5*e;b.r+=dir*.3*e;b.dodge=e}
      else if(age>=0){const k=(heavy?120:62)*u*size*.75,e=age<fz?.25:out3(part(age,fz,fz+90))*(1-soft(part(r,.25,.95)));b.x+=dir*k*e+(age<fz&&!calm?(rnd(tick*3+floor(age/16))-.5)*16*u*size:0);b.r+=dir*.2*size*.7*e;b.y+=(style==="hype"&&heavy?40*u*e:-12*u*e);b.flash=calm?0:1-part(age,20,fz+60);shake=calm?0:(heavy?26:11)*size*u*(1-part(age,0,fz+260));P={x:b.x-dir*cw*.36,y:b.y-ch*.04}}
      if(!calm){const on=age<0?soft(part(q,.1,1)):1-soft(part(age,fz,fz+380)),f=age<0?a:b;zoom=1+(heavy?.15:.05)*on+(age>=0&&age<fz?.05*size:0);cx=mix(W/2,f.x,.5*on);cy=mix(H/2,f.y,.3*on)}}
    if(x.k==="in")x.fresh.forEach((fresh,s)=>{if(!fresh)return;const b=pose[s],d=s?1:-1,e=in3(part(p,.02,.5)),land=t-(x.at+x.len*.5);if(p<.5){b.x+=d*(W*.75)*(1-e);b.y-=H*.32*(1-e);b.r+=d*.9*(1-e);b.trail=1}else{const s=sin(part(p,.5,1)*PI*2)*(1-part(p,.5,1));b.sy=1-.16*s;b.sx=1+.12*s;shake=max(shake,calm?0:10*u*(1-part(land,0,200)))}b.landed=land});
    if(x.k==="ko"){gone=foe;hot=1-part(p,.4,1);P={...pose[foe]};if(!calm){zoom=1+(end?.2:.1)*(1-soft(part(p,.35,1)));cx=mix(W/2,P.x,.5*(1-soft(part(p,.35,1))));shake=(end?30:17)*u*(1-part(ms,0,end?700:380))}}
    if(over||end&&x.fin&&p>.55){const e=over?1:soft(part(p,.55,1)),a=pose[x.win],s=mix(1,1.18,e);a.x=mix(a.x,W/2,e);a.y-=H*.05*e;a.sx=a.sy=s;gone=1-x.win}
    if(hit==="back"&&!over)pose[me].a=.5*(1-part(r,.5,1)); // what's left of the song that just fell

    g.setTransform(D,0,0,D,0,0);const sh=n=>(rnd(tick*7+n+floor(t/16)*3)-.5)*2*shake;g.translate(W/2+sh(1),H/2+sh(2));g.rotate(sh(3)*.0009);g.scale(zoom,zoom);g.translate(-cx,-cy);
    stage(x,t,q,hot,over?out3(part(t-tl.len,0,420)):0);
    // Two frames in black and white and one color, the way anime shows a hit that hurts
    const stark=!calm&&(((hit==="crit"||hit==="back")&&age>=0&&age<85)||(x.k==="ko"&&ms<(end?170:70)));
    if(stark){const flip=x.k==="ko"&&ms>=(end?85:35);g.fillStyle=flip?"#fff":"#0b0714";g.fillRect(-W,-H,W*3,H*3);lines(P.x,P.y,1,flip?"#0b0714":col,tick+9,80);for(const s of[foe,me])put(on[s],pose[s],{flat:flip?"#0b0714":"#fff"});star(P.x,P.y,190*u*size,13,x.n,flip?col:"#0b0714");star(P.x,P.y,120*u*size,11,x.n+1,flip?"#fff":col);return}
    if(hot>.05&&(heavy||x.k==="ko")){const c=age<0&&hit?pose[me]:P||pose[me];lines(c.x,c.y,hot,alpha("#ffffff",.55),tick,56);lines(c.x,c.y,hot,alpha(col,.7),tick+40,40)}
    for(const s of[0,1])if(s!==gone){const b=pose[s],mine=s===me&&strike&&age<0;if(b.landed!=null)ring(home(s).x,home(s).y+ch*.58,b.landed,1,colors[on[s].t]);const heal=hit==="heal"&&s===me;aura(b,heal?"#4fe08c":mine?col:colors[on[s].t],heal?.6+1.5*sin(p*PI):mine?.75+q*(heavy?1.6:.5):over?1.3:.55,t,s*5)}
    // Behind whoever's attacking
    if(hit==="miss"&&pose[foe].dodge>.02)for(const k of[1,2,3])put(on[foe],{...idle(foe,t),x:mix(idle(foe,t).x,pose[foe].x,k/4),y:mix(idle(foe,t).y,pose[foe].y,k/4)},{ghost:.28*pose[foe].dodge});
    const order=strike?[foe,me]:[0,1];
    for(const s of order)if(s!==gone){const b=pose[s];if(s===me&&strike&&q<1&&!calm){const base=idle(s,t);for(const k of[4,3,2,1]){const Q=q-k*.035*(heavy?1:1.2);if(Q>.5)put(on[s],{...HITS[hit==="back"?"eerie":x.move](base,idle(foe,t),Q,0,dir,heavy)},{ghost:.42-k*.08})}}
      if(b.trail&&!calm)for(const k of[1,2,3])put(on[s],{...b,x:b.x+(s?1:-1)*k*70*u*p*2,y:b.y-k*30*u*p*2},{ghost:.36-k*.08});put(on[s],b)}
    if(strike){const a=pose[me],b=pose[foe],style=hit==="back"?"eerie":x.move,n=x.n*13+5;
      if(style==="chill"||style==="eerie"&&heavy){const X=a.x+dir*cw*.62,Y=a.y-ch*.06,to={x:hit==="miss"?b.x+dir*W*.5:b.x,y:hit==="miss"?H*.52:b.y};if(age<0)orb(X,Y,back(part(q,.08,.7)),heavy?40:23,col,t);beam(X,Y,to.x,to.y,part(q,.84,1),age<0?0:part(age,fz+(heavy?120:20),fz+(heavy?330:170)),col,heavy?2:.95,t)}
      if(age>=0&&hit!=="miss"){
        if(style==="hype"&&heavy){ring(b.x,home(foe).y+ch*.6,age,1.7,col);rubble(b.x,home(foe).y+ch*.6,age,1.2)}
        if(style==="sad"){slash(P.x+dir*cw*.3,P.y,age,-dir*.5,heavy?760:520,col,heavy?1.6:1);if(heavy){slash(P.x+dir*cw*.3,P.y,age-70,dir*.62,760,col,1.5);slash(P.x+dir*cw*.3,P.y,age-140,PI/2+.1,640,col,1.3)}}
        if(style==="eerie")claw(P.x+dir*cw*.32,P.y,age,dir,heavy?1.35:1,col);
        if(style==="fun")for(let k=0;k<3;k++)burst(P.x+dir*cw*span(n+k,.05,.6),P.y+ch*span(n+k*3,-.34,.34),age-k*60,.52*size,col,n+k);
        if(style!=="fun")burst(P.x,P.y,age-(style==="sad"?40:0),(style==="sad"||style==="eerie"?.55:.85)*size,col,n);
        word(String(x.h.d),b.x+dir*cw*.1,b.y-ch*.4,(heavy?88:58)*max(u,.62),heavy?"#ffd60a":"#fff",part(age,20,x.len*(1-LAND)),dir*-.09)}
      if(hit==="miss"&&age>=0)word("Miss",b.x,b.y-ch*.62,46*max(u,.62),"#fff",part(age,0,x.len*(1-LAND)),0);
      // Before a critical hit: whoever's about to land it, in a strip across the screen
      if(hit==="crit"&&age<0&&!calm){const e=out3(part(q,0,.28)),o=in3(part(q,.6,.82)),c=card(on[me]);if(o<1){g.save();g.setTransform(D,0,0,D,0,0);const hh=H*.17*e*(1-o),y=H*.5,k=W*.05;g.beginPath();g.moveTo(-9,y-hh+k);g.lineTo(W+9,y-hh-k);g.lineTo(W+9,y+hh-k);g.lineTo(-9,y+hh+k);g.closePath();g.save();g.clip();g.fillStyle=dark(col,.8);g.fillRect(0,0,W,H);const w=max(W*.8,H*.6),X=me?W-w*(.97-.1*q):-w*(.03-.1*q);g.drawImage(c.pic,20,70,280,230,X,y-w*.41,w,w*.82);g.globalCompositeOperation="lighter";for(let i=0;i<22;i++){const Y=y+span(i,-1.5,1.5)*H*.17,s=span(i*3,.5,1),L=W*.5*s,xx=((t*3.2*s+rnd(i*5)*W*2)%(W*2))-W*.5;g.fillStyle="#ffffff66";g.fillRect(me?W-xx:xx,Y,L,2.5*s)}g.restore();g.lineWidth=5;g.strokeStyle="#fff";g.stroke();g.restore()}}}
    if(hit==="heal"){const b=pose[me],e=sin(p*PI);g.save();g.globalCompositeOperation="lighter";for(let k=0;k<4;k++){const z=(p*1.5+k/4)%1;g.strokeStyle=alpha("#4fe08c",.95*sin(z*PI)*e);g.lineWidth=7*u;g.beginPath();g.ellipse(b.x,b.y+ch*(.55-1.1*z),cw*.72,cw*.17,0,0,TAU);g.stroke()}g.restore();word("+"+x.h.d,b.x,b.y-ch*.4,62*max(u,.62),"#4fe08c",part(p,.2,1),0)}
    if(x.k==="ko"&&!over){const o=on[foe],c=card(o),b={...idle(foe,t)},T=max(0,ms-(end?170:70))*(end?.55:1)/1000;b.x+=dir*46*u;
      for(const [i,s] of c.shards.entries()){const a=atan2(s.y,s.x+.001),v=span(i*3+c.seed,280,860)*u,X=b.x+s.x*cw+(cos(a)*v*.65+dir*v*.75)*T,Y=b.y+s.y*ch+(sin(a)*v*.7-190*u)*T+900*u*T*T,fade=1-part(T,.45,.95);if(fade<=0)continue;g.save();g.globalAlpha=fade;g.translate(X,Y);g.rotate(span(i*5,-8,8)*T);g.scale(cos(span(i,2,9)*T),1);g.beginPath();s.l.forEach(([x,y],k)=>g[k?"lineTo":"moveTo"]((x-s.x)*cw,(y-s.y)*ch));g.closePath();g.save();g.clip();g.drawImage(c.pic,-cw/2-s.x*cw,-ch/2-s.y*ch,cw,ch);g.restore();g.lineWidth=1.6*u;g.strokeStyle="#fffc";g.stroke();g.restore()}
      burst(b.x,b.y,ms-60,end?2.9:1.9,colors[x.h.by],x.n);burst(b.x,b.y,ms-60,end?1.9:1.2,"#ffffff",x.n+3);if(end)burst(b.x,b.y,ms-300,3.4,"#ffd60a",x.n+8);word("KO",b.x,b.y,(end?170:112)*max(u,.55),"#ff3b5c",part(ms,80,x.len*1.02),-.12);if(o.s.bounty)word("Bounty +10",W/2,H*.27,(W>700?84:40),"#ffd60a",part(ms,260,x.len*1.02),-.05)}
    if(shake>0&&heavy&&age>=0&&age<40){g.setTransform(D,0,0,D,0,0);g.fillStyle="#ffffff66";g.fillRect(0,0,W,H)}}

  const fit=()=>{const b=el.getBoundingClientRect(),d=min(devicePixelRatio||1,1.5);if(!b.width||W===b.width&&H===b.height&&D===d)return;W=b.width;H=b.height;D=d;el.width=Math.round(W*D);el.height=Math.round(H*D);ch=min(H*.46,W*.33*1.5);cw=ch*2/3;u=ch/360};
  // The pictures of everybody's songs, ready before they're needed
  f.teams.forEach((t,i)=>t.songs.forEach((s,j)=>card({t:i,j,key:i+"_"+j,s})));
  return{el,tl,frame:t=>{fit();frame(t)}}}
