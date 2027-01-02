// At a right-angle route corner the entity must center itself before changing
// axis. A 0.3-block early advance lets its body straddle the neighboring wall.
export function arrivedHoldWaypoint(a,b){return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.12;}

// Native thin weight plates occupy the foot cell, unlike our custom full-block plates.
export const nativeHoldPlate=t=>t==='minecraft:light_weighted_pressure_plate'||t==='minecraft:stone_pressure_plate';
const CUSTOM_HOLD_PLATES=new Set(['lanternmap:sluice_plate_off','lanternmap:sluice_plate_on','lanternmap:trial_root_plate','lanternmap:north_plate_off','lanternmap:north_plate_on']);
export const holdPlateType=(foot,floor)=>nativeHoldPlate(foot)||CUSTOM_HOLD_PLATES.has(floor);

// A holder must be the currently bound companion of this player, actually at
// the exact commanded target, before the hold expires. Native power is still
// established separately by the puzzle's real block reads.
const near=(a,b,r)=>!!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<r;
export function holdsExactPlate(h,owner,target,position,now){return !!h&&h.owner===owner&&Number.isFinite(h.until)&&h.until>=now&&near(h.target,target,.1)&&near(position,target,.5)}
