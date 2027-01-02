import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {towaSanctuary,towaSanctuaryFootprint,TOWA_RETURN_PADS,TOWA_LEGACY_RETURN_PADS,towaCombatPosition,towaCombatTarget,TOWA_FIELD_RISK,TOWA_TUTORIAL,TOWA_COMPANION,combatPulse} from '../behavior_pack/scripts/towa_combat_rules.js';
import {ECO_SLOTS,predatorDangerAt,predatorTerritory,predatorRisk,ecologyClear,chooseWildIntent} from '../behavior_pack/scripts/ecology.js';
import {RETURN_PADS} from '../behavior_pack/scripts/shrine_plan.js';
import {bodyClear} from '../behavior_pack/scripts/navigation.js';
import {companionClear} from '../behavior_pack/scripts/summon_game.js';
import {inArena,attackStep} from '../behavior_pack/scripts/tutorial_rules.js';
import {TUTORIAL_PLAN} from '../behavior_pack/scripts/tutorial_plan.js';

const survey=JSON.parse(fs.readFileSync(new URL('./towa_measured_return.json',import.meta.url),'utf8'));
const rows=new Map(survey.rows.map(([x,z,a])=>[x+','+z,a]));
const dim={getBlock(q){const a=rows.get(Math.floor(q.x)+','+Math.floor(q.z));const typeId=a?.[Math.floor(q.y)-survey.baseY];return typeId?{typeId}:undefined}};
const cell=(x,z)=>({x:x+.5,y:71,z:z+.5});
const mateCandidates=p=>[{x:p.x+2,y:p.y,z:p.z},{x:p.x-2,y:p.y,z:p.z},{x:p.x,y:p.y,z:p.z+1.5},{x:p.x,y:p.y,z:p.z-1.5}];
const insideWhole=(p,r)=>[-r,0,r].every(x=>[-r,0,r].every(z=>towaSanctuary({...p,x:p.x+x,z:p.z+z})));
function stableWalk(from,goal){
 const open=[from],seen=new Set([Math.floor(from.x)+','+Math.floor(from.z)]);
 for(let i=0;i<open.length;i++){
  const p=open[i];if(p.x===goal.x&&p.z===goal.z)return true;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const q={x:p.x+dx,y:71,z:p.z+dz},k=Math.floor(q.x)+','+Math.floor(q.z);
   if(seen.has(k)||!insideWhole(q,.30)||!bodyClear(dim,q,.42))continue;seen.add(k);open.push(q)}
 }
 return false;
}
test('all new return pads are authentic measured ground, whole player and largest companion safe; northward legacy exits remain valid',()=>{
 assert.deepEqual(RETURN_PADS,TOWA_RETURN_PADS);assert.equal(RETURN_PADS.length,4);assert.equal(new Set(RETURN_PADS.map(v=>v.x+','+v.z)).size,4);
 for(const p of RETURN_PADS){
  assert.ok(bodyClear(dim,p,.42),JSON.stringify(p));assert.ok(insideWhole(p,.42));assert.equal(predatorDangerAt(p),false);
  assert.ok(mateCandidates(p).some(q=>insideWhole(q,.78)&&companionClear(dim,'kokuashi',q)),JSON.stringify(p));
  assert.ok(stableWalk(p,cell(0,13)),JSON.stringify(p));
 }
 for(const p of TOWA_LEGACY_RETURN_PADS){
  assert.equal(predatorDangerAt(p),false);assert.ok(stableWalk(p,cell(0,13)),JSON.stringify(p));
 }
});
test('safe town, beginner meadow, ridge road and old return pad do not receive a Towa patrol target',()=>{
 const r3=ECO_SLOTS.find(s=>s.id==='r3'),r4=ECO_SLOTS.find(s=>s.id==='r4');
 for(const p of [{x:0.5,y:71,z:13.5},{x:-11.5,y:71,z:-7.5},{x:-5,y:71,z:-20},{x:-14.5,y:71,z:27.5},{x:24.5,y:71,z:27.5},...RETURN_PADS,...TOWA_LEGACY_RETURN_PADS]){
  assert.ok(towaSanctuary(p),JSON.stringify(p));assert.equal(predatorTerritory(p,r3),false);assert.equal(predatorTerritory(p,r4),false);assert.equal(predatorRisk(r3,p).level,0);
  assert.notEqual(chooseWildIntent(r3,r3,[],0,0,[{id:'x',pos:p,visible:true}]).kind,'defend');
 }
 assert.equal(towaSanctuaryFootprint({x:16.3,y:71,z:25.7}),true,'body corner may not enter return corridor');
 assert.equal(ecologyClear(dim,r3,{x:16.3,y:71,z:25.7}),false);
 // Real currently installed terrain: the new longitudinal corridor remains
 // continuous at the outer edge without overlapping the old safe exit.
 for(let x=6.5;x<=21.5;x+=.5)assert.ok(ecologyClear(dim,r3,{x,y:71,z:27.25}),String(x));
 for(const s of [r3,r4])assert.ok(ecologyClear(dim,s,s),s.id);
});
test('Towa chase retains acquired target and returns when it enters sanctuary; separate valley tuning',()=>{
 const r3=ECO_SLOTS.find(s=>s.id==='r3'),r1=ECO_SLOTS.find(s=>s.id==='r1');
 const from={x:7.5,y:71,z:27.25},outer={id:'A',pos:{x:20.5,y:71,z:27.25},visible:true};
 const acquired=chooseWildIntent(r3,from,[],0,100,[outer]);assert.equal(acquired.kind,'defend');assert.equal(acquired.risk,TOWA_FIELD_RISK.outer);
 const closer={id:'B',pos:{x:8.7,y:71,z:27.25},visible:true},hidden={...outer,pos:{x:20.5,y:71,z:27.45},visible:false,heard:false};
 assert.equal(chooseWildIntent(r3,from,[],0,200,[outer,closer],acquired.track).target.id,'A');
 assert.equal(chooseWildIntent(r3,from,[],0,200,[hidden],acquired.track).kind,'investigate');
 assert.equal(chooseWildIntent(r3,from,[],0,200,[{...outer,pos:{x:14.5,y:71,z:25.5}}],acquired.track).kind,'return');
 assert.equal(predatorRisk(r1,{x:70.5,y:71,z:29.5}).speed,.51,'valley tuned separately');
 const r7=ECO_SLOTS.find(s=>s.id==='r7');assert.equal(predatorRisk(r7,{x:194.5,y:59,z:-19.1}).speed,.43,'highland unchanged');
});
test('combat impulse is real velocity correction and full swept footprint; cannot cross a sanctuary or unloaded cell',()=>{
 const e={location:{x:7.5,y:71,z:27.25},v:{x:0,y:0,z:0},getVelocity(){return this.v},applyImpulse(i){this.v={x:this.v.x+i.x,y:0,z:this.v.z+i.z}},setRotation(){}};
 const r3=ECO_SLOTS.find(s=>s.id==='r3'),safe=q=>ecologyClear(dim,r3,q);
 assert.ok(combatPulse(e,{x:20.5,y:71,z:27.25},{speed:TOWA_FIELD_RISK.outer.speed,clear:safe}));
 assert.ok(e.v.x>.5);assert.equal(e.v.z,0);
 e.location={x:16.7,y:71,z:25.7};e.v={x:-.45,y:0,z:0};
 assert.equal(combatPulse(e,{x:14.5,y:71,z:25.7},{speed:.55,clear:safe}),false);
 assert.equal(e.v.x,0,'stop before crossing sanctuary');
 e.location={x:0,y:71,z:0};e.v={x:.40,y:0,z:0};
 assert.equal(combatPulse(e,{x:2,y:71,z:0},{speed:.55,clear:q=>q.x<.20}),false);assert.equal(e.v.x,0);
});
test('pipe shell warning target fixed, dodge cancels hit, cooldown still pursues distant target, modes local to Towa',()=>{
 const initial={target:null,windupUntil:0,cooldownUntil:0};
 const tell=attackStep(initial,0,'one',1.7,true,true);assert.equal(tell.kind,'tell');
 assert.equal(attackStep(tell.m,TOWA_TUTORIAL.windup-1,'one',1.8,true,true).kind,'warn');
 assert.equal(attackStep(tell.m,TOWA_TUTORIAL.windup,'two',1,true,true).kind,'miss');
 assert.equal(attackStep(tell.m,TOWA_TUTORIAL.windup,'one',2.1,true,true).kind,'miss');
 const hit=attackStep(tell.m,TOWA_TUTORIAL.windup,'one',1.8,true,true);assert.equal(hit.kind,'hit');
 assert.equal(attackStep(hit.m,18,'one',3,true,true).kind,'pursue');
 assert.equal(attackStep(hit.m,18,'one',1,true,true).kind,'cooldown');
 assert.ok(inArena(TUTORIAL_PLAN.spawn,TUTORIAL_PLAN.arena));assert.ok(towaCombatTarget('lanternmap:pipe_shell',TUTORIAL_PLAN.spawn));
 assert.ok(towaCombatPosition({x:15.5,y:57,z:24.5}));assert.equal(towaCombatPosition({x:237.5,y:-53,z:-279.5}),false);
 assert.equal(towaCombatTarget('lanternmap:camp_watcher',{x:14,y:71,z:24}),false);
 assert.ok(TOWA_COMPANION.fight>TOWA_TUTORIAL.speed&&TOWA_COMPANION.catchUp>.16);
});
