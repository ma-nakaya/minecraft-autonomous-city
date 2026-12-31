// A job is not completed until the unique, verified moving part arrives at its end.
export const DUTIES=Object.freeze({
 civicCargo:{machine:"cargo",resident:"mitsu",label:"旧荷運び機の保守運転",pos:{x:3.5,y:71,z:-19.5}},
 civicPump:{machine:"pump",resident:"yuno",label:"灯油汲上げ機の保守運転",pos:{x:89.5,y:71,z:-15.5}},
 civicDrain:{machine:null,resident:"mitsu",label:"地下水路の点検",pos:{x:-16.5,y:66,z:13.5}}
});
const jobId=/^[A-Za-z0-9_:-]{1,120}$/;
export const validOperator=o=>o===null||o&&["mitsu","yuno"].includes(o.resident)&&typeof o.actionId==="string"&&jobId.test(o.actionId)&&Number.isSafeInteger(o.at)&&o.at>=0;
export const dueDuty=(s,tick)=>Number.isSafeInteger(tick)&&tick>=0&&s?.to===null&&tick>=(s.residentDue??0);
export function startResidentCycle(s,job,resident,actionId,tick){
 if(!dueDuty(s,tick)||job?.resident!==resident||!validOperator({resident,actionId,at:tick})||s.lastResident?.actionId===actionId)return null;
 return {...s,to:1-s.endpoint,operator:{resident,actionId,at:tick},residentDue:tick+7200};
}
export function completeResidentCycle(s,after){
 if(!s.operator)return {...after,operator:null};
 return {...after,operator:null,lastResident:{...s.operator,cycle:after.cycle,endpoint:after.endpoint}};
}
export function machineOutcome(s,resident,actionId){
 if(s?.interruptedResident?.resident===resident&&s.interruptedResident.actionId===actionId)return {status:"interrupted"};
 if(s?.lastResident?.resident===resident&&s.lastResident.actionId===actionId&&Number.isSafeInteger(s.lastResident.cycle)&&s.lastResident.cycle<=s.cycle)return {status:"complete",cycle:s.lastResident.cycle};
 if(s?.operator?.resident===resident&&s.operator.actionId===actionId&&s.to!==null)return {status:"running"};
 return {status:"unclaimed"};
}
