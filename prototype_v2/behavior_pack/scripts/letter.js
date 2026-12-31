import {world} from "@minecraft/server";
import {letterRead,letterTransition,letterActions,usable} from "./letter_rule.js";
const KEY="lanternmap:letter";
export const readLetter=()=>letterRead(world.getDynamicProperty(KEY));
export function canOffer(at){try{return usable(readLetter(),at)}catch{return false}}
export function optionsFor(player,npc,at){try{const s=readLetter();return {revision:s.revision,options:letterActions(s,player,npc,at)}}catch{return {revision:-1,options:[]}}}
export function applyLetter(request,at){
 try{const r=letterTransition(readLetter(),request,at);if(!r.ok)return r;
  // Shared world record is saved once before any user feedback; no physical letter is minted.
  world.setDynamicProperty(KEY,JSON.stringify(r.state));return r;
 }catch(err){console.log("[lanternmap] letter state unverified: "+err);return {ok:false,error:"手紙の記録を確定できません"}}
}
