// A song's card in the playlist draft: full art, with the texture of what its show is best at (spec.js) and the finish of the card it is. Hated songs are damaged instead.
import {DB,h} from "./core.js";
import {songOf} from "./quiz.js";
import {specOf} from "./spec.js";
import {cosmos,design,static_} from "./stage.js";

export const artOf=id=>DB.anime[id].l||DB.anime[id].c;
// The nine signature shows keep the texture they already have
export const textureOf=id=>{const d=design(id);return d==="plain"?specOf(id).tex:d};
const fit=t=>t.length>34?.62:t.length>22?.76:t.length>13?.9:1;
// q: the round (or just {s}). tag: what's written at the top. big: with moving light and particles. mini: only the picture and its texture. stamp: across the picture.
export function songCard(q,{tag,big,mini,stamp,late=-9e5,id,cls=""}={}){
  const s=songOf(q.s),a=DB.anime[s.id],x=specOf(s.id),src=mini?a.c:artOf(s.id),grim=q.e==="rust",img=c=>h("img"+c,{src,alt:""}),hidden={"aria-hidden":"true"};
  return h("div.sc."+textureOf(s.id)+(grim?".grim":".lv"+x.level)+(q.k?".k-"+q.k:"")+(mini?".mini-sc":"")+(big?".live":"")+cls,{id,style:`--c:${a.col||"#7a6cff"};--late:${Math.round(late)}ms;--t:-${Date.now()%240000}ms;--fit:${fit(s.n)}`,...(mini?{role:"img","aria-label":s.n}:{})},
    !mini&&q.k==="ten"&&cosmos(false),
    h("div.sc-art",{},img(".sc-img"),q.k==="glitch"&&!mini&&static_(src),h("i.sc-grain",hidden),h("i.etch",hidden),!grim&&!mini&&(x.level>1||q.k)&&h("i.sc-foil",hidden),big&&!grim&&x.level>3&&h("span.drift",hidden,[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))),!mini&&h("i.sc-shade",hidden),grim&&h("i.sc-rot",hidden)),
    !mini&&!grim&&x.level>3&&img(".sc-pop"),
    !mini&&tag&&h("span.sc-tag",{},tag),
    !mini&&h("div.sc-plate",{},h("span.sc-spec",{},x.name,h("b",{},x.score.toFixed(1))),h("b.sc-name",{},s.n),h("span.sc-by",{},s.by),h("span.sc-show",{},a.t)),
    stamp&&h("span.sc-stamp",{},stamp))}
