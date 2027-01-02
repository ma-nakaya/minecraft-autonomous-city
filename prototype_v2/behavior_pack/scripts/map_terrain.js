import {typeAt} from './navigation.js';
import {terrainClass} from './minimap_rules.js';
export function sampleMapTerrain(d,q,layer){try{
 if(typeAt(d,q)===null)return null;
 if(layer==='under'){const floor=typeAt(d,{...q,y:q.y-1}),feet=typeAt(d,q),color=terrainClass(floor,layer,feet);return color==='unknown'?null:{color,height:Math.floor(q.y)-1};}
 const y=layer==='ground'?Math.min(-13,q.y+8):Math.min(159,q.y+8),bottom=layer==='ground'?Math.max(-64,q.y-12):Math.max(40,q.y-12);if(y<bottom)return null;
 const hit=d.getBlockFromRay({x:q.x,y,z:q.z},{x:0,y:-1,z:0},{maxDistance:y-bottom+1,includeLiquidBlocks:true,includePassableBlocks:false});const b=hit?.block;
 if(!b||b.location.y<bottom||b.location.y>y)return null;const color=terrainClass(b.typeId,layer);return color==='unknown'?null:{color,height:Math.floor(b.location.y)};
 }catch{return null}}
