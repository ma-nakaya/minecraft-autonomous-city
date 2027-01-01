import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {WRECK_PLAN as P} from '../behavior_pack/scripts/wreck_plan.js';
test('wreck exact survey edits water only; original hull, mast and log marker stay; two submerged approaches remain clear',()=>{
 const {digest,...data}=P;assert.equal(createHash('sha256').update(JSON.stringify(data)).digest('hex'),digest);
 const id=a=>a.slice(0,3).join(','),ed=new Map(P.edits.map(a=>[id(a),a])),g=new Map(P.guards.map(a=>[id(a),a]));
 assert.equal(ed.size,50);assert.equal(g.size,580);assert.ok(P.edits.every(a=>a[3]==='minecraft:water'));
 assert.equal(ed.get(id(P.cache))[4],'lanternmap:cache');assert.equal(g.get('-9,-36,-175')[3],'lanternmap:survey_tag');assert.equal(g.get('-11,-36,-176')[3],'lanternmap:metal');assert.ok(!ed.has('-10,-33,-173'));
 for(const a of P.route){assert.ok(!ed.has(id(a)));assert.equal(g.get(id(a))[3],'minecraft:water')}
 assert.ok(P.route.some(a=>id(a)==='-10,-36,-174')&&P.route.some(a=>id(a)==='-9,-36,-179'));
});
