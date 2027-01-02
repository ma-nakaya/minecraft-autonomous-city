import test from 'node:test';
import assert from 'node:assert/strict';
import {grantMenuItem,MENU_ITEM,MENU_GRANT,menuController,menuChatCommand,hasMenuSelected,installSystemMenu} from '../behavior_pack/scripts/system_menu.js';
import {captureSummon,offerSummon,setActiveSummon,recordSummonActivity} from '../behavior_pack/scripts/summon_ledger.js';
function fixture(guideStatus=()=>null,tradeAccess=p=>p.atCounter!==false){
 const dp=new Map([['lanternmap:initialized_v2',true]]),pd=new Map(),inv=[];
 const world={getDynamicProperty:k=>dp.get(k),setDynamicProperty:(k,v)=>dp.set(k,v),getAllPlayers:()=>players};
 const dim={id:'minecraft:overworld',getBlock:()=>({typeId:'minecraft:air'})};
 const player=(name,x)=>{const props=new Map(),slots=Array(36).fill(undefined);return {id:name,name,dimension:dim,location:{x,y:71,z:0},getGameMode:()=> 'adventure',selectedSlotIndex:0,
    getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),sendMessage:()=>{},slots,
    getComponent:()=>({container:{size:slots.length,getItem:i=>slots[i],setItem:(i,v)=>{slots[i]=v}}})}};
 const p=player('A',0),q=player('B',2),players=[p,q];
 const events=[],commands=[],seen=[],formSteps=[];
 class Form {title(v){this.t=v;return this}body(v){this.b=v;return this}button(v,icon){(this.rows??=[]).push(v);(this.icons??=[]).push(icon??null);return this}async show(){seen.push(this);const sel=formSteps.shift();if(typeof sel==='function')return sel(this);return sel===undefined?{canceled:true}:{canceled:false,selection:sel}}}
 const system={currentTick:0,runTimeout:f=>queueMicrotask(f),run:f=>queueMicrotask(f),runInterval:f=>events.push(f)};
 const openForms=new Set(),c=menuController({world,system,ActionFormData:Form,openForms,guideStatus,tradeAccess,dispatch:(p,m)=>commands.push([p.id,m])});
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
test('story menu shows actual objective, without executing a journal action',async()=>{
 const f=fixture();f.formSteps.push(0,undefined);assert.equal(f.c.open(f.p),true);assert.equal(f.c.open(f.p),false);
 await finish(f);assert.deepEqual(f.commands,[]);assert.match(f.seen[1].b,/荷/);
 assert.equal(f.seen[1].t,'本編の目的');
});
test('navigation back and cancellation never executes a command',async()=>{
 const f=fixture();f.formSteps.push(0,2,2,0,undefined);f.c.open(f.p);await finish(f);
 assert.equal(f.commands.length,0);assert.deepEqual(f.seen.map(v=>v.t),['旅の手帳','本編の目的','旅の手帳','世界・仲間・記録','召喚獣']);
});
test('forms are independent for two authenticated players',async()=>{
 const f=fixture();f.formSteps.push(undefined,undefined);assert.equal(f.c.open(f.p),true);assert.equal(f.c.open(f.q),true);await finish(f);
 assert.equal(f.seen.length,2);assert.equal(f.commands.length,0);
});
test('facility journal describes physical inspections but no remote facility request',async()=>{
 const f=fixture();f.formSteps.push(2,1,undefined);f.c.open(f.p);await finish(f);
 assert.equal(f.seen[2].t,'街と施設');assert.ok(!f.seen[2].rows.some(v=>v.includes('倉庫を調べる')));assert.deepEqual(f.commands,[]);
});
test('whistle menu selects own creature by stable ID and confirms summons',async()=>{
 const f=fixture(),r=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});
 assert.equal(r.ok,true);f.p.slots[0]=stack("lanternmap:binding_whistle");f.formSteps.push(0,0);f.c.open(f.p,'summon_controls');await finish(f);
 assert.deepEqual(f.commands,[['A','召喚獣:召喚 '+r.creature.id]]);
});
test('trade selects nearby partner, two stable IDs and explicit confirmation',async()=>{
 const f=fixture();
 const a=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});
 const b=captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 assert.ok(a.ok&&b.ok);f.formSteps.push(0,0,0,0,0);f.c.open(f.p,'trade');await finish(f);
 assert.deepEqual(f.commands,[['A','召喚獣:交換 | B | '+a.creature.id+' | '+b.creature.id]]);
 assert.match(f.seen.at(-1).b,/相手が承諾/);
});
test('cancel trade confirmation does not dispatch',async()=>{
 const f=fixture();captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 f.formSteps.push(0,0,0,0,1);f.c.open(f.p,'trade');await finish(f);assert.equal(f.commands.length,0);
});
test('disconnected player cannot dispatch a stale form selection',async()=>{
 const f=fixture();f.formSteps.push(form=>{f.players.shift();return {selection:0,canceled:false}});f.c.open(f.p);await finish(f);assert.equal(f.commands.length,0)
});
test('accept received trade requires confirmation on correct offer ID',async()=>{
 const f=fixture(),a=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'}),b=captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 const r=offerSummon(f.world,f.q,f.p,b.creature.id,a.creature.id);assert.ok(r.ok);
 f.formSteps.push(1,0,0);f.c.open(f.p,'trade');await finish(f);assert.deepEqual(f.commands,[['A','召喚獣:承諾 '+r.offer.id]]);
});
test('journal treasure information cannot purchase a hint remotely',async()=>{
 const f=fixture();f.formSteps.push(2,2,undefined);f.c.open(f.p);await finish(f);
 assert.match(f.seen[2].b,/現地の箱/);assert.ok(!f.seen[2].rows.some(v=>v.includes('購入')));assert.equal(f.commands.length,0);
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

test('journal guide status is read-only and per-player',async()=>{
 const f=fixture(p=>p.id==='A'?{id:'guide-123',npc:'ミツ',place:'保守記録',waiting:true}:null);
 f.formSteps.push(3,undefined);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.commands,[]);assert.match(f.seen[1].b,/待機中/);assert.equal(f.seen[1].rows.length,1);
 f.formSteps.push(undefined);f.c.open(f.q);await finish(f);
 assert.ok(!f.seen.at(-1).rows.includes('案内・同行の状況'));
});

test('first journal has only three purpose-based entries; other functions remain reachable',async()=>{
 const f=fixture();f.formSteps.push(2,undefined);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.seen[0].rows,['次にすること','探索の記録','世界・仲間・記録','閉じる']);
 assert.ok(f.seen[1].rows.includes('召喚獣'));assert.ok(f.seen[1].rows.includes('街と施設'));assert.equal(f.commands.length,0);
});
test('journey is the first page and gives the real objective without remote execution',async()=>{
 const f=fixture(),c=menuController({world:f.world,system:f.system,ActionFormData:f.Form,openForms:f.openForms,trialSummary:()=> '任意の試練',journey:p=>({id:'label',title:'荷札',detail:'荷台で調べる',text:'あなたは旅の地図師。今の目的：荷札',command:'物語:調べる'}),dispatch:(p,m)=>f.commands.push([p.id,m])});
 f.formSteps.push(0,undefined);c.open(f.p);await finish(f);
 assert.match(f.seen[0].b,/旅の地図師/);assert.equal(f.seen[0].rows[0],'次にすること');assert.match(f.seen[1].b,/荷札/);
 assert.deepEqual(f.commands,[]);
});
test('expedition journal directs players to the resident without remote control',async()=>{
 const f=fixture(p=>p.id==="A"?{id:"guide-exp",npc:"ナギ",place:"街道の休憩所",waiting:true,expedition:true}:null);
 f.formSteps.push(3,undefined);f.c.open(f.p);await finish(f);
 assert.match(f.seen[1].b,/直接話しかけて/);assert.equal(f.seen[1].rows.length,1);assert.deepEqual(f.commands,[]);
});

test('trade cannot open away from the counter or continue after a move',async()=>{
 const f=fixture();f.p.atCounter=false;assert.equal(f.c.open(f.p,'trade'),false);
 f.p.atCounter=true;f.formSteps.push(form=>{f.p.atCounter=false;return {selection:0,canceled:false}});assert.equal(f.c.open(f.p,'trade'),true);await finish(f);assert.equal(f.commands.length,0);
});
test('trade partner leaving during confirmation prevents dispatch',async()=>{
 const f=fixture();captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:test-a',evidenceId:'ev:test-a'});captureSummon(f.world,f.q,{species:'mete',kind:'craft',wildId:'wild:test-b',evidenceId:'ev:test-b'});
 f.formSteps.push(0,0,0,0,form=>{f.q.atCounter=false;return {selection:0,canceled:false}});f.c.open(f.p,'trade');await finish(f);assert.equal(f.commands.length,0);assert.equal(f.seen.at(-1).t,'交換提案の確認');
});

test('forage ability is shown only for an actively summoned level 3 mete in whistle menu',async()=>{const f=fixture(),r=captureSummon(f.world,f.p,{species:'mete',kind:'craft',wildId:'wild:forage',evidenceId:'ev:forage'});assert.ok(r.ok);assert.ok(setActiveSummon(f.world,f.p,r.creature.id).ok);f.c.open(f.p,'summon_controls');await finish(f);assert.ok(!f.seen.at(-1).rows.some(x=>x.includes('落ち枝さがし')));for(let i=0;i<3;i++)assert.ok(recordSummonActivity(f.world,f.p,{creatureId:r.creature.id,evidenceId:'xp:forage:'+i,kind:'battle'}).ok);f.formSteps.push(v=>({canceled:false,selection:v.rows.findIndex(x=>x.includes('落ち枝さがし'))}));f.c.open(f.p,'summon_controls');await finish(f);assert.deepEqual(f.commands,[['A','召喚獣:採食探索']]);});

test('back rows point to the parent page, never duplicate, main rows all carry icons',async()=>{
 const f=fixture();
 const last=form=>({canceled:false,selection:form.rows.length-1});
 f.formSteps.push(2,0,last,undefined);
 f.c.open(f.p);await finish(f);
 assert.deepEqual(f.seen.map(v=>v.t),['旅の手帳','世界・仲間・記録','召喚獣','世界・仲間・記録']);
 assert.ok(f.seen[0].icons.every(Boolean));
 const summon=f.seen[2];
 assert.equal(summon.rows.at(-1),'← 世界・仲間・記録');
 assert.equal(summon.rows.filter(r=>r.startsWith('←')).length,1);
});
test('summon children return to summon, trade context keeps a single close row',async()=>{
 const f=fixture();
 const last=form=>({canceled:false,selection:form.rows.length-1});
 f.formSteps.push(2,0,0,last,1,last,undefined);
 f.c.open(f.p);await finish(f);
 const creatures=f.seen[3];
 assert.equal(creatures.t,'仲間の一覧');assert.equal(creatures.rows.at(-1),'← 召喚獣');assert.equal(creatures.rows.filter(r=>r.startsWith('←')).length,1);
 const capture=f.seen[5];
 assert.equal(capture.t,'捕獲と契約');assert.equal(capture.rows.at(-1),'← 召喚獣');assert.equal(capture.rows.filter(r=>r.startsWith('←')).length,1);
 const g=fixture();g.formSteps.push(undefined);g.c.open(g.p,'trade');await finish(g);
 assert.equal(g.seen[0].t,'交換');assert.equal(g.seen[0].rows.filter(r=>r==='閉じる').length,1);assert.ok(!g.seen[0].rows.some(r=>r.includes('メインメニュー')));
});

test('back follows the actual visit trail from shared journal pages',async()=>{
 const f=fixture(),last=form=>({canceled:false,selection:form.rows.length-1});
 // Story -> field (also reachable from explore) -> actual Story, not Explore.
 f.formSteps.push(0,0,last,last,2,2,last,undefined);f.c.open(f.p);await finish(f);
 assert.deepEqual(f.seen.map(v=>v.t),['旅の手帳','本編の目的','素材とクラフト','本編の目的','旅の手帳','世界・仲間・記録','探索と宝箱','世界・仲間・記録']);
 assert.equal(f.commands.length,0);
});
