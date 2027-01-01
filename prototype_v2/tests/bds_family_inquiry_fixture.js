import * as gt83 from '@minecraft/server-gametest';
import {CLUE_ITEM as cl83,OWNER as ow83,clueKey as ck83,REPORT as shared83} from './family_clue_rules.js';
import {seenKey as sk83} from './erasure_scene_rules.js';
import {INQUIRY as I83,inquiryRead as read83,inquiryPlayer as rec83,inquiryFacts as facts83} from './family_inquiry_rules.js';
import {visibleBlock as vis83} from './investigation.js';
let a83,b83;
const who83=p=>p.name.toLowerCase(),spawn83=n=>gt83.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},n,'Survival');
function ground83(p,on){let h=2166136261;for(const k of who83(p)){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who:who83(p),found:[],ground:on}))}
function prior83(p,annex){const who=who83(p);world.setDynamicProperty(sk83(p.name),JSON.stringify({v:1,who,witnessed:false,discovered:true,inspectedOff:true}));world.setDynamicProperty(ck83(p.name),JSON.stringify({v:1,who,phase:'reported'}));world.setDynamicProperty(shared83,true);if(annex)world.setDynamicProperty(NS+'basin.annex.discovery.v1.'+encodeURIComponent(who),who)}
function info83(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container;return {loc:p.location,record:rec83(read83(world.getDynamicProperty(I83)),who83(p)),items:Array.from({length:inv.size},(_,i)=>({i,it:inv.getItem(i)})).filter(x=>x.it?.typeId===cl83).map(x=>({slot:x.i,owner:x.it.getDynamicProperty(ow83)}))}}
function move83(p,q){p.stopMoving();p.teleport(q);p.clearVelocity()}
function held83(p){const slot=info83(p).items[0]?.slot;if(slot===undefined)throw Error('trace absent');const inv=p.getComponent('minecraft:inventory').container;if(slot>8){const other=inv.getItem(0),it=inv.getItem(slot);inv.setItem(0,it);inv.setItem(slot,other);p.selectedSlotIndex=0}else p.selectedSlotIndex=slot}
function talk83(p,id){ground83(p,false);const e=actorMap().get(id);if(!e)throw Error(id+' absent');const l=e.location,q=[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[2,0],[0,2]].map(([x,z])=>({x:l.x+x,y:l.y,z:l.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,l));if(!q)throw Error('approach blocked '+id);move83(p,q);held83(p);p.lookAtEntity(e);log('QA83_NATIVE_RESIDENT '+id+' '+p.interactWithEntity(e))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa83')return;system.run(()=>{try{
 const [op,arg,id]=ev.message.split(' '),p=arg==='b'?b83:a83;
 if(op==='players'){a83=spawn83('QA83A');b83=spawn83('QA83B')}
 if(op==='prior'){prior83(a83,true);prior83(b83,false)}
 if(op==='state')log('QA83_STATE '+JSON.stringify({site:inquiryStatus(),workshop:workshopStatus(),a:info83(a83),b:info83(b83),nagi:storyFactsFor(world,actorMap().get('nagi')).filter(x=>x.id.startsWith('story2-nagi-')),yuno:storyFactsFor(world,actorMap().get('yuno')).filter(x=>x.id.startsWith('story2-yuno-'))}));
 if(op==='talk')talk83(p,id);
 if(op==='use'){p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z});log('QA83_NATIVE_USE '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='fallback')log('QA83_MENU_HANDLER '+inquiryTalk(p,actorMap().get(id),id));
 if(op==='ground'){ground83(p,true);move83(p,{x:452.5,y:-51,z:104.5})}
 if(op==='panel'){const q={x:451,y:-51,z:103};p.lookAtBlock(q);log('QA83_NATIVE_PANEL '+p.interactWithBlock(q))}
 if(op==='stone')p.navigateToLocation({x:458.5,y:-51,z:105.5},1);
 if(op==='door')p.navigateToLocation({x:454.5,y:-51,z:106.5},1);
 if(op==='inside')p.navigateToLocation({x:455.5,y:-51,z:109.5},1);
 if(op==='ledger'){const q={x:457,y:-50,z:111};p.lookAtBlock(q);log('QA83_NATIVE_LEDGER '+vis83(p,q,.35,4)+' '+p.interactWithBlock(q))}
 if(op==='leave'){a83?.disconnect();b83?.disconnect();a83=b83=null}
 }catch(e){log('QA83_ERROR '+e+' '+e.stack)}})});
