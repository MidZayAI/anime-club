// The odd surprise: one event in about one game in four. It hits one round between the third and the seventh. The ones that change the bidding come before it. The others (SECRET) stay secret until somebody has won the bid, so nobody bids differently because of them.
import {rng} from "./core.js";

// name, what it does, what it does when you play alone (missing if it can't come up there)
export const EVENTS={
  heist:["Heist","The winner can steal a show from a rival."],
  payday:["Payday","Everyone gets $20.","You get $20."],
  blackout:["Blackout","Every card stays face down.","Every card stays face down."],
  rush:["Rush","You get 3 seconds to answer each bid."],
  allstars:["All-stars","Every card is somebody's 9 or 10.","Every card is somebody's 9 or 10."],
  dumpster:["Dumpster dive","The rest are shows you hated. Each of those scores +5.","Only hated shows, and each one scores +5."],
  double:["Double","The winner's worst show counts double at the end.","Your worst show counts double at the end."],
  golden:["Golden mystery","The face-down show is great at something.","The face-down show is great at something."]};
// Alone there's no bidding, so there they all come first
export const SECRET=["heist","allstars","dumpster","double","golden"],secret=(k,solo)=>!solo&&SECRET.includes(k);
export const CHANCE=.25;
export const OPTIONS={sometimes:"Sometimes",off:"Off",always:"Every game"};
export const eventSay=(k,solo)=>EVENTS[k][solo?2:1];
// This game's event and its round, or null. meta.events is the host's setting.
export function eventOf(meta){
  const r=rng(meta.seed+"event"),chance=r(),pick=r(),round=r();if(meta.events==="off"||(meta.events!=="always"&&chance>=CHANCE))return null;
  const l=Object.keys(EVENTS).filter(k=>!meta.solo||EVENTS[k][2]);return{kind:l[Math.floor(pick*l.length)],cat:2+Math.floor(round*5)}}
