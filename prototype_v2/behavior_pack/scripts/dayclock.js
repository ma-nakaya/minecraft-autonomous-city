import {world,system} from "@minecraft/server";
import {CLOCK_KEY,PULSE_TICKS,skyAdvance,clockPhase} from "./dayclock_rules.js";
const INIT="lanternmap:initialized_v2";let reported=false;
export function clockStatus(){try{return {mode:world.getDynamicProperty(CLOCK_KEY)===true&&!world.gameRules.doDayLightCycle?"slow":world.gameRules.doDayLightCycle?"native":"paused",phase:clockPhase(world.getTimeOfDay()),tod:world.getTimeOfDay(),absolute:world.getAbsoluteTime(),players:world.getAllPlayers().length}}catch{return {mode:"unavailable"}}}
export function clockSummary(){const s=clockStatus();return s.mode==="slow"?"時間帯："+s.phase+"（ゆっくり進行）":""}
system.runInterval(()=>{
 if(world.getDynamicProperty(INIT)!==true)return;
 try{
  const rule=world.gameRules,owned=world.getDynamicProperty(CLOCK_KEY);
  if(owned===undefined){if(!rule.doDayLightCycle)return;world.setDynamicProperty(CLOCK_KEY,true);rule.doDayLightCycle=false;if(rule.doDayLightCycle)throw Error("native clock remains enabled");console.log("[lanternmap] slow day cycle enabled");}
  else if(owned!==true||rule.doDayLightCycle)return; // explicit native-clock overrides are respected
  if(!world.getAllPlayers().length)return;
  const now=world.getAbsoluteTime(),next=skyAdvance(now);if(next===null)throw Error("invalid sky time");
  world.setAbsoluteTime(next);
  if(world.getAbsoluteTime()!==next)throw Error("sky clock not verified");
 }catch(e){if(!reported){reported=true;console.warn("[lanternmap] slow clock paused: "+e)}}
},PULSE_TICKS);
