import * as gt54 from '@minecraft/server-gametest';
import {GROUND_NORTHWOOD as N54} from './ground_northwood_plan.js';
let a54,b54;
function ground54(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const pt54=v=>({x:v[0],y:v[1],z:v[2]});
function record54(p){return p?world.getDynamicProperty(NS+'ground_tile.northwood_record.v1.'+encodeURIComponent(p.name.toLowerCase()))??null:null}
const row54=p=>p?{pos:p.location,record:record54(p),coverage:explorationCoverage(p)}:null;
const wet54=new Set(N54.lake.map(v=>v.join(',')));
const ring54=[...new Set(N54.lake.flatMap(([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]].map(q=>q.join(','))).filter(s=>!wet54.has(s)))].map(s=>s.split(',').map(Number));
function state54(){log('QA54_STATE '+JSON.stringify({tile:groundTileStatus(N54.id),old:groundTileStatus('east_meadow_01'),village:groundTileStatus('windgrain_02'),a:row54(a54),b:row54(b54),marker:typeAt(dim(),pt54(N54.marker)),wet:groundTileStatus(N54.id).phase==='complete'?N54.lake.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-56,z}))).length:null,leak:groundTileStatus(N54.id).phase==='complete'?ring54.filter(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y:-56,z}))).length:null}))}
function loc54(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa54')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state54();
 if(op==='players'){a54=gt54.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA54A','Survival');b54=gt54.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA54B','Survival');ground54(a54);ground54(b54);system.runTimeout(()=>{loc54(a54,{x:251.5,y:-59,z:-223.5});loc54(b54,{x:272.5,y:-54,z:-315.5})},10)}
 if(op==='seam')a54.navigateToLocation({x:251.5,y:-57,z:-234.5},1);
 if(op==='ruin')b54.navigateToLocation({x:272.5,y:-54,z:-321.5},1)
 if(op==='marker'){const q=pt54(N54.marker);b54.lookAtBlock(q);log('QA54_MARKER '+b54.interactWithBlock(q))}
 if(op==='lake'){loc54(a54,{x:298.5,y:-56,z:-297.5})}
 if(op==='leave'){a54?.disconnect();b54?.disconnect();a54=b54=null}
 }catch(e){log('QA54_ERROR '+e+' '+e.stack)}})});
