import test from 'node:test';import assert from 'node:assert/strict';
import {COAST_PLAN as P,COAST_SHA} from '../behavior_pack/scripts/coast_plan.js';
import {journal,insideWater,expectedTypes,coastDiscoveries,saveCoastDiscovery,coastRecordKey} from '../behavior_pack/scripts/coast_rules.js';
test('coast entirely separate from old extent; full containment, water installed after solids, distinct volumes',()=>{
 const [x0,y0,z0,x1,y1,z1]=P.bounds;assert.ok(z1<-52);const h=new Map(P.height.map(([x,z,h])=>[x+','+z,h]));
 for(const [x,z,y] of P.height)if(x===x0||x===x1||z===z0||z===z1)assert.ok(y>=48);
 assert.ok(P.volumes.slice(0,P.waterStart).every(v=>v[6]!=='minecraft:water'));assert.ok(P.volumes.slice(P.waterStart).every(v=>v[6]==='minecraft:water'));
 const v=new Set();for(const [x,y,z,X,Y,Z,t] of P.volumes){assert.ok(z>=z0&&Z<=z1);for(let xx=x;xx<=X;xx++)for(let zz=z;zz<=Z;zz++)for(let yy=y;yy<=Y;yy++){const k=xx+','+yy+','+zz;assert.ok(!v.has(k),k);v.add(k)}}assert.equal(v.size,P.blocks)
});
test('rescue exception confined to actual water within verified coast',()=>{assert.ok(insideWater({x:7,y:42,z:-70},P.bounds,'minecraft:water'));assert.ok(!insideWater({x:7,y:42,z:-70},P.bounds,'minecraft:air'));assert.ok(!insideWater({x:7,y:34,z:-70},P.bounds,'minecraft:water'));assert.ok(!insideWater({x:7,y:42,z:-99},P.bounds,'minecraft:water'))});
test('journal integrity and restart distinguishes preflight from post-water flow',()=>{const a=P.volumes[P.waterStart];assert.equal(journal(undefined,COAST_SHA,P.volumes.length),null);assert.equal(journal('bad',COAST_SHA,P.volumes.length),undefined);assert.deepEqual(expectedTypes(a,P.waterStart,0,false,P.waterStart),['minecraft:air']);assert.ok(expectedTypes(a,P.waterStart+1,P.waterStart,true,P.waterStart).includes('minecraft:flowing_water'))});

test('world discovery survives transient entity IDs, case and separate users; bad identity and corrupted record fail closed',()=>{
 const m=new Map(),w={getDynamicProperty:k=>m.get(k),setDynamicProperty:(k,v)=>m.set(k,v)},a={name:'Witness',id:'1'},b={name:'Other',id:'2'};
 assert.ok(saveCoastDiscovery(w,a,'shore'));assert.ok(saveCoastDiscovery(w,a,'shore'));assert.deepEqual(coastDiscoveries(w,{name:'WITNESS',id:'changed'}),['shore']);assert.deepEqual(coastDiscoveries(w,b),[]);
 m.set(coastRecordKey(a),JSON.stringify({v:1,principal:'other',found:['reef']}));assert.equal(coastDiscoveries(w,a),undefined);assert.equal(saveCoastDiscovery(w,a,'reef'),false);assert.equal(saveCoastDiscovery(w,{},'shore'),false);
});
