import {test} from 'node:test';
import assert from 'node:assert/strict';
import { DRAIN_PLAN as plan } from '../behavior_pack/scripts/drain_plan.js';
import {beginDrainInstall,tickDrainInstall,drainStatus,drainTap,drainTransition,drainDiscovery,migrateDrainDiscovery,DRAIN_KEY} from '../behavior_pack/scripts/drain.js';
const key=p=>[p.x,p.y,p.z].join(',');
function fixture(overrides=[]){
 const cells=new Map([...plan.edits,...plan.guards].map(e=>[key(e.p),e.old]));for(const [p,v] of overrides)cells.set(key(p),v);
 const props=new Map();const dim={id:'minecraft:overworld',getEntities:()=>[],getPlayers:()=>[],getBlock:p=>cells.has(key(p))?{get typeId(){return cells.get(key(p))},location:p,setType:t=>cells.set(key(p),t)}:{typeId:'minecraft:air',location:p}};
 const world={getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)};
 const install=()=>{beginDrainInstall(world,dim);for(let i=0;i<100&&['checking','applying','rollback'].includes(drainStatus(world).status);i++)tickDrainInstall(world,dim);return drainStatus(world)};
 return {cells,props,dim,world,install};
}
test('bounded install matches all edited cells and is idempotent',()=>{const f=fixture();assert.equal(f.install().status,'complete');for(const e of plan.edits)assert.equal(f.cells.get(key(e.p)),e.new);assert.equal(beginDrainInstall(f.world,f.dim).status,'complete');});
test('one modified cell rejects entirely before writes',()=>{const f=fixture([[plan.edits.at(-1).p,'minecraft:diamond_block']]);const before=[...f.cells];assert.equal(f.install().status,'rejected');assert.deepEqual([...f.cells],before)});
test('occupation prevents starting',()=>{const f=fixture();f.dim.getPlayers=()=>[{location:{x:-15,y:68,z:18}}];assert.equal(beginDrainInstall(f.world,f.dim).status,'not_started');assert.equal(f.props.has(DRAIN_KEY),false)});
test('all verified routes have clear feet/head and supported floor after install',()=>{const f=fixture();assert.equal(f.install().status,'complete');for(const r of plan.routes)for(const p of r){assert.equal(f.cells.get(key(p)),'minecraft:air');assert.equal(f.cells.get(key({...p,y:p.y+1})),'minecraft:air');assert.notEqual(f.cells.get(key({...p,y:p.y-1})),'minecraft:air')}});
test('wrong order yields no state change; personal records only',()=>{const a={v:1,intake:false,outlet:false,cabinet:false};let s=drainTransition(a,'cabinet').state;assert.equal(s,a);assert.equal(drainTransition(a,'outlet').state,a);s=drainTransition(a,'intake').state;s=drainTransition(s,'outlet').state;s=drainTransition(s,'cabinet').state;assert.equal(s.cabinet,true);assert.equal(a.cabinet,false);assert.equal(drainTransition(s,'cabinet').state,s)});
test('tap requires actual installed site and visible reach; two player ledgers stay separate',()=>{const f=fixture();assert.equal(f.install().status,'complete');const p=(name)=>{const props=new Map();return {name,dimension:f.dim,location:{x:-15.5,y:66,z:17.5},getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),sendMessage(){}}};const a=p('a'),b=p('b');for(const id of ['intake','outlet','cabinet']){const s=plan.sites.find(x=>x.id===id);a.location={x:s.p.x+.5,y:s.p.y,z:s.p.z+1.5};assert.equal(drainTap(f.world,a,f.dim.getBlock(s.p)),true)}assert.equal(drainDiscovery(f.world,a).cabinet,true);assert.equal(drainDiscovery(f.world,b).cabinet,false);const s=plan.sites.find(x=>x.id==='cabinet');b.location={x:50,y:71,z:50};assert.equal(drainTap(f.world,b,f.dim.getBlock(s.p)),false)});

test('street entrance leaves starter habitat unchanged',()=>{assert.equal(plan.edits.some(e=>e.p.y>=70&&e.p.z>=25),false)})

test('legacy completed player record migrates once and persists for a fresh entity identity',()=>{
 const f=fixture(),legacy=new Map([['lanternmap:drain.v1.discovery',JSON.stringify({v:1,intake:true,outlet:true,cabinet:true})]]);
 const a={name:'Alpha',id:'old',getDynamicProperty:k=>legacy.get(k)},again={name:'alpha',id:'new',getDynamicProperty:()=>undefined},b={name:'beta',getDynamicProperty:()=>undefined};
 assert.equal(drainDiscovery(f.world,a).cabinet,true);assert.equal(migrateDrainDiscovery(f.world,a),true);
 assert.equal(drainDiscovery(f.world,again).cabinet,true);assert.equal(drainDiscovery(f.world,b).cabinet,false);
 legacy.set('lanternmap:drain.v1.discovery',JSON.stringify({v:1,intake:false,outlet:false,cabinet:false}));
 assert.equal(migrateDrainDiscovery(f.world,a),true);assert.equal(drainDiscovery(f.world,again).cabinet,true);
 f.world.setDynamicProperty('lanternmap:drain.discovery.v2.alpha','broken');assert.equal(drainDiscovery(f.world,a),null);assert.equal(migrateDrainDiscovery(f.world,a),false);
});
