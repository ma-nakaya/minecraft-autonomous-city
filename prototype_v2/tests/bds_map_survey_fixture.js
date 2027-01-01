// Append to main.js of an isolated BDS copy only. Emits block IDs/coordinates, no player records.

import {LAYOUT as SURVEY_LAYOUT31} from './layout.js';
import {MARKERS as SURVEY_STORY31} from './story_chapter.js';
import {REGION_PLAN as SURVEY_REGION31} from './region_plan.js';
import {EAST_PLAN as SURVEY_EAST31} from './east_plan.js';
import {COAST_PLAN as SURVEY_COAST31} from './coast_plan.js';
import {OCEAN_PLAN as SURVEY_OCEAN31} from './ocean_plan.js';
import {SLUICE_PLAN as SURVEY_SLUICE31} from './sluice_plan.js';
import {DRAIN_PLAN as SURVEY_DRAIN31} from './drain_plan.js';
import {TUTORIAL_PLAN as SURVEY_TUTORIAL31} from './tutorial_plan.js';
import {SHRINE_PLAN as SURVEY_SHRINE31} from './shrine_plan.js';
const mapProbeAreas31={west:{x0:-28,x1:30,z0:-29,z1:30,step:1,ys:[70,71,72,73,75,78,81]},sky:{x0:-46,x1:120,z0:-52,z1:54,step:3,ys:[70,71,72,75,80]},region:{x0:122,x1:224,z0:-44,z1:44,step:5,ys:[55,59,63,67]},coast:{x0:-16,x1:23,z0:-95,z1:-53,step:3,ys:[-55,-40,-25,-10,0,30,48]},east:{x0:84,x1:155,z0:-205,z1:-147,step:4,ys:[-56,-52,-49,-45,-39]},sluice:{x0:156,x1:205,z0:-194,z1:-156,step:3,ys:[-55,-52,-51,-50,-47,-43]},ocean_w:{x0:-68,x1:3,z0:-243,z1:-108,step:8,ys:[-58,-45,-30,-15,-6]},ocean_e:{x0:4,x1:83,z0:-243,z1:-108,step:8,ys:[-58,-45,-30,-15,-6]}};
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'probe_map31')return;const id=ev.message,area=mapProbeAreas31[id];if(!area)return;system.runJob((function*(){const d=dim(),types=[],rows=[],dict=new Map();let n=0,unloaded=0;const type=p=>{const t=typeAt(d,p)??'unloaded';if(t==='unloaded')unloaded++;if(!dict.has(t)){dict.set(t,types.length);types.push(t)}return dict.get(t)};for(let z=area.z0;z<=area.z1;z+=area.step){const row=[];for(let x=area.x0;x<=area.x1;x+=area.step){const cell=[];for(const y of area.ys){cell.push(type({x,y,z}));if(++n%192===0)yield;}row.push(cell)}rows.push(row)}for(let i=0;i<rows.length;i++)log('QA31_MAP_ROW '+JSON.stringify({id,z:area.z0+i*area.step,row:rows[i]}));log('QA31_MAP_DONE '+JSON.stringify({id,area,types,cells:n,unloaded}));})());});
