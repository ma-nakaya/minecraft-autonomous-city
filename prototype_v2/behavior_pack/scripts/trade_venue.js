import {GROUND_GUARD_OUTPOST as O} from './ground_guard_outpost_plan.js';
import {ZONES} from './economy_rules.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
// The actual reception counter and original stock box share a single ledger.
export const EXCHANGE_COUNTER=Object.freeze({...ZONES.find(z=>z.id==='west').meal});
export const VENUE_COUNTERS=Object.freeze([
 {zone:'west',pos:{x:-10,y:71,z:5}},{zone:'west',pos:{x:-5,y:71,z:-20}},
 {zone:'east',pos:{x:93,y:71,z:20}}, {zone:'west',pos:{x:O.objects.trade_desk[0],y:O.objects.trade_desk[1],z:O.objects.trade_desk[2]}}
]);
export function venueAccess(p,z){
 try{const d=p.dimension;if(!['minecraft:overworld','overworld'].includes(d.id)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return false;
 const spots=[...VENUE_COUNTERS.filter(v=>v.zone===z.id).map(v=>({pos:v.pos,types:['lanternmap:market_counter']})),{pos:z.meal,types:['lanternmap:meal_crate','lanternmap:empty_crate']}];
 return spots.some(v=>v.types.includes(typeAt(d,v.pos))&&Math.hypot(p.location.x-(v.pos.x+.5),p.location.y-v.pos.y,p.location.z-(v.pos.z+.5))<=4.4&&visibleBlock(p,v.pos,.35,4))
 }catch{return false}
}
export function tradeAtCounter(p){return venueAccess(p,ZONES.find(z=>z.id==='west'))}
