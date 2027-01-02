import test from 'node:test';
import assert from 'node:assert/strict';
import {residentTapController,installResidentTap} from '../behavior_pack/scripts/resident_tap.js';
function fixture(){
 const dim={id:'minecraft:overworld'},p={typeId:'minecraft:player',id:'a',dimension:dim},q={...p,id:'b'},
 target={typeId:'lanternmap:resident',id:'r',role:'nagi',dimension:dim},enemy={typeId:'lanternmap:rekkyu',id:'m',dimension:dim},other={...target,id:'unrecognized',role:null};
 const queued=[],offers=[],players=[p,q],events={},logs=[];
 const world={getAllPlayers:()=>players,beforeEvents:{entityHurt:{subscribe:f=>events.hurt=f},playerInteractWithEntity:{subscribe:f=>events.beforeInteract=f}},afterEvents:{entityHitEntity:{subscribe:f=>events.hit=f}}};
 const system={currentTick:0,run:f=>queued.push(f),runInterval:f=>events.prune=f};
 let ready=true;const opts={world,system,ready:()=>ready,resolve:e=>e.role,open:(...args)=>offers.push(args),log:m=>logs.push(m)};
 const c=residentTapController(opts);const flush=()=>{while(queued.length)queued.shift()()};
 const hurt=(e=target,source=p,cause='entityAttack')=>({hurtEntity:e,damageSource:{damagingEntity:source,cause},cancel:false});
 return {c,opts,p,q,target,enemy,other,world,system,queued,offers,players,events,logs,flush,hurt,stop:()=>ready=false};
}
test('resident melee is canceled and both native routes schedule one form',()=>{
 const f=fixture(),e=f.hurt();assert.equal(f.c.hurt(e),true);assert.equal(e.cancel,true);
 assert.equal(f.c.hit({damagingEntity:f.p,hitEntity:f.target}),true);assert.equal(f.c.queue(f.p,f.target),true);
 assert.equal(f.queued.length,1);assert.equal(f.offers.length,0);f.flush();assert.deepEqual(f.offers,[[f.p,f.target,'nagi']]);
});
test('native interact and direct hit fallback independently open per-player, with bounded dedupe',()=>{
 const f=fixture();assert.equal(f.c.queue(f.p,f.target),true);assert.equal(f.c.hit({damagingEntity:f.q,hitEntity:f.target}),true);f.flush();assert.equal(f.offers.length,2);
 f.system.currentTick=9;f.c.queue(f.p,f.target);f.flush();assert.equal(f.offers.length,2);f.system.currentTick=10;f.c.queue(f.p,f.target);f.flush();assert.equal(f.offers.length,3);
});
test('enemy attacks and other entities remain untouched; projectile damage never opens UI',()=>{
 const f=fixture();for(const [target,source] of [[f.enemy,f.p],[f.other,f.p],[f.target,f.enemy],[f.q,f.p]]){
  const e=f.hurt(target,source);assert.equal(f.c.hurt(e),false);assert.equal(e.cancel,false);assert.equal(f.c.hit({damagingEntity:source,hitEntity:target}),false);
 }
 const arrow=f.hurt(f.target,f.p,'projectile');assert.equal(f.c.hurt(arrow),true);assert.equal(arrow.cancel,true);f.flush();assert.equal(f.offers.length,0);
});
test('stale queued recipient, disabled world, or cross-dimension never opens a form',()=>{
 const f=fixture();assert.equal(f.c.queue({...f.p,dimension:{id:'minecraft:nether'}},f.target),false);
 f.c.queue(f.p,f.target);f.target.role=null;f.flush();assert.equal(f.offers.length,0);f.stop();assert.equal(f.c.queue(f.q,f.target),false);
});
test('subscription uses actual before hurt and after hit boundary',()=>{
 const f=fixture(),c=installResidentTap(f.opts);assert.ok(c);assert.equal(typeof f.events.hurt,'function');assert.equal(typeof f.events.hit,'function');
 const e=f.hurt();f.events.hurt(e);f.events.hit({damagingEntity:f.p,hitEntity:f.target});f.flush();assert.equal(e.cancel,true);assert.equal(f.offers.length,1);
});

test('player-bearing native swing chooses only the nearest actual ray entity, and errors leave other actions alone',()=>{
 const f=fixture();f.p.getEntitiesFromViewDirection=()=>[{entity:f.target,distance:2}];
 assert.equal(f.c.swing(f.p),true);f.flush();assert.equal(f.offers.length,1);
 f.system.currentTick=20;f.p.getEntitiesFromViewDirection=()=>[{entity:f.target,distance:2},{entity:f.enemy,distance:1}];
 assert.equal(f.c.swing(f.p),false);f.flush();assert.equal(f.offers.length,1);
 f.p.getEntitiesFromViewDirection=()=>{throw Error('read unavailable')};assert.equal(f.c.swing(f.p),false);
});
test('native before-interact has authenticated player identity and deduplicates after/hit/swing',()=>{
 const f=fixture(),c=installResidentTap(f.opts);f.p.getEntitiesFromViewDirection=()=>[{entity:f.target,distance:2}];
 f.events.beforeInteract({player:f.p,target:f.target});c.queue(f.p,f.target);c.swing(f.p);f.events.hit({damagingEntity:f.p,hitEntity:f.target});f.flush();assert.equal(f.offers.length,1);
});
