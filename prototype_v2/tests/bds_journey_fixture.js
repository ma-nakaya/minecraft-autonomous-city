// Scratch-only two-player fixture: actual authored blocks and native BDS adapters.
import * as gt21 from '@minecraft/server-gametest';
import {NODES as N21,BENCH as B21} from './forage_rules.js';
import {DRAIN_PLAN as D21} from './drain_plan.js';
import {visibleBlock as seeBlock21} from './investigation.js';
import {TAG_POS as tag21,TAG_TYPE as tagType21} from './opening.js';
import {drainDiscovery as drain21} from './drain.js';
import {musicVolume as volume21} from './music.js';
import {saveCoastDiscovery as coast21} from './coast_rules.js';
import {groundTravel as ground21} from './ocean.js';
let qa21a,qa21b;
const p21=n=>n==='2'?qa21b:qa21a;
function inv21(p){const inv=p.getComponent('minecraft:inventory').container,c={};for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v)c[v.typeId]=(c[v.typeId]??0)+v.amount}return c}
function state21(){log('QA21_STATE '+JSON.stringify({a:{goal:currentJourney(world,qa21a).id,drain:drain21(world,qa21a),inv:inv21(qa21a),pos:qa21a.location,volume:volume21(qa21a)},b:{goal:currentJourney(world,qa21b).id,drain:drain21(world,qa21b),inv:inv21(qa21b),pos:qa21b.location,volume:volume21(qa21b)},field:fieldStatus(),music:musicStatus()}))}
function approach21(p,target){
 const d=dim(),choices=[];for(let r=1;r<=3;r++)for(const [x,z] of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]){const pos={x:target.x+x+.5,y:target.y,z:target.z+z+.5};if(clearAt(d,pos))choices.push(pos)}
 for(const q of choices){p.teleport(q);if(seeBlock21(p,target,.55,3.8))return}throw Error('no approach '+JSON.stringify(target))
}
function label21(p){p.teleport({x:16.5,y:71,z:14.5});const b=dim().getBlock(tag21);if(b?.typeId!==tagType21)throw Error('tag not installed');log('QA21_LABEL '+openingTap(world,p,b))}
function witness21(p){
 for(const role of ['nagi','oru','mitsu']){const e=dim().getEntities({type:NS+'resident',tags:[NS+'npc.'+role]})[0];if(!e||e.getProperty(NS+'lying')!==false)continue;
  const a=e.location;for(const [dx,dz] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]]){const q={x:a.x+dx,y:a.y,z:a.z+dz};if(!clearAt(dim(),q)||!canSee(dim(),q,a))continue;p.teleport(q);handleStoryChat(world,p,'物語:'+PROFILE_BY_ID[role].name);if(currentJourney(world,p).id!=='witness'){log('QA21_WITNESS '+role);return}}}
 throw Error('no awake witness')
}
function drainTouch21(p,id){const x=D21.sites.find(x=>x.id===id);approach21(p,x.p);const b=dim().getBlock(x.p);log('QA21_DRAIN '+id+' '+drainTap(world,p,b))}
function wood21(p){const x=N21.find(x=>x.id==='west_wood');approach21(p,x.pos);const b=dim().getBlock(x.pos);log('QA21_WOOD '+fieldTap(p,b))}
function craft21(p){
 // Native recipe is statically validated and loaded by BDS. GameTest cannot
 // drive Bedrock client crafting screen: consume actual harvested branch as stand-in.
 const inv=p.getComponent('minecraft:inventory').container;let found=false;
 for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v?.typeId===NS+'material_wood'){if(v.amount===1)inv.setItem(i);else{v.amount--;inv.setItem(i,v)}found=true;break}}
 if(!found)throw Error('no actual branch');if(inv.addItem(new ItemStack(NS+'beam',1)))throw Error('no capacity');log('QA21_RECIPE_STANDIN actual wood consumed')
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa_journey'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg,n]=ev.message.split(' '),p=p21(n||arg);
 if(op==='start'||op==='restart'){qa21a=gt21.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'V021A','Survival');qa21b=gt21.spawnSimulatedPlayer({x:1.5,y:71,z:13.5,dimension:dim()},'V021B','Survival');world.setTimeOfDay(4000)}
 if(op==='label')label21(p);
 if(op==='witness')witness21(p);
 if(op==='drain')drainTouch21(p,arg);
 if(op==='wood')wood21(p);
 if(op==='craft')craft21(p);
 if(op==='regrow'){const k=NS+'forage.v1.west_wood',s=JSON.parse(world.getDynamicProperty(k));if(s.phase!=='cooldown')throw Error('not harvested');s.due=0;world.setDynamicProperty(k,JSON.stringify(s));qa21a.teleport({x:0.5,y:71,z:13.5});qa21b.teleport({x:1.5,y:71,z:13.5})}
 if(op==='town'){qa21a.teleport({x:0.5,y:71,z:13.5});qa21b.teleport({x:1.5,y:71,z:13.5});}
 if(op==='coast'){p.teleport({x:7.5,y:50,z:-54.5});}
 if(op==='ground'){if(!coast21(world,p,'shore')||!coast21(world,p,'reef'))throw Error('fixture coast');p.teleport({x:9.5,y:50,z:-82.5});if(!ground21(p,'down'))throw Error('actual gate descent')}
 if(op==='mute')musicCommand(p,'音楽:0');
 if(op==='loud')musicCommand(p,'音楽:100');
 if(op==='state')state21();
 if(op==='leave'){qa21a.disconnect();qa21b.disconnect();qa21a=qa21b=null}
}catch(e){log('QA21_ERROR '+String(e)+' '+e.stack)}})});
