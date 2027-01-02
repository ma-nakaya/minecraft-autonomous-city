import * as gt126 from '@minecraft/server-gametest';
import {MEADOW_CAVE as P126} from './meadow_cave_plan.js';
import {readTreasureLedger as read126} from './treasure.js';
import {visibleBlock as visible126} from './investigation.js';
let a126,b126;const jobs126=new Map(),who126=p=>p.name.normalize('NFC').toLowerCase(),q126=q=>({x:q[0],y:q[1],z:q[2]}),center126=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
function ground126(p){let h=2166136261;for(const c of who126(p)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who:who126(p),found:[],ground:true}))}
function stop126(p){const id=jobs126.get(p.name);if(id)system.clearRun(id);jobs126.delete(p.name);p.stopMoving();p.clearVelocity()}
function route126(p,target){
 const start=[Math.floor(p.location.x),Math.round(p.location.y),Math.floor(p.location.z)],nodes=new Map(P126.walk.map(q=>[q.join(','),q]));
 const key=q=>q.join(','),prev=new Map([[key(start),null]]),todo=[start];
 for(let i=0;i<todo.length;i++){const q=todo[i];if(key(q)===key(target))break;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const dy of [0,-1,1]){
   const v=[q[0]+dx,q[1]+dy,q[2]+dz],k=key(v);if(prev.has(k)||!nodes.has(k)||!bodyClear(dim(),center126(v),.30))continue;prev.set(k,q);todo.push(v);
  }
 }
 if(!prev.has(key(target)))throw Error('no actual route '+JSON.stringify({start,target,n:todo.length}));const path=[];let q=target;while(q){path.push(center126(q));q=prev.get(key(q))}return path.reverse().slice(1)
}
function walk126(p,w,target){
 stop126(p);const path=route126(p,target);let i=0,n=0,old=null,stuck=0;
 log('QA126_ROUTE '+w+' '+path.length+' '+JSON.stringify(path.at(-1)));
 const id=system.runInterval(()=>{try{if(!p.isValid||++n>1800){stop126(p);log('QA126_WALK_TIMEOUT '+w+' '+JSON.stringify(p.location));return}
  const a=p.location,q=path[i];if(!q){stop126(p);log('QA126_ARRIVED '+w+' '+JSON.stringify(a));return}
  if(Math.hypot(q.x-a.x,q.z-a.z)<.28&&Math.abs(q.y-a.y)<.65){i++;p.stopMoving();return}
  if(old&&Math.hypot(a.x-old.x,a.z-old.z)<.02)stuck++;else stuck=0;old={...a};
  p.lookAtLocation({x:q.x,y:p.getHeadLocation().y,z:q.z});p.moveRelative(0,1,.40);if(q.y>a.y+.25||stuck>=5){p.jump();stuck=0}
 }catch(e){stop126(p);log('QA126_WALK_ERROR '+e)}},2);jobs126.set(p.name,id)
}
function state126(){const row=p=>p?{loc:p.location,hp:p.getComponent('minecraft:health').currentValue,cache:read126(world,p).opened.meadow_wayfarer_cave??null,shards:read126(world,p).shards,visible:visible126(p,q126(P126.cache),.35,4.5)}:null;log('QA126_STATE '+JSON.stringify({site:meadowCaveStatus(),a:row(a126),b:row(b126),first:typeAt(dim(),q126(P126.edits[0])),road:typeAt(dim(),{x:225,y:-56,z:-187}),concealed:!canSee(dim(),center126(P126.walk[0]),center126(P126.cache))}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa126')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b126:a126;
 if(op==='state')state126();
 if(op==='conflict')dim().getBlock(q126(P126.edits[0])).setType('minecraft:gold_block');
 if(op==='restore')dim().getBlock(q126(P126.edits[0])).setType(P126.edits[0][3]);
 if(op==='players'){a126=gt126.spawnSimulatedPlayer({...center126(P126.walk[0]),dimension:dim()},'QA126A','Survival');b126=gt126.spawnSimulatedPlayer({...center126(P126.exit.at(-1)),dimension:dim()},'QA126B','Survival');ground126(a126);ground126(b126);world.setTimeOfDay(1000)}
 if(op==='walk')walk126(p,w,w==='a'?[243,-53,-183]:[244,-53,-182]);
 if(op==='exit')walk126(p,w,w==='a'?P126.exit.at(-1):P126.walk[0]);
 if(op==='cache'){stop126(p);p.lookAtBlock(q126(P126.cache));log('QA126_NATIVE_CACHE '+p.name+' '+p.interactWithBlock(q126(P126.cache)))}
 if(op==='leave'){for(const p of [a126,b126])if(p){stop126(p);p.disconnect()}a126=b126=null}
}catch(e){log('QA126_ERROR '+e+' '+e.stack)}})});
