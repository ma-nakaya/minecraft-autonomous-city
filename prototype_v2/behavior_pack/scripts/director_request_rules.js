const number=n=>Number.isSafeInteger(n)&&n>=0;
const exact=(r,keys)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const key='orchard-rest-stand',region='springwood',worker='haru',attemptKeys=['v','id','factId','startedAt','deadline','nextAt','phase','source','choice','validUntil'];
const TTL=26000,RETRY=600000,VALID=20000;
export function directorSnapshot(facts,stock){
 if(facts?.project!==key||facts.region!==region||facts.localWorker!==worker||!number(facts.tick)||facts.id!=='orchard-demand:'+facts.tick||facts.demand!==true||facts.siteClear!==true||facts.stockVerified!==true||facts.day!==true||!number(stock?.stock)||!number(stock?.harvested)||stock.stock<4||stock.harvested<4)return null;
 return {world:{},director:{v:1,mode:'builder',candidate:key,region,worker,factId:facts.id,observedTick:facts.tick,stock:stock.stock,harvested:stock.harvested,visitor:true,day:true,clear:true,supplies:true}};
}
export function validDirectorSnapshot(s){
 const d=s?.director;
 return !!exact(s,['world','director'])&&exact(s.world,[])&&exact(d,['v','mode','candidate','region','worker','factId','observedTick','stock','harvested','visitor','day','clear','supplies'])&&d.v===1&&d.mode==='builder'&&d.candidate===key&&d.region===region&&d.worker===worker&&number(d.observedTick)&&d.factId==='orchard-demand:'+d.observedTick&&number(d.stock)&&number(d.harvested)&&d.stock>=4&&d.harvested>=4&&['visitor','day','clear','supplies'].every(k=>d[k]===true);
}
export function directorRecord(raw){
 if(raw===undefined)return undefined;
 try{const a=JSON.parse(raw);if(!exact(a,attemptKeys)||a.v!==1||typeof a.id!=='string'||!/^director-orchard-[0-9]+-[0-9]+$/.test(a.id)||typeof a.factId!=='string'||!/^orchard-demand:[0-9]+$/.test(a.factId)||!['startedAt','deadline','nextAt','validUntil'].every(k=>number(a[k]))||a.deadline!==a.startedAt+TTL||a.nextAt!==a.startedAt+RETRY||a.id!=='director-orchard-'+a.startedAt+'-'+a.factId.slice('orchard-demand:'.length))return null;
  if(a.phase==='pending'&&a.source===null&&a.choice===null&&a.validUntil===0)return a;
  if(['approved','deferred','used'].includes(a.phase)&&['model','fixture','fallback'].includes(a.source)&&['build','defer'].includes(a.choice)&&a.validUntil>=a.startedAt&&a.validUntil<=a.deadline+VALID&&(a.phase==='deferred'?(a.choice==='defer'&&a.source!=='fallback'):a.choice==='build'))return a;
  return null
 }catch{return null}
}
export function directorBegin(old,snapshot,now){
 const d=snapshot?.director;if(!number(now)||!validDirectorSnapshot(snapshot)||old===null||old&&(old.phase==='pending'||old.phase==='used'||now<old.nextAt))return null;
 return {v:1,id:'director-orchard-'+now+'-'+d.observedTick,factId:d.factId,startedAt:now,deadline:now+TTL,nextAt:now+RETRY,phase:'pending',source:null,choice:null,validUntil:0};
}
export function directorResolve(a,response,now){
 if(a?.phase!=='pending'||!number(now)||now<a.startedAt)return null;
 const result=response?.decision,source=response?.source;
 if(response?.status==='ready'&&exact(result,['choice'])&&['build','defer'].includes(result.choice)&&['model','fixture'].includes(source)){
  if(result.choice==='defer')return {...a,phase:'deferred',source,choice:'defer',validUntil:Math.min(now,a.deadline)+VALID};
  if(now<=a.deadline)return {...a,phase:'approved',source,choice:'build',validUntil:now+VALID};
 }
 if(response?.status==='failed'||now>=a.deadline)return {...a,phase:'approved',source:'fallback',choice:'build',validUntil:Math.min(now,a.deadline)+VALID};
 return null;
}
export const directorCanUse=(a,snapshot,now)=>!!a&&a.phase==='approved'&&a.choice==='build'&&number(now)&&now<=a.validUntil&&now>=a.startedAt&&validDirectorSnapshot(snapshot);
export const directorUsed=a=>a?.phase==='approved'&&a.choice==='build'?{...a,phase:'used'}:null;
