import {world} from '@minecraft/server';
import {OLD_SETTLEMENT_ROOMS as P} from './old_settlement_rooms_plan.js';
import {exactSite} from './exact_site.js';
import {valleyGroveReady} from './valley_grove.js';
import {homeInteriorStatus} from './home_interior.js';
import {typeAt,canSee} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {towaWaterworkProgress} from './towa_waterwork.js';
import {oldSettlementReceipt,oldSettlementTransition,oldSettlementWitness,OLD_SETTLEMENT_WITNESS_KEY as W} from './old_settlement_rules.js';
const N='lanternmap:',R=N+'old_settlement.player.v1.',K=N+'old_settlement.rooms.v1',q=a=>({x:a[0],y:a[1],z:a[2]}),d=()=>world.getDimension('overworld'),over=dim=>['overworld','minecraft:overworld'].includes(dim?.id),same=(p,a)=>p?.x===a[0]&&p.y===a[1]&&p.z===a[2],who=p=>p.name.normalize('NFC').toLowerCase(),raw=k=>world.getDynamicProperty(k),pk=p=>R+encodeURIComponent(who(p)),receipt=p=>oldSettlementReceipt(raw(pk(p)),who(p));
function save(k,s){try{const v=JSON.stringify(s);world.setDynamicProperty(k,v);return raw(k)===v}catch{return false}}
const intersects=p=>P.edits.some(a=>Math.abs(p.x-(a[0]+.5))<.85&&Math.abs(p.z-(a[2]+.5))<.85&&p.y<a[1]+1.15&&p.y+2>a[1]);
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:79,y:73,z:2},maxDistance:32}).some(e=>intersects(e.location));
const site=exactSite(P,{key:K,label:'old settlement home and public workshop',prerequisite:()=>valleyGroveReady()&&homeInteriorStatus(world).status==='complete',occupied});
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
export const oldSettlementInstall=site.install;
export const oldSettlementProtected=(p,dim)=>p&&over(dim)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export const oldSettlementFacilities=()=>site.ready()?{rests:[],signs:[{...q(P.sign),type:N+'workshop_sign',text:'【旧宿場の共同工房】誰でも使える作業台。道具、装備、建材をクラフトできる。'}]}:{rests:[],signs:[]};
export function oldSettlementStatus(){const dim=d();return {...site.status(),edits:P.edits.length,physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,walkable:P.walk.filter(a=>typeAt(dim,q(a))==='minecraft:air'&&typeAt(dim,{x:a[0],y:a[1]+1,z:a[2]})==='minecraft:air').length,totalWalk:P.walk.length,record:typeAt(dim,q(P.record)),bench:typeAt(dim,q(P.bench)),witness:!!oldSettlementWitness(raw(W))}}
const eligible=p=>{try{return p.isValid&&p.typeId==='minecraft:player'&&over(p.dimension)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&(p.getComponent('minecraft:health')?.currentValue??0)>0}catch{return false}};
export function oldSettlementBlock(b){return site.ready()&&over(b?.dimension)&&same(b.location,P.record)&&b.typeId===N+'survey_tag'}
export function oldSettlementProgress(p){try{return site.ready()?receipt(p):null}catch{return null}}
export function oldSettlementTap(p,b){try{
 if(!eligible(p)||!oldSettlementBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 const r=receipt(p);if(!r)return false;
 if(r.phase==='new'){const n=oldSettlementTransition(r,'read',true);if(!n||!save(pk(p),n))return false}
 sendReadable(p,'作業日誌：昨日まで一緒に配管を点検していた人が、今朝からいない。名前の欄だけが消えている。最後の仕事は谷の集水場だった。');
 if(towaWaterworkProgress(p)?.phase==='read')sendReadable(p,'地下水路の記録と同じ印がある。');
 if(r.phase!=='reported')sendReadable(p,'薬草房のユノなら、この印を知っているかもしれない。');return true;
}catch{return false}}
export function oldSettlementCanReport(p){return oldSettlementProgress(p)?.phase==='read'}
export function oldSettlementReport(p,e){try{
 if(!eligible(p)||!oldSettlementCanReport(p)||!e?.isValid||e.typeId!==N+'resident'||!e.getTags().includes(N+'npc.yuno')||e.getProperty(N+'lying')!==false||p.dimension.id!==e.dimension.id||Math.hypot(p.location.x-e.location.x,p.location.y-e.location.y,p.location.z-e.location.z)>4||!canSee(p.dimension,p.location,e.location))return false;
 const n=oldSettlementTransition(receipt(p),'report',true);if(!n)return false;
 const old=raw(W);if(old===undefined){if(!save(W,{v:1,who:who(p),fact:'old-settlement-duty-book'}))return false}else if(!oldSettlementWitness(old))return false;
 if(!save(pk(p),n))return false;
 sendReadable(p,'ユノ：その印は、谷の水を管理していた作業員たちのもの。地図から道を消したときとは違う。名前だけが消えているなんて、変だね。');
 sendReadable(p,'ユノ：南の橋の下から集水場へ行ける。あの人が最後に何をしていたのか、手がかりを探してみて。');return true;
}catch{return false}}
export function oldSettlementCue(p){try{if(eligible(p)&&site.ready()&&typeAt(p.dimension,q(P.record))===N+'survey_tag'&&visibleBlock(p,q(P.record),.35,3.2))return '古い作業日誌：タップ';return null}catch{return null}}
export function oldSettlementSummary(p){const r=oldSettlementProgress(p);return r?.phase==='reported'?'\n旧宿場：ユノに日誌を見せた。南の橋の下の集水場に、行方の手がかりがありそうだ。':r?.phase==='read'?'\n旧宿場：名前の消えた作業日誌を見つけた。薬草房のユノに見せよう。':''}
