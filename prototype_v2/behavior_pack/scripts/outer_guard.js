import {groundTileContains} from "./ground_tile.js";
import {sendReadable} from './display_ja.js';
import {publishBattle} from "./battle_display.js";
import {SLUICE_PLAN} from './sluice_plan.js';
import {sluiceReady} from './sluice.js';
import {EAST_PLAN} from './east_plan.js';
import {eastReady} from './east.js';
import {world,system} from '@minecraft/server';
import {OCEAN_PLAN as P} from './ocean_plan.js';
import {oceanReady,groundMode,playCue} from './ocean.js';
import {bodyClear,typeAt,canSee} from './navigation.js';
import {damageForDifficulty,distance} from './ocean_rules.js';
import {outsideGround,spawnBudget,mayFade,OUTER_RISK,OUTER_CAP} from './outer_rules.js';
const TYPE='lanternmap:outer_stalker',BASE='outer-ephemeral:',SESSION=BASE+Date.now().toString(36);
const authored=new Set(P.height.map(([x,z])=>x+','+z));
const eastAuthored=new Set(EAST_PLAN.height.map(([x,z])=>x+','+z));
const sluiceAuthored=new Set(SLUICE_PLAN.height.map(([x,z])=>x+','+z));
let eastCheckTick=-1,eastComplete=false,sluiceComplete=false;
const has=(x,z)=>{if(groundTileContains(x,z))return true;const k=x+','+z;if(authored.has(k))return true;if(!eastAuthored.has(k)&&!sluiceAuthored.has(k))return false;if(eastCheckTick!==system.currentTick){eastCheckTick=system.currentTick;eastComplete=eastReady();sluiceComplete=sluiceReady()}return eastComplete&&eastAuthored.has(k)||sluiceComplete&&sluiceAuthored.has(k)},dim=()=>world.getDimension('overworld');
const tracked=new Map(),hits=new Map(),warn=new Map();let scanAt=-100,health='idle';
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
function playable(p){try{return over(p.dimension)&&groundMode(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
function outside(d,q){return outsideGround(q,has,typeAt(d,{x:q.x,y:-61,z:q.z}))}
function clear(d,q){return outside(d,q)&&bodyClear(d,{...q,y:-60},.49)&&typeAt(d,{...q,y:-58})==='minecraft:air'&&typeAt(d,{...q,y:-57})==='minecraft:air'}
function own(e){try{return e.typeId===TYPE&&e.getTags().some(t=>t.startsWith(BASE))}catch{return false}}
function current(e){try{return e.hasTag(SESSION)}catch{return false}}
function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function flags(e,wind,fade){try{e.setProperty('lanternmap:windup',wind);e.setProperty('lanternmap:fading',fade)}catch{}}
function face(e,a,b){try{e.setRotation({x:0,y:Math.atan2(a.x-b.x,b.z-a.z)*180/Math.PI})}catch{}}
function move(d,e,goal){const a=e.location,dx=goal.x-a.x,dz=goal.z-a.z,n=Math.hypot(dx,dz);if(n<.4||!clear(d,a)){brake(e);return}const s=Math.min(OUTER_RISK.speed,n/4),v={x:dx/n,z:dz/n},q={x:a.x+v.x*s*4,y:-60,z:a.z+v.z*s*4};if(!clear(d,q)){brake(e);return}for(let j=1;j<4;j++)if(!clear(d,{x:a.x+(q.x-a.x)*j/4,y:-60,z:a.z+(q.z-a.z)*j/4})){brake(e);return}
 try{const old=e.getVelocity();e.applyImpulse({x:v.x*s-old.x,y:0,z:v.z*s-old.z});face(e,a,goal)}catch{brake(e)}
}
function scan(d,ps,now){
 const es=d.getEntities({type:TYPE}).filter(own);
 for(const e of es){if(!current(e)){try{e.remove()}catch{}continue}if(!tracked.has(e.id)){if(tracked.size>=OUTER_CAP){try{e.remove()}catch{};continue}tracked.set(e.id,{e,last:now,wind:null,cool:0})}}
 for(const [id,v] of tracked)if(!es.some(e=>e.id===id&&current(e)))tracked.delete(id);
 let count=tracked.size;
 for(const p of ps){
  if(count>=OUTER_CAP)break;const near=[...tracked.values()].filter(v=>distance(v.e.location,p.location)<22).length,budget=spawnBudget(count,near);
  if(!budget)continue;
  if(!warn.has(p.id)){warn.set(p.id,now);sendReadable(p,'未踏の大地。白い影が集まってくる。開拓済みの道から離れすぎないように。');playCue(p,'abyss_windup',.35);continue}
  if(now-warn.get(p.id)<25)continue;
  let created=0;
  for(let i=0;i<12&&created<budget;i++){const a=(i*30+now%120)*Math.PI/180,r=8+(i%2)*3,q={x:Math.floor(p.location.x+r*Math.cos(a))+.5,y:-60,z:Math.floor(p.location.z+r*Math.sin(a))+.5};
   if(!clear(d,q)||world.getAllPlayers().some(k=>over(k.dimension)&&distance(k.location,q)<5)||[...tracked.values()].some(v=>distance(v.e.location,q)<3))continue;
   try{const e=d.spawnEntity(TYPE,q);e.addTag(SESSION);if(!e.hasTag(SESSION)){e.remove();continue}tracked.set(e.id,{e,last:now,wind:null,cool:now+15});count++;created++;}catch{}
  }
  if(created){health='active';console.log('[lanternmap] outer spawned '+created)}
 }
}
function tick(){
 publishBattle("outer",[]);if(!oceanReady())return;const now=system.currentTick,d=dim(),all=world.getAllPlayers(),ps=all.filter(p=>playable(p)&&outside(d,p.location));
 const ids=new Set(ps.map(p=>p.id));for(const id of warn.keys())if(!ids.has(id))warn.delete(id);
 if(now%20===0)for(const [k,v] of hits)if(v<=now)hits.delete(k);
 if(now-scanAt>=20&&(ps.length||tracked.size||all.some(playable))){scanAt=now;scan(d,ps,now)}
 const groups=new Map();
 for(const [id,s] of tracked)try{
  const e=s.e,a=e.location;
  const target=ps.filter(p=>distance(a,p.location)<=OUTER_RISK.range).sort((p,q)=>distance(a,p.location)-distance(a,q.location))[0];
  if(!target||!outside(d,a)){brake(e);s.wind=null;flags(e,false,true);if(mayFade(now,s.last,false)){e.remove();tracked.delete(id);console.log('[lanternmap] outer faded')}continue}
  const group=groups.get(target.id)??{player:target,key:"chase",entities:[],warning:""};group.entities.push(e);if(s.wind?.id===target.id)group.warning="攻撃予告！退避！";groups.set(target.id,group);
  s.last=now;flags(e,!!s.wind,false);const q=target.location,visible=canSee(d,a,q),near=distance(a,q)<=OUTER_RISK.reach&&visible;
  if(s.wind){if(!near||s.wind.id!==target.id){s.wind=null;flags(e,false,false)}else if(now<s.wind.due){brake(e);face(e,a,q);continue}else{s.wind=null;s.cool=now+OUTER_RISK.cool;flags(e,false,false);if((hits.get(target.id)??0)<=now&&outside(d,target.location)&&canSee(d,a,target.location)){hits.set(target.id,now+30);const bite=damageForDifficulty(world.getDifficulty());if(bite>0&&target.applyDamage(bite,{cause:'entityAttack',damagingEntity:e}))console.log('[lanternmap] outer hit raw '+bite)}continue}}
  if(near&&now>=s.cool&&(hits.get(target.id)??0)<=now){brake(e);face(e,a,q);s.wind={id:target.id,due:now+OUTER_RISK.wind};flags(e,true,false);if(now-(s.lastWarn??-100)>100){s.lastWarn=now;sendReadable(target,'白殻の追手が腕を振り上げた！');}continue}
  if(near){brake(e);face(e,a,q);continue}move(d,e,q)
 }catch{tracked.delete(id)}
 publishBattle('outer',[...groups.values()]);
 if(!tracked.size)health='idle'
}
let lastError=-1000;system.runInterval(()=>{try{tick()}catch(e){if(system.currentTick-lastError>200){lastError=system.currentTick;console.warn('[lanternmap] outer paused '+String(e).slice(0,100))}}},4);
export function outerStatus(){return {health,tracked:tracked.size,entities:[...tracked.values()].map(v=>{try{return {loc:v.e.location,hp:v.e.getComponent('minecraft:health')?.currentValue,wind:!!v.wind}}catch{return null}})}}
