// Shared physical combat targets. Only players and canonical active manifestations
// are eligible. Cached candidates are cheap; actual damage rechecks current ownership.
export const combatDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
let companions=()=>[],confirmCompanion=()=>false,onCompanionLethal=()=>{};
export function configureCombatTargets({list,confirm,onLethal=()=>{}}){companions=list;confirmCompanion=confirm;onCompanionLethal=onLethal}
export function living(e){try{return !!e&&e.isValid!==false&&(e.getComponent("minecraft:health")?.currentValue??0)>0}catch{return false}}
function playerLiving(p){try{return living(p)&&p.typeId==="minecraft:player"&&["survival","adventure"].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
export function currentCombatant(t,d){try{
 if(!t||!living(t.e)||t.e.dimension.id!==d.id||!playerLiving(t.owner)||t.owner.dimension.id!==d.id)return false;
 if(t.kind==="player")return t.e.id===t.owner.id;
 return t.kind==="summon"&&t.cid&&t.e.hasTag("bond:"+t.cid)&&combatDistance(t.e.location,t.owner.location)<=18
}catch{return false}}
export function combatants(d,players){
 const owners=new Map(players.filter(p=>playerLiving(p)&&p.dimension.id===d.id).map(p=>[p.id,p]));
 const q=[...owners.values()].map(p=>({e:p,owner:p,kind:"player",id:p.id,pos:p.location}));
 const seen=new Set(q.map(t=>t.id));
 for(const c of companions()){try{const t={e:c.e,owner:c.p,cid:c.c.id,kind:"summon",id:c.e.id,pos:c.e.location};
  if(owners.has(t.owner.id)&&!seen.has(t.id)&&currentCombatant(t,d)){seen.add(t.id);q.push(t)}
 }catch{}}
 return q
}
// Pure selection: retain the same target across acquisition radius while perceptible;
// if occluded, walk to last observed position for a bounded time, never to a hidden new position.
export function selectCombatant(list,from,lock,now,{acquire,retain,hear=0,memory=0,sight}){
 const ds=t=>combatDistance(from,t.pos),sensed=(t,r)=>ds(t)<=r&&(sight(t)||ds(t)<=hear);
 const old=lock&&list.find(t=>t.id===lock.id);
 const target=old&&sensed(old,retain)?old:list.filter(t=>sensed(t,acquire)).sort((a,b)=>ds(a)-ds(b)||a.id.localeCompare(b.id))[0];
 if(target)return {target,goal:{...target.pos},lock:{id:target.id,last:{...target.pos},until:now+memory}};
 if(old&&lock.until>now&&ds(old)<=retain&&lock.last)return {target:null,goal:{...lock.last},lock};
 return {target:null,goal:null,lock:null}
}
const stats={};
function counter(source){return stats[source]??(stats[source]={hitsPlayer:0,hitsSummon:0,rejected:0,tells:0})}
export function combatTell(source){counter(source).tells++}
export function combatMetrics(){return JSON.parse(JSON.stringify(stats))}
export function hitCombatant(source,d,attacker,t,damage,{reach,inside,sight}){
 const s=counter(source);
 try{
  if(!living(attacker)||!currentCombatant(t,d)||!inside(t.e.location)||combatDistance(attacker.location,t.e.location)>reach||!sight(attacker.location,t.e.location)||(t.kind==="summon"&&!confirmCompanion(t))){s.rejected++;return false}
  if(damage>0&&t.e.applyDamage(damage,{cause:"entityAttack",damagingEntity:attacker})){s[t.kind==="summon"?"hitsSummon":"hitsPlayer"]++;if(t.kind==='summon'){try{const hp=t.e.getComponent('minecraft:health')?.currentValue;if(Number.isFinite(hp)&&hp<=0)onCompanionLethal(t)}catch{}}return true}
 }catch{}
 return false
}
