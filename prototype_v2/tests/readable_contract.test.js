import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readableText} from '../behavior_pack/scripts/display_ja.js';
import {READABLE_TERMS} from '../behavior_pack/scripts/readable_terms.js';
import {BAG_LABELS} from '../behavior_pack/scripts/bag_labels.js';
const lang=Object.fromEntries(readFileSync(new URL('../resource_pack/texts/ja_JP.lang',import.meta.url),'utf8').split(/\r?\n/).filter(s=>s.includes('=')).map(s=>[s.slice(0,s.indexOf('=')),s.slice(s.indexOf('=')+1)]));
test('canonical item names agree with the actual Japanese language file and old dialogue aliases',()=>{
 const examples=[['material_crystal','光晶','光る石'],['material_veilflower','カスミ花の花弁','カスミ花のはなびら'],['north_fiber','ミズカゲ草の繊維','ミズカゲ草のせんい'],['northwood_chart','北方の航路図','北のルート地図'],['lake_memory','水鏡の記録片','水鏡の記録のかけら'],['valley_boots','谷渡りの靴','谷わたりのくつ'],['lake_shell','湖の真珠貝','湖のしんじゅ貝']];
 for(const [id,old,wanted] of examples){assert.equal(lang['item.lanternmap:'+id+'.name'],wanted,id);assert.equal(BAG_LABELS['lanternmap:'+id],wanted,id);assert.equal(readableText(old),wanted,id);}
});
test('all generated item and tile names agree with bag index and no second translation changes them',()=>{
 for(const [key,value] of Object.entries(lang)){
  if(/^(item|tile)\.lanternmap:.*\.name$/.test(key)){const id=key.slice(key.indexOf('.')+1,-5);assert.equal(BAG_LABELS[id],value,id);assert.equal(readableText(value),value,id)}
  if(/^entity\.lanternmap:.*\.name$/.test(key))assert.equal(readableText(value),value,key);
 }
});
test('player-facing water and bag labels use plain words without changing identifiers or amounts',()=>{
 assert.equal(readableText('貯水槽の取水弁→排水弁、採取：花弁×1、防具強度 2'),'水タンクの水を入れるバルブ→水を出すバルブ、集めた：はなびら×1、防具のかたさ 2');
 assert.equal(readableText('lanternmap:material_crystal'),'lanternmap:material_crystal');
 for(const key of ['討伐証','討伐の証','倒した証','水返しの証','水路の証'])assert.equal(readableText(readableText(key)),readableText(key),key);
});
