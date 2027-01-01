import test from 'node:test';
import assert from 'node:assert/strict';
import {grantMenuItem,MENU_ITEM,MENU_GRANT,menuController,menuChatCommand,hasMenuSelected,installSystemMenu} from '../behavior_pack/scripts/system_menu.js';
import {captureSummon,offerSummon} from '../behavior_pack/scripts/summon_ledger.js';
function fixture(guideStatus=()=>null){
 const dp=new Map([['lanternmap:initialized_v2',true]]),pd=new Map(),inv=[];
 const world={getDynamicProperty:k=>dp.get(k),setDynamicProperty:(k,v)=>dp.set(k,v),getAllPlayers:()=>players};
 const dim={id:'minecraft:overworld',getBlock:()=>({typeId:'minecraft:air'})};
 const player=(name,x)=>{const props=new Map(),slots=Array(36).fill(undefined);return {id:name,name,dimension:dim,location:{x,y:71,z:0},getGameMode:()=> 'adventure',selectedSlotIndex:0,
    getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),sendMessage:()=>{},slots,
    getComponent:()=>({container:{size:slots.length,getItem:i=>slots[i],setItem:(i,v)=>{slots[i]=v}}})}};
 const p=player('A',0),q=player('B',2),players=[p,q];
 const events=[],commands=[],seen=[],formSteps=[];
 class Form {title(v){this.t=v;return this}body(v){this.b=v;return this}button(v){(this.rows??=[]).push(v);return this}async show(){seen.push(this);const sel=formSteps.shift();if(typeof sel==='function')return sel(this);return sel===undefined?{canceled:true}:{canceled:false,selection:sel}}}
 const system={currentTick:0,runTimeout:f=>queueMicrotask(f),run:f=>queueMicrotask(f),runInterval:f=>events.push(f)};
 const openForms=new Set(),c=menuController({world,system,ActionFormData:Form,openForms,guideStatus,dispatch:(p,m)=>commands.push([p.id,m])});
 return {world,p,q,players,seen,commands,formSteps,c,openForms,system,Form,events};
}
const stack=id=>({typeId:id,amount:1});
const finish=async f=>{for(let i=0;i<100&&f.openForms.size;i++)await new Promise(r=>setImmediate(r));assert.equal(f.openForms.size,0)};
test('grant uses empty slot, never overwrites; persisted marker prevents repeated grant',()=>{
 const {p}=fixture();
 p.slots[0]=stack('lanternmap:beam');assert.equal(grantMenuItem(p,stack),'granted_hotbar');
 assert.equal(p.slots[0].typeId,'lanternmap:beam');assert.equal(p.slots[1].typeId,MENU_ITEM);
 assert.equal(p.slots[1].keepOnDeath,true);assert.equal(p.slots[1].lockMode,'inventory');
 assert.equal(p.getDynamicProperty(MENU_GRANT),'issued');assert.equal(grantMenuItem(p,stack),'present');
 p.slots[1]=undefined;assert.equal(grantMenuItem(p,stack),'missing_after_grant');
 assert.equal(p.slots.filter(Boolean).length,1);
});
test('full inventory is unchanged; next empty slot is granted without duplicate',()=>{
 const {p}=fixture();p.slots.fill(stack('lanternmap:beam'));assert.equal(grantMenuItem(p,stack),'full');
 assert.equal(p.getDynamicProperty(MENU_GRANT),undefined);p.slots[30]=undefined;
 assert.equal(grantMenuItem(p,stack),'granted_inventory');assert.equal(p.slots[30].typeId,MENU_ITEM);
});
test('ambiguous pending write does not retry',()=>{
 const {p}=fixture();p.setDynamicProperty(MENU_GRANT,'pending');
 assert.equal(grantMenuItem(p,stack),'missing_after_grant');assert.equal(p.slots.filter(Boolean).length,0);
});
test('system item and fallback command are exact, not ordinary chat',()=>{
 const {p}=fixture();assert.equal(menuChatCommand('メニュー'),true);assert.equal(menuChatCommand('メニューって？'),false);
 assert.equal(hasMenuSelected(p),false);p.slots[0]=stack(MENU_ITEM);assert.equal(hasMenuSelected(p),true);
});
test('story menu shows actual start objective, maps action without requiring input',async()=>{
 const f=fixture();f.formSteps.push(0,0);assert.equal(f.c.open(f.p),true);assert.equal(f.c.open(f.p),false);
 await finish(f);
 assert.deepEqual(f.commands,[['A','物語:調べる']]);assert.match(f.seen[1].b,/荷運び拠点/);
});
test('navigation back and cancellation never executes a command',async()=>{
 const f=fixture();f.formSteps.push(0,1,2,0,undefined);f.c.open(f.p);await finish(f);
 assert.equal(f.commands.length,0);assert.deepEqual(f.seen.map(v=>v.t),['旅の手帳','物語・目標','旅の手帳','その他の機能','召喚獣']);
});
test('forms are independent for two authenticated players',async()=>{
 const f=fixture();f.formSteps.push(undefined,undefined);assert.equal(f.c.open(f.p),true);assert.equal(f.c.open(f.q),true);await finish(f);
 assert.equal(f.seen.length,2);assert.equal(f.commands.length,0);
});
test('facility menu dispatches real inspection request',async()=>{
 const f=fixture();f.formSteps.push(2,1,3);f.c.open(f.p);await finish(f);assert.deepEqual(f.commands,[['A','施設:点検弁']]);
});
test('select own creature by stable ID and confirm summons',async()=>{
 const f=fixture(),r=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});
 assert.equal(r.ok,true);f.formSteps.push(2,0,0,0,0);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.commands,[['A','召喚獣:召喚 '+r.creature.id]]);
});
test('trade selects nearby partner, two stable IDs and explicit confirmation',async()=>{
 const f=fixture();
 const a=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});
 const b=captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 assert.ok(a.ok&&b.ok);f.formSteps.push(2,0,5,0,0,0,0,0);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.commands,[['A','召喚獣:交換 | B | '+a.creature.id+' | '+b.creature.id]]);
 assert.match(f.seen.at(-1).b,/相手が承諾/);
});
test('cancel trade confirmation does not dispatch',async()=>{
 const f=fixture();captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 f.formSteps.push(2,0,5,0,0,0,0,1);f.c.open(f.p);await finish(f);assert.equal(f.commands.length,0);
});
test('disconnected player cannot dispatch a stale form selection',async()=>{
 const f=fixture();f.formSteps.push(form=>{f.players.shift();return {selection:0,canceled:false}});f.c.open(f.p);await finish(f);assert.equal(f.commands.length,0)
});
test('accept received trade requires confirmation on correct offer ID',async()=>{
 const f=fixture(),a=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'}),b=captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 const r=offerSummon(f.world,f.q,f.p,b.creature.id,a.creature.id);assert.ok(r.ok);
 f.formSteps.push(2,0,5,1,0,0);f.c.open(f.p);await finish(f);assert.deepEqual(f.commands,[['A','召喚獣:承諾 '+r.offer.id]]);
});
test('buying hint is confirmed; cancel does not spend',async()=>{
 const f=fixture();f.formSteps.push(2,2,1,1);f.c.open(f.p);await finish(f);assert.equal(f.commands.length,0)
});
test('native registration handles exact menu item; repeated use queues one session',async()=>{
 const f=fixture();const subs={};function event(k){return {subscribe:fn=>subs[k]=fn}};
 f.world.afterEvents={itemUse:event('use'),playerSpawn:event('join')};f.system.beforeEvents={startup:event('startup')};
 const components={};installSystemMenu({world:f.world,system:f.system,ActionFormData:f.Form,ItemStack:class{constructor(id){this.typeId=id}},openForms:f.openForms,dispatch:(p,m)=>f.commands.push([p.id,m])});
 subs.startup({itemComponentRegistry:{registerCustomComponent:(id,handlers)=>components[id]=handlers}});
 assert.equal(typeof components['lanternmap:open_journal'].onUse,'function');
 subs.use({source:f.p,itemStack:stack('other')});subs.use({source:f.p,itemStack:stack(MENU_ITEM)});components['lanternmap:open_journal'].onUse({source:f.p});
 await new Promise(r=>setImmediate(r));assert.equal(f.seen.length,1);
 f.events[0]();assert.equal(f.p.slots[0].typeId,MENU_ITEM);f.events[0]();assert.equal(f.p.slots.filter(Boolean).length,1);
});

test('active guide controls capture the exact guide identity; other players see no guide controls',async()=>{
 const f=fixture(p=>p.id==='A'?{id:'guide-123',npc:'ミツ',place:'保守記録',waiting:true}:null);
 f.formSteps.push(3,2);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.commands,[['A','案内操作:guide-123:cancel']]);assert.match(f.seen[1].b,/待機中/);
 f.formSteps.push(undefined);f.c.open(f.q);await finish(f);
 assert.ok(!f.seen.at(-1).rows.includes('案内・同行を管理'));
});

test('first journal has only three purpose-based entries; other functions remain reachable',async()=>{
 const f=fixture();f.formSteps.push(2,undefined);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.seen[0].rows,['次にすること','近くを探索','その他の機能','閉じる']);
 assert.ok(f.seen[1].rows.includes('召喚獣'));assert.ok(f.seen[1].rows.includes('街と施設'));assert.equal(f.commands.length,0);
});
test('journey is the first page instead of unrelated optional trial, and a direct action dispatches only actual handler',async()=>{
 const f=fixture(),c=menuController({world:f.world,system:f.system,ActionFormData:f.Form,openForms:f.openForms,trialSummary:()=> '任意の試練',journey:p=>({id:'label',title:'荷札',detail:'荷台で調べる',text:'あなたは旅の地図師。次の目的：荷札',command:'物語:調べる'}),dispatch:(p,m)=>f.commands.push([p.id,m])});
 f.formSteps.push(0,0);c.open(f.p);await finish(f);
 assert.match(f.seen[0].b,/旅の地図師/);assert.equal(f.seen[0].rows[0],'次にすること');
 assert.deepEqual(f.commands,[['A','物語:調べる']]);
});
test("expedition journal controls are labeled for following and do not resume a returning resident",async()=>{
 const f=fixture(p=>p.id==="A"?{id:"guide-exp",npc:"ナギ",place:"街道の休憩所",waiting:true,expedition:true}:null);
 f.formSteps.push(3,2);f.c.open(f.p);await finish(f);
 assert.equal(f.seen[1].t,"冒険同行");assert.deepEqual(f.commands,[["A","案内操作:guide-exp:cancel"]]);
 const r=fixture(p=>p.id==="A"?{id:"guide-exp",npc:"ナギ",place:"帰還中",expedition:true,returning:true}:null);
 r.formSteps.push(3,undefined);r.c.open(r.p);await finish(r);assert.equal(r.seen[1].rows.length,1);assert.equal(r.commands.length,0);
});
