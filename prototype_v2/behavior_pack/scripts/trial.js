import {publishBattle} from "./battle_display.js";
import {world,system} from "@minecraft/server";
import {MARKS,SPAWN,TRIAL_KEY,GUARDIAN,PERSONAL,personal,freshPersonal,savePersonal,puzzle,readTrial,saveTrial,register,strike,victory,principal,inside,playable,activeCompanion,loadedGuardian,guardianTag,isTrialGuardian,trialSource,distance,safeTrialGround} from "./trial_rules.js";
import {recordSummonActivity,readSummonLedger} from "./summon_ledger.js";
import {typeAt,canSee,bodyClear} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
const N="lanternmap:",INIT=N+"initialized_v2",FIX=N+"trial.fixtures.v1",ready=()=>world.getDynamicProperty(INIT)===true,d=()=>world.getDimension("overworld"),air=t=>["minecraft:air","minecraft:cave_air"].includes(t);
const say=(p,s)=>{try{p.sendMessage("【地図継ぎ】"+s)}catch{}};
const center=m=>({x:m.x+.5,y:m.y+.5,z:m.z+.5});
const near=(p,m,range=4)=>distance(p.location,center(m))<=range&&visibleBlock(p,m,.35,range);
const marker=b=>b&&MARKS.find(m=>m.type===b.typeId&&m.x===b.location.x&&m.y===b.location.y&&m.z===b.location.z);
export const trialBlock=b=>!!marker(b);
const names={board:"継ぎ手の石碑",root:"根の碑",light:"光の碑",wind:"風の碑",gate:"試練の門"};
let health="idle",combatState=null;
function fixtureState(){
 const v=world.getDynamicProperty(FIX);if(v===undefined)return {v:1,cursor:0,pending:false};
 try{const s=JSON.parse(v);return s.v===1&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=MARKS.length&&typeof s.pending==="boolean"&&!(s.cursor===MARKS.length&&s.pending)?s:null}catch{return null}
}
function saveFix(s){const raw=JSON.stringify(s);world.setDynamicProperty(FIX,raw);return world.getDynamicProperty(FIX)===raw}
function occupied(m){const q=center(m);return world.getAllPlayers().some(p=>playable(p)&&distance(p.location,q)<1.5)||d().getEntities({location:q,maxDistance:1.25}).length>0}
function setup(){
 const s=fixtureState();if(!s)return "corrupt";if(s.cursor===MARKS.length)return MARKS.every(m=>typeAt(d(),m)===m.type)?"ready":"unloaded_or_changed";
 // Preflight entire target before the first write. No replacing another person's blocks.
 for(let i=0;i<MARKS.length;i++){const m=MARKS[i],t=typeAt(d(),m),f=typeAt(d(),{...m,y:m.y-1});if(!t||!f)return "unloaded";if(f!==N+"ground"||(i<s.cursor?t!==m.type:i===s.cursor&&s.pending?!(air(t)||t===m.type):!air(t)))return "conflict"}
 const m=MARKS[s.cursor],t=typeAt(d(),m);if(t===m.type&&s.pending)return saveFix({v:1,cursor:s.cursor+1,pending:false})?"progress":"uncertain";
 if(occupied(m))return "occupied";
 if(!s.pending&&!saveFix({...s,pending:true}))return "uncertain";
 const b=d().getBlock(m);if(!b||!air(b.typeId))return "conflict";b.setType(m.type);
 if(typeAt(d(),m)!==m.type||!saveFix({v:1,cursor:s.cursor+1,pending:false}))return "uncertain";return "progress";
}
export function trialStatus(){const s=readTrial(world);return {fixture:fixtureState(),health,encounter:s?.encounter?{gen:s.gen,phase:s.encounter.phase,members:s.encounter.members.length}:null,cleared:s?.cleared.length??null,guardian:!!loadedGuardian(d(),s)}}
function installed(){return fixtureState()?.cursor===MARKS.length&&MARKS.every(m=>typeAt(d(),m)===m.type)}
function intro(p){
 const s=personal(p);if(s!==null)return s;
 const v=freshPersonal();if(!savePersonal(p,v))return undefined;
 say(p,"あなたは忘れられた土地を地図に刻む旅人。持つ地図には、行き先の消えた印が残る。南の継ぎ手の石碑で、その印の意味を確かめよう。");
 return v;
}
function reward(p,r){const a=readSummonLedger(world,p);if(!a.ok||!a.creatures.some(c=>c.id===r.cid))return;const x=recordSummonActivity(world,p,{creatureId:r.cid,evidenceId:"trial:crossroads:"+r.cid,kind:"battle"});if(x.ok)say(p,"相棒が勇気を示した。"+x.awarded+" XP"+(x.levelUp?"、レベルアップ！":"。"))}
function available(p){const s=readTrial(world);return s?.cleared.find(r=>r.who===principal(p))}
function arenaLoaded(){return [{x:7,y:70,z:19},{x:22,y:70,z:19},{x:7,y:70,z:23},{x:22,y:70,z:23}].every(c=>typeAt(d(),c)===N+"ground")}
function manifest(e){
 if(e.encounter?.phase!=="pending"||!arenaLoaded())return false;
 const existing=d().getEntities({type:GUARDIAN}),q=loadedGuardian(d(),e);
 if(existing.length===1&&q)return saveTrial(world,{...e,encounter:{...e.encounter,phase:"active"}});
 if(existing.length||!safeTrialGround(d(),SPAWN)||d().getEntities({location:SPAWN,maxDistance:1.3}).length)return false;
 const g=d().spawnEntity(GUARDIAN,SPAWN);g.addTag(guardianTag(e.gen));g.nameTag="古門の守り手";
 if(!g.getTags().includes(guardianTag(e.gen)))return false;
 if(!saveTrial(world,{...e,encounter:{...e.encounter,phase:"active"}}))return false;
 console.log("[lanternmap] trial guardian manifest "+e.gen);return true;
}
function start(p,s){
 const a=activeCompanion(world,p,10,false);if(!a){say(p,"相棒が近くにいない。手帳で芽蹄を捕獲・召喚してから門を調べよう。");return true}
 const w=readTrial(world);if(!w){say(p,"試練の記録を確認できない。");return true}
 if(w.cleared.some(r=>r.who===principal(p))){say(p,"継ぎ手の証を得た。地図の空白を埋める旅を続けよう。");reward(p,available(p));return true}
 const member=w.encounter?.members.find(x=>x.who===principal(p));if(member){if(w.encounter.phase==="pending"&&member.cid===a.creature.id&&manifest(w)){say(p,"守り手が姿を現した。");return true}say(p,member.cid===a.creature.id?"試練中。守り手に自分と相棒の両方の攻撃を当てよう。":"登録した相棒を召喚し直そう。");return true}
 if(!w.encounter&&(!safeTrialGround(d(),SPAWN)||d().getEntities({location:SPAWN,maxDistance:1.3}).length||d().getEntities({type:GUARDIAN}).length)){say(p,"守り手が現れる場所の安全を確認できない。");return true}
 const next=register(w,principal(p),a.creature.id,Date.now());if(!next||!saveTrial(world,next)){say(p,"試練は準備中、または定員に達しています。");return true}
 if(!w.encounter){try{if(!manifest(next))throw Error("manifest pending")}catch{say(p,"守り手の出現を確認できないため保留した。再び門を調べてください。");return true}}
 say(p,"試練開始！ まず自分の攻撃で守り手の鎧を揺さぶろう。その後、相棒が自動で共闘する。予告が出たら北へ回避。戦いから逃れても再挑戦できる。");
 return true;
}
export function trialTap(p,b){
 const m=marker(b);if(!m||!playable(p)||!near(p,m)||!installed())return false;
 try{
  const s=intro(p);if(!s){say(p,"記録が確認できない。");return true}
  const win=available(p);if(win){reward(p,win);say(p,"継ぎ手の証：試練を克服。自らの地図を完成させる旅へ。");return true}
  if(m.id==="board"){if(!s.clue&&!savePersonal(p,{...s,clue:true}))return false;say(p,"あなたの地図と同じ印がある。根は地を抱き、光は葉を育て、風は種を運ぶ。3つの碑を意味の順に調べよう。根の碑は相棒の耳を借りる必要がある。南西の草地で芽蹄を仲間にしよう（結び笛：建材2個を縦にクラフト）。");return true}
  if(m.id==="gate"){if(s.steps.length!==3){say(p,"まだ封印が解けていない。継ぎ手の石碑と3つの碑を調べよう。");return true}return start(p,s)}
  const out=puzzle(s,m.id,!!activeCompanion(world,p,7));
  if(out.state!==s&&!savePersonal(p,out.state))return false;
  if(out.code==="summon_needed")say(p,"根の奥から音がする。召喚中の相棒に近くで聞いてもらおう。");
  else if(out.code==="wrong")say(p,"印が消えた。石碑の言葉を思い出して最初から試そう。");
  else if(out.code==="blocked")say(p,s.steps.length===3?"封印は解けた。門へ向かおう。":"まず継ぎ手の石碑を調べよう。");
  else {try{p.spawnParticle(N+"opening_glint",{x:m.x+.5,y:m.y+1,z:m.z+.5})}catch{};say(p,names[m.id]+"が応えた "+out.state.steps.length+"/3"+(out.code==="solved"?"。門の封印が解けた！":"。"))}
  return true;
 }catch{say(p,"試練の状態を確認できない。");return true}
}
export function trialSummary(p){
 const s=personal(p),l=readTrial(world),win=l?.cleared.find(x=>x.who===principal(p));if(win)return "あなたは地図継ぎ。初めての試練を克服し、証を得ました。\n消された土地の理由を見つけ、自分の地図に記録しよう。";
 if(s===undefined||!l)return "試練の記録を確認できません。";
 const m=l.encounter?.members.find(x=>x.who===principal(p));return "あなたは地図継ぎを目指す旅人。空白を残した地図の真相を確かめよう。\n"+(m?"守り手に挑戦中：自分の攻撃 "+m.player+"、相棒の攻撃 "+m.summon+"。両方で貢献して勝つ。":!s?.clue?"南の継ぎ手の石碑へ（荷運び拠点の南側）。":s.steps.length<3?"碑の謎 "+s.steps.length+"/3。相棒と一緒に解こう。":"封印解除済み。相棒を召喚したまま試練の門へ。")
}
export function trialCue(p){
 if(!playable(p))return null;const s=personal(p);if(!s||available(p))return null;
 for(const m of MARKS){if(distance(p.location,center(m))<4&&typeAt(d(),m)===m.type&&near(p,m))return names[m.id]+"：タップで調べる"}
 const l=readTrial(world),member=l?.encounter?.members.find(x=>x.who===principal(p));if(member&&inside(p.location))return "試練：自分 "+member.player+" / 相棒 "+member.summon+" 回の攻撃";
 if(!s.clue&&distance(p.location,center(MARKS[0]))<23)return "南の継ぎ手の石碑へ | 旅の手帳で試練";
 return null;
}
export function trialAttack(p,e){
 try{const l=readTrial(world),g=loadedGuardian(d(),l);if(!g||g.id!==e.id||distance(p.location,g.location)>3||!canSee(d(),p.location,g.location)||!trialSource(world,d(),l,p))return false;
 const id=p.id,now=system.currentTick;if((tapAt.get(id)??0)>now)return true;tapAt.set(id,now+24);
 return g.applyDamage(2,{cause:"entityAttack",damagingEntity:p});
 }catch{return false}
}
// The existing mobile battle menu also addresses a trial guardian, without a hidden command.
export function trialCombatRequest(p){try{const l=readTrial(world),g=loadedGuardian(d(),l);if(!l?.encounter?.members.some(m=>m.who===principal(p)))return false;if(!g||!trialAttack(p,g))say(p,"相棒と一緒に、守り手が見える3m以内へ。");return true}catch{return true}}
const tapAt=new Map();
function beforeHurt(ev){
 if(ev.hurtEntity?.typeId!==GUARDIAN)return;
 const l=readTrial(world),g=ev.hurtEntity,a=trialSource(world,d(),l,ev.damageSource?.damagingEntity);if(!isTrialGuardian(g,l)||d().getEntities({type:GUARDIAN}).length>1||!a||(a.kind==="summon"&&a.m.player===0)||distance(ev.damageSource.damagingEntity.location,g.location)>3.5||!canSee(d(),ev.damageSource.damagingEntity.location,g.location)){ev.cancel=true;return}
}
function afterHurt(ev){
 if(ev.hurtEntity?.typeId!==GUARDIAN||!(ev.damage>0))return;
 try{const l=readTrial(world),g=ev.hurtEntity;if(!isTrialGuardian(g,l))return;const a=trialSource(world,d(),l,ev.damageSource?.damagingEntity);if(a){const next=strike(l,a.m.who,a.m.cid,a.kind,Date.now());if(next&&saveTrial(world,next)&&a.kind==="player"&&a.m.player===0)say(a.p,"鎧が緩んだ！ 相棒が攻撃に加わる。")}}catch{}
}
function death(ev){
 if(ev.deadEntity?.typeId!==GUARDIAN)return;
 try{const l=readTrial(world),tags=ev.deadEntity.getTags();if(!l?.encounter||!tags.includes(guardianTag(l.gen)))return;const next=victory(l,l.gen);if(!next||!saveTrial(world,next))return;combatState=null;
 for(const p of world.getAllPlayers().filter(playable)){const r=next.cleared.find(x=>x.who===principal(p)&&x.gen===l.gen);if(r){say(p,"試練を克服！ 地図継ぎの証を手帳に記録した。自分の地図を作る旅が始まる。");reward(p,r)}else if(l.encounter.members.some(x=>x.who===principal(p)))say(p,"守り手は倒れた。次は自分と相棒の両方で攻撃を当てよう。門から再挑戦できる。")}
 console.log("[lanternmap] trial defeated "+l.gen+" proofs "+next.cleared.filter(x=>x.gen===l.gen).length);
 }catch{console.warn("[lanternmap] trial death proof unconfirmed")}
}
function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function face(e,p){const a=e.location;e.setRotation({x:0,y:Math.atan2(a.x-p.x,p.z-a.z)*180/Math.PI})}
let absentAt=0;
function combat(){
 const l=readTrial(world),enc=l?.encounter;publishBattle("trial",[]);if(!enc){absentAt=0;return}
 const here=world.getAllPlayers().some(q=>playable(q)&&inside(q.location)&&enc.members.some(m=>m.who===principal(q)));
 if(enc.phase==="retiring"){
  if(!arenaLoaded()||here)return;
  const all=d().getEntities({type:GUARDIAN}),g=loadedGuardian(d(),l);if(all.length>1||all.length===1&&!g)return;
  if(g)g.remove();if(d().getEntities({type:GUARDIAN}).length===0&&saveTrial(world,{...l,encounter:null})){absentAt=0;console.log("[lanternmap] trial abandoned safely")}
  return;
 }
 if(!here){if(!absentAt)absentAt=Date.now();if(Date.now()-absentAt>=120000&&arenaLoaded()){const all=d().getEntities({type:GUARDIAN});if(all.length===0||all.length===1&&loadedGuardian(d(),l))saveTrial(world,{...l,encounter:{...enc,phase:"retiring"}})}}else absentAt=0;
 const g=loadedGuardian(d(),l);if(!g)return;
 if(enc.phase==="pending"){saveTrial(world,{...l,encounter:{...enc,phase:"active"}});return}
 const participants=world.getAllPlayers().filter(q=>playable(q)&&inside(q.location)&&enc.members.some(m=>m.who===principal(q)));
 const p=participants.sort((a,b)=>distance(a.location,g.location)-distance(b.location,g.location))[0];
 if(!p){brake(g);combatState=null;return}
 const now=system.currentTick,a=g.location,b=p.location,dist=distance(a,b);
 if(!combatState||combatState.gen!==l.gen)combatState={gen:l.gen,wind:null,cool:now+15};
 const s=combatState;publishBattle("trial",participants.map(player=>({player,key:String(l.gen),entities:[g],warning:s.wind?.id===player.id?"後ろへ退避！":""})));face(g,b);
 if(s.wind){if(now<s.wind.due){brake(g);return}const target=world.getAllPlayers().find(q=>q.id===s.wind.id&&playable(q)&&inside(q.location));if(target&&distance(a,target.location)<2.5&&canSee(d(),a,target.location))target.applyDamage(3,{cause:"entityAttack",damagingEntity:g});s.wind=null;s.cool=now+60;return}
 if(dist<=2.2&&canSee(d(),a,b)){brake(g);if(now>=s.cool){s.wind={id:p.id,due:now+20};try{g.setProperty(N+"alert",true);d().spawnParticle(N+"opening_glint",{x:a.x,y:a.y+1.5,z:a.z})}catch{} }return}
 try{g.setProperty(N+"alert",false)}catch{}
 const dx=b.x-a.x,dz=b.z-a.z,h=Math.hypot(dx,dz);if(h<.1)return;
 const candidate={x:a.x+dx/h*.75,y:a.y,z:a.z+dz/h*.75};
 if(!safeTrialGround(d(),candidate)){brake(g);return}
 const v=g.getVelocity(),speed=.23;g.applyImpulse({x:dx/h*speed-v.x,y:0,z:dz/h*speed-v.z});
}
system.runInterval(()=>{if(!ready())return;try{const players=world.getAllPlayers().filter(playable);for(const p of players)intro(p);if(players.some(p=>distance(p.location,center(MARKS[0]))<34)){const result=setup();if(result!==health){health=result;console.log("[lanternmap] trial fixtures "+result)}}}catch{}},60);
system.runInterval(()=>{if(ready())try{combat()}catch{}},4);
try{world.beforeEvents.entityHurt.subscribe(beforeHurt);world.afterEvents.entityHurt.subscribe(afterHurt);world.afterEvents.entityDie.subscribe(death);console.log("[lanternmap] trial combat registered")}catch{console.warn("[lanternmap] trial combat unavailable")}
