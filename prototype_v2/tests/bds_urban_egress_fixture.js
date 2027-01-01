// Isolated live-world fixture. The test actor has the same resident body/motion,
// but no NPC identity tag; production AI and residents are not edited.
import * as gt42 from '@minecraft/server-gametest';
import {fixtureExitPoint as exit42,bodyClear as body42,planWalkSteps as walk42,nextMotion as move42,stopMotion as stop42} from './navigation.js';
let a42=null,b42=null,e42=null,route42=null,at42=0,start42=null,done42=false,blocked42=0;
const from42={x:94.9,y:71,z:21.5},goal42={x:71.5,y:71,z:-9.5};
function state42(){log('QA42_MOVE '+JSON.stringify({actor:e42?.location??null,body:e42?body42(dim(),e42.location):null,initial:start42,route:route42,at:at42,done:done42,blocked:blocked42,players:world.getAllPlayers().length}))}
system.runInterval(()=>{if(!e42?.isValid||!route42||done42)return;const p=e42.location,q=route42[at42];if(!q){done42=true;stop42(e42);return}if(Math.hypot(p.x-q.x,p.z-q.z)<.16&&Math.abs(p.y-q.y)<.3){at42++;return}const r=move42(e42,dim(),q);if(!r.ok){blocked42++;stop42(e42)}},2);
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa42')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a42=gt42.spawnSimulatedPlayer({x:96.5,y:71,z:18.5,dimension:dim()},'QA42A','Survival');b42=gt42.spawnSimulatedPlayer({x:78.5,y:71,z:0.5,dimension:dim()},'QA42B','Survival')}
 if(op==='probe'){e42=dim().spawnEntity(NS+'resident',from42);e42.teleport(from42);e42.clearVelocity();const p=e42.location;start42={p,body:body42(dim(),p),head:typeAt(dim(),p),escape:exit42(dim(),p,x=>!dangerAt(x))};if(start42.body||!start42.escape)throw Error('observed overlap not reproduced '+JSON.stringify(start42));system.runJob((function*(){const g=walk42(dim(),p,goal42,{maxNodes:980,nodesPerSlice:16,allow:p=>!dangerAt(p)});let r=g.next();while(!r.done){yield;r=g.next()}if(!r.value)throw Error('no path after safe exit');route42=r.value;at42=0;log('QA42_PLAN '+JSON.stringify(route42))})())}
 if(op==='state')state42();
 if(op==='leave'){e42?.remove();a42?.disconnect();b42?.disconnect();e42=a42=b42=null}
 }catch(e){log('QA42_ERROR '+String(e)+' '+e.stack)}})});
