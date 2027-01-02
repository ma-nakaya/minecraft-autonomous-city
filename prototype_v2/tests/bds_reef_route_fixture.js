// Test-only extension to bds_first_valley_fixture.js; never include in shipped BP.
import {COAST_PLAN as cp151} from './coast_plan.js';
import {COAST_APPROACH as ca151} from './coast_approach_plan.js';
import {coastDiscoveries as cd151} from './coast_rules.js';
import {groundTravel as gt151,groundMode as gm151,oceanProgress as op151} from './ocean.js';
const coast151={...Object.fromEntries(cp151.markers.map(m=>[m.id,{x:m.x,y:m.y,z:m.z}])),cache:pos148(ca151.cache)};
const qa151shoreInfo=p=>p?.isValid?{loc:p.location,journey:currentJourney(world,p),coast:cd151(world,p),ground:gm151(p),ocean:op151(p),hp:p.getComponent('minecraft:health').currentValue,hunger:hunger135(p),companion:info135(p).bound,walking:jobs135.has(p.name)}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa151shore')return;system.run(()=>{try{
 const [op,w,id,x,y,z]=ev.message.split(' '),p=w==='b'?b135:a135;
 if(op==='state'){log('QA151_SHORE_STATE '+JSON.stringify({a:qa151shoreInfo(a135),b:qa151shoreInfo(b135)}));return}
 if(op==='walk'){if(!coast151[id])throw Error('unknown point');walkBlock135(p,coast151[id])}
 if(op==='cell'){const q={x:Number(id),y:Number(x),z:Number(y)};walk135(p,path135(p,v=>v.x===q.x&&v.y===q.y&&v.z===q.z))}
 if(op==='tap'){if(!coast151[id])throw Error('unknown point');tapBlock135(p,coast151[id])}
 if(op==='down'||op==='up'){
  // Native form response cannot be clicked by SimulatedPlayer. Call the same
  // guarded production handler, only after the physical gate/native tap.
  log('QA151_SHORE_GATE '+op+' '+gt151(p,op));
 }
}catch(e){log('QA151_SHORE_ERROR '+e+' '+e.stack)}})});
