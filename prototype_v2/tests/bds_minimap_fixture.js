import {readableTitle} from './display_ja.js';
import * as gt110 from '@minecraft/server-gametest';
import {minimapFor as mm110} from './minimap_runtime.js';
let a110,b110;
function ground110(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const row110=p=>p?{pos:p.location,enabled:minimapEnabled(p),hud:mm110(p),map:travelerMapSnapshot(p),rotation:p.getRotation(),intro:introActive(p)}:null;
const spawn110=(name,x)=>gt110.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},name,'Survival');
function loc110(p,q){if(!bodyClear(dim(),q))throw Error('blocked '+JSON.stringify(q));p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa110')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b110:a110;
 if(op==='players'||op==='rejoin'){a110=spawn110('QA110A',.5);b110=spawn110('QA110B',3.5)}
 if(op==='skip'){skipIntro(a110);skipIntro(b110)}
 if(op==='state')log('QA110_STATE '+JSON.stringify({a:row110(a110),b:row110(b110),stats:minimapStatus()}))
 if(op==='on'||op==='off')log('QA110_PREF '+p.name+' '+setMinimapEnabled(p,op==='on'))
 if(op==='sky')loc110(p,{x:12.5,y:71,z:4.5})
 if(op==='turn')p.setRotation({x:0,y:180})
 if(op==='under')loc110(p,{x:7.5,y:57,z:16.5})
 if(op==='ground'){ground110(p);loc110(p,{x:263.5,y:-59,z:-106.5})}
 if(op==='block'){openForms.add('player:'+p.name)}
 if(op==='unblock'){openForms.delete('player:'+p.name)}
 if(op==='title'){readableTitle(p,'QA110 normal title',{subtitle:'normal subtitle',fadeInDuration:0,stayDuration:40,fadeOutDuration:0})}
 if(op==='leave'){a110?.disconnect();b110?.disconnect();a110=b110=null}
}catch(e){log('QA110_ERROR '+e+' '+e.stack)}})});
