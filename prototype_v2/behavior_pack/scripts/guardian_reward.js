import {claimPhysicalPrize} from './physical_prize.js';
import {world,ItemStack,EnchantmentTypes} from '@minecraft/server';
import {GUARDIAN_REWARD_PLAN as P} from './guardian_reward_plan.js';
import {shrinePhysicalReady} from './trial_shrine.js';
import {readTrial,playable,principal} from './trial_rules.js';
import {exactSite} from './exact_site.js';
import {guardianRewardReceipt,guardianRewardProof} from './guardian_reward_rules.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',K=N+'guardian.reward.site.v1',R=N+'guardian.reward.player.v1.',ITEM=N+'tide_hood',q=a=>({x:a[0],y:a[1],z:a[2]}),loc=q(P.cache),d=()=>world.getDimension('overworld'),over=dim=>['overworld','minecraft:overworld'].includes(dim?.id),same=p=>p?.x===loc.x&&p.y===loc.y&&p.z===loc.z,raw=k=>world.getDynamicProperty(k),pk=(p,proof)=>R+encodeURIComponent(principal(p))+'.'+proof.gen;
const site=exactSite(P,{key:K,label:'guardian reward cache',prerequisite:()=>shrinePhysicalReady()&&readTrial(world)?.encounter===null,occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:5.5,y:57.5,z:17.5},maxDistance:1.7}).length>0});
const saved=(key,s)=>{try{const v=JSON.stringify(s);world.setDynamicProperty(key,v);return raw(key)===v}catch{return false}};
export const guardianRewardInstall=site.install;
export const guardianRewardProtected=(p,dim)=>over(dim)&&same(p)&&(site.ready()||site.read()?.phase==='installing');
export function guardianRewardStatus(){return {...site.status(),physical:typeAt(d(),loc),edits:P.edits.length}}
export function guardianRewardBlock(b){return site.ready()&&over(b?.dimension)&&same(b.location)&&b.typeId===N+'cache'}
export function guardianRewardProgress(p){try{const proof=guardianRewardProof(readTrial(world),principal(p));return proof?guardianRewardReceipt(raw(pk(p,proof)),principal(p),proof.gen):null}catch{return null}}
const prize=i=>{try{return i?.typeId===ITEM&&i.amount===1&&i.getComponent('minecraft:enchantable')?.getEnchantment('minecraft:respiration')?.level===1&&i.getComponent('minecraft:durability')?.damage===0}catch{return false}};
function make(){const it=new ItemStack(ITEM,1),e=it.getComponent('minecraft:enchantable'),t=EnchantmentTypes.get('minecraft:respiration');if(!e||!t||!e.canAddEnchantment({type:t,level:1}))return null;e.addEnchantment({type:t,level:1});return prize(it)?it:null}
export function guardianRewardTap(p,b){try{
 if(!playable(p)||!guardianRewardBlock(b)||!visibleBlock(p,loc,.35,3.4))return false;
 const proof=guardianRewardProof(readTrial(world),principal(p));if(!proof){sendReadable(p,'古門の守り手との試練を終えると、この箱を開けられる。');return true}
 const key=pk(p,proof),result=claimPhysicalPrize({raw:raw(key),who:principal(p),gen:proof.gen,inv:p.getComponent('minecraft:inventory')?.container,save:s=>saved(key,s),make,isPrize:prize});
 const message={done:'守り手からの装備は受け取り済み。',full:'バッグに空きを作ろう。',uncertain:'受け取り記録を確認中。もう一つは出さないよ。',awarded:'潮守りのフードを手に入れた！ 潜水中の息が長く続く頭装備だ。'}[result];if(!message)return false;sendReadable(p,message);return true;
}catch{return false}}
export function guardianRewardCue(p){try{return site.ready()&&playable(p)&&Math.hypot(p.location.x-5.5,p.location.y-57.5,p.location.z-17.5)<4&&visibleBlock(p,loc,.35,3.4)?'守り手の報酬箱：タップ':null}catch{return null}}
