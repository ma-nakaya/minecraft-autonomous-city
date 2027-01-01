import {readableActionBar} from './display_ja.js';
import {typeAt,canSee} from "./navigation.js";
const id="lanternmap:hazamori", key=id+".placed";
export const home={x:-30.5,y:62,z:.5};
export const inside=(p,margin=0)=>Math.abs(p.x-home.x)<=.48+margin&&Math.abs(p.y-62)<.28&&p.z>=-4.5&&p.z<=5.5;
export const clear=(d,p)=>inside(p)&&[-.34,.34].every(x=>[-.34,.34].every(z=>{
 const q={x:p.x+x,y:61,z:p.z+z};
 return ['lanternmap:ground','lanternmap:stone','lanternmap:moss'].includes(typeAt(d,q))&&[62,63,64].every(y=>['minecraft:air','minecraft:cave_air','minecraft:void_air'].includes(typeAt(d,{...q,y})));
}));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
// This lower cliff corridor is already outside town. Keep its original narrow
// physical leash even as the chase gets faster; jumping does not erase detection.
const playerInside=p=>Math.abs(p.x-home.x)<=.48&&p.y>=61.8&&p.y<=64.2&&p.z>=-4.5&&p.z<=5.5;
function routeClear(d,a,b){const n=Math.max(1,Math.ceil(Math.abs(b.z-a.z)/.20));for(let i=0;i<=n;i++){if(!clear(d,{...home,z:a.z+(b.z-a.z)*i/n}))return false}return true}

export function makeOuterTick(){
 let focus=null, warn=0, hit=0, lastStatus='', nextReport=0;
 return (world,d,t,report=()=>{})=>{
  const emit=(status,details)=>{if(status!==lastStatus||t>=nextReport){report(status+': '+JSON.stringify(details));lastStatus=status;nextReport=t+1200;}};
  const es=d.getEntities({type:id});
  let e=es.find(x=>inside(x.location))??es[0];
  if(es.length>1){emit('duplicate-quarantined',{count:es.length});return;}
  if(e&&!inside(e.location)){emit('out-of-territory',e.location);if(clear(d,home))e.teleport(home,{checkForBlocks:true});return;}
  if(!e&&!world.getDynamicProperty(key)&&clear(d,home)){
   emit('spawn-attempt',home);
   e=d.spawnEntity(id,home);
   emit('spawned',e.location);
   world.setDynamicProperty(key,true);
  }else if(e&&!world.getDynamicProperty(key))world.setDynamicProperty(key,true);
  if(!e){emit(world.getDynamicProperty(key)?'placed-but-not-loaded-or-removed':'terrain-not-ready',inspectOuter(d));}
  if(!e||!clear(d,e.location)){focus=null;if(e)e.setProperty('lanternmap:warning',false);return;}
  const a=e.location;
  const ps=world.getAllPlayers().filter(p=>['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&p.dimension.id===d.id&&playerInside(p.location)&&gap(a,p.location)<=9&&(gap(a,p.location)<=2.8||canSee(d,a,p.location)));
  const target=ps.find(p=>p.id===focus)??ps.sort((p,q)=>gap(a,p.location)-gap(a,q.location)||p.id.localeCompare(q.id))[0];
  if((target?.id??null)!==focus){
   focus=target?.id??null;warn=t+24;
   if(target)readableActionBar(target,"狭守が警戒している。斜面の外へ退こう。");
  }
  e.setProperty('lanternmap:warning',!!target);
  if(target&&t<warn)return;
  const b=target?.location??home, len=gap(a,b);
  if(target&&len<=1.08&&canSee(d,a,b)){
   if(t>=hit && clear(d,{x:home.x,y:62,z:b.z})){hit=t+24;try{const applied=target.applyDamage(2,{cause:"entityAttack",damagingEntity:e});if(!applied)emit("contact-damage-not-applied",{distance:len})}catch(err){emit("contact-damage-failed",{error:String(err)})}}
   return;
  }
  if(len<.18)return;
  const z=a.z+Math.sign(b.z-a.z)*Math.min(Math.abs(b.z-a.z),target ? .52 : .22);
  const p={x:home.x,y:home.y,z};
  if(routeClear(d,a,p))e.teleport(p,{checkForBlocks:true,rotation:{x:0,y:z>a.z?0:180}});
 };
}
export const tickOuter=makeOuterTick();
export const outerDangerAt=p=>Math.abs(p.x-home.x)<2&&Math.abs(p.y-home.y)<2&&p.z>=-6&&p.z<=7;
export function inspectOuter(d){
 const out=[];for(let y=60;y<=65;y++){try{out.push({y,type:d.getBlock({x:-31,y,z:0})?.typeId??null})}catch(e){out.push({y,error:String(e)})}}return out;
}

