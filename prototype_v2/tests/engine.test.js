import test from "node:test";
import assert from "node:assert/strict";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
import {createState,loadState,updateNeeds,record,receiveMessage,validateDecision,beginDecision,setPhase,finishWork,finishEating,finishConversation,sleepInvariant,sleepFinish,wake,isNight,makeSnapshot} from "../behavior_pack/scripts/engine.js";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";
import {pathBetween,planRoute,clearAt,clearLine} from "../behavior_pack/scripts/navigation.js";
const P=PROFILES[1],t=6000;
const view=(over={})=>({tod:6000,time:t,wallTime:1000,sites:{home:{x:0,y:70,z:0}},actors:[{id:"player:a",name:"A",type:"player"},{id:"nagi",name:"ナギ",type:"resident"}],...over});
const decision=(action,target=null,text="")=>({action,target,reason:"テストの意図",text});
function begin(s,action,target,text,v=view()){const r=beginDecision(s,{id:"request-"+s.revision,revision:s.revision,expires:2000},decision(action,target,text),v,t);assert.equal(r.ok,true,r.error);return r}
test("欲求を丸めず更新、旧版の疲労・社交の停止を防ぐ",()=>{const s=createState(P,t);for(let i=1;i<=30;i++)updateNeeds(s,t+i*200);assert.ok(s.needs.fatigue>.18);assert.ok(s.needs.social>.45);assert.ok(s.needs.hunger>.30)});
test("古いAI判断と期限切れを拒否、他人の会話を混ぜない",()=>{const s=createState(P,t),req={id:"x",revision:0,expires:2000};receiveMessage(s,{id:"m1",from:"player:a",text:"頼みたいことがある"},t);
 assert.equal(beginDecision(s,req,decision("work"),view(),t).error,"stale decision");
 assert.equal(beginDecision(s,{...req,revision:s.revision,expires:500},decision("wait"),view(),t).error,"expired decision");
 assert.equal(validateDecision(decision("reply","player:b","返事"),view(),s).ok,false);assert.equal(validateDecision(decision("reply","nagi","返事"),view(),s).ok,false);
});
test("同じメッセージを再処理しない、異なる住民とプレイヤーの記憶を分ける",()=>{const a=createState(P,t),b=createState(PROFILES[0],t);assert.equal(receiveMessage(a,{id:"msg",from:"player:a",text:"橋を見た"},t),true);assert.equal(receiveMessage(a,{id:"msg",from:"player:a",text:"橋を見た"},t),false);assert.equal(b.inbox.length,0);assert.equal(a.history.length,1)});
test("AI自発的な会話は相手の実在と届いた結果を要求",()=>{const s=createState(P,t);begin(s,"approach_talk","player:a","話したい");assert.equal(finishConversation(s,"player:a",t,false),false);assert.equal(s.action.kind,"approach_talk");assert.equal(finishConversation(s,"player:a",t,true),true);assert.equal(s.action,null);assert.equal(validateDecision(decision("approach_talk","player:a","また話したい"),view(),s).ok,false)});
test("NPCへの返事は宛先が一致する未読を必要とする",()=>{let s=createState(P,t);receiveMessage(s,{id:"m1",from:"nagi",text:"手伝って"},t);receiveMessage(s,{id:"m2",from:"player:a",text:"こんにちは"},t);begin(s,"reply","nagi","あとで行く");assert.equal(finishConversation(s,"nagi",t,true),true);assert.deepEqual(s.inbox.map(m=>m.from),["player:a"]);});
test("仕事は現地確認後一度だけ材料を消費・成果を追加",()=>{let s=createState(P,t);begin(s,"work");setPhase(s,"acting",t);assert.equal(finishWork(s,P,t,false),false);assert.equal(s.stock.supply,5);assert.equal(finishWork(s,P,t,true),true);assert.equal(s.stock.supply,4);assert.equal(s.stock.fitting,1);assert.equal(finishWork(s,P,t,true),false);assert.equal(s.stock.fitting,1)});
test("食事も在庫と到達の検証後に一度だけ行う",()=>{let s=createState(P,t);begin(s,"eat");assert.equal(finishEating(s,t,false),false);assert.equal(s.stock.meal,3);assert.equal(finishEating(s,t,true),true);assert.equal(s.stock.meal,2);assert.equal(finishEating(s,t,true),false)});
test("昼間の寝落ち、未読込、再接続・再起動残留姿勢を排除",()=>{const s=createState(P,t);assert.equal(validateDecision(decision("sleep"),view(),s).ok,false);begin(s,"sleep",null,null,view({tod:14000}));assert.equal(sleepFinish(s,t,false),false);assert.notEqual(s.action.phase,"sleeping");assert.equal(sleepFinish(s,t,true),true);const persisted=loadState(JSON.stringify(s),P,t);
 assert.equal(sleepInvariant({recordedSleeping:true,night:true,bedPresent:true,onBed:true,lying:false}),"restore_pose");
 assert.equal(sleepInvariant({recordedSleeping:true,night:false,bedPresent:true,onBed:true,lying:true}),"clear_pose");
 assert.equal(sleepInvariant({recordedSleeping:false,night:false,bedPresent:false,onBed:false,lying:true}),"clear_pose");
 assert.equal(sleepInvariant({recordedSleeping:true,night:true,bedPresent:false,onBed:false,lying:false}),"wake");
 wake(persisted,t,"朝");assert.equal(persisted.action,null);assert.equal(validateDecision(decision("work"),view(),persisted).ok,true);
});
test("破損した保存状態は記憶を初期化せず停止する",()=>{assert.throws(()=>loadState("{broken",P,t));assert.throws(()=>loadState({version:1,id:P.id},P,t));const s=createState(P,t);record(s,"heard","情報",t);assert.equal(loadState(JSON.stringify(s),P,t).history[0].text,"情報")});
test("経路は到達可能な尾根を使い、途切れた辺を創作しない",()=>{const p=pathBetween(LAYOUT.waypoints,LAYOUT.edges,"arrival","east_street");assert.ok(p.includes("ridge_west")&&p.includes("ridge_east"));assert.equal(pathBetween({a:{x:0,y:1,z:0},b:{x:3,y:1,z:0}},[],"a","b"),null);assert.ok(planRoute(LAYOUT,LAYOUT.arrival,LAYOUT.sites.oldSettlement).length>3)});
test("チャンク未読込と壁を通行成功にしない",()=>{const d={getBlock:p=>p.x===1&&p.y===71?{typeId:"lanternmap:stone"}:p.y===70?{typeId:"lanternmap:path"}:{typeId:"minecraft:air"}};assert.equal(clearAt(d,{x:.5,y:71,z:.5}),true);assert.equal(clearLine(d,{x:.5,y:71,z:.5},{x:2.5,y:71,z:.5}),false);assert.equal(clearAt({getBlock:()=>undefined},{x:1,y:1,z:1}),false)});
test("snapshot内で認識範囲のみ渡し、丸めは表示用",()=>{const s=createState(P,t);s.needs.fatigue=.123456;const snap=makeSnapshot(P,s,{...view(),location:{x:0,y:1,z:0}});assert.equal(snap.resident.needs.fatigue,.12);assert.equal(s.needs.fatigue,.123456);assert.equal(snap.world.visibleActors.length,2)});

test("work demand cap preserves pre-existing stock and disables idle production",()=>{const s=createState(P,t);s.stock.fitting=54;assert.equal(validateDecision(decision("work"),view({workAvailable:false}),s).ok,false);begin(s,"work");setPhase(s,"acting",t);assert.equal(finishWork(s,P,t,true),false);assert.equal(s.stock.fitting,54);assert.equal(s.stock.supply,5)});

import {planWalkSteps} from "../behavior_pack/scripts/navigation.js";
import {routeCrossesDanger} from "../behavior_pack/scripts/destinations.js";
test("route planning cannot cut through a forbidden strip while merging safe waypoints",()=>{const d={getBlock:p=>({typeId:p.y===70?"lanternmap:path":"minecraft:air"})},from={x:.5,y:71,z:.5},to={x:5.5,y:71,z:.5};const danger=p=>p.x>1.8&&p.x<3.2&&Math.abs(p.z-.5)<.7;const gen=planWalkSteps(d,from,to,{allow:p=>!danger(p)});let r=gen.next();while(!r.done)r=gen.next();assert.ok(r.value?.length>1);assert.equal(routeCrossesDanger(from,r.value,danger),false)});

test("a falling resident can settle at verified ground before horizontal routing",()=>{const d={getBlock:p=>({typeId:p.y===70?"lanternmap:path":"minecraft:air"})},from={x:.5,y:72,z:.5},to={x:3.5,y:71,z:.5};const gen=planWalkSteps(d,from,to);let r=gen.next();while(!r.done)r=gen.next();assert.ok(r.value);assert.deepEqual(r.value[0],{x:.5,y:71,z:.5});});

test("falling beside an existing post may egress toward the clear center, not through another obstacle",()=>{const d={getBlock:p=>({typeId:p.y===70?"lanternmap:path":p.x===0&&p.z===1&&[71,72,73].includes(p.y)?"lanternmap:beam":"minecraft:air"})},from={x:.5,y:72,z:.8},to={x:3.5,y:71,z:.5};const gen=planWalkSteps(d,from,to);let r=gen.next();while(!r.done)r=gen.next();assert.ok(r.value);assert.deepEqual(r.value[0],{x:.5,y:71,z:.5});});
