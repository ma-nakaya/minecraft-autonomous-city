import {ZONES} from './economy_rules.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
// Use the existing stock box. No decorative replica or invented venue.
export const EXCHANGE_COUNTER=Object.freeze({...ZONES.find(z=>z.id==='west').meal});
export function tradeAtCounter(p){try{const d=p.dimension;return ['minecraft:overworld','overworld'].includes(d.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&['lanternmap:meal_crate','lanternmap:empty_crate'].includes(typeAt(d,EXCHANGE_COUNTER))&&Math.hypot(p.location.x-(EXCHANGE_COUNTER.x+.5),p.location.y-EXCHANGE_COUNTER.y,p.location.z-(EXCHANGE_COUNTER.z+.5))<=4.4&&visibleBlock(p,EXCHANGE_COUNTER,.35,4)}catch{return false}}
