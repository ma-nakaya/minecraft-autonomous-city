// At a right-angle route corner the entity must center itself before changing
// axis. A 0.3-block early advance lets its body straddle the neighboring wall.
export function arrivedHoldWaypoint(a,b){return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.12;}
