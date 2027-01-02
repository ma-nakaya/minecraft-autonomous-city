import {GROUND_FINAL_ENGINE as FINAL,GROUND_FINAL_ENGINE_SHA as FINAL_SHA} from './ground_final_engine_plan.js';
import {GROUND_GUARD_OUTPOST as OUTPOST,GROUND_GUARD_OUTPOST_SHA as OUTPOST_SHA} from './ground_guard_outpost_plan.js';
import {GROUND_HOLLOW as HOLLOW,GROUND_HOLLOW_SHA as HOLLOW_SHA} from './ground_hollow_plan.js';
import {GROUND_KAYERI as KAYERI,GROUND_KAYERI_SHA as KAYERI_SHA} from './ground_kayeri_plan.js';
import {GROUND_WINDRIDGE as WINDRIDGE,GROUND_WINDRIDGE_SHA as WINDRIDGE_SHA} from './ground_windridge_plan.js';
import {GROUND_SPRINGWOOD as SPRINGWOOD,GROUND_SPRINGWOOD_SHA as SPRINGWOOD_SHA} from './ground_springwood_plan.js';
import {GROUND_EASTWAY as EASTWAY,GROUND_EASTWAY_SHA as EASTWAY_SHA} from './ground_eastway_plan.js';
import {GROUND_REED_BASIN as REED,GROUND_REED_BASIN_SHA as REED_SHA} from './ground_reed_basin_plan.js';
import {world,system,BlockVolume} from '@minecraft/server';
import {GROUND_NORTHWOOD as NORTHWOOD,GROUND_NORTHWOOD_SHA as NORTHWOOD_SHA} from './ground_northwood_plan.js';
import {GROUND_VILLAGE as VILLAGE,GROUND_VILLAGE_SHA as VILLAGE_SHA} from './ground_village_plan.js';
import {GROUND_TILE as MEADOW,GROUND_TILE_SHA as MEADOW_SHA} from './ground_tile_plan.js';
import {journal,WATER,AIR} from './coast_rules.js';
import {typeAt,canSee} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {sluiceReady} from './sluice.js';
function makeTile(P,SHA,markerKey,firstText,laterText,side=null){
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
const groundTileReady=()=>read()?.phase==='complete';
const groundTileContains=(x,z)=>contains(x,z)&&groundTileReady();
function occupied(d){return world.getAllPlayers().length>0||d.getEntities({location:{x:(P.bounds[0]+P.bounds[2])/2,y:-32,z:(P.bounds[1]+P.bounds[3])/2},maxDistance:110}).some(e=>contains(e.location.x,e.location.z)&&e.location.y<=-10)}
function options(i,cursor,resume){const t=P.volumes[i][6];if(i<cursor)return exact(t);if(resume&&(i===cursor||cursor>=P.waterStart&&t==='minecraft:water'))return [AIR,...exact(t)];return [AIR]}
function groundTileStatus(){const s=read();return {id:P.id,digest:SHA,phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:n,columns:P.columns,health,checks,writes,maxMs,task:task?.phase??null}}
function groundTileInstall(){if(!sluiceReady()||occupied(dim())||task)return false;const s=read();if(s===undefined){report('corrupt');return false}if(s?.phase==='complete')return true;task={phase:'base',i:0,record:s};report('preflight');return true}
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
function matchesMarker(b,v){return !!v&&b?.typeId==='lanternmap:survey_tag'&&b.location.x===v[0]&&b.location.y===v[1]&&b.location.z===v[2]}
function groundTileBlock(b){try{return groundTileReady()&&(matchesMarker(b,P.marker)||!!side&&matchesMarker(b,P.sideMarker))}catch{return false}}
function groundTileTap(p,b){try{if(!groundTileBlock(b)||!['overworld','minecraft:overworld'].includes(p.dimension.id)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return false;const q=b.location;if(Math.hypot(p.location.x-q.x-.5,p.location.y-q.y,p.location.z-q.z-.5)>4.2||!canSee(p.dimension,p.location,{x:q.x+.5,y:q.y+.45,z:q.z+.5}))return false;
 const info=side&&matchesMarker(b,P.sideMarker)?side:{key:markerKey,first:firstText,later:laterText};
 const who=p.name.normalize('NFC').toLowerCase(),key=info.key+encodeURIComponent(who),prior=world.getDynamicProperty(key);if(prior!==undefined&&prior!==who)return false;
 if(prior!==who){world.setDynamicProperty(key,who);if(world.getDynamicProperty(key)!==who)return false}
 sendReadable(p,prior===who?info.later:info.first);return true
 }catch{return false}}


return {id:P.id,busy:()=>!!task,tick,ready:groundTileReady,contains:groundTileContains,status:groundTileStatus,install:groundTileInstall,block:groundTileBlock,tap:groundTileTap};
}
const meadow=makeTile(MEADOW,MEADOW_SHA,'lanternmap:ground_tile.meadow_record.v1.','【発見】風の草原。古い旅の休憩所だ。記録には、東へ続く街道と地下水の話が残されている。','風の草原の記録：川沿いに旧街道が続いている。');
const village=makeTile(VILLAGE,VILLAGE_SHA,'lanternmap:ground_tile.windgrain_record.v1.','【発見】風麦の休憩宿。棚に古い農具と水路の記録が残っている。ここで休み、工作台で道具を整えよう。','風麦の休憩宿：南の街道と農地の記録。');
const northwood=makeTile(NORTHWOOD,NORTHWOOD_SHA,'lanternmap:ground_tile.northwood_record.v1.','【発見】北の森の古い測量所。森の水鏡と街道を見渡すための場所だったようだ。ここから北へ道が続く。','北の森の測量所：水鏡と街道の記録。東の丘へ続く二つの道がある。');
const reed=makeTile(REED,REED_SHA,'lanternmap:ground_tile.reed_basin_record.v1.','【地上】ヨシの沼。水見小屋に古い水路の記録が残る。ここから南東へ道が続く。','ヨシの沼：水見小屋の記録。');
const eastway=makeTile(EASTWAY,EASTWAY_SHA,'lanternmap:ground_tile.eastway_record.v1.','【地上】赤土の古街道。風門の先に古い旅の記録が残る。北と南に道が枝分かれする。','赤土の古街道：古い休憩所の記録。');
const spring=makeTile(SPRINGWOOD,SPRINGWOOD_SHA,'lanternmap:ground_tile.springwood_record.v1.','【発見】泉の森の古い水くみ小屋。湖の水を街道の宿へ運んでいたらしい。東の林に、昔の見張り場が残っている。','泉の森：古い水くみ小屋。',{key:'lanternmap:ground_tile.spring_overlook_record.v1.',first:'【発見】森の岩屋。ここから湖と橋を見張っていたのか。記録には「水を使う者は森を守れ」とある。',later:'泉の森：岩屋の記録。'});
const windridge=makeTile(WINDRIDGE,WINDRIDGE_SHA,'lanternmap:ground_tile.windridge_record.v1.','【発見】風切りの丘の見張り台。かつて北の旅人を迎えた場所だ。荷物の送り先は残っているのに、見張り役の名前が削れたように消えている。丘の南側の岩屋にも旅人の痕跡がある。','風切りの丘：見張り台の記録。谷の道からも北の森に帰れる。');
const kayeri=makeTile(KAYERI,KAYERI_SHA,'lanternmap:ground_tile.kayeri_record.v1.','【地上】カエリの里。集落の広場。ここには名前を失った住民を探す人がいる。','カエリの里：広場',{key:'lanternmap:ground_tile.kayeri_overlook_record.v1.',first:'北の見晴らし台。東の大きな倉庫が見える。',later:'北の見晴らし台'});
const hollow=makeTile(HOLLOW,HOLLOW_SHA,'lanternmap:ground_tile.hollow_record.v1.','【地上】忘れられた研究所。山の中に巡り手の装置がある。','研究所：巡り手の装置');
const outpost=makeTile(OUTPOST,OUTPOST_SHA,'lanternmap:ground_tile.outpost_record.v1.','【地上】道守りの砦。旅人の避難所と工房がある。','道守りの砦',{key:'lanternmap:ground_tile.outpost_lookout.v1.',first:'古い見晴らし台。東の山の先には巡り手の本拠地がある。',later:'見晴らし台'});
const finale=makeTile(FINAL,FINAL_SHA,'lanternmap:ground_tile.final_record.v1.','【地上】巡り手の本拠地。山の奥の装置を止めよう。','最後の装置',{key:'lanternmap:ground_tile.final_memorial.v1.',first:'新しい世界への記録。',later:'記憶の館'});
const tiles=new Map([[meadow.id,meadow],[village.id,village],[northwood.id,northwood],[reed.id,reed],[eastway.id,eastway],[spring.id,spring],[windridge.id,windridge],[kayeri.id,kayeri],[hollow.id,hollow],[outpost.id,outpost],[finale.id,finale]]);
let activeTile=null;
const select=id=>tiles.get(typeof id==='string'&&id.trim()?id.trim():MEADOW.id);
export function groundTileStatus(id){return select(id)?.status()??{id,phase:'unknown',health:'refused'}}
export function groundTileInstall(id){const t=select(id);if(!t)return false;if(t.ready())return true;if(t!==meadow&&!meadow.ready())return false;if(t===reed&&!village.ready())return false;if(t===eastway&&!reed.ready())return false;if(t===spring&&!eastway.ready())return false;if(t===windridge&&!northwood.ready())return false;if(t===kayeri&&!spring.ready())return false;if(t===hollow&&!kayeri.ready())return false;if(t===outpost&&!hollow.ready())return false;if(t===finale&&!outpost.ready())return false;if(activeTile?.busy())return false;if(!t.install())return false;activeTile=t;return true}
export const groundTileReady=id=>select(id)?.ready()??false;
export const groundTileContains=(x,z)=>[...tiles.values()].some(t=>t.contains(x,z));
export const groundTileBlock=b=>[...tiles.values()].some(t=>t.block(b));
export const groundTileTap=(p,b)=>[...tiles.values()].find(t=>t.block(b))?.tap(p,b)??false;
system.runInterval(()=>{if(activeTile?.busy())activeTile.tick();else activeTile=null},1);

const xyz=v=>({x:v[0],y:v[1],z:v[2]});
export function groundVillageFacility(){
 if(!village.ready())return {rests:[],signs:[]};
 return {rests:[xyz(VILLAGE.rest),...(kayeri.ready()?[xyz(KAYERI.rest)]:[]),...(outpost.ready()?[xyz(OUTPOST.rest)]:[])],signs:[{...xyz(VILLAGE.sign),type:'lanternmap:inn_sign',text:'【風麦の休憩宿】食卓の腰掛けで休憩。東の農具小屋に旅の工作台があります。'}]};
}
let doorFault=new Set();
function villageDoors(){
 if(!village.ready())return;const d=world.getDimension("overworld"),ps=world.getAllPlayers().filter(p=>['minecraft:overworld','overworld'].includes(p.dimension.id));
 if(!ps.length)return;
 for(let k=0;k<VILLAGE.doors.length;k++)try{
  const cells=VILLAGE.doors[k].map(xyz),c={x:cells.reduce((n,v)=>n+v.x+.5,0)/cells.length,y:Math.min(...cells.map(v=>v.y)),z:cells.reduce((n,v)=>n+v.z+.5,0)/cells.length};
  const dist=p=>Math.hypot(p.location.x-c.x,p.location.y-c.y,p.location.z-c.z);
  if(!ps.some(p=>dist(p)<65))continue;
  const opening=ps.some(p=>dist(p)<3.1)||d.getEntities({location:c,maxDistance:3.1}).some(e=>dist(e)<2||e.typeId==="lanternmap:village_resident"&&dist(e)<3.1);
  const wanted=opening?'minecraft:air':'lanternmap:shop_door',types=cells.map(v=>typeAt(d,v));
  if(types.some(t=>!['minecraft:air','lanternmap:shop_door'].includes(t))){if(types.every(Boolean)&&!doorFault.has(k)){doorFault.add(k);console.warn('[lanternmap] village door blocked '+k)}continue}
  doorFault.delete(k);for(let i=0;i<cells.length;i++)if(types[i]!==wanted){d.getBlock(cells[i]).setType(wanted)}
 }catch{}
}
system.runInterval(villageDoors,8);
