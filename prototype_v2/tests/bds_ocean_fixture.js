// TEST-only isolated game pack. No real AI calls.
import * as gt from '@minecraft/server-gametest';
import {OCEAN_PLAN as OP} from './ocean_plan.js';
import {COAST_PLAN as SP} from './coast_plan.js';
import {bodyClear as qOBody} from './navigation.js';
import {oceanWaterSafe,groundMode,groundTravel,waterClear,playCue} from './ocean.js';
import {coastDiscoveries} from './coast_rules.js';
import {ENTITY,HOME} from './ocean_rules.js';
let qO1,qO2;
const qplayer=n=>n==='2'?qO2:qO1;
const qes=()=>dim().getEntities({type:ENTITY});
const qstate=()=>{const who=p=>({pos:p?.location,hp:p?.getComponent('minecraft:health')?.currentValue,ground:groundMode(p),coast:coastDiscoveries(world,p),summary:oceanSummary(p),water:oceanWaterSafe(p)});log('QA_OCEAN_STATE '+JSON.stringify({a:who(qO1),b:who(qO2),abyss:abyssStatus(),outer:outerStatus(),entities:qes().map(e=>({loc:e.location,tags:e.getTags(),hp:e.getComponent('minecraft:health')?.currentValue}))}))};
function check(){
 const d=dim(),t=(x,y,z)=>typeAt(d,{x,y,z}),wet=k=>['minecraft:water','minecraft:flowing_water'].includes(k),fails=[];let water=0;
 const [x0,_,z0,x1,__,z1]=OP.seaBounds;
 for(const [x,z,h] of OP.height){
  if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&h<OP.sea){if(wet(t(x,OP.sea,z)))water++;else fails.push(['missing water',x,z,t(x,OP.sea,z)])}
  if((x===x0||x===x1)&&z>=z0&&z<=z1||(z===z0||z===z1)&&x>=x0&&x<=x1)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(x+dx<x0||x+dx>x1||z+dz<z0||z+dz>z1)if(wet(t(x+dx,OP.sea,z+dz))||t(x+dx,OP.sea,z+dz)==null)fails.push(['leak',x+dx,z+dz]);
 }
 for(const [x,y,z,_,target] of OP.edits)if(t(x,y,z)!==target)fails.push(['sky',x,y,z,t(x,y,z)]);
 for(const m of OP.markers)if(t(m.x,m.y,m.z)!=='lanternmap:survey_tag')fails.push(['marker',m]);
 const f=t(8,-23,-149),s=t(9,49,-82);if(f==null||s==null||!qOBody(d,{x:8.5,y:-22,z:-148.5})||!qOBody(d,{x:9.5,y:50,z:-82.5}))fails.push(['gate floor',f,s]);
 log('QA_OCEAN_CHECK '+JSON.stringify({water,expected:OP.wetColumns,fails,base:t(8,-61,-149),home:t(13,-35,-182),deep:t(13,-42,-182),signal:t(33,-15,-163),ship:t(-10,-30,-173)}));
}
function touch(q,id,plan){const m=plan.markers.find(v=>v.id===id);let spot;
 if(id==='wreck')spot={x:m.x+1.5,y:m.y+.3,z:m.z+.5};
 else spot=[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([x,z])=>[m.y,m.y-1].map(y=>({x:m.x+x+.5,y,z:m.z+z+.5}))).find(v=>qOBody(dim(),v));
 if(!spot)throw Error('no approach '+id);
 q.teleport(spot);q.lookAtBlock(m);let ok=q.interact();log('QA_OCEAN_TOUCH '+id+' '+ok);if(!ok)log('QA_OCEAN_HIT '+q.breakBlock(m));
}
function near(q){const e=qes()[0];if(!e)throw Error('no abyss');const a=e.location,c=[[3.4,0],[-3.4,0],[0,3.4],[0,-3.4]].map(([x,z])=>({x:a.x+x,y:a.y+1.4,z:a.z+z})).find(v=>waterClear(dim(),v));if(!c)throw Error('no combat water');q.teleport(c);q.addEffect('water_breathing',600,{showParticles:false})}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
const [id,n]=ev.message.split(' '),q=qplayer(n||id);
if(ev.id===NS+'qa_ocean_check')check();
if(ev.id===NS+'qa_ocean_start'){qO1=gt.spawnSimulatedPlayer({x:7.5,y:49,z:-54.5,dimension:dim()},'V016WEST','Survival');qO2=gt.spawnSimulatedPlayer({x:8.5,y:49,z:-53.5,dimension:dim()},'V016EAST','Survival')}
if(ev.id===NS+'qa_ocean_state')qstate();
if(ev.id===NS+'qa_ocean_sky')touch(q,id,SP);
if(ev.id===NS+'qa_ocean_land')touch(q,id,OP);
if(ev.id===NS+'qa_ocean_travel')log('QA_OCEAN_TRAVEL '+id+' '+n+' '+groundTravel(q,id));
if(ev.id===NS+'qa_ocean_dive'){qO1.teleport({x:13.5,y:-35,z:-169.5});qO1.addEffect('water_breathing',1000,{showParticles:false})}
if(ev.id===NS+'qa_ocean_near')near(qO1);
if(ev.id===NS+'qa_ocean_escape')qO1.teleport({x:8.5,y:-22,z:-148.5});
if(ev.id===NS+'qa_ocean_current'){qO2.teleport({x:3.5,y:-26,z:-203.5});qO2.addEffect('water_breathing',600,{showParticles:false})}
if(ev.id===NS+'qa_ocean_sound')log('QA_OCEAN_SOUND '+playCue(qO1,'abyss_call'));
if(ev.id===NS+'qa_ocean_outer'){qO2.getComponent('minecraft:health').setCurrentValue(20);qO2.teleport({x:-75.5,y:-60,z:-179.5})}
if(ev.id===NS+'qa_ocean_outer_near'){const e=dim().getEntities({type:'lanternmap:outer_stalker'}).sort((a,b)=>Math.hypot(a.location.x-qO2.location.x,a.location.z-qO2.location.z)-Math.hypot(b.location.x-qO2.location.x,b.location.z-qO2.location.z))[0];if(!e)throw Error('no sentinels');const a=e.location;const p=[{x:a.x-2.2,y:-60,z:a.z},{x:a.x+2.2,y:-60,z:a.z},{x:a.x,y:-60,z:a.z+2.2}].find(v=>qOBody(dim(),v));if(!p)throw Error('no approach');qO2.teleport(p)}
if(ev.id===NS+'qa_ocean_outer_retreat')qO2.teleport({x:-65.5,y:-57,z:-179.5});
if(ev.id===NS+'qa_ocean_leave'){qO1?.disconnect();qO2?.disconnect();qO1=null;qO2=null}
}catch(e){log('QA_OCEAN_ERROR '+String(e))}})});
