import {quietWhen} from "./sound.js";
// Song clips: one player, unlocked by a tap. Links to clips run out after a while, so each song gets a fresh one from Deezer or Apple.
export const audio=new Audio();audio.preload="auto";let stopAt=null,unlocked=false,loud=false;
quietWhen(()=>!loud&&stopAt!=null&&!audio.paused); // no sound effects over a clip, except while bidding on it
for(const e of ["playing","pause","ended"])audio.addEventListener(e,()=>document.querySelector(".card")?.classList.toggle("live",stopAt!=null&&!audio.paused));
audio.addEventListener("timeupdate",()=>{if(stopAt!=null&&audio.currentTime>=stopAt)audio.pause()});
const SILENCE="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
export function unlock(){if(unlocked)return;unlocked=true;audio.src=SILENCE;audio.play().catch(()=>{})}
const links=new Map();
export function link(id){const old=links.get(id);if(old&&Date.now()-old.t<6e5)return old.p;
  const deezer=id[0]==="d",n=id.slice(1),p=new Promise((ok,no)=>{const cb="clip"+n+Math.random().toString(36).slice(2,7),s=document.createElement("script"),end=()=>{clearTimeout(t);delete window[cb];s.remove()},t=setTimeout(()=>{end();window[cb]=()=>{};no(Error("slow"))},9000);
    window[cb]=d=>{end();const u=deezer?d.preview:d.results?.[0]?.previewUrl;u?ok(u):no(Error("no preview"))};s.onerror=()=>{end();no(Error("blocked"))};s.src=deezer?`https://api.deezer.com/track/${n}?output=jsonp&callback=${cb}`:`https://itunes.apple.com/lookup?id=${n}&country=jp&callback=${cb}`;document.head.append(s)});
  links.set(id,{t:Date.now(),p});p.catch(()=>links.delete(id));return p}
export async function cue(id){const url=await link(id);if(audio.src!==url){audio.src=url;audio.load()}}
export async function play(id,secs){loud=false;audio.loop=false;audio.volume=1;await cue(id);stopAt=secs;audio.currentTime=0;await audio.play()}
// Joins a looping clip where everyone else is, "at" seconds in. Sound effects stay on.
export async function join(id,at){loud=true;audio.loop=true;audio.volume=.75;await cue(id);stopAt=1e9;if(audio.readyState<1)await new Promise((ok,no)=>{audio.addEventListener("loadedmetadata",ok,{once:true});setTimeout(()=>no(Error("slow")),8000)});const t=at();audio.currentTime=Math.max(0,t)%(audio.duration||30);await audio.play()}
export function hush(){audio.pause();stopAt=null;loud=false;audio.loop=false}
export const playing=()=>stopAt!=null&&!audio.paused,relock=()=>unlocked=true;
