import {world,system} from '@minecraft/server';
import {GROUND_HOLLOW as P} from './ground_hollow_plan.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {kayeriProgress} from './kayeri.js';
import {combatants,currentCombatant,living} from './combat_targets.js';
import {holdSummonOnPlate} from './summon_game.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {hollowKey,hollowRead,hollowAdvance,relayProof,relayControl} from './hollow_rules.js';
import {gateRead,gateAction} from './kayeri_rules.js';
const N='lanternmap:',GK=N+'hollow.relay.gate.v1',A='minecraft:air',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),center=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2];
const over=x=>['overworld','minecraft:overworld'].includes(x?.id);
const ready=()=>groundTileReady(P.id);
export const hollowEligible=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
const read=k=>world.getDynamicProperty(k);
export function hollowSave(k,v){if(!k||!v)return false;try{const raw=JSON.stringify(v);world.setDynamicProperty(k,raw);return read(k)===raw}catch{return false}}
export function hollowProgress(p){try{return ready()&&kayeriProgress(p)?.phase==='depot'?hollowRead(read(hollowKey(p.name)),p.name):null}catch{return null}}
export function hollowCommit(p,op,gen=0){return hollowSave(hollowKey(p.name),hollowAdvance(hollowProgress(p),op,true,gen))}
const gateState=()=>gateRead(read(GK)),gateTypes=()=>P.gate.map(a=>typeAt(d(),q(a)));
const target=P.objects.target,wire=P.objects.target_wire,plate=P.objects.hold_plate,plateCenter=center(plate),plateWire=P.objects.plate_wire,plateRelay=P.objects.plate_relay;
function physical(){try{const dim=d(),b=dim.getBlock(q(wire)),c=dim.getBlock(q(plate)),t=typeAt(dim,q(target)),w=b?.typeId==='minecraft:redstone_wire'?b.permutation.getState('redstone_signal'):null,s=c?.typeId==='minecraft:stone_pressure_plate'?c.permutation.getState('redstone_signal'):null;const pw=dim.getBlock(q(plateWire));return {target:t,wire:w,plate:s,plateType:c?.typeId,plateWire:pw?.typeId==='minecraft:redstone_wire'?pw.permutation.getState('redstone_signal'):null,plateRelay:typeAt(dim,q(plateRelay)),targetLamp:typeAt(dim,q(P.objects.target_lamp)),plateLamp:typeAt(dim,q(P.objects.plate_lamp)),gate:gateTypes()}}catch{return null}}
function holder(players){try{return combatants(d(),players).filter(t=>currentCombatant(t,d())&&t.e.isOnGround&&Math.abs(t.e.location.x-plateCenter.x)<=.35&&Math.abs(t.e.location.z-plateCenter.z)<=.35&&Math.abs(t.e.location.y-plate[1])<=.28)}catch{return []}}
const shots=new Map();
function observeShot(p){if(!hollowEligible(p)||hollowProgress(p)?.phase!=='new'||dist(p.location,center(target))<3||dist(p.location,center(target))>22)return;shots.set(p.id,{p,until:system.currentTick+18})}
try{world.afterEvents.projectileHitBlock.subscribe(ev=>{try{if(ready()&&ev.projectile?.typeId==='minecraft:arrow'&&same(ev.getBlockHit()?.block,target))observeShot(ev.source??ev.projectile.getComponent('minecraft:projectile')?.owner)}catch{}})}catch{}
let prior=0,stats={shots:0,opens:0,claims:0,misses:0,relayWrites:0};
function setPlateRelay(held,v){
 // Bedrock versions disagree on pressure-plate power for simulated and
 // custom entities. A verified standing body plus exact native plate
 // drives a real, concealed redstone relay, never a fabricated state flag.
 const type=typeAt(d(),q(plateRelay)),want=held?'minecraft:redstone_block':'minecraft:stone_bricks';
 if(type===want)return true;
 if(type!== (held?'minecraft:stone_bricks':'minecraft:redstone_block'))return false;
 if(held&&v?.plateType!=='minecraft:stone_pressure_plate')return false;
 const b=d().getBlock(q(plateRelay));b.setType(want);
 if(typeAt(d(),q(plateRelay))!==want)return false;stats.relayWrites++;return true;
}
function tick(){
 if(!ready())return;const players=world.getAllPlayers().filter(p=>hollowEligible(p)&&dist(p.location,center(target))<30);
 if(!players.length){if(system.currentTick%20===0)try{setPlateRelay(false,null)}catch{}shots.clear();prior=0;return}
 try{
  const v=physical(),s=gateState();if(!v||!s)return;const h=holder(players);if(!setPlateRelay(h.length>0,v))return;
  const recovering=gateAction(s,v.gate,false);
  if(recovering==='open'){for(const [i,a] of P.gate.entries())if(v.gate[i]===N+'metal')d().getBlock(q(a)).setType(A)}
  else if(recovering==='confirm'){if(hollowSave(GK,{...s,phase:'open'}))stats.opens++}
  const rise=Number.isInteger(v.wire)&&v.wire>=7&&prior<7;prior=Number.isInteger(v.wire)?v.wire:0;
  for(const [id,a] of shots)if(a.until<system.currentTick)shots.delete(id);
  if(rise)for(const e of d().getEntities({type:'minecraft:arrow',location:center(target),maxDistance:1.12}))observeShot(e.getComponent('minecraft:projectile')?.owner);
  const sh=[...shots.values()].filter(a=>hollowEligible(a.p)&&hollowProgress(a.p)?.phase==='new');
  if(sh.length!==1||!relayProof({...v,holder:h.length>0,shot:true,eligible:true}))return;
  const {p}=sh[0];shots.delete(p.id);stats.shots++;
  const action=gateAction(s,v.gate,true);if(action==='reserve'&&!hollowSave(GK,{...s,phase:'pending'}))return;if(!['reserve','open','done','confirm'].includes(action))return;
  for(const actor of new Map([[p.id,p],...h.map(t=>[t.owner.id,t.owner])]).values())if(hollowProgress(actor)?.phase==='new'&&hollowCommit(actor,'relay')){stats.claims++;sendReadable(actor,'二つの仕掛けがつながった！ 研究所の奥へ。')}
 }catch{}
}
system.runInterval(tick,2);
export function hollowRelayBlock(b){return ready()&&over(b?.dimension)&&!!relayControl(b,P.objects)}
export function hollowHoldControl(b){return ready()&&over(b?.dimension)&&relayControl(b,P.objects)==='plate'}
export function hollowRelayTap(p,b){if(!hollowRelayBlock(b)||!hollowEligible(p)||!visibleBlock(p,b.location,.35,4))return false;if(relayControl(b,P.objects)==='plate'){if(hollowProgress(p)?.phase!=='new'){sendReadable(p,'ここの仕掛けはもう動かしたね。');return true}const controlShelf=same(b,P.objects.cargo_789_123);const ok=holdSummonOnPlate(world,p,{x:plate[0]+.5,y:plate[1],z:plate[2]+.5},controlShelf?{maxOwnerDistance:9.5}:undefined);sendReadable(p,ok?'相棒に板の上で45秒待ってもらう。もう一つの灯をともそう。':'相棒を近くへ呼び、東の操作棚をタップしよう。二人で協力してもよい。');return true}sendReadable(p,'二つの灯が同時にともると、奥の扉が開く。壁と床にある仕掛けを観察しよう。 板の東にある操作棚をタップすると、相棒に合図できる。');return true}
export function hollowRelayStatus(){return {ready:ready(),gate:gateState(),physical:ready()?physical():null,stats:{...stats}}}
const walk=new Map(P.walk.map(([x,z,y])=>[x+','+z,y]));
export function hollowProtected(x,dim){if(!ready()||!over(dim))return false;const floor=walk.get(x.x+','+x.z);if(x.x>=762&&x.x<=826&&x.z>=106&&x.z<=143&&x.y>=-60&&x.y<=-47)return true;return Object.values(P.objects).some(a=>x.x===a[0]&&x.y===a[1]&&x.z===a[2])}
