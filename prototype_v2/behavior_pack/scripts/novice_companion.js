import {readStory,STORY_KEY} from './story_chapter.js';
import {stationPlayer} from './opening_station.js';
import {readSummonLedger} from './summon_ledger.js';
import {inventoryWhistle,selectedWhistle} from './whistle_rules.js';
import {activeCompanion} from './trial_rules.js';
import {hungerSnapshot} from './hunger_rules.js';
import {loadedWild,readEcology} from './ecology.js';
import {STARTER_BERRIES} from './forage_rules.js';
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
 craft:{title:'相棒を呼ぶ笛を作る',detail:'広場の北東の旅人の作業台で、建材2個を手に持ってタップ。召喚の笛を選ぼう。手ぶらなら普通のクラフトもできる。',target:{x:3,z:10},site:'firstWorkbench'},
 materials:{title:'笛の材料を集める',detail:'落ち枝4本で建材1個。建材2個で召喚の笛。共同商店でも建材を買える。',target:{x:3,z:10},site:'firstWorkbench'},
 capture:{title:'草地の生き物を仲間にする',detail:'南西の草地へ。召喚の笛を手に持ち、小さな生き物に近づいて直接タップしよう。赤い実もタップして食料にできる。',target:{x:-11,z:27},site:'westOrchard'},
 food:{title:'食べてから相棒を呼ぶ',detail:'赤い実や携帯食を手に持って長押し。実がなければ宿のイスで休もう。笛を使うと空腹が減る。',target:null,site:'westInnGarden'},
 summon:{title:'笛を振って相棒を呼ぶ',detail:'広場などの開けた場所で召喚の笛を持ち、空に向けて振ろう。',target:{x:.5,z:13.5},site:null}
};
export function noviceGuideGoal(world,p){const s=read(world,p);if(!s||!phaseData[s.phase])return null;const g=phaseData[s.phase];return {id:'novice_'+s.phase,title:g.title,detail:g.detail,target:g.target,command:null,site:g.site,phase:s.phase}}
export function noviceGuideCue(world,p){
 const g=noviceGuideGoal(world,p);if(!g)return null;
 if(g.phase==='craft'){if(typeAt(p.dimension,bench)!==NS+'field_bench')return '旅人の作業台で笛を作ろう';glow(p,bench);return gap(p.location,bench)<=4?'作業台：建材を持ってタップ→召喚の笛':'広場の北東の旅人の作業台へ'}
 if(g.phase==='materials')return '建材2個を集めて召喚の笛を作ろう';
 if(g.phase==='capture'){try{const eco=readEcology(world),v=loadedWild(p.dimension).filter(v=>v.slot.species==='mete'&&v.slot.zone==='starter'&&eco.slots[v.slot.id].state==='alive'&&eco.slots[v.slot.id].gen===v.gen&&gap(p.location,v.e.location)<=12&&canSee(p.dimension,p.location,v.e.location)).sort((a,b)=>gap(p.location,a.e.location)-gap(p.location,b.e.location))[0];if(v){glow(p,{...v.e.location,x:v.e.location.x-.5,z:v.e.location.z-.5});return selectedWhistle(p)?'メテを直接タップして仲間にしよう':'召喚の笛を手に持ってメテに近づこう'}}catch{}return '南西の草地で小さな生き物を探そう'}
 if(g.phase==='food'){const ripe=STARTER_BERRIES.find(n=>gap(p.location,n.pos)<10&&typeAt(p.dimension,n.pos)===n.block);if(ripe){glow(p,ripe.pos);return '赤い森ベリーをタップして食料にしよう'}return '食料を食べるか、宿のイスで休もう'}
 if(g.phase==='summon')return p.location.z>=25?'広場など開けた場所で、笛を空に向けて振ろう':'召喚の笛を持って空振り：相棒を呼ぶ';
 return null
}
export function observeNoviceCompanion(world,p){try{const s=read(world,p);if(s?.phase!=='complete')return false;if(!completeNovice(world,p.name,s.ledger,!!s.companion))return false;sendReadable(p,'相棒と旅に出よう！ 草地の赤い実は食べられるよ。ナギが教えてくれた荷運び場へ。');return true}catch{return false}}
