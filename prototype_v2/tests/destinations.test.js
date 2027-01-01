import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {verifiedSites,chooseLeisure,resolveSite,LOCAL_SPOTS,routeCrossesDanger} from '../behavior_pack/scripts/destinations.js';
import {LAYOUT} from '../behavior_pack/scripts/layout.js';import {PROFILES} from '../behavior_pack/scripts/profiles.js';
import {createState,makeSnapshot,beginDecision} from '../behavior_pack/scripts/engine.js';import {planWalk} from '../behavior_pack/scripts/navigation.js';
const root=new URL('../behavior_pack/functions/',import.meta.url);
function lines(name){return fs.readFileSync(new URL(name+'.mcfunction',root),'utf8').split(/\r?\n/).flatMap(l=>l.startsWith('function ')?lines(l.slice(9)):[l]);}
const world=new Map();for(const line of [...lines('setup'),...lines('detail_v3b')]){const a=line.split(' ');if(!['fill','setblock'].includes(a[0]))continue;const n=a[0]==='fill'?6:3,v=a.slice(1,1+n).map(Number),hi=n===6?v.slice(3):v;for(let x=Math.min(v[0],hi[0]);x<=Math.max(v[0],hi[0]);x++)for(let y=Math.max(68,Math.min(v[1],hi[1]));y<=Math.max(v[1],hi[1]);y++)for(let z=Math.min(v[2],hi[2]);z<=Math.max(v[2],hi[2]);z++)world.set(`${x},${y},${z}`,a[n+1]);}
const dim={getBlock:p=>({typeId:world.get(`${p.x},${p.y},${p.z}`)||'minecraft:air'})};
test('catalog verifies actual generated terrain, names and evidence',()=>{for(const s of LOCAL_SPOTS){if(s.id==='streetShelter'||s.id==='firstWorkbench'){assert.equal(resolveSite(dim,{},s.id),null);continue}assert.deepEqual(resolveSite(dim,{},s.id),s.pos,s.id);}});
test('all residents select actual reachable varied fallback sites, accept via engine and resolve same ID',()=>{for(const profile of PROFILES){const a=LAYOUT.residents.find(r=>r.id===profile.id),state=createState(profile),base={home:a.home,work:a.work,meeting:a.meeting,...LAYOUT.sites},v={time:0,wallTime:1,tod:10000,location:a.home,actors:[],...verifiedSites(dim,base,a.home)};assert.ok(Object.keys(v.siteDetails).length>2);let prior;for(let i=0;i<2;i++){const raw=chooseLeisure(dim,profile,state,v);assert.notEqual(raw.action,'wait',profile.id);assert.notEqual(raw.target,prior);assert.ok(planWalk(dim,a.home,resolveSite(dim,base,raw.target))?.length);assert.ok(beginDecision(state,{id:'r'+i,revision:state.revision,expires:500},raw,v,0).ok);state.history.push({kind:'action_complete',target:raw.target});state.action=null;prior=raw.target;}}});
test('removed evidence or obstruction hides destination; no fallback teleports',()=>{const s=LOCAL_SPOTS[0],bad={getBlock:p=>p.x===s.evidence.x&&p.y===s.evidence.y&&p.z===s.evidence.z?{typeId:'minecraft:air'}:dim.getBlock(p)};assert.equal(resolveSite(bad,{},s.id),null);assert.equal(verifiedSites(bad,{},s.pos).sites[s.id],undefined);});

test("hazard filter is separate from physical navigation and rejects dangerous optional outings",()=>{const s=LOCAL_SPOTS[0],dangerAt=p=>Math.hypot(p.x-s.pos.x,p.z-s.pos.z)<1;assert.equal(verifiedSites(dim,{},s.pos,{dangerAt}).sites[s.id],undefined);assert.ok(planWalk(dim,s.pos,{...s.pos,x:s.pos.x+1}));assert.equal(routeCrossesDanger({x:s.pos.x-3,y:71,z:s.pos.z},[{x:s.pos.x+3,y:71,z:s.pos.z}],dangerAt),true);});

test('dynamic candidates change with location, retain physical evidence, and resolve persisted IDs',()=>{
 const a={x:.5,y:71,z:.5},b={x:78.5,y:71,z:.5};
 const first=verifiedSites(dim,{},a),second=verifiedSites(dim,{},b);
 const ids=v=>Object.keys(v.siteDetails).filter(k=>v.siteDetails[k].dynamic);
 assert.ok(ids(first).length>=2);assert.ok(ids(second).length>=2);assert.ok(ids(first).length<=4);assert.ok(ids(second).length<=4);assert.equal(ids(first).some(k=>ids(second).includes(k)),false);
 for(const [origin,v] of [[a,first],[b,second]])for(const id of ids(v)){
  const d=v.siteDetails[id]; assert.equal(dim.getBlock(d.evidence).typeId,d.evidence.type);
  assert.deepEqual(resolveSite(dim,{},JSON.parse(JSON.stringify(id))),v.sites[id]);assert.ok(planWalk(dim,origin,v.sites[id])?.length);
 }
});
test('dynamic candidates reject forged external coordinates, missing floor, unloaded cells and danger',()=>{
 const origin={x:.5,y:71,z:.5},v=verifiedSites(dim,{},origin),id=Object.keys(v.siteDetails).find(k=>v.siteDetails[k].dynamic),p=v.sites[id];
 const dangerAt=q=>Math.hypot(q.x-p.x,q.z-p.z)<1.5;
 assert.equal(resolveSite(dim,{},id,{dangerAt}),null);assert.equal(verifiedSites(dim,{},origin,{dangerAt}).sites[id],undefined);
 for(const id of ['near:100:71:0','near:22:71:-25','near:40:71:0','near:00:71:4','near:4:72:0','near:+4:71:0','near:4.1:71:0'])assert.equal(resolveSite(dim,{},id),null,id);
 const missing={getBlock:q=>q.x===Math.floor(p.x)&&q.z===Math.floor(p.z)&&q.y===70?null:dim.getBlock(q)};
 assert.equal(resolveSite(missing,{},id),null);
 const cliff={getBlock:q=>q.x===Math.floor(p.x)+1&&q.z===Math.floor(p.z)&&q.y===70?{typeId:'minecraft:air'}:dim.getBlock(q)};
 assert.equal(resolveSite(cliff,{},id),null);
});

test('only the offered dynamic ID is accepted by engine, even if another coordinate physically exists',()=>{
 const profile=PROFILES[0],loc={x:.5,y:71,z:.5},s=createState(profile),v={time:0,wallTime:1,tod:10000,location:loc,actors:[],...verifiedSites(dim,{},loc)};
 const offered=Object.keys(v.siteDetails).find(k=>v.siteDetails[k].dynamic),rq={id:'dyn',revision:s.revision,expires:500};
 assert.equal(beginDecision(s,rq,{action:'inspect',target:'near:95:71:-12',reason:'unoffered'},v,0).ok,false);
 assert.ok(beginDecision(s,rq,{action:'inspect',target:offered,reason:'inspect loaded path evidence'},v,0).ok);
 const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(resolveSite(dim,{},saved.action.target),v.sites[offered]);
});

test('shelter can be guided to only once its actual work notice exists',()=>{
 const s=LOCAL_SPOTS.find(x=>x.id==='streetShelter'),withBoard={getBlock:p=>p.x===4&&p.y===71&&p.z===17?{typeId:'lanternmap:survey_tag'}:dim.getBlock(p)};
 assert.equal(resolveSite(dim,{},s.id),null);
 assert.deepEqual(resolveSite(withBoard,{},s.id),s.pos);
});

test('public workbench guide is offered only after exact physical bench exists',()=>{const s=LOCAL_SPOTS.find(x=>x.id==='firstWorkbench');assert.equal(resolveSite(dim,{},s.id),null);const withBench={getBlock:p=>p.x===3&&p.y===71&&p.z===10?{typeId:'lanternmap:field_bench'}:dim.getBlock(p)};assert.deepEqual(resolveSite(withBench,{},s.id),s.pos);});
