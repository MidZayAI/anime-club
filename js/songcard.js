// A song's card in the playlist draft: full art with a texture (spec.js, only a look) and the finish of the card it is. Once the song is sold, its quality is on it and decides the shine. Hated songs are damaged instead.
import {DB,h} from "./core.js";
import {songOf} from "./quiz.js";
import {specOf} from "./spec.js";
import {cosmos,design,static_} from "./stage.js";

export const artOf=id=>DB.anime[id].l||DB.anime[id].c;
// The nine signature shows keep the texture they already have
export const textureOf=id=>{const d=design(id);return d==="plain"?specOf(id).tex:d};
export const levelOf=love=>1+[5,7,8.5].filter(n=>love>=n).length;
// A shared favorite's frame is in the colors of the first two who love it
const fans=q=>{const l=[].concat(q.by||[]).map(n=>DB.people.find(p=>p.user===n)?.color).filter(Boolean);return q.k==="shared"&&l.length>1?`;--fa:${l[0]};--fb:${l[1]}`:""};
const fit=t=>t.length>34?.62:t.length>22?.76:t.length>13?.9:1;
// q: the round (or just {s}). tag: what's written at the top. big: with moving light and particles. mini: only the picture and its texture. stamp: across the picture. love: its quality, 0 to 10, when it may be shown. lv: the shine without a number.
export function songCard(q,{tag,big,mini,stamp,late=-9e5,id,cls="",love,lv=love==null?2:levelOf(love)}={}){
  const s=songOf(q.s),a=DB.anime[s.id],src=mini?a.c:artOf(s.id),grim=q.e==="rust",img=c=>h("img"+c,{src,alt:""}),hidden={"aria-hidden":"true"};
  return h("div.sc."+textureOf(s.id)+(grim?".grim":".lv"+lv)+(q.k?".k-"+q.k:"")+(mini?".mini-sc":"")+(big?".live":"")+cls,{id,style:`--c:${a.col||"#7a6cff"};--late:${Math.round(late)}ms;--t:-${Date.now()%240000}ms;--fit:${fit(s.n)}${fans(q)}`,...(mini?{role:"img","aria-label":s.n}:{})},
    !mini&&q.k==="ten"&&cosmos(false),
    h("div.sc-art",{},img(".sc-img"),q.k==="glitch"&&!mini&&static_(src),h("i.sc-grain",hidden),h("i.etch",hidden),!grim&&!mini&&(lv>1||q.k)&&h("i.sc-foil",hidden),big&&!grim&&lv>3&&h("span.drift",hidden,[0,1,2,3,4,5,6].map(i=>h("i",{style:`--s:${i}`}))),!mini&&h("i.sc-shade",hidden),grim&&h("i.sc-rot",hidden)),
    !mini&&!grim&&lv>3&&img(".sc-pop"),
    !mini&&tag&&h("span.sc-tag",{},tag),
    !mini&&h("div.sc-plate",{},love!=null&&h("span.sc-spec",{},"Quality",h("b",{},love.toFixed(1))),h("b.sc-name",{},s.n),h("span.sc-by",{},s.by),h("span.sc-show",{},a.t)),
    stamp&&h("span.sc-stamp",{},stamp))}
