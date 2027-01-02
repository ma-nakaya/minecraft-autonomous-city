import {typeAt} from './navigation.js';
import {terrainClass} from './minimap_rules.js';
export function sampleMapTerrain(d,q,layer,metrics=null){try{
 const read=point=>{if(metrics)metrics.reads++;return typeAt(d,point)};
 if(read(q)===null)return null;
 if(layer==='under'){const floor=read({...q,y:q.y-1}),feet=read(q),color=terrainClass(floor,layer,feet);return color==='unknown'?null:{color,height:Math.floor(q.y)-1};}
 const y=layer==='ground'?Math.min(-13,q.y+8):Math.min(159,q.y+8),bottom=layer==='ground'?Math.max(-64,q.y-12):Math.max(40,q.y-12);if(y<bottom)return null;
 if(metrics)metrics.rays++;const hit=d.getBlockFromRay({x:q.x,y,z:q.z},{x:0,y:-1,z:0},{maxDistance:y-bottom+1,includeLiquidBlocks:true,includePassableBlocks:false});const b=hit?.block;
 if(!b||b.location.y<bottom||b.location.y>y)return null;const color=terrainClass(b.typeId,layer);return color==='unknown'?null:{color,height:Math.floor(b.location.y)};
 }catch{return null}}

const CELL_PRIORITY=['path','water','roof','wood','vegetation','soil','stone','metal','light','cavefloor','cavewall','void'];
// One minimap cell covers step x step blocks; a single center ray misreads
// thin features. Sample a quincunx (center + quarter diagonals) and take the
// majority class. Paths are linear: two or more path samples keep the cell a
// path even when they are not the majority, so roads stay connected lines.
export function sampleMapCell(d,q,step,layer,metrics=null){
 if(layer==='under'||!(step>1)){const v=sampleMapTerrain(d,q,layer,metrics);return v?{...v,n:1}:null}
 const o=step/4,pts=[q,{...q,x:q.x-o,z:q.z-o},{...q,x:q.x+o,z:q.z-o},{...q,x:q.x-o,z:q.z+o},{...q,x:q.x+o,z:q.z+o}],found=[];
 for(const pt of pts){const v=sampleMapTerrain(d,pt,layer,metrics);if(v)found.push(v)}
 if(!found.length)return null;
 const counts=new Map();for(const v of found)counts.set(v.color,(counts.get(v.color)??0)+1);
 let color;
 if((counts.get('path')??0)>=2)color='path';
 else color=[...counts].sort((a,b)=>b[1]-a[1]||CELL_PRIORITY.indexOf(a[0])-CELL_PRIORITY.indexOf(b[0]))[0][0];
 const hs=found.filter(v=>v.color===color).map(v=>v.height).sort((a,b)=>a-b);
 return {color,height:hs[Math.floor(hs.length/2)],n:found.length};
}
