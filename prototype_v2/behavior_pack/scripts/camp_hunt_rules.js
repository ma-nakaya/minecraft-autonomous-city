// A bounded, fail-closed food task. Entity evidence is verified by the caller.
const stages=new Set(['reserved','dropped','collecting','carrying','meal_pending','done','lost']);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const pos=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function huntRecord(raw){
 if(raw===undefined)return {v:1,phase:'idle',guardGen:0};
 try{
  const r=JSON.parse(raw);
  if(r?.v!==1||!natural(r.guardGen))return null;
  if(r.phase==='idle')return r;
  if(!stages.has(r.phase)||r.guardGen<1||typeof r.prey!=='string'||!/^h5_[0-2]$/.test(r.prey)||!natural(r.preyGen)||r.preyGen<1||!pos(r.at)||!natural(r.expires)||!natural(r.created)||r.expires<=r.created)return null;
  if(['dropped','collecting','carrying','meal_pending','done'].includes(r.phase)&&typeof r.itemId!=='string')return null;
  if(['meal_pending','done'].includes(r.phase)&&(!natural(r.beforeMeals)||!natural(r.beforeMeal)||!natural(r.mealAt)||r.mealAt<=r.beforeMeal))return null;
  return r;
 }catch{return null}
}
export const huntTag=r=>'campfood:'+r.guardGen+':'+r.prey+':'+r.preyGen;
export function huntReserve(old,{guardGen,prey,preyGen,at,now}){
 if(!old||!natural(now)||!natural(guardGen)||guardGen<1||!natural(preyGen)||preyGen<1||typeof prey!=='string'||!/^h5_[0-2]$/.test(prey)||!pos(at))return null;
 if(old.guardGen===guardGen&&old.prey===prey&&old.preyGen===preyGen)return null;
 if(old.guardGen===guardGen&&!['idle','done','lost'].includes(old.phase))return null;
 return {v:1,phase:'reserved',guardGen,prey,preyGen,at:{...at},created:now,expires:now+180000};
}
export function huntDrop(r,id){
 return r?.phase==='reserved'&&typeof id==='string'&&id.length&&id.length<200?{...r,phase:'dropped',itemId:id}:null;
}
export function huntCollect(r,id,near,unique){
 return r?.phase==='dropped'&&id===r.itemId&&near===true&&unique===true?{...r,phase:'collecting'}:null;
}
export function huntCarry(r,removed){
 return r?.phase==='collecting'&&removed===true?{...r,phase:'carrying'}:null;
}
export function huntAbort(r,gen,now){
 if(!r||['idle','done','lost'].includes(r.phase))return r;
 if(r.guardGen!==gen||now>=r.expires||r.phase==='reserved'||r.phase==='collecting')return {...r,phase:'lost'};
 return r;
}
export function huntPrepareMeal(r,guard,now,lit,near,cooked){
 if(r?.phase!=='carrying'||guard?.phase!=='alive'||r.guardGen!==guard.gen||!natural(guard.meals)||!natural(guard.lastMeal)||!natural(now)||now<=guard.lastMeal||now>=r.expires||lit!==true||near!==true||cooked!==true)return null;
 return {...r,phase:'meal_pending',beforeMeals:guard.meals,beforeMeal:guard.lastMeal,mealAt:now};
}
export function huntMealDecision(r,guard){
 if(r?.phase!=='meal_pending'||guard?.phase!=='alive'||guard.gen!==r.guardGen)return 'conflict';
 if(guard.meals===r.beforeMeals+1&&guard.lastMeal===r.mealAt)return 'verified';
 if(guard.meals===r.beforeMeals&&guard.lastMeal===r.beforeMeal)return 'apply';
 return 'conflict';
}
export function huntMealDone(r,guard){
 return huntMealDecision(r,guard)==='verified'?{...r,phase:'done'}:null;
}
