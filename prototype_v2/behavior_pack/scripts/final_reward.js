import {world,ItemStack} from '@minecraft/server';
import {EMBLEM,OWNER,GEN,rewardKey,rewardRead,ownsEmblem,rewardNext} from './final_reward_rules.js';
import {sendReadable} from './display_ja.js';
function save(p,s){const k=rewardKey(p.name);if(!k||!s)return false;const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
function scan(inv,s){let items=[],free=-1;for(let i=0;i<inv.size;i++){const x=inv.getItem(i);if(!x&&free<0)free=i;if(ownsEmblem(x,s))items.push(i)}return {items,free}}
export function grantFinalReward(p,gen){
 try{const k=rewardKey(p.name),inv=p.getComponent('minecraft:inventory')?.container;if(!k||!inv)return false;let s=rewardRead(world.getDynamicProperty(k),p.name,gen);if(!s)return false;
  if(s.phase==='done'){sendReadable(p,'思い出のしるしは受け取り済み。');return true}
  let v=scan(inv,s);if(v.items.length>1)return false;
  if(v.items.length===1){if(save(p,rewardNext(s,{actualCount:1})))sendReadable(p,'思い出のしるしを受け取った。');return true}
  if(s.phase==='pending'){sendReadable(p,'しるしの受け取り記録を確認中。重複して渡さないよ。');return false}
  if(s.phase==='new'){if(v.free<0){sendReadable(p,'持ち物を1つ空けると、思い出のしるしを受け取れるよ。');return false}const n=rewardNext(s,{phase:'reserve',slot:v.free,actualCount:0});if(!save(p,n))return false;s=n}
  if(s.slot>=inv.size||inv.getItem(s.slot)){if(!save(p,{...s,phase:'new',slot:null}))return false;sendReadable(p,'持ち物の空きを確認して、もう一度調べてね。');return false}
  const n=rewardNext(s,{phase:'pending',actualCount:0});if(!save(p,n))return false;s=n;
  const it=new ItemStack(EMBLEM,1);it.keepOnDeath=true;it.setDynamicProperty(OWNER,s.who);it.setDynamicProperty(GEN,s.gen);
  if(!ownsEmblem(it,s)||inv.getItem(s.slot))return false;inv.setItem(s.slot,it);v=scan(inv,s);
  if(v.items.length!==1||!save(p,rewardNext(s,{actualCount:1})))return false;
  sendReadable(p,'【記念品】思い出のしるし。相棒と世界を救った旅の証。');return true
 }catch{return false}
}
export function finalRewardRecord(p,gen){try{return rewardRead(world.getDynamicProperty(rewardKey(p.name)),p.name,gen)}catch{return null}}
