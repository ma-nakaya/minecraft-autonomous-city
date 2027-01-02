import {SPRING_LIFE_PLAN as P} from './spring_life_plan.js';
import {createGroundLife} from './ground_life_runtime.js';
const runtime=createGroundLife(P,{prefix:'spring',tagPrefix:'springlife',bounds:[484,-12,684,188],regionName:'泉の森',logName:'spring'});
export const springLifeSummary=runtime.summary;
export const springLifeStatus=runtime.status;
