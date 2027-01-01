// Scratch-only actual BDS integration fixture. Player attack, movement, door and reward use game adapters.
import * as gt22 from '@minecraft/server-gametest';
import {TUTORIAL_PLAN as P22} from './tutorial_plan.js';
import {tutorialProgress} from './tutorial.js';
import {inArena as arena22} from './tutorial_rules.js';
import {visibleBlock as visible22} from './investigation.js';
import {readSummonLedger as ledger22,captureSummon as capture22} from './summon_ledger.js';
import {NODES as N22} from './forage_rules.js';
let q22a,q22b;
const pl22=n=>n==='2'?q22b:q22a;
const foe22=()=>tutorialHostiles(dim())[0]?.e;
const hp22=p=>p.getComponent('minecraft:health')?.currentValue;
function items22(p){const inv=p.getComponent('minecraft:inventory').container,o={};for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v)o[v.typeId]=(o[v.typeId]??0)+v.amount}return o}
function status22(){const row=p=>({pos:p.location,hp:hp22(p),record:tutorialProgress(p),items:items22(p),staff:(()=>{const v=p.getComponent("minecraft:inventory").container.getItem(p.selectedSlotIndex),d=v?.getComponent("minecraft:durability");return v?{id:v.typeId,damage:d?.damage,max:d?.maxDurability}:null})(),summons:ledger22(world,p)});log('QA22_STATE '+JSON.stringify({a:row(q22a),b:row(q22b),t:tutorialLiveStatus(),field:fieldStatus(),bonds:dim().getEntities().filter(e=>e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({type:e.typeId,tags:e.getTags(),pos:e.location}))}))}
function approach22(p,target,local=true){const d=dim();for(let r=1;r<=3;r++)for(const [x,z] of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]){const q={x:Math.floor(target.x)+x+.5,y:target.y,z:Math.floor(target.z)+z+.5};if(!clearAt(d,q)||local&&!arena22(q,P22.arena))continue;p.teleport(q);if(visible22(p,target,.55,3.8))return}throw Error('no approach '+JSON.stringify(target))}
function melee22(p){const e=foe22();if(!e)throw Error('no foe');const a=e.location,d=dim();for(const [x,z] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]]){const q={x:a.x+x,y:a.y,z:a.z+z};if(arena22(q,P22.arena)&&clearAt(d,q)&&canSee(d,q,a)){p.teleport(q);p.clearVelocity();return e}}throw Error('no melee approach')}
function touch22(p,id){const q=id==='valve'?P22.valve:P22.cabinet;approach22(p,q,id==='valve');log('QA22_TAP '+id+' '+tutorialTap(p,dim().getBlock(q)))}
function wood22(p,id){const x=N22.find(x=>x.id===id);approach22(p,x.pos,false);log('QA22_WOOD '+id+' '+fieldTap(p,dim().getBlock(x.pos)))}
function craft22(p){const inv=p.getComponent('minecraft:inventory').container;if((items22(p)[NS+'material_wood']??0)<4)throw Error('not four branches');let rem=4;for(let i=0;i<inv.size&&rem;i++){const v=inv.getItem(i);if(v?.typeId!==NS+'material_wood')continue;const n=Math.min(rem,v.amount);if(n===v.amount)inv.setItem(i);else{v.amount-=n;inv.setItem(i,v)}rem-=n}if(rem||inv.addItem(new ItemStack(NS+'beam',1)))throw Error('craft stand-in failed');log('QA22_CRAFT_STANDIN four actual branches to one beam')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa_tutorial_play'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg,n]=ev.message.split(' '),p=pl22(n||arg);
 if(op==='start'||op==='restart'){q22a=gt22.spawnSimulatedPlayer({x:-17.5,y:66,z:15.5,dimension:dim()},'V022A','Survival');q22b=gt22.spawnSimulatedPlayer({x:-15.5,y:66,z:18.5,dimension:dim()},'V022B','Survival');q22a.teleport({x:-17.5,y:66,z:15.5});q22b.teleport({x:-15.5,y:66,z:18.5});q22a.clearVelocity();q22b.clearVelocity()}
 if(op==='walk'){p.navigateToLocation({x:-20.5,y:66,z:15.5},1);log('QA22_WALK')}
 if(op==='stop')p.stopMoving();
 if(op==='outside'){p.stopMoving();p.teleport({x:-17.5,y:66,z:15.5});p.clearVelocity()}
 if(op==='enter'){p.stopMoving();p.teleport({x:-19.5,y:66,z:15.5});p.clearVelocity()}
 if(op==='near'){melee22(p)}
 if(op==='staff'){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));}
 if(op==='branch'){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(p.selectedSlotIndex,new ItemStack(NS+'branch_staff',1))}
 if(op==='lastwear'){const inv=p.getComponent('minecraft:inventory').container,it=inv.getItem(p.selectedSlotIndex),d=it?.getComponent('minecraft:durability');if(it?.typeId!==NS+'branch_staff'||!d)throw Error('not branch staff');d.damage=d.maxDurability-1;inv.setItem(p.selectedSlotIndex,it)}
 if(op==='nativehit'){const e=melee22(p);p.lookAtEntity(e);log('QA89_USE '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='attack'){const e=melee22(p),before=hp22(e),r=playerAttack(world,p,e,Date.now(),true);log('QA22_ATTACK '+JSON.stringify({r,before}))}
 if(op==='touch')touch22(p,arg);
 if(op==='rear'){p.navigateToLocation({x:-20.5,y:66,z:19.5},1);log('QA22_REAR_WALK')}
 if(op==='respawn'){const k=NS+'tutorial.life.v1',s=JSON.parse(world.getDynamicProperty(k));if(s.phase!=='cooldown')throw Error('not cooldown');s.due=0;world.setDynamicProperty(k,JSON.stringify(s))}
 if(op==='summon'){const r=capture22(world,p,{species:'mete',kind:'craft',wildId:'qa22:mete',evidenceId:'qa22:mete'});if(!r.ok)throw Error('fixture ownership');handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id);handleSummonChat(world,p,'召喚獣:護衛')}
 if(op==='guard')handleSummonChat(world,p,'召喚獣:護衛');
 if(op==='recall')handleSummonChat(world,p,'召喚獣:戻す');
 if(op==='wood')wood22(p,arg);
 if(op==='craft')craft22(p);
 if(op==='state')status22();
 if(op==='leave'){q22a.disconnect();q22b.disconnect();q22a=q22b=null;}
}catch(e){log('QA22_ERROR '+String(e)+' '+e.stack)}})});
