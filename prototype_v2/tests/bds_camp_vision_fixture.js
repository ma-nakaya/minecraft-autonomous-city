import * as gt120 from '@minecraft/server-gametest';
import {CAMP_PLAN as cp120} from './camp_plan.js';
import {allowed as allowed120,campTargetAllowed as oldCamp120} from './northwood_life_rules.js';
import {canSee as see120,clearLine as line120} from './navigation.js';
import {battleDisplayFor as bd120} from './battle_display.js';
let a120,b120,wall120=[],arena120=null;
const area120=new Map(cp120.area.cells.map(([x,y,z])=>[x+','+z,y]));
const q120=(x,y,z)=>({x,y,z}),es120=()=>dim().getEntities({type:NS+'camp_watcher',location:q120(235,-53,-279),maxDistance:55});
function ground120(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.charCodeAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc120(p,q){if(!bodyClear(dim(),q))throw Error('fixture blocked '+JSON.stringify(q));p.stopMoving();p.teleport(q);p.clearVelocity()}
function floor120(x,z){for(const y of [-53,-54,-52,-55,-51,-56,-57,-50]){const q=q120(x+.5,y,z+.5);if(bodyClear(dim(),q))return q}return null}
function clear120(){for(const q of wall120){if(typeAt(dim(),q)!=='lanternmap:stone')throw Error('fixture wall changed');dim().getBlock(q).setType('minecraft:air')}wall120=[]}
function setwall120(rows){if(wall120.length)throw Error('old wall remains');if(rows.some(q=>typeAt(dim(),q)!=='minecraft:air'||dim().getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length))throw Error('wall not clear');for(const q of rows){dim().getBlock(q).setType('lanternmap:stone');if(typeAt(dim(),q)!=='lanternmap:stone')throw Error('wall not installed');wall120.push(q)}}
function chooseArena120(){
 const d=dim(),candidate=[];
 const see=(a,b)=>see120(d,{...a,y:a.y-.45},{...b,y:b.y-.5})||see120(d,{...a,y:a.y-.25},{...b,y:b.y-.8});
 const air=q=>typeAt(d,q)==='minecraft:air'&&d.getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length===0;
 for(const z of [-283,-282,-281,-284,-280,-279,-278,-277,-276])for(const y of [-53,-54,-52]){
  const w=[];for(let zz=z-2;zz<=z+2;zz++)for(let yy=y;yy<=y+2;yy++)w.push(q120(243,yy,zz));
  if(!w.every(air))continue;
  for(const x of [240,239,238,241,237])for(const tx of [249,248,250,247,251]){
   const from=q120(x+.5,y,z+.5),to=q120(tx+.5,y,z+.5);
   if(!bodyClear(d,from,.44)||!bodyClear(d,to,.44)||!see(from,to)||!line120(d,from,to))continue;
   const from2=[q120(x-2+.5,y,z+.5),q120(x+.5,y,z-2+.5),q120(x+.5,y,z+2+.5)].find(q=>bodyClear(d,q,.44));
   if(from2)return {from,from2,to,w};
   candidate.push({from,to});
  }
 }
 throw Error('no actual unobstructed east-edge corridor '+JSON.stringify(candidate.slice(0,3)))
}
function chooseHide120(){
 const d=dim(),p=a120.location;
 for(let x=Math.max(250,Math.floor(p.x)+2);x<=258;x++)for(const z of [Math.floor(p.z),Math.floor(p.z)-1,Math.floor(p.z)+1,-283,-282])for(const y of [-53,-54,-52,-55]){
  const base=q120(x+.5,y,z+.5),w=[];
  if(!bodyClear(d,base))continue;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;for(let yy=y;yy<=y+2;yy++)w.push(q120(x+dx,yy,z+dz))}
  if(w.every(q=>typeAt(d,q)==='minecraft:air'&&d.getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length===0))return {base,w}
 }
 throw Error('no physically clear concealment cell')
}
function player120(p){return p?{id:p.id,loc:p.location,hp:p.getComponent('minecraft:health').currentValue,battle:bd120(p)??null,oldCamp:oldCamp120(area120,p.location)}:null}
function state120(){const s=northwoodLifeStatus();log('QA120_STATE '+JSON.stringify({a:player120(a120),b:player120(b120),life:s.slots.filter(v=>v.kind==='camp_guard'),stats:s.stats,wall:wall120.length,guard:es120().map(e=>({tag:e.getTags(),loc:e.location,rotation:e.getRotation(),hp:e.getComponent('minecraft:health').currentValue,home:allowed120(area120,e.location),role:e.getProperty(NS+'camp_role'),seeA:a120?see120(dim(),{...e.location,y:e.location.y-.45},{...a120.location,y:a120.location.y-.5}):false}))}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa120')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){const far=floor120(269,-282)??floor120(268,-281);if(!far)throw Error('far floor');a120=gt120.spawnSimulatedPlayer({...far,dimension:dim()},'QA120A','Survival');b120=gt120.spawnSimulatedPlayer({...far,x:far.x+1,dimension:dim()},'QA120B','Survival');ground120(a120);ground120(b120);world.setTimeOfDay(1000)}
 if(op==='state')state120();
 if(op==='screen'){const club=es120().find(e=>e.hasTag('northlife:camp_0_0:1')),thrower=es120().find(e=>e.hasTag('northlife:camp_0_1:1'));if(!club||!thrower)throw Error('existing guards absent');arena120=chooseArena120();const {from,from2,to,w}=arena120;club.teleport(from);club.clearVelocity();club.setRotation({x:0,y:-90});thrower.teleport(from2);thrower.clearVelocity();thrower.setRotation({x:0,y:90});setwall120(w);loc120(a120,to);log('QA120_SCREEN '+JSON.stringify({from,from2,to,wall:wall120.length}))}
 if(op==='open'){clear120();const club=es120().find(e=>e.hasTag('northlife:camp_0_0:1'));if(!club)throw Error('missing club');const dx=a120.location.x-club.location.x,dz=a120.location.z-club.location.z;club.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI});const thrower=es120().find(e=>e.hasTag('northlife:camp_0_1:1'));if(thrower){const x=a120.location.x-thrower.location.x,z=a120.location.z-thrower.location.z;thrower.setRotation({x:0,y:Math.atan2(x,-z)*180/Math.PI})}log('QA120_OPEN '+JSON.stringify(club.location))}
 if(op==='hide'){const {base,w}=chooseHide120();setwall120(w);loc120(a120,base);a120.getComponent('minecraft:health').setCurrentValue(20);log('QA120_HIDE '+JSON.stringify(base))}
 if(op==='leave'){a120?.disconnect();b120?.disconnect();a120=b120=null;clear120()}
}catch(e){log('QA120_ERROR '+e+' '+e.stack)}})});
