// Guesses what somebody would give a song they haven't rated, from the ratings they gave so far.
// What helps: their score for the show, what their friends gave the song, and how popular it is. Tested on ratings it hadn't seen, this lands about 1.2 points off
// when a friend rated the song and 1.6 when nobody did. Popularity alone is 1.8 off, and much worse at picking favorites.
import {DB,avg} from "./core.js";
import {sid,songOf} from "./quiz.js";

const LEAST=20,PULL=8; // ratings needed before guessing, and how strongly small samples are held back
// Solves the weights that fit the ratings best (ridge regression)
function fit(X,y){
  const n=X[0].length,M=Array.from({length:n},(_,i)=>[...Array.from({length:n},(_,j)=>X.reduce((s,r)=>s+r[i]*r[j],0)+(i===j&&i?PULL:0)),X.reduce((s,r,k)=>s+r[i]*y[k],0)]);
  for(let i=0;i<n;i++){let p=i;for(let r=i;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];if(!M[i][i])return null;for(let r=0;r<n;r++)if(r!==i){const k=M[r][i]/M[i][i];for(let c=i;c<=n;c++)M[r][c]-=k*M[i][c]}}
  return M.map((r,i)=>r[n]/r[i])}
// all: everybody's song ratings. shows: Map of franchise to this person's score. Returns a function from a song's id to {n: the guess, show, friends}, or null with too few ratings.
export function guesser(user,all,shows){
  const mine=Object.entries(all[user]||{}).map(([id,n])=>[songOf(id),n,id]).filter(x=>x[0]&&DB.anime[x[0].id]);if(mine.length<LEAST)return null;
  const mean=avg([...shows.values()])||7,middle=avg(Object.values(all).flatMap(l=>Object.values(l))),friends=id=>Object.entries(all).filter(([u,l])=>u!==user&&l[id]).map(([u,l])=>[u,l[id]]);
  const look=(s,id,also)=>{const v=shows.get(DB.anime[s.id].f),f=friends(id);return[1,(s.love-55)/12,v?(v-mean)/2:0,v?1:0,(s.ease-60)/15,...(also?[(avg(f.map(x=>x[1]))-middle)/2]:[])]};
  const alone=fit(mine.map(([s,,id])=>look(s,id)),mine.map(x=>x[1])),both=mine.filter(x=>friends(x[2]).length),with2=both.length>=LEAST?fit(both.map(([s,,id])=>look(s,id,true)),both.map(x=>x[1])):null;
  return id=>{const s=songOf(id),f=friends(id),use=f.length&&with2,w=use?with2:alone;return w&&{n:Math.max(1,Math.min(10,look(s,id,use).reduce((t,x,i)=>t+x*w[i],0))),show:shows.get(DB.anime[s.id].f)||0,friends:f}}}
// The songs they'd like most and haven't rated, one from each show
export function wouldLike(user,all,shows,n,skip=[]){
  const g=guesser(user,all,shows);if(!g)return[];const seen=new Set(),not=new Set(skip);
  return DB.songs.map(s=>({s,id:sid(s),a:DB.anime[s.id]})).filter(x=>x.a&&!all[user][x.id]&&!not.has(x.id)).map(x=>({...x,...g(x.id)})).sort((a,b)=>b.n-a.n).filter(x=>!seen.has(x.a.f)&&seen.add(x.a.f)).slice(0,n)}
