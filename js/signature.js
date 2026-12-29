// The nine signature shows: their posters, their looks, and the full-screen entrance each one gets. The styles are in style.css under "signatures".
import {DB,h} from "./core.js";
export const DESIGN={"A Silent Voice":"water","Dan Da Dan":"spiral","Bleach: Thousand-Year Blood War":"slash","Tsukigakirei":"moon","[Oshi No Ko]":"stars","Look Back":"hatch","86 Eighty-Six":"steel","Horimiya":"petals","Blast of Tempest":"glass"};
// The song that plays under each entrance (d: Deezer, a: Apple, or a short cut in audio/), and the second in its clip that hits as the card lands.
export const SONGS={slash:["d1946620477",10.41],spiral:["d3024903811",21.43],stars:["d2210493097",16.18],steel:["a1562122319",12.41],water:["silent-voice.mp3",3.06],moon:["d2116554337",11.53],petals:["d1212802752",14.95],hatch:["d2845211452",16.95],glass:["d975948302",19.04]};
// The same for the shared 10/10s that have no signature, by show. Then the seconds it stays loud after the landing, because that entrance is shorter.
export const TENS={1:["d1006876532",17.7,1.9],5:["d1006876642",12.92,1.9],23273:["d976093942",13.48,1.9],48736:["d1581982082",13.7,1.9],50265:["d1701852587",15.36,1.9],62076:["night-dancer.mp3",4,1.9]};
for(const[id,...more]of[[50265,50602,53887,53888,59027],[48736,53065]])for(const x of more)TENS[x]=TENS[id]; // sequels share their show's song
const MAL="https://cdn.myanimelist.net/images/anime/";
export const ART=Object.fromEntries(Object.entries({water:"1254/109618",spiral:"1990/139975",slash:"1412/121030",moon:"1811/124945",stars:"1828/129095",hatch:"1584/141396",steel:"1324/110843",petals:"1611/111915",glass:"2/42009"}).map(([k,v])=>[k,`${MAL}${v}l.jpg`]));
// Every season of a signature show gets the same look. x: a show or its id.
let made=null;
export function styleFor(x){made??=Object.fromEntries(Object.entries(DESIGN).map(([t,k])=>[DB.byTitle[t]?.f,k]));return made[(typeof x==="object"?x:DB.anime[x])?.f]||"plain"}
const hide={"aria-hidden":"true"};
// What moves on the card while it lies there. The style decides what each part is: half is the picture again (for the sword cut), one and two are lights or shapes, drift is what floats past.
export const idle=src=>h("span.idle",hide,h("img.half",{src,alt:"",onerror:e=>e.target.remove()}),h("i.one"),h("i.two"),h("span.drift",{},[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))));
// The entrance, about five seconds. The card lands halfway. s1 to s5 are its scenery and bits are sparks, petals, shards or whatever the show has.
export function show(k,{title,small,wide,style,card}){
  return h(`div.fx.sig.sig-${k}.${k}`,{...hide,style:`${style};--wide:url("${wide||""}")`},h("i.s1"),h("i.s2"),h("i.s3"),h("i.s4"),h("i.s5"),
    h("span.bits",{},Array.from({length:22},(_,i)=>h("i",{style:`--a:${(i*137.5%360).toFixed(1)}deg;--d:${28+i*17%46}vmax;--z:${(.6+i*7%10/8).toFixed(2)};--w:${i*41%9*30}ms`}))),
    h("div.sig-card",{},card),h("i.sig-flash"),h("div.sig-name",{},h("strong",{style:`--fit:${title.length>28?.62:title.length>14?.8:1}`},title),h("span",{},small)))}
