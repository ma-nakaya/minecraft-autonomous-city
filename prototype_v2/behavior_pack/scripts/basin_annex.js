import {world,system} from '@minecraft/server';
import {BASIN_ANNEX_PLAN as P} from './basin_annex_plan.js';
import {exactSite} from './exact_site.js';
import {basinReady} from './sky_basin.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner} from './trade_inventory.js';
const N='lanternmap:',A='minecraft:air',M=N+'metal',dim=()=>world.getDimension('overworld'),STATE=N+'basin.annex.gate.v1',DISC=N+'basin.annex.discovery.v1.';
const pos=q=>({x:q[0],y:q[1],z:q[2]}),key=q=>q.slice(0,3).join(','),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2];
const cells=new Set(P.edits.map(key)),room={x:46,y:52,z:-18},type=(d,q)=>typeAt(d,pos(q)),gate=d=>P.gate.map(q=>type(d,q));
function readSignal(d,q,w){try{const l=d.getBlock(pos(q)),b=d.getBlock(pos(w.at(-1)));if(l?.typeId!=='minecraft:lever'||!w.every(v=>type(d,v)==='minecraft:redstone_wire'))return null;const on=l.permutation.getState('open_bit'),power=b.permutation.getState('redstone_signal');return typeof on==='boolean'&&Number.isInteger(power)&&power>=0&&power<=15?{on,power}:null}catch{return null}}
const signals=d=>[readSignal(d,P.leverA,P.wireA),readSignal(d,P.leverB,P.wireB)];
const initial=d=>gate(d).every(t=>t===M)&&signals(d).every(s=>s&&!s.on&&s.power===0);
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:room,maxDistance:28}).some(e=>{const p=e.location;return [-1,0,1,2].some(i=>cells.has([Math.floor(p.x),Math.floor(p.y+i),Math.floor(p.z)].join(','))) });
const site=exactSite(P,{key:N+'basin.annex.install.v1',label:'basin annex',prerequisite:basinReady,occupied,validate:initial});
export const annexInstall=site.install,annexReady=site.ready;
function read(){const raw=world.getDynamicProperty(STATE);if(raw===undefined)return {v:1,phase:'closed'};try{const s=JSON.parse(raw);return s?.v===1&&['closed','opening','open'].includes(s.phase)?s:null}catch{return null}}
function save(k,v){const raw=JSON.stringify(v);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
let health='idle',writes=0;
function mark(s){if(s!==health){health=s;console.log('[lanternmap] basin annex gate '+s)}}
function near(p,q=room,r=12){const t=p.location;return p.dimension.id===dim().id&&Math.hypot(t.x-q.x,t.y-q.y,t.z-q.z)<r}
function update(){const d=dim(),s=read(),g=gate(d),ss=signals(d);if(!s){mark('corrupt');return}if(g.some(t=>t===null)||ss.some(v=>!v)){mark('unloaded or altered');return}if(s.phase==='open'){mark(g.every(v=>v===A)?'open':'open record mismatch');return}if(!g.every(t=>t===M||s.phase==='opening'&&t===A)){mark('gate altered');return}if(!ss.every(x=>x.on&&x.power>0)){mark(s.phase==='opening'?'waiting for both signals':'closed');return}if(s.phase==='closed'&&!save(STATE,{v:1,phase:'opening'})){mark('write uncertain');return}for(const q of P.gate){const b=d.getBlock(pos(q));if(!b||![M,A].includes(b.typeId))return;if(b.typeId===M){b.setType(A);if(type(d,q)!==A)return;writes++}}if(gate(d).every(v=>v===A)&&save(STATE,{v:1,phase:'open'}))mark('open')}
system.runInterval(()=>{if(annexReady()&&world.getAllPlayers().some(p=>near(p)))try{update()}catch{mark('check failed')}},10);
export function annexBlock(b){return annexLeverBlock(b)||annexSwitchBlock(b)||!!b&&annexReady()&&b.dimension.id===dim().id&&b.typeId===N+'survey_tag'&&(same(b,P.clue)||same(b,P.record))}
function annexSwitchBlock(b){return !!b&&annexReady()&&b.dimension.id===dim().id&&((b.typeId===N+'cistern_intake'&&same(b,P.switchA))||(b.typeId===N+'cistern_outlet'&&same(b,P.switchB)))}
export function annexLeverBlock(b){return !!b&&annexReady()&&b.dimension.id===dim().id&&b.typeId==='minecraft:lever'&&(same(b,P.leverA)||same(b,P.leverB))}
export function annexProtected(b){return !!b&&annexReady()&&b.dimension.id===dim().id&&cells.has(key([b.location.x,b.location.y,b.location.z]))}
export function annexPlaceProtected(q){return annexReady()&&q.x>=42&&q.x<=50&&q.z>=-22&&q.z<=-14&&q.y>=51&&q.y<=55}
export function annexTap(p,b){if(!annexBlock(b)||!visibleBlock(p,b.location,.35,4))return false;if(annexLeverBlock(b)||annexSwitchBlock(b)){const q=same(b,P.switchA)||same(b,P.leverA)?P.leverA:P.leverB,live=p.dimension.getBlock(pos(q)),on=live?.permutation?.getState('open_bit');if(live?.typeId!=='minecraft:lever'||typeof on!=='boolean')return false;live.setPermutation(live.permutation.withState('open_bit',!on));return live.permutation.getState('open_bit')===!on}if(same(b,P.clue)){sendReadable(p,'ここには二人分の作業道具が残っている。奥の保管室は、離れた二つの操作盤から電気が届くと開く。レバーの横のハンドルをタップしよう。');return true}if(read()?.phase!=='open'||!gate(dim()).every(t=>t===A)){sendReadable(p,'まず二つのレバーを探そう。');return true}const who=owner(p),k=DISC+encodeURIComponent(who);const old=world.getDynamicProperty(k);if(old!==undefined&&old!==who){sendReadable(p,'記録を確認できない。');return true}if(old===undefined){world.setDynamicProperty(k,who);if(world.getDynamicProperty(k)!==who)return true}sendReadable(p,'【作業小屋の記録】道具は二人分。最後の記録には「知らない人が奥の装置に触れた。次の日、昨日まで隣にいた人の名前が思い出せない」と書かれている。誰かがここで暮らしていた痕跡だ。');return true}
export const annexSummary=p=>annexReady()&&world.getDynamicProperty(DISC+encodeURIComponent(owner(p)))===owner(p)?'\n天空の谷：作業小屋に残された不可解な記録を発見。':'';
export function annexCue(p){if(!annexReady()||!near(p,room,10))return null;for(const q of [P.switchA,P.switchB])if(visibleBlock(p,pos(q),.35,3))return '操作盤：タップ';for(const q of [P.clue,P.record])if(visibleBlock(p,pos(q),.35,4))return '作業小屋の記録：タップ';if(near(p,room,6)&&read()?.phase!=='open')return health==='open record mismatch'||health==='gate altered'?'保管室の設備を確認できない':'保管室：二つの操作盤を探す';return null}
export function annexStatus(){const d=dim();return {...site.status(),state:read(),gate:gate(d),signals:signals(d),gateHealth:health,gateWrites:writes}}
