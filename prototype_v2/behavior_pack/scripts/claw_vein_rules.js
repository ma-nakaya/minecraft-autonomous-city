export const CLAW_ROCK='lanternmap:claw_rock',CLAW_AIR='minecraft:air',CLAW_WORK_TICKS=32,CLAW_WORK_MS=30000;
export function canClaw(c){return c?.species==='mine_claw'&&Number.isSafeInteger(c.level)&&c.level>=3}
export function clawOpening(raw){if(raw===undefined)return {v:1,phase:'closed'};try{const v=JSON.parse(raw);return v?.v===1&&['pending','open'].includes(v.phase)?v:null}catch{return null}}
export function clawRockDecision(state,types,guards){if(!state||!guards||types.length!==2||types.some(t=>t!==CLAW_ROCK&&t!==CLAW_AIR))return 'unknown';
 if(state.phase==='closed')return types.every(t=>t===CLAW_ROCK)?'closed':'unknown';
 if(state.phase==='open')return types.every(t=>t===CLAW_AIR)?'open':'unknown';
 return types.every(t=>t===CLAW_AIR)?'confirm':'remove';
}
export function clawWorkDecision({valid,at,until,now,continuous}){if(!valid||now>=until)return 'cancel';if(!at)return 'walk';return continuous>=CLAW_WORK_TICKS?'strike':'work'}
