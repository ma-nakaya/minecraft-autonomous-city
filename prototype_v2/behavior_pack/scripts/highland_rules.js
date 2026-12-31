// Exact physical-state transitions for the shared highland relay.
export const RELAY={x:212,y:55,z:10},OFF="lanternmap:wind_relay_off",ON="lanternmap:wind_relay_on",LENS="lanternmap:wind_lens";
const AIR=new Set(["minecraft:air","minecraft:cave_air"]);
export function relayStep(state,type,floor,occupied=false){
 if(!type||!floor)return "unloaded";
 if(floor!=="lanternmap:path")return "conflict";
 if(state===undefined)return "corrupt";
 if(state===null)return AIR.has(type)?occupied?"occupied":"reserve_install":"conflict";
 if(state==="installing")return type===OFF?"finish_install":AIR.has(type)?occupied?"occupied":"install":"conflict";
 if(state==="off")return type===OFF?"off":"conflict";
 if(state==="activating")return type===ON?"finish_activate":type===OFF?"activate":"conflict";
 if(state==="on")return type===ON?"on":"conflict";
 return "corrupt";
}
export function canActivate(discoveries,held){return Array.isArray(discoveries)&&discoveries.includes("ruin")&&discoveries.includes("lookout")&&held===LENS}
