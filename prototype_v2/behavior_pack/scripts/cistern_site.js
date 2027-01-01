import {world,system,BlockPermutation} from '@minecraft/server';
import {CISTERN_PLAN as P} from './cistern_plan.js';
import {exactSite} from './exact_site.js';
import {cisternRecord,cisternDecision,fresh,flowDecision,FLOW_TIMEOUT_MS} from './cistern_rules.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',A='minecraft:air',M=N+'metal',D=()=>world.getDimension('overworld'),key=N+'reed.cistern.v1',receipt=N+'reed.cistern.discovery.v1.';
const pos=q=>({x:q[0],y:q[1],z:q[2]}),center=q=>({x:q[0]+.5,y:q[1]+.5,z:q[2]+.5}),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const type=(d,q)=>typeAt(d,pos(q)),isWater=t=>t==='minecraft:water'||t==='minecraft:flowing_water';
const take=()=>cisternRecord(world.getDynamicProperty(key)),save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw};
function signal(d,q,wire){
 try{const b=d.getBlock(pos(q)),end=d.getBlock(pos(wire.at(-1)));if(b?.typeId!=='minecraft:lever'||!wire.every(v=>type(d,v)==='minecraft:redstone_wire'))return null;
 const on=b.permutation.getState('open_bit'),power=end.permutation.getState('redstone_signal');return typeof on==='boolean'&&Number.isInteger(power)&&power>=0&&power<=15?{on,power}:null}catch{return null}
}
const signals=d=>[signal(d,P.leverA,P.wireA),signal(d,P.leverB,P.wireB)];
const leak=d=>P.spill.some(q=>isWater(type(d,q)));
const target=d=>type(d,P.target);
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:{x:355,y:-55,z:81},maxDistance:10}).some(e=>e.typeId!=='minecraft:item');
const site=exactSite(P,{key:N+'reed.cistern.install.v1',label:'reed cistern',prerequisite:()=>groundTileReady('reed_basin_04'),occupied,validate:d=>isWater(type(d,P.source))&&type(d,P.dam)===M&&target(d)===A&&!leak(d)&&signals(d).every(x=>x&&!x.on&&x.power===0)});
export const cisternInstall=site.install,cisternReady=site.ready;
const eligible=p=>{try{return site.ready()&&p.dimension.id===D().id&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
const near=p=>dist(p.location,center([355,-55,81]))<16;
let health='idle',lastNear=false,maxMs=0,transitions=0,resets=0,taps=0;
function mark(v){if(v!==health){health=v;console.log('[lanternmap] cistern '+v)}}
const off=(d,q)=>{const b=d.getBlock(pos(q));if(b?.typeId!=='minecraft:lever')return false;if(b.permutation.getState('open_bit')!==false)b.setPermutation(b.permutation.withState('open_bit',false));return b.permutation.getState('open_bit')===false};
function reset(d){if(!off(d,P.leverA)||!off(d,P.leverB)||!save(fresh()))return false;mark('reset');resets++;return true}
const staticWall=P.edits.filter(v=>v[4]==='minecraft:stone_bricks'&&v[0]>=351&&v[0]<=357&&v[2]>=79&&v[2]<=81);
function safe(d){return isWater(type(d,P.source))&&staticWall.every(v=>type(d,v)===v[4])&&P.gate.every(q=>[M,A].includes(type(d,q)))&&!leak(d)}
// The exact flowing-air cells (including cells that were originally air and not in edits).
const id=q=>q.join(',');
const flowCells=P.flow.filter(q=>!P.edits.some(v=>id(v.slice(0,3))===id(q)&&v[4]==='minecraft:stone_bricks')&&id(q)!==id(P.dam));
const inFlow=q=>flowCells.some(v=>same({location:q},v));
const flowTypes=d=>flowCells.map(q=>type(d,q));
const fluidOrAir=t=>t===A||isWater(t);
const allClosed=d=>P.gate.every(q=>type(d,q)===M);
const loaded=d=>[...flowCells,P.source,P.dam,...P.gate,...P.spill,...staticWall].every(q=>type(d,q)!==null);
function blocked(){if(save({v:1,phase:'blocked',due:0}))mark('blocked')}
function finish(d,r){
 if(!r||r.phase!=='opening'||!loaded(d)){mark('unloaded');return false}
 const dam=type(d,P.dam),isSafe=safe(d)&&[M,A,'minecraft:water','minecraft:flowing_water'].includes(dam),clear=flowTypes(d).every(fluidOrAir);
 const op=flowDecision(r,{loaded:true,clear,safe:isSafe,arrived:isWater(target(d))},Date.now());
 if(op==='blocked'){blocked();return false}
 if(op==='arm_deadline'){if(!save({v:1,phase:'opening',due:Date.now()+FLOW_TIMEOUT_MS}))return false;r=take()}
 if(dam===M){const b=d.getBlock(pos(P.dam));if(!b||b.typeId!==M)return false;b.setType(A);if(type(d,P.dam)!==A)return false}
 if(!isWater(target(d))){mark('flow');return false}
 // Finish only after native flowing liquid actually reaches the target.
 for(const q of P.gate){const b=d.getBlock(pos(q));if(!b||![M,A].includes(b.typeId)){blocked();return false}if(b.typeId===M)b.setType(A);if(type(d,q)!==A)return false}
 if(!save({v:1,phase:'open',due:0}))return false;mark('open');transitions++;return true
}
function beginReset(d,p){
 if(!loaded(d)||!allClosed(d)||!isWater(type(d,P.source))||!staticWall.every(v=>type(d,v)===v[4])||![M,A,'minecraft:water','minecraft:flowing_water'].includes(type(d,P.dam))){
  sendReadable(p,'水路の安全が確認できない。修理を待ってね。');return false
 }
 if(!save({v:1,phase:'resetting',due:Date.now()+FLOW_TIMEOUT_MS}))return false;
 mark('resetting');return true
}
function finishReset(d,r){
 if(!loaded(d)||!allClosed(d)){mark('unloaded or changed');if(loaded(d)&&Date.now()>=r.due)blocked();return false}
 const dam=type(d,P.dam);
 if(![M,A,'minecraft:water','minecraft:flowing_water'].includes(dam)||!isWater(type(d,P.source))||!staticWall.every(v=>type(d,v)===v[4])){blocked();return false}
 if(dam!==M){
  // Never close onto a live entity. Only the original dam block may be restored.
  if(d.getEntities({location:center(P.dam),maxDistance:1}).some(e=>e.typeId!=='minecraft:item')){if(Date.now()>=r.due)blocked();return false}
  d.getBlock(pos(P.dam)).setType(M);if(type(d,P.dam)!==M)return false
 }
 if(!off(d,P.leverA)||!off(d,P.leverB)){blocked();return false}
 const ts=flowTypes(d);
 if(ts.some(t=>!fluidOrAir(t))){blocked();return false}
 if(ts.some(isWater)||leak(d)){if(Date.now()>=r.due)blocked();return false}
 if(!save(fresh()))return false;mark('reset');resets++;return true
}
system.runInterval(()=>{
 if(!site.ready())return;const start=Date.now(),d=D(),ps=world.getAllPlayers().filter(p=>eligible(p)&&near(p));
 if(!ps.length&&!lastNear)return;lastNear=ps.length>0;
 try{
 const r=take();if(!r){mark('corrupt');return}if(r.phase==='open'){mark('open');return}
 if(r.phase==='opening'){finish(d,r);return}
 if(r.phase==='resetting'){finishReset(d,r);return}
 if(r.phase==='blocked'){mark('blocked');return}
 const [a,b]=signals(d);if(!a||!b){mark('unloaded or changed');return}
 const op=cisternDecision(r,a,b,Date.now(),P.deadlineMs);
 if(!ps.length){if(r.phase==='armed')reset(d);return}
 if(op==='arm'){if(save({v:1,phase:'armed',due:Date.now()+P.deadlineMs})){mark('armed');transitions++;for(const p of ps)sendReadable(p,'\u53d6\u6c34\u5f01\u304c\u958b\u3044\u305f\uff01 10\u79d2\u4ee5\u5185\u306b\u6392\u6c34\u5f01\u3078\u3002')}}
 if(op==='reset'){if(reset(d))for(const p of ps)sendReadable(p,'\u5f01\u304c\u623b\u3063\u305f\u3002\u53d6\u6c34\u5f01\u304b\u3089\u3084\u308a\u76f4\u305d\u3046\u3002')}
 if(op==='release'){if(!loaded(d)||!safe(d)||type(d,P.dam)!==M||target(d)!==A||!allClosed(d)||!flowTypes(d).every(t=>t===A)){blocked();return}if(save({v:1,phase:'opening',due:Date.now()+FLOW_TIMEOUT_MS})){mark('release');finish(d,take())}}
 }catch{mark('unavailable')}finally{maxMs=Math.max(maxMs,Date.now()-start)}
},4);
export const cisternProtected=b=>site.ready()&&P.edits.some(q=>same(b,q)&&q[4]!==A);
export const cisternPlaceProtected=q=>site.ready()&&(inFlow(q)||P.edits.some(v=>same({location:q},v))||same({location:q},P.source));
const valveBlock=b=>b?.typeId===N+'cistern_intake'&&same(b,P.valveA)||b?.typeId===N+'cistern_outlet'&&same(b,P.valveB);
export const cisternBlock=b=>site.ready()&&(valveBlock(b)||b?.typeId===N+'survey_tag'&&same(b,P.marker));
const who=p=>p.name.normalize('NFC').toLowerCase();
export function cisternTap(p,b){
 if(!cisternBlock(b)||!eligible(p))return false;
 // Mobile direct tap changes the actual native lever permutation; BDS computes wire power and fluid downstream.
 if(valveBlock(b)){const first=same(b,P.valveA),q=first?P.valveA:P.valveB;if(!visibleBlock(p,pos(q),.35,4))return false;const r=take();if(r?.phase==='blocked'){beginReset(p.dimension,p);return true}if(r?.phase==='resetting'){sendReadable(p,'水が引くのを待ってね。');return true}const l=p.dimension.getBlock(pos(first?P.leverA:P.leverB));if(!visibleBlock(p,pos(q),.35,4)||l?.typeId!=='minecraft:lever')return false;const current=l.permutation.getState('open_bit');if(typeof current!=='boolean')return false;l.setPermutation(l.permutation.withState('open_bit',!current));if(l.permutation.getState('open_bit')===current)return false;taps++;return true}
 if(!visibleBlock(p,pos(P.marker),.35,4))return false;
 if(take()?.phase!=='open'||!P.gate.every(q=>type(D(),q)===A)){sendReadable(p,'\u307e\u3060\u6c34\u8def\u304c\u958b\u3044\u3066\u3044\u306a\u3044\u3002');return true}
 const k=receipt+encodeURIComponent(who(p)),old=world.getDynamicProperty(k);if(old!==undefined&&old!==who(p))return false;
 if(old===undefined){world.setDynamicProperty(k,who(p));if(world.getDynamicProperty(k)!==who(p))return false}
 sendReadable(p,old===undefined?'\u6c34\u8def\u306e\u8a18\u9332\uff1a\u3053\u306e\u6cbc\u306e\u6c34\u306f\u5357\u306e\u53e4\u3044\u6c34\u8def\u3078\u3068\u7d9a\u304f\u3002':'\u6c34\u8def\u306e\u8a18\u9332\u306f\u8abf\u67fb\u6e08\u307f\u3002');return true
}
export function cisternCue(p){if(!eligible(p)||!near(p))return null;const r=take();if(r?.phase==='armed')return (dist(p.location,center(P.valveB))<4?'\u6392\u6c34\u5f01\u3092\u5165\u308c\u308b':'\u5bfe\u5cb8\u306e\u6392\u6c34\u5f01\u3078')+'\uff1a\u6b8b\u308a '+Math.max(0,Math.ceil((r.due-Date.now())/1000))+'\u79d2';if(r?.phase==='blocked')return loaded(p.dimension)&&flowTypes(p.dimension).some(t=>!fluidOrAir(t))?'水路の障害物を取り除いて、弁をタップ':'水路が止まった。弁をタップで再試行';if(r?.phase==='resetting')return '水路を戻している';if(r?.phase==='opening')return '\u6c34\u304c\u6d41\u308c\u3066\u3044\u308b';if(r?.phase==='open'&&visibleBlock(p,pos(P.marker),.35,4))return '\u6c34\u8def\u306e\u8a18\u9332\uff1a\u30bf\u30c3\u30d7';if(r?.phase==='idle'&&dist(p.location,center(P.valveA))<4)return '\u53d6\u6c34\u5f01\uff1a\u30ec\u30d0\u30fc\u3092\u5165\u308c\u308b';return null}
export const cisternSummary=p=>world.getDynamicProperty(receipt+encodeURIComponent(who(p)))===who(p)?'\n\u30e8\u30b7\u306e\u6cbc\u306e\u53e4\u3044\u6c34\u8def\uff1a\u8abf\u67fb\u6e08\u307f\u3002':'';
export function cisternStatus(){const d=D(),[a,b]=signals(d);const install=site.status();return {...install,installHealth:install.health,installMaxMs:install.maxMs,state:take(),health,signals:[a,b],dam:type(d,P.dam),target:target(d),gate:P.gate.map(q=>type(d,q)),leak:leak(d),transitions,resets,taps,maxMs}}
