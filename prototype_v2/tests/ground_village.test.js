import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {GROUND_TILE as M} from '../behavior_pack/scripts/ground_tile_plan.js';
import {GROUND_VILLAGE as V,GROUND_VILLAGE_SHA as SHA} from '../behavior_pack/scripts/ground_village_plan.js';
import {configureGroundFacilities,restSeat,facilitySign} from '../behavior_pack/scripts/facility_use.js';
test('village is contiguous with older meadow, safe separate module and deterministic geometry',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify(V)).digest('hex'),SHA);assert.equal(V.columns,12288);
 const old=new Set(M.height.map(([x,z])=>x+','+z)),h=new Map(V.height.map(([x,z,y])=>[x+','+z,y]));
 for(const [x,z,y] of V.height){assert.ok(!old.has(x+','+z));for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(Math.abs(y-(h.get(a+','+b)??-61))<=1)}
 const water=new Set(V.channel.map(x=>x.join(',')));for(const [x,z] of V.channel)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(water.has(a+','+b)||h.get(a+','+b)>=-58);
 const all=new Map();for(const [x,y,z,X,Y,Z,t] of V.volumes){assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=[a,b,c].join(',');assert.ok(!all.has(k));all.set(k,t)}}
 assert.equal(all.get(V.rest.join(',')),'lanternmap:home_stool');assert.equal(all.get(V.workbench.join(',')),'lanternmap:field_bench');assert.equal(all.get(V.marker.join(',')),'lanternmap:survey_tag');assert.equal(all.get(V.sign.join(',')),'lanternmap:inn_sign');
 assert.equal(V.doors.length,2);for(const g of V.doors){assert.equal(g.length,4);for(const v of g)assert.equal(all.get(v.join(',')),'lanternmap:shop_door')}
 assert.ok([...all.values()].filter(t=>t==='lanternmap:bed').length>=2);assert.ok([...all.values()].filter(t=>t==='lanternmap:bed_foot').length>=2);
});
test('only configured completed region extension adds rest and sign, old location preserved',()=>{
 const xyz=v=>({x:v[0],y:v[1],z:v[2]}),old={typeId:'lanternmap:home_stool',location:{x:-16,y:71,z:-5}},b={typeId:'lanternmap:home_stool',location:xyz(V.rest)};
 assert.equal(restSeat(old),true);assert.equal(restSeat(b),false);
 try{configureGroundFacilities(()=>({rests:[xyz(V.rest)],signs:[{...xyz(V.sign),type:'lanternmap:inn_sign',text:'Village'}]}));assert.equal(restSeat(b),true);assert.equal(restSeat(old),true);assert.ok(facilitySign({typeId:'lanternmap:inn_sign',location:xyz(V.sign)}))}finally{configureGroundFacilities(()=>({rests:[],signs:[]}))}
 assert.equal(restSeat(b),false);
});

