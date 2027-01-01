import test from 'node:test';
import assert from 'node:assert/strict';
import {noticeRead,noticeNext,workRead,workNext,keeperTask} from '../behavior_pack/scripts/spring_keeper_rules.js';
import {chapterNext,chapterRead,chapterView,chapterKey} from '../behavior_pack/scripts/ground_chapter_rules.js';
import {journeyGoal,goalText} from '../behavior_pack/scripts/journey_rules.js';
const AIR='minecraft:air',TAG='lanternmap:survey_tag';
test('notice reservation requires actual air, confirmation requires actual placed tag, pending survives restart',()=>{
 assert.equal(noticeRead(undefined),null);assert.equal(noticeRead('{'),undefined);assert.equal(noticeNext(null,1,'request',TAG),null);
 let s=noticeNext(null,1,'request',AIR);assert.equal(s.phase,'pending');assert.equal(noticeNext(s,1,'confirm',TAG),null);assert.equal(noticeNext(s,1,'place',TAG),null);
 s=noticeNext(s,1,'place',AIR);assert.equal(s.phase,'placing');s=noticeRead(JSON.stringify(s));assert.equal(noticeNext(s,1,'confirm',AIR),null);assert.equal(noticeNext(s,2,'confirm',TAG),null);
 assert.equal(noticeNext(s,2,'recover',AIR).gen,2);s=noticeNext(s,1,'confirm',TAG);assert.equal(s.phase,'complete');assert.equal(noticeNext(s,2,'recover',AIR),null);
});
test('inspection records only real changed pump state and schedules rest and pending work',()=>{
 let s=workRead(undefined);assert.equal(workNext(s,'unknown'),null);s=workNext(s,'initial');assert.equal(s.seq,1);assert.equal(workNext(s,'initial'),null);assert.equal(workNext(s,'flowing').seq,2);assert.equal(workRead('{}'),null);
 assert.equal(keeperTask(false,null,0),'lookout');assert.equal(keeperTask(false,null,500),'desk');assert.equal(keeperTask(true,null,0),'rest');assert.equal(keeperTask(true,{phase:'pending'},0),'notice');
});
test('spring story requires old chapter, physical workshop and personal pump evidence; independent owners and progressive hints',()=>{
 const a={v:1,who:'alice',phase:'witness',road:'read'},raw=JSON.stringify(a);
 assert.equal(chapterNext(raw,'Alice','done','springRequest',true,false),null);assert.equal(chapterNext(raw,'Bob','done','springRequest',true,true),null);assert.equal(chapterNext(raw,'Alice','done','springRead',true,true),null);
 const n=chapterNext(raw,'Alice','done','springRequest',true,true);assert.equal(n.spring,'requested');assert.equal(chapterNext(JSON.stringify(n),'Alice','done','springRead',true,false),null);
 const done=chapterNext(JSON.stringify(n),'Alice','done','springRead',true,true);assert.equal(done.spring,'read');assert.equal(chapterRead(JSON.stringify(done),'Bob'),null);
 const g={story:{observed:[],heard:[],reported:true},ground:true,ocean:{found:['signal']},east:{markers:['supply','gate','archive']},sluice:{phase:'done'},groundChapter:{archive:true,phase:'witness',reed:true,road:'read',workshop:true,springAvailable:true,springPump:false,spring:'none'}};
 assert.equal(journeyGoal(g).id,'earth_spring_pump');g.groundChapter.springPump=true;assert.equal(journeyGoal(g).id,'earth_spring_witness');g.groundChapter.spring='requested';const goal=journeyGoal(g);assert.equal(goal.id,'earth_spring_note');assert.doesNotMatch(goalText(goal),/X=/);assert.match(goalText(goal,2),/X=613 Z=72/);g.groundChapter.spring='read';assert.equal(journeyGoal(g).id,'earth_spring_complete');
});
