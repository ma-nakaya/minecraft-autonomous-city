import test from 'node:test';
import assert from 'node:assert/strict';
import {MARKET_FACILITY_PLAN as P,MARKET_FACILITY_EDITS as E,marketFacilityRecord,freshMarketFacility,marketCellResult} from '../behavior_pack/scripts/market_facility_plan.js';
const NS='lanternmap:';
test('market plan has unique surveyed cells and no mutation of crop/stock/player quest targets',()=>{
 assert.equal(P.length,359);assert.equal(E.length,86);
 assert.equal(new Set(P.map(c=>[c.x,c.y,c.z].join(','))).size,P.length);
 const dynamic=[[-17,3],[-14,3],[-13,5],[-12,5],[-11,5],[90,24],[93,21],[94,21],[95,22],[85,21]];
 for(const [x,z] of dynamic)assert(!P.some(c=>c.x===x&&c.z===z&&c.y===71));
 assert(E.some(c=>c.after===NS+'market_counter'&&c.x===-10&&c.z===5));
 assert(E.some(c=>c.after===NS+'market_sign'&&c.x===94&&c.z===20));
});
test('survey, interrupted build, verify and corrupt records fail closed',()=>{
 const s=freshMarketFacility(),c=E[0];
 assert.equal(marketFacilityRecord(undefined),null);
 assert.equal(marketCellResult(s,c,c.before),'ok');assert.equal(marketCellResult(s,c,c.after),'conflict');
 assert.equal(marketCellResult(s,c,null),'unloaded');
 const b={...s,phase:'build',pending:true};
 assert.equal(marketCellResult(b,c,c.after),'ok');
 assert.equal(marketCellResult({...b,pending:false},c,c.after),'conflict');
 assert.equal(marketFacilityRecord(JSON.stringify({...s,digest:'wrong'})),undefined);
 assert.equal(marketFacilityRecord(JSON.stringify({...s,phase:'ready',cursor:P.length-1})),undefined);
 assert.equal(marketCellResult({...s,phase:'verify'},c,c.after),'ok');
});

