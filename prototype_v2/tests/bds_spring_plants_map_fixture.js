import {travelerMapSnapshot as map101} from './traveler_map.js';
import {GROUND_SPRINGWOOD as S101} from './ground_springwood_plan.js';
import * as gt64 from '@minecraft/server-gametest';
import {visibleBlock as visible64} from './investigation.js';
import {SPRING_NODES as PL64,plantRecord as pr64,planHarvest as plan64,reserveHarvest as rs64} from './northwood_plants_rules.js';
import {tradeInventory as inv64,inventorySignature as sig64,writeInventorySlot as edit64,tradeOwner as own64} from './trade_inventory.js';
let a64,b64;
const picks64=[...PL64.filter(n=>n.id.startsWith('f')).slice(0,4),...PL64.filter(n=>n.id.startsWith('r')).slice(0,3)];
function ground64(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const key64=n=>NS+'springwood.node.v1.'+n.id;
function count64(p,item){const inv=inv64(p);return Array.from({length:inv.size},(_,i)=>sig64(inv,i)).filter(x=>x?.type===item).reduce((a,b)=>a+b.amount,0)}
const row64=p=>p?{pos:p.location,petals:count64(p,NS+'north_petals'),fiber:count64(p,NS+'north_fiber'),map:map101(p,'ground').marks}:null;
function state64(){const ns=springPlantStatus();log('QA101_STATE '+JSON.stringify({a:row64(a64),b:row64(b64),north:groundTileStatus('springwood_06'),oldCount:northwoodPlantStatus().nodes.length,reedCount:reedPlantStatus().nodes.length,nodes:picks64.map(n=>ns.nodes.find(x=>x.id===n.id))}))}
function near64(p,n){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]])for(const dy of [0,1,-1]){const q={x:n.x+dx+.5,y:n.y+dy,z:n.z+dz+.5};if(bodyClear(dim(),q)){p.teleport(q);p.clearVelocity();if(visible64(p,n,.35,4)){p.lookAtBlock(n);return}}}throw Error('no plant approach '+n.id)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa101')return;system.run(()=>{try{
 const [op,who,idx]=ev.message.split(' '),p=who==='b'?b64:a64,n=picks64[Number(idx??0)];
 if(op==='state')state64();
 if(op==='players'){a64=gt64.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA101A','Survival');b64=gt64.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA101B','Survival');ground64(a64);ground64(b64);system.runTimeout(()=>{near64(a64,picks64[0]);near64(b64,picks64[1])},10)}
 if(op==='tap'){near64(p,n);log('QA101_TAP '+who+' '+idx+' '+p.interactWithBlock(n))}
 if(op==='due'){const s=pr64(world.getDynamicProperty(key64(n)),n);if(s?.phase!=='cooldown')throw Error('not cooldown');world.setDynamicProperty(key64(n),JSON.stringify({...s,due:Date.now()-1}));}
 if(op==='partial'||op==='after'){near64(p,n);const s=pr64(world.getDynamicProperty(key64(n)),n),inv=inv64(p),plan=plan64(Array.from({length:inv.size},(_,i)=>sig64(inv,i)),own64(p),n.item),next=rs64(s,plan,Date.now());if(!next)throw Error('reserve');world.setDynamicProperty(key64(n),JSON.stringify(next));dim().getBlock(n).setType('minecraft:air');if(op==='after'&&!edit64(inv,{slot:plan.slot,item:plan.after}))throw Error('after');log('QA101_PARTIAL '+op)}
 if(op==='full'){const inv=inv64(p);for(let i=0;i<inv.size;i++)if(!edit64(inv,{slot:i,item:{type:'minecraft:stone',amount:64}}))throw Error('full inventory');}
 if(op==='clear'){const inv=inv64(p);for(let i=0;i<inv.size;i++)if(!edit64(inv,{slot:i,item:null}))throw Error('clear inventory');}
 if(op==='pending_offline'){near64(p,n);const s=pr64(world.getDynamicProperty(key64(n)),n),inv=inv64(p),plan=plan64(Array.from({length:inv.size},(_,i)=>sig64(inv,i)),own64(p),n.item),next=rs64(s,plan,Date.now());if(!next)throw Error('reserve');world.setDynamicProperty(key64(n),JSON.stringify(next));dim().getBlock(n).setType('minecraft:air');p.disconnect();if(who==='b')b64=null;else a64=null;log('QA101_PENDING_OFFLINE')}
 if(op==='bench'){const q={x:605,y:-57,z:68};near64(a64,q);system.runTimeout(()=>{a64.lookAtBlock(q);log('QA101_BENCH '+a64.interactWithBlock(q))},20)}
 if(op==='marker'){const [x,y,z]=who==='a'?S101.marker:S101.sideMarker,q={x,y,z};near64(p,q);log('QA101_MARKER '+who+' '+p.interactWithBlock(q))}
 if(op==='leave'){a64?.disconnect();b64?.disconnect();a64=b64=null}
 }catch(e){log('QA101_ERROR '+e+' '+e.stack)}})});
