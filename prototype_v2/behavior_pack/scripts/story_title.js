import {world,system} from '@minecraft/server';
import {readableTitle} from './display_ja.js';
import {leaseUntil,activeStoryTitle} from './title_priority_rules.js';
const leases=new Map();
export const storyTitleActive=p=>activeStoryTitle(p,leases,system.currentTick);
export function storyTitle(p,title,options){
 // Use the ordinary title observer so the minimap releases ownership,
 // then preserve the story title for the entire configured duration.
 const r=readableTitle(p,title,options);
 leases.set(p.id,leaseUntil(system.currentTick,options));
 return r
}
export function storyTitleStatus(p){const active=storyTitleActive(p);return {active,until:active?leases.get(p.id):null}}
system.runInterval(()=>{const ids=new Set(world.getAllPlayers().map(p=>p.id));for(const id of leases.keys())if(!ids.has(id)||leases.get(id)<=system.currentTick)leases.delete(id)},20);
