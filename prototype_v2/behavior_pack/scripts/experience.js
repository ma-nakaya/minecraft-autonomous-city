// Lightweight grounded autobiographical memory. It records completed gameplay
// outcomes, not generated dialogue or unverifiable subjective experiences.
const SITE=/^[A-Za-z0-9_:-]{1,100}$/,MAX_SITES=16,MAX_RELATIONS=12,MAX_COUNT=100000;
const safeTick=n=>Number.isSafeInteger(n)&&n>=0;
export function newExperience(){return {v:1,sites:[],relations:[],lastAction:null}}
function validRow(r,relation=false){
 return r&&typeof (relation?r.who:r.site)==="string"&&(relation?r.who.startsWith("player:")&&r.who.length<=110:SITE.test(r.site))&&
 SITE.test(r.lastSite)&&["arrived","unreachable","interrupted"].includes(r.lastOutcome)&&safeTick(r.lastTick)&&
 ["arrived","unreachable","interrupted"].every(k=>safeTick(r[k])&&r[k]<=MAX_COUNT)
}
export function validateExperience(x){
 if(x===undefined)return newExperience();
 if(!x||x.v!==1||!Array.isArray(x.sites)||!Array.isArray(x.relations)||x.sites.length>MAX_SITES||x.relations.length>MAX_RELATIONS||
 !x.sites.every(r=>validRow(r))||!x.relations.every(r=>validRow(r,true))||
 new Set(x.sites.map(r=>r.site)).size!==x.sites.length||new Set(x.relations.map(r=>r.who)).size!==x.relations.length||
 !(x.lastAction===null||typeof x.lastAction==="string"&&x.lastAction.length<=120))throw Error("invalid grounded experience")
 return x;
}
function apply(rows,key,value,site,outcome,tick,max){
 let row=rows.find(x=>x[key]===value);
 if(!row){row={[key]:value,arrived:0,unreachable:0,interrupted:0};rows.push(row)}
 row[outcome]=Math.min(MAX_COUNT,row[outcome]+1);row.lastTick=tick;row.lastSite=site;row.lastOutcome=outcome;
 rows.sort((a,b)=>b.lastTick-a.lastTick);
 if(rows.length>max)rows.splice(max);return row
}
export function rememberGuide(s,a,ok,detail,tick){
 if(a?.kind!=="guide"||!SITE.test(a.target)||!a.recipient?.startsWith("player:")||a.recipient.length>110||!safeTick(tick)||typeof a.id!=="string"||a.id.length>120)return false;
 const m=s.experience=validateExperience(s.experience);
 if(m.lastAction===a.id)return false;
 const outcome=ok?"arrived":/経路|目的地|立ち往生|blocked|unloaded/.test(detail)?"unreachable":"interrupted";
 apply(m.sites,"site",a.target,a.target,outcome,tick,MAX_SITES);
 apply(m.relations,"who",a.recipient,a.target,outcome,tick,MAX_RELATIONS);
 m.lastAction=a.id;return true
}
export function recallGuideSites(s){
 return validateExperience(s.experience).sites.slice(0,6).map(x=>({site:x.site,arrived:x.arrived,unreachable:x.unreachable,interrupted:x.interrupted,lastOutcome:x.lastOutcome,lastTick:x.lastTick}))
}
export function recallGuideRelationship(s,who){
 if(!who?.startsWith("player:"))return null;
 const x=validateExperience(s.experience).relations.find(r=>r.who===who);
 return x?{arrived:x.arrived,unreachable:x.unreachable,interrupted:x.interrupted,lastSite:x.lastSite,lastOutcome:x.lastOutcome,lastTick:x.lastTick}:null
}

