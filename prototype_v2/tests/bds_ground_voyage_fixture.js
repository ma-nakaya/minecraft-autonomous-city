import {OCEAN_PLAN as op153} from './ocean_plan.js';
import {EAST_PLAN as ep153} from './east_plan.js';
import {groundTravel as travel153,groundMode as gm153,oceanProgress as ocean153} from './ocean.js';
import {eastProgress as east153} from './east.js';
const points153={...Object.fromEntries([...op153.markers,...ep153.markers].map(m=>[m.id,{x:m.x,y:m.y,z:m.z}])),sky:{x:9,y:50,z:-81}};
const info153=p=>p?.isValid?{loc:p.location,journey:currentJourney(world,p),ocean:ocean153(p),east:east153(p),ground:gm153(p),hp:p.getComponent('minecraft:health').currentValue,hunger:hunger135(p),items:info135(p).items,ledger:ledger135(world,p),walking:jobs135.has(p.name)}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa153ground')return;system.run(()=>{try{
 const [op,w,id]=ev.message.split(' '),p=w==='b'?b135:a135;
 if(op==='state'){log('QA153_GROUND_STATE '+JSON.stringify({a:info153(a135),b:info153(b135)}));return}
 if(op==='walk'){if(!points153[id])throw Error('unknown marker');walkBlock135(p,points153[id])}
 if(op==='tap'){if(!points153[id])throw Error('unknown marker');tapBlock135(p,points153[id])}
 if(op==='up'||op==='down')log('QA153_GROUND_TRAVEL '+op+' '+travel153(p,op));
}catch(e){log('QA153_GROUND_ERROR '+e+' '+e.stack)}})});
