import {captureSummon,readSummonLedger} from './summon_ledger.js';
import {readTreasureLedger} from './treasure.js';
import {tidalMissionProof} from './tidal_companion_rules.js';
import {sendReadable,ReadableForm} from './display_ja.js';
import {world,system,BlockVolume} from '@minecraft/server';
import {OCEAN_PLAN as P,OCEAN_SHA as SHA} from './ocean_plan.js';
import {journal,WATER,AIR} from './coast_rules.js';
import {ActionFormData} from '@minecraft/server-ui';
import {coastDiscoveries} from './coast_rules.js';
import {coastReady} from './coast.js';
import {typeAt,bodyClear} from './navigation.js';
import {seaArea,seaWet,currentZone,verifyOptions,channelOptions} from './ocean_rules.js';
const KEY='lanternmap:region.ground_sea.v1',dim=()=>world.getDimension('overworld');
const n=P.volumes.length,total=n+P.edits.length,over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const read=()=>journal(world.getDynamicProperty(KEY),SHA,total);
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let task=null,last='idle';
function report(code,detail=''){if(last!==code||code==='complete'){last=code;console.log('[lanternmap] ocean '+code+' '+detail)}}
function volume(a){return new BlockVolume({x:a[0],y:a[1],z:a[2]},{x:a[3],y:a[4],z:a[5]})}
function only(d,a,types){return !d.containsBlock(volume(a),{excludeTypes:types},false)}
function options(i,cursor,resume){return i<n?verifyOptions(P.volumes[i],i,cursor,resume,P.waterStart):channelOptions(P.edits[i-n],i-n,cursor,resume,n)}
function check(d,i,types){if(i<n)return only(d,P.volumes[i],types);const [x,y,z]=P.edits[i-n];return types.includes(typeAt(d,{x,y,z}))}
function set(d,i){if(i<n){const a=P.volumes[i];d.fillBlocks(volume(a),a[6]);return a[6]}const [x,y,z,_,t]=P.edits[i-n];const b=d.getBlock({x,y,z});if(!b)throw Error('sky gateway unloaded');b.setType(t);return t}
function exact(t){return t==='minecraft:water'?[...WATER]:[t]}
export const oceanReady=()=>read()?.phase==='complete';
export function oceanStatus(){const s=read();return {phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total,columns:P.columns,volumes:n,skyGate:P.edits.length,blocks:P.blocks,digest:SHA,task:task?.phase??null,checked:task?.check??null,health:last}}
export function beginOceanInstall(){
 if(!coastReady()){report('blocked','old coast absent');return false}
 if(world.getAllPlayers().length){report('occupied');return false}
 if(task)return false;const s=read();if(s===undefined){report('corrupt');return false}if(s?.phase==='complete'){report('complete','already installed');return true}
 task={phase:'preflight',check:0,record:s,resume:s?.cursor??0};report('preflight','ground air, sky gateway exact, verified prefix');return true
}
function tick(){
 if(!task)return;if(world.getAllPlayers().length){task=null;report('occupied','paused');return}
 const d=dim(),start=Date.now();let loops=0;
 try{while(task&&loops++<24&&Date.now()-start<7){
  if(task.phase==='preflight'){
   const i=task.check;if(i>=total){if(!task.record){const s={v:1,digest:SHA,phase:'installing',cursor:0};if(!save(s))throw Error('reservation');task.record=s}task.phase='install';report('install');continue}
   if(!check(d,i,options(i,task.resume,!!task.record))){task=null;report('conflict','preflight '+i);return}task.check++;continue
  }
  if(task.phase==='install'){
   const s=read();if(!s||s.phase!=='installing')throw Error('journal');const i=s.cursor;if(i>=total){task.phase='verify';task.check=0;report('verify');continue}
   if(!check(d,i,options(i,i,true))){task=null;report('conflict','write '+i);return}
   const t=set(d,i);if(!check(d,i,exact(t)))throw Error('write readback '+i);
   if(!save({...s,cursor:i+1}))throw Error('cursor');continue
  }
  const i=task.check;if(i>=total){const s=read();if(!save({...s,phase:'complete'}))throw Error('complete');task=null;report('complete',total+' volumes/cells');return}
  const t=i<n?P.volumes[i][6]:P.edits[i-n][4];if(!check(d,i,exact(t))){task=null;report('conflict','verify '+i);return}task.check++
 }}catch(e){task=null;report('blocked',String(e).slice(0,160))}
}
system.runInterval(tick,1);
export function oceanWaterSafe(p){return oceanReady()&&over(p.dimension)&&seaWet(p.location,typeAt(p.dimension,p.location))}
export function waterClear(d,p,r=.32,h=1.8){
 const ymax=Math.floor(p.y+h-.01);
 for(const dx of [-r,r])for(const dz of [-r,r])for(let y=Math.floor(p.y);y<=ymax;y++){
  const t=typeAt(d,{x:p.x+dx,y,z:p.z+dz});
  if(!WATER.has(t)&&!(y>=-24&&t===AIR))return false
 }return true
}
const currentWarn=new Map(),currentCool=new Map();
function currentDestination(d,target){
 for(const y of [Math.max(-41,Math.min(-26,target.y)),-28,-30,-26]){
  const p={...target,y};if(waterClear(d,p)&&seaWet(p,typeAt(d,p)))return p
 }return null
}
export function playCue(p,id,volume=.75){try{p.playSound('lanternmap.'+id,{volume,pitch:1});return true}catch{return false}}
export function oceanCurrentTick(){
 if(!oceanReady())return;const d=dim(),now=system.currentTick,live=new Set();
 for(const p of world.getAllPlayers())try{
  live.add(p.id);if(!over(p.dimension)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())||!oceanWaterSafe(p)){currentWarn.delete(p.id);continue}
  const z=currentZone(p.location);if(!z){currentWarn.delete(p.id);continue}
  if(!currentWarn.has(p.id)){currentWarn.set(p.id,now);sendReadable(p,'潮の流れが強い。沖へ進むと流される。');playCue(p,'current',.45)}
  if(z.kind!=='loop'||now-currentWarn.get(p.id)<20||(currentCool.get(p.id)??0)>now)continue;
  const to=currentDestination(d,z.target)||currentDestination(d,z.fallback);if(!to)continue;
  if(p.tryTeleport(to,{keepVelocity:false,checkForBlocks:true})){currentCool.set(p.id,now+100);currentWarn.delete(p.id);sendReadable(p,'海流に運ばれ、別の浅い海域へ戻ってきた。');playCue(p,'current',.6);console.log('[lanternmap] ocean current '+z.side)}
 }catch{}
 for(const k of currentWarn.keys())if(!live.has(k))currentWarn.delete(k);
 for(const k of currentCool.keys())if(!live.has(k)||currentCool.get(k)<=now)currentCool.delete(k)
}
system.runInterval(oceanCurrentTick,5);
const names={signal:'遠潮の見張り台',wreck:'沈んだ荷船の航路板',gateway:'地上の風渡り駅'};
const text={gateway:'地上の風渡り駅。天空へ戻れる。',signal:'見張り台の灯は地上の港への方位を示していた。西の杭は荷船の係留跡、港の先には深い海が広がる。沖の巨大な影を見たら岩礁の浅瀬へ逃れよう。',wreck:'壊れた船体と荷箱のそばに航路板が残る。北の遠潮を避け、見張り台の灯に沿って地上の港へ戻った記録がある。折れた帆柱の奥には古い船室が残る。水の息の薬を調合して、逃げ道を確かめてから潜ろう。'};
function marker(b){return b?.typeId==='lanternmap:survey_tag'&&P.markers.find(m=>m.x===b.location.x&&m.y===b.location.y&&m.z===b.location.z)}
export function oceanBlock(b){return !!marker(b)}
// Compact per-principal world record. Each hash collision is checked against the principal.
function record(p){try{const who=p.name.normalize('NFC').toLowerCase();if(!who||who.length>128||/[\u0000-\u001f\u007f|]/.test(who))return null;let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}const key='lanternmap:ocean.survey.v1.'+(h>>>0).toString(16),raw=world.getDynamicProperty(key),s=raw===undefined?{v:1,who,found:[],ground:false}:JSON.parse(raw);if(s.v!==1||s.who!==who||typeof s.ground!=='boolean'||!Array.isArray(s.found)||s.found.some(i=>!['signal','wreck'].includes(i))||new Set(s.found).size!==s.found.length)return null;return {key,s}}catch{return null}}
function visible(p,m){
 const a=p.getHeadLocation(),b={x:m.x+.5,y:m.y+.4,z:m.z+.5},n=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);if(n>4.5)return false;
 for(let i=1;i<Math.ceil(n*4)-1;i++){const t=i/Math.ceil(n*4),type=typeAt(p.dimension,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});if(type!==AIR&&!WATER.has(type)&&type!=='lanternmap:survey_tag')return false}
 return true
}
export function oceanTap(p,b){const m=marker(b);if(!m||!oceanReady()||!over(p.dimension)||!visible(p,m))return false;if(m.id==='gateway'){offerGroundGate(p,'up');return true}const r=record(p);if(!r){sendReadable(p,'航路記録を確認できない。');return true}if(!r.s.found.includes(m.id)){const raw=JSON.stringify({...r.s,found:[...r.s.found,m.id]});world.setDynamicProperty(r.key,raw);if(world.getDynamicProperty(r.key)!==raw)return false;console.log('[lanternmap] ocean discovered '+m.id)}sendReadable(p,'【'+names[m.id]+'】'+text[m.id]);if(m.id==='signal')tidalContractAtSignal(p,r.s);return true}
function tidalContractAtSignal(p,record){
 try{
 if(!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return;
 const held=p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId;
 if(held!=='lanternmap:binding_whistle'){sendReadable(p,'沈んだ船の中に残る古い羅針盤を見つけたら、結び笛を持ってここへ戻ろう。');return}
 const owned=readSummonLedger(world,p);if(!owned.ok){sendReadable(p,'仲間の記録を確認できなかった。');return}
 const has=owned.creatures.some(c=>c.species==='namine');if(has){sendReadable(p,'ナミネはすでに仲間だよ。水の中で結び笛を振ると呼べる。');return}
 const found=record.found.includes('wreck'),chest=readTreasureLedger(world,p).opened.wreck_cabin;
 const proof=tidalMissionProof(p.name,!!chest,found,held,has);
 if(!proof){sendReadable(p,'沈んだ船の航路板と、船内に残る羅針盤をしらべよう。');return}
 const result=captureSummon(world,p,proof);if(result.ok)sendReadable(p,'水の仲間ナミネと契約した！ 水中で結び笛を振って呼ぼう。');else sendReadable(p,'この船の記録から新しい契約はできなかった。');
 }catch{sendReadable(p,'船の記録を確認できなかった。')}
}

export function oceanCue(p){if(!oceanReady()||!over(p.dimension))return null;for(const m of P.markers){if(Math.hypot(p.location.x-m.x-.5,p.location.y-m.y,p.location.z-m.z-.5)<4.5&&visible(p,m))return m.id==='signal'?'潮の碑：調べる／笛で契約':names[m.id]+'：タップで調べる'}return null}
export function oceanSummary(p){if(!oceanReady())return '';const r=record(p);return '\n地上の遠潮海：天空の岩礁の風渡り台から地上の港へ。岩礁の見張り台と沈んだ荷船の痕跡。発見 '+(r?r.s.found.length+'/2':'確認不能')}

const SKY_GATE={x:9,y:50,z:-81},GROUND_GATE=P.markers.find(m=>m.id==='gateway');
const SKY_ARRIVAL={x:9.5,y:50,z:-82.5},GROUND_ARRIVAL={x:8.5,y:-22,z:-148.5};
const gateOpen=new Set(),gateCool=new Map();
function nearGate(p,g){return over(p.dimension)&&Math.hypot(p.location.x-g.x-.5,p.location.y-g.y,p.location.z-g.z-.5)<=4.5}
export function oceanProgress(p){return record(p)?.s??null}
export function groundMode(p){return record(p)?.s.ground===true}
export function groundSafe(p){return oceanReady()&&over(p.dimension)&&groundMode(p)&&p.location.y>=-64&&p.location.y<-12}
export function skyGatewayBlock(b){return b?.typeId==='lanternmap:survey_tag'&&b.location.x===SKY_GATE.x&&b.location.y===SKY_GATE.y&&b.location.z===SKY_GATE.z}
function gateAllowed(p,dir){
 if(!oceanReady()||!['down','up'].includes(dir)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())||!nearGate(p,dir==='down'?SKY_GATE:GROUND_GATE))return false;
 if(dir==='down'){const a=coastDiscoveries(world,p);return !!a&&a.includes('shore')&&a.includes('reef')}
 return groundMode(p)
}
export function groundTravel(p,dir){
 if(!gateAllowed(p,dir)||(gateCool.get(p.id)??0)>system.currentTick)return false;
 const r=record(p),to=dir==='down'?GROUND_ARRIVAL:SKY_ARRIVAL;if(!r||!bodyClear(dim(),to,.42))return false;
 const prior=JSON.stringify(r.s),raw=JSON.stringify({...r.s,ground:dir==='down'});
 try{
  if(dir==='down'){world.setDynamicProperty(r.key,raw);if(world.getDynamicProperty(r.key)!==raw)return false;}
  if(!p.tryTeleport(to,{keepVelocity:false,checkForBlocks:true})){if(dir==='down'){world.setDynamicProperty(r.key,prior);if(world.getDynamicProperty(r.key)!==prior)console.warn('[lanternmap] ground descent rollback readback failed')}return false}
  if(dir==='up'){world.setDynamicProperty(r.key,raw);if(world.getDynamicProperty(r.key)!==raw){console.warn('[lanternmap] ground return flag readback failed');sendReadable(p,'天空への帰還は完了。帰還記録を再確認してね。')}}
 }catch{if(dir==='down'&&p.location.y>0)try{world.setDynamicProperty(r.key,prior)}catch{}return false}
 gateCool.set(p.id,system.currentTick+60);sendReadable(p,dir==='down'?'風渡り台から雲の下へ。地上の港に到着した。':'天空の風渡り台へ帰った。');console.log('[lanternmap] ground travel '+dir);return true
}
export function offerGroundGate(p,dir){
 if(!oceanReady())return false;
 if(!gateAllowed(p,dir)){sendReadable(p,dir==='down'?'潮砂浜と岩礁の標を調べ、古い航路を見つけよう。':'風渡り駅を利用するには地上到達記録が必要。');return false}
 if(gateOpen.has(p.id))return false;gateOpen.add(p.id);
 const down=dir==='down';new ReadableForm(ActionFormData).title(down?'天空の風渡り台':'地上の風渡り駅').body(down?'見渡す限りの雲の下に地上の港がある。風渡りの装置で降りる？':'天空の島へ戻る？').button(down?'地上へ降りる':'天空へ戻る').button('やめる').show(p).then(r=>{if(!r.canceled&&r.selection===0&&!groundTravel(p,dir))sendReadable(p,'風渡り先を確認できない。少し待ってから再試行しよう。')}).catch(()=>{}).finally(()=>gateOpen.delete(p.id));
 return true
}
