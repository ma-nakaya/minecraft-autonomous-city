export const WIND_GATES=[10.5,13.5],WIND_LIMIT=160;
export function shutterClosed(tick,index){return Math.floor((tick+index*40)%80)>=38}
export function corridor(p){return !!p&&p.x>=40.05&&p.x<=40.95&&p.y>=50.9&&p.y<=51.35&&p.z>=7&&p.z<=15.35}
export function beginWind(p,tick){return corridor(p)&&p.z<9.65?{stage:0,start:tick,last:tick,pos:{...p},open:[false,false]}:null}
// Each proof requires continuous actual player coordinates inside the physical corridor.
// A closed shutter, discontinuous movement, reverse crossing or expiry invalidates the attempt.
export function windStep(s,p,tick,open){
 if(!corridor(p))return null;
 if(!s)return beginWind(p,tick);
 if(!Number.isInteger(tick)||tick<=s.last||tick-s.last>5||Math.hypot(p.x-s.pos.x,p.y-s.pos.y,p.z-s.pos.z)>.95)return beginWind(p,tick);
 if(s.stage>0&&tick-s.start>WIND_LIMIT)return beginWind(p,tick);
 if(s.stage>0&&p.z<WIND_GATES[s.stage-1]-.3)return beginWind(p,tick);
 let n={...s,last:tick,pos:{...p},open:[...open]};
 if(s.stage<2&&s.pos.z<WIND_GATES[s.stage]&&p.z>=WIND_GATES[s.stage]){
  if(!open[s.stage]||!s.open[s.stage])return null;
  n.stage=s.stage+1;if(s.stage===0)n.start=tick;
 }
 return n;
}
export function windFinished(s,p){return s?.stage===2&&corridor(p)&&p.z>=14.5}
export function windReceipt(raw,who){if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&(['new','proved','done'].includes(s.phase)&&s.slot===undefined||s.phase==='pending'&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<36)?s:null}catch{return null}}
