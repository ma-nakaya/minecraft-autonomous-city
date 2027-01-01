import {sendReadable} from './display_ja.js';
import {sluiceReady} from './sluice.js';
import {eastReady} from './east.js';
import {world,system} from '@minecraft/server';
import {groundMode} from './ocean.js';
import {seaArea,huntArea} from './ocean_rules.js';
import {MusicDirector,sceneFor,preferences,chooseVolume,DEFAULT_VOLUME,VOLUMES} from './music_rules.js';
const KEY='lanternmap:music.preferences.v1',INIT='lanternmap:initialized_v2';
const director=new MusicDirector(),combat=new Map();
const HOSTILE=['lanternmap:abyss_glider','lanternmap:outer_stalker','lanternmap:trial_guardian','lanternmap:rekkyu','lanternmap:pipe_shell'];
const principal=p=>p.name.normalize('NFC').toLowerCase();
const once=new Set();
function fail(code){if(!once.has(code)){once.add(code);console.warn('[lanternmap] music '+code)}}
function read(){try{return preferences(world.getDynamicProperty(KEY))}catch{return null}}
export function musicVolume(p){const rows=read();return rows?.find(e=>e.name===principal(p))?.volume??DEFAULT_VOLUME}
export function musicSummary(p){return 'BGM: '+Math.round(musicVolume(p)*100)+'%（効果音とは別）'}
export function musicCommand(p,m){
 const match=/^音楽:(0|30|60|100)$/.exec(m);if(!match)return false;
 const rows=chooseVolume(read(),principal(p),Number(match[1])/100);
 if(!rows){sendReadable(p,'音楽設定を確認できません。');fail('preferences_unavailable');return true}
 try{const raw=JSON.stringify({v:1,rows});world.setDynamicProperty(KEY,raw);
 if(world.getDynamicProperty(KEY)!==raw)throw Error('readback');
 sendReadable(p,musicSummary(p));return true}catch{fail('preferences_save');sendReadable(p,'音楽設定を保存できません。');return true}
}
export function musicStatus(){return {...director.status(),preferences:read()===null?'corrupt':'ready'}}
const nearHostile=p=>HOSTILE.some(type=>(type!=='lanternmap:abyss_glider'||seaArea(p.location))&&p.dimension.getEntities({type,location:p.location,maxDistance:type==='lanternmap:abyss_glider'?29:15}).length>0);
function scene(p,now){
 const loc=p.location,ground=groundMode(p)&&loc.y<-12,over=['overworld','minecraft:overworld'].includes(p.dimension.id);
 if(!over)return null;
 // Look only for relevant loaded nearby creatures, and remember actual damage briefly.
 const inland=eastReady()&&loc.x>=84&&loc.x<=155&&loc.z>=-205&&loc.z<=-147||sluiceReady()&&loc.x>=156&&loc.x<=205&&loc.z>=-194&&loc.z<=-156;
 const baseline=sceneFor({...loc,ground,sea:seaArea(loc),danger:false,inland,over});
 const dangerous=(combat.get(p.id)??0)>now||(baseline!=='town'&&nearHostile(p))||(ground&&huntArea(loc));
 return sceneFor({...loc,ground,sea:seaArea(loc),danger:dangerous,inland,over});
}
try{world.afterEvents.entityHurt.subscribe(ev=>{const p=ev.hurtEntity,a=ev.damageSource?.damagingEntity;
 if(p?.typeId==='minecraft:player'&&a&&HOSTILE.includes(a.typeId))combat.set(p.id,system.currentTick+240);
 if(a?.typeId==='minecraft:player'&&p&&HOSTILE.includes(p.typeId))combat.set(a.id,system.currentTick+240);
})}catch{fail('hurt_event_unavailable')}
system.runInterval(()=>{
 if(world.getDynamicProperty(INIT)!==true)return;
 const ps=world.getAllPlayers(),ids=new Set(ps.map(p=>p.id)),now=system.currentTick;
 director.removeAbsent(ids);for(const id of combat.keys())if(!ids.has(id)||combat.get(id)<=now)combat.delete(id);
 for(const p of ps){try{
  if(typeof p.playMusic!=='function'||typeof p.stopMusic!=='function'){fail('api_unavailable');continue;}
  director.update(p.id,scene(p,now),musicVolume(p),now,{stop:()=>p.stopMusic(),play:(id,volume)=>p.playMusic(id,{volume,fade:.15,loop:true})});
 }catch{fail('scene_unavailable')}}
},20);

