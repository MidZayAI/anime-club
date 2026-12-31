// The beat of every song: data/beats.json, made by tools/beats.py. {song: [seconds from beat to beat, where the first one is]}. Songs whose beat isn't certain are left out
let beats=null,asked=null;
export const loadBeats=()=>asked??=fetch("data/beats.json"+(window.FILES?.["beats.json"]?"?v="+window.FILES["beats.json"]:"")).then(r=>r.ok?r.json():{}).then(b=>beats=b,()=>beats={});
export const beatsNow=()=>{loadBeats();return beats||{}};
