import * as gt111 from '@minecraft/server-gametest';
let a111,b111;
function pause111(id){const s=state(id),e=actorMap().get(id);if(!s||!e)throw Error('resident unavailable');if(s.action){endAction(s,false,'QA fixture',time());store(s)}trips.delete(id);routeJobs.delete(id);due.set(id,system.currentTick+24000);nextThought.set(id,system.currentTick+24000);return e}
function pos111(e,q){if(!bodyClear(dim(),q))throw Error('blocked fixture '+JSON.stringify(q));e.teleport(q);e.clearVelocity()}
function arrange111(){for(const s of sessions.unique())clearLease(sessions.release(s.a),'qa fixture');const n=pause111('nagi'),m=pause111('mitsu');pos111(n,{x:-11.5,y:71,z:24.5});pos111(m,{x:-9.5,y:71,z:24.5});const viewers=[{x:-13.5,y:71,z:24.5},{x:-12.5,y:71,z:24.5},{x:-11.5,y:71,z:23.5},{x:-10.5,y:71,z:23.5}];const q=viewers.find(q=>bodyClear(dim(),q)&&canSee(dim(),q,n.location)&&distance(q,n.location)<3);if(!q)throw Error('no actual viewer');pos111(a111,q);pos111(b111,{x:-17.5,y:71,z:24.5})}
function deliver111(id,to,event,text,kind='approach_talk'){const actors=actorMap(),e=actors.get(id),target=actors.get(to),s=state(id);if(!e||!target||!s)throw Error('missing fixture participants');if(s.action){endAction(s,false,'QA fixture',time());store(s)}
 s.action={kind,target:to,id:event,text,phase:'travel',startedAt:time(),phaseAt:time(),activeTicks:0,phaseTicks:0,replyIds:kind==='reply'?s.inbox.filter(m=>m.from===to).map(m=>m.id):[]};if(!store(s))throw Error('fixture action save');deliver(e,s,target,actors)}
function row111(id){const e=actorMap().get(id),s=state(id);return e&&s?{name:e.nameTag,base:PROFILE_BY_ID[id].name,location:e.location,inbox:s.inbox.filter(x=>x.id.startsWith('qa111')),history:s.history.filter(x=>x.sourceId?.startsWith('qa111')||x.actionId?.startsWith('qa111'))}:null}
function state111(){log('QA111_STATE '+JSON.stringify({n:row111('nagi'),m:row111('mitsu'),bubble:speechBubbles.status(),sessions:sessions.unique().map(s=>({a:s.a,b:s.b,human:s.human,turns:s.turns}))}))}
let waitWatch=null;
system.runInterval(()=>{if(!waitWatch)return;const e=actorMap().get('nagi');if(!e){waitWatch=null;return}
 const base=PROFILE_BY_ID.nagi.name,tag=e.nameTag;
 if(tag===base+'\n…')waitWatch.seen=true;else if(waitWatch.seen&&tag===base)waitWatch.gone=true;
 waitWatch.ticks++;
 if(waitWatch.gone||waitWatch.ticks>700){log('QA111_WAIT '+JSON.stringify(waitWatch));waitWatch=null}},1);
function ask111(op){arrange111();const s=state('nagi');const seen=receiveMessage(s,{id:'qa111-ask-'+op,from:playerKey(a111),fromName:'QA111A',text:'こんにちは、荷物のことを聞きたい'},time());if(!seen||!store(s))throw Error('ask inject failed');
 due.set('nagi',0);nextThought.set('nagi',0);waitWatch={seen:false,gone:false,ticks:0}}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa111')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'||op==='rejoin'){a111=gt111.spawnSimulatedPlayer({x:-13.5,y:71,z:24.5,dimension:dim()},'QA111A','Survival');b111=gt111.spawnSimulatedPlayer({x:-17.5,y:71,z:24.5,dimension:dim()},'QA111B','Survival');if(op==='players')arrange111()}
 if(op==='state')state111();
 if(op==='ask'||op==='askfail')ask111(op);
 if(op==='askstate')log('QA111_WAITSTATE '+JSON.stringify({watch:waitWatch,tag:actorMap().get('nagi')?.nameTag??null,bubble:speechBubbles.status()}));
 if(op==='publicA')deliver111('nagi','mitsu','qa111-public-a','きょうは荷物を運ぶよ。');
 if(op==='publicB')deliver111('mitsu','nagi','qa111-public-b','ありがとう。工房で待っているよ。','reply');
 if(op==='duplicate')deliver111('nagi','mitsu','qa111-public-a','きょうは荷物を運ぶよ。');
 if(op==='private'){for(const s of sessions.unique())clearLease(sessions.release(s.a),'fixture-private');deliver111('nagi',playerKey(a111),'qa111-private','個人的な話だよ。','reply')}
 if(op==='fresh'){arrange111();deliver111('nagi','mitsu','qa111-public-restart','明日もよろしくね。')}
 if(op==='leave'){a111?.disconnect();b111?.disconnect();a111=b111=null}
}catch(e){log('QA111_ERROR '+e+' '+e.stack)}})});
