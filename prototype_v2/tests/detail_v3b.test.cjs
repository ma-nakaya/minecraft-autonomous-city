'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const layout = JSON.parse(fs.readFileSync(path.join(root, 'behavior_pack/scripts/layout.js'), 'utf8').match(/export const LAYOUT = ([\s\S]+);\s*$/)[1]);
function lines(name){return fs.readFileSync(path.join(root,'behavior_pack/functions',name+'.mcfunction'),'utf8').split(/\r?\n/).flatMap(line=>line.startsWith('function ')?lines(line.slice(9)):[line]);}
const commands = [...lines('setup'),...lines('detail_v3b')].filter(line=>line && !line.startsWith('#')).map(line=>{
  const [op,...rest]=line.split(/\s+/);
  assert.ok(op==='fill'||op==='setblock',line);
  const count=op==='fill'?6:3;
  const v=rest.slice(0,count).map(Number);
  assert.ok(v.every(Number.isInteger),line);
  const a=v.slice(0,3), b=op==='fill'?v.slice(3,6):a;
  const lo=a.map((n,i)=>Math.min(n,b[i])), hi=a.map((n,i)=>Math.max(n,b[i]));
  const volume=lo.reduce((n,x,i)=>n*(hi[i]-x+1),1);
  assert.ok(volume<=32768,line);
  const block=rest[count];
  assert.ok(block==='minecraft:air'||block.startsWith('lanternmap:'),line);
  assert.ok(lo[0]>=-46 && hi[0]<=120 && lo[1]>=48 && hi[1]<=86 && lo[2]>=-52 && hi[2]<=54,line);
  return {lo,hi,block};
});
function blockAt(p){
  const xyz=[p.x,p.y,p.z].map(Math.floor);
  for(let i=commands.length-1;i>=0;i--){
    const c=commands[i];if(xyz.every((n,j)=>n>=c.lo[j]&&n<=c.hi[j]))return c.block;
  }
  return 'unmodeled';
}
function standing(p,label){
  assert.ok(blockAt({...p,y:p.y-1}).startsWith('lanternmap:'),label+' lacks floor: '+JSON.stringify(p));
  assert.equal(blockAt(p),'minecraft:air',label+' feet blocked: '+JSON.stringify(p));
  assert.equal(blockAt({...p,y:p.y+1}),'minecraft:air',label+' head blocked: '+JSON.stringify(p));
}
test('all commands use bounded fresh-world volume and custom visible IDs',()=>{
  assert.ok(commands.length>300);
});
test('all waypoints and graph edges have supported clear walking space',()=>{
  for(const [k,p] of Object.entries(layout.waypoints))standing(p,k);
  for(const [a,b] of layout.edges){
    const p=layout.waypoints[a],q=layout.waypoints[b];
    assert.ok(p&&q,a+':'+b);
    assert.equal(p.y,q.y);
    assert.ok(p.x===q.x||p.z===q.z,'non-axis-aligned '+a+' '+b);
    const steps=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)*2);
    for(let i=0;i<=steps;i++){
      const t=steps?i/steps:0;
      standing({x:p.x+(q.x-p.x)*t,y:p.y,z:p.z+(q.z-p.z)*t},a+' -> '+b);
    }
  }
});
test('resident anchors and custom beds physically match layout; full graph connected',()=>{
  const points=Object.values(layout.waypoints);
  for(const r of layout.residents){
    for(const key of ['home','work','meeting','spawn']){
      standing(r[key],r.id+' '+key);
      assert.ok(points.some(p=>p.x===r[key].x&&p.y===r[key].y&&p.z===r[key].z));
    }
    assert.equal(blockAt(r.bedBlock),'lanternmap:bed');
    assert.equal(blockAt(r.bedFootBlock),'lanternmap:bed_foot');
    assert.equal(r.bedFootBlock.x,r.bedBlock.x);
    assert.equal(r.bedFootBlock.y,r.bedBlock.y);
    assert.equal(r.bedFootBlock.z,r.bedBlock.z+1);
    assert.equal(r.bed.x,r.bedBlock.x+0.5);
    assert.equal(r.bed.z,r.bedBlock.z+1);
    assert.equal(r.bed.y,r.bedBlock.y+1);
    assert.equal(r.bedYaw,0);
    assert.equal(blockAt(r.bed),'minecraft:air');
    assert.ok(Math.hypot(r.bed.x-r.home.x,r.bed.z-r.home.z)<=2.5,r.id+' bed inaccessible');
  }
  const seen=new Set(['arrival']);
  for(let i=0;i<layout.edges.length;i++)for(const [a,b] of layout.edges){if(seen.has(a)||seen.has(b)){seen.add(a);seen.add(b);}}
  assert.equal(seen.size,Object.keys(layout.waypoints).length);
  standing(layout.arrival,'arrival');
  standing(layout.creatureSpawn,'creature');
});
test('old bridge is broken but south ridge route survives; east light has a custom lamp',()=>{
  assert.equal(blockAt({x:40,y:70,z:0}),'minecraft:air');
  standing(layout.sites.brokenBridge,'bridge approach');
  standing(layout.sites.ridgeTrail,'ridge');
  standing(layout.sites.oldSettlement,'east settlement');
  assert.equal(blockAt(layout.sites.light),'lanternmap:lamp');
});

test('rescue stairs support both towns with three clear blocks and one-block rises',()=>{
 const routes=JSON.parse(fs.readFileSync(path.join(root,'tests/recovery_routes.json'),'utf8'));
 for(const route of routes){
  assert.equal(route[0][1],71);assert.equal(route.at(-1)[1],49);
  for(let i=0;i<route.length;i++){
   const [x,y,z]=route[i]; for(let dz=-1;dz<=1;dz++)standing({x,y,z:z+dz},'rescue stair');
   if(i)assert.equal(Math.abs(y-route[i-1][1]),1);
  }
 }
});

test("function stages stay bounded and total commands under 10000",()=>{assert.ok(commands.length<10000);for(const name of fs.readdirSync(path.join(root,"behavior_pack/functions")).filter(n=>/^terrain_/.test(n)))assert.ok(lines(name.replace(/\.mcfunction$/,"")).filter(Boolean).length<=500);});

test("exploration anchors are standable and creature shelf is preserved",()=>{for(const k of ["oldCargoLine","brokenBridge","ridgeTrail","lightView"])standing(layout.sites[k],k);for(let x=7;x<=26;x++)for(let z=-27;z<=-25;z++)standing({x:x+.5,y:71,z:z+.5},"creature shelf");});

test("decoration does not overwrite lamps or paths",()=>{const base=lines("setup"); const details=lines("detail_v3b").filter(l=>l.startsWith("setblock ")); for(const l of details){const [,x,y,z]=l.split(" ");let old;for(const line of base){const a=line.split(" "); const n=a[0]=== "fill"?6:3;if(!["fill","setblock"].includes(a[0]))continue;const v=a.slice(1,1+n).map(Number),p=[+x,+y,+z],hi=n===6?v.slice(3):v;if(p.every((q,j)=>q>=Math.min(v[j],hi[j])&&q<=Math.max(v[j],hi[j])))old=a[n+1];}assert.ok(!["lanternmap:lamp","lanternmap:path","lanternmap:bed","lanternmap:bed_foot"].includes(old),l);}});
