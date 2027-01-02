import test from "node:test";
import assert from "node:assert/strict";
import {
 SUMMON_KEY,SPECIES,MAX_LEVEL,MAX_LEDGER_BYTES,TRADE_TTL_MS,
 readSummonLedger,captureSummon,recordSummonActivity,setActiveSummon,
 offerSummon,acceptSummonOffer,cancelSummonOffer,isCapturedWild,capturedWildIds,getActiveSummon
} from "../behavior_pack/scripts/summon_ledger.js";
class World{
 constructor(raw){this.data=new Map();if(raw!==undefined)this.data.set(SUMMON_KEY,raw);this.writes=[];this.fault=null;}
 getDynamicProperty(k){return this.data.get(k)}
 setDynamicProperty(k,value){
  if(this.fault==="before")throw Error("before write");
  this.writes.push(k);this.data.set(k,value);
  if(this.fault==="after")throw Error("after write");
 }
 raw(){return this.getDynamicProperty(SUMMON_KEY)}
 reopen(){return new World(this.raw())}
}
const p=(name,id="volatile",nameTag="spoof")=>({name,id,nameTag});
const A=p("Alpha"),B=p("Bravo"),C=p("Charlie");
const now=400_000;
const proof=(species,suffix)=>({species,kind:SPECIES[species].capture,wildId:"wild:"+suffix,evidenceId:"evidence:"+suffix});
function add(w,player,species,suffix){
 const r=captureSummon(w,player,proof(species,suffix),now);
 assert.equal(r.ok,true,JSON.stringify(r));
 return r.creature.id;
}
const view=(w,player,t=now)=>readSummonLedger(w,player,t);
const rejected=(r,reason)=>assert.deepEqual(r,{ok:false,reason});
test("existing world is additive, read is side-effect-free and ignores entity ID/nameTag",()=>{
 const w=new World();
 w.data.set("old-world-state","untouched");
 assert.deepEqual(view(w,A),{ok:true,revision:0,creatures:[],active:null,offers:[]});
 assert.equal(w.writes.length,0);
 const x=add(w,p("ALPHA","session-1","Bravo"),"mete","01");
 assert.deepEqual(view(w,p("alpha","session-2","Different cosmetic")).creatures.map(c=>c.id),[x]);
 assert.deepEqual(view(w,p("Bravo","session-1","ALPHA")).creatures,[]);
 assert.equal(w.data.get("old-world-state"),"untouched");
 assert.deepEqual(w.writes,[SUMMON_KEY]);
 const n=add(w,p("Cafe\u0301"),"mete","02");
 assert.equal(view(w,p("Caf\u00e9")).creatures[0].id,n);
 rejected(view(w,{nameTag:"ALPHA",id:"session-1"}),"invalid_player");
 rejected(view(w,{name:"   "}),"invalid_player");
});
test("craft, mission and boss are explicit trusted evidence kinds, multiple individuals allowed",()=>{
 const w=new World();
 assert.equal(add(w,A,"mete","craft1"),"s1");
 assert.equal(add(w,A,"mete","craft2"),"s2");
 assert.equal(add(w,A,"kokuashi","mission1"),"s3");
 assert.equal(add(w,A,"rekkyu","boss1"),"s4");
 assert.deepEqual(view(w,A).creatures.map(c=>[c.species,c.captureKind,c.level]),[
  ["mete","craft",1],["mete","craft",1],["kokuashi","mission",1],["rekkyu","boss",1]
 ]);
 const before=w.raw();
 rejected(captureSummon(w,A,{...proof("rekkyu","bad"),kind:"craft"},now),"invalid_capture_proof");
 rejected(captureSummon(w,A,{species:"__proto__",kind:"craft",wildId:"x",evidenceId:"x"},now),"invalid_capture_proof");
 rejected(captureSummon(w,A,{...proof("mete","bad"),evidenceId:"player text!"},now),"invalid_capture_proof");
 rejected(captureSummon(w,A,{...proof("mete","bad"),wildId:""},now),"invalid_capture_proof");
 assert.equal(w.raw(),before);
});
test("wild identity and evidence are globally consumed once, even across reconnect and players",()=>{
 let w=new World();
 assert.equal(isCapturedWild(w,"wild:one"),false);
 add(w,A,"mete","one");
 assert.equal(isCapturedWild(w,"wild:one"),true);
 assert.equal(isCapturedWild(w,"wild:none"),false);
 assert.equal(isCapturedWild(w,"!invalid"),null);
 w=w.reopen();const before=w.raw();
 rejected(captureSummon(w,B,proof("mete","one"),now),"evidence_used");
 rejected(captureSummon(w,B,{...proof("mete","two"),wildId:"wild:one"},now),"wild_captured");
 rejected(captureSummon(w,B,{...proof("mete","three"),evidenceId:"evidence:one"},now),"evidence_used");
 assert.equal(w.raw(),before);
 assert.equal(w.writes.length,0);
});
test("only the active, owned participant earns deterministic XP once; level survives reconnect",()=>{
 let w=new World();
 const id=add(w,A,"mete","one");
 assert.deepEqual(getActiveSummon(w,A,now),{ok:true,creature:null});
 rejected(setActiveSummon(w,B,id,now),"not_owned");
 rejected(recordSummonActivity(w,A,{creatureId:id,evidenceId:"xp:one",kind:"battle"},now),"not_active");
 assert.deepEqual(setActiveSummon(w,A,id,now),{ok:true,active:id});
 assert.equal(getActiveSummon(w,A,now).creature.id,id);
 rejected(recordSummonActivity(w,B,{creatureId:id,evidenceId:"xp:one",kind:"battle"},now),"not_owned");
 const r=recordSummonActivity(w,A,{creatureId:id,evidenceId:"xp:one",kind:"battle",xp:99999},now);
 assert.equal(r.ok,true);assert.equal(r.awarded,20);assert.equal(r.levelUp,true);
 assert.equal(r.creature.level,2);assert.equal(r.creature.xp,20);assert.equal(r.creature.xpToNext,40);
 w=w.reopen();
 const before=w.raw();
 rejected(recordSummonActivity(w,p("ALPHA","new"),{creatureId:id,evidenceId:"xp:one",kind:"battle"},now),"evidence_used");
 rejected(recordSummonActivity(w,A,{creatureId:id,evidenceId:"evidence:one",kind:"battle"},now),"evidence_used");
 rejected(captureSummon(w,B,{...proof("mete","three"),evidenceId:"xp:one"},now),"evidence_used");
 assert.equal(w.raw(),before);
 const r2=recordSummonActivity(w,A,{creatureId:id,evidenceId:"xp:work",kind:"work"},now);
 assert.equal(r2.awarded,10);assert.equal(r2.levelUp,false);
 assert.equal(recordSummonActivity(w,A,{creatureId:id,evidenceId:"xp:explore",kind:"explore"},now).awarded,6);
 assert.equal(view(w,A).creatures[0].xp,36);
 assert.equal(setActiveSummon(w,A,null,now).ok,true);
 assert.equal(getActiveSummon(w,A,now).creature,null);
});
test("progression caps at level 20 and rejects further mutations",()=>{
 const w=new World(),id=add(w,A,"mete","c");
 setActiveSummon(w,A,id,now);
 for(let i=0;i<190;i++)assert.equal(recordSummonActivity(w,A,{creatureId:id,evidenceId:"battle:"+i,kind:"battle"},now).ok,true);
 const c=view(w,A).creatures[0];
 assert.equal(c.level,MAX_LEVEL);assert.equal(c.xp,3800);assert.equal(c.xpToNext,0);
 const before=w.raw();rejected(recordSummonActivity(w,A,{creatureId:id,evidenceId:"battle:extra",kind:"battle"},now),"max_level");
 assert.equal(w.raw(),before);
});
test("trade is exact pair, both explicitly consent, recipient alone can accept and write is atomic",()=>{
 let w=new World();
 const a=add(w,A,"mete","A"),b=add(w,B,"kokuashi","B"),c=add(w,C,"rekkyu","C");
 setActiveSummon(w,A,a,now);
 recordSummonActivity(w,A,{creatureId:a,evidenceId:"work:A",kind:"battle"},now);
 setActiveSummon(w,A,null,now);
 const before=w.writes.length;
 const r=offerSummon(w,A,B,a,b,now);assert.equal(r.ok,true);assert.equal(w.writes.length,before+1);assert.equal(r.offer.direction,"sent");
 assert.equal(r.offer.giveId,a);assert.equal(r.offer.wantId,b);
 assert.equal(r.offer.give.level,2);
 const id=r.offer.id;
 assert.equal(view(w,B).offers[0].direction,"received");
 assert.equal(view(w,C).offers.length,0);
 assert.equal(JSON.stringify(view(w,B)).includes("alpha"),false);
 rejected(acceptSummonOffer(w,A,id,now+1),"not_recipient");
 rejected(acceptSummonOffer(w,C,id,now+1),"not_recipient");
 rejected(offerSummon(w,C,B,c,b,now+1),"trade_pending");
 rejected(setActiveSummon(w,A,a,now+1),"trade_locked");
 rejected(setActiveSummon(w,B,b,now+1),"trade_locked");
 assert.equal(view(w,A).creatures[0].id,a);
 assert.equal(view(w,B).creatures[0].id,b);
 w=w.reopen();
 const done=acceptSummonOffer(w,p("BRAVO","reconnect"),id,now+2);
 assert.equal(done.ok,true);assert.equal(w.writes.length,1);assert.equal(done.received.id,a);assert.equal(done.received.level,2);
 assert.equal(view(w,A).creatures[0].id,b);
 assert.equal(view(w,B).creatures[0].id,a);
 assert.equal(view(w,A).offers.length,0);
 assert.equal(view(w,B).offers.length,0);
 rejected(acceptSummonOffer(w,B,id,now+3),"offer_closed");
 rejected(captureSummon(w,C,{...proof("mete","replay"),wildId:"wild:A"},now+3),"wild_captured");
 assert.equal(setActiveSummon(w,B,a,now+3).ok,true);
 rejected(recordSummonActivity(w,B,{creatureId:a,evidenceId:"work:A",kind:"battle"},now+4),"evidence_used");
 assert.equal(getActiveSummon(w,B,now+4).creature.level,2);
});
test("both sides can cancel, outsiders cannot, active trade is refused",()=>{
 const w=new World(),a=add(w,A,"mete","A"),b=add(w,B,"kokuashi","B");
 setActiveSummon(w,B,b,now);
 rejected(offerSummon(w,A,B,a,b,now),"active_trade");
 setActiveSummon(w,B,null,now);
 rejected(offerSummon(w,A,A,a,b,now),"same_player");
 rejected(offerSummon(w,A,B,b,a,now),"not_owned");
 let r=offerSummon(w,A,B,a,b,now);
 rejected(cancelSummonOffer(w,C,r.offer.id,now),"not_participant");
 assert.equal(cancelSummonOffer(w,B,r.offer.id,now).ok,true);
 assert.equal(view(w,A).offers.length,0);
 assert.equal(setActiveSummon(w,A,a,now).ok,true);
 setActiveSummon(w,A,null,now);
 r=offerSummon(w,A,B,a,b,now);
 assert.equal(cancelSummonOffer(w,A,r.offer.id,now).ok,true);
 assert.equal(view(w,B).offers.length,0);
});
test("offer expiry persists across process restart, IDs are not reissued; backward clock fails closed",()=>{
 let w=new World(),a=add(w,A,"mete","A"),b=add(w,B,"mete","B");
 let r=offerSummon(w,A,B,a,b,now);
 const first=r.offer.id;
 assert.equal(r.offer.expiresAt,now+TRADE_TTL_MS);
 w=w.reopen();
 assert.equal(view(w,B,now+TRADE_TTL_MS-1).offers.length,1);
 assert.equal(view(w,B,now+TRADE_TTL_MS).offers.length,0);
 rejected(acceptSummonOffer(w,B,first,now+TRADE_TTL_MS),"offer_closed");
 assert.equal(setActiveSummon(w,A,a,now+TRADE_TTL_MS).ok,true);
 setActiveSummon(w,A,null,now+TRADE_TTL_MS);
 r=offerSummon(w,A,B,a,b,now+TRADE_TTL_MS);
 assert.notEqual(r.offer.id,first);
 rejected(acceptSummonOffer(w,B,r.offer.id,now),"offer_closed");
 assert.equal(view(w,A,now+TRADE_TTL_MS).creatures[0].id,a);
 assert.equal(view(w,B,now+TRADE_TTL_MS).creatures[0].id,b);
});
test("storage failures are never reported as success; re-read resolves ambiguous commits",()=>{
 const w=new World();
 w.fault="before";
 rejected(captureSummon(w,A,proof("mete","A"),now),"storage_uncertain");
 assert.equal(w.raw(),undefined);
 assert.equal(isCapturedWild(w,"wild:A"),false);
 w.fault="after";
 rejected(captureSummon(w,A,proof("mete","A"),now),"storage_uncertain");
 assert.equal(isCapturedWild(w,"wild:A"),true);
 w.fault=null;
 rejected(captureSummon(w,A,proof("mete","A"),now),"evidence_used");
 assert.equal(view(w,A).creatures.length,1);
 const a=view(w,A).creatures[0].id,b=add(w,B,"mete","B");
 const offer=offerSummon(w,A,B,a,b,now).offer.id;
 w.fault="after";
 rejected(acceptSummonOffer(w,B,offer,now),"storage_uncertain");
 assert.equal(view(w,A).creatures[0].id,b);
 assert.equal(view(w,B).creatures[0].id,a);
 w.fault=null;
 rejected(acceptSummonOffer(w,B,offer,now),"offer_closed");
});
test("corrupt existing state never reset or overwritten",()=>{
 for(const raw of ["{",JSON.stringify({v:2}),42,JSON.stringify({v:1,revision:0,nextCreature:1,nextOffer:1,creatures:[],offers:[],activities:[]})]){
  const w=new World(raw);
  rejected(view(w,A),"invalid_ledger");
  rejected(captureSummon(w,A,proof("mete","A"),now),"invalid_ledger");
  assert.equal(isCapturedWild(w,"wild:A"),null);
  assert.equal(w.raw(),raw);assert.equal(w.writes.length,0);
 }
 const w=new World(),id=add(w,A,"mete","A");
 const corrupt=JSON.parse(w.raw());corrupt.creatures[0].xp=20;corrupt.creatures[0].level=2;
 corrupt.active=[{owner:"alpha",creatureId:id}];
 // Local XP edit lacks authoritative activity evidence.
 const broken=new World(JSON.stringify(corrupt));
 rejected(setActiveSummon(broken,A,null,now),"invalid_ledger");
 assert.equal(broken.writes.length,0);
});
test("capacity is explicit and never overrun; no partial write on overflow",()=>{
 const w=new World();
 let overflow=false;
 for(let i=0;i<300;i++){
  const suffix=String(i)+":"+("x".repeat(74));
  const before=w.raw(),count=w.writes.length;
  const r=captureSummon(w,p("多言語プレイヤー"),proof("mete",suffix),now);
  if(!r.ok){
   assert.equal(r.reason,"ledger_full");assert.equal(w.raw(),before);assert.equal(w.writes.length,count);overflow=true;break;
  }
  assert.ok(Buffer.byteLength(w.raw(),"utf8")<=MAX_LEDGER_BYTES);
 }
 assert.ok(overflow);
 assert.equal(view(w,p("多言語プレイヤー")).ok,true);
});
test("malformed input and unsafe time rejects without mutation",()=>{
 const w=new World(),a=add(w,A,"mete","A"),b=add(w,B,"mete","B");
 const before=w.raw();
 rejected(setActiveSummon(w,A,"s01",now),"invalid_creature");
 rejected(setActiveSummon(w,A,a,-1),"invalid_time");
 rejected(offerSummon(w,A,B,a,b,Number.MAX_SAFE_INTEGER),"invalid_time");
 rejected(recordSummonActivity(w,A,{kind:"__proto__",evidenceId:"xp:A",creatureId:a},now),"invalid_activity_proof");
 rejected(acceptSummonOffer(w,B,"t0",now),"invalid_offer");
 assert.equal(w.raw(),before);
});
test("East species share existing ownership ledger, generation evidence, experience and exchange",()=>{
 let w=new World();const old=add(w,A,"mete","legacy");
 const v=captureSummon(w,A,{species:"veilback",kind:"craft",wildId:"east:g1:1",evidenceId:"eastbind:east:g1:1"},now);
 const c=captureSummon(w,B,{species:"cinderling",kind:"defeat",wildId:"east:p2:1",evidenceId:"eastbind:east:p2:1"},now);
 assert.ok(v.ok&&c.ok);
 rejected(captureSummon(w,B,{species:"veilback",kind:"craft",wildId:"east:g1:1",evidenceId:"new"},now),"wild_captured");
 assert.ok(setActiveSummon(w,A,v.creature.id,now).ok);
 assert.equal(recordSummonActivity(w,A,{kind:"battle",creatureId:v.creature.id,evidenceId:"eastbattle:east:p1:1"},now).creature.level,2);
 assert.ok(setActiveSummon(w,A,null,now).ok);
 const o=offerSummon(w,A,B,v.creature.id,c.creature.id,now);
 assert.ok(o.ok);assert.ok(acceptSummonOffer(w,B,o.offer.id,now).ok);
 w=w.reopen();
 assert.deepEqual(view(w,A).creatures.map(x=>x.id),[old,c.creature.id]);
 assert.equal(view(w,B).creatures[0].level,2);
 assert.ok(isCapturedWild(w,"east:g1:1"));
 assert.equal(isCapturedWild(w,"east:g1:2"),false);
});
import {recordSummonDeath,RECOVERY_MS} from "../behavior_pack/scripts/summon_ledger.js";
test("death clears active atomically, recovery follows creature through trade and reopen",()=>{
 let w=new World(),x=add(w,A,"mete","death-a"),y=add(w,B,"kokuashi","death-b"),z=add(w,A,"mete","death-z");
 assert(setActiveSummon(w,A,x,now).ok);
 const d=recordSummonDeath(w,A,x,now+1);assert(d.ok);assert.equal(view(w,A,now+1).active,null);
 assert.equal(d.recoverUntil,now+1+RECOVERY_MS);assert.equal(recordSummonDeath(w,A,x,now+2).reason,"not_active");
 assert.equal(setActiveSummon(w,A,x,now+2).reason,"recovering");
 assert(setActiveSummon(w,A,z,now+2).ok);assert(setActiveSummon(w,A,null,now+3).ok);
 const offer=offerSummon(w,A,B,x,y,now+4);assert(offer.ok);assert(acceptSummonOffer(w,B,offer.offer.id,now+5).ok);
 w=w.reopen();assert.equal(view(w,B,now+6).creatures.find(c=>c.id===x).recoverUntil,d.recoverUntil);
 assert.equal(setActiveSummon(w,B,x,d.recoverUntil-1).reason,"recovering");assert(setActiveSummon(w,B,x,d.recoverUntil).ok);
});
import {recordDefeatProof,claimDefeatContract,retireInitialDuplicates} from '../behavior_pack/scripts/summon_ledger.js';
test('defeat proof is not a summon; explicit claim consumes a finite proof set and rejects repeats/others',()=>{const w=new World(),a={species:'rekkyu',wildId:'wild:boss',evidenceId:'proof:boss'};assert.ok(recordDefeatProof(w,A,a,now).ok);assert.equal(readSummonLedger(w,A,now).creatures.length,0);assert.equal(recordDefeatProof(w,B,a,now).reason,'evidence_used');assert.equal(claimDefeatContract(w,B,'rekkyu',now).reason,'proof_required');assert.equal(recordDefeatProof(w,A,{...a,wildId:'wild:extra',evidenceId:'proof:extra'},now).reason,'proof_ready');const r=claimDefeatContract(w.reopen(),A,'rekkyu',now);assert.ok(r.ok);const t=w.reopen();assert.ok(claimDefeatContract(t,A,'rekkyu',now).ok);assert.equal(claimDefeatContract(t,A,'rekkyu',now).reason,'already_owned');assert.equal(recordDefeatProof(t,A,{...a,wildId:'wild:extra',evidenceId:'proof:extra'},now).reason,'already_owned');assert.equal(readSummonLedger(t,A,now).creatures.length,1);assert.ok(isCapturedWild(t,a.wildId))});
test('cinderling needs two distinct actual proof IDs and both are consumed',()=>{const w=new World();const proof=i=>({species:'cinderling',wildId:'wild:c'+i,evidenceId:'proof:c'+i});assert.ok(recordDefeatProof(w,A,proof(1),now).ok);assert.equal(claimDefeatContract(w,A,'cinderling',now).reason,'proof_required');assert.ok(recordDefeatProof(w,A,proof(2),now).ok);const t=w.reopen();assert.ok(claimDefeatContract(t,A,'cinderling',now).ok);assert.equal(JSON.parse(t.raw()).defeatProofs.filter(p=>p.claimed).length,2);assert.equal(recordDefeatProof(t,B,proof(1),now).reason,'evidence_used')});
test('retire initial duplicates retains evidence and rejects last, active, traded, XP or protected IDs',()=>{const w=new World();const a=add(w,A,'mete','a');const b=add(w,A,'mete','b');const c=add(w,A,'mete','c');const d=add(w,B,'mete','d');const ids=readSummonLedger(w,A,now).creatures.map(x=>x.id);assert.ok(setActiveSummon(w,A,ids[1],now).ok);assert.ok(recordSummonActivity(w,A,{creatureId:ids[1],kind:'explore',evidenceId:'xp:one'},now).ok);assert.equal(retireInitialDuplicates(w,A,[ids[1]],[],now).reason,'protected_creature');assert.equal(retireInitialDuplicates(w,A,[ids[0]],[ids[0]],now).reason,'protected_creature');assert.ok(retireInitialDuplicates(w,A,[ids[0],ids[2]],[],now).ok);const t=w.reopen();assert.equal(readSummonLedger(t,A,now).creatures.length,1);assert.equal(readSummonLedger(t,B,now).creatures.length,1);assert.ok(isCapturedWild(t,'wild:a'));assert.equal(setActiveSummon(t,A,ids[0],now).reason,'not_owned');assert.equal(retireInitialDuplicates(t,B,[readSummonLedger(t,B,now).creatures[0].id],[],now).reason,'last_species')});

test('wild entitlement snapshot is validated, independent and does not reveal ownership',()=>{
 const w=new World();assert.deepEqual([...capturedWildIds(w)],[]);
 add(w,A,'mete','snap01');const snap=capturedWildIds(w);
 assert.deepEqual([...snap],['wild:snap01']);
 add(w,B,'mete','snap02');assert.equal(snap.has('wild:snap02'),false);
 assert.equal(capturedWildIds(w).has('wild:snap02'),true);
 snap.clear();assert.equal(isCapturedWild(w,'wild:snap01'),true);
 assert.equal(capturedWildIds(new World('corrupt')),null);
});
