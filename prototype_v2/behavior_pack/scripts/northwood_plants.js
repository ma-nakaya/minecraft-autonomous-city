import {world,system} from '@minecraft/server';
import {NODES,REED_NODES,SPRING_NODES,REGEN,plantRecord,planHarvest,reserveHarvest,claimPhase,finishHarvest,plantTransition} from './northwood_plants_rules.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
const N='lanternmap:',AIR='minecraft:air',id='northwood_03',dim=()=>world.getDimension('overworld'),key=n=>N+(n.region==='springwood_06'?'springwood.node.v1.':n.region?'reed_basin.node.v1.':'northwood.node.v1.')+n.id;
const nodeReady=n=>groundTileReady(n.region??id),allNodes=[...NODES,...REED_NODES,...SPRING_NODES];
const index=new Map(allNodes.map(n=>[n.x+','+n.y+','+n.z,n])),chunks=new Map();
for(const n of allNodes){const k=Math.floor(n.x/16)+','+Math.floor(n.z/16);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(n)}
const center=n=>({x:n.x+.5,y:n.y+.25,z:n.z+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const health=new Map();
function report(n,s){if(health.get(n.id)!==s){health.set(n.id,s);if(!['ready','wait','unloaded'].includes(s))console.log('[lanternmap] northwood flora '+n.id+' '+s)}}
const read=n=>plantRecord(world.getDynamicProperty(key(n)),n);
function save(n,s){const raw=JSON.stringify(s);world.setDynamicProperty(key(n),raw);return world.getDynamicProperty(key(n))===raw}
const eligible=p=>{try{return (groundTileReady(id)||groundTileReady('reed_basin_04')||groundTileReady('springwood_06'))&&['overworld','minecraft:overworld'].includes(p.dimension.id)&&groundMode(p)&&p.location.y>=-64&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const floor=(d,n)=>{const v=typeAt(d,{x:n.x,y:n.y-1,z:n.z});return v===null?'unloaded':[N+'ground',N+'moss',N+'path',N+'coast_sand'].includes(v)?'ready':'floor_changed'};
function nearNodes(p,r){const out=[],cx=Math.floor(p.x/16),cz=Math.floor(p.z/16),n=Math.ceil(r/16);for(let x=cx-n;x<=cx+n;x++)for(let z=cz-n;z<=cz+n;z++)for(const a of chunks.get(x+','+z)??[])if(nodeReady(a)&&dist(p,center(a))<=r)out.push(a);return out}
function complete(d,n,s,p){
 if(!s||s.phase!=='pending'||owner(p)!==s.claim.owner)return false;const inv=inventory(p);if(!inv)return false;
 const phase=claimPhase(s.claim,sig(inv,s.claim.slot)),t=typeAt(d,n);
 if(phase==='ambiguous'){report(n,'inventory_uncertain');return false}
 if(![n.block,AIR].includes(t)){report(n,t===null?'unloaded':'changed');return false}
 // No plant may be re-granted if already removed and the inventory after-state is observed.
 if(t===n.block&&phase==='after'){report(n,'state_uncertain');return false}
 if(t===n.block){const b=d.getBlock(n);if(!b||b.typeId!==n.block)return false;b.setType(AIR)}
 if(typeAt(d,n)!==AIR)return false;
 if(phase==='before'&&!editSlot(inv,{slot:s.claim.slot,item:s.claim.after})){report(n,'inventory_uncertain');return false}
 if(claimPhase(s.claim,sig(inv,s.claim.slot))!=='after'||!save(n,finishHarvest(s))){report(n,'save_uncertain');return false}
 report(n,'wait');sendReadable(p,'採取：'+n.label+' ×1');console.log('[lanternmap] northwood harvest '+n.id+' '+s.seq);return true
}
function update(d,n,now,ps){
 const s=read(n),f=floor(d,n);if(!s){report(n,'corrupt');return}if(f!=='ready'){report(n,f);return}
 const t=typeAt(d,n);if(t===null){report(n,'unloaded');return}
 if(s.phase==='pending'){const p=ps.find(p=>owner(p)===s.claim.owner);if(p)complete(d,n,s,p);else report(n,'owner_wait');return}
 const o=plantTransition(s,t,n.block,now,!d.getEntities({location:center(n),maxDistance:.8}).length);
 if(o==='lost'){if(save(n,{...s,phase:'cooldown',due:now+REGEN}))report(n,'wait');return}
 if(o==='regrow'){const b=d.getBlock(n);if(b?.typeId===AIR){b.setType(n.block);if(typeAt(d,n)===n.block&&save(n,{...s,phase:'ready',due:0})){report(n,'ready');console.log('[lanternmap] northwood regrow '+n.id)}}return}
 if(o==='ready'&&s.phase==='cooldown'){if(save(n,{...s,phase:'ready',due:0}))report(n,'ready');return}
 report(n,o)
}
system.runInterval(()=>{
 if(!groundTileReady(id)&&!groundTileReady('reed_basin_04')&&!groundTileReady('springwood_06'))return;const ps=world.getAllPlayers(),eligiblePlayers=ps.filter(eligible),active=new Map();
 for(const p of eligiblePlayers)for(const n of nearNodes(p.location,25))active.set(n.id,n);
 const d=dim(),now=Date.now();for(const n of active.values())try{update(d,n,now,ps)}catch{report(n,'runtime_error')}
},40);
function find(b){const q=b?.location,n=q&&index.get(q.x+','+q.y+','+q.z);return n&&nodeReady(n)&&b.typeId===n.block?n:null}
export const northwoodPlantBlock=b=>!!find(b);
export function northwoodPlantTap(p,b){
 const n=find(b);if(!n||!eligible(p)||!visibleBlock(p,n,.35,4))return false;
 try{const d=p.dimension,s=read(n);if(!s||floor(d,n)!=='ready'){sendReadable(p,'採取できる状態を確認できないよ。');return true}
  if(s.phase==='pending'){if(s.claim.owner===owner(p))complete(d,n,s,p);else sendReadable(p,'別の採取を確認中だよ。');return true}
  if(s.phase!=='ready'||typeAt(d,n)!==n.block)return true;
  const inv=inventory(p),plan=inv&&planHarvest(Array.from({length:inv.size},(_,i)=>sig(inv,i)),owner(p),n.item);
  if(!plan){sendReadable(p,'持ち物に空きが必要だよ。');return true}
  const next=reserveHarvest(s,plan,Date.now());if(!next||!save(n,next)){report(n,'save_uncertain');return true}
  if(!complete(d,n,next,p))sendReadable(p,'採取結果を確認中。繰り返さず少し待ってね。');return true
 }catch{report(n,'runtime_error');return true}
}
export function northwoodPlantCue(p){if(!eligible(p))return null;for(const n of nearNodes(p.location,4))if(typeAt(p.dimension,n)===n.block&&visibleBlock(p,n,.35,4))return n.label+'：タップで採取';return null}
function plantStatus(region,nodes){return {ready:groundTileReady(region),nodes:nodes.map(n=>({id:n.id,x:n.x,y:n.y,z:n.z,type:typeAt(dim(),n),state:read(n),health:health.get(n.id)??'unobserved'}))}}
export const northwoodPlantStatus=()=>plantStatus(id,NODES);
export const reedPlantStatus=()=>plantStatus('reed_basin_04',REED_NODES);
export const springPlantStatus=()=>plantStatus('springwood_06',SPRING_NODES);
