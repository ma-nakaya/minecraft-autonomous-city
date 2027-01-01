import {world,system} from '@minecraft/server';
import {merchantBuildReady} from './merchant_build.js';
import {openWestShop} from './economy.js';
import {tradeAtCounter} from './trade_venue.js';
import {bodyClear,typeAt,clearLine,nextMotion,stopMotion,canSee,horizontal} from './navigation.js';
import {sendReadable} from './display_ja.js';
const NS='lanternmap:',TYPE=NS+'merchant',KEY=NS+'merchant.riko.v1',TAG='merchant:riko:',dim=()=>world.getDimension('overworld');
const point=(x,z)=>({x:x+.5,y:71,z:z+.5});
const DESK=point(-6,-20),STOCK=point(-9,-20),REST=point(-9,-19),door=[-20,-19].flatMap(z=>[71,72].map(y=>({x:-2,y,z}))),doorCenter={x:-1.5,y:71,z:-19};
const pos=e=>{try{return e?.location??null}catch{return null}},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),isPlayer=p=>p?.typeId==='minecraft:player'&&p.dimension.id===dim().id;
const read=()=>{try{const raw=world.getDynamicProperty(KEY);if(raw===undefined)return {v:1,gen:1,phase:'ready',due:0};const s=JSON.parse(raw);return s?.v===1&&Number.isSafeInteger(s.gen)&&s.gen>0&&['ready','pending','alive','cooldown'].includes(s.phase)&&Number.isSafeInteger(s.due)&&s.due>=0&&(s.phase==='cooldown'||s.due===0)?s:null}catch{return null}};
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
const tag=s=>TAG+s.gen;
let actor=null,health='idle',scanAt=-100,mode='idle',route=[],greetUntil=0,lastJob=-100,doorHealth='idle',doorAt=-100,forms=0;
const taps=new Map();
function mark(s){if(s!==health){health=s;console.log('[lanternmap] merchant '+s)}}
function gateMark(s){if(s!==doorHealth){doorHealth=s;console.log('[lanternmap] merchant door '+s)}}
function known(e,s=read()){try{return !!s&&e?.typeId===TYPE&&e.hasTag(tag(s))}catch{return false}}
function shopLive(){return merchantBuildReady()&&typeAt(dim(),{x:-5,y:71,z:-20})===NS+'market_counter'}
function tickDoor(d,players){
 const ts=door.map(p=>typeAt(d,p));if(ts.some(t=>t===null))return;const closed=NS+'shop_door';
 if(ts.some(t=>t!==closed&&t!=='minecraft:air')){gateMark('conflict');return}
 const near=players.some(p=>dist(p.location,doorCenter)<=3.0);
 // Never close on a player/actor; retain open until every body leaves the threshold.
 let occupied=false;try{occupied=d.getEntities({location:doorCenter,maxDistance:3}).some(e=>{const p=e.location;return p.x>=-2.6&&p.x<=-1.4&&p.z>=-20.5&&p.z<=-18.5&&p.y<73&&p.y+1.9>71})}catch{return}
 const wanted=near||occupied?'minecraft:air':closed;
 try{for(const [i,q] of door.entries())if(ts[i]!==wanted){const b=d.getBlock(q);if(!b||b.typeId!==ts[i]){gateMark('conflict');return}b.setType(wanted)}if(door.every(q=>typeAt(d,q)===wanted))gateMark(wanted===closed?'closed':'open');else gateMark('uncertain')}catch{gateMark('fault')}
}
function scan(d,players,now){
 const s=read();if(!s){actor=null;mark('corrupt');return}
 const es=d.getEntities({type:TYPE}),exact=es.filter(e=>known(e,s));
 if(exact.length>1||es.length!==exact.length){actor=null;mark('identity_conflict');return}
 if(exact.length===1){
  if(s.phase==='pending'){if(!save({...s,phase:'alive'})){mark('uncertain');return}}
  else if(s.phase!=='alive'){mark('identity_conflict');actor=null;return}
  actor=exact[0];actor.nameTag='リコ｜商店';mark('alive');return
 }
 actor=null;if(s.phase==='alive'||s.phase==='pending'){mark('unobserved');return}
 if(s.phase==='cooldown'&&Date.now()<s.due)return;
 if(!players.some(p=>dist(p.location,DESK)<25)||!bodyClear(d,DESK)||d.getEntities({location:DESK,maxDistance:.9}).length)return;
 const pending={v:1,gen:s.gen+(s.phase==='cooldown'?1:0),phase:'pending',due:0};if(!save(pending))return;
 try{const e=d.spawnEntity(TYPE,DESK);e.addTag(tag(pending));e.nameTag='リコ｜商店';if(!known(e,pending)||!save({...pending,phase:'alive'}))throw Error('identity');actor=e;mark('alive')}catch{mark('spawn_uncertain')}
}
const waypoints=[DESK,point(-6,-19),point(-7,-19),point(-8,-19),point(-9,-19),STOCK,REST];
function path(d,from,to){
 // Walk the measured unobstructed interior graph. No teleport or shared resident route.
 const pts=[...waypoints],s=pts.findIndex(p=>horizontal(p,to)<.1),start=pts.map((p,i)=>({p,i})).filter(x=>clearLine(d,from,x.p)).sort((a,b)=>horizontal(a.p,from)-horizontal(b.p,from))[0];
 if(!start||s<0)return [];const q=[start.i],prev=new Map([[start.i,null]]);
 while(q.length){const i=q.shift();if(i===s){const out=[];for(let k=i;k!==null;k=prev.get(k))out.unshift(pts[k]);return out}for(let j=0;j<pts.length;j++)if(!prev.has(j)&&clearLine(d,pts[i],pts[j])){prev.set(j,i);q.push(j)}}
 return [];
}
function sync(e,key,value){try{if(e.getProperty(NS+key)!==value)e.setProperty(NS+key,value)}catch{}}
function face(e,p){try{const a=e.location;e.setRotation({x:0,y:Math.atan2(a.x-p.x,p.z-a.z)*180/Math.PI})}catch{}}
function loop(){
 const d=dim(),now=system.currentTick,ps=world.getAllPlayers().filter(isPlayer),near=ps.filter(p=>dist(p.location,DESK)<=28);
 if(!near.length){if(actor)stopMotion(actor);actor=null;route=[];return}
 if(!shopLive())return;
 if(now-doorAt>=10){doorAt=now;tickDoor(d,near)}
 if(now-scanAt>=40||!pos(actor)){if(now-scanAt>=20){scanAt=now;scan(d,near,now)}}
 const e=actor,a=pos(e);if(!a||!known(e))return;
 const customer=near.find(p=>dist(p.location,doorCenter)<7||dist(p.location,DESK)<6);
 const day=world.getTimeOfDay(),night=day>=13000&&day<=23000;
 const desired=customer||now<greetUntil?'desk':night?'rest':Math.floor(now/240)%2?'stock':'desk';
 const dest=desired==='desk'?DESK:desired==='stock'?STOCK:REST;
 if(mode!==desired){mode=desired;route=[];lastJob=-100}
 sync(e,'talking',now<greetUntil);sync(e,'working',desired==='stock'&&horizontal(a,dest)<.35);
 if(horizontal(a,dest)<.25){stopMotion(e);if(customer&&desired==='desk')face(e,customer.location);else if(desired==='desk')face(e,point(-4,-20));return}
 if(!route.length){if(now-lastJob<20)return;lastJob=now;route=path(d,a,dest)}
 if(!route.length){stopMotion(e);return}
 if(horizontal(a,route[0])<.22)route.shift();
 if(route.length&&!nextMotion(e,d,route[0]).ok){route=[];stopMotion(e)}
}
export function merchantTap(p,e){
 try{
  if(e?.typeId!==TYPE)return false;
  if(!isPlayer(p)||!known(e)||!shopLive()||dist(p.location,e.location)>4.3||!canSee(dim(),p.location,e.location)){console.log('[lanternmap] merchant interaction unavailable');return false}
  const now=system.currentTick;if((taps.get(p.id)??-100)+12>now)return true;taps.set(p.id,now);
  system.run(()=>{try{if(!known(e)||!shopLive())return;greetUntil=system.currentTick+80;face(e,p.location);
   if(!tradeAtCounter(p)){sendReadable(p,'リコ：どうぞ受付までお越しください。');return}
   if(openWestShop(p)){forms++;console.log('[lanternmap] merchant shop opened')}
  }catch(err){console.warn('[lanternmap] merchant shop open fault '+String(err).slice(0,100))}});return true
 }catch(err){console.warn('[lanternmap] merchant interaction fault '+String(err).slice(0,100));return false}
}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(known(ev.hurtEntity)&&ev.damageSource?.damagingEntity?.typeId==='minecraft:player'){ev.cancel=true;if(ev.damageSource.cause==='entityAttack')merchantTap(ev.damageSource.damagingEntity,ev.hurtEntity)}})}catch{}
try{world.afterEvents.entityHitEntity.subscribe(ev=>merchantTap(ev.damagingEntity,ev.hitEntity))}catch{}
try{world.afterEvents.playerSwingStart.subscribe(ev=>{try{const p=ev.player,e=p.getEntitiesFromViewDirection({maxDistance:4})?.[0]?.entity;if(e?.typeId===TYPE)merchantTap(p,e)}catch{}})}catch{}
try{world.afterEvents.entityDie.subscribe(ev=>{const s=read();if(s?.phase==='alive'&&known(ev.deadEntity,s)&&save({...s,phase:'cooldown',due:Date.now()+60000})){actor=null;mark('dead')}})}catch{}
system.runInterval(()=>{try{loop();if(system.currentTick%200===0){const ids=new Set(world.getAllPlayers().map(p=>p.id));for(const k of taps.keys())if(!ids.has(k))taps.delete(k)}}catch{}},2)
export function merchantStatus(){return {record:read(),health,mode,door:doorHealth,actor:pos(actor),forms}}
