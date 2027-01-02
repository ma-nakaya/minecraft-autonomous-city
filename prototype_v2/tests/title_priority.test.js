import test from 'node:test';
import assert from 'node:assert/strict';
import {titleTicks,leaseUntil,activeStoryTitle} from '../behavior_pack/scripts/title_priority_rules.js';
import {readFileSync} from 'node:fs';
test('story title leases are individual and retain all fade, hold and fade-out ticks',()=>{
 const l=new Map(),a={id:'a'},b={id:'b'};
 const ending={fadeInDuration:8,stayDuration:44,fadeOutDuration:12};
 assert.equal(titleTicks(ending),64);
 l.set('a',leaseUntil(100,ending));assert.equal(activeStoryTitle(a,l,163),true);assert.equal(activeStoryTitle(b,l,163),false);assert.equal(activeStoryTitle(a,l,164),false);assert.equal(l.size,0);
 l.set('b',leaseUntil(190,{fadeInDuration:3,stayDuration:35,fadeOutDuration:8}));assert.equal(activeStoryTitle(b,l,235),true);assert.equal(activeStoryTitle(b,l,236),false);
});
test('climactic titles release the minimap and battle clearing cannot erase story ownership',()=>{
 const read=n=>readFileSync(new URL('../behavior_pack/scripts/'+n,import.meta.url),'utf8');
 assert.match(read('final_encounter.js'),/storyTitle\(p,'失われた世界'/);assert.match(read('hollow_encounter.js'),/storyTitle\(p,'間に合わなかった'/);
 assert.match(read('story_title.js'),/readableTitle\(p,title,options\)/);
 assert.match(read('battle_display.js'),/if\(!storyTitleActive\(p\)\)p\.onScreenDisplay\.setTitle\(''/);
 assert.doesNotMatch(read('minimap_runtime.js'),/\.clearTitle\(/);assert.doesNotMatch(read('intro.js'),/\.clearTitle\(/);
});
