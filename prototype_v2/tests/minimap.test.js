import {terrainTile,cardinalTile} from '../behavior_pack/scripts/map_raster.js';
import {sampleMapCell} from '../behavior_pack/scripts/map_terrain.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {miniCenter,miniCells,miniGrid,direction,terrainClass,miniPreference} from '../behavior_pack/scripts/minimap_rules.js';
test('minimap masks unvisited tiles and preserves real center, filled raster, 25x25 circular frame',()=>{const c=miniCenter({x:-1,y:73,z:0},'sky'),seen=new Set(['-1,0']);const cells=miniCells(c,seen);assert.equal(c.x,-1);assert.equal(c.z,0);assert.equal(cells.length,625);assert.equal(cells.filter(x=>x.known).length,16);assert.equal(cells.filter(x=>x.symbol&&x.known).length,1);const colors=new Map(cells.map(x=>[x.id,'water']));const grid=miniGrid(c,cells,colors,0,[],[],cells.filter(x=>!x.known).map(x=>x.id));const rows=grid.split('\n');assert.equal(rows.length,25);assert.ok(rows.every(row=>row.length===25));assert.ok([...grid.replaceAll('\n','')].every(x=>x.charCodeAt(0)>=0xEA00&&x.charCodeAt(0)<0xEB00));assert.equal([...grid].filter(x=>x===terrainTile('water',1,'other')).length,0);assert.ok(grid.includes(terrainTile('water',1,'self',0)));
 // circular frame: corners are void, cardinal letters sit on the ring, boundary cells use ring tiles
 assert.equal(rows[0][0],terrainTile('void',0));assert.equal(rows[0][12],cardinalTile('N'));assert.equal(rows[12][24],cardinalTile('E'));assert.equal(rows[24][12],cardinalTile('S'));assert.equal(rows[12][0],cardinalTile('W'));assert.equal(rows[13][24],terrainTile('unknown',1,'ring'));assert.equal(rows[12][12],terrainTile('water',1,'self',0));});
test('terrain classification rejects unloaded and underground void, orientation and preference fail closed',()=>{assert.equal(terrainClass(null,'ground'),'unknown');assert.equal(terrainClass('minecraft:water','sky'),'water');assert.equal(terrainClass('lanternmap:stone','under','minecraft:air'),'cavefloor');assert.equal(terrainClass('minecraft:air','under','minecraft:air'),'unknown');assert.equal(terrainClass('lanternmap:stone','under','lanternmap:stone'),'cavewall');assert.equal(direction(180),'▲');assert.equal(direction(-90),'▶');assert.equal(miniPreference('true'),false);assert.equal(miniPreference(true),true)});

test('cell sampling takes majority, keeps paths by ratio, median height, single sample underground',()=>{
 const P=['test:path_block',76],S=['minecraft:stone',74],V=['minecraft:grass_block',75];
 const stub=map=>({getBlock:loc=>({typeId:loc.y<57?'minecraft:stone':'minecraft:air'}),getBlockFromRay:o=>{const t=map(o.x,o.z);return t?{block:{typeId:t[0],location:{y:t[1]}}}:null}});
 const q={x:0.5,y:71,z:0.5};
 assert.deepEqual(sampleMapCell(stub((x,z)=>(x===0.5&&z===0.5)||(x===0&&z===0)?P:S),q,2,'sky'),{color:'path',height:76,n:5});
 assert.deepEqual(sampleMapCell(stub((x,z)=>(x===0.5&&z===0.5)?P:S),q,2,'sky'),{color:'stone',height:74,n:5});
 assert.deepEqual(sampleMapCell(stub((x,z)=>(x===0.5&&z===0.5)||(x===0&&z===0)||(x===1&&z===0)?V:S),q,2,'sky'),{color:'vegetation',height:75,n:5});
 assert.deepEqual(sampleMapCell(stub(()=>S),{x:0.5,y:57,z:0.5},1,'under'),{color:'cavefloor',height:56,n:1});
});

test('cell and all five ray samples stay inside its exact block footprint at positive and negative coordinates',()=>{
 for(const x of [-3,0,7])for(const z of [-4,0,8])for(const layer of ['sky','ground']){
  const c=miniCenter({x:x*2+.2,y:layer==='sky'?71:-52,z:z*2+.2},layer),q=miniCells(c,new Set()).find(v=>v.dx===0&&v.dz===0);
  assert.equal(q.point.x,x*2+1);assert.equal(q.point.z,z*2+1);
  const rays=[],d={getBlock:()=>({typeId:'minecraft:air'}),getBlockFromRay:p=>{rays.push(p);return {block:{typeId:'lanternmap:path',location:{y:q.point.y-1}}}}};
  assert.equal(sampleMapCell(d,q.point,c.step,layer).color,'path');assert.equal(rays.length,5);
  assert.ok(rays.every(v=>v.x>=x*2&&v.x<(x+1)*2&&v.z>=z*2&&v.z<(z+1)*2));
 }
 const c=miniCenter({x:-.1,y:-24,z:-.1},'under'),q=miniCells(c,new Set()).find(v=>v.dx===0&&v.dz===0);assert.equal(q.point.x,-.5);assert.equal(q.point.z,-.5);
});

test('diagnostic counters reflect actual attempted block reads and ray calls, including unloaded cells',()=>{
 const q={x:1,y:71,z:1},stats={reads:0,rays:0};
 const good={getBlock:()=>({typeId:'minecraft:air'}),getBlockFromRay:()=>({block:{typeId:'lanternmap:path',location:{y:70}}})};
 assert.equal(sampleMapCell(good,q,2,'sky',stats).color,'path');assert.deepEqual(stats,{reads:5,rays:5});
 const unavailable={getBlock:()=>undefined,getBlockFromRay:()=>{throw Error('must not call ray for unloaded cell')}};
 assert.equal(sampleMapCell(unavailable,q,2,'sky',stats),null);assert.deepEqual(stats,{reads:10,rays:5});
});
