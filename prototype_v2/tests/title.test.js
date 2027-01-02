import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {INTRO_SHOTS} from '../behavior_pack/scripts/intro_rules.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bp=JSON.parse(read('behavior_pack/manifest.json')), rp=JSON.parse(read('resource_pack/manifest.json'));
const title='メモリア：失われた世界';
test('official title is short in cinematics and consistent in player-visible pack and docs',()=>{
 assert.equal(INTRO_SHOTS[0].title,'メモリア');assert.equal(INTRO_SHOTS[0].subtitle,'失われた世界');
 for(const m of [bp,rp]){assert.ok(m.header.name.startsWith(title));assert.deepEqual(m.header.version,bp.header.version);}
 assert.ok(read('README.md').startsWith('# '+title));assert.ok(read('behavior_pack/scripts/system_menu.js').includes(title));
 for(const f of ['main','opening','story_chapter','system_menu','intro_rules'])assert.ok(!read('behavior_pack/scripts/'+f+'.js').includes('灯のない地図'));
});
test('rename preserves the behavior and resource pack identities and dependency linkage',()=>{
 assert.equal(bp.header.uuid,'25166095-8dbd-49be-844b-6f4f73aa2ca2');
 assert.equal(rp.header.uuid,'7257849c-171c-49da-8d1a-8f40508c1cee');
 assert.deepEqual(bp.dependencies.find(d=>d.uuid===rp.header.uuid).version,rp.header.version);
 assert.ok(bp.modules.every(m=>m.version.join('.')===bp.header.version.join('.')));assert.ok(rp.modules.every(m=>m.version.join('.')===bp.header.version.join('.')));
});
