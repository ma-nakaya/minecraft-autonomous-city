// Staged, natural ridge crossing for residents returning to their actual home bank.
// The route still needs block, danger and body clearance verification per segment.
const eastToWest=Object.freeze([{x:78.5,y:71,z:24.5},{x:59.5,y:71,z:25.5},{x:58.5,y:71,z:27.5},{x:42.5,y:71,z:27.5},{x:24.5,y:71,z:27.5},{x:24.5,y:71,z:23.5}]);
const westToEast=Object.freeze([...eastToWest].reverse());
const bank=p=>p.x<=36?"west":p.x>=58?"east":null;
export function beginCrossing(from,to){
 if(!from||!to||Math.abs(from.y-71)>.5||Math.abs(to.y-71)>.5)return null;
 const target=bank(to),origin=bank(from);if(!target||target===origin)return null;
 const dir=target==="west"?"west":"east",route=dir==="west"?eastToWest:westToEast;
 let idx=0;
 // If an interrupted journey is on the ridge, walk towards home from the nearest appropriate intermediate point.
 if(!origin){idx=route.findIndex(p=>dir==="west"?p.x<from.x-.3:p.x>from.x+.3);if(idx<0)return null;}
 return {dir,idx}
}
export function crossingStep(c){const route=c?.dir==="west"?eastToWest:c?.dir==="east"?westToEast:null;return Number.isInteger(c?.idx)&&c.idx>=0&&route?route[c.idx]??null:null}
export function advanceCrossing(c){const next={...c,idx:c.idx+1};return crossingStep(next)?next:null}
export const RIDGE_WEST=eastToWest;
