import * as gt56 from '@minecraft/server-gametest';
import {visibleBlock as visible56} from './investigation.js';
import {NODES as PL56,plantRecord as pr56,planHarvest as plan56,reserveHarvest as rs56} from './northwood_plants_rules.js';
import {tradeInventory as inv56,inventorySignature as sig56,writeInventorySlot as edit56,tradeOwner as own56} from './trade_inventory.js';
let a56,b56;
const picks56=[...PL56.filter(n=>n.id.startsWith('f')).slice(0,4),...PL56.filter(n=>n.id.startsWith('r')).slice(0,2)];
function ground56(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const key56=n=>NS+'northwood.node.v1.'+n.id;
function count56(p,item){const inv=inv56(p);return Array.from({length:inv.size},(_,i)=>sig56(inv,i)).filter(x=>x?.type===item).reduce((a,b)=>a+b.amount,0)}
const row56=p=>p?{pos:p.location,petals:count56(p,NS+'north_petals'),fiber:count56(p,NS+'north_fiber')}:null;
function state56(){const ns=northwoodPlantStatus();log('QA56_STATE '+JSON.stringify({a:row56(a56),b:row56(b56),north:groundTileStatus('northwood_03'),nodes:picks56.map(n=>ns.nodes.find(x=>x.id===n.id))}))}
function near56(p,n){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]])for(const dy of [0,1,-1]){const q={x:n.x+dx+.5,y:n.y+dy,z:n.z+dz+.5};if(bodyClear(dim(),q)){p.teleport(q);p.clearVelocity();if(visible56(p,n,.35,4)){p.lookAtBlock(n);return}}}throw Error('no plant approach '+n.id)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa56')return;system.run(()=>{try{
 const [op,who,idx]=ev.message.split(' '),p=who==='b'?b56:a56,n=picks56[Number(idx??0)];
 if(op==='state')state56();
 if(op==='players'){a56=gt56.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA56A','Survival');b56=gt56.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA56B','Survival');ground56(a56);ground56(b56);system.runTimeout(()=>{near56(a56,picks56[0]);near56(b56,picks56[1])},10)}
 if(op==='tap'){near56(p,n);log('QA56_TAP '+who+' '+idx+' '+p.interactWithBlock(n))}
 if(op==='due'){const s=pr56(world.getDynamicProperty(key56(n)),n);if(s?.phase!=='cooldown')throw Error('not cooldown');world.setDynamicProperty(key56(n),JSON.stringify({...s,due:Date.now()-1}));}
 if(op==='partial'||op==='after'){near56(p,n);const s=pr56(world.getDynamicProperty(key56(n)),n),inv=inv56(p),plan=plan56(Array.from({length:inv.size},(_,i)=>sig56(inv,i)),own56(p),n.item),next=rs56(s,plan,Date.now());if(!next)throw Error('reserve');world.setDynamicProperty(key56(n),JSON.stringify(next));dim().getBlock(n).setType('minecraft:air');if(op==='after'&&!edit56(inv,{slot:plan.slot,item:plan.after}))throw Error('after');log('QA56_PARTIAL '+op)}
 if(op==='bench'){const q={x:306,y:-54,z:-73};near56(a56,q);system.runTimeout(()=>{a56.lookAtBlock(q);log('QA56_BENCH '+a56.interactWithBlock(q))},20)}
 if(op==='leave'){a56?.disconnect();b56?.disconnect();a56=b56=null}
 }catch(e){log('QA56_ERROR '+e+' '+e.stack)}})});
