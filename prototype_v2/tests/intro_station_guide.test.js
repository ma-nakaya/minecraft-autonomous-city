import test from 'node:test';import assert from 'node:assert/strict';
import {introGuide,finalIntroShot,finalRotation,FIRST_SWITCH,FIRST_TAG} from '../behavior_pack/scripts/intro_rules.js';
import {stationGoal} from '../behavior_pack/scripts/opening_station_rules.js';
test('shared lamp already on guides a newcomer to inspect it, not turn it off',()=>{
 const s={phase:'new'},off={on:false,power:0,lamp:'minecraft:redstone_lamp'},on={on:true,power:15,lamp:'minecraft:lit_redstone_lamp'};
 assert.equal(stationGoal(s,off),'light');assert.equal(stationGoal(s,on),'inspect');
 assert.deepEqual(introGuide(stationGoal(s,on)).target,FIRST_TAG);assert.ok(introGuide('inspect').action.includes('荷札'));assert.deepEqual(introGuide('light').target,FIRST_SWITCH);
 const p={x:2,y:71,z:13.5};assert.deepEqual(finalIntroShot(p,'inspect').target,FIRST_TAG);assert.notEqual(finalRotation(p,'inspect').x,finalRotation(p,'light').x);assert.equal(finalIntroShot(p,'inspect').subtitle,'光の下の札をしらべよう');
});
test('unknown signal avoids claiming the switch must be used; reported player goes to Nagi',()=>{
 assert.equal(stationGoal({phase:'new'},null),null);assert.ok(!introGuide(null).action.includes('スイッチ'));assert.ok(introGuide('report').action.includes('ナギ'));
});

import fs from 'node:fs';
test('onboarding uses the actual Japanese item and physical workbench names, direct capture tap',()=>{
 const root=new URL('../',import.meta.url);const lang=fs.readFileSync(new URL('resource_pack/texts/ja_JP.lang',root),'utf8');const guide=fs.readFileSync(new URL('behavior_pack/scripts/novice_companion.js',root),'utf8');
 assert.ok(lang.includes('item.lanternmap:binding_whistle.name=召喚の笛'));assert.ok(lang.includes('tile.lanternmap:field_bench.name=旅人の作業台'));
 assert.ok(guide.includes('旅人の作業台')&&guide.includes('召喚の笛')&&guide.includes('直接タップ'));assert.ok(!guide.includes('結び笛'));
});

import {starterMeteCaptureAllowed} from '../behavior_pack/scripts/summon_catalog.js';
test('starter direct wild capture is not repeated after a Mete is owned; other contracts and identities remain unaffected',()=>{
 assert.equal(starterMeteCaptureAllowed({ok:true,creatures:[]}),true);
 assert.equal(starterMeteCaptureAllowed({ok:true,creatures:[{species:'mete',id:'s1'}]}),false);
 assert.equal(starterMeteCaptureAllowed({ok:true,creatures:[{species:'kokuashi',id:'s2'}]}),true);
 assert.equal(starterMeteCaptureAllowed({ok:false,creatures:[]}),false);
});
