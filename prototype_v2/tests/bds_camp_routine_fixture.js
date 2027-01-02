import * as gt122 from '@minecraft/server-gametest';
import {canSee as see122,bodyClear as clear122} from './navigation.js';
let a122,b122;
const q122=(x,y,z)=>({x,y,z}),es122=()=>dim().getEntities({type:NS+'camp_watcher',location:q122(235,-53,-279),maxDistance:55});
function ground122(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.charCodeAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function floor122(x,z){for(const y of [-53,-54,-52,-55,-51,-56,-57,-50]){const q=q122(x+.5,y,z+.5);if(clear122(dim(),q))return q}return null}
function loc122(p,q){if(!clear122(dim(),q))throw Error('fixture blocked '+JSON.stringify(q));p.stopMoving();p.teleport(q);p.clearVelocity()}
function state122(){const s=northwoodLifeStatus();log('QA122_STATE '+JSON.stringify({tod:world.getTimeOfDay(),guard:es122().map(e=>({loc:e.location,id:e.id,tag:e.getTags(),hp:e.getComponent('minecraft:health').currentValue,role:e.getProperty(NS+'camp_role'),activity:e.getProperty(NS+'camp_activity'),roof:typeAt(dim(),{...e.location,y:e.location.y+3}),rotation:e.getRotation()})),life:s.slots.filter(v=>v.kind==='camp_guard'),stats:s.stats,a:a122?{loc:a122.location,hp:a122.getComponent('minecraft:health').currentValue}:null,b:b122?{loc:b122.location,hp:b122.getComponent('minecraft:health').currentValue}:null}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa122')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){const far=floor122(269,-282)??floor122(268,-281);if(!far)throw Error('far floor');a122=gt122.spawnSimulatedPlayer({...far,dimension:dim()},'QA122A','Survival');b122=gt122.spawnSimulatedPlayer({...far,x:far.x+1,dimension:dim()},'QA122B','Survival');ground122(a122);ground122(b122);world.setTimeOfDay(14000)}
 if(op==='state')state122();
 if(op==='shift')world.setTimeOfDay(19000);
 if(op==='reveille'){const watch=es122().find(e=>e.getProperty(NS+'camp_activity')===2);if(!watch)throw Error('watcher not on duty');const from=watch.location,candidates=[];for(let x=245;x<=253;x++)for(let z=-285;z<=-275;z++){const to=floor122(x,z);if(!to)continue;const d=Math.hypot(from.x-to.x,from.y-to.y,from.z-to.z);if(d>=5&&d<=14&&(see122(dim(),{...from,y:from.y-.45},{...to,y:to.y-.5})||see122(dim(),{...from,y:from.y-.25},{...to,y:to.y-.8})))candidates.push({to,d})}const row=candidates.sort((a,b)=>a.d-b.d)[0];if(!row)throw Error('no actual view to watch');watch.setRotation({x:0,y:Math.atan2(-(row.to.x-from.x),row.to.z-from.z)*180/Math.PI});loc122(a122,row.to);log('QA122_REVEILLE '+JSON.stringify({watch:watch.location,target:row.to}))}
 if(op==='retreat'){const far=floor122(269,-282)??floor122(268,-281);loc122(a122,far);a122.getComponent('minecraft:health').setCurrentValue(20)}
 if(op==='leave'){a122?.disconnect();b122?.disconnect();a122=b122=null}
}catch(e){log('QA122_ERROR '+e+' '+e.stack)}})});
