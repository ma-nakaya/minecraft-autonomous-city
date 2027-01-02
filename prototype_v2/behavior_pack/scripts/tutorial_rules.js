import {TOWA_TUTORIAL} from './towa_combat_rules.js';
export const RESPAWN=120000;
const safe=n=>Number.isSafeInteger(n)&&n>=0;
export function lifeRecord(raw){
 if(raw===undefined)return {v:1,phase:'ready',gen:1,due:0};
 try{const s=JSON.parse(raw);return s?.v===1&&['ready','pending','alive','cooldown'].includes(s.phase)&&safe(s.gen)&&s.gen>=1&&safe(s.due)?s:null}catch{return null}
}
export const lifeTag=s=>'tutorial:pipe:'+s.gen;
export function spawnOp(s,n,now,near){
 if(!s||n>1)return 'conflict';
 if(n===1)return s.phase==='pending'?'confirm':s.phase==='alive'?'alive':'conflict';
 if(s.phase==='pending'||s.phase==='alive')return 'unobserved';
 return near&&(s.phase==='ready'||s.phase==='cooldown'&&now>=s.due)?'spawn':'wait';
}
export function reserveLife(s){return {v:1,phase:'pending',gen:s.gen+(s.phase==='cooldown'?1:0),due:0}}
export function retireLife(s,now){return s?.phase==='alive'?{...s,phase:'cooldown',due:now+RESPAWN}:null}
export function personal(raw,who){
 if(raw===undefined)return {v:1,who,defeated:false,reward:'new'};
 try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&typeof s.defeated==='boolean'&&['new','pending','done'].includes(s.reward)&&(s.defeated||s.reward==='new')?s:null}catch{return null}
}
export function doorRecord(raw){
 if(raw===undefined)return {v:1,phase:'locked'};
 try{const s=JSON.parse(raw);return s?.v===1&&['locked','opening','open'].includes(s.phase)?s:null}catch{return null}
}
export const inArena=(p,b)=>p&&p.x>=b[0]+.25&&p.x<=b[1]+.75&&p.z>=b[2]+.25&&p.z<=b[3]+.75&&Math.abs(p.y-66)<.65;
export function attackStep(m,now,target,dist,visible,inside){
 // Fixed target during the warning. Leaving reach or line of sight dodges.
 if(m.windupUntil>0){
  if(now<m.windupUntil)return {kind:'warn',m};
  const hit=target===m.target&&inside&&visible&&dist<=TOWA_TUTORIAL.reach;
  return {kind:hit?'hit':'miss',m:{target:null,windupUntil:0,cooldownUntil:now+TOWA_TUTORIAL.cooldown}}
 }
 if(!target||!inside)return {kind:'idle',m};
 if(now<m.cooldownUntil)return {kind:dist>TOWA_TUTORIAL.reach||!visible?'pursue':'cooldown',m};
 if(dist<=TOWA_TUTORIAL.reach&&visible)return {kind:'tell',m:{target,windupUntil:now+TOWA_TUTORIAL.windup,cooldownUntil:0}};
 return {kind:'pursue',m};
}

// Spawn at a verified clear cell in the existing arena: no appearing on
// top of a player and no unnecessary empty room when the old cell is occupied.
export function tutorialSpawnCell(candidates,players,clear,occupied){
 return candidates.find(q=>clear(q)&&players.every(p=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>=2.1)&&!occupied(q))??null;
}

// The summoned creature can attack a shell from the actual entrance, just
// outside the arena rectangle. A real in-arena victim and short visible reach,
// not the attacker's arbitrary rectangle, establish participation.
export const tutorialSummonReach=(source,victim,arena,visible)=>!!source&&!!victim&&inArena(victim,arena)&&Math.abs(source.y-victim.y)<.65&&Math.hypot(source.x-victim.x,source.y-victim.y,source.z-victim.z)<=2.45&&visible(source,victim);
