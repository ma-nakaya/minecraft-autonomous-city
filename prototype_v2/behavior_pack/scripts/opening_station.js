import {world,system} from '@minecraft/server';
import {exactSite} from './exact_site.js';
import {OPENING_STATION_PLAN as P} from './opening_station_plan.js';
import {stationKey,stationRead,stationNext,stationGoal,liveLamp} from './opening_station_rules.js';
import {typeAt,canSee} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',INIT=N+'initialized_v2',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),center={x:-3.5,y:71,z:12.5},same=(b,q)=>!!b&&b.location.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2],over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const cells=new Set(P.edits.map(q=>q.slice(0,3).join(','))),near=(p,q,r)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<=r;
function signal(d){try{const l=d.getBlock(pos(P.lever)),wire=d.getBlock(pos(P.wire)),lamp=typeAt(d,pos(P.lamp)),tag=typeAt(d,pos(P.tag));if(l?.typeId!=='minecraft:lever'||wire?.typeId!=='minecraft:redstone_wire'||tag!==N+'faded_tag'||typeAt(d,pos(P.switch))!==N+'opening_switch'||!['minecraft:redstone_lamp','minecraft:lit_redstone_lamp'].includes(lamp))return null;const on=l.permutation.getState('open_bit'),power=wire.permutation.getState('redstone_signal');return typeof on==='boolean'&&Number.isInteger(power)?{on,power,lamp}:null}catch{return null}}
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:center,maxDistance:9}).some(e=>{const p=e.location;return [-1,0,1,2].some(i=>cells.has([Math.floor(p.x),Math.floor(p.y+i),Math.floor(p.z)].join(',')))});
const site=exactSite(P,{key:N+'opening.station.install.v1',label:'opening delivery station',prerequisite:()=>world.getDynamicProperty(INIT)===true,occupied,validate:d=>{const s=signal(d);return s?.on===false&&s.power===0&&s.lamp==='minecraft:redstone_lamp'}});
export const stationInstall=site.install,stationReady=site.ready;
export function stationStatus(){return {...site.status(),signal:signal(dim())}}
export function stationPlayer(p){try{const k=stationKey(p.name);return k?stationRead(world.getDynamicProperty(k),p.name):null}catch{return null}}
function save(p,s){const k=stationKey(p.name),raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
function glint(p,q){try{p.spawnParticle(N+'opening_glint',{x:q[0]+.5,y:q[1]+.8,z:q[2]+.5})}catch{}}
export function stationGoalFor(p){if(!stationReady()||!over(p.dimension)||!near(p.location,center,28))return null;return stationGoal(stationPlayer(p),signal(p.dimension))}
export function stationBlock(b){return stationReady()&&over(b?.dimension)&&(same(b,P.lever)&&b.typeId==='minecraft:lever'||same(b,P.switch)&&b.typeId===N+'opening_switch'||same(b,P.tag)&&b.typeId===N+'faded_tag')}
export const stationProtected=b=>stationReady()&&over(b?.dimension)&&cells.has([b.location.x,b.location.y,b.location.z].join(','));
export const stationPlaceProtected=(q,d)=>over(d)&&stationReady()&&q.x>=-6&&q.x<=-2&&q.y>=70&&q.y<=74&&q.z>=11&&q.z<=14;
export function stationTap(p,b){
 if(!stationBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 const s=signal(p.dimension);if(!s){sendReadable(p,'配達台の灯を確認できません。');return false}
 if(same(b,P.lever)||same(b,P.switch)){const live=p.dimension.getBlock(pos(P.lever));live.setPermutation(live.permutation.withState('open_bit',!s.on));return live.permutation.getState('open_bit')===!s.on}
 if(!liveLamp(s)){sendReadable(p,'暗くて読めない。近くのスイッチで灯をつけよう。');return true}
 const old=stationPlayer(p);if(!old){sendReadable(p,'調査の記録を確認できません。');return false}
 if(old.phase==='new'){const next=stationNext(old,'inspect',liveLamp(s));if(!next||!save(p,next))return false}
 sendReadable(p,'灯に照らされた荷札。宛名だけが不自然に消え、裏に「ナギへ」と残っている。ナギに知らせよう。');return true
}
export function stationCue(p){
 const goal=stationGoalFor(p);if(!goal)return null;
 if(goal==='light'){glint(p,P.switch);return '配達台の灯をつけよう（広場の左）'}
 if(goal==='inspect'){glint(p,P.tag);return '灯の下の荷札をタップ'}
 try{const e=p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:20}).find(e=>e.getTags().includes(N+'npc.nagi')&&canSee(p.dimension,p.location,e.location));if(e)glint(p,[e.location.x-.5,e.location.y+1.6,e.location.z-.5])}catch{}
 return 'ナギに荷札のことを知らせよう'
}
