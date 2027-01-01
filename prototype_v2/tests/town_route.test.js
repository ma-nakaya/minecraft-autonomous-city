import test from 'node:test';import assert from 'node:assert/strict';
import {TOWN_ROUTE_PLAN,TOWN_ROUTE_EDITS,TOWN_ROUTES,TOWN_ROUTE_KEY,TOWN_ROUTE_DIGEST,OPENING_SHORT_POINTS,freshTownRoute,townRouteRecord,townRoutesReady,townCellResult} from '../behavior_pack/scripts/town_route_plan.js';
import {OPENING_ROUTE,OPENING_SHORT_ROUTE} from '../behavior_pack/scripts/opening.js';
const key=c=>[c.x,c.y,c.z].join(','),lookup=new Map(TOWN_ROUTE_PLAN.map(c=>[key(c),c]));
test('survey-backed road edits only affect clear ground and decorative lamp columns; no old marker or furniture changed',()=>{
 assert.equal(lookup.size,TOWN_ROUTE_PLAN.length);assert.equal(TOWN_ROUTE_PLAN.length,348);assert.equal(TOWN_ROUTE_EDITS.length,93);assert.equal(TOWN_ROUTE_EDITS.filter(c=>c.after==='lanternmap:path').length,81);
 for(const c of TOWN_ROUTE_EDITS){if(c.y===70){assert.equal(c.before,'lanternmap:ground');assert.equal(lookup.get(key({...c,y:71})).before,'minecraft:air');assert.equal(lookup.get(key({...c,y:72})).before,'minecraft:air');}else{assert.equal(c.before,'minecraft:air');assert.equal(lookup.get(key({...c,y:70})).before,'lanternmap:ground');assert.equal(lookup.get(key({...c,y:73})).after,'minecraft:air')}}
 assert.ok(!lookup.has('12,70,20'));assert.ok(!lookup.has('14,71,23'));assert.ok(!lookup.has('-13,71,18'));assert.ok(TOWN_ROUTES.every(s=>s.points.every(([x,z])=>lookup.get(`${x},70,${z}`).after==='lanternmap:path')));
});
test('real new opening route is shorter and dynamically selected only with valid verified journal',()=>{
 const length=a=>a.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-a[i].x,p.z-a[i].z),0);
 assert.ok(length(OPENING_SHORT_ROUTE)<length(OPENING_ROUTE)-7);assert.deepEqual(OPENING_SHORT_ROUTE[0],OPENING_ROUTE[0]);assert.deepEqual(OPENING_SHORT_ROUTE.at(-1),OPENING_ROUTE.at(-1));
 const s=freshTownRoute(),ready={...s,phase:'ready',cursor:TOWN_ROUTE_PLAN.length};assert.equal(townRoutesReady({getDynamicProperty:()=>JSON.stringify(ready)}),true);assert.equal(townRoutesReady({getDynamicProperty:()=>JSON.stringify({...ready,cursor:1})}),false);assert.equal(townRouteRecord(JSON.stringify({...s,digest:'wrong'})),undefined);
});
test('only pending exact edit resumes, unknown and unloaded stay blocked',()=>{const s=freshTownRoute(),c=TOWN_ROUTE_EDITS[0];assert.equal(townCellResult(s,c,c.before),'ok');assert.equal(townCellResult(s,c,null),'unloaded');assert.equal(townCellResult(s,c,c.after),'conflict');assert.equal(townCellResult({...s,phase:'build',pending:true},c,c.after),'ok');assert.equal(townCellResult({...s,phase:'build'},c,c.after),'conflict')});
