import {validExpedition} from "./expedition_rules.js";
import {newExperience,validateExperience,recallGuideSites} from "./experience.js";
import {newCognition,validateCognition,rememberOutcome,recallCognition} from "./cognition.js";
// Pure game rules. No Bedrock API or AI provider is allowed to mutate these facts implicitly.
export const ACTIONS = Object.freeze(["wait","move","inspect","work","restock","eat","sleep","approach_talk","reply","offer_letter","guide"]);
export const MAX_INPUT = 240, MAX_SPEECH = 240, MAX_MEMORY = 24;
const clamp = (n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
export const clean = (v,max=240)=> typeof v==="string" ? v.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,"").replace(/§./g,"").trim().slice(0,max) : "";
export const isNight = (tod)=>tod>=12000&&tod<22500;
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function createState(profile,tick=0) {
 return {version:1,id:profile.id,revision:0,seq:0,lastTime:tick,needs:{hunger:.30,fatigue:.18,social:.45},stock:{...profile.stock},action:null,history:[],inbox:[],cooldowns:{},knownSites:[],lastReason:"",experience:newExperience(),cognition:newCognition()};
}
export function loadState(raw,profile,time=0) {
 if(raw===undefined||raw===null)return createState(profile,time);
 // Corrupt state must not silently become a new person: caller quarantines the resident.
 const s=typeof raw==="string"?JSON.parse(raw):raw;
 if(!s||s.version!==1||s.id!==profile.id||!Number.isSafeInteger(s.revision)||!Number.isSafeInteger(s.seq)||!s.needs||!s.stock||!Array.isArray(s.history)||!Array.isArray(s.inbox)||!Array.isArray(s.knownSites)||!s.cooldowns||typeof s.cooldowns!=="object")throw Error("invalid saved resident "+profile.id);
 if(!["hunger","fatigue","social"].every(k=>Number.isFinite(s.needs[k])&&s.needs[k]>=0&&s.needs[k]<=1)||!Object.values(s.stock).every(x=>Number.isSafeInteger(x)&&x>=0)||typeof s.lastTime!=="number"||!Number.isFinite(s.lastTime))throw Error("invalid saved values "+profile.id);
 if(s.economyMealsServed!==undefined&&(!Number.isSafeInteger(s.economyMealsServed)||s.economyMealsServed<0))throw Error("invalid economy receipt");
 if(s.lastRestock!==undefined&&!Number.isSafeInteger(s.lastRestock))throw Error("invalid resupply time "+profile.id);
 if(s.action&&(!ACTIONS.includes(s.action.kind)||typeof s.action.id!=="string"||!["travel","acting","sleeping","waiting","sleeping_pending","waking_pending"].includes(s.action.phase)))throw Error("invalid saved action "+profile.id);
 if(s.action?.kind==="guide"&&(!s.action.recipient?.startsWith("player:")||typeof s.action.target!=="string"))throw Error("invalid saved guide "+profile.id);
 if(s.action?.expedition!==undefined&&(s.action.kind!=="guide"||!validExpedition(s.action.expedition)))throw Error("invalid expedition state");
 if(s.action){for(const key of ["activeTicks","phaseTicks"]){if(s.action[key]===undefined)s.action[key]=0;else if(!Number.isSafeInteger(s.action[key])||s.action[key]<0)throw Error("invalid active action clock")}}
 s.experience=validateExperience(s.experience);s.cognition=validateCognition(s.cognition);
 return s;
}
export function record(state,kind,text,tick,fields={}) {
 const e={id:state.id+":"+(++state.seq),tick,kind,text:clean(text,220),...fields};
 state.history.push(e);state.history=state.history.slice(-MAX_MEMORY);state.revision++;
 return e;
}
export function updateNeeds(s,time,context={}) {
 let dt=Math.max(0,Math.min(1200,time-s.lastTime));s.lastTime=time;const n=s.needs;
 n.hunger=clamp(n.hunger+dt*(context.working?0.000039:0.000025));
 n.fatigue=clamp(n.fatigue+dt*(context.sleeping?-0.00016:context.working?0.00003:0.000018));
 n.social=clamp(n.social+dt*(context.social?-0.00010:0.000022));
 // Internal precision deliberately retained. Rounding is only presentation.
 for(const [k,v] of Object.entries(s.cooldowns))if(v<=time)delete s.cooldowns[k];
}
export function receiveMessage(s,message,tick) {
 const id=clean(message.id,80), from=clean(message.from,100), text=clean(message.text,MAX_INPUT);
 if(!id||!from||!text||s.inbox.some(m=>m.id===id)||s.history.some(e=>e.sourceId===id))return false;
 s.inbox.push({id,from,fromName:clean(message.fromName,40),text,tick});
 s.inbox=s.inbox.slice(-8);record(s,"heard",text,tick,{from,sourceId:id});return true;
}
export function makeSnapshot(profile,s,view) {
 return {resident:{id:s.id,name:profile.name,job:profile.job,goal:profile.goal,personality:profile.personality,authoredHistory:profile.history,selfModel:{identity:profile.name,role:profile.job,personalGoal:profile.goal,experience:recallGuideSites(s),learned:recallCognition(s.cognition),commitment:s.action?.kind==="guide"?{kind:"guide",site:s.action.target}:null},needs:Object.fromEntries(Object.entries(s.needs).map(([k,v])=>[k,Math.round(v*100)/100])),inventory:{...s.stock},currentAction:s.action?{kind:s.action.kind,target:s.action.target,phase:s.action.phase}:null,memory:s.history.slice(-16),messages:s.inbox.slice(-8)},world:{timeOfDay:view.tod,location:view.location,visibleActors:view.actors,knownSites:view.sites,availableActions:ACTIONS.filter(a=>(view.workAvailable!==false||a!=="work"&&a!=="restock")&&(a!=="offer_letter"||view.canOfferLetter)&&(a!=="guide"||Object.keys(view.guideSites??{}).length>0)),guideSites:view.guideSites??{},letterOfferAvailable:!!view.canOfferLetter,night:isNight(view.tod),workLocation:view.workSite,homeLocation:view.homeSite},revision:s.revision};
}
// A conversational promise is not a world action. Explicit offers/questions are
// permitted; common unconditional escort commitments must use the guide contract.
export function truthfulReply(text){
 const promise=/(?:同行するね|同行します|ついていくね|ついて行くね|案内するね|案内するよ|案内します|案内するから|案内してあげる|連れて[い行]く(?:ね|よ|から)|連れて[い行]きます|ついてきて(?:ね|ください)|一緒に[い行]こう|いっしょに[い行]こう)(?:[。！!、\s]|$)/;
 return promise.test(text)?"どの場所へ案内してほしい？ 行ける場所か確認するね。":text
}
export function validateDecision(raw,view,s) {
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return {ok:false,error:"invalid decision"};
 const kind=raw.action,reason=clean(raw.reason,180),text=clean(raw.text,MAX_SPEECH),target=clean(raw.target,100);
 if(!ACTIONS.includes(kind)||!reason)return {ok:false,error:"unknown action or absent reason"};
 if(kind==="move"&&view.siteDetails?.[target]?.civicDuty)return {ok:false,error:"civic site requires inspect"};
 if(["move","inspect"].includes(kind)&&!Object.prototype.hasOwnProperty.call(view.sites,target))return {ok:false,error:"unknown location"};
 if(["approach_talk","reply","offer_letter"].includes(kind)){ if(kind==="offer_letter"&&(!view.canOfferLetter||!target.startsWith("player:")))return {ok:false,error:"letter offer unavailable"};
  if(!text||target===s.id||!view.actors.some(a=>a.id===target&&!a.busy))return {ok:false,error:"unavailable conversation target"};
  if(kind==="reply"&&!s.inbox.some(x=>x.from===target))return {ok:false,error:"no message to reply to"};
  if((kind==="approach_talk"||kind==="offer_letter")&&Number.isFinite(s.cooldowns[target])&&s.cooldowns[target]>view.time)return {ok:false,error:"conversation cooldown"};
 }
 if(kind==="guide"){
  const recipient=clean(raw.recipient,100);
  if(!recipient.startsWith("player:")||!Object.prototype.hasOwnProperty.call(view.guideSites??{},target)||!view.actors.some(a=>a.id===recipient&&a.near&&!a.busy)||!s.inbox.some(m=>m.from===recipient))return {ok:false,error:"guide unavailable"};
  return {ok:true,decision:{kind,target,recipient,reason,text:null}};
 }
 if(kind==="sleep"&&!isNight(view.tod))return {ok:false,error:"daytime sleep not permitted"};
 if(kind==="restock"&&(target!==view.restockSite||!target||!Object.prototype.hasOwnProperty.call(view.sites,target)||(s.stock.supply??0)>0||view.time<(s.lastRestock??-1800)+1800))return {ok:false,error:"resupply unavailable"};
 if((kind==="work"||kind==="restock")&&view.workAvailable===false)return {ok:false,error:"work demand unavailable"};
 if(kind==="work"&&(s.stock.supply??0)<1)return {ok:false,error:"work material unavailable"};
 if(kind==="eat"&&(s.stock.meal??0)<1)return {ok:false,error:"food unavailable"};
 return {ok:true,decision:{kind,target:["move","inspect","restock","approach_talk","reply","offer_letter"].includes(kind)?target:null,reason,text:["approach_talk","reply","offer_letter"].includes(kind)?(kind==="reply"&&target.startsWith("player:")?truthfulReply(text):text):null}};
}
// Optimistic decision application: incoming messages / action results invalidate earlier AI plans.
export function beginDecision(s,request,raw,view,time) {
 if(request.replyToId){
  if(!((raw?.action==="reply"&&raw.target===request.replyTarget)||(raw?.action==="guide"&&raw.recipient===request.replyTarget&&request.replyTarget.startsWith("player:")&&Object.prototype.hasOwnProperty.call(request.guideSites??{},raw.target)))||!s.inbox.some(m=>m.id===request.replyToId&&m.from===request.replyTarget))return {ok:false,error:"invalid conversation reply"};
 }else if(raw?.action==="guide")return {ok:false,error:"guide requires direct request"};
 else if(request.revision!==s.revision)return {ok:false,error:"stale decision"};
 if(!Number.isFinite(request.expires)||request.expires<view.wallTime)return {ok:false,error:"expired decision"};
 const v=validateDecision(raw,view,s);if(!v.ok)return v;
 const a=v.decision;
 if(s.action&&["sleeping","sleeping_pending","waking_pending"].includes(s.action.phase))return {ok:false,error:"sleeping"};
 s.action={...a,id:request.id,phase:a.kind==="wait"?"waiting":"travel",startedAt:time,phaseAt:time,activeTicks:0,phaseTicks:0,replyIds:["reply","guide"].includes(a.kind)?(request.replyIds??s.inbox.filter(m=>m.from===(a.recipient??a.target)).map(m=>m.id)):[]};
 s.lastReason=a.reason;record(s,"decision",a.reason,time,{action:a.kind,target:a.target,...(a.kind==="guide"?{to:a.recipient}:{})});
 return {ok:true,action:s.action};
}
// Active work time advances only while the resident is loaded and actually scheduled.
export function advanceActionClock(a,ticks=4){if(!a)return;const n=Math.min(4,Math.max(0,Math.floor(ticks)));a.activeTicks=Math.min(100000,(a.activeTicks??0)+n);a.phaseTicks=Math.min(100000,(a.phaseTicks??0)+n)}
export function setPhase(s,phase,time){if(!s.action)return false;s.action.phase=phase;s.action.phaseAt=time;s.action.phaseTicks=0;s.revision++;return true}
export function endAction(s,ok,detail,time,fields={}) {
 const a=s.action;if(!a)return null;
 rememberOutcome(s,a,ok,detail,time);
 const e=record(s,ok?"action_complete":"action_failed",detail,time,{action:a.kind,target:a.target,actionId:a.id,...fields});
 s.action=null;return e;
}
export function finishWork(s,profile,time,verified) {
 if(!s.action||s.action.kind!=="work"||s.action.phase!=="acting"||!verified||(s.stock.supply??0)<1||(s.stock[profile.product]??0)>=8)return false;
 s.stock.supply--;s.stock[profile.product]=(s.stock[profile.product]??0)+1;
 endAction(s,true,profile.product+" を作った",time,{produced:profile.product});return true;
}
export function finishRestock(s,time,verified){
 if(!s.action||s.action.kind!=="restock"||s.action.phase!=="acting"||!verified||(s.stock.supply??0)>0||time<(s.lastRestock??-1800)+1800)return false;
 s.stock.supply=3;s.lastRestock=time;endAction(s,true,"調達先で作業材料を3つ集めた",time,{site:s.action.target,produced:"supply"});return true;
}
export function finishEating(s,time,verified) {
 if(!s.action||s.action.kind!=="eat"||!verified||(s.stock.meal??0)<1)return false;
 s.stock.meal--;s.needs.hunger=clamp(s.needs.hunger-.45);
 endAction(s,true,"食事をとった",time);return true;
}
export function finishConversation(s,target,time,verified) {
 if(!s.action||!["approach_talk","reply","offer_letter"].includes(s.action.kind)||s.action.target!==target||!verified)return false;
 const a=s.action;
 if(a.kind==="reply")s.inbox=s.inbox.filter(m=>!a.replyIds?.includes(m.id));
 s.cooldowns[target]=time+1600;s.needs.social=clamp(s.needs.social-.12);
 endAction(s,true,a.text,time,{to:target});return true;
}
export function sleepInvariant({recordedSleeping,night,bedPresent,onBed,lying}) {
 if(recordedSleeping&&night&&bedPresent&&onBed)return lying?"maintain":"restore_pose";
 return lying?"clear_pose":recordedSleeping?"wake":"awake";
}
export function sleepFinish(s,time,verified) {
 if(!s.action||s.action.kind!=="sleep"||!verified)return false;
 setPhase(s,"sleeping",time);record(s,"sleep_started","自宅の寝床で就寝",time);return true;
}
export function wake(s,time,why) {
 if(s.action?.kind==="sleep")endAction(s,["sleeping","waking_pending"].includes(s.action.phase),why,time);
 else record(s,"pose_reconciled",why,time);
}