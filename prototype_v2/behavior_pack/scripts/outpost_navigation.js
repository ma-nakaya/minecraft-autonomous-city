import {GROUND_GUARD_OUTPOST as P} from './ground_guard_outpost_plan.js';
const rooms=Object.entries(P.landmarks).map(([id,b])=>{
 const [a,f,c,d,,e]=b,[x,y,z]=P.entries[id];const west=id==='forge';
 return {id,west,bounds:[a,c,d+1,e+1],inner:{x,y,z},outer:west?{x:a-0.5,y,z}:{x,y,z:e+1.5}}
});
const inside=(p,b)=>p.x>=b[0]&&p.x<b[2]&&p.z>=b[1]&&p.z<b[3];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const inOutpost=p=>p.x>=P.bounds[0]-2&&p.x<=P.bounds[2]+2&&p.z>=P.bounds[1]-2&&p.z<=P.bounds[3]+2&&p.y>=-62&&p.y<=-48;
// Shared building plan, not a separate hardcoded route per NPC. An actual door
// has two verified approach cells. Never bypass the normal block clearance.
export function outpostCrossing(from,to){
 if(!inOutpost(from)||!inOutpost(to))return null;
 const a=rooms.find(r=>inside(from,r.bounds)),b=rooms.find(r=>inside(to,r.bounds));if(a===b){if(!a){const edge=rooms.find(r=>(r.west?Math.abs(from.x-r.outer.x):Math.abs(from.z-r.outer.z))>.11&&gap(from,r.outer)<.55);if(edge)return edge.outer}return null;}
 if(a){const aligned=a.west?from.x<=a.inner.x+.35&&Math.abs(from.z-a.inner.z)<.55:from.z>=a.inner.z-.35&&Math.abs(from.x-a.inner.x)<.55;return aligned?a.outer:a.inner}
 if(b){return gap(from,b.outer)>.6?b.outer:b.inner}
 return null;
}
export function walkedTrail(points,owner,companion,clear,visible,region,limit=32,stride=1.2,skipReach=2.25){
 if(!region(owner)||!region(companion))return {points:[],target:null};
 const cell={x:Math.floor(owner.x)+.5,y:Math.floor(owner.y+.06),z:Math.floor(owner.z)+.5};
 let trail=points.filter(region).slice(-limit);
 if((!trail.length||gap(cell,trail.at(-1))>=stride)&&clear(cell))trail.push(cell);
 if(trail.length>limit)trail=trail.slice(-limit);
 // Only skip to an actual, close, visible previously walked position; do not
 // jump across walls or erase a necessary turn based on distance to owner.
 let i=-1;for(let n=0;n<trail.length;n++)if(gap(companion,trail[n])<=skipReach&&visible(companion,trail[n]))i=n;
 if(i>=0)trail=trail.slice(i+1);
 if(gap(companion,owner)<2.6&&visible(companion,owner))return {points:[],target:null};
 return {points:trail,target:trail.length&&gap(companion,trail[0])<14&&clear(trail[0])?trail[0]:null};
}
export const outpostTrail=(points,owner,companion,clear,visible)=>walkedTrail(points,owner,companion,clear,visible,inOutpost);
export const outpostCombatPosition=p=>inOutpost(p)&&p.x>=872&&p.x<=894&&p.z>=120&&p.z<=155&&!(p.x<875.5&&p.z>=137&&p.z<=145);
export const finalCombatPosition=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.x>=929&&p.x<954&&p.z>=116&&p.z<142&&p.y>=-56.4&&p.y<=-47;
export const regionalCombatTarget=(type,p)=>type==='lanternmap:outpost_scout'&&outpostCombatPosition(p)||type==='lanternmap:final_regent'&&finalCombatPosition(p);
export const regionalCombatPosition=p=>outpostCombatPosition(p)||finalCombatPosition(p);
