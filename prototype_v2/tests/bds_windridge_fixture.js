import * as gt118 from '@minecraft/server-gametest';
import {GROUND_WINDRIDGE as P118} from './ground_windridge_plan.js';
import {readTreasureLedger as read118} from './treasure.js';
import {windridgeLifeSummary as summary118} from './windridge_life.js';
import {groundDiscoveryMarks as marks118} from './ground_map_landmarks.js';
let a118,b118;const jobs118=new Map(),heights118=new Map(P118.height.map(([x,z,y])=>[x+','+z,y])),xyz118=(x,y,z)=>({x,y,z});
const who118=p=>p.name.normalize('NFC').toLowerCase();
function ground118(p){let h=2166136261;for(const c of who118(p)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who:who118(p),found:[],ground:true}))}
function stop118(p){const id=jobs118.get(p.name);if(id)system.clearRun(id);jobs118.delete(p.name);p.stopMoving();p.clearVelocity()}
function floor118(x,z){if(x<334&&x>=332&&[-337,-336,-335,-252,-251,-250].includes(z))return -59;const h=heights118.get(x+','+z);return h===undefined?null:h+1}
function point118(x,z){const y=floor118(x,z);return y===null?null:xyz118(x+.5,y,z+.5)}
function route118(p,which){
 const side=which==='a',paths=P118.paths,main=paths[side?0:1],end=side?[366,-326]:[369,-268],i=main.findIndex(q=>q[0]===end[0]&&q[1]===end[1]);if(i<0)throw Error('junction');
 const corridor=new Set(),route=main.slice(0,i+1).concat(paths[side?3:4]),goal=side?[379,-311]:[371,-259],start=[Math.floor(p.location.x),Math.floor(p.location.z)];
 const add=(x,z,r=2)=>{for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)corridor.add((x+dx)+','+(z+dz))};
 for(const q of route)add(...q);add(...start);add(...goal,4);
 const key=q=>q.join(','),todo=[start],prev=new Map([[key(start),null]]);
 for(let i=0;i<todo.length;i++){const q=todo[i],a=point118(...q);if(key(q)===key(goal))break;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[q[0]+dx,q[1]+dz],s=key(k),v=point118(...k);if(prev.has(s)||!corridor.has(s)||!a||!v||Math.abs(v.y-a.y)>1||!bodyClear(dim(),v,.32))continue;prev.set(s,q);todo.push(k)}
 }
 if(!prev.has(key(goal)))throw Error('no actual route '+which+' '+todo.length);
 const steps=[];let q=goal;while(q){steps.push(point118(...q));q=prev.get(key(q))}steps.reverse();return steps.slice(1)
}
function walk118(p,which){
 stop118(p);const steps=route118(p,which);let i=0,n=0,old=null,stuck=0;
 log('QA118_ROUTE '+which+' '+steps.length+' '+JSON.stringify(steps[0])+' '+JSON.stringify(steps.at(-1)));
 const id=system.runInterval(()=>{try{
  if(!p.isValid||++n>2000){stop118(p);return}
  const q=steps[i],a=p.location;if(!q){stop118(p);log('QA118_ARRIVED '+which+' '+JSON.stringify(a));return}
  if(Math.hypot(q.x-a.x,q.z-a.z)<.35&&Math.abs(q.y-a.y)<.7){i++;p.stopMoving();return}
  if(old&&Math.hypot(a.x-old.x,a.z-old.z)<.025)stuck++;else stuck=0;old={...a};
  p.lookAtLocation({x:q.x,y:p.getHeadLocation().y,z:q.z});p.moveRelative(0,1,.65);if(q.y>a.y+.25||stuck>=5){p.jump();stuck=0}
 }catch(e){stop118(p);log('QA118_WALK_ERROR '+e)}},2);jobs118.set(p.name,id)
}
const q118=a=>({x:a[0],y:a[1],z:a[2]});
function tap118(p,target){stop118(p);p.lookAtBlock(target);log('QA118_NATIVE_TAP '+p.name+' '+p.interactWithBlock(target))}
function row118(p){if(!p)return null;const who=who118(p),k=NS+'ground_tile.windridge_record.v1.'+encodeURIComponent(who);return {loc:p.location,hp:p.getComponent('minecraft:health').currentValue,marker:world.getDynamicProperty(k)===who,cache:read118(world,p).opened.windridge_shelter??null,shards:read118(world,p).shards,observed:summary118(p),marks:marks118(p.name,[Math.floor(P118.marker[0]/16)+','+Math.floor(P118.marker[2]/16)],id=>groundTileStatus(id).phase==='complete',k=>world.getDynamicProperty(k))}}
function habitat118(p,group){
 stop118(p);const h=P118.habitats[group],s=P118.slots.find(v=>v.habitat===group),base=s.spawn;
 const cand=h.map(v=>({x:v[0]+.5,y:v[1],z:v[2]+.5})).filter(q=>Math.hypot(q.x-base[0],q.z-base[2])>5&&Math.hypot(q.x-base[0],q.z-base[2])<9&&bodyClear(dim(),q));
 if(!cand.length)throw Error('no habitat observation point');p.teleport(cand[0]);p.clearVelocity()
}
function look118(p,group){
 const es=dim().getEntities({type:NS+'wind_fawn',location:p.location,maxDistance:25}).filter(e=>e.getTags().some(t=>t.startsWith('windridge:'+group)));
 if(!es.length)throw Error('no fawn');const e=es[0],a=e.location,h=P118.habitats[group];
 const options=h.map(v=>({x:v[0]+.5,y:v[1],z:v[2]+.5})).filter(q=>Math.hypot(q.x-a.x,q.z-a.z)>3&&Math.hypot(q.x-a.x,q.z-a.z)<6&&Math.abs(q.y-a.y)<=1&&bodyClear(dim(),q)&&canSee(dim(),q,a));
 if(!options.length)throw Error('no lookout');stop118(p);p.teleport(options[0]);p.clearVelocity();let n=0;const id=system.runInterval(()=>{if(!p.isValid||!e.isValid||++n>45){stop118(p);return}p.lookAtLocation({...e.location,y:e.location.y+.65})},2);jobs118.set(p.name,id)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa118')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b118:a118,group=w==='b'?'east_glade':'west_glade';
 if(op==='players'){a118=gt118.spawnSimulatedPlayer({x:332.5,y:-59,z:-335.5,dimension:dim()},'QA118A','Survival');b118=gt118.spawnSimulatedPlayer({x:332.5,y:-59,z:-250.5,dimension:dim()},'QA118B','Survival');ground118(a118);ground118(b118);world.setTimeOfDay(1000)}
 if(op==='state')log('QA118_STATE '+JSON.stringify({tile:groundTileStatus(P118.id),life:windridgeLifeStatus(),entities:dim().getEntities({type:NS+'wind_fawn',location:{x:374.5,y:-55,z:-288.5},maxDistance:100}).map(e=>({tag:e.getTags(),loc:e.location,hp:e.getComponent('minecraft:health').currentValue})),samples:{seams:[-336,-251].map(z=>[typeAt(dim(),{x:333,y:-60,z}),typeAt(dim(),{x:334,y:-60,z})]),marker:typeAt(dim(),q118(P118.marker)),cache:typeAt(dim(),q118(P118.cache))},a:row118(a118),b:row118(b118)}));
 if(op==='fixtureMarker'){stop118(p);p.teleport({x:P118.marker[0]+.5,y:P118.marker[1],z:P118.marker[2]-.5});p.clearVelocity()}
 if(op==='fixtureCache'){stop118(p);p.teleport({x:P118.cache[0]+.5,y:P118.cache[1],z:P118.cache[2]-.5});p.clearVelocity()}
 if(op==='near'){const e=dim().getEntities({type:NS+'wind_fawn',location:p.location,maxDistance:25}).find(e=>e.getTags().some(t=>t.startsWith('windridge:'+group)));if(!e)throw Error('no fawn');const a=e.location,rows=P118.habitats[group].map(v=>({x:v[0]+.5,y:v[1],z:v[2]+.5})).filter(q=>Math.hypot(q.x-a.x,q.z-a.z)>1.5&&Math.hypot(q.x-a.x,q.z-a.z)<2.7&&Math.abs(q.y-a.y)<1&&bodyClear(dim(),q));if(!rows.length)throw Error('no fawn approach');stop118(p);p.teleport(rows[0]);p.clearVelocity();p.lookAtLocation({...a,y:a.y+.65});log('QA118_APPROACH '+JSON.stringify({p:p.location,tag:e.getTags(),a}))}
 if(op==='night')world.setTimeOfDay(15000);
 if(op==='walk')walk118(p,w);if(op==='marker')tap118(p,q118(P118.marker));if(op==='cache')tap118(p,q118(P118.cache));if(op==='habitat')habitat118(p,group);if(op==='look')look118(p,group);
 if(op==='leave'){if(a118){stop118(a118);a118.disconnect()}if(b118){stop118(b118);b118.disconnect()}a118=b118=null}
 }catch(e){log('QA118_ERROR '+e+' '+e.stack)}})});
