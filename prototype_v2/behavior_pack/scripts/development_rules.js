// A finite, shared work order. Coordinates and transitions are authored, never model-generated.
const N="lanternmap:",AIR="minecraft:air";
const p=(x,y,z)=>({x,y,z}), pos=(x,z)=>p(x+.5,71,z+.5);
const cell=(x,y,z,type)=>({...p(x,y,z),type:type===AIR?type:N+type});
const stock=(x,z,type)=>[cell(x,71,z,type),cell(x+1,71,z,type)];
export const SOURCE=stock(-10,4,"beam"), WORKSHOP=stock(7,3,"beam"), PROCESSED=stock(7,3,"plaster"), DEPOT=stock(20,4,"plaster");
export const BOARD=cell(4,71,17,"survey_tag");
const floor=[],shelter=[];
for(let x=3;x<=5;x++)for(let z=14;z<=16;z++){
 floor.push(cell(x,70,z,"ground"));
 shelter.push(cell(x,74,z,x===4&&z===15?"lamp":"roof"));
 if(x!==4&&z!==15)for(let y=71;y<=73;y++)shelter.push(cell(x,y,z,"beam"));
}
for(let z=14;z<=16;z++)shelter.push(cell(4,75,z,"roof"));
shelter.push(cell(4,71,16,"stone"));
export const SHELTER=Object.freeze(shelter);
const key=c=>[c.x,c.y,c.z].join(",");
const unique=items=>[...new Map(items.map(c=>[key(c),c])).values()];
export const MANAGED=Object.freeze(unique([...SOURCE,...WORKSHOP,...DEPOT,BOARD,...SHELTER]));
export const SUPPORT=Object.freeze(unique([...SOURCE,...WORKSHOP,...DEPOT,BOARD].map(c=>cell(c.x,70,c.z,"ground")).concat(floor)));
export const STEPS=Object.freeze([
 {id:"civicTimberCollect",resident:"nagi",label:"宿の木材置き場で資材を受け取る",pos:pos(-10,2)},
 {id:"civicTimberDeliver",resident:"nagi",label:"木材を工房の荷置き場へ運ぶ",pos:pos(7,1)},
 {id:"civicTimberProcess",resident:"mitsu",label:"木材を休憩所用の部材に加工する",pos:pos(7,1)},
 {id:"civicPartsCollect",resident:"oru",alternate:"nagi",label:"工房で加工済み部材を受け取る",pos:pos(8,1)},
 {id:"civicPartsStore",resident:"oru",alternate:"nagi",carry:true,label:"共同資材置き場へ部材を納める",pos:pos(20,2)},
 {id:"civicPartsWithdraw",resident:"oru",alternate:"nagi",label:"共同資材置き場から施工部材を搬出する",pos:pos(20,2)},
 {id:"civicShelterBuild",resident:"oru",alternate:"nagi",carry:true,label:"施工現場へ部材を運ぶ",pos:pos(1,15)}
]);
// Stage 6 is a delivery handoff: Oru carries the lot to the site, then Mitsu builds.
const buildJob={id:"civicShelterFinish",resident:"mitsu",label:"街道の休憩所を施工する",pos:pos(1,15)};
export const JOBS=Object.freeze([...STEPS,buildJob]);
export const CITY_DUTIES=Object.freeze(Object.fromEntries(JOBS.map(j=>[j.id,{...j,development:true}])));
export const DONE=JOBS.length;
export const SITE_STOCK=stock(3,17,"plaster").slice(0,1); // only one cell; board at x4
const ALL=Object.freeze(unique([...MANAGED,...SITE_STOCK]));
export const ALL_CELLS=ALL;
export const ALL_SUPPORT=Object.freeze(unique([...SUPPORT,...SITE_STOCK.map(c=>cell(c.x,70,c.z,"ground"))]));
export function cellsFor(stage){
 if(!Number.isInteger(stage)||stage< -1||stage>DONE)throw Error("invalid city stage");
 const result=new Map(ALL.map(c=>[key(c),{...c,type:AIR}]));
 const put=c=>result.set(key(c),c);
 if(stage>=0)put(BOARD);
 if(stage===0)SOURCE.forEach(put);
 if(stage===2)WORKSHOP.forEach(put);
 if(stage===3)PROCESSED.forEach(put);
 if(stage===5)DEPOT.forEach(put);
 if(stage===7)SITE_STOCK.forEach(put);
 if(stage===DONE)SHELTER.forEach(put);
 return [...result.values()]
}
export function changes(from,to){
 if(to!==from+1)throw Error("nonsequential city transition");
 const before=cellsFor(from),after=cellsFor(to);
 const delta=after.flatMap((c,i)=>c.type===before[i].type?[]:[{...c,old:before[i].type}]);
 return to===DONE?delta.sort((a,b)=>Number(a.type===AIR)-Number(b.type===AIR)||a.y-b.y||a.x-b.x||a.z-b.z):delta;
}
const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_:-]{1,120}$/.test(x);
export function newCity(){return {version:1,stage:-1,events:[],pending:null}}
export function workerAllowed(job,resident,prior){return !!job&&(job.carry?resident===prior?.resident&&(resident===job.resident||resident===job.alternate):resident===job.resident||resident===job.alternate&&!!job.alternate)}
export function validateCity(s){
 if(!s||s.version!==1||!Number.isInteger(s.stage)||s.stage< -1||s.stage>DONE||!Array.isArray(s.events)||s.events.length!==s.stage+1)return false;
 const valid=(e,stage)=>e&&e.stage===stage&&validId(e.actionId)&&Number.isSafeInteger(e.tick)&&e.tick>=0&&(stage===0?e.resident==="system":workerAllowed(JOBS[stage-1],e.resident,s.events[stage-1]));
 if(!s.events.every((e,i)=>valid(e,i))||new Set(s.events.map(e=>e.actionId)).size!==s.events.length)return false;
 return s.pending===null||(s.stage<DONE&&valid(s.pending,s.stage+1)&&!s.events.some(e=>e.actionId===s.pending.actionId)&&(s.pending.progress===undefined||s.pending.stage===DONE&&Number.isInteger(s.pending.progress)&&s.pending.progress>=0&&s.pending.progress<=changes(s.stage,DONE).length));
}
export function beginCity(s,resident,job,actionId,tick){
 if(!validateCity(s)||s.pending||s.stage<0||s.stage>=DONE||!validId(actionId)||!Number.isSafeInteger(tick)||tick<0)return null;
 const j=JOBS[s.stage];if(j.id!==job||!workerAllowed(j,resident,s.events.at(-1))||s.events.some(e=>e.actionId===actionId))return null;
 return {...s,pending:{stage:s.stage+1,resident,actionId,tick}}
}
export function reserveInstall(s,tick){return validateCity(s)&&s.stage===-1&&!s.pending&&Number.isSafeInteger(tick)&&tick>=0?{...s,pending:{stage:0,resident:"system",actionId:"install",tick}}:null}
export function commitCity(s){if(!validateCity(s)||!s.pending)return null;const {progress,...event}=s.pending;return {...s,stage:event.stage,events:[...s.events,event],pending:null}}
export function expectedBuild(s){if(!validateCity(s)||s.pending?.stage!==DONE)return null;const done=new Map(changes(s.stage,DONE).slice(0,s.pending.progress??0).map(c=>[key(c),c.type]));return cellsFor(s.stage).map(c=>done.has(key(c))?{...c,type:done.get(key(c))}:c)}
export function cargoKind(s,resident){if(!validateCity(s)||s.events.at(-1)?.resident!==resident)return 0;return s.stage===1?1:[4,6].includes(s.stage)?2:0}
// v0.34 paved these two surveyed west-market stock supports. A path is
// the same proven solid floor for this completed development; other cells
// and types remain exact. Never repair or overwrite an unexpected block.
export function matches(cells,get){return cells.every(c=>{const actual=get(c);return actual===c.type||c.type===N+"ground"&&c.y===70&&c.z===4&&(c.x===-10||c.x===-9)&&actual===N+"path"})}
export function cityStatus(s,get){
 if(!validateCity(s))return "invalid";
 if(s.pending){if(matches(cellsFor(s.pending.stage),get)&&matches(ALL_SUPPORT,get))return "recoverable";const expected=expectedBuild(s);return expected&&matches(expected,get)&&matches(ALL_SUPPORT,get)?"building":"pending"}
 if(!matches(ALL_SUPPORT,get)||!matches(cellsFor(s.stage),get))return "blocked";
 return s.stage===DONE?"complete":s.stage<0?"not_installed":"ready"
}
export function stageLabel(stage){
 return ["木材2束を確保","ナギが木材を運搬中","工房に木材2束","加工済み部材2束","住民が部材を運搬中","共同資材置き場に部材2束","施工用部材を搬出","施工現場に部材到着","休憩所完成"][stage]??"未設置"
}
