import { world,system,ItemStack,EquipmentSlot } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { mapGrant } from './traveler_map_rules.js';
import { ReadableForm,sendReadable } from './display_ja.js';
import { BAG_LABELS,BAG_ICONS } from './bag_labels.js';
import { BAG_ITEM,bagCategory,bagSignature,bagSwap } from './bag_rules.js';
import {richBattleHud,setRichBattleHud} from './battle_hud_rules.js';
import {BAG_ICONS_UI,bagRich,setBagRich,bagHeading,armorKind,gearCandidates} from './bag_ui_rules.js';
const N='lanternmap:', INIT=N+'initialized_v2';
const allowed=p=>{try{return world.getDynamicProperty(INIT)===true&&p.isValid&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&(p.getComponent('minecraft:health')?.currentValue??0)>0}catch{return false}};
const inv=p=>p.getComponent('minecraft:inventory')?.container;
const read=p=>{const c=inv(p);return c?Array.from({length:c.size},(_,slot)=>({slot,item:c.getItem(slot)})):[]};
const name=it=>it?.nameTag||BAG_LABELS[it?.typeId]||it?.typeId?.split(':').at(-1)?.replaceAll('_',' ')||'--';
const desc=it=>it?name(it)+' x'+it.amount+(it.getComponent('minecraft:durability')?'  '+(it.getComponent('minecraft:durability').maxDurability-it.getComponent('minecraft:durability').damage)+'/'+it.getComponent('minecraft:durability').maxDurability:''):'--';
const keys=['combat','food','material','quest','other'], labels={combat:'武器・道具',food:'食べ物・薬',material:'素材・ブロック',quest:'大切なもの',other:'その他'};
const add=(f,label,it)=>{const icon=BAG_ICONS[it?.typeId];if(icon)f.button(label,icon);else f.button(label)};
const equipSlots=[[EquipmentSlot.Head,'頭'],[EquipmentSlot.Chest,'体'],[EquipmentSlot.Legs,'足'],[EquipmentSlot.Feet,'くつ'],[EquipmentSlot.Mainhand,'右手'],[EquipmentSlot.Offhand,'左手']];
export function fieldBagSnapshot(p){const c=inv(p),eq=p.getComponent('minecraft:equippable');if(!c||!eq)return null;return {size:c.size,used:read(p).filter(r=>r.item).length,selected:p.selectedSlotIndex,armor:eq.totalArmor??null,equipment:equipSlots.map(([k,n])=>({slot:k,label:n,item:bagSignature(eq.getEquipment(k))})),slots:read(p).map(r=>({slot:r.slot,item:bagSignature(r.item),category:r.item?bagCategory(r.item.typeId):null}))}}
export function moveBagToHotbar(p,from,to,expectedSource,expectedTarget){if(!allowed(p))return 'unavailable';const c=inv(p);if(!c)return 'unavailable';const r=bagSwap(c,from,to,expectedSource,expectedTarget);if(r==='ok')p.selectedSlotIndex=to;return r}
// Selection and redistribution use the real inventory only. The subsequent
// vanilla Use action equips armor; we never synthesize or duplicate a stack.
export function prepareBagGear(p,kind,from,to,source,target){
 if(!allowed(p))return 'unavailable';const c=inv(p);if(!c||!Number.isInteger(from)||from<0||from>=c.size)return 'invalid';
 const it=c.getItem(from);if(it?.amount!==1||armorKind(it.typeId)!==kind||['slot','inventory'].includes(it.lockMode)||bagSignature(it)!==source)return 'stale';
 if(from<9){if(to!==from)return 'invalid';p.selectedSlotIndex=from;return p.selectedSlotIndex===from?'ok':'uncertain'}
 return moveBagToHotbar(p,from,to,source,target)
}
export function installFieldBag({openForms,blocked=()=>false}){
 const requests=new Map();
 function grant(p){if(!allowed(p))return;const result=mapGrant(p,id=>new ItemStack(id,1),BAG_ITEM);if(result==='granted')sendReadable(p,'旅のバッグを手に入れた。バッグを持って開くと、持ち物と装備を確認できる。')}
 async function open(p){const k='player:'+p.name;if(!allowed(p)||blocked(p)||openForms.has(k))return;openForms.add(k);
 try{for(let count=0;count<16&&allowed(p)&&!blocked(p);count++){
  const c=inv(p),rows=read(p),eq=p.getComponent('minecraft:equippable');if(!c||!eq)break;
  const hp=p.getComponent('minecraft:health'),hunger=p.getComponent('minecraft:player.hunger');
  const f=new ReadableForm(ActionFormData).title(bagHeading('旅のバッグ',bagRich(p))).body('HP '+Math.ceil(hp?.currentValue??0)+'/'+Math.ceil(hp?.effectiveMax??20)+'   食料 '+Math.ceil(hunger?.currentValue??0)+'/20   防御 '+(eq.totalArmor??0)+'\n持ち物 '+rows.filter(r=>r.item).length+'/'+c.size+'   手持ち：'+name(eq.getEquipment(EquipmentSlot.Mainhand)));

  for(const cat of keys)f.button(labels[cat]+'  '+rows.filter(r=>r.item&&bagCategory(r.item.typeId)===cat).length,BAG_ICONS_UI[cat]);
  f.button('装備を確認・準備',BAG_ICONS_UI.equipment).button('画面設定',BAG_ICONS_UI.settings).button('閉じる',BAG_ICONS_UI.close);
  const pick=await f.show(p);if(pick.canceled||pick.selection===7||!allowed(p)||blocked(p))break;
  if(pick.selection===6){
   const h=new ReadableForm(ActionFormData).title('画面設定').body('戦闘：'+(richBattleHud(p)?'リッチ':'標準')+'\nバッグ：'+(bagRich(p)?'専用ヘッダー':'標準')+'\n見づらい場合は標準に戻そう。').button('リッチ戦闘表示').button('標準戦闘表示').button('専用バッグ表示（試作）').button('標準バッグ表示').button('戻る');
   const v=await h.show(p);if(!v.canceled&&allowed(p)&&!blocked(p)){if(v.selection===0||v.selection===1){if(setRichBattleHud(p,v.selection===0))sendReadable(p,'戦闘HUDの表示設定を変更した。')}if(v.selection===2||v.selection===3){if(setBagRich(p,v.selection===2))sendReadable(p,'バッグの表示設定を変更した。')}}continue
  }
  if(pick.selection===5){
   const equipment=equipSlots.slice(0,4);
   const g=new ReadableForm(ActionFormData).title(bagHeading('装備',bagRich(p))).body('防御 '+(eq.totalArmor??'--')+'  防具強度 '+(eq.totalToughness??'--')+'\n右手：'+desc(eq.getEquipment(EquipmentSlot.Mainhand))+'\n左手：'+desc(eq.getEquipment(EquipmentSlot.Offhand))+'\n部位を選ぶとバッグの装備候補を表示する。');
   for(const [slot,label] of equipment){const it=eq.getEquipment(slot);add(g,label+'：'+desc(it),it)}g.button('戻る',BAG_ICONS_UI.close);
   const choice=await g.show(p);if(choice.canceled||!allowed(p)||blocked(p)||!equipment[choice.selection])continue;
   const [kind,label]=equipment[choice.selection],matches=gearCandidates(read(p),kind);
   const q=new ReadableForm(ActionFormData).title(label+'の装備').body('いま：'+desc(eq.getEquipment(kind))+'\n'+(matches.length?'選んだ装備を手元に準備する。次に使用ボタンを押そう。':'バッグには装備候補がない。'));
   for(const r of matches)add(q,desc(r.item),r.item);q.button('戻る',BAG_ICONS_UI.close);
   const chosen=await q.show(p),r=!chosen.canceled?matches[chosen.selection]:null;if(!r||!allowed(p)||blocked(p))continue;
   const sig=bagSignature(r.item);let target=r.slot<9?{slot:r.slot,item:c.getItem(r.slot)}:null;
   if(!target){
    const opts=read(p).filter(t=>t.slot<9&&t.item?.lockMode!=='inventory'&&t.item?.lockMode!=='slot');
    const empty=opts.find(t=>!t.item);if(empty)target=empty;
    else {const t=new ReadableForm(ActionFormData).title('装備を手元に準備').body('入れ替えるマスを選ぼう。');for(const o of opts)add(t,(o.slot+1)+'：'+desc(o.item),o.item);t.button('戻る');const z=await t.show(p);if(!z.canceled)target=opts[z.selection]}
   }
   if(!target||!allowed(p)||blocked(p))continue;
   const result=prepareBagGear(p,kind,r.slot,target.slot,sig,bagSignature(target.item));
   if(result==='ok'){sendReadable(p,name(r.item)+'を手元に準備した。使用ボタンを押すと装備できる。');return}
   sendReadable(p,'持ち物が変わったため、もう一度選んでね。');continue
  }
  const cat=keys[pick.selection];if(!cat)break;const entries=read(p).filter(r=>r.item&&bagCategory(r.item.typeId)===cat);const g=new ReadableForm(ActionFormData).title(labels[cat]).body('使う道具を選ぼう。');
  for(const r of entries)add(g,(r.slot<9?'手元 '+(r.slot+1)+' ':'')+desc(r.item),r.item);g.button('戻る');
  const choose=await g.show(p);const r=!choose.canceled?entries[choose.selection]:null;if(!r||!allowed(p)||blocked(p))continue;
  const expected=bagSignature(r.item);if(r.slot<9){if(bagSignature(c.getItem(r.slot))===expected){p.selectedSlotIndex=r.slot;return}continue}
  const targets=read(p).filter(t=>t.slot<9&&t.item?.lockMode!=='inventory'&&t.item?.lockMode!=='slot');if(!targets.length)continue;
  const h=new ReadableForm(ActionFormData).title('手元に移す').body(desc(r.item)+'\n入れ替えるマスを選ぼう。');for(const t of targets)add(h,(t.slot+1)+'：'+desc(t.item),t.item);h.button('戻る');
  const t=await h.show(p),target=!t.canceled?targets[t.selection]:null;if(!target||!allowed(p)||blocked(p))continue;
  const result=moveBagToHotbar(p,r.slot,target.slot,expected,bagSignature(target.item));if(result==='ok'){sendReadable(p,name(r.item)+'を手元に移した。');return}sendReadable(p,'持ち物が変わったため、もう一度選んでね。');
 }}catch{}finally{openForms.delete(k)}}
 function request(p){if(!allowed(p)||blocked(p)||openForms.has('player:'+p.name)||(requests.get(p.id)??0)>system.currentTick)return false;requests.set(p.id,system.currentTick+10);system.run(()=>open(p));return true}
 system.beforeEvents.startup.subscribe(e=>e.itemComponentRegistry.registerCustomComponent(N+'open_field_bag',{onUse:e=>request(e.source),onUseOn:e=>request(e.source)}));
 world.afterEvents.itemUse.subscribe(e=>{if(e.itemStack?.typeId===BAG_ITEM)request(e.source)});
 world.afterEvents.playerSpawn.subscribe(e=>system.runTimeout(()=>{try{grant(e.player)}catch{}},100));
 system.runInterval(()=>{const ps=world.getAllPlayers(),ids=new Set(ps.map(p=>p.id));for(const k of requests.keys())if(!ids.has(k))requests.delete(k);for(const p of ps)try{grant(p)}catch{}},200);
 return {grant,request};
}
