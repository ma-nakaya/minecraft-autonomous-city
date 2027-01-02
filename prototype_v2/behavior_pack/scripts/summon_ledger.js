// Deterministic, synchronous summon ownership ledger. Only a trusted server adapter may
// construct capture/activity evidence after verifying a real in-world prerequisite.
// Never pass player chat strings directly as proof. No external AI/API calls.
export const SUMMON_KEY="lanternmap:summon.v1.ledger";
export const MAX_LEVEL=20;
export const TRADE_TTL_MS=60_000;
export const RECOVERY_MS=30_000;
// Minecraft dynamic-property strings are bounded; fail closed before the write.
// This deliberately leaves headroom for UTF-8 characters and engine limits.
export const MAX_LEDGER_BYTES=30_000;
import {SUMMON_SPECIES,DEFEAT_CONTRACTS} from './summon_catalog.js';
export const SPECIES=SUMMON_SPECIES;
export const CONTRACT_REQUIRED=DEFEAT_CONTRACTS;
const ACTIVITY=Object.freeze({explore:6,work:10,battle:20});
const ID_PATTERN=/^[a-zA-Z0-9_.:-]{1,100}$/;
const CREATURE_PATTERN=/^s[1-9][0-9]*$/;
const OFFER_PATTERN=/^t[1-9][0-9]*$/;
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const fail=reason=>({ok:false,reason});
const isSafeInt=(v,min=0)=>Number.isSafeInteger(v)&&v>=min;
const token=v=>typeof v==="string"&&ID_PATTERN.test(v);
const validSpecies=v=>typeof v==="string"&&own(SPECIES,v);
const validActivity=v=>typeof v==="string"&&own(ACTIVITY,v);
const validNow=v=>isSafeInt(v)&&v<=Number.MAX_SAFE_INTEGER-TRADE_TTL_MS;
function canonicalName(value){
 if(typeof value!=="string"||value.length<1||value.length>128||!value.trim()||/[\u0000-\u001f\u007f|]/.test(value))throw Error("invalid principal");
 return value.normalize("NFC").toLowerCase();
}
// Authenticated BDS player.name is stable across reconnect. Never use nameTag, player.id,
// an arbitrary client string, or a case-sensitive comparison as ownership identity.
function principal(player){return canonicalName(player?.name)}
function canonical(v){try{return canonicalName(v)===v}catch{return false}}
const goodCreatureId=v=>typeof v==="string"&&CREATURE_PATTERN.test(v)&&isSafeInt(Number(v.slice(1)),1);
const goodOfferId=v=>typeof v==="string"&&OFFER_PATTERN.test(v)&&isSafeInt(Number(v.slice(1)),1);
const xpThreshold=level=>10*level*(level-1);
const MAX_XP=xpThreshold(MAX_LEVEL);
function levelFor(xp){
 let level=1;
 while(level<MAX_LEVEL&&xp>=xpThreshold(level+1))level++;
 return level;
}
function bytes(s){
 // TextEncoder is not guaranteed in Bedrock's JS runtime.
 let n=0;
 for(const ch of s){const c=ch.codePointAt(0);n+=c<0x80?1:c<0x800?2:c<0x10000?3:4;}
 return n;
}
function fresh(){return {v:1,revision:0,nextCreature:1,nextOffer:1,creatures:[],active:[],offers:[],activities:[]}}
function unique(values){return new Set(values).size===values.length}
function assert(test){if(!test)throw Error("invalid summon ledger")}
function validate(s){
 assert(s&&typeof s==="object"&&s.v===1&&isSafeInt(s.revision)&&isSafeInt(s.nextCreature,1)&&isSafeInt(s.nextOffer,1));
 for(const k of ["creatures","active","offers","activities"])assert(Array.isArray(s[k]));
 if(s.defeatProofs!==undefined){assert(Array.isArray(s.defeatProofs));assert(unique(s.defeatProofs.map(p=>p.wildId))&&unique(s.defeatProofs.map(p=>p.evidenceId)));for(const p of s.defeatProofs)assert(p&&canonical(p.owner)&&own(CONTRACT_REQUIRED,p.species)&&token(p.wildId)&&token(p.evidenceId)&&typeof p.claimed==="boolean");}
 for(const c of s.creatures){
  assert(c&&goodCreatureId(c.id)&&Number(c.id.slice(1))<s.nextCreature&&validSpecies(c.species)&&canonical(c.owner)&&token(c.wildId)&&token(c.captureEvidenceId)&&c.captureKind===SPECIES[c.species].capture&&isSafeInt(c.xp)&&c.xp<=MAX_XP&&c.level===levelFor(c.xp)&&(c.recoverUntil===undefined||isSafeInt(c.recoverUntil))&&(c.retiredAt===undefined||isSafeInt(c.retiredAt)&&c.level===1&&c.xp===0));
 }
 assert(unique(s.creatures.map(c=>c.id))&&unique(s.creatures.map(c=>c.wildId))&&unique(s.creatures.map(c=>c.captureEvidenceId)));
 const byId=new Map(s.creatures.map(c=>[c.id,c]));
 for(const a of s.active)assert(a&&canonical(a.owner)&&byId.get(a.creatureId)?.owner===a.owner&&byId.get(a.creatureId)?.retiredAt===undefined);
 assert(unique(s.active.map(a=>a.owner))&&unique(s.active.map(a=>a.creatureId)));
 // Both trade participants and both creatures are reserved while an offer is open.
 for(const o of s.offers){
  assert(o&&goodOfferId(o.id)&&Number(o.id.slice(1))<s.nextOffer&&canonical(o.from)&&canonical(o.to)&&o.from!==o.to&&o.giveId!==o.wantId&&byId.get(o.giveId)?.owner===o.from&&byId.get(o.wantId)?.owner===o.to&&byId.get(o.giveId)?.retiredAt===undefined&&byId.get(o.wantId)?.retiredAt===undefined);
  assert(validNow(o.createdAt)&&o.expiresAt===o.createdAt+TRADE_TTL_MS&&!s.active.some(a=>a.creatureId===o.giveId||a.creatureId===o.wantId));
 }
 assert(unique(s.offers.map(o=>o.id))&&unique(s.offers.flatMap(o=>[o.from,o.to]))&&unique(s.offers.flatMap(o=>[o.giveId,o.wantId])));
 for(const a of s.activities)assert(a&&token(a.evidenceId)&&byId.has(a.creatureId)&&validActivity(a.kind)&&isSafeInt(a.awarded,1)&&a.awarded<=ACTIVITY[a.kind]);
 assert(unique([...s.creatures.map(c=>c.captureEvidenceId),...s.activities.map(a=>a.evidenceId)]));
 // A creature's XP must equal the sum of its verified recorded rewards even after trade.
 const awarded=new Map();
 for(const a of s.activities)awarded.set(a.creatureId,(awarded.get(a.creatureId)||0)+a.awarded);
 for(const c of s.creatures)assert(c.xp===(awarded.get(c.id)||0));
 return s;
}
function load(world){
 const raw=world.getDynamicProperty(SUMMON_KEY);
 if(raw===undefined)return fresh(); // additive to existing worlds, no destructive migration
 if(typeof raw!=="string"||bytes(raw)>MAX_LEDGER_BYTES)throw Error("invalid summon ledger");
 return validate(JSON.parse(raw));
}
function alive(o,now){return now>=o.createdAt&&now<o.expiresAt}
function purge(s,now){s.offers=s.offers.filter(o=>alive(o,now))}
function lookup(s,id){return s.creatures.find(c=>c.id===id)}
function owned(s,id,owner){const c=lookup(s,id);return c?.owner===owner&&c.retiredAt===undefined?c:undefined}
function activeOf(s,owner){return s.active.find(a=>a.owner===owner)?.creatureId??null}
function locked(s,id){return s.offers.some(o=>o.giveId===id||o.wantId===id)}
function used(s,id){return s.creatures.some(c=>c.captureEvidenceId===id)||s.activities.some(a=>a.evidenceId===id)}
function publicCreature(c){
 return {id:c.id,species:c.species,name:SPECIES[c.species].name,role:SPECIES[c.species].role,captureKind:c.captureKind,level:c.level,xp:c.xp,xpToNext:c.level===MAX_LEVEL?0:xpThreshold(c.level+1)-c.xp,...(c.recoverUntil===undefined?{}:{recoverUntil:c.recoverUntil})};
}
function publicOffer(s,o,who){
 return {id:o.id,direction:o.from===who?"sent":"received",giveId:o.giveId,wantId:o.wantId,give:publicCreature(lookup(s,o.giveId)),want:publicCreature(lookup(s,o.wantId)),expiresAt:o.expiresAt};
}
function withPlayer(player,fn){
 let owner;
 try{owner=principal(player)}catch{return fail("invalid_player")}
 return fn(owner);
}
function transaction(world,now,fn){
 if(!validNow(now))return fail("invalid_time");
 let s;
 try{s=load(world)}catch{return fail("invalid_ledger")}
 purge(s,now);
 let result;
 try{
  result=fn(s);
  if(!result?.ok)return result??fail("invalid_request");
  if(s.revision>=Number.MAX_SAFE_INTEGER)return fail("ledger_full");
  s.revision++;
  validate(s);
 }catch{return fail("invalid_request")}
 const raw=JSON.stringify(s);
 if(bytes(raw)>MAX_LEDGER_BYTES)return fail("ledger_full");
 // Runs in one synchronous JS turn; no await, no split per-player writes. All ownership
 // changes + evidence consumption + locks are committed as one world property.
 // If a write or its read-back throws, success is not returned. Adapter must reconcile
 // by re-reading before compensating or retrying external inventory/entity effects.
 try{
  world.setDynamicProperty(SUMMON_KEY,raw);
  if(world.getDynamicProperty(SUMMON_KEY)!==raw)return fail("storage_uncertain");
 }catch{return fail("storage_uncertain")}
 return result;
}
export function readSummonLedger(world,player,now=Date.now()){
 return withPlayer(player,owner=>{
  if(!validNow(now))return fail("invalid_time");
  try{
   const s=load(world);
   const creatures=s.creatures.filter(c=>c.owner===owner&&c.retiredAt===undefined).map(publicCreature);
   const offers=s.offers.filter(o=>alive(o,now)&&(o.from===owner||o.to===owner)).map(o=>publicOffer(s,o,owner));
   const contracts=Object.keys(CONTRACT_REQUIRED).map(species=>({species,name:SPECIES[species].name,count:(s.defeatProofs??[]).filter(p=>p.owner===owner&&p.species===species&&!p.claimed).length,required:CONTRACT_REQUIRED[species],owned:creatures.some(c=>c.species===species)}));
   return {ok:true,revision:s.revision,creatures,active:activeOf(s,owner),offers,...(contracts.some(c=>c.count)?{contracts}: {})};
  }catch{return fail("invalid_ledger")}
 });
}
// A stable wildId identifies a particular observed wild individual/reward entitlement.
// Evidence IDs must be issued by the authoritative gameplay adapter, not chat input.
// The same wildcard/entitlement or same evidence cannot ever mint another creature,
// even after its ownership changes. Different individuals of the same species are allowed.
export function captureSummon(world,player,proof,now=Date.now()){
 return withPlayer(player,owner=>{
  if(!proof||!validSpecies(proof.species)||SPECIES[proof.species].capture!==proof.kind||!token(proof.wildId)||!token(proof.evidenceId))return fail("invalid_capture_proof");
  return transaction(world,now,s=>{
   if(used(s,proof.evidenceId)||(s.defeatProofs??[]).some(p=>p.evidenceId===proof.evidenceId||p.wildId===proof.wildId))return fail("evidence_used");
   if(s.creatures.some(c=>c.wildId===proof.wildId))return fail("wild_captured");
   if(s.nextCreature>=Number.MAX_SAFE_INTEGER)return fail("ledger_full");
   const c={id:"s"+s.nextCreature++,species:proof.species,owner,level:1,xp:0,wildId:proof.wildId,captureEvidenceId:proof.evidenceId,captureKind:proof.kind};
   s.creatures.push(c);
   return {ok:true,creature:publicCreature(c)};
  });
 });
}
// World evidence is issued by a verified actual death adapter. No individual
// is granted by a kill, and a full proof set cannot accumulate more rewards.
export function recordDefeatProof(world,player,proof,now=Date.now()){
 return withPlayer(player,owner=>{if(!proof||!own(CONTRACT_REQUIRED,proof.species)||!token(proof.wildId)||!token(proof.evidenceId))return fail('invalid_capture_proof');return transaction(world,now,s=>{
 if(s.creatures.some(c=>c.owner===owner&&c.species===proof.species&&c.retiredAt===undefined))return fail('already_owned');
 s.defeatProofs??=[];if(s.creatures.some(c=>c.wildId===proof.wildId)||used(s,proof.evidenceId)||s.defeatProofs.some(p=>p.wildId===proof.wildId||p.evidenceId===proof.evidenceId))return fail('evidence_used');
 const required=CONTRACT_REQUIRED[proof.species],count=s.defeatProofs.filter(p=>p.owner===owner&&p.species===proof.species&&!p.claimed).length;if(count>=required)return fail('proof_ready');
 s.defeatProofs.push({owner,species:proof.species,wildId:proof.wildId,evidenceId:proof.evidenceId,claimed:false});return {ok:true,count:count+1,required};
 })});
}
export function claimDefeatContract(world,player,species,now=Date.now()){
 return withPlayer(player,owner=>{if(!own(CONTRACT_REQUIRED,species))return fail('invalid_capture_proof');return transaction(world,now,s=>{
 if(s.creatures.some(c=>c.owner===owner&&c.species===species&&c.retiredAt===undefined))return fail('already_owned');
 const all=(s.defeatProofs??[]).filter(p=>p.owner===owner&&p.species===species&&!p.claimed);if(all.length!==CONTRACT_REQUIRED[species])return fail('proof_required');
 const proof=all.at(-1);if(s.creatures.some(c=>c.wildId===proof.wildId)||used(s,proof.evidenceId)||s.nextCreature>=Number.MAX_SAFE_INTEGER)return fail('evidence_used');
 const c={id:'s'+s.nextCreature++,species,owner,level:1,xp:0,wildId:proof.wildId,captureEvidenceId:proof.evidenceId,captureKind:SPECIES[species].capture};for(const p of all)p.claimed=true;s.creatures.push(c);return {ok:true,creature:publicCreature(c)};
 })});
}
// Retire only explicitly identified zero-XP duplicate individuals, never erase
// evidence or history. Caller must protect story/trial references before invoking.
export function retireInitialDuplicates(world,player,ids,protectedIds=[],now=Date.now()){
 return withPlayer(player,owner=>{if(!Array.isArray(ids)||!ids.length||!unique(ids)||ids.some(x=>!goodCreatureId(x))||!Array.isArray(protectedIds))return fail('invalid_request');return transaction(world,now,s=>{
 const targets=ids.map(id=>owned(s,id,owner));if(targets.some(c=>!c||c.level!==1||c.xp!==0||activeOf(s,owner)===c.id||locked(s,c.id)||protectedIds.includes(c.id)))return fail('protected_creature');
 for(const c of targets)if(!s.creatures.some(other=>other.owner===owner&&other.species===c.species&&other.retiredAt===undefined&&!ids.includes(other.id)))return fail('last_species');
 for(const c of targets)c.retiredAt=now;return {ok:true,retired:ids};
 })});
}
export function setActiveSummon(world,player,creatureId,now=Date.now()){
 return withPlayer(player,owner=>{
  if(creatureId!==null&&!goodCreatureId(creatureId))return fail("invalid_creature");
  return transaction(world,now,s=>{
   if(creatureId!==null&&!owned(s,creatureId,owner))return fail("not_owned");
   if(creatureId!==null&&locked(s,creatureId))return fail("trade_locked");
   const c=creatureId===null?null:owned(s,creatureId,owner);if(c?.recoverUntil>now)return {ok:false,reason:"recovering",remainingMs:c.recoverUntil-now};
   s.active=s.active.filter(a=>a.owner!==owner);
   if(creatureId!==null)s.active.push({owner,creatureId});
   return {ok:true,active:creatureId};
  });
 });
}
// A verified manifestation death and clearing its active slot are one checked
// ledger transaction. Recovery follows creature identity through trades.
export function recordSummonDeath(world,player,creatureId,now=Date.now()){
 return withPlayer(player,owner=>{
  if(!goodCreatureId(creatureId))return fail("invalid_creature");
  return transaction(world,now,s=>{
   const c=owned(s,creatureId,owner);if(!c||activeOf(s,owner)!==creatureId)return fail("not_active");
   c.recoverUntil=Math.max(c.recoverUntil??0,now+RECOVERY_MS);s.active=s.active.filter(a=>a.owner!==owner);
   return {ok:true,creature:publicCreature(c),recoverUntil:c.recoverUntil};
  });
 });
}
// Only the owner with the currently selected active participant can earn XP. The caller
// verifies an actual completed action and stable event proof, not time elapsed or user text.
export function recordSummonActivity(world,player,proof,now=Date.now()){
 return withPlayer(player,owner=>{
  if(!proof||!token(proof.evidenceId)||!goodCreatureId(proof.creatureId)||!validActivity(proof.kind))return fail("invalid_activity_proof");
  return transaction(world,now,s=>{
   const c=owned(s,proof.creatureId,owner);
   if(!c)return fail("not_owned");
   if(activeOf(s,owner)!==c.id)return fail("not_active");
   if(locked(s,c.id))return fail("trade_locked");
   if(used(s,proof.evidenceId))return fail("evidence_used");
   if(c.level===MAX_LEVEL)return fail("max_level");
   const before=c.level,awarded=Math.min(ACTIVITY[proof.kind],MAX_XP-c.xp);
   c.xp+=awarded;c.level=levelFor(c.xp);
   s.activities.push({evidenceId:proof.evidenceId,creatureId:c.id,kind:proof.kind,awarded});
   return {ok:true,creature:publicCreature(c),awarded,levelUp:c.level>before};
  });
 });
}
// A proposal is the sender's explicit consent to this exact pair. Recipient must accept
// the exact offer ID while valid. No substitute species/individuals, no automatic swaps.
// Each participant can cancel; 60s wall-clock expiry survives BDS restart.
export function offerSummon(world,fromPlayer,toPlayer,giveId,wantId,now=Date.now()){
 return withPlayer(fromPlayer,from=>withPlayer(toPlayer,to=>{
  if(from===to)return fail("same_player");
  if(!goodCreatureId(giveId)||!goodCreatureId(wantId)||giveId===wantId)return fail("invalid_creature");
  return transaction(world,now,s=>{
   if(!owned(s,giveId,from)||!owned(s,wantId,to))return fail("not_owned");
   if(s.active.some(a=>a.creatureId===giveId||a.creatureId===wantId))return fail("active_trade");
   if(s.offers.some(o=>o.from===from||o.to===from||o.from===to||o.to===to))return fail("trade_pending");
   if(locked(s,giveId)||locked(s,wantId))return fail("trade_locked");
   if(s.nextOffer>=Number.MAX_SAFE_INTEGER)return fail("ledger_full");
   const o={id:"t"+s.nextOffer++,from,to,giveId,wantId,createdAt:now,expiresAt:now+TRADE_TTL_MS};
   s.offers.push(o);
   return {ok:true,offer:publicOffer(s,o,from)};
  });
 }));
}
// Server-only match: do not expose canonical ownership identities through public records.
export function isSummonOfferSender(world,recipient,sender,offerId,now=Date.now()){
 try{if(!validNow(now)||!goodOfferId(offerId))return false;const to=principal(recipient),from=principal(sender);return load(world).offers.some(o=>o.id===offerId&&o.to===to&&o.from===from&&alive(o,now))}catch{return false}
}
export function acceptSummonOffer(world,recipient,offerId,now=Date.now()){
 return withPlayer(recipient,to=>{
  if(!goodOfferId(offerId))return fail("invalid_offer");
  return transaction(world,now,s=>{
   const o=s.offers.find(x=>x.id===offerId);
   if(!o)return fail("offer_closed");
   if(o.to!==to)return fail("not_recipient");
   const give=owned(s,o.giveId,o.from),want=owned(s,o.wantId,o.to);
   // Re-check exact ownership/active state and both reservations at commit time.
   if(!give||!want||s.active.some(a=>a.creatureId===give.id||a.creatureId===want.id))return fail("trade_conflict");
   give.owner=o.to;want.owner=o.from;
   s.offers=s.offers.filter(x=>x.id!==o.id);
   return {ok:true,received:publicCreature(give),given:publicCreature(want),offerId:o.id};
  });
 });
}
export function cancelSummonOffer(world,player,offerId,now=Date.now()){
 return withPlayer(player,owner=>{
  if(!goodOfferId(offerId))return fail("invalid_offer");
  return transaction(world,now,s=>{
   const o=s.offers.find(x=>x.id===offerId);
   if(!o)return fail("offer_closed");
   if(o.from!==owner&&o.to!==owner)return fail("not_participant");
   s.offers=s.offers.filter(x=>x.id!==o.id);
   return {ok:true,offerId:o.id};
  });
 });
}

// Server-side reconciliation query only. It never discloses ownership/principal.
// null means unreadable/invalid: do not spawn, capture, remove, or refund in that case.
// Tick-local reconciliation view: validated once, contains only entitlement IDs.
export function capturedWildIds(world){
 try{return new Set(load(world).creatures.map(c=>c.wildId))}catch{return null}
}
export function isCapturedWild(world,wildId){
 if(!token(wildId))return null;
 try{return load(world).creatures.some(c=>c.wildId===wildId)}catch{return null}
}
export function getActiveSummon(world,player,now=Date.now()){
 const r=readSummonLedger(world,player,now);
 if(!r.ok)return r;
 return {ok:true,creature:r.active?r.creatures.find(c=>c.id===r.active)??null:null};
}
// Administrative reset planner: preserves shared history and capture uniqueness.
export function resetSummonRaw(raw,who,archive){
 if(raw===undefined)return undefined;
 if(!canonical(who)||!canonical(archive)||who===archive)throw Error('invalid reset identity');
 const s=validate(JSON.parse(raw));if(s.creatures.some(c=>c.owner===archive)||s.defeatProofs?.some(p=>p.owner===archive))throw Error('archive collision');
 const changed=s.creatures.some(c=>c.owner===who)||s.defeatProofs?.some(p=>p.owner===who)||s.active.some(x=>x.owner===who)||s.offers.some(x=>x.from===who||x.to===who);
 if(!changed)return raw;
 for(const c of s.creatures)if(c.owner===who)c.owner=archive;
 for(const p of s.defeatProofs??[])if(p.owner===who)p.owner=archive;
 s.active=s.active.filter(x=>x.owner!==who);s.offers=s.offers.filter(x=>x.from!==who&&x.to!==who);s.revision++;validate(s);const out=JSON.stringify(s);if(bytes(out)>MAX_LEDGER_BYTES)throw Error('reset archive capacity');return out;
}

// Server-only diagnostic reports a bounded fingerprint, not player names or items.
export function summonLedgerFingerprint(raw){const text=raw===undefined?'':raw;if(typeof text!=='string')return null;let a=2166136261,b=0x9e3779b9;for(let i=0;i<text.length;i++){const x=text.charCodeAt(i);a=Math.imul(a^x,16777619);b=Math.imul(b^x,2246822519)}return {length:text.length,digest:(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}}
export function summonCatalogStatus(world){try{const raw=world.getDynamicProperty(SUMMON_KEY),s=load(world);return {valid:true,...summonLedgerFingerprint(raw),creatures:s.creatures.length,active:s.active.length,offers:s.offers.length,proofs:(s.defeatProofs??[]).length}}catch{return {valid:false}}}
