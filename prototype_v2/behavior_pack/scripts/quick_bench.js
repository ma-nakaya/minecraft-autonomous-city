import {world,system} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
import {ReadableForm,sendReadable} from './display_ja.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {tradeInventory,inventorySignature,writeInventorySlot,tradeOwner} from './trade_inventory.js';
import {quickRecipes,quickRecipe,recipeIngredients,recipeOutputCount,benchPlan,readBenchPending,applyBenchPlan} from './quick_bench_rules.js';
const N='lanternmap:',forms=new Set(),metrics={opens:0,crafted:0,recovered:0,rejected:0,uncertain:0,before:0,component:0,hit:0};
const picked=p=>{try{return tradeInventory(p)?.getItem(p.selectedSlotIndex)?.typeId??null}catch{return null}};
const key=p=>N+'quickbench.pending.v1.'+encodeURIComponent(tradeOwner(p));
const benchType=t=>[N+'field_bench',N+'home_artisan_bench'].includes(t);
export const quickBenchBlock=b=>benchType(b?.typeId);
function access(p,q){try{return p.isValid!==false&&['overworld','minecraft:overworld'].includes(p.dimension?.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&benchType(typeAt(p.dimension,q))&&visibleBlock(p,q,.35,4)}catch{return false}}
const hasPending=p=>{try{return world.getDynamicProperty(key(p))!==undefined}catch{return false}};
export const quickBenchEligible=(p,b)=>quickBenchBlock(b)&&(hasPending(p)||quickRecipes(picked(p)).length>0);
export function quickBenchCue(p){try{if(!hasPending(p)&&!quickRecipes(picked(p)).length)return null;const b=p.getBlockFromViewDirection({maxDistance:4})?.block;return quickBenchBlock(b)?(hasPending(p)?'作業台：前の作業をタップして確認':'作業台：タップで道具を作る'):null}catch{return null}}
function savePending(k,p){const raw=JSON.stringify(p);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
function clearPending(k){world.setDynamicProperty(k,undefined);return world.getDynamicProperty(k)===undefined}
const say=(p,t)=>{try{sendReadable(p,t)}catch{}};
function write(inv,c){if(!writeInventorySlot(inv,c))return false;if(c.item?.type===N+'binding_whistle'){const item=inv.getItem(c.slot);if(!item)return false;item.keepOnDeath=true;inv.setItem(c.slot,item);return inv.getItem(c.slot)?.keepOnDeath===true&&inventorySignature(inv,c.slot)?.type===c.item.type}return true}
export function quickCraftAt(p,q,recipe){
 try{
  if(!access(p,q)){metrics.rejected++;return 'no_access'}
  const inv=tradeInventory(p);if(!inv)return 'no_inventory';const who=tradeOwner(p),k=key(p),pending=readBenchPending(world.getDynamicProperty(k),who);
  if(pending===undefined){metrics.uncertain++;say(p,'前の作業の記録を確認できない。作業を中止した。');return 'conflict'}
  let plan=pending;
  if(!plan){const r=quickRecipe(recipe);if(!r||picked(p)!==r.input){metrics.rejected++;say(p,'材料を手に持って、もう一度作業台を調べよう。');return 'selection_changed'}
   const items=Array.from({length:inv.size},(_,i)=>inventorySignature(inv,i));plan=benchPlan(items,recipe,p.selectedSlotIndex);
   if(!plan){metrics.rejected++;say(p,'材料か持ち物の空きが足りない。');return 'insufficient'}
   plan={...plan,who};if(!savePending(k,plan)){metrics.uncertain++;return 'pending'}
  }
  const result=applyBenchPlan(plan,i=>i<inv.size?inventorySignature(inv,i):undefined,c=>write(inv,c));
  if(result!=='done'){metrics.uncertain++;say(p,'作業中の持ち物を確認できない。もう一度作業台で確認しよう。');return result}
  const last=plan.edits.at(-1);if(last.after.type===N+'binding_whistle'){const item=inv.getItem(last.slot);if(!item)return 'pending';if(!item.keepOnDeath){item.keepOnDeath=true;inv.setItem(last.slot,item)}if(inv.getItem(last.slot)?.keepOnDeath!==true){metrics.uncertain++;return 'pending'}}
  if(!clearPending(k)){metrics.uncertain++;return 'pending'}
  metrics[pending?'recovered':'crafted']++;const r=quickRecipe(plan.recipe);say(p,r.label+'を'+recipeOutputCount(r)+'個作った！');try{p.playSound('random.orb',{volume:.4,pitch:1.1})}catch{}return 'done';
 }catch{metrics.uncertain++;say(p,'作業結果を確認できなかった。もう一度作業台で確認しよう。');return 'pending'}
}
export function openQuickBench(p,q,route){if(['before','component','hit'].includes(route))metrics[route]++;const who=tradeOwner(p);if(forms.has(who)||!access(p,q))return;if(hasPending(p)){quickCraftAt(p,q,null);return}const keys=quickRecipes(picked(p));if(!keys.length)return;forms.add(who);metrics.opens++;
 try{const inv=tradeInventory(p);const count=t=>Array.from({length:inv.size},(_,i)=>inventorySignature(inv,i)).filter(v=>v?.type===t).reduce((n,v)=>n+v.amount,0);
 const f=new ReadableForm(ActionFormData).title('作業台').body('材料から道具を作ろう。普通のクラフトは手ぶらで作業台をタップ。');
 const labels={[N+'beam']:'建材',[N+'material_wood']:'落ち枝',[N+'material_resin']:'木の樹液',[N+'material_crystal']:'光る石'};
 for(const k of keys){const r=quickRecipe(k),cost=Object.entries(recipeIngredients(r)).map(([type,n])=>(labels[type]??type)+' '+n+' 個（所持 '+count(type)+'）').join('\n');f.button(r.label+(recipeOutputCount(r)>1?' ×'+recipeOutputCount(r):'')+'\n'+cost,r.icon)}
 f.show(p).then(v=>{if(!v.canceled&&Number.isInteger(v.selection)&&keys[v.selection])system.run(()=>quickCraftAt(p,q,keys[v.selection]))}).catch(()=>say(p,'作業台の画面を開けなかった。')).finally(()=>forms.delete(who));
 }catch{forms.delete(who);say(p,'作業台の画面を開けなかった。')}
}
export const quickBenchStatus=()=>({...metrics});
