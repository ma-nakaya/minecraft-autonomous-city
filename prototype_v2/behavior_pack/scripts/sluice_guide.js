import {world,BlockPermutation} from '@minecraft/server';
import {sluiceReady} from './sluice.js';
import {typeAt} from './navigation.js';
import {GUIDE,guideRead,guideVerified,guideDecision} from './sluice_guide_rules.js';
const K='lanternmap:waterworks.guide.v1',d=()=>world.getDimension('overworld'),read=()=>guideRead(world.getDynamicProperty(K)),same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
function save(phase){const raw=JSON.stringify({v:1,phase});world.setDynamicProperty(K,raw);return world.getDynamicProperty(K)===raw}
function observe(){try{const dim=d(),b=dim.getBlock(GUIDE.pos),s=b?.getComponent('minecraft:sign');return {type:b?.typeId??null,support:typeAt(dim,GUIDE.support),old:typeAt(dim,GUIDE.tag),facing:b?.permutation.getState('facing_direction')??null,sign:!!s,text:s?.getText()??null,waxed:s?.isWaxed??null}}catch{return null}}
let lastHealth='idle';
export function sluiceGuideStatus(){const state=read(),observed=sluiceReady()?observe():null;return {state,observed,verified:state?.phase==='done'&&guideVerified(observed),decision:guideDecision(state,observed),health:lastHealth,ready:sluiceReady()}}
export function installSluiceGuide(){
 try{
  if(!sluiceReady()||world.getAllPlayers().length){lastHealth='occupied or prerequisite';return false}
  const dim=d();if(dim.getEntities({location:{x:GUIDE.pos.x+.5,y:GUIDE.pos.y+.5,z:GUIDE.pos.z+.5},maxDistance:.9}).length){lastHealth='occupied';return false}
  let state=read(),o=observe(),decision=guideDecision(state,o);
  if(decision==='verified'){lastHealth='verified';return true}
  if(decision==='reserve'){if(!save('pending')){lastHealth='uncertain';return false}state=read();decision=guideDecision(state,o)}
  if(decision!=='resume'){lastHealth=decision;return false}
  let b=dim.getBlock(GUIDE.pos);if(o.type==='minecraft:air'){b.setPermutation(BlockPermutation.resolve(GUIDE.type,{facing_direction:GUIDE.facing}));o=observe();if(guideDecision(state,o)!=='resume'){lastHealth='uncertain';return false}}
  const s=b.getComponent('minecraft:sign');if(!s){lastHealth='unavailable';return false}
  if(o.text!==GUIDE.text)s.setText(GUIDE.text);
  if(!s.isWaxed)s.setWaxed(true);
  if(!guideVerified(observe())||!save('done')){lastHealth='uncertain';return false}
  lastHealth='verified';return true
 }catch{lastHealth='unavailable';return false}
}
export function sluiceGuideProtected(x,dim){try{const s=read();return sluiceReady()&&s&&['pending','done'].includes(s.phase)&&['overworld','minecraft:overworld'].includes(dim?.id)&&(same(x,GUIDE.pos)||same(x,GUIDE.support))}catch{return false}}
