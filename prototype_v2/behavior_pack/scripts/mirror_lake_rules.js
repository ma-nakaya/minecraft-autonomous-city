export const water=t=>t==='minecraft:water'||t==='minecraft:flowing_water';
export const lakeCoord=p=>[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)].join(',');
export const lakeDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const lakeCenter=q=>({x:q[0]+.5,y:q[1]+.3,z:q[2]+.5});
export function lakeBody(area,p,read,r=.18,h=.25){
 if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))return false;
 const seen=new Set();
 for(const [dx,dz] of [[0,0],[-r,-r],[-r,r],[r,-r],[r,r]])for(const dy of [0,h]){
  const q={x:p.x+dx,y:p.y+dy,z:p.z+dz},k=lakeCoord(q);
  if(seen.has(k))continue;seen.add(k);
  if(!area.has(k)||!water(read(q)))return false;
 }
 return true;
}
export function lakeSweep(a,b,clear){
 const n=Math.max(1,Math.ceil(lakeDistance(a,b)*5));
 for(let i=0;i<=n;i++){const t=i/n;if(!clear({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}))return false}
 return true
}
export function lakeGoals(area,from,clear,neighbors=[],threat=null,leader=null){
 const [x,y,z]=lakeCoord(from).split(',').map(Number),out=[];
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(const dy of [0,-1,1]){
  if(!dx&&!dz&&!dy)continue;const q=lakeCenter([x+dx,y+dy,z+dz]);
  if(!area.has(lakeCoord(q))||lakeDistance(from,q)>2.35||neighbors.some(v=>lakeDistance(v,q)<.85))continue;
  if(threat&&lakeDistance(q,threat)<lakeDistance(from,threat)+.2)continue;
  const follow=leader?Math.abs(lakeDistance(q,leader)-1.8):0;
  out.push({q,score:threat?-lakeDistance(q,threat):follow+Math.abs(q.y-from.y)*.25});
 }
 return out.sort((a,b)=>a.score-b.score).slice(0,12).filter(v=>clear(v.q)&&lakeSweep(from,v.q,clear)).map(v=>v.q)
}
export function underwaterTarget(head,node,read,max=4.25){
 if(!head||!node||!water(read(head)))return false;
 const target={x:node.x+.5,y:node.y+.95,z:node.z+.5},n=Math.max(1,Math.ceil(lakeDistance(head,target)*5)),key=lakeCoord(node);
 if(lakeDistance(head,target)>max)return false;
 for(let i=1;i<n;i++){const t=i/n,q={x:head.x+(target.x-head.x)*t,y:head.y+(target.y-head.y)*t,z:head.z+(target.z-head.z)*t};if(lakeCoord(q)!==key&&!water(read(q)))return false}
 return true
}
export function shellTransition(s,t,ripe,bare,now,vacant){
 if(!s||t!==ripe&&t!==bare)return 'blocked';
 if(s.phase==='pending')return 'pending';
 if(s.phase==='ready')return t===ripe?'ready':'blocked';
 if(now<s.due||!vacant)return 'wait';
 return t===ripe?'confirm':'regrow'
}
export function relicRecord(raw,who){
 if(typeof who!=='string'||!who||who!==who.normalize('NFC').toLowerCase())return null;
 if(raw===undefined)return {v:1,who,phase:'new'};
 try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&(s.phase==='done'||['reserved','pending'].includes(s.phase)&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<100)?s:null}catch{return null}
}

export function lakeNaturalFoundation(row,actual){return row?.[1]===-61&&['minecraft:grass_block','minecraft:dirt'].includes(row[3])&&['minecraft:grass_block','minecraft:dirt'].includes(actual)}
