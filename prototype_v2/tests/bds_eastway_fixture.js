import {captureSummon as cap66} from './summon_ledger.js';
import {tradeInventory as iv66,writeInventorySlot as edit66} from './trade_inventory.js';
import * as gt66 from '@minecraft/server-gametest';
import {GROUND_EASTWAY as P66} from './ground_eastway_plan.js';
let a66,b66;const jobs66=new Map();
function ground66(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc66(p,q){p.teleport(q);p.clearVelocity()}
function walk66(p,points){const old=jobs66.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs66.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.35){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.6);if(stuck>=4){p.jump();stuck=0}},4);jobs66.set(p.name,h)}
function record66(p){return p?world.getDynamicProperty(NS+'ground_tile.eastway_record.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
const row66=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,record:record66(p),coverage:explorationCoverage(p)}:null;
const q66=v=>({x:v[0],y:v[1],z:v[2]});
function state66(){const companions=dim().getEntities({type:NS+'mete',location:{x:436,y:-57,z:108},maxDistance:30}).filter(e=>e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({loc:e.location,floor:typeAt(dim(),{x:e.location.x,y:Math.floor(e.location.y+.06)-1,z:e.location.z})}));log('QA66_STATE '+JSON.stringify({companions,tile:groundTileStatus(P66.id),old:groundTileStatus('northwood_03'),village:groundTileStatus('reed_basin_04'),a:row66(a66),b:row66(b66),marker:typeAt(dim(),q66(P66.marker)),arch:typeAt(dim(),{x:436,y:-52,z:97}),clay:typeAt(dim(),{x:442,y:-55,z:95})}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa66')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state66();
 if(op==='players'){a66=gt66.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA66A','Survival');b66=gt66.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA66B','Survival');ground66(a66);ground66(b66);system.runTimeout(()=>{loc66(a66,{x:366.5,y:-59,z:109.5});loc66(b66,{x:470.5,y:-53,z:100.5})},10)}
 if(op==='seam')walk66(a66,[{x:368.5,z:109.5},{x:375.5,z:109.5},{x:380.5,z:109.5}]);
 if(op==='arch_start')loc66(a66,{x:430.5,y:-56,z:97.5});
 if(op==='arch')walk66(a66,[{x:435.5,z:97.5},{x:437.5,z:97.5},{x:440.5,z:96.5}]);
 if(op==='shelter')walk66(b66,[{x:470.5,z:102.5},{x:470.5,z:105.5},{x:472.5,z:105.5}]);
 if(op==='marker'){const q=q66(P66.marker);b66.lookAtBlock(q);log('QA66_MARKER '+b66.interactWithBlock(q))}
 if(op==='clay_start')loc66(a66,{x:436.5,y:-57,z:105.5});
 if(op==='summon'){edit66(iv66(a66),{slot:0,item:{type:NS+'binding_whistle',amount:1}});a66.selectedSlotIndex=0;const r=cap66(world,a66,{species:'mete',kind:'craft',wildId:'qa:v066:mete',evidenceId:'qa:v066:binding'});if(!r.ok)throw Error('capture');handleSummonChat(world,a66,'召喚獣: 召喚 '+r.creature.id);log('QA66_SUMMON '+r.creature.id)}
 if(op==='clay_walk')walk66(a66,[{x:436.5,z:111.5},{x:436.5,z:116.5}]);
 if(op==='leave'){for(const h of jobs66.values())system.clearRun(h);jobs66.clear();a66?.disconnect();b66?.disconnect();a66=b66=null}
}catch(e){log('QA66_ERROR '+e+' '+e.stack)}})});
