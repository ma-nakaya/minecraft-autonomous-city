import {world,system,EquipmentSlot,GameMode} from '@minecraft/server';
import {resetKey,resetPrincipal,resetPlan} from './personal_reset_rules.js';
import {LAYOUT} from './layout.js';
import {clearAt} from './navigation.js';
import {hungerSnapshot,writeHunger} from './hunger_rules.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',dim=()=>world.getDimension('overworld');
function read(who){const v=world.getDynamicProperty(resetKey(who));if(v===undefined)return null;try{const s=JSON.parse(v);return s?.v===1&&s.who===who&&['preparing','world_done','done'].includes(s.phase)?s:undefined}catch{return undefined}}
function save(s){const raw=JSON.stringify(s);world.setDynamicProperty(resetKey(s.who),raw);return world.getDynamicProperty(resetKey(s.who))===raw}
export function preparePersonalReset(input){try{const who=resetPrincipal(input);if(!who||world.getAllPlayers().length!==0)return {ok:false,reason:'players present or invalid'};const old=read(who);if(old!==null)return {ok:false,reason:'reset already reserved',state:old?.phase};const archive='archive-reset-'+who+'-'+Date.now(),edits=resetPlan(world,who,archive);if(!clearAt(dim(),LAYOUT.arrival))return {ok:false,reason:'arrival not clear'};const s={v:1,who,archive,phase:'preparing',count:edits.length};if(!save(s))throw Error('reservation unverified');
 for(const e of edits){if(world.getDynamicProperty(e.key)!==e.before)throw Error('preimage changed');world.setDynamicProperty(e.key,e.after);if(world.getDynamicProperty(e.key)!==e.after)throw Error('reset write unverified '+e.key)}
 if(!save({...s,phase:'world_done'}))throw Error('reset commit uncertain');return {ok:true,state:'world_done',changed:edits.length};
 }catch(e){console.warn('[lanternmap] personal reset stage failure '+String(e).slice(0,180));return {ok:false,reason:String(e).slice(0,160)}}}
export const personalResetStatus=input=>{const who=resetPrincipal(input),s=who&&read(who);return s?{state:s.phase,count:s.count}:null};
const slots=[EquipmentSlot.Head,EquipmentSlot.Chest,EquipmentSlot.Legs,EquipmentSlot.Feet,EquipmentSlot.Offhand];
export function applyPersonalReset(p){try{const who=resetPrincipal(p.name),s=who&&read(who);if(s?.phase!=='world_done')return s?.phase==='preparing'?false:true;
 const d=dim();if(!clearAt(d,LAYOUT.arrival))throw Error('arrival occupied');const inv=p.getComponent('minecraft:inventory')?.container,eq=p.getComponent('minecraft:equippable');if(!inv||!eq)throw Error('inventory unobserved');
 inv.clearAll();for(const slot of slots)eq.setEquipment(slot,undefined);if(Array.from({length:inv.size},(_,i)=>inv.getItem(i)).some(x=>x!==undefined)||slots.some(slot=>eq.getEquipment(slot)!==undefined))throw Error('inventory not empty');
 for(const id of p.getDynamicPropertyIds())if(id.startsWith(N)){p.setDynamicProperty(id,undefined);if(p.getDynamicProperty(id)!==undefined)throw Error('player property unchanged')}
 for(const tag of p.getTags())if(tag.startsWith(N))p.removeTag(tag);
 try{p.resetLevel()}catch{}for(const e of p.getEffects())p.removeEffect(e.typeId);
 const health=p.getComponent('minecraft:health');if(health)health.setCurrentValue(health.effectiveMax??health.defaultValue);const h=hungerSnapshot(p);if(h)writeHunger(h,h.max);
 p.setGameMode(GameMode.adventure??GameMode.Adventure);p.teleport(LAYOUT.arrival,{dimension:d});p.setSpawnPoint({dimension:d,...LAYOUT.arrival});if(p.dimension.id!==d.id||Math.hypot(p.location.x-LAYOUT.arrival.x,p.location.y-LAYOUT.arrival.y,p.location.z-LAYOUT.arrival.z)>1)throw Error('arrival transfer unverified');
 if(!save({...s,phase:'done'}))throw Error('reset receipt uncertain');console.log('[lanternmap] personal reset complete');sendReadable(p,'最初から冒険を始められるようにしたよ。');return true;
 }catch(e){console.warn('[lanternmap] personal reset login failure '+String(e).slice(0,160));return false}}
