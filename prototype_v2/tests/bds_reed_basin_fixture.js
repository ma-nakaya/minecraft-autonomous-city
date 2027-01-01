import * as gt62 from '@minecraft/server-gametest';
import {GROUND_REED_BASIN as N62} from './ground_reed_basin_plan.js';
let a62,b62;
const jobs62=new Map();
function walk62(p,points){const old=jobs62.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs62.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.28){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.45);if(stuck>=6){p.jump();stuck=0}},4);jobs62.set(p.name,h)}
function ground62(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const pt62=v=>({x:v[0],y:v[1],z:v[2]});
function record62(p){return p?world.getDynamicProperty(NS+'ground_tile.reed_basin_record.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
const row62=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,record:record62(p),coverage:explorationCoverage(p)}:null;
const wet62=new Set(N62.wet.map(v=>v.join(',')));
const ring62=[...new Set(N62.wet.flatMap(([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]].map(q=>q.join(','))).filter(s=>!wet62.has(s)))].map(s=>s.split(',').map(Number));
function state62(){const ready=groundTileStatus(N62.id).phase==='complete';log('QA62_STATE '+JSON.stringify({tile:groundTileStatus(N62.id),old:groundTileStatus('northwood_03'),village:groundTileStatus('windgrain_02'),a:row62(a62),b:row62(b62),marker:typeAt(dim(),pt62(N62.marker)),wet:ready?N62.wet.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-56,z}))).length:null,leak:ready?ring62.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-56,z}))).length:null,deck:ready?N62.deck.filter(([x,z])=>typeAt(dim(),{x,y:-55,z})==='lanternmap:beam').length:null}))}
function loc62(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa62')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state62();
 if(op==='players'){a62=gt62.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA62A','Survival');b62=gt62.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA62B','Survival');ground62(a62);ground62(b62);system.runTimeout(()=>{loc62(a62,{x:300.5,y:-59,z:22.5});loc62(b62,{x:290.5,y:-54,z:78.5})},10)}
 if(op==='seam')a62.navigateToLocation({x:300.5,y:-57,z:34.5},1);
 if(op==='bridge1')walk62(b62,[{x:302.5,z:78.5},{x:309.5,z:78.5},{x:319.5,z:78.5},{x:328.5,z:78.5}]);
 if(op==='bridge2_start')loc62(a62,{x:294.5,y:-54,z:113.5});
 if(op==='bridge2')walk62(a62,[{x:298.5,z:113.5},{x:311.5,z:113.5},{x:323.5,z:113.5},{x:331.5,z:113.5}]);
 if(op==='shelter_start')loc62(b62,{x:345.5,y:-56,z:90.5});
 if(op==='shelter')walk62(b62,[{x:351.5,z:90.5},{x:358.5,z:90.5}]);
 if(op==='marker'){const q=pt62(N62.marker);b62.lookAtBlock(q);log('QA62_MARKER '+b62.interactWithBlock(q))}
 if(op==='leave'){for(const h of jobs62.values())system.clearRun(h);jobs62.clear();a62?.disconnect();b62?.disconnect();a62=b62=null}
 }catch(e){log('QA62_ERROR '+e+' '+e.stack)}})});
