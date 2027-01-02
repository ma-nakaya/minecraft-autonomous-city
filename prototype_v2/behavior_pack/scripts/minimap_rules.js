import {renderMiniRaster} from './map_raster.js';
import {SIZES,mapCell} from './traveler_map_rules.js';
export const MINI_RADIUS=12,MINI_WIDTH=25,MINI_MARKER='LanternMapHUD_v1',MINI_KEY='lanternmap:minimap.enabled.v1',MINI_REFRESH=20;
export const STEP=Object.freeze({sky:2,ground:2,under:1});
const palette=Object.freeze({unknown:'8',water:'9',vegetation:'2',wood:'6',soil:'a',path:'7',stone:'7',roof:'c',metal:'f',light:'e',cavewall:'8',cavefloor:'7',void:'0'});
const id=(x,z)=>x+','+z,air=t=>['minecraft:air','minecraft:cave_air','minecraft:void_air'].includes(t);
export function terrainClass(t,layer,feet){if(typeof t!=='string')return 'unknown';if(layer==='under'){if(typeof feet!=='string')return 'unknown';return air(feet)?air(t)?'unknown':'cavefloor':'cavewall'}
 if(/water|ice/i.test(t))return 'water';if(/leaves|grass|moss|flower|reeds|grain|plant|bush|foliage|canopy|berry/i.test(t)&&!t.includes('ground'))return 'vegetation';if(/roof|tile/i.test(t))return 'roof';if(/log|wood|beam|plank/i.test(t))return 'wood';if(/path|road|rail/i.test(t))return 'path';if(/ground|dirt|soil|sand|clay/i.test(t))return 'soil';if(/metal|iron|glass/i.test(t))return 'metal';if(/lamp|light|torch/i.test(t))return 'light';if(air(t))return 'unknown';return 'stone'}
export function miniCenter(p,layer){const step=STEP[layer];if(!step||![p?.x,p?.z,p?.y].every(Number.isFinite))return null;return {x:Math.floor(p.x/step),z:Math.floor(p.z/step),y:Math.floor(p.y),step,layer}}
export function miniCells(c,seen){if(!c||!(seen instanceof Set))return [];const out=[];for(let dz=-MINI_RADIUS;dz<=MINI_RADIUS;dz++)for(let dx=-MINI_RADIUS;dx<=MINI_RADIUS;dx++){const x=c.x+dx,z=c.z+dz,point={x:x*c.step+Math.floor(c.step/2)+.5,y:c.y,z:z*c.step+Math.floor(c.step/2)+.5};const coarse=mapCell(point,c.layer);const [cx,cz]=coarse.split(',').map(Number),size=SIZES[c.layer],symbol=x===Math.floor((cx*size+size/2)/c.step)&&z===Math.floor((cz*size+size/2)/c.step);out.push({id:id(x,z),point,coarse,known:seen.has(coarse),symbol,dx,dz})}return out}
const arrows=['▼','↙','◀','↖','▲','↗','▶','↘'];
export function direction(yaw){return Number.isFinite(yaw)?arrows[(Math.round(yaw/45)%8+8)%8]:'●'}
export function miniGrid(c,cells,colors,yaw,marks=[],pins=[],others=[]){return renderMiniRaster(c,cells,new Map([...colors].map(([k,v])=>[k,typeof v==='string'?{color:v}:v])),yaw,marks,pins,others,{radius:MINI_RADIUS,circular:true});}
export function miniPreference(raw){return raw===true}
