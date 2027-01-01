import test from 'node:test';import assert from 'node:assert/strict';
import {healthTag,updateHealthTag} from '../behavior_pack/scripts/entity_health_tag.js';
test('name retains base, actual HP bar follows ratio and invalid values do not claim health',()=>{
 assert.equal(healthTag('Name Lv3',20,20),'Name Lv3\n§a||||||||||§8§r');
 assert.equal(healthTag('Boss',12,32),'Boss\n§e||||§8||||||§r');
 assert.equal(healthTag('Boss',1,32),'Boss\n§c|§8|||||||||§r');assert.equal(healthTag('Boss',undefined,32),'Boss');
 let hp=20,tag='old',writes=0;const e={isValid:true,getComponent:()=>({currentValue:hp,effectiveMax:20}),get nameTag(){return tag},set nameTag(v){tag=v;writes++}};
 assert(updateHealthTag(e,'Name'));assert(updateHealthTag(e,'Name'));assert.equal(writes,1);hp=10;assert(updateHealthTag(e,'Name'));assert.equal(writes,2);
});
