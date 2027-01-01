import {EXPLORATION_REGIONS as regions} from './exploration_mask.js';
export const REGIONS=regions;
export const principal=name=>typeof name==='string'&&name.trim().length>0&&name.length<=80?name.normalize('NFC').toLowerCase():null;
const cellPattern=/^-?\d+,-?\d+$/;
const index=new Map(regions.map(r=>[r.id,{...r,cellSet:new Set(r.cells)}]));
export function locateGround(p,ready=()=>true){
 if(!p||![p.x,p.y,p.z].every(Number.isFinite)||p.y< -64||p.y>=-12)return null;
 const x=Math.floor(p.x),z=Math.floor(p.z),cell=Math.floor(x/16)+','+Math.floor(z/16);
 for(const r of regions){const [x0,z0,x1,z1]=r.bounds;if(x<x0||x>x1||z<z0||z>z1||!ready(r.id))continue;
  if(r.rows&&!r.rows[String(z)]?.some(([lo,hi])=>x>=lo&&x<=hi))continue;
  if(!index.get(r.id).cellSet.has(cell))continue;
  return {region:r.id,cell};
 }return null;
}
export function visitKey(name,id){const who=principal(name);return who&&index.has(id)?'lanternmap:exploration.v1.'+id+'.'+encodeURIComponent(who):null}
export function visitRecord(raw,name,id){
 const who=principal(name),r=index.get(id);if(!who||!r)return null;
 if(raw===undefined)return {v:1,who,region:id,cells:[]};
 try{const s=JSON.parse(raw);if(!s||s.v!==1||s.who!==who||s.region!==id||!Array.isArray(s.cells)||s.cells.length>r.cells.length||s.cells.some(c=>typeof c!=='string'||!cellPattern.test(c)||!r.cellSet.has(c))||new Set(s.cells).size!==s.cells.length)return null;return s}catch{return null}
}
export function addVisit(raw,name,id,cell){const s=visitRecord(raw,name,id),r=index.get(id);if(!s||!r?.cellSet.has(cell))return {status:'refused'};if(s.cells.includes(cell))return {status:'known',record:s};return {status:'new',record:{...s,cells:[...s.cells,cell].sort()}}}
export function coverage(name,ready,read){
 const rows=[];let visited=0,total=0,columns=0,invalid=false;
 for(const r of regions){if(!ready(r.id))continue;const s=visitRecord(read(visitKey(name,r.id)),name,r.id);const seen=s?.cells.length??null;invalid ||= seen===null;visited+=seen??0;total+=r.cells.length;columns+=r.columns;rows.push({id:r.id,name:r.name,visited:seen,total:r.cells.length,percent:seen===null?null:Math.round(seen/r.cells.length*1000)/10})}
 return {regions:rows,visited:invalid?null:visited,total,percent:invalid||!total?null:Math.round(visited/total*1000)/10,columns,planned:1920*1600,constructedPercent:Math.round(columns/(1920*1600)*10000)/100};
}

export function oldDiscovery(name,raw){const who=principal(name);return !who?'unknown':raw===undefined?'undiscovered':raw===who?'discovered':'unknown'}
