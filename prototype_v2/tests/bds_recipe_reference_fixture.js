// Isolated BDS actual material collection and the two existing native crafting tables.
import * as gt43 from '@minecraft/server-gametest';
import {BASIC_RECIPE_GUIDE as guide43} from './recipe_reference.js';
let a43=null,b43=null;
function state43(){const row=p=>({pos:p.location,wood:Array.from({length:36},(_,i)=>p.getComponent('minecraft:inventory').container.getItem(i)).filter(v=>v?.typeId===NS+'material_wood').reduce((n,v)=>n+v.amount,0)});log('QA43_STATE '+JSON.stringify({a:row(a43),b:row(b43),field:fieldStatus(),bench:typeAt(dim(),{x:3,y:71,z:10}),artisan:typeAt(dim(),{x:17,y:71,z:-12}),guide:guide43}))}
function tap43(p,q){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const v={x:q.x+x+.5,y:q.y,z:q.z+z+.5};if(clearAt(dim(),v)){p.teleport(v);p.clearVelocity();p.lookAtBlock(q);const gather=typeAt(dim(),q)===NS+'gather_wood';let ok=gather?p.interact():p.interactWithBlock(q);if(gather&&!ok)ok=p.breakBlock(q);log('QA43_TAP '+JSON.stringify(q)+' '+ok);return}}throw Error('no correct approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa43')return;system.run(()=>{try{const [op,who]=ev.message.split(' '),p=who==='b'?b43:a43;
 if(op==='players'){a43=gt43.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA43A','Survival');b43=gt43.spawnSimulatedPlayer({x:17.5,y:71,z:-8.5,dimension:dim()},'QA43B','Survival')}
 if(op==='state')state43();if(op==='bench')tap43(p,{x:3,y:71,z:10});if(op==='artisan')tap43(p,{x:17,y:71,z:-12});if(op==='branch'){const nodes=[{x:-14,y:71,z:3},{x:-20,y:71,z:26}];const q=nodes.find(q=>typeAt(dim(),q)===NS+'gather_wood');if(!q)throw Error('no loaded wood');tap43(p,q)}if(op==='sign')tap43(p,{x:12,y:73,z:-3});
 if(op==='leave'){a43.disconnect();b43.disconnect();a43=b43=null}
 }catch(e){log('QA43_ERROR '+e+' '+e.stack)}})});
