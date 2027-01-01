// Visual layer, called only after verified manifestation/removal; no state mutations.
const stats={arrivals:0,recalls:0,animations:0,particles:0,sounds:0,errors:0};
const xyz=q=>q&&[q.x,q.y,q.z].every(Number.isFinite);
function safely(fn,k){try{fn();stats[k]++}catch{stats.errors++}}
export const summonPresentationStatus=()=>({...stats});
export function presentArrival(p,e){try{const q=e.location,d=e.dimension;if(!xyz(q))return false;
 stats.arrivals++;
 safely(()=>e.playAnimation('animation.lanternmap.summon.arrival',{stopExpression:'query.anim_time > 0.7',blendOutTime:0.1}),'animations');
 safely(()=>d.spawnParticle('lanternmap:summon_arrive',{...q,y:q.y+.35}),'particles');
 safely(()=>p.playSound('random.orb',{volume:.65,pitch:1.1}),'sounds');return true
 }catch{stats.errors++;return false}}
export function presentRecall(p,d,q){if(!xyz(q))return false;stats.recalls++;
 safely(()=>d.spawnParticle('lanternmap:summon_recall',{...q,y:q.y+.4}),'particles');
 safely(()=>p.playSound('random.orb',{volume:.45,pitch:.72}),'sounds');return true}
