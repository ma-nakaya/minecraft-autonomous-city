// Isolated BDS fixture only; use simulated players and no real AI.
import * as gt from '@minecraft/server-gametest';
import {musicVolume} from './music.js';
import {saveCoastDiscovery} from './coast_rules.js';
import {groundTravel} from './ocean.js';
let qM1,qM2;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 const [op,n]=ev.message.split(' '),p=n==='2'?qM2:qM1;
 if(ev.id!==NS+'qa_music')return;
 if(op==='start'){qM1=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'V017TOWN','Survival');qM2=gt.spawnSimulatedPlayer({x:7.5,y:49,z:-54.5,dimension:dim()},'V017FIELD','Survival')}
 if(op==='mute')musicCommand(p,'音楽:0');
 if(op==='loud')musicCommand(p,'音楽:100');
 if(op==='town')p.teleport({x:0.5,y:71,z:13.5});
 if(op==='field')p.teleport({x:7.5,y:49,z:-54.5});
 if(op==='ground'){if(!saveCoastDiscovery(world,p,'shore')||!saveCoastDiscovery(world,p,'reef'))throw Error('fixture discovery');p.teleport({x:9.5,y:50,z:-82.5});if(!groundTravel(p,'down'))throw Error('fixture descent')}
 if(op==='sea'){p.teleport({x:3.5,y:-26,z:-152.5});p.addEffect('water_breathing',600,{showParticles:false})}
 if(op==='danger'){p.teleport({x:13.5,y:-34,z:-169.5});p.addEffect('water_breathing',600,{showParticles:false})}
 if(op==='harbor')p.teleport({x:8.5,y:-22,z:-148.5});
 if(op==='status')log('QA_MUSIC_STATE '+JSON.stringify({music:musicStatus(),a:musicVolume(qM1),b:musicVolume(qM2),pos:[qM1.location,qM2.location]}));
 if(op==='leave'){qM1?.disconnect();qM2?.disconnect();qM1=qM2=null;}
}catch(e){log('QA_MUSIC_ERROR '+String(e))}})});

