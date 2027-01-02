import {sendReadable} from './display_ja.js';
import {BAG_LABELS as itemLabels} from './bag_labels.js';
import {world,system,BlockVolume,ItemStack} from '@minecraft/server';
import {EAST_PLAN as P,EAST_SHA as SHA} from './east_plan.js';
import {oceanReady,groundMode} from './ocean.js';
import {journal} from './coast_rules.js';
import {visibleBlock} from './investigation.js';
import {typeAt} from './navigation.js';
import {AIR,NS,REGEN,SPECIES,installExpected,nodeRecord,reserveNode,nodeNext,playerRecord,addDiscovery,gateRecord,gateCanOpen} from './east_rules.js';
const KEY=NS+'region.ground_east.v1',GATE=NS+'east.gate.v1',count=P.volumes.length,dim=()=>world.getDimension('overworld'),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const read=()=>journal(world.getDynamicProperty(KEY),SHA,count);
function save(k,v){const raw=JSON.stringify(v);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
export const eastReady=()=>read()?.phase==='complete';
let task=null,health='idle';function report(msg,detail=''){if(health!==msg||msg==='complete'){health=msg;console.log('[lanternmap] east '+msg+' '+detail)}}
const vol=a=>new BlockVolume({x:a[0],y:a[1],z:a[2]},{x:a[3],y:a[4],z:a[5]});
const only=(d,a,types)=>!d.containsBlock(vol(a),{excludeTypes:types},false);
export function eastStatus(){const s=read();return {phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:count,columns:P.columns,blocks:P.blocks,digest:SHA,task:task?.phase??null,checked:task?.check??null,health}}
export function beginEastInstall(){
 if(!oceanReady()||world.getAllPlayers().length||task)return false;
 const s=read();if(s===undefined){report('corrupt');return false}if(s?.phase==='complete')return true;
 task={phase:'preflight',check:0,resume:s?.cursor??0,existing:!!s};report('preflight');return true
}
system.runInterval(()=>{
 if(!task)return;if(world.getAllPlayers().length){task=null;report('occupied');return}
 const d=dim(),start=Date.now();let n=0;
 try{while(task&&n++<24&&Date.now()-start<7){
  if(task.phase==='preflight'){
   const i=task.check;if(i===count){if(!task.existing&&!save(KEY,{v:1,digest:SHA,phase:'installing',cursor:0}))throw Error('reserve');task.phase='install';report('install');continue}
   const a=P.volumes[i];if(!only(d,a,installExpected(a,i,task.resume,task.existing))){task=null;report('conflict','preflight '+i);return}task.check++;continue
  }
  if(task.phase==='install'){
   const s=read();if(!s||s.phase!=='installing')throw Error('journal');const i=s.cursor;
   if(i===count){task.phase='verify';task.check=0;report('verify');continue}
   const a=P.volumes[i];if(!only(d,a,[AIR,a[6]])){task=null;report('conflict','write '+i);return}
   d.fillBlocks(vol(a),a[6]);if(!only(d,a,[a[6]])||!save(KEY,{...s,cursor:i+1}))throw Error('readback '+i);continue
  }
  const i=task.check;if(i===count){const s=read();if(!save(KEY,{...s,phase:'complete'}))throw Error('complete');task=null;report('complete',count+' volumes');return}
  const a=P.volumes[i];if(!only(d,a,[a[6]])){task=null;report('conflict','verify '+i);return}task.check++
 }}catch(e){task=null;report('blocked',String(e).slice(0,140))}
},1);
const markers=new Map(P.markers.map(x=>[x.id,x])),plantIds=[...new Set(P.plants.map(x=>x.species))],markerIds=[...markers.keys()];
const labels={crossroad:'霞野の道標',supply:'旧荷継ぎ小屋',gate:'香灯の門',archive:'灯塔の記録',veilflower:'薄霞花',amberroot:'琥根草'};
const textFor={crossroad:'北東の旧荷継ぎ小屋には、ここを通った荷運びの者たちの記録が残る。街道の灯りをたどろう。',supply:'霧を照らすランプを作ろう。北の木立と小屋の西にカスミ花、南東の斜面にコハク草がある。はなびら1個と根1個を小屋の作業台で組み合わせる（並べ方自由）。できるのは香りランプ。東の信号塔へ持っていこう。',archive:'地上の信号塔は、かつて風渡り台の荷を受け取る人々が交代で守っていた。途絶えた道を使えるようにした。'};
const same=(b,x)=>b?.location?.x===x.x&&b.location.y===x.y&&b.location.z===x.z&&b.typeId===x.block;
const findMarker=b=>P.markers.find(x=>same(b,x)),findPlant=b=>P.plants.find(x=>same(b,x));
const pos=a=>({x:a[0],y:a[1],z:a[2]});
const center=x=>({x:x.x+.5,y:x.y+.5,z:x.z+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function eligible(p){try{return eastReady()&&over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
const principal=p=>p.name.normalize('NFC').toLowerCase();
function record(p){const who=principal(p),k=NS+'east.player.v1.'+encodeURIComponent(who);return {k,s:playerRecord(world.getDynamicProperty(k),who,markerIds,plantIds)}}
function mark(p,group,id){const r=record(p);const next=addDiscovery(r.s,group,id);return next&&(next===r.s||save(r.k,next))}
export function eastProgress(p){try{return record(p).s??null}catch{return null}}
export function eastHasObservation(p,species){try{return eligible(p)&&record(p).s?.species.includes(species)===true}catch{return false}}
export function eastAnimalDiscovery(p,species){if(!eligible(p)||!SPECIES[species])return false;return mark(p,'species',species)}
export function eastSummary(p){if(!eastReady())return '';const r=record(p).s;return '\n霞野：地上港の東、斜面を下って道標から旧荷継ぎ小屋へ。記録 '+(r?r.markers.length+'/4　植物 '+r.plants.length+'/2　生物 '+r.species.length+'/2':'確認不能')+(r?.species.length?'\n生物：'+r.species.map(s=>SPECIES[s].label).join('・'):'')}
const nodeK=x=>NS+'east.node.v1.'+x.id;
export const eastNodeState=x=>nodeRecord(world.getDynamicProperty(nodeK(x)));
const floorOk=(d,x)=>[NS+'ground',NS+'moss',NS+'path'].includes(typeAt(d,{...x,y:x.y-1}));
const errors=new Set();function warn(id){if(!errors.has(id)){errors.add(id);console.warn('[lanternmap] east quarantine '+id)}}
function updateNode(d,x,now){
 const s=eastNodeState(x);if(!s){warn(x.id);return}
 if(!floorOk(d,x))return;
 const t=typeAt(d,x),near=d.getEntities({location:center(x),maxDistance:1.2}).length>0;
 const op=nodeNext(s,t,x.block,now,!near);
 if(op==='finishPending'){const b=d.getBlock(x);if(b?.typeId===x.block)b.setType(AIR);if(typeAt(d,x)===AIR)save(nodeK(x),{...s,phase:'cooldown'});}
 if(op==='cooldown')save(nodeK(x),{...s,phase:'cooldown'});
 if(op==='lost')save(nodeK(x),{...s,phase:'cooldown',due:now+REGEN});
 if(op==='regrow'){const b=d.getBlock(x);if(b?.typeId===AIR){b.setType(x.block);if(typeAt(d,x)===x.block&&save(nodeK(x),{...s,phase:'ready',due:0}))console.log('[lanternmap] east regrow '+x.id)}}
 if(op==='ready'&&s.phase==='cooldown')save(nodeK(x),{...s,phase:'ready',due:0})
}
system.runInterval(()=>{if(!eastReady())return;const ps=world.getAllPlayers().filter(eligible);if(!ps.length)return;const d=dim(),now=Date.now();for(const x of P.plants)if(ps.some(p=>dist(p.location,center(x))<28))try{updateNode(d,x,now)}catch{warn(x.id)}},40);
function consume(d,x,source,grant){
 const s=eastNodeState(x),next=reserveNode(s,Date.now(),source);
 if(!next||!floorOk(d,x)||typeAt(d,x)!==x.block)return false;
 if(!save(nodeK(x),next))return false;
 const b=d.getBlock(x);if(b?.typeId!==x.block)return false;b.setType(AIR);
 if(typeAt(d,x)!==AIR)return false;
 const granted=grant?grant():true;
 if(!save(nodeK(x),{...next,phase:'cooldown'}))return false;
 return granted
}
export function eastGraze(d,x){return eastReady()&&P.plants.some(v=>v.id===x.id)&&consume(d,x,'wildlife')}
function harvest(p,x){
 const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return false;
 if(!Array.from({length:inv.size},(_,i)=>inv.getItem(i)).some(a=>!a||a.typeId===x.item&&a.amount<64)){sendReadable(p,'持ち物に空きを作ってね。');return true}
 try{if(!consume(p.dimension,x,'player',()=>!inv.addItem(new ItemStack(x.item,1)))){sendReadable(p,'採取できないか、結果の確認が必要です。');return true}
  mark(p,'plants',x.species);sendReadable(p,'採取：'+(itemLabels[x.item]??labels[x.species])+' ×1');try{p.spawnParticle(NS+'opening_glint',center(x))}catch{}
  console.log('[lanternmap] east harvest '+x.id);return true
 }catch{warn(x.id);sendReadable(p,'採取を確認できません。再付与はしません。');return true}
}
function openGate(p){
 const d=p.dimension,held=p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId;
 const s=gateRecord(world.getDynamicProperty(GATE)),blocks=P.gate.map(a=>typeAt(d,pos(a))),lamp=typeAt(d,pos(P.lamp));
 if(!gateCanOpen(s,blocks,lamp,held)){sendReadable(p,'香りランプを手に持って門を照らそう。装置が破損している場合は開きません。');return true}
 if(s.phase!=='open'){
  if(s.phase==='closed'&&!save(GATE,{v:1,phase:'pending'}))return false;
  for(const a of P.gate){const b=d.getBlock(pos(a));if(!b||![AIR,NS+'metal'].includes(b.typeId))return false;if(b.typeId!==AIR)b.setType(AIR);if(typeAt(d,pos(a))!==AIR)return false}
  const b=d.getBlock(pos(P.lamp));if(!b||![NS+'metal',NS+'lamp'].includes(b.typeId))return false;if(b.typeId!==NS+'lamp')b.setType(NS+'lamp');if(typeAt(d,pos(P.lamp))!==NS+'lamp'||!save(GATE,{v:1,phase:'open'}))return false;
  console.log('[lanternmap] east gate open')
 }
 if(!mark(p,'markers','gate'))return false;sendReadable(p,'香りランプに反応して門が開き、塔の灯がともった。中の記録を調べよう。');return true
}
export const eastBlock=b=>!!findMarker(b)||!!findPlant(b);
export function eastTap(p,b){if(!eligible(p)||!visibleBlock(p,b.location,.35,4))return false;const x=findPlant(b);if(x)return harvest(p,x);const m=findMarker(b);if(!m)return false;
 if(m.id==='gate')return openGate(p);
 if(m.id==='archive'&&gateRecord(world.getDynamicProperty(GATE))?.phase!=='open'){sendReadable(p,'外の門を開けよう。');return true}
 if(!mark(p,'markers',m.id))return false;sendReadable(p,'【'+labels[m.id]+'】'+textFor[m.id]);return true
}
export function eastCue(p){if(!eligible(p))return null;for(const x of [...P.markers,...P.plants])if(dist(p.location,center(x))<4.3&&typeAt(p.dimension,x)===x.block&&visibleBlock(p,x,.35,4))return (labels[x.id]??labels[x.species])+'：タップ';return null}
export function eastFieldStatus(){return {gate:gateRecord(world.getDynamicProperty(GATE)),nodes:P.plants.map(x=>({id:x.id,state:eastNodeState(x),type:typeAt(dim(),x)}))}}

