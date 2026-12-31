// Pure world rules for East Reach. No Bedrock dependencies.
export const AIR='minecraft:air',NS='lanternmap:',REGEN=90000;
export const SPECIES=Object.freeze({
 veilback:{label:'霞背獣',type:NS+'veilback',diet:'veilflower',speed:.15,attack:0,activity:'day',description:'薄霞花を食べる草食。人や燈尾虫が近づくと逃げる。香灯で落ち着かせ、観察後に契約できる。'},
 cinderling:{label:'燈尾虫',type:NS+'cinderling',diet:'veilback',speed:.21,attack:2,activity:'night',description:'夜行性。霞背獣を追うが、人には警戒して間合いを取る。護身杖や召喚獣で実際に討伐し、結び笛を持っていれば契約できる。'}
});
export function installExpected(v,i,cursor,existing){return !existing||i>cursor?[AIR]:i<cursor?[v[6]]:[AIR,v[6]]}
export function nodeRecord(raw){
 if(raw===undefined)return {v:1,phase:'ready',due:0,seq:0,source:null};
 try{const s=JSON.parse(raw);return s?.v===1&&['ready','pending','cooldown'].includes(s.phase)&&Number.isSafeInteger(s.due)&&s.due>=0&&Number.isSafeInteger(s.seq)&&s.seq>=0&&[null,'player','wildlife'].includes(s.source)?s:null}catch{return null}
}
export function reserveNode(s,now,source){return s?.phase==='ready'&&['player','wildlife'].includes(source)?{...s,phase:'pending',due:now+REGEN,seq:s.seq+1,source}:null}
export function nodeNext(s,type,block,now,vacant=true){
 if(!s||!type||![AIR,block].includes(type))return 'blocked';
 if(s.phase==='pending')return type===AIR?'cooldown':'finishPending';
 if(s.phase==='ready')return type===block?'ready':'lost';
 if(s.phase==='cooldown'&&now>=s.due&&vacant)return type===block?'ready':'regrow';
 return 'wait';
}
export function playerRecord(raw,who,markerIds,plantIds){
 if(raw===undefined)return {v:1,who,markers:[],plants:[],species:[]};
 try{const s=JSON.parse(raw),valid=(a,ids)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(i=>ids.includes(i));return s?.v===1&&s.who===who&&valid(s.markers,markerIds)&&valid(s.plants,plantIds)&&valid(s.species,Object.keys(SPECIES))?s:null}catch{return null}
}
export function addDiscovery(s,group,id){return !s||!['markers','plants','species'].includes(group)?null:s[group].includes(id)?s:{...s,[group]:[...s[group],id]}}
export function gateRecord(raw){
 if(raw===undefined)return {v:1,phase:'closed'};
 try{const s=JSON.parse(raw);return s?.v===1&&['closed','pending','open'].includes(s.phase)?s:null}catch{return null}
}
export function gateCanOpen(s,blocks,lamp,held){if(!s||held!==NS+'scent_lantern')return false;if(s.phase==='open')return blocks.every(t=>t===AIR)&&lamp===NS+'lamp';if(s.phase==='closed')return blocks.every(t=>t===NS+'metal')&&lamp===NS+'metal';return blocks.every(t=>[AIR,NS+'metal'].includes(t))&&[NS+'metal',NS+'lamp'].includes(lamp)}
export function slotRecord(raw){
 if(raw===undefined)return {v:1,phase:'ready',gen:1,due:0,meals:0,lastMeal:0,lastAttack:0};
 try{const s=JSON.parse(raw);return s?.v===1&&['ready','pending','alive','cooldown'].includes(s.phase)&&['gen','due','meals','lastMeal','lastAttack'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.gen>=1?s:null}catch{return null}
}
export const slotTag=(id,s)=>'east:'+id+':'+s.gen;
export function spawnDecision(s,matches,now,observed){
 if(!s||matches>1)return 'conflict';
 if(matches===1)return s.phase==='pending'?'confirm':s.phase==='alive'?'alive':'conflict';
 if(['pending','alive'].includes(s.phase))return 'unobserved';
 return observed&&(s.phase==='ready'||s.phase==='cooldown'&&now>=s.due)?'spawn':'wait';
}
export function prepareSpawn(s){return {...s,phase:'pending',gen:s.phase==='cooldown'?s.gen+1:s.gen,due:0}}
export function retired(s,now){return s?.phase==='alive'?{...s,phase:'cooldown',due:now+180000}:null}
export function withinZone(p,z){return p.x>=z[0]+.45&&p.x<=z[1]+.55&&p.z>=z[2]+.45&&p.z<=z[3]+.55}

