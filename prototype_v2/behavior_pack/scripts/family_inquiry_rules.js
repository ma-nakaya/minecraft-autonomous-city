export const INQUIRY='lanternmap:family.inquiry.v1';
const phases=['new','nagi','yuno','reported'];
const whoValid=n=>typeof n==='string'&&n.length>0&&n.length<=128&&n===n.trim().normalize('NFC').toLowerCase()&&!/[\u0000-\u001f]/.test(n);
export function inquiryRead(raw){if(raw===undefined)return {v:1,players:[]};try{const s=JSON.parse(raw);return s?.v===1&&Array.isArray(s.players)&&s.players.length<=48&&new Set(s.players.map(p=>p.who)).size===s.players.length&&s.players.every(p=>whoValid(p.who)&&phases.includes(p.phase)&&typeof p.seen==='boolean'&&(p.phase!=='reported'||p.seen))?s:null}catch{return null}}
export function inquiryPlayer(s,who){return s&&whoValid(who)?s.players.find(p=>p.who===who)??{who,phase:'new',seen:false}:null}
export function inquiryNext(s,who,op,valid){const p=inquiryPlayer(s,who);if(!p||!valid)return null;let q;
 if(op==='see'&&!p.seen)q={...p,seen:true};
 if(op==='nagi'&&p.phase==='new')q={...p,phase:'nagi'};
 if(op==='yuno'&&p.phase==='nagi')q={...p,phase:'yuno'};
 if(op==='report'&&p.phase==='yuno'&&p.seen)q={...p,phase:'reported'};
 if(!q||s.players.length>=48&&!s.players.some(x=>x.who===who))return null;
 return {v:1,players:[...s.players.filter(x=>x.who!==who),q]};
}
export function inquiryFacts(w,id){const s=inquiryRead(w.getDynamicProperty(INQUIRY));if(!s)return [];const out=[];
 if(id==='nagi'&&s.players.some(p=>p.phase!=='new'))out.push({id:'story2-nagi-annex-report',site:'home',text:'旅人は谷の作業小屋の記録をナギに報告した。名前が消える前に見知らぬ人が装置に触れていたという記録だ。ナギは父の行方を決めつけず、ユノに印の照合を頼むと決めた。'});
 if(id==='yuno'&&s.players.some(p=>['yuno','reported'].includes(p.phase)))out.push({id:'story2-yuno-freight-lead',site:'oldSettlement',text:'ユノ本人は旅人から谷の記録と札の写しを見せられ、以前は東の街道の荷物工房が荷札を修繕していたと証言した。そこで記録を確認するよう頼んだ。父の行方はまだ不明。'});
 if(id==='nagi'&&s.players.some(p=>p.phase==='reported'))out.push({id:'story2-nagi-freight-report',site:'home',text:'旅人が東の工房の修繕台帳を実際に確認してナギに伝えた。札に同じ印があるという記録だが引取人の名前は空欄。ナギは父がいた証拠だと断言せず、別の記録も探すと決めた。'});
 return out;
}

export function resetInquiryRaw(raw,who,archive){if(raw===undefined)return undefined;const s=inquiryRead(raw);if(!s||!whoValid(who)||!whoValid(archive))throw Error('invalid inquiry reset');if(!s.players.some(p=>p.who===who))return raw;if(s.players.some(p=>p.who===archive))throw Error('inquiry archive collision');return JSON.stringify({...s,players:s.players.map(p=>p.who===who?{...p,who:archive}:p)})}
