import {sendReadable} from './display_ja.js';
import {world,system,BlockVolume} from '@minecraft/server';
import {COAST_PLAN as P,COAST_SHA as SHA} from './coast_plan.js';
import {journal,insideWater,expectedTypes,WATER,AIR,coastDiscoveries,saveCoastDiscovery} from './coast_rules.js';
import {typeAt,bodyClear} from './navigation.js';
import {visibleBlock} from './investigation.js';
const KEY='lanternmap:region.north_coast.v1',dim=()=>world.getDimension('overworld'),count=P.volumes.length;
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const read=()=>journal(world.getDynamicProperty(KEY),SHA,count);
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let task=null,last='idle';
function report(code,detail=''){if(last!==code||code==='complete'){last=code;console.log('[lanternmap] coast '+code+' '+detail)}}
function volume(a){return new BlockVolume({x:a[0],y:a[1],z:a[2]},{x:a[3],y:a[4],z:a[5]})}
function only(d,a,types){return !d.containsBlock(volume(a),{excludeTypes:types},false)}
export const coastReady=()=>read()?.phase==='complete';
export function coastStatus(){const s=read();return {phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:count,columns:P.columns,blocks:P.blocks,digest:SHA,task:task?.phase??null,checked:task?.check??null,health:last}}
export function beginCoastInstall(){
 if(world.getAllPlayers().length){report('occupied');return false}
 if(task)return false;const s=read();if(s===undefined){report('corrupt');return false}
 if(s?.phase==='complete'){report('complete','already installed');return true}
 task={phase:'preflight',check:0,record:s,resume:s?.cursor??0};report('preflight','air, completed prefix and water containment');return true
}
function tick(){
 if(!task)return;if(world.getAllPlayers().length){task=null;report('occupied','paused');return}
 const d=dim(),start=Date.now();let n=0;
 try{while(task&&n++<8&&Date.now()-start<7){
  if(task.phase==='preflight'){
   const i=task.check,a=P.volumes[i];
   if(!a){if(!task.record){const s={v:1,digest:SHA,phase:'installing',cursor:0};if(!save(s))throw Error('reservation');task.record=s}task.phase='install';report('install');continue}
   if(!only(d,a,expectedTypes(a,i,task.resume,!!task.record,P.waterStart))){task=null;report('conflict','preflight '+i);return}task.check++;continue
  }
  if(task.phase==='install'){
   const s=read();if(!s||s.phase!=='installing')throw Error('journal');
   const a=P.volumes[s.cursor];if(!a){task.phase='verify';task.check=0;report('verify');continue}
   const wet=a[6]==='minecraft:water',types=wet?[...WATER]:[a[6]];
   if(!only(d,a,[AIR,...types])){task=null;report('conflict','write '+s.cursor);return}
   d.fillBlocks(volume(a),a[6]);if(!only(d,a,types))throw Error('fill readback '+s.cursor);
   if(!save({...s,cursor:s.cursor+1}))throw Error('cursor');continue
  }
  const a=P.volumes[task.check];if(!a){const s=read();if(!save({...s,phase:'complete'}))throw Error('complete');task=null;report('complete',count+' volumes');return}
  if(!only(d,a,a[6]==='minecraft:water'?[...WATER]:[a[6]])){task=null;report('conflict','verify '+task.check);return}task.check++
 }}catch(e){task=null;report('blocked',String(e).slice(0,160))}
}
system.runInterval(tick,1);
export function coastWaterSafe(p){
 if(!coastReady()||!over(p.dimension))return false;return insideWater(p.location,P.bounds,typeAt(p.dimension,p.location))
}
const texts={shore:'潮の記録：古い港はこの浜から北へ船を出していた。潮草の根元に砂が集まり、浅瀬が残る。沖の岩礁に古い標が見える。',reef:'岩礁の記録：遠海の道は潮の向きで変わる。かつての船乗りはこの標を浜への目印にした。'};
const names={shore:'潮砂の浜',reef:'潮渡りの標'};
function marker(b){return b?.typeId==='lanternmap:survey_tag'&&P.markers.find(m=>m.x===b.location.x&&m.y===b.location.y&&m.z===b.location.z)}
function found(p){return coastDiscoveries(world,p)}
export const coastBlock=b=>!!marker(b);
export function coastTap(p,b){const m=marker(b);if(!m||!coastReady()||!over(p.dimension)||!visibleBlock(p,b.location,.35,4))return false;
 const f=found(p);if(!f){sendReadable(p,'海岸の記録を確認できません');return true}
 if(!f.includes(m.id)){if(!saveCoastDiscovery(world,p,m.id))return false;console.log('[lanternmap] coast discovered '+m.id)}
 const sea=world.getDynamicProperty('lanternmap:region.ground_sea.v1');let extra='';try{if(JSON.parse(sea)?.phase==='complete')extra=m.id==='shore'?' 岩礁の風渡り台は雲の下の地上の港へつながる。':' 風渡り台を起動し、雲の下の地上へ降りられる。'}catch{}
 let hint='';try{if(m.id==='shore'&&JSON.parse(world.getDynamicProperty('lanternmap:reef.jump.site.v1'))?.phase==='complete')hint=' 浜の東に海から顔を出した岩がある。泳ぐのが不安なら岩を渡ろう。陸の相棒は笛で戻しておこう。'}catch{}
 sendReadable(p,'【'+names[m.id]+'】'+texts[m.id]+extra+hint);return true
}
export function coastCue(p){if(!coastReady()||!over(p.dimension))return null;for(const m of P.markers){if(Math.hypot(p.location.x-m.x-.5,p.location.y-m.y,p.location.z-m.z-.5)<4&&visibleBlock(p,m,.35,4))return names[m.id]+'：タップで調べる'}return null}
export function coastSummary(p){if(!coastReady())return '';const f=found(p);return '\n北の潮砂浜：北の斜面を下りると海岸、浅瀬、沖の岩礁。浜と岩礁の標を探そう。発見 '+(f?f.length+'/'+P.markers.length:'確認不能')}
