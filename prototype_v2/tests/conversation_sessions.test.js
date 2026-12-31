import test from "node:test";import assert from "node:assert/strict";
import {ConversationSessions,partnerOf,PLAYER_LEASE,NPC_TURNS} from "../behavior_pack/scripts/conversation_sessions.js";
test("NPC conversation is mutual, held through reply gap, bounded at four spoken turns",()=>{
 const c=new ConversationSessions(),s=c.open("nagi","oru",0);
 assert.equal(c.get("oru"),s);assert.equal(partnerOf(s,"oru"),"nagi");
 assert.equal(c.open("oru","mitsu",1),null);
 assert.equal(c.expire(100,()=>true).length,0);
 for(let i=0;i<NPC_TURNS;i++)assert.equal(c.noteSpeech(i%2?"oru":"nagi",i%2?"nagi":"oru",100+i*40),s);
 assert.equal(s.endingAt,280);assert.equal(c.expire(279,()=>true).length,0);
 assert.equal(c.expire(280,()=>true)[0].reason,"completed");assert.equal(c.get("oru"),undefined)
});
test("player gets a renewable lease; second player cannot steal until explicitly switched",()=>{
 const c=new ConversationSessions();const first=c.open("nagi","player:a",0);
 assert.equal(c.open("nagi","player:b",100),null);
 assert.equal(c.noteSpeech("nagi","player:a",200),first);
 assert.equal(c.expire(PLAYER_LEASE+199,()=>true).length,0);
 const second=c.open("nagi","player:b",PLAYER_LEASE+199,{replace:true});assert.notEqual(first,second);assert.equal(partnerOf(second,"nagi"),"player:b");
 assert.equal(c.expire(2*PLAYER_LEASE+200,()=>true)[0].reason,"idle")
});
test("lost line of sight has brief grace, then releases both sides",()=>{
 const c=new ConversationSessions();c.open("mitsu","yuno",10);
 assert.equal(c.expire(20,()=>false).length,0);
 assert.equal(c.expire(35,()=>true).length,0);assert.equal(c.expire(50,()=>false).length,0);
 assert.equal(c.expire(90,()=>false)[0].reason,"separated");
 assert.equal(c.get("mitsu"),undefined);assert.equal(c.get("yuno"),undefined);
});
test("human request can interrupt NPC exchange but does not lock the other NPC forever",()=>{
 const c=new ConversationSessions();c.open("nagi","oru",0);
 assert.equal(c.open("nagi","player:a",1),null);c.open("nagi","player:a",1,{replace:true});
 assert.equal(c.get("oru"),undefined);assert.equal(partnerOf(c.get("nagi"),"nagi"),"player:a");
});

test("a human can hold only one resident lease; release allows switching",()=>{
 const c=new ConversationSessions();const a=c.open("nagi","player:a",0);
 assert.equal(c.get("player:a"),a);
 assert.equal(c.open("mitsu","player:a",1,{replace:true}),null);
 assert.ok(c.open("mitsu","player:b",1));
 assert.equal(c.release("player:a"),a);assert.equal(c.get("nagi"),undefined);
 assert.ok(c.open("oru","player:a",2));assert.equal(c.unique().length,2);
});
