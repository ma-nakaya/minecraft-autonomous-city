import {GROUND_GUARD_OUTPOST as O} from './ground_guard_outpost_plan.js';
import {MEADOW_LIFE_PLAN as M} from './meadow_life_plan.js';
export const MEADOW_NODES=Object.freeze(M.berries);
// Finite shared wild material sites plus an original public crafting table.
const P=(x,z)=>({x,y:71,z}), N="lanternmap:";
const node=(id,x,z,kind,label)=>({id,pos:P(x,z),block:N+"gather_"+kind,item:N+"material_"+kind,label});
// A small, irregular group of native edible berries on the starter grassland.
const berry=(id,x,z)=>({id,pos:P(x,z),block:N+'orchard_berry_ripe',depleted:N+'orchard_berry_bare',item:N+'orchard_berry',label:'森ベリー'});
export const STARTER_BERRIES=Object.freeze([berry('starter_berry_w',-19,25),berry('starter_berry_mid',-15,26),berry('starter_berry_e',-10,25)]);
export const NODES=Object.freeze([
 node("west_wood", -14,3,"wood","落ち枝"),node("orchard_wood",-20,26,"wood","落ち枝"),
 node("west_resin",-9,23,"resin","樹脂"),node("ridge_crystal",26,23,"crystal","灯晶"),
 node("east_wood",84,24,"wood","落ち枝"),node("east_resin",88,23,"resin","樹脂"),node("east_crystal",94,24,"crystal","灯晶"), ...STARTER_BERRIES
]);
export const BENCH={id:"field_bench",pos:P(3,10),block:N+"field_bench",label:"旅人の作業台"};
export const RELIC={id:"field_relic",pos:P(92,-12),block:N+"field_relic",label:"旧宿場の夜光碑"};
// Physically surveyed side-spots, not main path or wildlife enclosure.
const highNode=(id,x,y,z,kind,label)=>({id,pos:{x,y,z},block:N+"gather_"+kind,item:N+"material_"+kind,label});
export const HIGHLAND_NODES=Object.freeze([
 highNode("high_wood",151,62,-21,"wood","落ち枝"),
 highNode("high_resin",169,63,25,"resin","樹脂"),
 highNode("high_crystal",213,55,7,"crystal","光る石")
]);
// Natural side spots surveyed in the live-equivalent outpost: existing ground,
 // air at feet/head, four walkable adjacent approaches; no authored block replacement.
const OUTPOST_CRYSTALS=Object.freeze([
 highNode('outpost_crystal_1',854,-55,126,'crystal','光る石'),
 highNode('outpost_crystal_2',850,-57,144,'crystal','光る石'),
 highNode('outpost_crystal_3',860,-55,135,'crystal','光る石'),
 highNode('outpost_crystal_4',855,-56,144,'crystal','光る石')
]);
export const OUTPOST_NODES=Object.freeze([...O.nodes.map(x=>highNode(x.id,x.pos[0],x.pos[1],x.pos[2],x.kind,x.kind==='wood'?'落ち枝':'木の樹液')),...OUTPOST_CRYSTALS]);
export const HIGHLAND_BENCH={id:"high_bench",pos:{x:166,y:64,z:22},block:N+"field_bench",label:"高原の作業台"};
export const LAMP=N+"field_lantern";
export const REGEN=3600;
export const air=t=>["minecraft:air","minecraft:cave_air","minecraft:void_air"].includes(t);
export const support=t=>[N+"ground",N+"path",N+"stone",N+"moss"].includes(t);
export const sameCell=(a,b)=>a?.x===b?.x&&a?.y===b?.y&&a?.z===b?.z;
export function validNode(s){return s?.v===1&&["installing","ready","pending","cooldown"].includes(s.phase)&&Number.isSafeInteger(s.due)&&s.due>=0&&Number.isSafeInteger(s.harvests)&&s.harvests>=0}
export const freshNode=()=>({v:1,phase:"installing",due:0,harvests:0});
export function reserveHarvest(s,tick){if(!validNode(s)||s.phase!=="ready"||!Number.isSafeInteger(tick)||tick<0)return null;return {...s,phase:"pending",due:tick+REGEN,harvests:s.harvests+1}}
export function cooldown(s){return validNode(s)&&s.phase==="pending"?{...s,phase:"cooldown"}:null}
export const depletedNode=(type,x)=>air(type)||!!x?.depleted&&type===x.depleted;
export function nodeTransition(s,type,floor,tick,x=null){
 if(!validNode(s)||!support(floor)||!type)return "blocked";
 // Only air and our exact node are ever eligible for a write (caller compares identity).
 if(s.phase==="installing")return depletedNode(type,x)?"install":"verify";
 if(s.phase==="ready")return depletedNode(type,x)?"lost":"verify";
 if(s.phase==="pending")return depletedNode(type,x)?"cooldown":"blocked";
 if(s.phase==="cooldown")return depletedNode(type,x)&&tick>=s.due?"regrow":"wait";
 return "blocked"
}

export const harvestAmount=item=>item===N+'material_wood'?2:1;
export function materialCapacity(inv,item){
 let n=0;for(let i=0;i<inv.size;i++){const s=inv.getItem(i);if(!s)n+=64;else if(s.typeId===item)n+=Math.max(0,64-s.amount)}
 return n
}
