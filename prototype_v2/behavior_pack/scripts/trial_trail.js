// Relocation of the known v1 trial fixtures. Never reinterpret the personal or encounter ledgers.
const N="lanternmap:",p=(id,x,y,z,type)=>Object.freeze({id,x,y,z,type:N+type});
export const LEGACY_MARKS=Object.freeze([p("board",12,71,20,"trial_board"),p("root",8,71,22,"trial_root"),p("light",15,71,20,"trial_light"),p("wind",21,71,22,"trial_wind"),p("gate",14,71,23,"trial_gate")]);
export const MARKS=Object.freeze([LEGACY_MARKS[0],p("root",-13,71,24,"trial_root"),p("light",-14,71,-18,"trial_light"),p("wind",26,71,-8,"trial_wind"),LEGACY_MARKS[4]]);
export const ROOT_PAD=p("rootPad",-15,70,24,"trial_root_plate");
export const LENS=p("lens",-12,71,-18,"trial_lens_dark");
export const VANE=p("vane",25,71,-8,"trial_vane_north");
export const LENS_TYPES=[N+"trial_lens_dark",N+"trial_lens_lit"],VANE_TYPES=[N+"trial_vane_north",N+"trial_vane_south",N+"trial_vane_east"];
export const TRAIL_KEY=N+"trial.fixtures.v2";
export const HINTS={root:"街の南西、芽蹄の草地の手前。緑の碑と石の重し台を探そう。",light:"北西の宿屋の裏手。古い灯火台に調査灯をかざそう。",wind:"東の見晴らし台、橋へと続く道。風見の矢を橋に向ける。"};
const op=(m,before,after,floor=null)=>({m,before,after,floor});
export const TRAIL_OPS=Object.freeze([
 op(MARKS[1],"minecraft:air",MARKS[1].type,N+"ground"),
 op(ROOT_PAD,N+"ground",ROOT_PAD.type),
 op(MARKS[2],"minecraft:air",MARKS[2].type,N+"ground"),
 op(LENS,"minecraft:air",LENS.type,N+"ground"),
 op(MARKS[3],"minecraft:air",MARKS[3].type,N+"path"),
 op(VANE,"minecraft:air",VANE.type,N+"path"),
 ...LEGACY_MARKS.slice(1,4).map(m=>op(m,m.type,"minecraft:air",N+"ground"))
]);
export const TRAIL_SIZE=TRAIL_OPS.length;
export function trailRecord(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s.v===2&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=TRAIL_SIZE&&typeof s.pending==="boolean"&&!(s.pending&&s.cursor===TRAIL_SIZE)?s:undefined}catch{return undefined}}
export const initialTrail=()=>({v:2,cursor:0,pending:false});
const sameType=(a,b)=>b==="minecraft:air"?["minecraft:air","minecraft:cave_air"].includes(a):a===b;
export function trailPreflight(s,read){
 if(!s||s.cursor===TRAIL_SIZE)return s?"ready":"corrupt";
 for(let i=0;i<TRAIL_SIZE;i++){
  const o=TRAIL_OPS[i],t=read(o.m),f=o.floor?read({...o.m,y:o.m.y-1}):null;
  if(!t||o.floor&&!f)return "unloaded";
  if(o.floor&&f!==o.floor)return "conflict";
  const ok=i<s.cursor?sameType(t,o.after):i===s.cursor&&s.pending?sameType(t,o.before)||sameType(t,o.after):sameType(t,o.before);
  if(!ok)return "conflict";
 }
 return "safe";
}
export const sameCell=(a,b)=>a?.x===b?.x&&a?.y===b?.y&&a?.z===b?.z;
export function trailMarker(b){if(!b)return null;const l=b.location,t=b.typeId;for(const m of [...MARKS,...LEGACY_MARKS,ROOT_PAD,LENS,VANE])if(sameCell(l,m)&&(m.id==="lens"?LENS_TYPES.includes(t):m.id==="vane"?VANE_TYPES.includes(t):m.type===t))return m;return null}
export const localTrail=(b,m)=>sameCell(b?.location,m)&&(m.id==="lens"?LENS_TYPES.includes(b.typeId):m.id==="vane"?VANE_TYPES.includes(b.typeId):b.typeId===m.type);
