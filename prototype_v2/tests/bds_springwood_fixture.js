import * as gt66 from '@minecraft/server-gametest';
import {GROUND_SPRINGWOOD as P66} from './ground_springwood_plan.js';
let a66,b66;const jobs66=new Map();
function ground66(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc66(p,q){p.teleport(q);p.clearVelocity()}
function walk66(p,points){const old=jobs66.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs66.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.35){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.6);if(stuck>=4){p.jump();stuck=0}},4);jobs66.set(p.name,h)}

function record66(p,key){return p?world.getDynamicProperty(NS+'ground_tile.'+key+'.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
const row66=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,record:record66(p,'springwood_record'),side:record66(p,'spring_overlook_record'),coverage:explorationCoverage(p)}:null;
const q66=v=>({x:v[0],y:v[1],z:v[2]});
function state66(){log('QA100_STATE '+JSON.stringify({tile:groundTileStatus(P66.id),old:groundTileStatus('eastway_05'),village:groundTileStatus('windgrain_02'),a:row66(a66),b:row66(b66),marker:typeAt(dim(),q66(P66.marker)),side:typeAt(dim(),q66(P66.sideMarker)),bridge:typeAt(dim(),{x:585,y:-55,z:83}),water:typeAt(dim(),{x:585,y:-56,z:83}),shore:typeAt(dim(),{x:560,y:-55,z:83})}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa100')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state66();
 if(op==='players'){a66=gt66.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA100A','Survival');b66=gt66.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA100B','Survival');ground66(a66);ground66(b66);system.runTimeout(()=>{loc66(a66,{x:510.5,y:-59,z:64.5});loc66(b66,{x:609.5,y:-56,z:63.5})},10)}
 if(op==='seam')walk66(a66,[{x:513.5,z:64.5},{x:518.5,z:64.5}]);
 if(op==='south_start')loc66(b66,{x:510.5,y:-59,z:119.5});
 if(op==='south')walk66(b66,[{x:513.5,z:119.5},{x:518.5,z:119.5}]);
 if(op==='bridge_start')loc66(a66,{x:566.5,y:-55,z:83.5});
 if(op==='bridge')walk66(a66,[{x:570.5,z:83.5},{x:585.5,z:83.5},{x:598.5,z:83.5},{x:604.5,z:83.5}]);
 if(op==='house_start')loc66(b66,{x:609.5,y:-56,z:63.5});
 if(op==='house')walk66(b66,[{x:609.5,z:65.5},{x:609.5,z:68.5},{x:611.5,z:68.5}]);
 if(op==='marker'){const q=q66(P66.marker);b66.lookAtBlock(q);log('QA100_MARKER '+b66.interactWithBlock(q))}
 if(op==='overlook_start')loc66(a66,{x:619.5,y:-51,z:133.5});
 if(op==='overlook')walk66(a66,[{x:619.5,z:135.5},{x:619.5,z:138.5},{x:619.5,z:140.5}]);
 if(op==='side'){const q=q66(P66.sideMarker);a66.lookAtBlock(q);log('QA100_SIDE '+a66.interactWithBlock(q))}
 if(op==='leave'){for(const h of jobs66.values())system.clearRun(h);jobs66.clear();a66?.disconnect();b66?.disconnect();a66=b66=null}
}catch(e){log('QA100_ERROR '+e+' '+e.stack)}})});
