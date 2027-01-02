// Rich battle HUD is always on for every player (owner decision 2027-01-02):
// no per-player preference gate. The gauge is a renderer-dependent JSON UI layer.
export const BATTLE_MARKER='MemoriaBattleHUD_v1_';
export function gaugeStep(hp,max){return Number.isFinite(hp)&&Number.isFinite(max)&&max>0&&hp>=0&&hp<=max?Math.max(0,Math.min(12,Math.ceil(12*hp/max))):null}
export const hudPacket=(hp,max,heading)=>{const n=gaugeStep(hp,max);return n===null||typeof heading!=='string'||!heading?null:{title:heading,subtitle:BATTLE_MARKER+n}};
