import test from 'node:test';import assert from 'node:assert/strict';
import {MusicDirector,sceneFor,preferences,chooseVolume} from '../behavior_pack/scripts/music_rules.js';
import {TRACKS} from '../behavior_pack/scripts/music_tracks.js';
const make=()=>{const actions=[];return {actions,stop:()=>actions.push('stop'),play:(id,v)=>actions.push([id,v])}};
test('scene uses position, danger priority and dimension',()=>{
 assert.equal(sceneFor({x:0,y:71,z:0}), 'town');assert.equal(sceneFor({x:50,y:70,z:0}), 'field');
 assert.equal(sceneFor({ground:true,sea:true}), 'sea');assert.equal(sceneFor({ground:true}), 'harbor');
 assert.equal(sceneFor({ground:true,sea:true,danger:true}), 'danger');assert.equal(sceneFor({over:false,danger:true}),null);
});
test('stable scenes switch only once; separate players, mute, alternating arrangements and quiet gap',()=>{
 const d=new MusicDirector(),a=make(),b=make();
 for(let t=0;t<=120;t+=20){d.update('a','town',.6,t,a);d.update('b','sea',.3,t,b);}
 assert.deepEqual(a.actions,['stop','stop',[TRACKS.town[0].id,.6]]);
 assert.deepEqual(b.actions,['stop','stop',[TRACKS.sea[0].id,.3]]);
 d.update('a','danger',.6,140,a);d.update('a','danger',.6,160,a);assert.deepEqual(a.actions.slice(-2),['stop',[TRACKS.danger[0].id,.6]]);
 d.update('b','sea',0,160,b);assert.equal(b.actions.at(-1),'stop');
 d.update('a','danger',.6,1000,a);assert.equal(a.actions.at(-1),'stop');
 d.update('a','danger',.6,1020,a);assert.equal(a.actions.at(-1),'stop');
 d.update('a','danger',.6,1040,a);assert.deepEqual(a.actions.at(-1),[TRACKS.danger[1].id,.6]);
 d.removeAbsent(new Set(['a']));assert.equal(d.status().players,1);
});
test('no overlapping retry on failed stop, and failed play must stop before retry',()=>{
 const d=new MusicDirector(),a=make();let fail=true;const bad={...a,stop:()=>{if(fail)throw Error();a.stop()}};
 d.update('a','danger',.6,0,bad);d.update('a','danger',.6,20,bad);assert.deepEqual(a.actions,[]);
 fail=false;d.update('a','danger',.6,200,bad);d.update('a','danger',.6,220,{...bad,play:()=>{throw Error()}});
 d.update('a','danger',.6,420,bad);assert.equal(a.actions.at(-1),'stop');
});
test('preferences are individual, explicit and fail closed',()=>{
 const a=chooseVolume([], 'a',0), b=chooseVolume(a,'b',.3);
 assert.deepEqual(preferences(JSON.stringify({v:1,rows:b})),b);
 assert.equal(chooseVolume(b,'c',.12),null);assert.equal(preferences('broken'),null);
 assert.equal(preferences(JSON.stringify({v:1,rows:[...b,b[0]]})),null);
});

