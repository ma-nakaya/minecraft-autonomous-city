import {world,system,BlockVolume} from '@minecraft/server';
import {GROUND_TILE as P,GROUND_TILE_SHA as SHA} from './ground_tile_plan.js';
import {journal,WATER,AIR} from './coast_rules.js';
import {typeAt,canSee} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {sluiceReady} from './sluice.js';
const KEY='lanternmap:ground_tile.'+P.id+'.v1',dim=()=>world.getDimension('overworld'),n=P.volumes.length;
const read=()=>journal(world.getDynamicProperty(KEY),SHA,n);
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let task=null,health='idle',checks=0,writes=0,maxMs=0;
const report=(code,detail='')=>{if(code!==health)console.log('[lanternmap] ground tile '+P.id+' '+code+' '+detail);health=code};
function volume(v){return new BlockVolume({x:v[0],y:v[1],z:v[2]},{x:v[3],y:v[4],z:v[5]})}
function only(d,v,types){return !d.containsBlock(volume(v),{excludeTypes:types},false)}
const exact=t=>t==='minecraft:water'?[...WATER]:[t];
const base=[];
for(let x=P.bounds[0];x<=P.bounds[2];){const X=Math.min(P.bounds[2],(Math.floor(x/16)+1)*16-1);for(let z=P.bounds[1];z<=P.bounds[3];){const Z=Math.min(P.bounds[3],(Math.floor(z/16)+1)*16-1);base.push([x,P.baseY,z,X,P.baseY,Z]);z=Z+1}x=X+1}
const bottom=new Map();for(let i=0;i<n;i++){const [x,y,z,X,Y,Z,t]=P.volumes[i];if(y!==P.baseY+1)continue;for(let a=x;a<=X;a++)for(let b=z;b<=Z;b++)bottom.set(a+','+b,{i,t})}
function contains(x,z){return x>=P.bounds[0]&&x<=P.bounds[2]&&z>=P.bounds[1]&&z<=P.bounds[3]}
export const groundTileReady=()=>read()?.phase==='complete';
export const groundTileContains=(x,z)=>contains(x,z)&&groundTileReady();
function occupied(d){return world.getAllPlayers().length>0||d.getEntities({location:{x:(P.bounds[0]+P.bounds[2])/2,y:-32,z:(P.bounds[1]+P.bounds[3])/2},maxDistance:110}).some(e=>contains(e.location.x,e.location.z)&&e.location.y<=-10)}
function options(i,cursor,resume){const t=P.volumes[i][6];if(i<cursor)return exact(t);if(resume&&(i===cursor||cursor>=P.waterStart&&t==='minecraft:water'))return [AIR,...exact(t)];return [AIR]}
export function groundTileStatus(){const s=read();return {id:P.id,digest:SHA,phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:n,columns:P.columns,health,checks,writes,maxMs,task:task?.phase??null}}
export function groundTileInstall(){if(!sluiceReady()||occupied(dim())||task)return false;const s=read();if(s===undefined){report('corrupt');return false}if(s?.phase==='complete')return true;task={phase:'base',i:0,record:s};report('preflight');return true}
function tick(){if(!task)return;const d=dim(),start=Date.now();let loops=0;
 try{
  if(occupied(d)){task=null;report('occupied');return}
  while(task&&loops++<24&&Date.now()-start<7){
   const i=task.i;
   if(task.phase==='base'){
    if(task.record){
     if(i>=P.height.length){task.phase='preflight';task.i=0;continue}
     const [x,z]=P.height[i],t=typeAt(d,{x,z,y:P.baseY}),covered=bottom.get(x+','+z);
     // Grass under placed blocks can become dirt through normal engine behavior.
     // Only allow that transition under the exact current/committed volume.
     if(t!==P.baseType&&!(t==='minecraft:dirt'&&covered&&covered.i<=task.record.cursor&&typeAt(d,{x,z,y:P.baseY+1})===covered.t))throw Error('resume base conflict '+i);
     task.i++;checks++;continue
    }
    if(i>=base.length){task.phase='preflight';task.i=0;continue}
    if(!only(d,base[i],[P.baseType]))throw Error('base conflict '+i);task.i++;checks++;continue
   }
   if(task.phase==='preflight'){
    if(i>=n){if(!task.record){const s={v:1,digest:SHA,phase:'installing',cursor:0};if(!save(s))throw Error('reservation');task.record=s}task.phase='install';task.i=task.record.cursor;report('install');continue}
    if(!only(d,P.volumes[i],options(i,task.record?.cursor??0,!!task.record)))throw Error('preflight conflict '+i);
    checks++;task.i++;continue
   }
   if(task.phase==='install'){
    const s=read();if(!s||s.phase!=='installing'||s.cursor!==i)throw Error('cursor');
    if(i>=n){task.phase='verify';task.i=0;report('verify');continue}
    const v=P.volumes[i];if(!only(d,v,options(i,i,true)))throw Error('write conflict '+i);
    d.fillBlocks(volume(v),v[6]);if(!only(d,v,exact(v[6])))throw Error('write readback '+i);
    if(!save({...s,cursor:i+1}))throw Error('save');task.i++;writes++;continue
   }
   if(i>=n){const s=read();if(!save({...s,phase:'complete'}))throw Error('complete');task=null;report('complete');return}
   if(!only(d,P.volumes[i],exact(P.volumes[i][6])))throw Error('verify conflict '+i);checks++;task.i++;
  }
 }catch(e){task=null;report('blocked',String(e).slice(0,120))}finally{maxMs=Math.max(maxMs,Date.now()-start)}
}
system.runInterval(tick,1);
export function groundTileBlock(b){try{const [x,y,z]=P.marker;return groundTileReady()&&b?.typeId==='lanternmap:survey_tag'&&b.location.x===x&&b.location.y===y&&b.location.z===z}catch{return false}}
export function groundTileTap(p,b){try{if(!groundTileBlock(b)||!['overworld','minecraft:overworld'].includes(p.dimension.id)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return false;const q=b.location;if(Math.hypot(p.location.x-q.x-.5,p.location.y-q.y,p.location.z-q.z-.5)>4.2||!canSee(p.dimension,p.location,{x:q.x+.5,y:q.y+.45,z:q.z+.5}))return false;
 const who=p.name.normalize('NFC').toLowerCase(),key='lanternmap:ground_tile.meadow_record.v1.'+encodeURIComponent(who),prior=world.getDynamicProperty(key);if(prior!==undefined&&prior!==who)return false;
 if(prior!==who){world.setDynamicProperty(key,who);if(world.getDynamicProperty(key)!==who)return false}
 sendReadable(p,prior===who?'風の草原の記録：川沿いに旧街道が続いている。':'【発見】風の草原。古い旅の休憩所だ。記録には、東へ続く街道と地下水の話が残されている。');return true
 }catch{return false}}

