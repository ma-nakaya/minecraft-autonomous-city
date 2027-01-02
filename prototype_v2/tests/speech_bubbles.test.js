import test from 'node:test';import assert from 'node:assert/strict';
import {SpeechBubbles,bubbleText,BUBBLE_TTL,WAITING_TTL} from '../behavior_pack/scripts/speech_bubbles.js';
const entity=(name,id,x)=>({id,isValid:true,nameTag:name,location:{x,y:71,z:0},dimension:{id:'overworld'}});
const fixture=()=>{const e=entity('A','e1',0),target=entity('B','e2',2),profiles={a:{name:'A'},b:{name:'B'}},actors=new Map([['a',e],['b',target]]),session={id:1,human:false,a:'a',b:'b'},sessions=new Map([['a',session],['b',session]]),ctx={id:'a',listenerId:'b',e,target,base:'A',text:'こんにちは。',event:'ev1',session,tick:1,committed:true,publicSpeech:true,observed:true};return {e,target,profiles,actors,session,sessions,ctx}};
test('only real public committed speech, one bubble per session, no duplicate',()=>{const f=fixture(),b=new SpeechBubbles();assert.equal(b.show({...f.ctx,publicSpeech:false}),false);assert.equal(b.show({...f.ctx,committed:false}),false);assert.equal(b.show({...f.ctx,observed:false}),false);assert.equal(b.show({...f.ctx,session:{id:2,human:true}}),false);assert.equal(b.show(f.ctx),true);assert.equal(f.e.nameTag,bubbleText('A','こんにちは。'));assert.equal(b.show(f.ctx),false);assert.equal(b.show({...f.ctx,id:'b',listenerId:'a',e:f.target,target:f.e,base:'B',event:'ev2',tick:20}),true);assert.equal(f.e.nameTag,'A');assert.equal(b.status().active,1);b.reconcile(f.actors,f.profiles,f.sessions,20+BUBBLE_TTL);assert.equal(f.target.nameTag,'B');assert.equal(b.status().active,0)});
test('separation, session expiry, no stale actor or restart leakage, clipped text',()=>{const f=fixture(),b=new SpeechBubbles();assert.equal(b.show(f.ctx),true);f.target.location.x=20;b.reconcile(f.actors,f.profiles,f.sessions,2);assert.equal(f.e.nameTag,'A');f.e.nameTag=bubbleText('A','§c危険\n'.repeat(60));const restarted=new SpeechBubbles();restarted.reconcile(f.actors,f.profiles,f.sessions,0);assert.equal(f.e.nameTag,'A');assert.equal(restarted.status().stats.recovered,1);assert.ok(bubbleText('A','a'.repeat(80)).includes('…'));assert.ok(!bubbleText('A','§cfoo').includes('§c'))});

test('waiting marker: name + ellipsis only, replaced by reply speech, expiry backstop',()=>{const f=fixture(),b=new SpeechBubbles();
 assert.equal(b.showWaiting({id:'a',e:f.e,base:'A',tick:10}),true);assert.equal(f.e.nameTag,'A\n…');assert.equal(b.status().rows[0].waiting,true);
 assert.equal(b.show({...f.ctx,tick:20}),true);assert.equal(f.e.nameTag,bubbleText('A','こんにちは。'));
 b.clear('a');assert.equal(f.e.nameTag,'A');
 assert.equal(b.showWaiting({id:'a',e:f.e,base:'A',tick:30}),true);
 b.reconcile(f.actors,f.profiles,f.sessions,30+WAITING_TTL);assert.equal(f.e.nameTag,'A');assert.equal(b.status().active,0);assert.equal(b.status().stats.waiting,2)});
test('waiting marker yields to active speech and validates input',()=>{const f=fixture(),b=new SpeechBubbles();
 assert.equal(b.show(f.ctx),true);assert.equal(b.showWaiting({id:'a',e:f.e,base:'A',tick:5}),false);assert.equal(f.e.nameTag,bubbleText('A','こんにちは。'));
 assert.equal(b.showWaiting({id:'a',e:f.e,base:'',tick:5}),false);assert.equal(b.showWaiting({id:'a',e:null,base:'A',tick:5}),false);assert.equal(b.showWaiting({id:'a',e:f.e,base:'A',tick:1.5}),false)});

test('orphan waiting ellipsis is restored after restart and unrelated name changes are not clobbered',()=>{
 const f=fixture();const live=new SpeechBubbles();assert.equal(live.showWaiting({id:'a',e:f.e,base:'A',tick:3}),true);
 const rebooted=new SpeechBubbles();rebooted.reconcile(f.actors,f.profiles,f.sessions,0);assert.equal(f.e.nameTag,'A');assert.equal(rebooted.status().stats.recovered,1);
 f.e.nameTag='Renamed';assert.equal(rebooted.showWaiting({id:'a',e:f.e,base:'A',tick:4}),false);assert.equal(f.e.nameTag,'Renamed');
 f.e.nameTag='A\n… other';rebooted.reconcile(f.actors,f.profiles,f.sessions,1);assert.equal(f.e.nameTag,'A\n… other');
});
