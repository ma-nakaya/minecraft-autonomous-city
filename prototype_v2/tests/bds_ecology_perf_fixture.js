// Isolated GameTest performance fixture; never shipped to live BP.
// Actual existing world wildlife only. No fake targets or rewards.
import * as gt150 from '@minecraft/server-gametest';
import {loadedWild as wild150} from './ecology.js';
let p150a=null,p150b=null;
function state150(){
 const row=p=>p?.isValid?{pos:p.location,hp:p.getComponent('minecraft:health')?.currentValue}:null;
 return {a:row(p150a),b:row(p150b),wild:wild150(dim()).map(v=>({id:v.wildId,pos:v.e.location,hp:v.e.getComponent('minecraft:health')?.currentValue})).sort((a,b)=>a.id.localeCompare(b.id))};
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{
 if(ev.id!=='lanternmap:qa150perf'||!isServerEvent(ev))return;
 system.run(()=>{try{
  if(ev.message.trim()==='players'){
   if(p150a?.isValid||p150b?.isValid)throw Error('already created');
   const a={x:5.5,y:71,z:21.5},b={x:80.5,y:71,z:21.5};
   if(!bodyClear(dim(),a,.35)||!bodyClear(dim(),b,.35))throw Error('QA cells obstructed');
   p150a=gt150.spawnSimulatedPlayer({...a,dimension:dim()},'QA150A','Survival');
   p150b=gt150.spawnSimulatedPlayer({...b,dimension:dim()},'QA150B','Survival');
   log('QA150_PLAYERS '+JSON.stringify(state150()));
  }else if(ev.message.trim()==='state')log('QA150_STATE '+JSON.stringify(state150()));
 }catch(e){log('QA150_ERROR '+String(e))}})
});
