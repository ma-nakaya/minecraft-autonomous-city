// Cosmetic effects only. Authoritative work state is owned by main/engine.
const EFFECTS=Object.freeze({
 nagi:{name:"lanternmap:work_meal_steam",height:.92,offset:.50},
 mitsu:{name:"lanternmap:work_fitting_chip",height:.91,offset:.52},
 oru:{name:"lanternmap:work_parcel_dust",height:.52,offset:.49},
 yuno:{name:"lanternmap:work_oil_drop",height:.91,offset:.48}
});
const last=new Map();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function emitWorkParticles(id,entity,state,work,now,getPlayers){
 const effect=EFFECTS[id],action=state?.action;
 if(!effect||action?.kind!=="work"||action.phase!=="acting"||!Number.isFinite(now)||!Number.isFinite(action.phaseAt)||now-action.phaseAt<10)return 0;
 const key=action.id??action.phaseAt,previous=last.get(id);
 if(previous&&previous.key===key&&previous.phaseAt===action.phaseAt&&now-previous.now<32)return 0;
 // Reserve before I/O, including no audience, so failures do not spin.
 last.set(id,{key,phaseAt:action.phaseAt,now});
 let origin,dimId;
 try{
  const p=entity.location;
  if(!valid(p)||!valid(work)||dist(p,work)>1.75||entity.getProperty("lanternmap:lying")===true)return 0;
  const yaw=entity.getRotation().y*Math.PI/180;
  if(!Number.isFinite(yaw))return 0;
  origin={x:p.x-Math.sin(yaw)*effect.offset,y:p.y+effect.height,z:p.z+Math.cos(yaw)*effect.offset};
  dimId=entity.dimension.id;
 }catch{return 0}
 let count=0,players;
 try{players=getPlayers()}catch{return 0}
 for(const player of players){
  try{
   if(player.dimension.id!==dimId||!valid(player.location)||dist(player.location,origin)>12)continue;
   // Targeted API: never broadcast the emitter to the entire dimension.
   player.spawnParticle(effect.name,origin);count++;
  }catch{/* cosmetic failure must not alter work state or retry rapidly */}
 }
 return count;
}
