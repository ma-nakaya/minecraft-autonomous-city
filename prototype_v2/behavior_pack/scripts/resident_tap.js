// Mobile touchscreen taps often arrive as melee hits instead of interact events.
// The resident alone is rerouted. Enemy, companion, player, and unrelated entity
// hit rules are left untouched. Do not cancel environmental or mob damage.
const TYPE='lanternmap:resident';
const player=e=>e?.typeId==='minecraft:player';
const resident=e=>e?.typeId===TYPE;
export function residentTapController({world,system,ready,resolve,open,log=()=>{}}){
 const last=new Map();
 function queue(p,target){
  try{
   if(!ready()||!player(p)||!resident(target))return false;
   const id=resolve(target);if(!id)return false;
   if(p.dimension.id!==target.dimension.id)return false;
   // Shared debounce for interact, before damage, and hit; no duplicate forms.
   const key=p.id,t=system.currentTick;if(t-(last.get(key)??-100)<10)return true;
   last.set(key,t);
   system.run(()=>{try{
    if(!ready()||!player(p)||!resident(target)||resolve(target)!==id)return;
    open(p,target,id);
   }catch{}});
   return true;
  }catch{return false}
 }
 function hurt(ev){
  try{
   if(!ready()||!resident(ev.hurtEntity)||!resolve(ev.hurtEntity)||!player(ev.damageSource?.damagingEntity))return false;
   // Protect residents from direct player damage. Only a melee tap triggers UI,
   // never an arrow/projectile or an environmental hit.
   ev.cancel=true;
   if(ev.damageSource.cause==='entityAttack')queue(ev.damageSource.damagingEntity,ev.hurtEntity);
   return true;
  }catch{return false}
 }
 function hit(ev){try{return queue(ev.damagingEntity,ev.hitEntity)}catch{return false}}
 // Native mobile taps can be swings even when no entity-hit event follows.
 // Use the actual player's nearest view-ray entity, never a nearby guess.
 function swing(p){try{if(!ready()||!player(p))return false;const hit=(p.getEntitiesFromViewDirection({maxDistance:3.8})??[]).filter(v=>Number.isFinite(v.distance)).sort((a,b)=>a.distance-b.distance)[0];return !!hit&&queue(p,hit.entity)}catch{return false}}

 function prune(){try{const online=new Set(world.getAllPlayers().map(p=>p.id));for(const key of last.keys())if(!online.has(key))last.delete(key)}catch{}}
 return {queue,hurt,hit,swing,prune};
}
export function installResidentTap(opts){
 const c=residentTapController(opts),{world,system,log=()=>{}}=opts;
 try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>c.queue(ev.player,ev.target));log('resident native before-interact route registered')}catch{log('resident native before-interact unavailable')}
 try{world.beforeEvents.entityHurt.subscribe(c.hurt);log('resident melee protection registered')}catch{log('resident melee protection unavailable')}
 try{world.afterEvents.entityHitEntity.subscribe(c.hit);log('resident melee tap route registered')}catch{log('resident melee tap route unavailable')}
 system.runInterval(c.prune,200);
 return c;
}
