import * as gt49 from '@minecraft/server-gametest';
import {GROUND_TILE as P49} from './ground_tile_plan.js';
let pa49,pb49;const walk49=new Map();
const H49=new Map(P49.height.map(([x,z,y])=>[x+','+z,y]));
const step49=(x,z)=>({x:x+.5,y:H49.get(x+','+z)+1,z:z+.5});
function ground49(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function record49(p){return p?world.getDynamicProperty('lanternmap:ground_tile.meadow_record.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa49')return;system.run(()=>{try{
 const [op,...args]=ev.message.split(' ');
 if(op==='state'){const m=P49.marker;log('QA49_STATE '+JSON.stringify({tile:groundTileStatus(),marker:typeAt(dim(),{x:m[0],y:m[1],z:m[2]}),water:P49.pond.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-55,z}))).length,a:pa49?.location??null,b:pb49?.location??null,recordA:record49(pa49),recordB:record49(pb49)}))}
 if(op==='players'){pa49=gt49.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA49A','Survival');pb49=gt49.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA49B','Survival');ground49(pa49);ground49(pb49);system.runTimeout(()=>{pa49.teleport({x:205.5,y:-59,z:-176.5});pb49.teleport(step49(263,-110));pa49.clearVelocity();pb49.clearVelocity()},10)}
 if(op==='walk'){const [who,x,z]=args;const pp=who==='a'?pa49:pb49,pos=step49(Number(x),Number(z));log('QA49_WALK_REQUEST '+JSON.stringify({who,pos,clear:bodyClear(dim(),pos),from:pp.location}));pp.stopMoving();walk49.set(pp.id,{p:pp,pos,until:system.currentTick+360})}
 if(op==='walk1'){pa49.navigateToLocation(step49(220,-174),1);pb49.navigateToLocation(step49(255,-122),1)}
 if(op==='walk2'){pa49.navigateToLocation(step49(234,-165),1);pb49.navigateToLocation(step49(235,-133),1)}
 if(op==='walk3'){pa49.navigateToLocation(step49(248,-159),1);pb49.navigateToLocation(step49(224,-151),1)}
 if(op==='marker'){const [x,y,z]=P49.marker;const q={x,y,z};for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]){const pos={x:x+.5+dx,y,z:z+.5+dz};if(bodyClear(dim(),pos)){pa49.teleport(pos);pa49.lookAtBlock(q);log('QA49_MARKER '+pa49.interactWithBlock(q));break}}}
 if(op==='leave'){walk49.clear();pa49?.disconnect();pb49?.disconnect();pa49=pb49=null}
 }catch(e){log('QA49_ERROR '+e+' '+e.stack)}})});


// Real simulated touch-like forward motion with jumps; no position writes during walking.
system.runInterval(()=>{for(const [id,v] of walk49){try{const p=v.p,q=v.pos,a=p.location,dist=Math.hypot(q.x-a.x,q.z-a.z);
 if(dist<.65&&Math.abs(q.y-a.y)<.6||system.currentTick>=v.until){p.stopMoving();walk49.delete(id);continue}
 p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.65);
 if(q.y>a.y+.7&&p.isOnGround)p.jump();
 }catch{walk49.delete(id)}}},3);
