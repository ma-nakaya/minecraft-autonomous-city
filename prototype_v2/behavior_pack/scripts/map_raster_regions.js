// Region-sharded raster records, independent of exploration ownership. Each explored coarse cell
// can carry 4x4 verified surface samples; no retained record is evicted to make room.
import {MAP_CLASSES,MAP_RADIUS,MAP_WIDTH,terrainTile,heightShade,readRaster,rasterKey} from './map_raster.js';
const regionSize=16,subSize=4,BASE='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const SUB_COUNT=subSize*subSize, REGION_LIMIT=regionSize*regionSize, REGION_READ_LIMIT=128;
const blank='...'.repeat(SUB_COUNT), pattern=/^-?(?:0|[1-9]\d{0,3}),-?(?:0|[1-9]\d{0,3})$/;
const validCell=c=>typeof c==='string'&&pattern.test(c)&&c.split(',').every(x=>Math.abs(Number(x))<=2048)&&c===c.split(',').map(Number).join(',');
export function rasterRegion(cell){if(!validCell(cell))return null;const [x,z]=cell.split(',').map(Number);return Math.floor(x/regionSize)+','+Math.floor(z/regionSize);}
export function rasterRegionKey(who,layer,region){return 'lanternmap.mapraster.v2.'+layer+'.'+encodeURIComponent(who)+'.'+region;}
function enc(v){const i=MAP_CLASSES.indexOf(v?.color),h=v?.height+64;if(i<2||!Number.isInteger(h)||h<0||h>383)return null;return BASE[i]+BASE[Math.floor(h/64)]+BASE[h%64];}
function dec(s){if(s==='...')return null;if(s.length!==3)return undefined;const i=BASE.indexOf(s[0]),a=BASE.indexOf(s[1]),b=BASE.indexOf(s[2]),h=a*64+b;if(i<2||i>=MAP_CLASSES.length||a<0||b<0||h>383)return undefined;return {color:MAP_CLASSES[i],height:h-64};}
function validRow(s){if(typeof s!=='string'||s.length!==SUB_COUNT*3)return false;for(let i=0;i<SUB_COUNT;i++)if(dec(s.slice(i*3,i*3+3))===undefined)return false;return true;}
export function readRasterRegion(raw,who,layer,region){if(raw===undefined)return new Map();if(typeof raw!=='string'||raw.length>30000)return null;try{const s=JSON.parse(raw);if(s.v!==2||s.who!==who||s.layer!==layer||s.region!==region||!Array.isArray(s.rows)||s.rows.length>REGION_LIMIT)return null;const m=new Map();for(const row of s.rows){if(!Array.isArray(row)||row.length!==2||rasterRegion(row[0])!==region||m.has(row[0])||!validRow(row[1]))return null;m.set(row[0],row[1]);}return m;}catch{return null;}}
export function regionSamples(data,cell,legacy=null){const row=data?.get(cell)??blank,out=[];for(let i=0;i<SUB_COUNT;i++)out.push(dec(row.slice(i*3,i*3+3))??null);return out;}
export function putRasterSamples(raw,who,layer,cell,updates,legacy=null){const region=rasterRegion(cell);if(!region||!Array.isArray(updates)||updates.length>SUB_COUNT)return null;const m=readRasterRegion(raw,who,layer,region);if(!m)return null;let row=m.get(cell)??blank;const old=row;
 for(const [i,v] of updates){const code=enc(v);if(!Number.isInteger(i)||i<0||i>=SUB_COUNT||!code)return null;row=row.slice(0,i*3)+code+row.slice(i*3+3);}
 if(row===old)return raw;if(!m.has(cell)&&m.size>=REGION_LIMIT)return null;m.set(cell,row);const next=JSON.stringify({v:2,who,layer,region,rows:[...m]});return next.length<=30000?next:null;
}
export function commitRasterRegion({read,write},key,expected,next){if(typeof next!=='string'||read(key)!==expected)return false;try{write(key,next);return read(key)===next;}catch{return false;}}
export function representative(samples){const counts=new Map(),hs=[];for(const v of samples??[]){if(!v)continue;counts.set(v.color,(counts.get(v.color)??0)+1);hs.push(v.height);}if(!hs.length)return null;return {color:[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0][0],height:Math.round(hs.reduce((a,b)=>a+b,0)/hs.length)};}
export function subIndex(p,size){const x=Math.floor(p.x/(size/subSize)),z=Math.floor(p.z/(size/subSize));return ((z%subSize+subSize)%subSize)*subSize+(x%subSize+subSize)%subSize;}
export function subPoint(cell,index,size,y){if(!validCell(cell)||!Number.isInteger(index)||index<0||index>=SUB_COUNT)return null;const [x,z]=cell.split(',').map(Number),step=size/subSize;return {x:x*size+(index%subSize+.5)*step,y,z:z*size+(Math.floor(index/subSize)+.5)*step};}
// Local/coarse/detail only read regions intersecting the viewport. The overall zoom reads
// unique visited regions, and refuses an anomalously oversized request instead of truncating data.
export function loadRasterWindow(read,who,layer,cells,center,mode='coarse'){
 if(!validCell(center))return {detail:new Map(),coarse:new Map(),error:true,regions:0};const [cx,cz]=center.split(',').map(Number),radius=mode==='detail'?3:MAP_RADIUS;
 const selected=[...new Set(cells.filter(validCell))].filter(c=>{if(mode==='overview')return true;const [x,z]=c.split(',').map(Number);return Math.abs(x-cx)<=radius&&Math.abs(z-cz)<=radius;});
 const keys=[...new Set(selected.map(rasterRegion))];if(keys.length>REGION_READ_LIMIT)return {detail:new Map(),coarse:new Map(),error:true,regions:0};
 const legacy=readRaster(read(rasterKey(who,layer)),who,layer);let error=legacy===null;const regions=new Map();for(const r of keys){const m=readRasterRegion(read(rasterRegionKey(who,layer,r)),who,layer,r);if(!m)error=true;regions.set(r,m);}
 const detail=new Map(),coarse=new Map();for(const c of selected){const m=regions.get(rasterRegion(c));if(m===null)continue;const samples=regionSamples(m,c),v=representative(samples)??legacy?.get(c);if(samples.some(Boolean))detail.set(c,samples);if(v)coarse.set(c,v);}
 return {detail,coarse,error,regions:keys.length};
}
export function renderDetailedRaster({cells,current,center,marks=[],pins=[],terrain=new Map(),currentPoint=null,size=8,yaw=0}){
 if(!Array.isArray(cells)||!validCell(center))return null;const seen=new Set(cells.filter(validCell)),[cx,cz]=center.split(',').map(Number),step=size/subSize;
 const sx=cx*subSize+2-MAP_RADIUS,sz=cz*subSize+2-MAP_RADIUS,here=currentPoint&&current?{x:Math.floor(currentPoint.x/step),z:Math.floor(currentPoint.z/step)}:null;
 const markerAt=new Map(marks.filter(m=>seen.has(m.cell)).map(m=>[m.cell,'mark']));const pinAt=new Set(pins.filter(p=>seen.has(p.cell)).map(p=>Math.floor(p.x/step)+','+Math.floor(p.z/step)));
 const ref=terrain.get(current)?.[currentPoint?subIndex(currentPoint,size):10]?.height;const rows=[];
 for(let j=0;j<MAP_WIDTH;j++){let row='';for(let i=0;i<MAP_WIDTH;i++){const x=sx+i,z=sz+j,c=Math.floor(x/subSize)+','+Math.floor(z/subSize),slot=((z%subSize+subSize)%subSize)*subSize+((x%subSize+subSize)%subSize),known=seen.has(c),v=known?terrain.get(c)?.[slot]:null;const color=known?v?.color??'unrecorded':'unknown',marker=!known?null:here&&x===here.x&&z===here.z?'self':pinAt.has(x+','+z)?'pin':slot===10&&markerAt.has(c)?'mark':null;row+=terrainTile(color,heightShade(v?.height,ref),marker,yaw);}rows.push(row);}
 return {grid:rows.join('\n'),step:1/subSize,overview:false,detail:true,x0:sx/subSize,z0:sz/subSize};
}
