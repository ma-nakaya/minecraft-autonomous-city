// Per-player opt-in for a renderer-dependent, original JSON UI layer.
export const HUD_PREF='lanternmap:rich_battle_hud.v1',BATTLE_MARKER='MemoriaBattleHUD_v1_';
export function gaugeStep(hp,max){return Number.isFinite(hp)&&Number.isFinite(max)&&max>0&&hp>=0&&hp<=max?Math.max(0,Math.min(12,Math.ceil(12*hp/max))):null}
export const hudPacket=(hp,max,heading)=>{const n=gaugeStep(hp,max);return n===null||typeof heading!=='string'||!heading?null:{title:heading,subtitle:BATTLE_MARKER+n}};
export function richBattleHud(p){try{return p.getDynamicProperty(HUD_PREF)===true}catch{return false}}
export function setRichBattleHud(p,on){try{if(typeof on!=='boolean')return false;p.setDynamicProperty(HUD_PREF,on);return p.getDynamicProperty(HUD_PREF)===on}catch{return false}}
