import * as gt121 from '@minecraft/server-gametest';
import {CAMP_PLAN as cp121} from './camp_plan.js';
import {allowed as allowed121,campTargetAllowed as oldCamp121} from './northwood_life_rules.js';
import {canSee as see121,clearLine as line121} from './navigation.js';
import {battleDisplayFor as bd121} from './battle_display.js';
let a121,b121,wall121=[],arena121=null;
const area121=new Map(cp121.area.cells.map(([x,y,z])=>[x+','+z,y]));
const q121=(x,y,z)=>({x,y,z}),es121=()=>dim().getEntities({type:NS+'camp_watcher',location:q121(235,-53,-279),maxDistance:55});
function ground121(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.charCodeAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc121(p,q){if(!bodyClear(dim(),q))throw Error('fixture blocked '+JSON.stringify(q));p.stopMoving();p.teleport(q);p.clearVelocity()}
function floor121(x,z){for(const y of [-53,-54,-52,-55,-51,-56,-57,-50]){const q=q121(x+.5,y,z+.5);if(bodyClear(dim(),q))return q}return null}
function clear121(){for(const q of wall121){if(typeAt(dim(),q)!=='lanternmap:stone')throw Error('fixture wall changed');dim().getBlock(q).setType('minecraft:air')}wall121=[]}
function setwall121(rows){if(wall121.length)throw Error('old wall remains');if(rows.some(q=>typeAt(dim(),q)!=='minecraft:air'||dim().getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length))throw Error('wall not clear');for(const q of rows){dim().getBlock(q).setType('lanternmap:stone');if(typeAt(dim(),q)!=='lanternmap:stone')throw Error('wall not installed');wall121.push(q)}}
function chooseArena121(mode){
 const d=dim(),candidate=[];
 const see=(a,b)=>see121(d,{...a,y:a.y-.45},{...b,y:b.y-.5})||see121(d,{...a,y:a.y-.25},{...b,y:b.y-.8});
 const air=q=>typeAt(d,q)==='minecraft:air'&&d.getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length===0;
 for(const z of [-283,-282,-281,-284,-280,-279,-278,-277,-276])for(const y of [-53,-54,-52]){
  const w=[];for(let zz=z-2;zz<=z+2;zz++)for(let yy=y;yy<=y+2;yy++)w.push(q121(243,yy,zz));
  if(!w.every(air))continue;
  for(const x of (mode==='sound'?[241,240,242]:[238,239,237,240]))for(const tx of (mode==='sound'?[245,246]:[251,250,249])){
   const from=q121(x+.5,y,z+.5),to=q121(tx+.5,y,z+.5);
   if(mode==='sound'&&Math.hypot(from.x-to.x,from.z-to.z)>5.0)continue;if(mode!=='sound'&&Math.hypot(from.x-to.x,from.z-to.z)<11)continue;if(!bodyClear(d,from,.44)||!bodyClear(d,to,.44)||!see(from,to)||!line121(d,from,to))continue;
   const from2=[q121(x-2+.5,y,z+.5),q121(x+.5,y,z-2+.5),q121(x+.5,y,z+2+.5)].find(q=>bodyClear(d,q,.44));
   if(from2)return {from,from2,to,w};
   candidate.push({from,to});
  }
 }
 throw Error('no actual unobstructed east-edge corridor '+JSON.stringify(candidate.slice(0,3)))
}
function chooseHide121(){
 const d=dim(),p=a121.location;
 for(let x=Math.max(250,Math.floor(p.x)+2);x<=258;x++)for(const z of [Math.floor(p.z),Math.floor(p.z)-1,Math.floor(p.z)+1,-283,-282])for(const y of [-53,-54,-52,-55]){
  const base=q121(x+.5,y,z+.5),w=[];
  if(!bodyClear(d,base))continue;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;for(let yy=y;yy<=y+2;yy++)w.push(q121(x+dx,yy,z+dz))}
  if(w.every(q=>typeAt(d,q)==='minecraft:air'&&d.getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:.85}).length===0))return {base,w}
 }
 throw Error('no physically clear concealment cell')
}
function player121(p){return p?{id:p.id,loc:p.location,hp:p.getComponent('minecraft:health').currentValue,sneaking:p.isSneaking,sprinting:p.isSprinting,grounded:p.isOnGround,battle:bd121(p)??null,oldCamp:oldCamp121(area121,p.location)}:null}
function state121(){const s=northwoodLifeStatus();log('QA121_STATE '+JSON.stringify({a:player121(a121),b:player121(b121),life:s.slots.filter(v=>v.kind==='camp_guard'),stats:s.stats,wall:wall121.length,guard:es121().map(e=>({tag:e.getTags(),loc:e.location,rotation:e.getRotation(),hp:e.getComponent('minecraft:health').currentValue,home:allowed121(area121,e.location),role:e.getProperty(NS+'camp_role'),seeA:a121?see121(dim(),{...e.location,y:e.location.y-.45},{...a121.location,y:a121.location.y-.5}):false}))}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa121')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){const far=floor121(269,-282)??floor121(268,-281);if(!far)throw Error('far floor');a121=gt121.spawnSimulatedPlayer({...far,dimension:dim()},'QA121A','Survival');b121=gt121.spawnSimulatedPlayer({...far,x:far.x+1,dimension:dim()},'QA121B','Survival');ground121(a121);ground121(b121);world.setTimeOfDay(1000)}
 if(op==='state')state121();
 if(op==='screen'||op==='soundScreen'){const club=es121().find(e=>e.hasTag('northlife:camp_0_0:1')),thrower=es121().find(e=>e.hasTag('northlife:camp_0_1:1'));if(!club||!thrower)throw Error('existing guards absent');arena121=chooseArena121(op==='soundScreen'?'sound':'sight');const {from,from2,to,w}=arena121;club.teleport(from);club.clearVelocity();club.setRotation({x:0,y:-90});thrower.teleport(from2);thrower.clearVelocity();thrower.setRotation({x:0,y:90});setwall121(w);loc121(a121,to);log('QA121_SCREEN '+JSON.stringify({from,from2,to,wall:wall121.length}))}
 if(op==='crouch'){a121.isSneaking=true;a121.isSprinting=false;log('QA121_CROUCH '+a121.isSneaking)}
 if(op==='stand'){a121.isSneaking=false;log('QA121_STAND '+a121.isSneaking);const e=es121().find(v=>v.hasTag('northlife:camp_0_0:1'));if(e){const dx=a121.location.x-e.location.x,dz=a121.location.z-e.location.z;e.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI})}}
 if(op==='sneakWalk'||op==='sprintWalk'){if(op==='sprintWalk'){if(!arena121||!wall121.length)throw Error('sound fixture missing');const club=es121().find(e=>e.hasTag('northlife:camp_0_0:1')),thrower=es121().find(e=>e.hasTag('northlife:camp_0_1:1'));if(!club||!thrower||!bodyClear(dim(),arena121.from)||!bodyClear(dim(),arena121.from2))throw Error('sound fixture positions');club.teleport(arena121.from);club.clearVelocity();club.setRotation({x:0,y:90});thrower.teleport(arena121.from2);thrower.clearVelocity();thrower.setRotation({x:0,y:90});log('QA121_SECOND_SOUND_FIXTURE '+JSON.stringify({club:club.location,thrower:thrower.location,a:a121.location}))}const a=a121.location;const q={x:a.x,y:a.y,z:a.z+(op==='sneakWalk'?1:-1)};if(!bodyClear(dim(),q))throw Error('sound walk blocked');a121.isSneaking=op==='sneakWalk';a121.isSprinting=op==='sprintWalk';a121.lookAtLocation(q);a121.moveRelative(0,1,op==='sneakWalk'?.3:.9);system.runTimeout(()=>a121?.stopMoving(),op==='sneakWalk'?12:7);log('QA121_SOUND_WALK '+op+' '+JSON.stringify({from:a,target:q,sneaking:a121.isSneaking,sprinting:a121.isSprinting}))}
 if(op==='open'){clear121();const club=es121().find(e=>e.hasTag('northlife:camp_0_0:1'));if(!club)throw Error('missing club');const dx=a121.location.x-club.location.x,dz=a121.location.z-club.location.z;club.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI});const thrower=es121().find(e=>e.hasTag('northlife:camp_0_1:1'));if(thrower){const x=a121.location.x-thrower.location.x,z=a121.location.z-thrower.location.z;thrower.setRotation({x:0,y:Math.atan2(x,-z)*180/Math.PI})}log('QA121_OPEN '+JSON.stringify(club.location))}
 if(op==='hide'){const {base,w}=chooseHide121();setwall121(w);loc121(a121,base);a121.getComponent('minecraft:health').setCurrentValue(20);log('QA121_HIDE '+JSON.stringify(base))}
 if(op==='retreat'){const far=floor121(269,-282)??floor121(268,-281);if(!far)throw Error('far retreat floor');a121.isSneaking=false;a121.isSprinting=false;loc121(a121,far);log('QA121_RETREAT '+JSON.stringify(a121.location))}
 if(op==='leave'){a121?.disconnect();b121?.disconnect();a121=b121=null;clear121()}
}catch(e){log('QA121_ERROR '+e+' '+e.stack)}})});
