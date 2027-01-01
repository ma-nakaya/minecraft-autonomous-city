import * as gt47 from '@minecraft/server-gametest';
let a47=null,b47=null;
function q47state(){const map=actorMap(),row=id=>{const e=map.get(id),s=state(id);return e?{pos:e.location,clear:bodyClear(dim(),e.location),action:s?.action,lying:e.getProperty(NS+'lying'),recovery:residentRecoveries.get(id)??null}:null};const n=row('nagi'),m=row('mitsu');log('QA47_STATE '+JSON.stringify({n,m,oru:row('oru'),yuno:row('yuno'),separation:n&&m?horizontal(n.pos,m.pos):null,root:typeAt(dim(),{x:-13,y:71,z:24}),players:[a47?.location,b47?.location]}))}
function pause47(id){const s=state(id),e=actorMap().get(id);if(s?.action){endAction(s,false,'QA',time());store(s)}trips.delete(id);routeJobs.delete(id);due.set(id,system.currentTick+24000);nextThought.set(id,system.currentTick+24000);return e}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa47')return;system.run(()=>{try{
 const op=ev.message;if(op==='state')q47state();
 if(op==='players'){a47=gt47.spawnSimulatedPlayer({x:-9.5,y:71,z:24.5,dimension:dim()},'QA47A','Survival');b47=gt47.spawnSimulatedPlayer({x:-17.5,y:71,z:24.5,dimension:dim()},'QA47B','Survival');for(const id of ['nagi','mitsu']){due.set(id,system.currentTick+24000);nextThought.set(id,system.currentTick+24000)}}
 if(op==='crowd'){const n=pause47('nagi'),m=pause47('mitsu'),q={x:-11.5,y:71,z:24.5};if(!bodyClear(dim(),q))throw Error('crowd fixture');n.teleport(q);m.teleport(q);n.clearVelocity();m.clearVelocity();log('QA47_CROWD_FIXTURE '+JSON.stringify(q))}
 if(op==='block'){const n=pause47('nagi'),m=pause47('mitsu'),q={x:-10.5,y:71,z:24.5},r={x:-9.5,y:71,z:24.5};if(!bodyClear(dim(),q)||!bodyClear(dim(),r))throw Error('block fixture');n.teleport(q);m.teleport(r);n.clearVelocity();m.clearVelocity();log('QA47_BLOCK '+JSON.stringify(residentMotion(n,dim(),r,actorMap(),'nagi')))}
 if(op==='leave'){a47?.disconnect();b47?.disconnect();a47=b47=null}
 }catch(e){log('QA47_ERROR '+e+' '+e.stack)}})});
