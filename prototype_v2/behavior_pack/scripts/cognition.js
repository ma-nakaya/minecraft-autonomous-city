// Bounded grounded self-model: only verified outcomes change autobiographical memory.
const idPattern=/^[A-Za-z0-9_:-]{1,120}$/;
const token=v=>typeof v==="string"&&idPattern.test(v);
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
const tick=n=>Number.isSafeInteger(n)&&n>=0;
const outcomes=["success","blocked","interrupted","failed"];
const kinds=new Set(["move","inspect","work","restock","eat","sleep","approach_talk","reply","offer_letter","guide","wait"]);
export function newCognition(){return {v:1,places:[],skills:[],recent:[],last:null};}
export function validateCognition(v){
 if(v===undefined)return newCognition();
 if(!v||v.v!==1||!Array.isArray(v.places)||!Array.isArray(v.skills)||!Array.isArray(v.recent)||v.places.length>16||v.skills.length>11||v.recent.length>24)throw Error("invalid cognition");
 const row=r=>r&&token(r.key)&&outcomes.every(k=>count(r[k]))&&tick(r.at)&&outcomes.includes(r.last);
 if(![v.places,v.skills].every(a=>a.every(row)&&new Set(a.map(x=>x.key)).size===a.length)||!v.skills.every(x=>kinds.has(x.key)))throw Error("invalid cognitive counters");
 if(!v.recent.every(x=>x&&token(x.id)&&kinds.has(x.kind)&&(x.site===null||token(x.site))&&outcomes.includes(x.result)&&tick(x.at))||new Set(v.recent.map(x=>x.id)).size!==v.recent.length||!(v.last===null||token(v.last)))throw Error("invalid cognitive episodes");
 return v;
}
function add(list,key,result,at,max){let row=list.find(x=>x.key===key);if(!row){row={key,success:0,blocked:0,interrupted:0,failed:0};list.push(row)}row[result]=Math.min(100000,row[result]+1);row.at=at;row.last=result;list.sort((a,b)=>b.at-a.at);list.splice(max);}
export function rememberOutcome(state,action,ok,detail,at){
 if(!action||!kinds.has(action.kind)||!tick(at)||!token(action.id))return false;
 const c=state.cognition=validateCognition(state.cognition);
 if(c.last===action.id||c.recent.some(x=>x.id===action.id))return false;
 const result=ok?"success":/会話のため|中断|離れ|再試行待ち/.test(detail)?"interrupted":/経路|立ち往生|blocked|unloaded|時間内|目的地/.test(detail)?"blocked":"failed";
 const site=["move","inspect","restock","guide"].includes(action.kind)&&token(action.target??"")?action.target:action.kind==="work"?"work":action.kind==="sleep"||action.kind==="eat"?"home":null;
 add(c.skills,action.kind,result,at,11);if(site)add(c.places,site,result,at,16);
 // Record stable world action and site only, never player names, text, private relationships or guessed events.
 c.recent.push({id:action.id,kind:action.kind,site,result,at});c.recent=c.recent.slice(-24);c.last=action.id;return true;
}
export function recallCognition(v){const c=validateCognition(v);return {places:c.places.slice(0,8),skills:c.skills,episodes:c.recent.slice(-8).map(({kind,site,result,at})=>({kind,site,result,at}))};}
export function siteLearningPenalty(v,site,now){const r=validateCognition(v).places.find(x=>x.key===site);return r?.last==="blocked"&&now-r.at<3600?Math.min(12,4+r.blocked):0;}
