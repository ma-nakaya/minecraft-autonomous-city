import {MEADOW_LIFE_PLAN as P} from './meadow_life_plan.js';
import {createGroundLife} from './ground_life_runtime.js';
const runtime=createGroundLife(P,{prefix:'meadow',tagPrefix:'meadowlife',bounds:[206,-224,302,-104],regionName:'\u8349\u539f',logName:'meadow'});
export const meadowLifeSummary=runtime.summary;
export const meadowLifeStatus=runtime.status;
