import test from 'node:test';
import assert from 'node:assert/strict';
import {armorKind,gearCandidates,BAG_STYLE_PREF,bagRich,setBagRich,bagHeading,bagCategoryLabel,BAG_ICONS_UI} from '../behavior_pack/scripts/bag_ui_rules.js';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
test('only known wearable identifiers and unlocked individual stacks are equipment candidates',()=>{
 assert.equal(armorKind('lanternmap:valley_boots'),'Feet');
 assert.equal(armorKind('minecraft:diamond_helmet'),'Head');
 assert.equal(armorKind('minecraft:elytra'),'Chest');
 assert.equal(armorKind('minecraft:iron_leggings'),'Legs');
 assert.equal(armorKind('other:fake_boots'),null);
 const row=(slot,typeId,amount=1,lockMode='none')=>({slot,item:{typeId,amount,lockMode}});
 assert.deepEqual(gearCandidates([row(1,'lanternmap:valley_boots'),row(2,'minecraft:iron_boots',1,'slot'),row(3,'other:fake_boots'),row(4,'minecraft:iron_helmet'),row(5,'minecraft:iron_boots',2)],'Feet').map(x=>x.slot),[1]);
});
test('bag style is per-player opt-in, marker only on intended headings',()=>{
 const p=()=>{const d=new Map();return {getDynamicProperty:k=>d.get(k),setDynamicProperty:(k,v)=>d.set(k,v)}},a=p(),b=p();
 assert.equal(bagRich(a),false);assert.equal(setBagRich(a,true),true);assert.equal(a.getDynamicProperty(BAG_STYLE_PREF),true);assert.equal(bagRich(b),false);
 assert.equal(bagHeading('旅のバッグ',bagRich(a)),'旅のバッグ [M]');assert.equal(bagHeading('装備',bagRich(a)),'装備 [M]');assert.equal(bagHeading('商店',true),'商店');
 assert.equal(setBagRich(a,false),true);assert.equal(bagHeading('旅のバッグ',bagRich(a)),'旅のバッグ');
});
test('original category icons and narrowly scoped header exist; native form button factory untouched',()=>{
 for(const path of Object.values(BAG_ICONS_UI))assert.ok(existsSync(new URL('../resource_pack/'+path+'.png',import.meta.url)));
 const j=JSON.parse(readFileSync(new URL('../resource_pack/ui/server_form.json',import.meta.url)));
 assert.deepEqual(Object.keys(j).sort(),['long_form_scrolling_content','memoria_optional_bag_header','namespace']);
 const m=j.long_form_scrolling_content.modifications;assert.equal(m.length,1);assert.equal(m[0].operation,'insert_front');
 assert.ok(j.memoria_optional_bag_header.bindings[1].source_property_name.includes('旅のバッグ [M]'));
 assert.ok(j.memoria_optional_bag_header.bindings[1].source_property_name.includes('装備 [M]'));
});

test('bag category label marks empty categories explicitly',()=>{
 assert.equal(bagCategoryLabel('武器・道具',0),'武器・道具  （なし）');
 assert.equal(bagCategoryLabel('素材・ブロック',3),'素材・ブロック  3');
});

// Inventory equipment candidates must not silently omit newer custom armor.
test('all real custom wearable armor definitions are in exact bag slot index',()=>{
 const dir=new URL('../behavior_pack/items/',import.meta.url);
 const slots={'slot.armor.head':'Head','slot.armor.chest':'Chest','slot.armor.legs':'Legs','slot.armor.feet':'Feet'};
 const found=[];for(const f of readdirSync(dir).filter(n=>n.endsWith('.json'))){
  const j=JSON.parse(readFileSync(new URL(f,dir)))['minecraft:item'];const s=slots[j.components?.['minecraft:wearable']?.slot];if(!s)continue;
  const id=j.description.identifier;found.push(id);assert.equal(armorKind(id),s,id);assert.deepEqual(gearCandidates([{slot:12,item:{typeId:id,amount:1}}],s).map(r=>r.slot),[12],id);
 }assert.ok(found.length>=3);
});
