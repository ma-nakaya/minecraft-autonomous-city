import test from 'node:test';
import assert from 'node:assert/strict';
import {emitWorkParticles} from '../behavior_pack/scripts/work_particles.js';
import {PROFILES} from '../behavior_pack/scripts/profiles.js';
import fs from 'node:fs';
const dir=new URL('../resource_pack/',import.meta.url);
const p={x:3,y:71,z:5};
function entity(){return {location:p,dimension:{id:"overworld"},getRotation:()=>({y:90}),getProperty:()=>false}}
function player(calls,pos=p,dim="overworld"){return {location:pos,dimension:{id:dim},spawnParticle:(...a)=>calls.push(a)}}
function state(kind="work",phase="acting",id="a",phaseAt=100){return {action:{id,kind,phase,phaseAt}}}
test("profile roles all have distinct bounded original resource definitions",()=>{
 const names=new Set();
 for(const {id} of PROFILES){
  const calls=[];emitWorkParticles(id,entity(),state("work","acting","resources",0),p,20,()=>[player(calls)]);
  assert.equal(calls.length,1);const [name,origin]=calls[0];assert.ok(name.startsWith('lanternmap:work_'));names.add(name);
  const base=name.split(':')[1],fx=JSON.parse(fs.readFileSync(new URL('particles/'+base+'.particle.json',dir),'utf8')).particle_effect;
  assert.equal(fx.description.identifier,name);const texture=fx.description.basic_render_parameters.texture;
  assert.equal(texture,'textures/particle/'+base);
  const png=fs.readFileSync(new URL(texture+'.png',dir));assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),16);assert.equal(png.readUInt32BE(20),16);
  assert.ok(fx.components['minecraft:emitter_rate_instant'].num_particles<=3);
  assert.ok(fx.components['minecraft:particle_lifetime_expression'].max_lifetime<1);
  assert.ok(origin.x<p.x&&origin.y>p.y&&Math.abs(origin.z-p.z)<.001);
 }
 assert.equal(names.size,4);
});
test("only acting work at actual site and nearby same-dimension players, throttled",()=>{
 const calls=[],near=player(calls),far=player(calls,{...p,x:99}),other=player(calls,p,'nether'),broken={...near,spawnParticle(){throw Error('unloaded')}};
 const get=()=>[near,far,other,broken],e=entity();
 for(const [s,t] of [[state("eat"),120],[state("work","moving"),120],[state(),105]])assert.equal(emitWorkParticles('nagi',e,s,p,t,get),0);
 assert.equal(emitWorkParticles('nagi',e,state(),{...p,x:99},120,get),0);
 assert.equal(emitWorkParticles('nagi',e,state("work","acting","b"),p,120,get),1);
 assert.equal(emitWorkParticles('nagi',e,state("work","acting","b"),p,124,get),0);
 assert.equal(emitWorkParticles('nagi',e,state("work","acting","b"),p,152,get),1);
 assert.equal(emitWorkParticles('nagi',e,state("work","waiting","b"),p,184,get),0);
 assert.equal(calls.length,2);
});
