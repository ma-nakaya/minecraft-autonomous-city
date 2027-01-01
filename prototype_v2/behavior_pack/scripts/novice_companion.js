import {readStory,STORY_KEY} from './story_chapter.js';
import {stationPlayer} from './opening_station.js';
import {readSummonLedger} from './summon_ledger.js';
import {inventoryWhistle,selectedWhistle} from './whistle_rules.js';
import {activeCompanion} from './trial_rules.js';
import {hungerSnapshot} from './hunger_rules.js';
import {loadedWild,readEcology} from './ecology.js';
import {typeAt,canSee} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {noviceKey,noviceReceipt,novicePhase,completeNovice} from './novice_companion_rules.js';
const NS='lanternmap:',bench={x:3,y:71,z:10},gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function eligible(world,p){
 if(world.getDynamicProperty(NS+'initialized_v2')!==true||!['overworld','minecraft:overworld'].includes(p.dimension.id)||!['adventure','survival'].includes(String(p.getGameMode()).toLowerCase())||Math.abs(p.location.y-71)>2||p.location.x < -25||p.location.x>36||Math.abs(p.location.z)>31)return false;
 const who=p.name.normalize('NFC').toLowerCase(),s=readStory(world.getDynamicProperty(STORY_KEY)).players.find(v=>v.principal===who);
 return !s?.reported&&(stationPlayer(p)?.phase==='reported'||s?.heard.some(r=>['nagi','oru','mitsu'].includes(r)));
}
function beamCount(p){const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return null;let n=0;for(let i=0;i<inv.size;i++){const item=inv.getItem(i);if(item?.typeId===NS+'beam')n+=item.amount}return n}
function read(world,p){try{
 if(!eligible(world,p))return null;const k=noviceKey(p.name),receipt=noviceReceipt(world.getDynamicProperty(k),p.name);if(receipt!==null)return null;
 const ledger=readSummonLedger(world,p);if(!ledger.ok)return null;const companion=ledger.active?activeCompanion(world,p,8,true):null;
 const phase=novicePhase({eligible:true,receipt,ledger,whistle:inventoryWhistle(p,true),beams:beamCount(p),hunger:hungerSnapshot(p)?.value,manifested:!!companion});
 return phase?{phase,ledger,companion}:null
 }catch{return null}}
const glow=(p,q)=>{try{p.spawnParticle(NS+'opening_glint',{x:q.x+.5,y:q.y+1.1,z:q.z+.5})}catch{}};
const phaseData={
 craft:{title:'相棒を呼ぶ笛を作る',detail:'広場の北東の作業台で、建材2個を縦に並べよう。',target:{x:3,z:10},site:'firstWorkbench'},
 materials:{title:'笛の材料を集める',detail:'落ち枝4本で建材1個。建材2個で結び笛。共同商店でも建材を買える。',target:{x:3,z:10},site:'firstWorkbench'},
 capture:{title:'メテと仲間になる',detail:'南西の草地へ。結び笛を手に持ち、見えるメテに近づいて笛を使おう。',target:{x:-11,z:27},site:'westOrchard'},
 food:{title:'食べてから相棒を呼ぶ',detail:'携帯食を食べるか、宿の休憩席で空腹を回復。笛を使うと空腹が減る。',target:null,site:'westInnGarden'},
 summon:{title:'笛を振って相棒を呼ぶ',detail:'広い場所で笛を持ち、空振りすると相棒を呼べるよ。',target:null,site:null}
};
export function noviceGuideGoal(world,p){const s=read(world,p);if(!s||!phaseData[s.phase])return null;const g=phaseData[s.phase];return {id:'novice_'+s.phase,title:g.title,detail:g.detail,target:g.target,command:null,site:g.site,phase:s.phase}}
export function noviceGuideCue(world,p){
 const g=noviceGuideGoal(world,p);if(!g)return null;
 if(g.phase==='craft'){if(typeAt(p.dimension,bench)!==NS+'field_bench')return '工房の作業台で笛を作ろう';glow(p,bench);return gap(p.location,bench)<=4?'作業台：建材2個を縦に→結び笛':'広場の北東の作業台へ'}
 if(g.phase==='materials')return '建材2個を集めて結び笛を作ろう';
 if(g.phase==='capture'){try{const eco=readEcology(world),v=loadedWild(p.dimension).filter(v=>v.slot.species==='mete'&&v.slot.zone==='starter'&&eco.slots[v.slot.id].state==='alive'&&eco.slots[v.slot.id].gen===v.gen&&gap(p.location,v.e.location)<=12&&canSee(p.dimension,p.location,v.e.location)).sort((a,b)=>gap(p.location,a.e.location)-gap(p.location,b.e.location))[0];if(v){glow(p,{...v.e.location,x:v.e.location.x-.5,z:v.e.location.z-.5});return selectedWhistle(p)?'メテに近づいて笛を使う！':'結び笛を手に持ってメテに近づこう'}}catch{}return '南西の草地にメテを探そう'}
 if(g.phase==='food')return '食料を食べてから相棒を呼ぼう';
 if(g.phase==='summon')return '結び笛を持って空振り：相棒を呼ぶ';
 return null
}
export function observeNoviceCompanion(world,p){try{const s=read(world,p);if(s?.phase!=='complete')return false;if(!completeNovice(world,p.name,s.ledger,!!s.companion))return false;sendReadable(p,'相棒と旅に出よう！ これで一緒に手がかりを探せる。');return true}catch{return false}}
