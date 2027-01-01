import {world,system} from '@minecraft/server';
import {INQUIRY,inquiryRead,inquiryPlayer,inquiryNext} from './family_inquiry_rules.js';
import {clueRecord,tracePresent,setTraceFollowup} from './family_clue.js';
import {workshopReady,workshopStatus} from './east_workshop.js';
import {exactSite} from './exact_site.js';
import {typeAt,canSee} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',KEY=N+'family.inquiry.install.v1',A='minecraft:air',q=[457,-50,111],desk=[457,-51,111],pos=x=>({x:x[0],y:x[1],z:x[2]}),dim=()=>world.getDimension('overworld'),over=d=>['overworld','minecraft:overworld'].includes(d?.id),who=p=>p.name.trim().normalize('NFC').toLowerCase();
const P={id:'family_inquiry_ledger_v1',digest:'c992fdfc7e706224c059576f404be0ef9574b1865015a1cb9b4f4e62d9386da2',edits:[[...desk,A,N+'beam'],[...q,A,N+'survey_tag']],guards:[[457,-52,111,N+'path'],[456,-51,111,A],[457,-51,112,N+'stone']]};
const site=exactSite(P,{key:KEY,label:'family inquiry ledger',occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:pos(q),maxDistance:3}).length>0,validate:d=>workshopReady()&&typeAt(d,pos(q))===N+'survey_tag'&&typeAt(d,pos(desk))===N+'beam'});
export const inquiryInstall=()=>workshopReady()&&site.install();
export function inquiryStatus(){const s=read();return {...site.status(),records:s?.players.length??null,ledger:typeAt(dim(),pos(q))}}
const read=()=>inquiryRead(world.getDynamicProperty(INQUIRY)),record=p=>inquiryPlayer(read(),who(p));
function change(p,op,valid){const next=inquiryNext(read(),who(p),op,valid);if(!next)return false;const raw=JSON.stringify(next);world.setDynamicProperty(INQUIRY,raw);return world.getDynamicProperty(INQUIRY)===raw}
const awakeNear=(p,e,id)=>{try{return p&&over(p.dimension)&&e?.typeId===N+'resident'&&e.getTags().includes(N+'npc.'+id)&&e.getProperty(N+'lying')===false&&e.dimension.id===p.dimension.id&&Math.hypot(p.location.x-e.location.x,p.location.y-e.location.y,p.location.z-e.location.z)<=4&&canSee(p.dimension,p.location,e.location)&&p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:4}).filter(x=>x.getTags().includes(N+'npc.'+id)).length===1}catch{return false}};
function proof(p){const s=clueRecord(p);return s?.phase==='reported'&&tracePresent(p)&&world.getDynamicProperty(N+'basin.annex.discovery.v1.'+encodeURIComponent(s.who))===s.who}
export function inquiryOption(p,id){try{if(!['nagi','yuno'].includes(id))return null;const s=record(p);if(!s||!proof(p))return null;if(id==='nagi'&&s.phase==='new')return '作業小屋の記録をナギに報告する';if(id==='yuno'&&s.phase==='nagi')return 'ナギから頼まれた札の印を照合する';if(id==='nagi'&&s.phase==='yuno'&&s.seen)return '東の工房の修繕台帳を報告する';return null}catch{return null}}
export function inquiryTalk(p,e,id){try{
 if(!awakeNear(p,e,id)||!inquiryOption(p,id))return false;const s=record(p);
 if(id==='nagi'&&s.phase==='new'){if(!change(p,'nagi',proof(p)))return false;sendReadable(p,'ナギ：あの小屋にそんな記録が……。父のことと結びつけるには早いよね。');sendReadable(p,'ナギ：街を不安にさせたくない。先にユノに札の印を見てもらおう。写しを持って、あの人に話してみて。');return true}
 if(id==='yuno'&&s.phase==='nagi'){if(!change(p,'yuno',proof(p)))return false;sendReadable(p,'ユノ：昔、東の街道の荷物工房では古い荷札を直していた。そこで台帳を探すといい。父親の行方までは、まだ分からないよ。');sendReadable(p,s.seen?'工房の台帳はもう見たね。ナギにその内容を伝えて。':'目印は東の街道の丘、古いアーチのそばの屋根付き工房。奥の倉へ入って記録を確かめよう。');return true}
 if(id==='nagi'&&s.phase==='yuno'&&s.seen){if(!change(p,'report',proof(p)))return false;sendReadable(p,'ナギ：父の印のある札が、工房で直されたという記録……でも名前の欄だけが空白なんだね。');sendReadable(p,'ナギ：父がいたことを忘れないでいたい。急いで誰かを責めるのはやめよう。次は、札を持っていった人の記録を探す。ありがとう。');return true}
 return false;
}catch{return false}}
export function inquiryBlock(b){return site.ready()&&over(b?.dimension)&&b.typeId===N+'survey_tag'&&b.location.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2]}
const unlocked=()=>{const s=workshopStatus();return workshopReady()&&s.phase==='open'&&s.gate.every(x=>x===A)};
export function inquiryTap(p,b){try{
 if(!inquiryBlock(b)||!visibleBlock(p,b.location,.35,4)||!unlocked()||p.location.x<450||p.location.x>460||p.location.z<108||p.location.z>112||Math.abs(p.location.y+51)>1.1)return false;
 const s=record(p);if(!s)return false;if(!s.seen&&!change(p,'see',true))return false;
 sendReadable(p,'修繕台帳：同じ印の付いた荷札を一枚修理。引取人の名だけが空欄になっている。何者が持っていったかは分からない。');
 sendReadable(p,s.phase==='yuno'?'ナギに台帳の内容を伝えよう。':'札の印について、ナギとユノに話を聞こう。');return true;
}catch{return false}}
export function inquirySummary(p){const s=record(p);if(!s)return '';if(s.phase==='reported')return '\n父の手がかり：修繕台帳の空欄をナギに伝えた。父の行方はまだ不明。';if(s.phase==='yuno')return s.seen?'\n父の手がかり：台帳の内容をナギに伝える。':'\n父の手がかり：東の街道のアーチ近く、古い荷物工房の奥の台帳を調べる。';if(s.phase==='nagi')return '\n父の手がかり：札の写しをユノに見せ、印を照合する。';if(proof(p))return '\n父の手がかり：作業小屋の記録をナギに報告する。';return s.seen?'\n東の工房：修繕台帳を調べた。':''}
export function inquiryCue(p){try{
 if(over(p.dimension)&&site.ready()&&visibleBlock(p,pos(q),.35,3)&&typeAt(p.dimension,pos(q))===N+'survey_tag'&&unlocked()&&p.location.z>=108)return '修繕台帳：タップ';
 for(const id of ['nagi','yuno'])if(inquiryOption(p,id)){const e=p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:6}).find(x=>awakeNear(p,x,id));if(e)return id==='nagi'?'ナギに記録を報告しよう（タップ）':'ユノに札の写しを見せよう（タップ）'}
 return null;
}catch{return null}}

const traceActivation=new Map();
setTraceFollowup(p=>{try{
 if(!tracePresent(p,true))return false;const tick=system.currentTick,k=who(p);if((traceActivation.get(k)??-100)>tick-10)return true;
 for(const [owner,at] of traceActivation)if(tick-at>200)traceActivation.delete(owner);
 for(const id of ['nagi','yuno'])if(inquiryOption(p,id)){const e=p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:4}).find(x=>awakeNear(p,x,id));if(e&&inquiryTalk(p,e,id)){traceActivation.set(k,tick);return true}}
 return false;
}catch{return false}});
