// Night shifts are deterministic world time, but sleep is only true at a real
// clear shelter location. Threat/noise processing wakes before any routine.
export const CAMP_ACTIVITY=Object.freeze({awake:0,sleep:1,watch:2});
const q=(x,y,z)=>Object.freeze({x:x+.5,y,z:z+.5});
const shelter=Object.freeze({club:[q(235,-53,-278),q(236,-53,-279),q(235,-53,-277)],thrower:[q(237,-53,-278),q(237,-53,-279),q(238,-53,-278)]});
const lookout=Object.freeze([q(240,-53,-281),q(242,-53,-279),q(240,-53,-277)]);
export function campShift(role,tod){
 if(!['club','thrower'].includes(role)||!Number.isFinite(tod)||tod<13000||tod>=23000)return 'day';
 return (tod<18000?role==='club':role==='thrower')?'sleep':'watch';
}
export function campRoutinePlan(role,tod,{alert=false,clear=()=>false,roof=()=>false,occupied=()=>true}={}){
 if(alert)return {mode:'awake',goal:null};
 const shift=campShift(role,tod);if(shift==='day')return {mode:'day',goal:null};
 const rows=shift==='sleep'?shelter[role]:lookout;
 const goal=rows.find(q=>clear(q)&&!occupied(q)&&(shift!=='sleep'||roof(q)));
 return goal?{mode:shift,goal}:{mode:'awake',goal:null};
}
export function campRoutineActivity(plan,actorLoc,distance,threat=false){
 if(!plan?.goal||threat||distance(actorLoc,plan.goal)>.18)return CAMP_ACTIVITY.awake;
 return plan.mode==='sleep'?CAMP_ACTIVITY.sleep:plan.mode==='watch'?CAMP_ACTIVITY.watch:CAMP_ACTIVITY.awake;
}
