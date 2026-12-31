// Scratch-only region reconnaissance. Never copied into production.
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+"qa_region_probe")return;system.run(()=>{
 const d=dim(),out=[];
 for(const x of [96,100,104,108,112,116,120,121,124,128,140,160,180,200,220])for(const z of [-16,0,16]){
  const runs=[];for(let y=-64;y<=86;y++){const t=typeAt(d,{x,y,z}),v=runs.at(-1);if(v&&v.type===t)v.to=y;else runs.push({from:y,to:y,type:t})}
  out.push({x,z,runs});
 }
 log("QA_REGION "+JSON.stringify(out))
})});
