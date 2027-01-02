import {principal,REGIONS,visitRecord,visitKey} from './exploration_rules.js';
export const MAP_ITEM='lanternmap:traveler_map',LAYERS=['sky','ground','under'];
export const SIZES={sky:8,ground:16,under:8};
export const mapKey=(name,layer)=>principal(name)&&LAYERS.includes(layer)?'lanternmap:traveler_map.v1.'+layer+'.'+encodeURIComponent(principal(name)):null;
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const inBox=(p,x0,x1,y0,y1,z0,z1)=>p.x>=x0&&p.x<x1&&p.y>=y0&&p.y<y1&&p.z>=z0&&p.z<z1;
// Authored sky sublevels; surface halls and the open valley are not caves.
export function mapLayer(p,ground){
 if(!finite(p))return null;
 if(ground)return p.y>=-64&&p.y<-12?'ground':null;
 if(inBox(p,-19,-1,64,70,12,27)||inBox(p,4,27,56,64,14,30)||inBox(p,19,47,50,55,-40,-20))return 'under';
 return p.y>=40&&p.y<160&&Math.abs(p.x)<=256&&Math.abs(p.z)<=256?'sky':null;
}
export function mapCell(p,layer){return finite(p)&&LAYERS.includes(layer)?Math.floor(p.x/SIZES[layer])+','+Math.floor(p.z/SIZES[layer]):null}
const validCell=c=>typeof c==='string'&&/^-?\d{1,4},-?\d{1,4}$/.test(c)&&c.split(',').every(v=>Math.abs(Number(v))<=2048);
export function readMap(raw,name,layer){
 const who=principal(name);if(!who||!LAYERS.includes(layer)||layer==='ground')return null;
 if(raw===undefined)return {v:1,who,layer,cells:[],last:null};
 try{let s=JSON.parse(raw);return s?.v===1&&s.who===who&&s.layer===layer&&Array.isArray(s.cells)&&s.cells.length<=2048&&s.cells.every(validCell)&&new Set(s.cells).size===s.cells.length&&(s.last===null&&s.cells.length===0||s.cells.includes(s.last))?s:null}catch{return null}
}
export function addMap(raw,name,layer,cell){
 const s=readMap(raw,name,layer);if(!s||!validCell(cell)||s.cells.length>=2048&&!s.cells.includes(cell))return null;
 return s.cells.includes(cell)?s:{...s,cells:[...s.cells,cell],last:cell};
}
export function groundCells(name,ready,read){
 const all=new Set();for(const r of REGIONS){if(!ready(r.id))continue;const key=visitKey(name,r.id);if(!key)return null;const s=visitRecord(read(key),name,r.id);if(!s)return null;for(const c of s.cells)all.add(c)}return [...all];
}
export function mapGrid({cells,current,center,marks=[],pins=[]}){
 if(!Array.isArray(cells)||!validCell(center))return null;const [x,z]=center.split(',').map(Number),seen=new Set(cells),m=new Set(marks.map(a=>a.cell)),pin=new Set(pins.map(a=>a.cell)),rows=[];
 for(let dz=-4;dz<=4;dz++){let row='';for(let dx=-4;dx<=4;dx++){const k=(x+dx)+','+(z+dz);row+=k===current?'§e●':seen.has(k)?pin.has(k)?'§d★':m.has(k)?'§b◆':'§a■':'§8□'}rows.push(row+'§r')}
 return rows.join('\n');
}
export function mapMove(center,dx,dz){if(!validCell(center)||!Number.isInteger(dx)||!Number.isInteger(dz))return null;let [x,z]=center.split(',').map(Number);const k=(x+dx)+','+(z+dz);return validCell(k)?k:null}
export function mapGrant(p,makeItem,itemType=MAP_ITEM){
 try{const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return 'unavailable';let empty=-1,n=0;for(let i=0;i<inv.size;i++){const it=inv.getItem(i);if(it?.typeId===itemType){n++;if(!it.keepOnDeath||it.lockMode!=='inventory'){it.keepOnDeath=true;it.lockMode='inventory';inv.setItem(i,it);if(inv.getItem(i)?.keepOnDeath!==true||inv.getItem(i)?.lockMode!=='inventory')return 'uncertain'}}else if(!it&&empty<0)empty=i}
 if(n)return n===1?'present':'duplicate';if(empty<0)return 'full';
 // This item is inventory-locked and cannot be transferred, dropped or equipped offhand.
 // Do not overwrite any occupied slot. Read back protected inventory after every grant.
 const item=makeItem(itemType);item.keepOnDeath=true;item.lockMode='inventory';if(!item.keepOnDeath||item.lockMode!=='inventory'||inv.getItem(empty))return 'uncertain';inv.setItem(empty,item);
 const check=inv.getItem(empty);return check?.typeId===itemType&&check.keepOnDeath&&check.lockMode==='inventory'?'granted':'uncertain';
 }catch{return 'uncertain'}
}
