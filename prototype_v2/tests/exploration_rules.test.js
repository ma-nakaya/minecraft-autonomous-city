import test from 'node:test';
import assert from 'node:assert/strict';
import {REGIONS,locateGround,visitKey,visitRecord,addVisit,coverage,oldDiscovery} from '../behavior_pack/scripts/exploration_rules.js';
const all=()=>true;
const preNorth=id=>id!=='northwood_03'&&id!=='reed_basin_04'&&id!=='eastway_05'&&id!=='springwood_06'&&id!=='windridge_07'&&id!=='kayeri_08'&&id!=='hollow_09'&&id!=='guard_outpost_10'&&id!=='final_engine_11';
test('authored region bounds, layer, floor division, and readiness',()=>{
 assert.deepEqual(locateGround({x:263.5,y:-58,z:-97.5}),{region:'windgrain_02',cell:'16,-7'});
 assert.deepEqual(locateGround({x:263.5,y:-59,z:-106.5}),{region:'east_meadow_01',cell:'16,-7'});
 assert.equal(locateGround({x:263.5,y:71,z:-97.5}),null);
 assert.equal(locateGround({x:263.5,y:-58,z:-97.5},id=>id!=='windgrain_02'),null);
 assert.equal(locateGround({x:999,y:-50,z:999}),null);
 const sea=REGIONS.find(r=>r.id==='ground_north_sea');const [x0,z0,x1,z1]=sea.bounds;
 let gap;for(let z=z0;z<=z1&&!gap;z++)for(let x=x0;x<=x1;x++)if(!sea.rows[String(z)]?.some(([a,b])=>x>=a&&x<=b)){gap={x,y:-40,z};break}
 assert.ok(gap);assert.equal(locateGround(gap),null);
});
test('stable principal, idempotent visit and corrupted record refusal',()=>{
 const id='windgrain_02',cell='16,-7',a=addVisit(undefined,'UserA',id,cell);
 assert.equal(a.status,'new');assert.equal(addVisit(JSON.stringify(a.record),'usera',id,cell).status,'known');
 assert.equal(visitKey('UserA',id),visitKey('usera',id));assert.notEqual(visitKey('UserB',id),visitKey('usera',id));
 assert.equal(addVisit(JSON.stringify(a.record),'UserB',id,cell).status,'refused');
 assert.equal(addVisit('{broken','UserA',id,cell).status,'refused');
 assert.equal(addVisit(undefined,'UserA',id,'999,999').status,'refused');
 assert.equal(visitRecord(JSON.stringify({...a.record,cells:[cell,cell]}),'UserA',id),null);
});
test('coverage explicitly counts observed regional cells, not map completion',()=>{
 const m=new Map(),id='east_meadow_01',cell='16,-7',k=visitKey('A',id);m.set(k,JSON.stringify(addVisit(undefined,'A',id,cell).record));
 const older=coverage('A',id=>id!=='windgrain_02'&&id!=='northwood_03'&&id!=='reed_basin_04'&&id!=='eastway_05'&&id!=='springwood_06'&&id!=='windridge_07'&&id!=='kayeri_08'&&id!=='hollow_09'&&id!=='guard_outpost_10'&&id!=='final_engine_11',k=>m.get(k)),newer=coverage('A',preNorth,k=>m.get(k));
 assert.equal(older.visited,1);assert.equal(newer.visited,1);assert.equal(older.columns,35726);assert.equal(newer.columns,48014);assert.equal(newer.constructedPercent,1.56);
 assert.equal(newer.total,244);const expanded=coverage('A',all,k=>m.get(k));assert.equal(expanded.total,706);assert.equal(expanded.columns,158862);assert.equal(expanded.visited,1);assert.equal(expanded.constructedPercent,5.17);assert.equal(coverage('B',all,k=>m.get(k)).visited,0);
 m.set(k,'{broken');const bad=coverage('A',all,k=>m.get(k));assert.equal(bad.visited,null);assert.equal(bad.percent,null);
});

test('old discoveries remain distinct from new coverage',()=>{
 assert.equal(oldDiscovery('UserA','usera'),'discovered');assert.equal(oldDiscovery('UserA',undefined),'undiscovered');assert.equal(oldDiscovery('UserA','userb'),'unknown');
});
