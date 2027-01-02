import {world,ItemStack} from '@minecraft/server';
import {COAST_APPROACH as P} from './coast_approach_plan.js';
import {coastReady} from './coast.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
import {playable,principal} from './trial_rules.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {guardianRewardReceipt} from './guardian_reward_rules.js';
import {claimPhysicalPrize} from './physical_prize.js';
const N='lanternmap:',K=N+'coast.approach.site.v1',R=N+'coast.approach.reward.v1.',ITEM=N+'breathing_elixir',q=a=>({x:a[0],y:a[1],z:a[2]}),loc=q(P.cache),d=()=>world.getDimension('overworld'),over=dim=>['overworld','minecraft:overworld'].includes(dim?.id),same=p=>p?.x===loc.x&&p.y===loc.y&&p.z===loc.z,pk=p=>R+encodeURIComponent(principal(p));
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:0,y:59,z:-41},maxDistance:34}).some(e=>P.edits.some(a=>Math.abs(e.location.x-(a[0]+.5))<.9&&Math.abs(e.location.z-(a[2]+.5))<.9&&e.location.y<a[1]+1.2&&e.location.y+2>a[1]));
const site=exactSite(P,{key:K,label:'coastal slope outcrops and supply ledge',prerequisite:coastReady,occupied});
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
export const coastApproachInstall=site.install;
export const coastApproachProtected=(p,dim)=>p&&over(dim)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
const walk=(dim,a)=>typeAt(dim,q(a))==='minecraft:air'&&typeAt(dim,{...q(a),y:a[1]+1})==='minecraft:air'&&['lanternmap:ground','lanternmap:stone','lanternmap:moss','lanternmap:path'].includes(typeAt(dim,{...q(a),y:a[1]-1}));
export function coastApproachStatus(){const dim=d();return {...site.status(),physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,edits:P.edits.length,features:P.features.length,walk:P.walk.filter(a=>walk(dim,a)).length,walkTotal:P.walk.length,ledge:P.ledgeWalk.filter(a=>walk(dim,a)).length,ledgeTotal:P.ledgeWalk.length,cache:typeAt(dim,loc)}}
export function coastApproachBlock(b){return site.ready()&&over(b?.dimension)&&same(b.location)&&b.typeId===N+'cache'}
export function coastApproachProgress(p){try{return site.ready()?guardianRewardReceipt(world.getDynamicProperty(pk(p)),principal(p),1):null}catch{return null}}
export function coastApproachTap(p,b){try{
 if(!playable(p)||!coastApproachBlock(b)||!visibleBlock(p,loc,.35,3.4)||p.location.y<58.65)return false;
 const key=pk(p);const result=claimPhysicalPrize({raw:world.getDynamicProperty(key),who:principal(p),gen:1,inv:p.getComponent('minecraft:inventory')?.container,save:s=>{const v=JSON.stringify(s);world.setDynamicProperty(key,v);return world.getDynamicProperty(key)===v},make:()=>new ItemStack(ITEM,1),isPrize:i=>i?.typeId===ITEM&&i.amount===1});
 const line={awarded:'古い見張りの荷物から、水の息の薬を見つけた。海で役に立つけれど、ヌシの攻撃は防げない。',done:'見張りの荷物は調べた。',full:'バッグに空きを作ろう。',uncertain:'受け取り記録を確認中。'}[result];if(!line)return false;sendReadable(p,line);return true;
}catch{return false}}
export function coastApproachCue(p){try{return site.ready()&&playable(p)&&p.location.y>=58.65&&Math.hypot(p.location.x-loc.x-.5,p.location.y-loc.y-.5,p.location.z-loc.z-.5)<4&&visibleBlock(p,loc,.35,3.4)?'古い見張りの荷物：タップ':null}catch{return null}}
