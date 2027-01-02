import * as gt127city from '@minecraft/server-gametest';
import {towaInnRoomsStatus as inn127city} from './towa_inn_rooms.js';
import {fieldBagSnapshot as bag127city,moveBagToHotbar as move127city} from './field_bag.js';
import {bagSignature as sig127city} from './bag_rules.js';
import {minimapFor as mini127city} from './minimap_runtime.js';
let a127city,b127city;
const cityRow=p=>p?{pos:p.location,bag:bag127city(p),mini:mini127city(p),maps:['coarse','detail','overview'].map(m=>travelerMapSnapshot(p,undefined,null,m)),hp:p.getComponent('minecraft:health').currentValue}:null;
const citySpawn=(name,x,z)=>gt127city.spawnSimulatedPlayer({x,y:71,z,dimension:dim()},name,'Survival');
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa127city')return;system.run(()=>{try{
 const [op,which,x,z]=ev.message.split(' '),p=which==='b'?b127city:a127city;
 if(op==='state'){const n=actorMap().get('nagi');log('QA127CITY_STATE '+JSON.stringify({inn:inn127city(),nagi:n?.location,nagiState:states.get('nagi'),a:cityRow(a127city),b:cityRow(b127city),mapMetrics:travelerMapMetrics(),miniMetrics:minimapStatus()}))}
 if(op==='players'){a127city=citySpawn('QA127CITYA',-11.5,.5);b127city=citySpawn('QA127CITYB',-10.5,.5)}
 if(op==='mini'){setMinimapEnabled(p,true)}
 if(op==='walk'){p.navigateToLocation({x:Number(x),y:71,z:Number(z)},1)}
 if(op==='bag'){const c=p.getComponent('minecraft:inventory').container;const it=new ItemStack('minecraft:bow',1);it.nameTag='QA field bow';it.getComponent('minecraft:durability').damage=5;const s=[...Array(c.size).keys()].find(i=>i>=9&&!c.getItem(i));const t=[...Array(9).keys()].find(i=>!c.getItem(i));if(s===undefined||t===undefined)throw Error('test slots unavailable');c.setItem(s,it);const before=sig127city(c.getItem(s));const status=move127city(p,s,t,before,null);log('QA127CITY_BAG_SWAP '+JSON.stringify({status,from:s,to:t,after:sig127city(c.getItem(t)),before,empty:!c.getItem(s),selected:p.selectedSlotIndex}));}
 if(op==='leave'){a127city?.disconnect();b127city?.disconnect();a127city=b127city=null}
}catch(e){log('QA127CITY_ERROR '+e+' '+e.stack)}})});
