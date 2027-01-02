import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MEADOW_CAVE as P,MEADOW_CAVE_KEY as K} from '../behavior_pack/scripts/meadow_cave_plan.js';
import {exactRecord,startExact,allowedBefore} from '../behavior_pack/scripts/exact_site_rules.js';
import {CHESTS} from '../behavior_pack/scripts/treasure.js';
test('survey-backed exact edit plan preserves original road and creates two connected walkable routes',()=>{
 const d=JSON.parse(readFileSync(new URL('../docs/meadow_wayfarer_survey_v1260.json',import.meta.url),'utf8'));
 const old=new Map(d.rows.flatMap(([x,z,c])=>c.map((t,i)=>[[x,i-60,z].join(','),t]))),final=new Map(old),seen=new Set();
 assert.equal(old.size,8568);assert.equal(d.unloaded,0);assert.deepEqual(d.entities,[]);
 for(const e of P.edits){const k=e.slice(0,3).join(',');assert.equal(seen.has(k),false);seen.add(k);assert.equal(old.get(k),e[3]);assert.notEqual(e[3],'lanternmap:path');final.set(k,e[4]);}
 for(const e of P.guards){const k=e.slice(0,3).join(',');assert.equal(seen.has(k),false);seen.add(k);assert.equal(old.get(k),e[3]);}
 const pts=new Map(P.walk.map(q=>[q.join(','),q]));assert.equal(pts.size,P.walk.length);
 const key=(x,y,z)=>[x,y,z].join(',');
 for(const [x,y,z] of pts.values()){assert.equal(final.get(key(x,y,z)),'minecraft:air');assert.equal(final.get(key(x,y+1,z)),'minecraft:air');assert.ok(['lanternmap:stone','lanternmap:ground','lanternmap:moss','lanternmap:path'].includes(final.get(key(x,y-1,z))))}
 const start=P.walk[0],todo=[start],visited=new Set([start.join(',')]);
 for(let i=0;i<todo.length;i++){const [x,y,z]=todo[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const dy of [-1,0,1]){const q=key(x+dx,y+dy,z+dz);if(!visited.has(q)&&pts.has(q)){visited.add(q);todo.push(pts.get(q))}}}
 assert.equal(visited.size,pts.size);assert.ok(visited.has(P.exit.at(-1).join(',')));assert.equal(final.get(P.cache.join(',')),'lanternmap:cache');
 assert.ok(CHESTS.some(c=>c.site===K&&[c.x,c.y,c.z].join(',')===P.cache.join(',')));
});
test('exact ledger cannot treat unknown block or unverified completion as installed',()=>{
 const first=P.edits[0];assert.equal(allowedBefore(null,0,first,'minecraft:bedrock'),false);
 const r=startExact(P);assert.equal(exactRecord(JSON.stringify({...r,phase:'complete'}),P),undefined);
 assert.equal(allowedBefore(r,0,first,first[4]),true);
 assert.equal(exactRecord(JSON.stringify({...r,phase:'complete',cursor:P.edits.length}),P).phase,'complete');
});
