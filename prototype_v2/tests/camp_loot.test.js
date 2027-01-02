import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {armorKind} from '../behavior_pack/scripts/bag_ui_rules.js';
import {bagCategory} from '../behavior_pack/scripts/bag_rules.js';
import {BAG_LABELS,BAG_ICONS} from '../behavior_pack/scripts/bag_labels.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const id='lanternmap:watcher_leggings';
test('watcher loot is one native common material and independent single 15 percent gear roll',()=>{
 const c=read('behavior_pack/entities/camp_watcher.json')['minecraft:entity'].components;
 assert.equal(c['minecraft:loot'].table,'loot_tables/entities/camp_watcher.json');
 const j=read('behavior_pack/'+c['minecraft:loot'].table);assert.equal(j.pools.length,2);
 assert.deepEqual(j.pools[0],{rolls:1,entries:[{type:'item',name:'lanternmap:material_resin',weight:1}]});
 assert.deepEqual(j.pools[1],{rolls:1,conditions:[{condition:'random_chance',chance:.15}],entries:[{type:'item',name:id,weight:1}]});
 const dir=new URL('../behavior_pack/recipes/',import.meta.url);for(const f of readdirSync(dir).filter(n=>n.endsWith('.json')))assert.ok(!JSON.stringify(JSON.parse(readFileSync(new URL(f,dir)))).includes(id));
});
test('rare gear is real native leg armor, localized and displayed in bag',()=>{
 const c=read('behavior_pack/items/watcher_leggings.json')['minecraft:item'].components;
 assert.deepEqual(c['minecraft:wearable'],{slot:'slot.armor.legs',protection:2});assert.equal(c['minecraft:durability'].max_durability,88);
 assert.equal(armorKind(id),'Legs');assert.equal(bagCategory(id),'combat');assert.ok(BAG_LABELS[id].length>0&&!BAG_LABELS[id].includes('\\u'));
 const a=read('resource_pack/attachables/watcher_leggings.json')['minecraft:attachable'].description;
 assert.equal(a.identifier,id);assert.equal(a.geometry.default,'geometry.humanoid.armor.leggings');
 for(const p of [BAG_ICONS[id],a.textures.default])assert.ok(existsSync(new URL('../resource_pack/'+p+'.png',import.meta.url)));
});
