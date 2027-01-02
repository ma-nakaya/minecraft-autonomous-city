export const BOSS_ENTRANCE_TICKS=Object.freeze({warden:40,regent:44});
export function entranceLease(kind,id,gen,tick){const n=BOSS_ENTRANCE_TICKS[kind];return n&&typeof id==='string'&&id&&Number.isSafeInteger(gen)&&gen>0&&Number.isSafeInteger(tick)&&tick>=0?{id,gen,until:tick+n}:null}
export function entranceActive(lease,id,gen,tick){return !!lease&&lease.id===id&&lease.gen===gen&&Number.isSafeInteger(tick)&&tick<lease.until}
export function entranceRemaining(lease,tick){return lease?Math.max(0,lease.until-tick):0}
