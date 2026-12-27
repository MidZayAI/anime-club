// Test only. Runs before the page's own code: makes time pass SPEED times faster and gives each tab a fixed identity.
(()=>{if(!location.protocol.startsWith("http"))return;const {speed:S,start:T0,seat,fixed}=__TEST__,D=Date,real=performance.now.bind(performance),p0=real(),now=()=>Math.floor(T0+(D.now()-T0)*S);
  if(seat)try{sessionStorage.setItem("club-uid",seat)}catch{}
  window.testWidth=__TEST__.width;
  if(fixed)Math.random=()=>.42;
  if(S!==1){
    window.Date=class extends D{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}};
    performance.now=()=>(real()-p0)*S;
    const st=setTimeout,si=setInterval,raf=requestAnimationFrame;
    window.setTimeout=(f,ms=0,...a)=>st(f,ms/S,...a);window.setInterval=(f,ms=0,...a)=>si(f,ms/S,...a);window.requestAnimationFrame=f=>raf(()=>f(performance.now()))}
  window.testReal=st0=>new Promise(r=>{const t=D.now();const w=()=>D.now()-t>=st0?r():requestAnimationFrame(w);w()});
  const boot=()=>import("/tools/test/player.js").catch(e=>console.error("CHECK player "+e));document.readyState==="loading"?addEventListener("DOMContentLoaded",boot):boot()})();
