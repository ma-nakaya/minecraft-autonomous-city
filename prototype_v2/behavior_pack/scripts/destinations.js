// Stable semantic outdoor destinations. Every offered location is verified against loaded blocks.
import {bodyClear,planWalk,typeAt,horizontal,clearLine} from './navigation.js';
import {siteLearningPenalty} from "./cognition.js";
const P=(x,z,y=71)=>({x:x+.5,y,z:z+.5});
const spot=(id,purpose,label,pos,evidence,roles=[])=>({id,purpose,label,pos,evidence,roles});
const e=(x,y,z,type)=>({x,y,z,type});
export const LOCAL_SPOTS=Object.freeze([
 spot('firstWorkbench','walk','Public craft bench',P(2,10),e(3,71,10,'field_bench'),['nagi','mitsu','oru']),
 spot('westInnGarden','rest','Inn garden edge',P(-17,24),e(-18,74,21,'foliage'),['nagi']),
 spot('westOrchard','rest','Orchard edge',P(-12,24),e(-12,74,22,'foliage'),['nagi']),
 spot('westCargoSouth','inspect','South side of old cargo line',P(16,-19),e(16,71,-20,'metal'),['oru','mitsu']),
 spot('westCargoWest','inspect','West cargo platform',P(6,-19),e(6,71,-20,'metal'),['oru','mitsu']),
 spot('streetShelter','observe','Roadside shelter work notice',P(2,17),e(4,71,17,'survey_tag'),['nagi','mitsu','oru']),
 spot('westMarket','walk','Southern settlement street',P(0,23),e(-4,71,21,'beam'),['nagi','oru']),
 spot('workshopYard','inspect','Workshop side yard',P(20,-18),e(19,75,-16,'beam'),['mitsu']),
 spot('dispatchYard','inspect','Dispatch side of street',P(14,5),e(14,73,7,'lamp'),['oru']),
 spot('westBridgeBank','observe','West bridge approach',P(26,0),e(28,71,2,'metal'),['mitsu','oru']),
 spot('ridgeWestView','observe','West ridge trail',P(32,27),e(32,71,24,'stone'),['oru']),
 spot('ridgeEastView','observe','East ridge trail',P(52,27),e(52,71,24,'stone'),['oru','yuno']),
 spot('eastOrchard','rest','East orchard edge',P(88,24),e(88,74,21,'foliage'),['yuno']),
 spot('eastGarden','rest','East orchard upper edge',P(94,24),e(94,74,22,'foliage'),['yuno']),
 spot('eastDepotGate','inspect','East depot entrance',P(68,5),e(66,73,7,'lamp'),['oru','yuno']),
 spot('eastWarehouseGate','inspect','East warehouse entrance',P(89,6),e(87,73,8,'lamp'),['oru','yuno']),
 spot('eastBeaconStreet','observe','Beacon approach street',P(95,-7),e(92,81,-14,'lamp'),['yuno']),
]);
const blockType=(dim,p)=>typeAt(dim,p);
// Allow only street / public garden / ridge corridor, never outer slopes or creature shelf.
const dynamicRegion=(x,z)=>(x>=-21&&x<=27&&z>=-27&&z<=27&&!(x>=5&&z<=-22))||(x>=58&&x<=95&&z>=-24&&z<=29)||(x>=29&&x<=56&&z>=26&&z<=28);
const safeFloor=new Set(['lanternmap:path','lanternmap:ground','lanternmap:moss','lanternmap:stone']);
const coordinateId=(x,y,z)=>`near:${x}:${y}:${z}`;
const dynPattern=/^near:(-?(?:0|[1-9]\d{0,2})):(71):(-?(?:0|[1-9]\d{0,2}))$/;
// Evidence is a loaded physical block, not a guessed building/event. Fixed bounds prevent fabricated coordinates.
function dynamicSpot(dim,x,y,z,dangerAt=()=>false){
 if(y!==71||!dynamicRegion(x,z))return null;
 const p=P(x,z,y),floor={x,y:y-1,z},floorType=blockType(dim,floor);
 if(!safeFloor.has(floorType)||dangerAt(p)||!bodyClear(dim,p))return null;
 // A full tile of safe landing area on every side, no sheer cliff / water / wall edge.
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const q=P(x+dx,z+dz,y);if(dangerAt(q)||!bodyClear(dim,q))return null;
 }
 let result={purpose:'walk',label:floorType==='lanternmap:path'?'Street surface':'Open ground',pos:p,evidence:{...floor,type:floorType},roles:[]};
 const features={'lanternmap:foliage':['rest','Foliage by the street'],'lanternmap:lamp':['observe','Street lamp'],'lanternmap:metal':['inspect','Metal fixture'],'lanternmap:moss':['rest','Moss near the path'],'lanternmap:stone':['observe','Stonework by the path']};
 // A small deterministic evidence scan; cap 16 block reads beyond clearance.
 for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]])for(const dy of [1,2,3,-1]){
  const q={x:x+dx,y:y+dy,z:z+dz},t=blockType(dim,q),v=features[t];if(v&&t!=='lanternmap:stone')return {...result,purpose:v[0],label:v[1],evidence:{...q,type:t}};
  if(v&&result.purpose==='walk')result={...result,purpose:v[0],label:v[1],evidence:{...q,type:t}};
 }
 return result;
}
function parseDynamic(id){if(typeof id!=='string')return null;const m=dynPattern.exec(id);if(!m)return null;const [x,y,z]=m.slice(1).map(Number);return id===coordinateId(x,y,z)?[x,y,z]:null;}
const OFFSETS=[[4,0],[-4,0],[0,4],[0,-4],[4,4],[-4,4],[4,-4],[-4,-4],[8,0],[-8,0],[0,8],[0,-8],[7,3],[-7,3],[7,-3],[-7,-3]];
export function dynamicSites(dim,location,{dangerAt=()=>false,limit=4,probe=true}={}){
 const result={},x0=Math.floor(location.x),z0=Math.floor(location.z);let pathBudget=probe?1:0;
 if(!Number.isFinite(x0)||!Number.isFinite(z0)||Math.abs(location.y-71)>.4)return result;
 for(const [dx,dz] of OFFSETS){
  if(Object.keys(result).length>=Math.min(4,limit))break;
  const x=x0+dx,z=z0+dz,s=dynamicSpot(dim,x,71,z,dangerAt);if(!s)continue;
  // Straight visible path first; bounded A* only for up to three non-straight candidates.
  const straight=clearLine(dim,location,s.pos);if(!straight&&pathBudget--<=0)continue;
  const route=straight?[s.pos]:planWalk(dim,location,s.pos,{maxNodes:80});
  if(!route?.length||routeCrossesDanger(location,route,dangerAt))continue;
  result[coordinateId(x,71,z)]=s;
 }
 return result;
}
// The NPC's ordinary local duties should not offer the opposite settlement just
// because its chunks happen to be loaded by someone else in multiplayer.
export function restrictResidentSites(verified,location,{dangerAt=()=>false,failed=()=>false}={}){
 const side=p=>p.x<=36?"west":p.x>=58?"east":null,own=side(location);
 for(const [name,p] of Object.entries(verified.sites)){
  if(["home","work","meeting"].includes(name))continue;
  if(horizontal(location,p)>42||(own&&side(p)&&side(p)!==own)||dangerAt(p)||failed(name)){delete verified.sites[name];delete verified.siteDetails[name]}
 }
 return verified
}
export function verifiedSites(dim,baseSites,location,{dangerAt=()=>false,dynamic=true,probe=true}={}){
 const sites={},siteDetails={};
 for(const [id,p] of Object.entries(baseSites))if(bodyClear(dim,p))sites[id]=p;
 for(const s of LOCAL_SPOTS){
  if(horizontal(location,s.pos)>65||dangerAt(s.pos)||!bodyClear(dim,s.pos)||blockType(dim,s.evidence)!=='lanternmap:'+s.evidence.type)continue;
  sites[s.id]=s.pos;siteDetails[s.id]={purpose:s.purpose,label:s.label,evidence:{...s.evidence,type:'lanternmap:'+s.evidence.type},roles:s.roles};
 }
 for(const [id,s] of Object.entries(dynamic?dynamicSites(dim,location,{dangerAt,probe}):{})){sites[id]=s.pos;siteDetails[id]={purpose:s.purpose,label:s.label,evidence:s.evidence,roles:s.roles,dynamic:true};}
 return {sites,siteDetails};
}
// A routine fallback is purposeful (role/need/history), not random movement, and checks an actual reachable path.
export function chooseLeisure(dim,profile,state,view,{dangerAt=()=>false,probe=true}={}){
 const history=(state.history??[]).filter(h=>h.kind==='action_complete'||h.kind==='action_failed');
 const failed=new Set(history.slice(-4).filter(h=>h.kind==='action_failed').map(h=>h.target));
 const recent=history.slice(-8).map(h=>h.target);
 const candidates=Object.entries(view.siteDetails??{}).filter(([id])=>view.sites[id]&&!failed.has(id)&&horizontal(view.location,view.sites[id])>2&&horizontal(view.location,view.sites[id])<40);
 const score=([id,d])=>(d.roles.includes(profile.id)?4:0)+(state.needs.fatigue>.55&&d.purpose==='rest'?6:d.purpose==='inspect'?3:d.purpose==='observe'?2:1)-(recent.includes(id)?8:0)-siteLearningPenalty(state.cognition,id,view.time??0)-horizontal(view.location,view.sites[id])*.06;
 candidates.sort((a,b)=>score(b)-score(a)||a[0].localeCompare(b[0]));
 for(const [id,d] of candidates.slice(0,2)){
  if(probe){const route=planWalk(dim,view.location,view.sites[id],{maxNodes:220});
   if(!route?.length||routeCrossesDanger(view.location,route,dangerAt))continue}
  // Live execution validates the full route via the scheduled path generator before motion.
  else if(dangerAt(view.sites[id]))continue;
  return {action:d.purpose==='inspect'||d.purpose==='observe'?'inspect':'move',target:id,reason:`${d.purpose==='rest'?'休憩':d.purpose==='inspect'?'設備を点検':d.purpose==='observe'?'周囲を観察':'街を散策'}: ${d.label}`,text:''};
 }
 return {action:'wait',target:null,reason:'近くに安全な余暇の目的地を確認できないため待機',text:''};
}
// Resolve the stable ID at execution time, including after a saved-action reload.
export function resolveSite(dim,baseSites,id,{dangerAt=()=>false}={}){
 const coords=parseDynamic(id);if(coords)return dynamicSpot(dim,...coords,dangerAt)?.pos??null;
 const p=baseSites[id];if(p&&bodyClear(dim,p))return p;
 const s=LOCAL_SPOTS.find(v=>v.id===id);
 return s&&bodyClear(dim,s.pos)&&blockType(dim,s.evidence)==='lanternmap:'+s.evidence.type?s.pos:null;
}

// A hazard source can mark current dangerous tiles without altering physical pathfinding.
export function routeCrossesDanger(start,route,dangerAt){let from=start;for(const to of route){const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)*2));for(let i=1;i<=n;i++){const t=i/n;if(dangerAt({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t}))return true;}from=to;}return false;}
