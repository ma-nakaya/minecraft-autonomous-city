import * as gt82 from '@minecraft/server-gametest';
import {MARKS as M82,LENS as L82,VANE as V82,LENS_TYPES as LT82,VANE_TYPES as VT82} from './trial_trail.js';
import {personal as personal82,savePersonal as save82,readTrial as read82,saveTrial as saveTrial82} from './trial_rules.js';
import {captureSummon as cap82,readSummonLedger as ledger82,setActiveSummon as active82} from './summon_ledger.js';
import {visibleBlock as visible82} from './investigation.js';
let a82,b82;
const player82=(name)=>gt82.spawnSimulatedPlayer({x:-20.5,y:71,z:-19.5,dimension:dim()},name,'Survival');
const info82=p=>p?{loc:p.location,personal:personal82(p,world),summons:ledger82(world,p)}:null;
function tap82(p,m){p.stopMoving();for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(!clearAt(dim(),q))continue;p.teleport(q);p.clearVelocity();if(!visible82(p,m,.35,4))continue;p.lookAtBlock(m);log('QA82_NATIVE '+m.id+' '+p.name+' '+p.interactWithBlock(m));return}throw Error('no approach '+m.id)}
function playerSet82(p){save82(p,{v:1,clue:true,steps:['root']},world);p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'field_lantern',1))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa82')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' '),p=arg==='b'?b82:a82;
 if(op==='players'){a82=player82('QA82A');b82=player82('QA82B')}
 if(op==='seed'){for(const p of [a82,b82])playerSet82(p);dim().getBlock(L82).setType(LT82[0]);dim().getBlock(V82).setType(VT82[0])}
 if(op==='lens')tap82(p,L82);
 if(op==='light')tap82(p,M82.find(x=>x.id==='light'));
 if(op==='vane')tap82(p,V82);
 if(op==='wind')tap82(p,M82.find(x=>x.id==='wind'));
 if(op==='rewardseed'){
  const s=read82(world);if(s.encounter)throw Error('active baseline');const c=cap82(world,a82,{species:'mete',kind:'craft',wildId:'qa82:reward',evidenceId:'qa82:reward'});if(!c.ok)throw Error('capture '+JSON.stringify(c));
  const cid=ledger82(world,a82).creatures[0].id;const next={...s,gen:s.gen+1,cleared:[...s.cleared,{who:a82.name.toLowerCase(),cid,gen:s.gen+1}]};if(!saveTrial82(world,next))throw Error('clear receipt');
 }
 if(op==='select'){const cid=ledger82(world,a82).creatures[0].id;log('QA82_SELECT '+JSON.stringify(active82(world,a82,cid)))}
 if(op==='state'){const m=M82.find(x=>x.id==='wind');let direct=null;try{direct=dim().getBlock(m)?.getRedstonePower()??null}catch{}log('QA82_STATE '+JSON.stringify({a:info82(a82),b:info82(b82),lens:typeAt(dim(),L82),vane:typeAt(dim(),V82),native:direct,redstone:trialStatus().redstone,trial:read82(world)}))}
 if(op==='leave'){a82?.disconnect();b82?.disconnect();a82=b82=null}
 }catch(e){log('QA82_ERROR '+e+' '+e.stack)}})});
