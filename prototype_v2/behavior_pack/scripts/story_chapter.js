import {oldSettlementWitness,OLD_SETTLEMENT_WITNESS_KEY} from './old_settlement_rules.js';
import {WATERWORK_WITNESS_KEY,waterworkWitness} from './towa_waterwork_rules.js';
import {inquiryFacts} from './family_inquiry_rules.js';
import {familyFact} from './family_clue_rules.js';
import {stationReport,stationReported} from './opening_station_rules.js';
import {sendReadable} from './display_ja.js';
// Authored story facts are revealed by physical evidence, never by an arbitrary chat completion.
// Every change is additive, in one independent world dynamic property. This file never places,
// destroys, gives or consumes blocks/items, teleports entities or changes existing save state.
import {LAYOUT} from "./layout.js";
import {typeAt,clearAt,canSee} from "./navigation.js";
import {validMachine} from "./machine_rules.js";
import {letterRead} from "./letter_rule.js";

export const STORY_KEY="lanternmap:story.chapter1.v1";
const INIT="lanternmap:initialized_v2";
const MAX_ACCOUNTS=48, MAX_RECORD_BYTES=24000;
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const P=(x,y,z)=>({x,y,z});
const MARKERS=Object.freeze([
 {id:"label",title:"荷運び拠点の荷台",anchor:P(16.5,71,14.5),proof:[[P(16,71,16),"lanternmap:beam"],[P(17,71,16),"lanternmap:beam"],[P(16,72,16),"lanternmap:lamp"]]},
 {id:"overlook",title:"谷の展望所",anchor:LAYOUT.sites.overlook,proof:[[P(28,71,-8),"lanternmap:metal"]]},
 {id:"cargo",title:"旧荷車路",anchor:P(6.5,71,-18.5),proof:[[P(6,71,-20),"lanternmap:metal"],[P(6,71,-22),"lanternmap:metal"]]},
 {id:"ridge",title:"南の尾根道",anchor:LAYOUT.sites.ridgeTrail,proof:[[P(42,70,27),"lanternmap:path"],[P(40,71,24),"lanternmap:stone"]]},
 {id:"bridge",title:"旧橋の西端",anchor:LAYOUT.sites.brokenBridge,proof:[[P(35,70,0),"lanternmap:path"]]},
 {id:"east",title:"旧宿場の灯塔",anchor:LAYOUT.sites.lightView,proof:[[P(92,81,-15),"lanternmap:lamp"]]},
]);
export {MARKERS};
// A three-cell candidate off the road, not a building or a claim of ownership. No block edits.
export const PROJECT=Object.freeze({id:"towa_cargo_pad",title:"荷さばき台の計画",center:P(22.5,71,-13.5),
 cells:[P(21,71,-14),P(22,71,-14),P(23,71,-14)],required:{fitting:2,parcel:1},
 purpose:"旧宿場への少量輸送を試す。街道の全面公開はまだ行わない。"});
const ROLES=Object.freeze({nagi:"ナギ",oru:"オル",mitsu:"ミツ",yuno:"ユノ"});
const WEST=["nagi","oru","mitsu"],OBS=MARKERS.map(x=>x.id).concat("creature");
const LINES=Object.freeze({
 nagi:"ナギ：谷の旧宿場から引っ越してきたの。父が突然いなくなったの。町の人は、そんな人はいなかったと言う。昨日は思い出せた顔も、今朝はぼんやりしているの。向こうに人がいるなら、消息を確かめてほしい。",
 oru:"オル：橋の事故で仲間を失った。荷車を渡すにはまず安全を確かめないと。南の尾根を使った荷運びの記録があったはずだ。",
 mitsu:"ミツ：橋の補修材は工房にある。安全な道なら、荷台や道具を使う方法もあるよ。戻ったら、何を見たか聞かせて。",
 yuno:"ユノ：私たちはここで暮らしている。昔、旧道を広げたことで事故と争いが起きた。自分たちの暮らしを守るため、地図から外してもらったんだ。必要な荷物の行き来は続けたい。でも、地図だけでなく、人の記憶が薄れていくのは私たちが望んだことじゃない。",
});
const plain=x=>x&&typeof x==="object"&&!Array.isArray(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
function utf8Bytes(text){let n=0;for(const c of text){const cp=c.codePointAt(0);n+=cp<=0x7f?1:cp<=0x7ff?2:cp<=0xffff?3:4}return n}
const list=(v,allowed)=>Array.isArray(v)&&v.length<=allowed.length&&new Set(v).size===v.length&&v.every(x=>allowed.includes(x));
const add=(a,x)=>{if(!a.includes(x)){a.push(x);return true}return false};
const near=(a,b,r)=>a&&b&&[a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite)&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
function principal(p){
 const n=p?.name;if(typeof n!=="string"||n.length<1||n.length>128||/[\u0000-\u001f]/.test(n))throw Error("invalid player identity");
 return n.normalize("NFC").toLowerCase();
}
export function initialStory(){return {version:1,revision:0,label:null,firstReport:null,knownLabel:[],knownReport:[],project:null,players:[]}}
function validProject(p){
 return p===null||plain(p)&&p.id===PROJECT.id&&["proposed","ready"].includes(p.status)&&integer(p.at)&&
  (p.status==="ready"?integer(p.checkedAt)&&p.checkedAt>=p.at:p.checkedAt===null);
}
export function readStory(raw){
 if(raw===undefined)return initialStory();
 if(typeof raw!=="string"||utf8Bytes(raw)>MAX_RECORD_BYTES)throw Error("invalid story record");
 const s=JSON.parse(raw);
 if(!plain(s)||s.version!==1||!integer(s.revision)||!(s.label===null||plain(s.label)&&integer(s.label.day)&&s.label.day>0&&integer(s.label.at)&&s.label.day===Math.floor(s.label.at/24000)+1)||
    !(s.firstReport===null||integer(s.firstReport))||!list(s.knownLabel,WEST)||!list(s.knownReport,WEST)||
    !validProject(s.project)||!Array.isArray(s.players)||s.players.length>MAX_ACCOUNTS)throw Error("invalid story state");
 const seen=new Set();
 for(const r of s.players){
  if(!plain(r)||typeof r.principal!=="string"||!r.principal||r.principal.length>128||r.principal!==r.principal.normalize("NFC").toLowerCase()||
    seen.has(r.principal)||!list(r.observed,OBS)||!list(r.heard,Object.keys(ROLES))||typeof r.reported!=="boolean"||
    (r.reported&&(!r.observed.includes("label")||!r.observed.includes("east")||!r.heard.includes("yuno"))))throw Error("invalid personal record");
  seen.add(r.principal);
 }
 if((s.label===null&&(s.knownLabel.length||s.players.some(r=>r.observed.includes("label"))))||
   (s.firstReport===null&&(s.knownReport.length||s.project!==null||s.players.some(r=>r.reported)))||
   (s.firstReport!==null&&(!s.label||!s.knownReport.length||!s.players.some(r=>r.reported)))||
   (s.project!==null&&(!s.knownReport.includes("mitsu")||s.project.at<s.firstReport)))throw Error("inconsistent story state");
 return s;
}
function record(s,who,create=false){
 let r=s.players.find(x=>x.principal===who);
 if(!r&&create){if(s.players.length>=MAX_ACCOUNTS)throw Error("story account limit");r={principal:who,observed:[],heard:[],reported:false};s.players.push(r)}
 return r??{principal:who,observed:[],heard:[],reported:false};
}
function save(world,s){
 s.revision++;
 const raw=JSON.stringify(s);if(utf8Bytes(raw)>MAX_RECORD_BYTES)throw Error("story record too large");
 // Verify before claiming a reward or discovery. No async gap between read/transition/commit.
 readStory(raw);world.setDynamicProperty(STORY_KEY,raw);
 if(world.getDynamicProperty(STORY_KEY)!==raw)throw Error("story write uncertain");
}
const active=world=>world.getDynamicProperty(INIT)===true;
const overworld=d=>["overworld","minecraft:overworld"].includes(d?.id);
function send(p,text){try{sendReadable(p,"[メモリア] "+text)}catch{}}
function absolute(world){const t=world.getAbsoluteTime();if(!integer(t))throw Error("world time unavailable");return t}
export function checkedMarker(dim,m){
 return clearAt(dim,m.anchor)&&m.proof.every(([p,type])=>typeAt(dim,p)===type);
}
function nearbyMarker(p){
 const dim=p.dimension;
 return MARKERS.filter(m=>near(p.location,m.anchor,3.5)&&checkedMarker(dim,m)&&canSee(dim,p.location,m.anchor))
  .sort((a,b)=>Math.hypot(p.location.x-a.anchor.x,p.location.z-a.anchor.z)-Math.hypot(p.location.x-b.anchor.x,p.location.z-b.anchor.z))[0]??null;
}
function nearbyResident(p,role){
 try{
  const es=p.dimension.getEntities({type:"lanternmap:resident"}).filter(e=>e.getTags().includes("lanternmap:npc."+role));
  if(es.length!==1)return null;const e=es[0];
  return near(p.location,e.location,5)&&canSee(p.dimension,p.location,e.location)&&e.getProperty("lanternmap:lying")===false?e:null;
 }catch{return null}
}
function nearbyCreature(p){
 try{return p.dimension.getEntities({type:"lanternmap:kokuashi",location:p.location,maxDistance:12}).find(e=>
  near(p.location,e.location,12)&&!near(p.location,e.location,3.5)&&canSee(p.dimension,p.location,e.location)
 )??null}catch{return null}
}
function verifiedCycle(world,id){
 try{const s=JSON.parse(world.getDynamicProperty("lanternmap:machine."+id));return validMachine(s)&&s.cycle>0&&s.to===null?s.cycle:0}catch{return 0}
}
function bridgeOpen(dim){
 // Explicit inspection only: same physical lane/end checks as gameplay.js, without mutating history.
 for(const z of [-.5,.5,1.5]){
  let ok=true;for(let x=35.5;x<=50.5;x++)if(!clearAt(dim,{x,y:71,z})){ok=false;break}
  if(!ok)continue;for(let x=24.5;x<=35.5;x++)if(!clearAt(dim,{x,y:71,z:.5})){ok=false;break}
  if(!ok)continue;for(let x=50.5;x<=78.5;x++)if(!clearAt(dim,{x,y:71,z:.5})){ok=false;break}
  if(ok)return true
 }return false
}
const reportsPossible=r=>r.observed.includes("label")&&r.observed.includes("east")&&r.heard.includes("yuno");
export function storyMissionEligible(world,player){
 try{return active(world)&&record(readStory(world.getDynamicProperty(STORY_KEY)),principal(player)).reported}catch{return false}
}
function nextStep(s,r){
 if(r.reported)return "帰還報告済み。工房のミツに報告を共有し、物語:計画 で荷さばき台の調査状況を確認できる。";
 if(!r.observed.includes("label"))return "中央通りの南側、オルの荷運び拠点へ。荷台の白い荷札（または灯）をタップ。";
 if(!r.heard.some(id=>WEST.includes(id)))return "ナギ、オル、ミツの近くで「物語:ナギ」「物語:オル」「物語:ミツ」。話を聞かず探索してもよい。";
 if(!r.observed.includes("east")||!r.heard.includes("yuno"))return "谷の向こうの灯塔へ。橋の補修、南の尾根、谷の迂回を自由に選び、灯塔の青い調査札をタップし、ユノに話を聞こう。";
 return "トワへ帰り、西側の住民の近くで「物語:報告」。ミツに報告すれば開拓計画に進む。";
}
export function storyChatCommand(message){
 const m=String(message??"").trim().replace("：",":");
 if(m==="物語"||m==="物語:手帳")return "journal";
 if(m==="物語:調べる")return "inspect";
 if(m==="物語:報告")return "report";
 if(m==="物語:計画")return "project";
 for(const [id,n] of Object.entries(ROLES))if(m==="物語:"+n)return "witness:"+id;
 return null;
}
function inspectText(world,m,s,dim){
 switch(m.id){
  case "label":return `荷台の古い荷札に、第${s.label.day}日付の「旧宿場」の文字。無人のはずなのに……。荷物が実際に到着したのかは、まだわからない。近くの住民に「手がかり」と話しかけてみよう。`;
  case "overlook":return "向こう岸の灯塔へ目を向ける。橋が途切れていても、谷の南には遠回りできそうな尾根がある。";
  case "cargo":return verifiedCycle(world,"cargo")?"荷運び機は作動記録を残している。保守札に、橋を使えない日は南の尾根を使ったと記されている。":"荷運び機のそばに古い保守札。橋が使えない日は南の尾根へ。装置を作動させれば機械の動作も確かめられる。";
  case "ridge":return "岩尾根に街道の石標が残っている。南の道を辿れば橋のない経路で向こう側を調べられる。";
  case "bridge":return bridgeOpen(dim)?"今、旧橋の連続した足場と両岸への接続を確かめた。":"旧橋に連続した足場をまだ確認できない。資材で直すか別の道を探そう。";
  case "east":return verifiedCycle(world,"pump")?"灯塔の保守記録と油汲上げ機の実際の作動記録を確認した。現地に残った人の事情はユノに聞こう。":"灯塔の照明部と保守札を確認した。ここは地図から消えた宿場の灯塔だ。現地の暮らしについてユノに聞こう。";
 }
}
function recordMarker(world,s,who,m,dim){
 let changed=false;const r=record(s,who,true);
 if(m.id==="label"&&!s.label){const t=absolute(world);s.label={day:Math.floor(t/24000)+1,at:t};changed=true}
 changed=add(r.observed,m.id)||changed;
 return {changed,text:inspectText(world,m,s,dim)};
}
// Exact target, live evidence and per-player persistence; not a chat command.
export function inspectStoryMarker(world,player,id){
 try{
  if(!active(world)||!overworld(player.dimension))return false;
  const m=MARKERS.find(x=>x.id===id),d=player.dimension;
  if(!m||!near(player.location,m.anchor,3.5)||!checkedMarker(d,m)||!canSee(d,player.location,m.anchor))return false;
  const s=readStory(world.getDynamicProperty(STORY_KEY)),who=principal(player),{changed,text}=recordMarker(world,s,who,m,d);
  if(changed)save(world,s);
  send(player,text);return true;
 }catch{send(player,"調査記録を確定できなかった。保存状況を確認しよう。");return false}
}
function projectText(s,world,dim){
 if(s.firstReport===null)return "旧宿場の調査を報告した後に開拓を検討する。";
 if(!s.knownReport.includes("mitsu"))return "まだミツに報告が届いていない。工房のミツの近くで「物語:報告」。";
 const check=projectSafety(world,dim);
 return "荷さばき台の計画： "+(s.project?.status==="ready"?"計画地・在庫・空きの確認記録あり。":"計画提案済み、施工前調査中。")+
   " 現在の調査："+check.reason+"。資材はまだ消費・確保していない。施工、建物の完成、輸送開始ではない。";
}
// The only input accepted from chat is a fixed command; player identity and all evidence
// come from the server's live entity/dimension and actual dynamic properties.
export function handleStoryChat(world,player,message,preferredRole=null){
 const cmd=storyChatCommand(message);if(!cmd)return false;
 try{
  if(!active(world)||!overworld(player.dimension)){send(player,"トワのワールド内で利用できる。");return true}
  const who=principal(player),s=readStory(world.getDynamicProperty(STORY_KEY)),seen=record(s,who),dim=player.dimension;
  if(cmd==="journal"){
   const obs=seen.observed.map(id=>MARKERS.find(m=>m.id===id)?.title??"刻脚の観察").join("、")||"なし";
   send(player,"発見："+obs+"。証言："+(seen.heard.map(x=>ROLES[x]).join("、")||"なし")+"。"+(seen.reported?"本人の帰還報告済み。":s.firstReport!==null?"他の旅人による帰還報告が世界に残っている。本人の発見は別に記録する。":"世界の帰還報告はまだない。")+" 次："+nextStep(s,seen));
   return true;
  }
  if(cmd==="project"){send(player,projectText(s,world,dim));return true}
  let changed=false,text="";
  if(cmd==="inspect"){
   const m=nearbyMarker(player);
   if(m){
    ({changed,text}=recordMarker(world,s,who,m,dim));
   }else if(nearbyCreature(player)){
    const r=record(s,who,true);changed=add(r.observed,"creature");
    text="刻脚を離れた場所から観察した。近づきすぎると警戒する。追い詰めるより距離を取り、南の尾根や別の道を選べる。";
   }else{send(player,"近くに確かめられる手掛かりがない。荷台や灯塔のそば、または刻脚から安全な距離に立とう。");return true}
  }else if(cmd.startsWith("witness:")){
   const role=cmd.slice(8);
   if(!nearbyResident(player,role)){send(player,ROLES[role]+"の近くで、起きている時に話を聞こう。");return true}
   const r=record(s,who,true);changed=add(r.heard,role);
   if(WEST.includes(role)&&r.observed.includes("label"))changed=add(s.knownLabel,role)||changed;
   text=LINES[role];
   if(role==="nagi"){
    try{const letter=letterRead(world.getDynamicProperty("lanternmap:letter"));if(letter.status==="delivered")text+=" 祖母への手紙はすでに別の記録で届いている。";
      else text+=" 手紙の依頼は通常の会話メニューでも受けられる。"}catch{}
   }
  }else if(cmd==="report"){
   const roles=["mitsu","oru","nagi"],role=preferredRole?(roles.includes(preferredRole)&&nearbyResident(player,preferredRole)?preferredRole:null):roles.find(id=>nearbyResident(player,id));
   if(!role){send(player,"西側のミツ・オル・ナギのいずれかの近くで報告しよう。");return true}
   if(!reportsPossible(seen)){send(player,"自分で荷札を調べ、対岸の灯塔を確認し、ユノの事情を聞いてから報告しよう。");return true}
   const r=record(s,who,true);
   if(!r.reported){r.reported=true;changed=true}
   if(s.firstReport===null){s.firstReport=Math.max(s.label.at,absolute(world));changed=true}
   changed=add(s.knownReport,role)||changed;
   if(role==="mitsu"&&!s.project){s.project={id:PROJECT.id,status:"proposed",at:Math.max(s.firstReport,absolute(world)),checkedAt:null};changed=true}
   text=ROLES[role]+"へ、旧宿場で人の記憶まで薄れ始めていることを報告した。住民の記録に残った。 地上にも同じ異変が起きているかもしれない。北の浜から地上への航路を探そう。"+
    (role==="mitsu"?" ミツは全面開通ではなく、少量の物資を運ぶ荷さばき台を検討する。":" 工房のミツにも伝えると、小規模な開拓を検討できる。");
  }
  if(changed)save(world,s);
  if(cmd==='witness:nagi'&&stationReport(world,player.name,nearbyResident(player,'nagi')))text='ナギ：この荷札……父が使っていた印だ。父は突然姿を消した。探してくれる？ 古い荷運び場にも父の手がかりが残っているかもしれない。 ひとりで歩くと危ない。相棒を仲間にしてから出発しよう。';
  send(player,text);
  return true;
 }catch{send(player,"物語の記録を確定できなかった。保存状況を確認してから再度試そう。");return true}
}
function stock(world,role,kind){
 try{const s=JSON.parse(world.getDynamicProperty("lanternmap:brain."+role)),n=s.stock[kind];return s.id===role&&integer(n)?n:null}catch{return null}
}
export function projectSafety(world,dim){
 try{
  for(const p of PROJECT.cells){
   if(typeAt(dim,{...p,y:p.y-1})!=="lanternmap:ground"||!AIR.has(typeAt(dim,p))||!AIR.has(typeAt(dim,{...p,y:p.y+1})))
    return {ok:false,reason:"未読込、改変済み、または建築物のある用地"};
  }
  if(dim.getEntities({location:PROJECT.center,maxDistance:3}).length||world.getAllPlayers().some(p=>p.dimension.id===dim.id&&near(p.location,PROJECT.center,3)))
   return {ok:false,reason:"用地の近くに人または生物がいる"};
  const fitting=stock(world,"mitsu","fitting"),parcel=stock(world,"oru","parcel");
  if(fitting===null||parcel===null)return {ok:false,reason:"ミツまたはオルの在庫記録未確認"};
  if(fitting<PROJECT.required.fitting||parcel<PROJECT.required.parcel)return {ok:false,reason:`在庫不足（金具 ${fitting}/2、荷 ${parcel}/1）`};
  return {ok:true,reason:`空地と現時点の在庫を確認（金具 ${fitting}/2、荷 ${parcel}/1）`};
 }catch{return {ok:false,reason:"用地の検査未完了"}}
}
const nextProjectCheck=new WeakMap(); // process-local throttle only; persistent record is source of truth
export function tickStory(world,dim,now=Date.now()){
 try{
  if(!active(world)||!overworld(dim)||now<(nextProjectCheck.get(world)??0))return;
  nextProjectCheck.set(world,now+10000);
  const s=readStory(world.getDynamicProperty(STORY_KEY));
  if(s.project?.status!=="proposed")return;
  const proposers=dim.getEntities({type:"lanternmap:resident"}).filter(e=>e.getTags().includes("lanternmap:npc.mitsu"));
  if(proposers.length!==1)return;const proposer=proposers[0];
  if(!near(proposer.location,LAYOUT.sites.workshop,24)||proposer.getProperty("lanternmap:lying")!==false||!projectSafety(world,dim).ok)return;
  // No blocks are reserved/overwritten and no stock is debited. "ready" is an inspected
  // planning record only; any later construction must revalidate occupancy, ownership and materials.
  s.project={...s.project,status:"ready",checkedAt:Math.max(s.project.at,absolute(world))};
  save(world,s);
  for(const p of world.getAllPlayers())if(p.dimension.id===dim.id&&near(p.location,proposer.location,18))
   send(p,"ミツの計画：荷さばき台の現地と在庫を確認できた。次は施工計画。まだ建設は始まっていない。");
 }catch{/* fail closed, no reset, no repeated mutation */}
}
export function storyFactsFor(world,e){
 try{
  const s=readStory(world.getDynamicProperty(STORY_KEY));const id=Object.keys(ROLES).find(k=>e.getTags().includes("lanternmap:npc."+k));
  if(!id)return [];
  const out=[...inquiryFacts(world,id)];
  // Authored personal testimony, not a claim that another player observed or solved it.
  if(id==='nagi'&&familyFact(world))out.push(familyFact(world));
   if(id==='nagi')out.push({id:'story2-nagi-memory',site:'home',text:'ナギ本人は、突然姿を消した父を探している。周囲の人から「そんな人はいなかった」と言われ、自分も父の顔を忘れ始めている。父の行方と異変の原因は未確認。祖母への手紙は別の出来事。'});
  if(id==='nagi'&&waterworkWitness(world.getDynamicProperty(WATERWORK_WITNESS_KEY)))out.push({id:'towa-waterwork-witness',site:'home',text:'地下水路で実際に装置を止めた旅人から、誰かが名前を消す装置へ力を送っていた記録を受け取った。父の消失も事故ではないかもしれないと考えるが、犯人も父の行方も未確認。'});
   if(id==='nagi'&&stationReported(world))out.push({id:'story2-faded-tag',site:'arrival',text:'旅人が配達台の灯をつけ、かすれた荷札の裏に残ったナギの名前を報告した。ナギは父の印だと気づいたが、父の行方と犯人はまだ確認できていない。'});
  if(id==='yuno'&&oldSettlementWitness(world.getDynamicProperty(OLD_SETTLEMENT_WITNESS_KEY)))out.push({id:'old-settlement-duty-book',site:'oldSettlement',text:'旅人から、旧宿場の家に残った名前の消えた作業日誌を見せてもらった。印は谷の集水場の作業員のものと認めた。最後の仕事は集水場だが、本人の行方・消失の原因は未確認。'});
   if(id==='yuno')out.push({id:'story2-yuno-memory',site:'oldSettlement',text:'ユノ本人は、旧道を地図から外したことと、今の不可解な記憶の消失は別の出来事だと考えている。記憶消失の原因・犯人は知らない。'});
  if(s.label&&s.knownLabel.includes(id))out.push({id:"story1-label",site:"dispatch",text:`旅人が第${s.label.day}日付の旧宿場の荷札を調べて話を聞いた。荷物が実際に配送されたとは確認していない。`});
  if(s.knownReport.includes(id))out.push({id:"story1-report",site:"oldSettlement",text:"旅人が旧宿場の灯塔とユノの証言を確かめ、旧宿場には住民が暮らすこと、道の拡張と事故を経て地図から外したことを報告した。"});
  if(id==="mitsu"&&s.project){out.push({id:"story1-proposal",site:"workshopYard",text:"ミツは少量輸送のための荷さばき台を提案した。街道の全面公開はまだ行わない。"});
   if(s.project.status==="ready")out.push({id:"story1-plan-checked",site:"workshopYard",text:"荷さばき台の候補地と在庫を照合した記録がある。資材の確保・消費や施工・完成はまだ行っていない。"});}
  return out;
 }catch{return []}
}
// Low-frequency read-only hint, safe to use alongside the existing local resident indicator.
export function storyNearbyHint(world,p){
 try{if(!active(world)||!overworld(p.dimension))return null;
  const r=record(readStory(world.getDynamicProperty(STORY_KEY)),principal(p));
  const m=nearbyMarker(p);if(m&&!r.observed.includes(m.id))return m.title+" | 調査札を探す・手帳でも調査可能";
  if(!r.observed.includes("label")&&near(p.location,LAYOUT.arrival,17))return "物語：荷置き場に未確認の荷札。旅の手帳 > 物語・目標";
  if(r.reported&&near(p.location,PROJECT.center,4))return "荷さばき台の計画候補 | 手帳 > 物語 > 開拓計画";
  return null;
 }catch{return null}
}
