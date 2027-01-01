import * as gt55 from '@minecraft/server-gametest';
import {performShop as city55} from './economy.js';
import {villageOps as V55,villageState as read55} from './village_rules.js';
import {planTrade as plan55,exchangeWrites as writes55,WOOD as wood55,RATION as ration55} from './market_rules.js';
import {tradeInventory as inv55,inventorySignature as sig55,writeInventorySlot as write55,tradeOwner as owner55} from './trade_inventory.js';
let a55,b55;
function ground55(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const row55=p=>p?{pos:p.location,money:shopBalance(p),wood:Array.from({length:inv55(p).size},(_,i)=>sig55(inv55(p),i)).filter(s=>s?.type===wood55).reduce((a,b)=>a+b.amount,0),food:Array.from({length:inv55(p).size},(_,i)=>sig55(inv55(p),i)).filter(s=>s?.type===ration55).reduce((a,b)=>a+b.amount,0)}:null;
function state55(){log('QA55_STATE '+JSON.stringify({village:villageStatus(),a:row55(a55),b:row55(b55),entities:dim().getEntities({type:NS+'village_resident'}).map(e=>({tags:e.getTags(),loc:e.location,carry:e.getProperty(NS+'carrying'),working:e.getProperty(NS+'working'),hp:e.getComponent('minecraft:health').currentValue})),shelf:typeAt(dim(),{x:315,y:-54,z:-65}),partsBox:typeAt(dim(),{x:315,y:-54,z:-68}),bench:typeAt(dim(),{x:306,y:-54,z:-73}),woodBox:typeAt(dim(),{x:304,y:-54,z:-67}),foodBox:typeAt(dim(),{x:274,y:-54,z:-71}),west:economyStatus().find(z=>z.id==='west'),north:groundTileStatus('northwood_03')}))}
const loc55=(p,q)=>{p.teleport(q);p.clearVelocity()};
function counter55(p,which){const v=which==='a'?{x:279.5,y:-54,z:-80.5}:{x:278.5,y:-54,z:-79.5};if(!bodyClear(dim(),v))throw Error('counter approach');loc55(p,v);p.lookAtBlock({x:278,y:-54,z:-81})}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa55')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b55:a55;
 if(op==='state')state55();
 if(op==='players'){a55=gt55.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA55A','Survival');b55=gt55.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA55B','Survival');ground55(a55);ground55(b55);system.runTimeout(()=>{loc55(a55,{x:286.5,y:-54,z:-76.5});loc55(b55,{x:307.5,y:-54,z:-42.5})},10)}
 if(op==='blockSite'){loc55(b55,{x:315.5,y:-54,z:-64.5})}
 if(op==='unblockSite'){loc55(b55,{x:314.5,y:-54,z:-70.5})}
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='counter'){counter55(p,who||'a');log('QA55_COUNTER '+p.interactWithBlock({x:278,y:-54,z:-81}))}
 if(op==='seed'){inv55(p).setItem(5,new ItemStack(wood55,who==='a'?2:1))}
 if(op==='trade'){counter55(p,who||'a');log('QA55_TRADE '+who+' '+JSON.stringify(performVillageTrade(p)))}
 if(op==='remote'){loc55(p,{x:286.5,y:-54,z:-76.5});log('QA55_REMOTE '+JSON.stringify(performVillageTrade(p)))}
 if(op==='reservePaid'){counter55(p,who||'a');inv55(p).setItem(5,new ItemStack(wood55,2));const key=NS+'windgrain.food.v1',s=read55(world.getDynamicProperty(key));const inv=inv55(p),plan=plan55(Array.from({length:inv.size},(_,i)=>sig55(inv,i)),owner55(p)),next=V55.reserveTrade(s,'qa55-paid-'+(s.seq+1),time(),plan);if(!next||plan.before.length!==2)throw Error('reserve');world.setDynamicProperty(key,JSON.stringify(next));if(!write55(inv,writes55(plan,'before')[0]))throw Error('pay');log('QA55_PAID_PARTIAL')}
 if(op==='city'){loc55(a55,{x:-4.5,y:71,z:-18.5});loc55(b55,{x:-3.5,y:71,z:-18.5});a55.lookAtBlock({x:-5,y:71,z:-20});inv55(a55).setItem(6,new ItemStack(NS+'material_pipe_shell',1));log('QA55_CITY '+JSON.stringify(city55(a55,'sellShell'))+' shellLeft '+(inv55(a55).getItem(6)?.amount??0))}
 if(op==='leave'){a55?.disconnect();b55?.disconnect();a55=b55=null}
 }catch(e){log('QA55_ERROR '+e+' '+e.stack)}})});
