import * as gt53 from '@minecraft/server-gametest';
let a53,b53,bad53;
function ground53(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const loc53=(p,q)=>{p.teleport(q);p.clearVelocity()};
const row53=p=>p?{pos:p.location,coverage:explorationCoverage(p),summary:explorationSummary(p)}:null;
function state53(){log('QA53_STATE '+JSON.stringify({a:row53(a53),b:row53(b53),old:groundTileStatus('east_meadow_01'),tile:groundTileStatus('windgrain_02'),village:villageStatus()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa53')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state53();
 if(op==='players'){a53=gt53.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA53A','Survival');b53=gt53.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA53B','Survival');ground53(a53);ground53(b53);const who=a53.name.normalize('NFC').toLowerCase();world.setDynamicProperty(NS+'ground_tile.meadow_record.v1.'+encodeURIComponent(who),who);system.runTimeout(()=>{loc53(a53,{x:263.5,y:-59,z:-106.5});loc53(b53,{x:300.5,y:-59,z:22.5})},10)}
 if(op==='walk')a53.navigateToLocation({x:263.5,y:-58,z:-97.5},1);
 if(op==='sky')loc53(a53,{x:0.5,y:71,z:13.5});
 if(op==='corrupt'){const key=NS+'exploration.v1.windgrain_02.'+encodeURIComponent(a53.name.toLowerCase());bad53=world.getDynamicProperty(key);world.setDynamicProperty(key,'{broken')}
 if(op==='return')loc53(a53,{x:263.5,y:-58,z:-97.5});
 if(op==='restore'){const key=NS+'exploration.v1.windgrain_02.'+encodeURIComponent(a53.name.toLowerCase());if(typeof bad53!=='string')throw Error('missing prior');world.setDynamicProperty(key,bad53)}
 if(op==='leave'){a53?.disconnect();b53?.disconnect();a53=b53=null}
 }catch(e){log('QA53_ERROR '+e+' '+e.stack)}})});
