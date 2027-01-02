import {storyTitleActive} from './story_title.js';
import {readableActionBar,readableTitle,readableText} from './display_ja.js';
import {richBattleHud,hudPacket} from './battle_hud_rules.js';
import {world,system} from "@minecraft/server";
import {advanceDisplay,validFrame} from "./battle_display_rules.js";
const frames=new Map(),sessions=new Map();
let stats={starts:0,bars:0,clears:0,errors:0,richFrames:0};
const playable=p=>{try{return p&&p.isValid&&["overworld","minecraft:overworld"].includes(p.dimension.id)&&["survival","adventure"].includes(String(p.getGameMode()).toLowerCase())&&(p.getComponent("minecraft:health")?.currentValue??0)>0}catch{return false}};
function snapshot(e){try{const c=e.getComponent("minecraft:health"),hp=c.currentValue,max=c.effectiveMax??c.defaultValue;if(e.isValid&&hp>0&&max>0&&hp<=max)return {id:e.id,hp,max}}catch{}return null}
// Each combat system replaces its observations every tick. Never infer fights from a nearby type.
export function publishBattle(kind,rows){
 const at=system.currentTick,result=new Map();
 for(const r of rows){try{if(!playable(r.player))continue;const enemies=r.entities.map(snapshot);if(enemies.some(x=>!x))continue;const frame={kind,key:kind+":"+r.key,enemies,warning:r.warning??""};if(validFrame(frame))result.set(r.player.id,frame)}catch{}}
 frames.set(kind,{at,rows:result});
}
export function hasBattleDisplay(p){return sessions.has(p.id)}
export function battleDisplayFor(p){return sessions.get(p.id)??null}
export function battleDisplayStatus(){return {active:sessions.size,stats:{...stats},players:[...sessions.values()].map(x=>({kind:x.kind,key:x.key,line:x.line,starts:x.starts}))}}
function tick(){
 const ps=world.getAllPlayers(),ids=new Set(ps.map(p=>p.id));
 for(const id of sessions.keys())if(!ids.has(id))sessions.delete(id);
 for(const p of ps){
  const previous=sessions.get(p.id),now=system.currentTick,available=playable(p)?[...frames.values()].filter(x=>now-x.at<=12).map(x=>x.rows.get(p.id)).filter(Boolean):[];
  const decision=advanceDisplay(previous,available);
  try{
   if(decision.clear){try{if(!storyTitleActive(p))p.onScreenDisplay.setTitle('',{subtitle:'',fadeInDuration:0,stayDuration:0,fadeOutDuration:0})}catch{}readableActionBar(p,"");stats.clears++;sessions.delete(p.id);continue}
   if(!decision.state)continue;
   const introUntil=decision.start?now+44:previous?.introUntil??now,story=storyTitleActive(p),rich=!story&&richBattleHud(p)&&now>=introUntil;
   if(decision.start){if(!story)readableTitle(p,decision.title.title,{subtitle:decision.title.subtitle,fadeInDuration:4,stayDuration:30,fadeOutDuration:8});stats.starts++}
   if(rich){
    const hud=decision.hud,packet=hudPacket(hud.hp,hud.max,readableText(hud.heading));
    if(packet){if(previous?.hudTitle!==packet.title||previous?.hudMarker!==packet.subtitle||now-(previous.hudAt??0)>=30){p.onScreenDisplay.setTitle(packet.title,{subtitle:packet.subtitle,fadeInDuration:0,stayDuration:45,fadeOutDuration:0});stats.richFrames++;decision.hudAt=now}else decision.hudAt=previous.hudAt;
     // Keep warnings and a small numeric fallback even in rich mode.
     readableActionBar(p,hud.warning||hud.heading);decision.hudTitle=packet.title;decision.hudMarker=packet.subtitle
    }else readableActionBar(p,decision.line);
   }else {if(previous?.hudMarker&&!decision.start&&!story)p.onScreenDisplay.setTitle('',{subtitle:'',fadeInDuration:0,stayDuration:0,fadeOutDuration:0});readableActionBar(p,decision.line)}
   stats.bars++;
   sessions.set(p.id,{...decision.state,line:decision.line,starts:(previous?.starts??0)+(decision.start?1:0),introUntil,hudAt:decision.hudAt,hudTitle:decision.hudTitle,hudMarker:decision.hudMarker});
  }catch{stats.errors++;sessions.delete(p.id)}
 }
}
system.runInterval(tick,10);
