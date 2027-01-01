import {allowed,center,distance,escapeGoal} from './northwood_life_rules.js';
export const ridgeTag=(id,s)=>'eastwaylife:'+id+':'+s.gen;
export const dayActive=t=>Number.isFinite(t)&&t>=0&&t<12000;
export function ridgeIntent(slot,area,loc,threat,day,roof,goal){
 const den=center(slot.den),sheltered=roof&&distance(loc,den)<.45;
 if(threat&&distance(loc,threat)<1.2){const q=escapeGoal(area,loc,threat);return q?{mode:'flee',goal:q}:{mode:'wait',goal:loc}}
 if(!day||threat){if(sheltered)return {mode:'sheltered',goal:den};
  if(roof&&(!threat||distance(den,threat)>distance(loc,threat)+.2))return {mode:'retreat',goal:den};
  if(threat){const q=escapeGoal(area,loc,threat);return q?{mode:'flee',goal:q}:{mode:'wait',goal:loc}}
  return {mode:'wait',goal:loc};
 }
 return goal&&allowed(area,goal,.3)?{mode:'patrol',goal}:{mode:'wait',goal:loc};
}
