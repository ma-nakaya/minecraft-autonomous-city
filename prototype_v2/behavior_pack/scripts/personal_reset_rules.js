import {INQUIRY,resetInquiryRaw} from './family_inquiry_rules.js';
import {TUTORIAL_COOP_KEY,resetCoopRaw} from './tutorial_coop_rules.js';
import {STORY_KEY,readStory} from './story_chapter.js';
import {SUMMON_KEY,resetSummonRaw} from './summon_ledger.js';
import {TRIAL_KEY,valid as validTrial} from './trial_rules.js';
import {coastRecordKey} from './coast_rules.js';
import {treasureLedgerKey} from './treasure.js';
import {ZONES,validate as validateEconomy} from './economy_rules.js';
const N='lanternmap:';
export const resetKey=who=>N+'personal.reset.v1.'+encodeURIComponent(who);
export const resetPrincipal=name=>typeof name==='string'&&/^[A-Za-z0-9_ -]{1,32}$/.test(name)?name.trim().normalize('NFC').toLowerCase():null;
const own=(x,k)=>Object.hasOwn(x,k);
function oceanKey(who){let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}return N+'ocean.survey.v1.'+(h>>>0).toString(16)}
const prefix=[N+'eastway.life.observed.v1.',N+'rare.northwood.player.v1.',N+'family.trace.player.v1.',N+'erasure.scene.player.v1.',N+'mine.player.v1.',N+'drain.discovery.v2.',N+'ground_tile.',N+'east.player.v1.',N+'trial.personal.v2.',N+'exploration.v1.',N+'traveler_map.v1.',N+'map.pin.v1.',N+'ground.chapter2.v1.',N+'west.cart.player.v1.',N+'opening.station.player.v1.',N+'novice.companion.v1.',N+'tutorial.player.v1.',N+'summon.last.v1.',N+'sky.basin.discovery.v1.',N+'waterworks.reward.v1.',N+'camp01.player.v1.',N+'reed.cistern.discovery.v1.',N+'basin.annex.discovery.v1.',N+'intro.v1.',N+'alchemy.archive.read',N+'northwood.archive.'];
export function resetPlan(world,who,archive){
 if(resetPrincipal(who)!==who||typeof archive!=='string'||archive.length>128||archive===who)throw Error('invalid reset target');
 const pp={name:who},ids=world.getDynamicPropertyIds(),hashed=new Set([coastRecordKey(pp),treasureLedgerKey(pp),oceanKey(who)]),edits=[];
 const add=(key,after)=>{const before=world.getDynamicProperty(key);if(before!==after)edits.push({key,before,after})};
 for(const id of ids){const raw=world.getDynamicProperty(id);const suffix=id.endsWith('.'+encodeURIComponent(who)),candidate=hashed.has(id)||suffix&&prefix.some(p=>id.startsWith(p));if(!candidate)continue;
  if(hashed.has(id)){const v=JSON.parse(raw);if(v.who!==who&&v.principal!==who)throw Error('hash collision '+id)}
  else if(typeof raw==='string'&&raw.startsWith('{')){const v=JSON.parse(raw);if(v.who!==undefined&&v.who!==who||v.principal!==undefined&&v.principal!==who)throw Error('owner mismatch '+id)}
  add(id,undefined);
 }
 const ss=world.getDynamicProperty(STORY_KEY);if(ss!==undefined){const s=readStory(ss),r=s.players.find(x=>x.principal===who);if(r){if(s.players.some(x=>x.principal===archive))throw Error('story archive collision');r.principal=archive;s.revision++;const out=JSON.stringify(s);readStory(out);add(STORY_KEY,out)}}
 const tr=world.getDynamicProperty(TRIAL_KEY);if(tr!==undefined){const s=JSON.parse(tr);if(!validTrial(s)||s.encounter?.members.some(x=>x.who===who))throw Error('active or invalid trial');if(s.cleared.some(x=>x.who===who)){if(s.cleared.some(x=>x.who===archive))throw Error('trial archive collision');s.cleared=s.cleared.map(x=>x.who===who?{...x,who:archive}:x);if(!validTrial(s))throw Error('trial reset invalid');add(TRIAL_KEY,JSON.stringify(s))}}
 add(INQUIRY,resetInquiryRaw(world.getDynamicProperty(INQUIRY),who,archive));
 const co=world.getDynamicProperty(TUTORIAL_COOP_KEY);add(TUTORIAL_COOP_KEY,resetCoopRaw(co,who));
 const raw=world.getDynamicProperty(SUMMON_KEY);add(SUMMON_KEY,resetSummonRaw(raw,who,archive));
 for(const z of ZONES){const key=N+'economy.v1.'+z.id,raw=world.getDynamicProperty(key);if(raw===undefined)continue;const v=JSON.parse(raw),pk='p:'+who;if(!validateEconomy(v,z))throw Error('invalid economy');if(v.pending?.owner===who||v.pending?.exchange?.owner===who)throw Error('pending trade');if(v.stock?.wallets&&own(v.stock.wallets,pk)){delete v.stock.wallets[pk];if(!validateEconomy(v,z))throw Error('invalid wallet after');add(key,JSON.stringify(v))}}
 const rk=N+'inn_rest.until.v1',rawRest=world.getDynamicProperty(rk);if(rawRest!==undefined){const o=JSON.parse(rawRest),key='p:'+who;if(own(o,key)){delete o[key];add(rk,JSON.stringify(o))}}
 // Unexpected matching property outside these explicit schemas requires review, never broad deletion.
 const handled=new Set(edits.map(x=>x.key));for(const id of ids){const v=world.getDynamicProperty(id);if(handled.has(id)||id.startsWith(N+'brain.')||id===STORY_KEY||id===TRIAL_KEY||id===SUMMON_KEY||id===TUTORIAL_COOP_KEY||id.startsWith(N+'economy.v1.')||id.startsWith(N+'personal.reset.v1.'))continue;if(id.toLowerCase().endsWith('.'+who)||typeof v==='string'&&v.includes('"'+who+'"'))throw Error('unclassified personal record '+id)}
 return edits;
}
