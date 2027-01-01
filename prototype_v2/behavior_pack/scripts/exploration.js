import {world,system} from '@minecraft/server';
import {oceanReady,groundMode} from './ocean.js';
import {eastReady} from './east.js';
import {sluiceReady} from './sluice.js';
import {groundTileReady} from './ground_tile.js';
import {REGIONS,locateGround,visitKey,addVisit,coverage,principal,oldDiscovery} from './exploration_rules.js';
import {typeAt} from './navigation.js';
import {groundCells} from './traveler_map_rules.js';
import {sendReadable} from './display_ja.js';
const ready=id=>id==='ground_north_sea'?oceanReady():id==='ground_east'?eastReady():id==='ground_waterworks'?sluiceReady():groundTileReady(id);
const tracked=new Map(),faults=new Set();
const read=k=>world.getDynamicProperty(k);
function eligible(p){try{return ['overworld','minecraft:overworld'].includes(p.dimension?.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&groundMode(p)&&typeAt(p.dimension,p.location)!==null}catch{return false}}
function recordExploration(p){
 try{if(!eligible(p))return false;const v=locateGround(p.location,ready);if(!v)return false;const k=visitKey(p.name,v.region);if(!k)return false;
  const raw=read(k),next=addVisit(raw,p.name,v.region,v.cell);if(next.status==='known'){faults.delete(k);return false}
  if(next.status==='refused'){if(!faults.has(k)){faults.add(k);console.warn('[lanternmap] exploration record quarantined '+v.region)}return false}
  const data=JSON.stringify(next.record);world.setDynamicProperty(k,data);if(read(k)!==data){if(!faults.has(k)){faults.add(k);console.warn('[lanternmap] exploration record save uncertain '+v.region)}return false}
  faults.delete(k);if(next.record.cells.length===1)sendReadable(p,'【地図】'+(coverage(p.name,ready,read).regions.find(r=>r.id===v.region)?.name??'新しい地域')+'の探索記録を開始した。旅の手帳で確認できる。');return true;
 }catch{return false}
}
system.runInterval(()=>{
 const ps=world.getAllPlayers(),present=new Set(ps.map(p=>p.id));
 for(const id of tracked.keys())if(!present.has(id))tracked.delete(id);
 const activeKeys=new Set(ps.flatMap(p=>REGIONS.map(r=>visitKey(p.name,r.id))));for(const k of faults)if(!activeKeys.has(k))faults.delete(k);
 for(const p of ps){try{if(!eligible(p)){tracked.delete(p.id);continue}const v=locateGround(p.location,ready);if(!v){tracked.delete(p.id);continue}
  const old=tracked.get(p.id),key=v.region+':'+v.cell;tracked.set(p.id,key);
  // Require two observations so that transient travel and loading do not mark a region.
  if(old===key)recordExploration(p);
 }catch{}}
},40);
export function explorationCoverage(p){try{return coverage(p.name,ready,read)}catch{return null}}
export function explorationSummary(p){const s=explorationCoverage(p);if(!s)return '\n\n地上の探索記録：確認できません。';
 const who=principal(p.name),marks=[['東の草原','meadow_record'],['風穀の里','windgrain_record'],['北の森','northwood_record'],['ヨシの沼','reed_basin_record'],['赤土の古街道','eastway_record'],['泉の森・水くみ小屋','springwood_record'],['泉の森・岩屋','spring_overlook_record']].map(([name,id])=>{const status=who?oldDiscovery(p.name,read('lanternmap:ground_tile.'+id+'.v1.'+encodeURIComponent(who))):'unknown';return name+'：'+({discovered:'発見済み',undiscovered:'未発見',unknown:'確認できません'}[status])});
 return '\n\n【地上の踏破記録】\n'+(s.percent===null?'全体：確認できません。':'現在の地域：'+s.visited+'/'+s.total+' 区画（'+s.percent+'％）')+'\n'+s.regions.map(r=>r.name+'：'+(r.visited===null?'記録を確認できません':r.visited+'/'+r.total+'（'+r.percent+'％）')).join('\n')+'\n16×16の区画で、記録追加後の訪問のみ集計。天空・地下の探索は別の記録。\n【調査碑の記録】\n'+marks.join('\n');}

export function mapGroundCells(p){try{return groundCells(p.name,ready,read)}catch{return null}}
