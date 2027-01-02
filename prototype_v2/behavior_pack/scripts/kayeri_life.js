import {KAYERI_LIFE_PLAN as P} from './kayeri_life_plan.js';
import {createGroundLife} from './ground_life_runtime.js';
const runtime=createGroundLife(P,{prefix:'kayeri',tagPrefix:'kayerilife',bounds:[628,20,780,188],regionName:'カエリの里',logName:'kayeri'});
export const kayeriLifeSummary=runtime.summary;
export const kayeriLifeStatus=runtime.status;
