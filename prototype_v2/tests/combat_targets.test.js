import test from "node:test";import assert from "node:assert/strict";
import {configureCombatTargets,combatants,currentCombatant,selectCombatant,hitCombatant,combatMetrics} from "../behavior_pack/scripts/combat_targets.js";
const d={id:"overworld"},pos=(x,z=0)=>({x,y:71,z}),entity=(id,x,type="lanternmap:mete")=>({id,typeId:type,dimension:d,location:pos(x),hp:12,isValid:true,getComponent(k){return k==="minecraft:health"?{currentValue:this.hp}:null},getGameMode(){return "survival"},hasTag:t=>t==="bond:s1",applyDamage(n){this.hp-=n;return true}});
test("only canonical living active summon and real owner are candidates; damage rechecks identity and reach",()=>{
 const p=entity("p",0,"minecraft:player"),q=entity("q",4,"minecraft:player"),e=entity("e",3),f=entity("f",2),wild=entity("wild",3.2,"lanternmap:rekkyu");
 let confirmed=true;
 configureCombatTargets({list:()=>[{e,p,c:{id:"s1"}},{e,p,c:{id:"s1"}},{e:f,p:q,c:{id:"s2"}}],confirm:t=>confirmed&&t.e===e&&t.cid==="s1"});
 const a=combatants(d,[p,q]);assert.deepEqual(a.map(t=>t.id),["p","q","e"]);const b=a.find(t=>t.kind==="summon");
 const opts={reach:2.2,inside:()=>true,sight:()=>true};
 assert.ok(hitCombatant("test",d,wild,b,3,opts));assert.equal(e.hp,9);assert.equal(p.hp,12);assert.equal(q.hp,12);
 confirmed=false;assert.equal(hitCombatant("test",d,wild,b,3,opts),false);
 confirmed=true;assert.equal(hitCombatant("test",d,wild,b,3,{...opts,sight:()=>false}),false);
 q.hp=0;e.location=pos(19);assert.equal(currentCombatant(b,d),false);
 assert.equal(combatMetrics().test.hitsSummon,1);assert.equal(combatMetrics().test.rejected,2);
 configureCombatTargets({list:()=>[],confirm:()=>false});
});
test("acquire, retain, remember and abandon are distinct; nearest unrelated actor does not steal lock",()=>{
 const p={id:"owner",pos:pos(5)},q={id:"summon",pos:pos(2)};let visible=true;
 const opts={acquire:6,retain:12,hear:1,memory:4000,sight:()=>visible};
 let v=selectCombatant([p,q],pos(0),null,1000,opts);assert.equal(v.target.id,"summon");
 q.pos=pos(9);p.pos=pos(1);v=selectCombatant([p,q],pos(0),v.lock,2000,opts);assert.equal(v.target.id,"summon");
 visible=false;q.pos=pos(10);p.pos=pos(5);v=selectCombatant([p,q],pos(0),v.lock,2500,opts);assert.equal(v.target,null);assert.deepEqual(v.goal,pos(9));
 v=selectCombatant([p,q],pos(0),v.lock,7000,opts);assert.equal(v.goal,null);
});

test('only observed actual zero health calls the lethal callback for a canonical summon',()=>{
 const p=entity('p2',0,'minecraft:player'),e=entity('e2',1),boss=entity('boss2',2,'lanternmap:abyss_glider');let death=0;let valid=true;
 configureCombatTargets({list:()=>[{e,p,c:{id:'s1'}}],confirm:()=>valid,onLethal:t=>{assert.equal(t.e,e);death++}});
 const t=combatants(d,[p]).find(x=>x.kind==='summon'),opts={reach:4,inside:()=>true,sight:()=>true};
 assert.equal(hitCombatant('lethal',d,boss,t,5,opts),true);assert.equal(death,0);
 valid=false;assert.equal(hitCombatant('lethal',d,boss,t,12,opts),false);assert.equal(death,0);
 valid=true;assert.equal(hitCombatant('lethal',d,boss,t,7,opts),true);assert.equal(e.hp,0);assert.equal(death,1);
 assert.equal(hitCombatant('lethal',d,boss,t,7,opts),false);assert.equal(death,1);
 configureCombatTargets({list:()=>[],confirm:()=>false});
});
