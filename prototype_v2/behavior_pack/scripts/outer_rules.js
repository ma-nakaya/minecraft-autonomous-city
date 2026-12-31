// Pure risk boundary: only original flat ground beyond a buffer of the authored ground.
export const OUTER_CAP=6,NEAR_CAP=3,OUTER_HEALTH=180;
export const OUTER_RISK=Object.freeze({speed:.49,wind:22,cool:80,reach:2.9,fade:60,range:24});
export function outsideGround(p,hasGround,floor){if(!p||p.y<-60.1||p.y>-56||!Number.isFinite(p.x)||!Number.isFinite(p.z)||floor!=='minecraft:grass_block')return false;const x=Math.floor(p.x),z=Math.floor(p.z);return [[0,0],[3,0],[-3,0],[0,3],[0,-3],[2,2],[2,-2],[-2,2],[-2,-2]].every(([dx,dz])=>!hasGround(x+dx,z+dz))}
export function spawnBudget(total,near){return Math.max(0,Math.min(OUTER_CAP-total,NEAR_CAP-near))}
export function mayFade(now,last,anyNear){return !anyNear&&now-last>=OUTER_RISK.fade}
