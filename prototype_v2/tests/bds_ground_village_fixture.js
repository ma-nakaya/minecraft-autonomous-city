import * as gt51 from '@minecraft/server-gametest';
import {GROUND_VILLAGE as V51} from './ground_village_plan.js';
import {GROUND_TILE as M51} from './ground_tile_plan.js';
let a51,b51;
function pt51(v){return {x:v[0],y:v[1],z:v[2]}}
function center51(v){return {x:v[0]+.5,y:v[1],z:v[2]+.5}}
function ground51(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function record51(p){return p?world.getDynamicProperty('lanternmap:ground_tile.windgrain_record.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
function state51(){const row=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,hunger:hungerSnapshot(p)?.value,record:record51(p)}:null;log('QA51_STATE '+JSON.stringify({tile:groundTileStatus(V51.id),old:groundTileStatus(M51.id),oldMarker:typeAt(dim(),pt51(M51.marker)),water:V51.channel.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-58,z}))).length,doors:V51.doors.map(g=>g.map(v=>typeAt(dim(),pt51(v)))),a:row(a51),b:row(b51),rest:typeAt(dim(),pt51(V51.rest)),bench:typeAt(dim(),pt51(V51.workbench)),marker:typeAt(dim(),pt51(V51.marker))}))}
function near51(p,v,offsets){const q=pt51(v);for(const [dx,dz] of offsets){const a={x:q.x+dx+.5,y:q.y,z:q.z+dz+.5};if(bodyClear(dim(),a)){p.teleport(a);p.clearVelocity();p.lookAtBlock(q);return q}}throw Error('No valid approach '+JSON.stringify(v))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa51')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state51();
 if(op==='players'){a51=gt51.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA51A','Survival');b51=gt51.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA51B','Survival');ground51(a51);ground51(b51);system.runTimeout(()=>{a51.teleport({x:263.5,y:-59,z:-106.5});b51.teleport({x:300.5,y:-59,z:22.5});a51.clearVelocity();b51.clearVelocity()},10)}
 if(op==='seamwalk'){a51.navigateToLocation({x:263.5,y:-58,z:-97.5},1)}
 if(op==='outside'){a51.teleport({x:282.5,y:V51.structures[0].floor+1,z:-75.5});a51.clearVelocity();a51.lookAtLocation({x:278.5,y:a51.location.y,z:-75.5})}
 if(op==='enter'){a51.navigateToLocation({x:277.5,y:V51.structures[0].floor+1,z:-75.5},1)}
 if(op==='retreat'){a51.navigateToLocation({x:290.5,y:V51.structures[0].floor+1,z:-75.5},1)}
 if(op==='rest'){const v=V51.rest,q=near51(a51,v,[[1,0],[0,1],[-1,0],[0,-1]]);a51.getComponent('minecraft:health').setCurrentValue(10);hungerSnapshot(a51).c.setCurrentValue(2);log('QA51_REST '+a51.interactWithBlock(q))}
 if(op==='bench'){const q=near51(a51,V51.workbench,[[1,0],[0,1],[-1,0],[0,-1]]);log('QA51_BENCH '+a51.interactWithBlock(q))}
 if(op==='marker'){const q=near51(a51,V51.marker,[[0,-1],[0,1],[-1,0],[1,0]]);log('QA51_MARKER '+a51.interactWithBlock(q))}
 if(op==='leave'){a51?.disconnect();b51?.disconnect();a51=b51=null}
 }catch(e){log('QA51_ERROR '+e+' '+e.stack)}})});

