import {GROUND_FINAL_ENGINE as F} from './ground_final_engine_plan.js';
import {GROUND_GUARD_OUTPOST as O} from './ground_guard_outpost_plan.js';
import {GROUND_HOLLOW as H} from './ground_hollow_plan.js';
import {GROUND_KAYERI as K} from './ground_kayeri_plan.js';
import {GROUND_WINDRIDGE as W} from './ground_windridge_plan.js';
// Actual personal discovery only; no coordinates for untouched landmarks.
import {principal} from './exploration_rules.js';
import {GROUND_TILE as M} from './ground_tile_plan.js';
import {GROUND_VILLAGE as V} from './ground_village_plan.js';
import {GROUND_NORTHWOOD as N} from './ground_northwood_plan.js';
import {GROUND_REED_BASIN as R} from './ground_reed_basin_plan.js';
import {GROUND_EASTWAY as E} from './ground_eastway_plan.js';
import {GROUND_SPRINGWOOD as S} from './ground_springwood_plan.js';
const rows=[[F,"final_record","最後の装置"],[F,"final_memorial","記憶の館",F.sideMarker],[O,"outpost_record","道守りの砦"],[O,"outpost_lookout","見晴らし台",O.sideMarker],[H,"hollow_record","忘れられた研究所"],[K,"kayeri_record","カエリの里"],[K,"kayeri_overlook_record","北の見晴らし台",K.sideMarker],[M,'meadow_record','風の草原・休憩所'],[V,'windgrain_record','風麦の村・宿'],[N,'northwood_record','北の森・測量所'],[R,'reed_basin_record','ヨシの沼・水見小屋'],[E,'eastway_record','赤土の古街道・休憩所'],[S,'springwood_record','泉の森・水くみ小屋'],[S,'spring_overlook_record','泉の森・岩屋',S.sideMarker],[W,'windridge_record','風切りの丘・見張り台']];
export function groundDiscoveryMarks(name,cells,ready,read){
 const who=principal(name);if(!who||!Array.isArray(cells))return [];
 const seen=new Set(cells),marks=[];
 for(const [plan,key,label,side] of rows){
  if(!ready(plan.id)||read('lanternmap:ground_tile.'+key+'.v1.'+encodeURIComponent(who))!==who)continue;
  const [x,,z]=side??plan.marker,cell=Math.floor(x/16)+','+Math.floor(z/16);
  if(seen.has(cell))marks.push({cell,name:label});
 }
 return marks;
}
