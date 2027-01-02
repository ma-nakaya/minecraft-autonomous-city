import {NORTHWOOD_WALKOVER as P} from './northwood_walkover_plan.js';
import {ROUTE_WIRE_CAPS as RWC} from './route_wire_caps_plan.js';
import {exactRecord} from './exact_site_rules.js';
import {secondaryGuard} from './secondary_guard_rules.js';
export const WALKOVER_KEY='lanternmap:northwood.walkover.site.v1',CAPS_KEY='lanternmap:route.wire.caps.v1';
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
export function walkoverReady(oldRaw,newRaw){return exactRecord(oldRaw,RWC)?.phase==='complete'&&exactRecord(newRaw,P)?.phase==='complete'}
export function walkoverExpected(oldRaw,newRaw,q){return same(q,P.edits[0])&&walkoverReady(oldRaw,newRaw)?P.edits[0][4]:q[4]}
export function northwoodGuard(oldRaw,newRaw,q,actual){if(same(q,P.edits[0])&&q[3]==='minecraft:air'&&walkoverReady(oldRaw,newRaw))return actual===P.edits[0][4];return secondaryGuard(RWC,oldRaw,'northwood_archive_plan',q,actual)}
