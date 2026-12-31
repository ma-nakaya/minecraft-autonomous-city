import test from "node:test";import assert from "node:assert/strict";
import {conversationChoices} from "../behavior_pack/scripts/conversation_menu.js";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
test("menu always offers theme topics and free text; letter actions are explicit",()=>{
 const c=conversationChoices(PROFILES[0],{working:true,letterOptions:["accept","unknown"]});
 assert.ok(c.some(x=>x.kind==="topic"&&x.label==="今の作業について"));
 assert.ok(c.some(x=>x.kind==="topic"&&x.message.includes("気になる")));
 assert.equal(c.filter(x=>x.kind==="free").length,1);
 assert.deepEqual(c.filter(x=>x.kind==="letter").map(x=>x.operation),["accept"]);
 assert.ok(c.filter(x=>x.kind==="topic").every(x=>x.message.length>0&&x.message.length<240));
 assert.equal(conversationChoices(PROFILES[1]).filter(x=>x.kind==="letter").length,0)
});
