import * as gt44 from '@minecraft/server-gametest';
import {ENTITY as E44,HOME as H44,huntArea as hunt44} from './ocean_rules.js';
import {oceanWaterSafe as wet44,waterClear as clear44} from './ocean.js';
import {battleDisplayFor as battle44} from './battle_display.js';
let q44a,q44b,last44=-1,hold44=null;
function ground44(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function state44(){const row=p=>({pos:p.location,hp:p.getComponent('minecraft:health').currentValue,wet:wet44(p),display:battle44(p)?.kind??null});const es=dim().getEntities({type:E44});log('QA44_STATE '+JSON.stringify({a:row(q44a),b:row(q44b),abyss:abyssStatus(),entities:es.map(e=>({pos:e.location,rotation:e.getRotation(),phase:e.getProperty(NS+'attack_phase'),hp:e.getComponent('minecraft:health').currentValue,tags:e.getTags()}))}))}
function shore44(p){p.teleport({x:8.5,y:-22,z:-148.5});p.clearVelocity()}
function dive44(p){p.teleport({x:13.5,y:-35,z:-169.5});p.addEffect('water_breathing',2400,{showParticles:false});p.clearVelocity()}
function place44(p,range,hold=false){const d=dim(),e=d.getEntities({type:E44})[0];if(!e)throw Error('no beast');
 const a=e.location;const list=[];for(const r of range)for(let i=0;i<16;i++){const f=i*Math.PI/8,q={x:a.x+r*Math.sin(f),y:a.y+1.3,z:a.z+r*Math.cos(f)};if(!hunt44(q)||!clear44(d,q)||![[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(d,{x:q.x+x,y:-32,z:q.z+z}))))continue;
 let los=true;for(let n=1;n<Math.ceil(r*1.25);n++){const f=n/Math.ceil(r*1.25),t=typeAt(d,{x:a.x+(q.x-a.x)*f,y:a.y+1.45+(q.y-a.y-1.45)*f,z:a.z+(q.z-a.z)*f});if(!['minecraft:water','minecraft:flowing_water','minecraft:air'].includes(t)){los=false;break}}if(los)list.push(q)}
 if(!list.length)throw Error('no safe line of sight for range '+range);const q=list[0];p.teleport(q);p.clearVelocity();hold44=hold?q:null;log('QA44_PLACE '+JSON.stringify({from:a,to:q,d:Math.hypot(a.x-q.x,a.y-q.y,a.z-q.z)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa44')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){q44a=gt44.spawnSimulatedPlayer({x:8.5,y:71,z:10.5,dimension:dim()},'QA44A','Survival');q44b=gt44.spawnSimulatedPlayer({x:9.5,y:71,z:10.5,dimension:dim()},'QA44B','Survival');ground44(q44a);ground44(q44b);shore44(q44b);dive44(q44a)}
 if(op==='state')state44();if(op==='shore'){hold44=null;shore44(q44a)}if(op==='dive')dive44(q44a);if(op==='far')place44(q44a,[33,31,30],true);
 if(op==='near')place44(q44a,[4,4.5,5],true);if(op==='heal')q44a.getComponent('minecraft:health').setCurrentValue(20);
 if(op==='leave'){hold44=null;q44a?.disconnect();q44b?.disconnect();q44a=q44b=null}
 }catch(e){log('QA44_ERROR '+e+' '+e.stack)}})});
system.runInterval(()=>{if(!q44a)return;for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}
 if(hold44){try{q44a.teleport(hold44);q44a.clearVelocity()}catch{}}
 const e=dim().getEntities({type:E44})[0];if(!e)return;const phase=e.getProperty(NS+'attack_phase');if(phase!==last44){last44=phase;log('QA44_PHASE '+JSON.stringify({phase,tick:system.currentTick,rot:e.getRotation(),pos:e.location,hp:q44a.getComponent('minecraft:health').currentValue}))}
},2);
