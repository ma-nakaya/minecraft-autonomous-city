import * as gt128grove from '@minecraft/server-gametest';
let a128g,b128g;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa128grove')return;system.run(()=>{try{
 const [op,w,x,y,z]=ev.message.split(' '),p=w==='b'?b128g:a128g;
 if(op==='state')log('QA128GROVE_STATE '+JSON.stringify({grove:valleyGroveStatus(),a:a128g?.location,b:b128g?.location}));
 if(op==='players'){a128g=gt128grove.spawnSimulatedPlayer({x:36.5,y:51,z:7.5,dimension:dim()},'QA128GROVEA','Survival');b128g=gt128grove.spawnSimulatedPlayer({x:63.5,y:71,z:0.5,dimension:dim()},'QA128GROVEB','Survival')}
 if(op==='walk'){p.navigateToLocation({x:Number(x),y:Number(y),z:Number(z)},1)}
 if(op==='leave'){a128g?.disconnect();b128g?.disconnect()}
}catch(e){log('QA128GROVE_ERROR '+e+' '+e.stack)}})});
