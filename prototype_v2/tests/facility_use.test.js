import test from 'node:test';import assert from 'node:assert/strict';
import {createInnRest,REST_KEY,REST_TICKS,REST_COOLDOWN_MS,restCooldown,artisanBench,restSeat} from '../behavior_pack/scripts/facility_use.js';
import {INN_WORKSHOP_PLAN as P,INN_WORKSHOP_EDITS as E,freshInnWorkshop,innWorkshopRecord,innWorkshopCellResult} from '../behavior_pack/scripts/inn_workshop_plan.js';
const stool={typeId:'lanternmap:home_stool',location:{x:-16,y:71,z:-5}};
function fixture(){
 let hp=10,t=1000,available=true,look=true,ready=true,kind='survival',messages=[],store=new Map();
 const c={get currentValue(){return hp},effectiveMax:20,setCurrentValue(v){hp=v}};
 const player={id:'a',name:'TestA',dimension:{id:'overworld'},location:{x:-14.5,y:71,z:-4.5},getGameMode:()=>kind,getComponent:()=>c,getDynamicProperty:k=>store.get(k),setDynamicProperty:(k,v)=>store.set(k,v),sendMessage:m=>messages.push(m)};
 const system={currentTick:0,runInterval:()=>{}},world={getAllPlayers:()=>available?[player]:[],getDynamicProperty:k=>store.get(k),setDynamicProperty:(k,v)=>store.set(k,v)};
 const rest=createInnRest({world,system,ready:()=>ready,now:()=>t,visible:()=>look,at:()=>stool.typeId});
 return {player,world,rest,system,store,messages,hp:()=>hp,setHp:v=>hp=v,setT:v=>t=v,leave:()=>available=false,look:v=>look=v,mode:v=>kind=v,ready:v=>ready=v};
}
test('inn rest requires actual seat and grants at most four HP after sustained rest, persistent cooldown',()=>{
 const f=fixture();assert(!restSeat({...stool,location:{x:0,y:71,z:0}}));assert(f.rest.request(f.player,stool));
 assert(f.rest.request(f.player,stool));assert.equal(f.rest.pending(),1);f.system.currentTick=REST_TICKS-1;f.rest.tick();assert.equal(f.hp(),10);
 f.system.currentTick++;f.rest.tick();assert.equal(f.hp(),14);assert.equal(restCooldown(f.world,f.player),1000+REST_COOLDOWN_MS);assert.equal(restCooldown(f.world,{name:'testa'}),1000+REST_COOLDOWN_MS);
 f.rest.request(f.player,stool);assert.equal(f.rest.pending(),0);f.setT(1001+REST_COOLDOWN_MS);f.rest.request(f.player,stool);assert.equal(f.rest.pending(),1);
});
test('movement, damage, disconnected player, creative mode, obstruction abort or deny without healing',()=>{
 for(const change of [f=>f.player.location.x+=1,f=>f.setHp(8),f=>f.leave(),f=>f.look(false),f=>f.mode('creative'),f=>f.ready(false)]){
  const f=fixture();f.rest.request(f.player,stool);change(f);f.system.currentTick=REST_TICKS;f.rest.tick();assert.equal(f.rest.pending(),0);assert(!f.store.has(REST_KEY));assert(f.hp()<=10);
 }
});
test('full health no cooldown, crafted bench native target',()=>{
 const f=fixture();f.setHp(20);assert(f.rest.request(f.player,stool));assert.equal(f.rest.pending(),0);assert(!f.store.has(REST_KEY));assert(artisanBench({typeId:'lanternmap:home_artisan_bench'}));
});
test('facility plan preserves three-wide entrance, original beds, rest seat and artisan bench; guarded interrupted writes',()=>{
 assert.equal(P.length,308);assert.equal(E.length,24);assert.equal(new Set(P.map(c=>[c.x,c.y,c.z].join(','))).size,P.length);
 for(const [x,z] of [[-16,-5],[-17,-12],[-17,-11],[8,-13],[8,-12],[17,-12]])assert(!E.some(c=>c.x===x&&c.z===z));
 for(const x of [-13,-12,-11,11,12,13])for(const z of [-4,-3,-2])assert(!E.some(c=>c.x===x&&c.z===z&&c.y===71));
 const s=freshInnWorkshop(),c=E[0];assert.equal(innWorkshopCellResult(s,c,c.before),'ok');assert.equal(innWorkshopCellResult(s,c,c.after),'conflict');assert.equal(innWorkshopCellResult({...s,phase:'build',pending:true},c,c.after),'ok');assert.equal(innWorkshopRecord(JSON.stringify({...s,digest:'bad'})),undefined);
});

