import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";
import {STORY_KEY,MARKERS,PROJECT,initialStory,readStory,storyChatCommand,handleStoryChat,storyMissionEligible,storyNearbyHint,storyFactsFor,projectSafety,tickStory} from "../behavior_pack/scripts/story_chapter.js";
import {openingPhase,openingCue,installOpeningTag,openingTap,openingBlock,TAG_KEY,TAG_POS,TAG_TYPE,OPENING_ROUTE} from "../behavior_pack/scripts/opening.js";
import {clearAt,clearLine} from "../behavior_pack/scripts/navigation.js";
import {SURVEYS,SURVEY_KEY,SURVEY_TYPE,installSurveys,surveyBlock,surveyTap,surveyCue} from "../behavior_pack/scripts/investigation.js";
const root=new URL("../behavior_pack/functions/",import.meta.url);
function lines(name){
 return readFileSync(new URL(name+".mcfunction",root),"utf8").replace(/^\uFEFF/,"").split(/\r?\n/).flatMap(x=>x.startsWith("function ")?lines(x.slice(9)):[x]);
}
const commands=lines("setup_complete").filter(x=>x&&!x.startsWith("#")).map(x=>{
 const [op,...r]=x.split(/\s+/),n=op==="fill"?6:3,v=r.slice(0,n).map(Number),b=n===6?v.slice(3):v;
 return {lo:v.slice(0,3).map((x,i)=>Math.min(x,b[i])),hi:v.slice(0,3).map((x,i)=>Math.max(x,b[i])),type:r[n]};
});
const cache=new Map();
const key=p=>[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)].join(",");
function actual(p){
 const k=key(p);if(cache.has(k))return cache.get(k);const q=k.split(",").map(Number);
 for(let i=commands.length-1;i>=0;i--){const c=commands[i];if(q.every((v,j)=>v>=c.lo[j]&&v<=c.hi[j])){cache.set(k,c.type);return c.type}}
 cache.set(k,"minecraft:air");return "minecraft:air";
}
let seq=0;
function fixture(){
 const props=new Map([["lanternmap:initialized_v2",true],["lanternmap:history","legacy"],["lanternmap:brain.mitsu",JSON.stringify({id:"mitsu",stock:{fitting:2}})],["lanternmap:brain.oru",JSON.stringify({id:"oru",stock:{parcel:1}})]]);
 const edits=new Map(),entities=[],players=[],messages=[],writes=[];
 const dim={id:"minecraft:overworld",getBlock(p){const t=edits.has(key(p))?edits.get(key(p)):actual(p);return t===null?undefined:{typeId:t,location:{...p},setType(v){edits.set(key(p),v)}}},
 getEntities(o={}){return entities.filter(e=>(!o.type||e.typeId===o.type)&&(!o.location||Math.hypot(o.location.x-e.location.x,o.location.y-e.location.y,o.location.z-e.location.z)<=o.maxDistance));}};
 const world={at:24014,failWrite:false,getAbsoluteTime(){return this.at},getAllPlayers:()=>players,getDynamicProperty:k=>props.get(k),
 setDynamicProperty(k,v){if(this.failWrite)throw Error("test persistence failure");assert.ok(([STORY_KEY,TAG_KEY].includes(k)||k.startsWith(SURVEY_KEY)),"existing properties must never be written");writes.push(k);props.set(k,v)}};
 const addPlayer=(name,loc=LAYOUT.arrival)=>{const p={name,id:"test-"+(++seq),location:{...loc},dimension:dim,sendMessage(m){messages.push({name,text:m})}};players.push(p);return p};
 const addResident=(id,loc)=>{const e={id:"npc-"+id,typeId:"lanternmap:resident",location:{...loc},dimension:dim,lying:false,getTags:()=>["lanternmap:npc."+id],getProperty:()=>e.lying};entities.push(e);return e};
 for(const p of LAYOUT.residents)addResident(p.id,p.meeting);
 const at=(p,marker)=>{p.location={...MARKERS.find(m=>m.id===marker).anchor}};
 const talk=(p,role)=>{p.location={...entities.find(e=>e.id==="npc-"+role).location}};
 const command=(p,s)=>{assert.equal(handleStoryChat(world,p,s),true);return messages.at(-1)?.text};
 const state=()=>readStory(props.get(STORY_KEY));
 return {props,edits,entities,players,messages,writes,dim,world,addPlayer,at,talk,command,state};
}
function route(f,p){
 f.at(p,"label");assert.match(f.command(p,"物語:調べる"),/第2日/);
 f.talk(p,"nagi");assert.match(f.command(p,"物語:ナギ"),/父が突然いなくなった/);
 f.talk(p,"oru");assert.match(f.command(p,"物語:オル"),/橋の事故/);
 f.talk(p,"mitsu");assert.match(f.command(p,"物語:ミツ"),/補修材/);
 f.at(p,"ridge");assert.match(f.command(p,"物語:調べる"),/南の道/);
 f.at(p,"east");assert.match(f.command(p,"物語:調べる"),/灯塔/);
 f.talk(p,"yuno");assert.match(f.command(p,"物語:ユノ"),/地図から外/);
 f.talk(p,"mitsu");assert.match(f.command(p,"物語:報告"),/計画|荷さばき台/);
}
test("all authored physical markers and proposed project cells match generated map",()=>{
 const f=fixture(),p=f.addPlayer("A");
 for(const marker of MARKERS){
  f.at(p,marker.id);
  assert.match(f.command(p,"物語:調べる"),/荷札|展望所|向こう岸|保守札|尾根|旧橋|灯塔/);
  assert.ok(f.state().players[0].observed.includes(marker.id),marker.id);
 }
 assert.equal(projectSafety(f.world,f.dim).ok,true);
});
test("sequence works through actual chat entry; journal status, personal reward eligibility, shared report and project only once",()=>{
 const f=fixture(),p=f.addPlayer("旅人A");
 assert.equal(storyChatCommand("物語：調べる"),"inspect");
 assert.equal(storyChatCommand("ナギ：こんにちは"),null);
 assert.equal(handleStoryChat(f.world,p,"通常会話"),false);
 assert.match(storyNearbyHint(f.world,p),/物語/);
 assert.match(f.command(p,"物語"),/荷運び拠点/);
 assert.equal(f.writes.length,0);
 f.talk(p,"mitsu");assert.match(f.command(p,"物語:報告"),/報告しよう/);
 assert.equal(storyMissionEligible(f.world,p),false);
 route(f,p);
 assert.equal(storyMissionEligible(f.world,p),true);
 assert.equal(f.state().firstReport,24014);
 assert.equal(f.state().project.status,"proposed");
 const before=f.writes.length;f.command(p,"物語:報告");assert.equal(f.writes.length,before);
 assert.equal(f.props.get("lanternmap:history"),"legacy");
 assert.equal(storyFactsFor(f.world,f.entities.find(e=>e.id==="npc-mitsu")).some(x=>x.id==="story1-report"),true);
 assert.equal(storyFactsFor(f.world,f.entities.find(e=>e.id==="npc-nagi")).some(x=>x.id==="story1-report"),false);
 tickStory(f.world,f.dim,100);assert.equal(f.state().project.status,"ready");
 assert.match(f.command(p,"物語:計画"),/まだ消費・確保していない/);
 const saved=f.props.get(STORY_KEY);tickStory(f.world,f.dim,11000);assert.equal(f.props.get(STORY_KEY),saved);
});
test("two players and reconnects keep discovery/mission private while first world facts remain",()=>{
 const f=fixture(),a=f.addPlayer("PlayerA");route(f,a);
 const label=f.state().label;const firstReport=f.state().firstReport;
 f.world.at=72000;
 const b=f.addPlayer("PlayerB");assert.equal(storyMissionEligible(f.world,b),false);
 assert.match(f.command(b,"物語"),/他の旅人/);
 f.at(b,"label");assert.match(f.command(b,"物語:調べる"),/第2日/);
 assert.deepEqual(f.state().label,label);
 assert.equal(f.state().firstReport,firstReport);
 const copy=fixture();copy.props.set(STORY_KEY,f.props.get(STORY_KEY));const a2=copy.addPlayer("PLAYERA"),b2=copy.addPlayer("playerb");
 assert.equal(storyMissionEligible(copy.world,a2),true);
 assert.equal(storyMissionEligible(copy.world,b2),false);
 assert.match(copy.command(b2,"物語"),/荷運び拠点の荷台/);
});
test("unloaded or modified evidence, sleeping or absent NPC, distant request cannot progress",()=>{
 const f=fixture(),p=f.addPlayer("A");
 f.at(p,"label");f.edits.set("16,71,16",null);assert.match(f.command(p,"物語:調べる"),/近くに確かめられる/);assert.equal(f.writes.length,0);
 f.edits.set("16,71,16","minecraft:air");assert.match(f.command(p,"物語:調べる"),/近くに確かめられる/);
 f.talk(p,"nagi");f.entities.find(e=>e.id==="npc-nagi").lying=true;assert.match(f.command(p,"物語:ナギ"),/起きている時/);
 p.location=LAYOUT.arrival;assert.match(f.command(p,"物語:ユノ"),/近くで/);
 p.dimension={id:"minecraft:nether"};assert.match(f.command(p,"物語:調べる"),/トワのワールド/);assert.equal(f.writes.length,0);
});
test("candidate checks fail closed for altered floor, occupied site, missing or insufficient actual stock",()=>{
 const f=fixture(),p=f.addPlayer("A");route(f,p);
 f.edits.set("22,70,-14","minecraft:air");tickStory(f.world,f.dim,100);assert.equal(f.state().project.status,"proposed");
 f.edits.delete("22,70,-14");
 p.location={...PROJECT.center};tickStory(f.world,f.dim,11000);assert.equal(f.state().project.status,"proposed");
 p.location=LAYOUT.arrival;f.props.set("lanternmap:brain.mitsu",JSON.stringify({id:"mitsu",stock:{fitting:1}}));
 tickStory(f.world,f.dim,22000);assert.equal(f.state().project.status,"proposed");assert.match(projectSafety(f.world,f.dim).reason,/在庫不足/);
 f.props.set("lanternmap:brain.mitsu",JSON.stringify({id:"mitsu",stock:{fitting:2}}));
 tickStory(f.world,f.dim,33000);assert.equal(f.state().project.status,"ready");
 assert.equal(JSON.parse(f.props.get("lanternmap:brain.mitsu")).stock.fitting,2);
 // A later change invalidates current safety even after a recorded successful inspection.
 f.edits.set("22,71,-14","lanternmap:path");assert.match(f.command(p,"物語:計画"),/改変済み/);assert.equal(f.state().project.status,"ready");
});
test("invalid state or uncertain persistence never resets state or claims successful personal progress",()=>{
 const f=fixture(),p=f.addPlayer("A");
 f.at(p,"label");f.props.set(STORY_KEY,"corrupt");
 assert.match(f.command(p,"物語:調べる"),/記録を確定できなかった/);assert.equal(f.props.get(STORY_KEY),"corrupt");
 f.props.delete(STORY_KEY);f.world.failWrite=true;
 assert.match(f.command(p,"物語:調べる"),/記録を確定できなかった/);assert.equal(f.props.has(STORY_KEY),false);
 f.world.failWrite=false;f.command(p,"物語:調べる");assert.equal(f.state().revision,1);
 const s=initialStory();s.firstReport=123;assert.throws(()=>readStory(JSON.stringify(s)),/inconsistent/);
});
test("no machine facts or successful bridge claim without live verified evidence",()=>{
 const f=fixture(),p=f.addPlayer("A");
 f.at(p,"cargo");assert.match(f.command(p,"物語:調べる"),/作動させれば/);
 f.props.set("lanternmap:machine.cargo",JSON.stringify({version:1,endpoint:1,to:null,cycle:1}));
 assert.match(f.command(p,"物語:調べる"),/作動記録/);
 f.at(p,"bridge");assert.match(f.command(p,"物語:調べる"),/まだ確認できない/);
});

test("different report recipients receive only their own verified knowledge; later Mitsu proposal preserves first time",()=>{
 const f=fixture(),p=f.addPlayer("A");
 f.at(p,"label");f.command(p,"物語:調べる");f.at(p,"east");f.command(p,"物語:調べる");
 f.talk(p,"yuno");f.command(p,"物語:ユノ");f.talk(p,"nagi");f.command(p,"物語:報告");
 assert.equal(storyMissionEligible(f.world,p),true);assert.equal(f.state().project,null);
 assert.deepEqual(f.state().knownReport,["nagi"]);
 f.world.at=4; // operator changes world time, never backdate relative to first report
 f.talk(p,"mitsu");f.command(p,"物語:報告");
 assert.deepEqual(f.state().knownReport,["nagi","mitsu"]);assert.equal(f.state().project.at,24014);
 assert.equal(f.state().firstReport,24014);
});
test("duplicate NPC tags or intervening walls cannot grant testimony",()=>{
 const f=fixture(),p=f.addPlayer("A");f.talk(p,"nagi");
 const resident=f.entities.find(e=>e.id==="npc-nagi");
 f.entities.push({...resident,id:"duplicate-nagi"});
 assert.match(f.command(p,"物語:ナギ"),/近くで/);
 f.entities.pop();p.location={...resident.location,x:resident.location.x+3};
 f.edits.set(key({...resident.location,x:resident.location.x+1,y:72}),"lanternmap:stone");
 assert.match(f.command(p,"物語:ナギ"),/近くで/);
 assert.equal(f.writes.length,0);
});
test("creature discovery requires a currently visible actual entity, outside warning distance",()=>{
 const f=fixture(),p=f.addPlayer("A",{x:12.5,y:71,z:-25.5});
 assert.match(f.command(p,"物語:調べる"),/近くに確かめられる/);
 const creature={id:"wild-1",typeId:"lanternmap:kokuashi",location:{x:18.5,y:71,z:-25.5},dimension:f.dim};
 f.entities.push(creature);
 assert.match(f.command(p,"物語:調べる"),/コクアシを離れた場所から観察/);
 assert.ok(f.state().players[0].observed.includes("creature"));
 const q=f.addPlayer("B",{x:17.5,y:71,z:-25.5});
 assert.match(f.command(q,"物語:調べる"),/近くに確かめられる/);
 assert.equal(f.state().players.length,1);
});

test("opening: verified empty original label platform gets one tangible prop; changed cell and absent players never overwritten",()=>{
 const f=fixture(),p=f.addPlayer('A');assert.equal(actual(TAG_POS),'minecraft:air');
 assert.equal(installOpeningTag(f.world,f.dim,[]),'unobserved');
 f.at(p,'label');f.edits.set(key(TAG_POS),'lanternmap:stone');
 assert.equal(installOpeningTag(f.world,f.dim,[p]),'occupied');assert.equal(f.writes.length,0);
 f.edits.delete(key(TAG_POS));assert.equal(installOpeningTag(f.world,f.dim,[p]),'installed');
 assert.equal(f.dim.getBlock(TAG_POS).typeId,TAG_TYPE);assert.equal(f.props.get(TAG_KEY),'installed');
 const n=f.writes.length;assert.equal(installOpeningTag(f.world,f.dim,[p]),'installed');assert.equal(f.writes.length,n);
 f.edits.set(key(TAG_POS),'minecraft:air');assert.equal(installOpeningTag(f.world,f.dim,[p]),'removed');assert.equal(f.writes.length,n);
});
test("opening: label click validates location & real evidence; two players independently discover without inventory or arbitrary chat",()=>{
 const f=fixture(),a=f.addPlayer('A'),b=f.addPlayer('B');f.at(a,'label');
 assert.equal(installOpeningTag(f.world,f.dim,[a]),'installed');
 const block=f.dim.getBlock(TAG_POS);assert.equal(openingBlock(block),true);assert.equal(openingPhase(f.world,a),'label');
 assert.equal(openingTap(f.world,b,block),false);
 f.edits.set('16,71,16','minecraft:air');assert.equal(openingTap(f.world,a,block),false);f.edits.delete('16,71,16');
 assert.equal(openingTap(f.world,a,block),true);assert.equal(openingPhase(f.world,a),'witness');assert.equal(openingPhase(f.world,b),'label');
 assert.match(f.messages.at(-1).text,/荷札.*第2日/);const n=f.writes.length;assert.equal(openingTap(f.world,a,block),true);assert.equal(f.writes.length,n);
 f.at(b,'label');assert.equal(openingTap(f.world,b,block),true);assert.equal(openingPhase(f.world,b),'witness');
});
test("opening: spawn has a visible breadcrumb on verified walkable ground, and cue stops after label",()=>{
 const f=fixture(),a=f.addPlayer('A'),p=[];a.getRotation=()=>({y:180,x:0});a.spawnParticle=(id,pos)=>p.push({id,pos});
 assert.match(openingCue(f.world,a),/光の方へ歩こう.*前方/);
 assert.equal(p.length,1);assert.equal(p[0].id,'lanternmap:opening_glint');
 assert.ok(clearLine(f.dim,a.location,{...p[0].pos,y:71}));
 f.at(a,'label');installOpeningTag(f.world,f.dim,[a]);assert.match(openingCue(f.world,a),/白い荷札をタップ/);
 openingTap(f.world,a,f.dim.getBlock(TAG_POS));assert.match(openingCue(f.world,a),/手がかり/);
 assert.ok(p.length>=2&&p.length<=3);
});

test("all five survey plaques have original empty cells and actual support; personal discoveries match tapped plaque",()=>{
 const f=fixture(),a=f.addPlayer("A"),b=f.addPlayer("B"),positions=[];
 for(const site of SURVEYS){
  const m=MARKERS.find(x=>x.id===site.id);assert.equal(actual(site.pos),"minecraft:air",site.id);
  assert.equal(actual({...site.pos,y:site.pos.y-1}),site.support,site.id);
  a.location={...m.anchor};positions.push(a.location);
  const expected=installSurveys(f.world,f.dim,[a]);assert.ok(expected.installed>=1);
  const block=f.dim.getBlock(site.pos);assert.ok(surveyBlock(block),site.id);
  assert.equal(surveyTap(f.world,a,block),true,site.id);
  assert.ok(f.state().players.find(x=>x.principal==="a").observed.includes(site.id),site.id);
 }
 assert.equal(f.state().players.some(x=>x.principal==="b"),false);
 assert.equal(installSurveys(f.world,f.dim,[a]).installed,5);
 const site=SURVEYS[0],m=MARKERS.find(x=>x.id===site.id);b.location={...m.anchor};
 assert.equal(surveyTap(f.world,b,f.dim.getBlock(site.pos)),true);
 assert.deepEqual(f.state().players.find(x=>x.principal==="b").observed,[site.id]);
});
test("survey placement never overwrites a changed cell or re-creates a removed plaque; forged and distant taps do not progress",()=>{
 const f=fixture(),a=f.addPlayer("A"),site=SURVEYS[0],m=MARKERS.find(x=>x.id===site.id);
 a.location={...m.anchor};f.edits.set(key(site.pos),"lanternmap:stone");installSurveys(f.world,f.dim,[a]);assert.equal(f.dim.getBlock(site.pos).typeId,"lanternmap:stone");
 assert.equal(f.props.get(SURVEY_KEY+site.id),undefined);
 f.edits.delete(key(site.pos));installSurveys(f.world,f.dim,[a]);assert.equal(f.props.get(SURVEY_KEY+site.id),"installed");
 const block=f.dim.getBlock(site.pos);a.location=LAYOUT.arrival;assert.equal(surveyTap(f.world,a,block),false);
 a.location={...m.anchor};assert.equal(surveyTap(f.world,a,{location:{...site.pos,x:99},typeId:SURVEY_TYPE}),false);
 f.edits.set(key(site.pos),"minecraft:air");assert.equal(surveyTap(f.world,a,block),false);
 installSurveys(f.world,f.dim,[a]);assert.equal(f.dim.getBlock(site.pos).typeId,"minecraft:air");
 assert.equal(f.state().players.length,0);
});

test('personal memory testimony remains limited to the two authored residents, no invented completion or cause',()=>{const f=fixture();const nagi=storyFactsFor(f.world,f.entities.find(e=>e.id==='npc-nagi'));const yuno=storyFactsFor(f.world,f.entities.find(e=>e.id==='npc-yuno'));const oru=storyFactsFor(f.world,f.entities.find(e=>e.id==='npc-oru'));assert.ok(nagi.some(x=>x.id==='story2-nagi-memory'&&x.text.includes('未確認')));assert.ok(yuno.some(x=>x.id==='story2-yuno-memory'&&x.text.includes('知らない')));assert.ok(!oru.some(x=>x.id.startsWith('story2-')));assert.equal(f.state().firstReport,null)});
