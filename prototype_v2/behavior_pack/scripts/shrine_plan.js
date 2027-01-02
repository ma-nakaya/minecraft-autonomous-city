import {TOWA_RETURN_PADS} from './towa_combat_rules.js';
// The surveyed interior of the sky island is solid authored stone, not an existing room.
// Protect one block of original rock beyond all sides, and the old gate/floor on the surface.
const N="lanternmap:";
export const SHRINE_KEY=N+"trial.shrine.v1",SHRINE_VERSION=1,SHRINE_DIGEST="sky-shrine-4-26-56-63-14-29-v1";
export const SHRINE_SPAWN=Object.freeze({x:15.5,y:57,z:26.5}),SHRINE_FLOOR=57;
export const SHRINE_EXIT=Object.freeze({id:"shrineExit",x:15,y:57,z:15,type:N+"trial_shrine_exit"}),SHRINE_ALTAR=Object.freeze({id:"shrineAltar",x:7,y:57,z:20,type:N+"trial_shrine_altar"});
export const ENTRY_PADS=Object.freeze([{x:7.5,y:57,z:16.5},{x:11.5,y:57,z:16.5},{x:19.5,y:57,z:16.5},{x:23.5,y:57,z:16.5}]);
export const RETURN_PADS=TOWA_RETURN_PADS;
export const SHRINE_SURVEY={x0:3,x1:27,y0:55,y1:64,z0:13,z1:30},SHRINE_ROOM={x0:4,x1:26,y0:56,y1:63,z0:14,z1:29};
export const shrineInside=p=>!!p&&p.x>=4.5&&p.x<=26.5&&p.z>=14.5&&p.z<=29.5&&p.y>=56.7&&p.y<=63;
export const shrineArena=p=>!!p&&p.x>=5.3&&p.x<=25.7&&p.z>=19.05&&p.z<=28.6&&p.y>=56.7&&p.y<=60.5;
export const shrineGuardianArea=p=>!!p&&p.x>=6&&p.x<=25&&p.z>=19.6&&p.z<=27.7&&Math.abs(p.y-SHRINE_FLOOR)<.35;
// Both actors already occupy the shrine. Route through the real opening rather
// than stopping on the opposite side of the partition because of proximity.
export function shrineCrossing(a,b){
 if(!shrineInside(a)||!shrineInside(b)||Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>28)return null;
 const inward=shrineArena(b)&&a.z<19.3,outward=b.z<18&&a.z>17.7;
 if(!inward&&!outward)return null;
 const central=a.x>=13&&a.x<=17.5;
 return {x:15.5,y:57,z:central?(inward?21.5:16):(inward?16.5:21)};
}
export const shrineFloorType=t=>[N+"trial_shrine_tile",N+"trial_shrine_inlay"].includes(t);
const air="minecraft:air",stone=N+"stone",wall=N+"trial_shrine_wall",tile=N+"trial_shrine_tile",inlay=N+"trial_shrine_inlay",lamp=N+"trial_shrine_lamp";
const cell=(x,y,z,before,after)=>({x,y,z,before,after});
function roomType(x,y,z){
 if(y===56){const r=Math.max(Math.abs(x-15),Math.abs(z-24));return (z===18||z===21||x===15||r===3||r===6||((x===6||x===24)&&z>=20))?inlay:tile}
 if(y===63)return (x===15||z===18||z===24)?inlay:wall;
 if(x===4||x===26||z===14||z===29)return y===60&&(x===4||x===26)&&[17,22,27].includes(z)?lamp:wall;
 if(z===18&&!(x>=12&&x<=18&&y<=60))return y===61&&[10,20].includes(x)?lamp:wall;
 if((x===6||x===24)&&[21,26].includes(z)&&y<=61)return y===61?lamp:wall;
 if(y===57&&x===SHRINE_EXIT.x&&z===SHRINE_EXIT.z)return SHRINE_EXIT.type;
 if(y===57&&x===SHRINE_ALTAR.x&&z===SHRINE_ALTAR.z)return SHRINE_ALTAR.type;
 return air
}
const plan=[];
for(let y=55;y<=64;y++)for(let z=13;z<=30;z++)for(let x=3;x<=27;x++){
 const inner=x>=4&&x<=26&&y>=56&&y<=63&&z>=14&&z<=29;
 plan.push(cell(x,y,z,stone,inner?roomType(x,y,z):stone))
}
// Arch above the old rune: no replacement of its known block or supporting floor.
for(let y=70;y<=74;y++)for(let z=22;z<=24;z++)for(let x=12;x<=16;x++){
 const old=y===70?N+"ground":y===71&&x===14&&z===23?N+"trial_gate":air;
 const after=z===23&&y>=71&&((x===12||x===16)||y===74)?(y===73&&[12,16].includes(x)?lamp:y===74&&x===14?inlay:wall):old;
 plan.push(cell(x,y,z,old,after));
}
export const SHRINE_PLAN=Object.freeze(plan);
// Build shell first (including surface arch last); excavation only after its shell is closed.
const rank=c=>c.y>=70?3:c.after===air?2:c.y===56?0:1;
export const SHRINE_EDITS=Object.freeze(plan.filter(c=>c.before!==c.after).sort((a,b)=>rank(a)-rank(b)||a.y-b.y||a.z-b.z||a.x-b.x));
export const freshShrine=()=>({v:SHRINE_VERSION,digest:SHRINE_DIGEST,phase:"survey",cursor:0,pending:false});
export function shrineRecord(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);if(s.v!==SHRINE_VERSION||s.digest!==SHRINE_DIGEST||!["survey","build","verify","ready"].includes(s.phase)||!Number.isInteger(s.cursor)||s.cursor<0||typeof s.pending!=="boolean")return undefined;const n=s.phase==="build"?SHRINE_EDITS.length:SHRINE_PLAN.length;if(s.cursor>n||s.pending&&(s.phase!=="build"||s.cursor===n)||s.phase==="ready"&&s.cursor!==SHRINE_PLAN.length)return undefined;return s}catch{return undefined}}
export function expectedShrineCell(s,c,t){if(t===null||t===undefined)return "unloaded";if(s.phase==="survey")return t===c.before?"ok":"conflict";if(s.phase==="verify"||s.phase==="ready")return t===c.after?"ok":"conflict";return t===c.before||s.pending&&t===c.after?"ok":"conflict"}
export function shrineMarker(b){if(!b)return null;return [SHRINE_EXIT,SHRINE_ALTAR].find(m=>b.typeId===m.type&&b.location.x===m.x&&b.location.y===m.y&&b.location.z===m.z)??null}
