import test from "node:test";import assert from "node:assert/strict";
import {selectChatTarget} from "../behavior_pack/scripts/chat_route.js";
import {planWalk,bodyClear,canSee,clearAt} from "../behavior_pack/scripts/navigation.js";
import {createState,receiveMessage,beginDecision,finishConversation} from "../behavior_pack/scripts/engine.js";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
const a={id:"nagi",name:"ナギ",distance:2},b={id:"mitsu",name:"ミツ",distance:3};
test("explicit recipient and recent focus; normal group chat untouched",()=>{
 assert.deepEqual(selectChatTarget("ナギ：橋を教えて",[a,b],null,true),{id:"nagi",text:"橋を教えて"});
 assert.deepEqual(selectChatTarget("ここはどこ？",[a],null,false),{id:"nagi",text:"ここはどこ？"});
 assert.equal(selectChatTarget("次どこ行く？",[a,b],null,true),null);
 assert.equal(selectChatTarget("次どこ行く？",[a],null,true),null);
 assert.deepEqual(selectChatTarget("ではよろしく",[a,b],"mitsu",true),{id:"mitsu",text:"ではよろしく"});
 assert.equal(selectChatTarget("/say hello",[a],null,false),null);
});
test("physical route goes via doorway instead of selecting through a wall",()=>{
 const dim={getBlock:p=>({typeId:p.y===70?"lanternmap:stone":p.x===2&&p.z!==3&&p.y>=71&&p.y<=73?"lanternmap:plaster":"minecraft:air"})};
 const from={x:.5,y:70.999999,z:.5},to={x:4.5,y:71,z:.5};
 assert.equal(clearAt(dim,from),true);assert.equal(canSee(dim,from,to),false);
 const route=planWalk(dim,from,to);assert.ok(route?.length>2);assert.ok(route.some(p=>p.z===3.5));assert.deepEqual(route.at(-1),to);
 for(const p of route)assert.equal(bodyClear(dim,p),true);
});
test("missing floor and water are not walkable",()=>{
 for(const floor of ["minecraft:water","minecraft:air",null]){
 const dim={getBlock:p=>p.y===70?(floor?{typeId:floor}:undefined):{typeId:"minecraft:air"}};
 assert.equal(planWalk(dim,{x:.5,y:71,z:.5},{x:4.5,y:71,z:.5}),null);
 }});
test("player reply survives unrelated NPC message and only clears captured IDs",()=>{
 const s=createState(PROFILES[0],100);receiveMessage(s,{id:"p1",from:"player:a",text:"橋は？"},100);
 const req={id:"r",revision:s.revision,replyToId:"p1",replyTarget:"player:a",replyIds:["p1"],expires:2000};
 receiveMessage(s,{id:"n1",from:"mitsu",text:"相談"},101);receiveMessage(s,{id:"p2",from:"player:a",text:"追記"},102);
 const view={tod:6000,time:105,wallTime:500,sites:{},actors:[{id:"player:a"},{id:"mitsu"}]};
 assert.equal(beginDecision(s,req,{action:"reply",target:"mitsu",reason:"x",text:"誤宛先"},view,105).ok,false);
 assert.equal(beginDecision(s,req,{action:"reply",target:"player:a",reason:"x",text:"答え"},view,105).ok,true);
 assert.equal(finishConversation(s,"player:a",106,true),true);assert.deepEqual(s.inbox.map(m=>m.id),["n1","p2"]);
});
