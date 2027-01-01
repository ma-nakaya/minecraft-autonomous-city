import * as gt46 from '@minecraft/server-gametest';
import {ENTITY as E46,HOME as H46,huntArea as hunt46,pursuitArea as pursue46,sightSamples as samples46} from './ocean_rules.js';
import {oceanWaterSafe as wet46,waterClear as clear46} from './ocean.js';
import {battleDisplayFor as battle46} from './battle_display.js';
let q46a,q46b,last46=-1,hold46=null;
function ground46(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function state46(){const row=p=>({pos:p.location,hp:p.getComponent('minecraft:health').currentValue,wet:wet46(p),display:battle46(p)?.kind??null});const es=dim().getEntities({type:E46});log('QA46_STATE '+JSON.stringify({a:row(q46a),b:row(q46b),abyss:abyssStatus(),entities:es.map(e=>({pos:e.location,rotation:e.getRotation(),phase:e.getProperty(NS+'attack_phase'),hp:e.getComponent('minecraft:health').currentValue,tags:e.getTags()}))}))}
function shore46(p){p.teleport({x:8.5,y:-22,z:-148.5});p.clearVelocity()}
function dive46(p){p.teleport({x:13.5,y:-35,z:-169.5});p.addEffect('water_breathing',2400,{showParticles:false});p.clearVelocity()}
function place46(p,range,hold=false,mode='combat'){
 const d=dim(),e=d.getEntities({type:E46})[0];if(!e)throw Error('no beast');let a=e.location;
 const visible=(eye,b)=>{const n=Math.ceil(Math.hypot(eye.x-b.x,eye.y-b.y,eye.z-b.z)*1.2);if(n>126)return false;
 for(let i=1;i<n;i++){const f=i/n,t=typeAt(d,{x:eye.x+(b.x-eye.x)*f,y:eye.y+(b.y-eye.y)*f,z:eye.z+(b.z-eye.z)*f});if(!['minecraft:water','minecraft:flowing_water','minecraft:air'].includes(t))return false}return true};
 const list=[];for(const r of mode==='far'?[]:range)for(let i=0;i<32;i++)for(const y of [a.y+1.3,-27.5,-25.5,-23.5]){
  const f=i*Math.PI/16,q={x:a.x+r*Math.sin(f),y,z:a.z+r*Math.cos(f)};
  if(!pursue46(q)||!clear46(d,q)||!['minecraft:water','minecraft:flowing_water'].includes(typeAt(d,q))||q.z<-201||q.x<-28||q.x>43)continue;
  if(mode==='shallow'&&hunt46(q))continue;
  if(mode==='combat'&&(!hunt46(q)||![[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(d,{x:q.x+x,y:-32,z:q.z+z})))))continue;
  const visibleSamples=samples46(a,e.getRotation().y).filter(b=>visible({...q,y:q.y+1.45},b)).length;
  if(visibleSamples)list.push({q,visibleSamples});
  if(list.length)break;
 }
 if(!list.length&&mode==='far'){
  // Controlled scratch-only layout selected from authored ocean height cells. Preserve the actual tagged actor.
  const home={x:35.5,y:-29.4,z:-186.5},q={x:-20.5,y:-26.3,z:-149.5};
  if(!clear46(d,home,2.15,3.2)||!clear46(d,q))throw Error('controlled sea body not clear');
  e.teleport(home);e.clearVelocity();a=e.location;
  const n=samples46(a,e.getRotation().y).filter(b=>visible({...q,y:q.y+1.45},b)).length;
  if(n){log('QA46_TEST_REPOSITION '+JSON.stringify(a));list.push({q,visibleSamples:n})}
 }
 if(!list.length)throw Error('no visible site '+mode+' '+range);
 const {q,visibleSamples}=list[0];p.teleport(q);p.clearVelocity();hold46=hold?q:null;log('QA46_PLACE '+JSON.stringify({mode,from:a,to:q,d:Math.hypot(a.x-q.x,a.y-q.y,a.z-q.z),visibleSamples,hunt:hunt46(q)}));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa46')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){q46a=gt46.spawnSimulatedPlayer({x:8.5,y:71,z:10.5,dimension:dim()},'QA46A','Survival');q46b=gt46.spawnSimulatedPlayer({x:9.5,y:71,z:10.5,dimension:dim()},'QA46B','Survival');ground46(q46a);ground46(q46b);shore46(q46b);dive46(q46a)}
 if(op==='state')state46();if(op==='shore'){hold46=null;shore46(q46a)}if(op==='dive')dive46(q46a);if(op==='far')place46(q46a,[65,60,55,52,50,49],true,'far');if(op==='shallow')place46(q46a,[23,20,15,12,10,8,6],true,'shallow');if(op==='combat')place46(q46a,[25,20,15],true,'combat');
 if(op==='near')place46(q46a,[4,4.5,5],true);if(op==='heal')q46a.getComponent('minecraft:health').setCurrentValue(20);
 if(op==='leave'){hold46=null;q46a?.disconnect();q46b?.disconnect();q46a=q46b=null}
 }catch(e){log('QA46_ERROR '+e+' '+e.stack)}})});
system.runInterval(()=>{if(!q46a)return;for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}
 if(hold46){try{q46a.teleport(hold46);q46a.clearVelocity()}catch{}}
 const e=dim().getEntities({type:E46})[0];if(!e)return;const phase=e.getProperty(NS+'attack_phase');if(phase!==last46){last46=phase;log('QA46_PHASE '+JSON.stringify({phase,tick:system.currentTick,rot:e.getRotation(),pos:e.location,hp:q46a.getComponent('minecraft:health').currentValue}))}
},2);
