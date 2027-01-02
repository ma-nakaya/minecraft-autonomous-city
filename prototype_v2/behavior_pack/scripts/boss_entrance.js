import {system} from '@minecraft/server';
import {entranceLease,entranceActive,entranceRemaining} from './boss_entrance_rules.js';
const N='lanternmap:';
export const bossEmerging=e=>{try{return !!e&&e.isValid!==false&&e.getProperty(N+'emerging')===true}catch{return false}};
export function createBossEntrance(kind){
 let lease=null,lastBurst=-1;
 const stats={started:0,finished:0,recovered:0,particles:0,sounds:0,errors:0};
 const safe=(fn,count)=>{try{fn();stats[count]++}catch{stats.errors++}};
 function burst(e,wide=false){const a=e.location,r=wide?1.4:.9;for(const [x,z] of [[r,0],[-r,0],[0,r],[0,-r]])safe(()=>e.dimension.spawnParticle(N+'opening_glint',{x:a.x+x,y:a.y+.35,z:a.z+z}),'particles')}
 function begin(e,gen,players){try{const n=entranceLease(kind,e.id,gen,system.currentTick);if(!n)return false;e.setProperty(N+'emerging',true);lease=n;lastBurst=system.currentTick;stats.started++;burst(e,true);for(const p of players)safe(()=>p.playSound('random.anvil_land',{volume:.45,pitch:kind==='warden'?.75:.55}),'sounds');return true}catch{stats.errors++;lease=null;return false}}
 function active(e,gen){try{return entranceActive(lease,e.id,gen,system.currentTick)}catch{return false}}
 function complete(e,gen){try{const tick=system.currentTick;if(active(e,gen)){if(tick-lastBurst>=12){lastBurst=tick;burst(e)}return false}
 const same=lease?.id===e.id&&lease.gen===gen,stale=e.getProperty(N+'emerging')===true;
 if(stale)e.setProperty(N+'emerging',false);
 if(same){lease=null;stats.finished++;burst(e,true)}else if(stale)stats.recovered++;
 return true}catch{stats.errors++;lease=null;return true}}
 return {begin,active,complete,status:()=>({gen:lease?.gen??null,remaining:entranceRemaining(lease,system.currentTick),stats:{...stats}}),clear:()=>{lease=null}}
}
