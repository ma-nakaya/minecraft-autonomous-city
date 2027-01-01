import * as gt52 from '@minecraft/server-gametest';
let a52,b52,raw52,unknown52;
function ground52(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function state52(){const entities=dim().getEntities({type:NS+'village_resident'}).map(e=>({name:e.nameTag,loc:e.location,tags:e.getTags(),hp:e.getComponent('minecraft:health').currentValue,carry:e.getProperty(NS+'carrying'),work:e.getProperty(NS+'working')}));log('QA52_STATE '+JSON.stringify({...villageStatus(),entities,old:groundTileStatus('east_meadow_01'),tile:groundTileStatus('windgrain_02'),clock:world.getTimeOfDay(),sim:world.getDynamicProperty(NS+'sim_clock'),foodA:a52?Array.from({length:a52.getComponent('minecraft:inventory').container.size},(_,i)=>a52.getComponent('minecraft:inventory').container.getItem(i)).filter(x=>x?.typeId===NS+'trail_ration').reduce((n,x)=>n+x.amount,0):null,foodB:b52?Array.from({length:b52.getComponent('minecraft:inventory').container.size},(_,i)=>b52.getComponent('minecraft:inventory').container.getItem(i)).filter(x=>x?.typeId===NS+'trail_ration').reduce((n,x)=>n+x.amount,0):null,physical:[[303,-39],[277,-74],[274,-71]].map(([x,z])=>typeAt(dim(),{x,y:-54,z}))}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa52')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state52();
 if(op==='players'){a52=gt52.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA52A','Survival');b52=gt52.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA52B','Survival');ground52(a52);ground52(b52);system.runTimeout(()=>{a52.teleport({x:286.5,y:-54,z:-76.5});b52.teleport({x:307.5,y:-54,z:-42.5});a52.clearVelocity();b52.clearVelocity()},10)}
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='night')world.setTimeOfDay(15000);
 if(op==='tap'||op==='handler'||op==='hit'){const e=dim().getEntities({type:NS+'village_resident'}).find(x=>x.hasTag('village:windgrain:runa:1'));if(!e)throw Error('Runa absent');const {x,y,z}=e.location;let found=false;
 for(const [dx,dz] of [[0,2],[0,-2],[2,0],[-2,0],[0,1.5],[0,-1.5],[1.5,0],[-1.5,0]]){const r={x:x+dx,y,z:z+dz};if(bodyClear(dim(),r)&&canSee(dim(),r,e.location)){a52.teleport(r);a52.clearVelocity();a52.lookAtEntity(e);found=true;break}}
 if(!found)throw Error('no clear approach');
 if(op==='tap'){log('QA52_TAP '+a52.interactWithEntity(e));system.runTimeout(()=>{a52.lookAtEntity(e);log('QA52_INTERACT '+a52.interact())},4)}
 if(op==='handler')log('QA52_HANDLER '+villageTap(a52,e));
 if(op==='hit')log('QA52_HURT_GUARD '+e.applyDamage(1,{cause:'entityAttack',damagingEntity:a52}));
 }
 if(op==='corrupt'){raw52=world.getDynamicProperty(NS+'windgrain.food.v1');world.setDynamicProperty(NS+'windgrain.food.v1','{broken')}
 if(op==='restore'){if(typeof raw52!=='string')throw Error('no captured stock');world.setDynamicProperty(NS+'windgrain.food.v1',raw52)}
 if(op==='unknown'){unknown52=dim().spawnEntity(NS+'village_resident',{x:289.5,y:-54,z:-76.5});unknown52.addTag('qa52-unknown')}
 if(op==='removeUnknown'){if(!unknown52?.hasTag('qa52-unknown'))throw Error('not fixture');unknown52.remove();unknown52=null}
 if(op==='leave'){a52?.disconnect();b52?.disconnect();a52=b52=null}
 }catch(e){log('QA52_ERROR '+e+' '+e.stack)}})});

try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>log('QA52_NATIVE_EVENT '+ev.target?.typeId+' '+ev.player?.name))}catch(e){log('QA52_ERROR '+e)}
