// Pure boundary: a proposal selects an authored job, never arbitrary edits.
const AIR='minecraft:air',id=s=>typeof s==='string'&&/^[a-z0-9_:-]{1,80}$/.test(s),num=n=>Number.isSafeInteger(n)&&n>=0;
const key=q=>q.join(','),coord=q=>Array.isArray(q)&&q.length===3&&q.every(Number.isSafeInteger);
const props=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const TYPE=new Set(['lanternmap:beam','lanternmap:roof','lanternmap:stone','lanternmap:plaster','lanternmap:lamp','lanternmap:home_stool']);
export function validProject(p){
 if(!p||!id(p.id)||!id(p.region)||!id(p.worker)||!id(p.digest)||!Array.isArray(p.units)||p.units.length<1||p.units.length>32)return false;
 const seen=new Set();
 for(const u of p.units){
  if(!coord(u.source)||!coord(u.target)||!coord(u.pickup)||!coord(u.work)||!TYPE.has(u.type))return false;
  for(const q of [u.source,u.target]){const k=key(q);if(seen.has(k))return false;seen.add(k)}
 }return p.units.every(u=>!seen.has(key(u.pickup))&&!seen.has(key(u.work)));
}
export function approveProposal(proposal,facts,project,now){
 if(!validProject(project)||!num(now)||!props(proposal,['kind','project','factId'])||proposal.kind!=='construction'||proposal.project!==project.id||!id(proposal.factId))return false;
 return !!facts&&facts.id===proposal.factId&&facts.region===project.region&&facts.project===project.id&&facts.demand===true&&facts.siteClear===true&&facts.stockVerified===true&&facts.localWorker===project.worker&&num(facts.tick)&&facts.tick<=now&&now-facts.tick<=200;
}
export function freshWork(project,proposal,facts,now){
 return approveProposal(proposal,facts,project,now)?{v:1,project:project.id,digest:project.digest,worker:project.worker,cursor:0,carry:false,pending:null}:null;
}
export function validWork(s,p){
 if(!validProject(p)||!props(s,['v','project','digest','worker','cursor','carry','pending'])||s.v!==1||s.project!==p.id||s.digest!==p.digest||s.worker!==p.worker||!num(s.cursor)||s.cursor>p.units.length||typeof s.carry!=='boolean'||s.cursor===p.units.length&&(s.carry||s.pending!==null))return false;
 return s.pending===null||props(s.pending,['kind','index'])&&s.pending.index===s.cursor&&s.pending.kind===(s.carry?'place':'pickup');
}
// The reservation allows only the active physical cell either side of its exact transition.
// Every other cell must still match the material-conservation ledger.
export function expectedCells(s,p){
 if(!validWork(s,p))return null;
 return p.units.flatMap((u,i)=>[{q:u.source,type:i<s.cursor||i===s.cursor&&s.carry?AIR:u.type},{q:u.target,type:i<s.cursor?u.type:AIR}]);
}
export function pendingEdit(s,p){
 if(!validWork(s,p)||!s.pending)return null;
 const u=p.units[s.cursor];
 return s.pending.kind==='pickup'?{q:u.source,before:u.type,after:AIR}:{q:u.target,before:AIR,after:u.type};
}
export function physicalState(s,p,get){
 const cells=expectedCells(s,p);if(!cells)return 'invalid';
 const op=pendingEdit(s,p);
 for(const c of cells){const value=get(c.q);if(value!==c.type&&!(op&&key(op.q)===key(c.q)&&value===op.after))return 'conflict'}
 return op?(get(op.q)===op.after?'recoverable':'reserved'):s.cursor===p.units.length?'complete':'ready';
}
export function reserveWork(s,p,worker,kind,get){
 if(!validWork(s,p)||s.pending||worker!==p.worker||s.cursor>=p.units.length||kind!==(s.carry?'place':'pickup')||physicalState(s,p,get)!=='ready')return null;
 return {...s,pending:{kind,index:s.cursor}};
}
export function confirmWork(s,p,get){
 if(physicalState(s,p,get)!=='recoverable')return null;
 return s.carry?{...s,cursor:s.cursor+1,carry:false,pending:null}:{...s,carry:true,pending:null};
}
