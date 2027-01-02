import {nativeHoldPlate} from './companion_hold_rules.js';
// Route planning uses verified map waypoints rather than arbitrary teleports; no vanilla AI scheduler.
export function horizontal(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
export function nearest(points,pos,max=Infinity){let key=null,best=max;for(const [k,p] of Object.entries(points)){const d=horizontal(pos,p)+Math.abs(pos.y-p.y)*3;if(d<=best){best=d;key=k}}return key}
export function pathBetween(points,edges,from,to){
 if(!points[from]||!points[to])return null;if(from===to)return [from];
 const g=Object.fromEntries(Object.keys(points).map(k=>[k,[]]));
 for(const [a,b] of edges){if(!g[a]||!g[b])continue;const d=horizontal(points[a],points[b])+Math.abs(points[a].y-points[b].y);g[a].push([b,d]);g[b].push([a,d])}
 const costs=new Map([[from,0]]),prev=new Map(),open=new Set([from]),visited=new Set();
 while(open.size){let u=[...open].sort((x,y)=>costs.get(x)-costs.get(y))[0];open.delete(u);if(u===to){const route=[to];while(route[0]!==from)route.unshift(prev.get(route[0]));return route}if(visited.has(u))continue;visited.add(u);
  for(const [v,d] of g[u]){const n=costs.get(u)+d;if(!costs.has(v)||n<costs.get(v)){costs.set(v,n);prev.set(v,u);open.add(v)}}}
 return null;
}
export function planRoute(layout,from,to){const a=nearest(layout.waypoints,from,12),b=nearest(layout.waypoints,to,12);if(!a||!b)return null;const ids=pathBetween(layout.waypoints,layout.edges,a,b);if(!ids)return null;return [...ids.map(key=>({...layout.waypoints[key]})),{...to}].filter((p,i,a)=>!i||horizontal(p,a[i-1])>0.1||p.y!==a[i-1].y)}
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const unsafe=t=>!t||AIR.has(t)||/(?:water|lava|fire|cactus|magma|powder_snow|bed(?:_foot)?$|lanternmap:home_)/.test(t);
export function typeAt(dim,p){try{return dim.getBlock({x:Math.floor(p.x),y:Math.floor(p.y+1e-4),z:Math.floor(p.z)})?.typeId??null}catch{return null}}
function footY(y){return Math.floor(y+.06)}
export function clearAt(dim,p){
 const y=footY(p.y),a=typeAt(dim,{...p,y}),b=typeAt(dim,{...p,y:y+1}),floor=typeAt(dim,{...p,y:y-1});
 const archiveMarker=a==='lanternmap:survey_tag'&&Math.floor(p.x)===272&&y===-54&&Math.floor(p.z)===-323;
 return (AIR.has(a)||a==='minecraft:redstone_wire'||nativeHoldPlate(a)||archiveMarker)&&(AIR.has(b)||b==='lanternmap:wire_walkover')&&!unsafe(floor)
}
export function bodyClear(dim,p,r=.34){
 const y=footY(p.y),seen=new Set();
 for(const [dx,dz] of [[0,0],[-r,-r],[-r,r],[r,-r],[r,r]]){
  const q={x:Math.floor(p.x+dx),y,z:Math.floor(p.z+dz)},k=q.x+","+q.z;if(seen.has(k))continue;seen.add(k);if(!clearAt(dim,q))return false;
 }
 return true
}
export function clearLine(dim,from,to){if(Math.abs(from.y-to.y)>.24)return false;const n=Math.max(1,Math.ceil(horizontal(from,to)*4));for(let i=0;i<=n;i++){const t=i/n,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};if(!bodyClear(dim,p))return false}return true}
export function canSee(dim,from,to){const a={...from,y:from.y+1.5},b={...to,y:to.y+1.5};const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*3));for(let i=1;i<n;i++){const t=i/n;const v=typeAt(dim,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});if(!AIR.has(v))return false}return true}
const point=(x,y,z)=>({x:x+.5,y,z:z+.5});
const key=(x,y,z)=>x+","+y+","+z;
const coord=p=>[Math.floor(p.x),footY(p.y),Math.floor(p.z)];
// Bounded, actual block-based A*. Unlike nearest-waypoint routing this cannot choose an anchor through a wall.
// A resident may stop partly overlapping a small work crate. Escape only
// that existing overlap on the same loaded, supported floor; never enter a
// new obstruction, climb, teleport, cross a door/wall, or cross unsafe terrain.
const EGRESS_FIXTURES=new Set(['lanternmap:meal_crate','lanternmap:empty_crate','lanternmap:grain_crate','lanternmap:wood_trade_crate','lanternmap:parts_trade_crate','lanternmap:home_stool','lanternmap:trial_root','lanternmap:trial_light','lanternmap:trial_wind','lanternmap:trial_board','lanternmap:survey_tag','lanternmap:drain_marker','lanternmap:field_relic','lanternmap:gather_wood','lanternmap:gather_resin','lanternmap:gather_crystal']);
function fixtureContacts(dim,p){const y=footY(p.y),cells=new Set(),seen=new Set();
 for(const [dx,dz] of [[0,0],[-.34,-.34],[-.34,.34],[.34,-.34],[.34,.34]]){const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);if(unsafe(typeAt(dim,{x,y:y-1,z})))return null;for(let j=0;j<2;j++){const t=typeAt(dim,{x,y:y+j,z});if(!t)return null;if(AIR.has(t))continue;if(!EGRESS_FIXTURES.has(t))return null;cells.add(key(x,y+j,z));}}
 return cells;
}
export function fixtureExit(dim,from,to,allow=()=>true){const dist=horizontal(from,to);if(dist<.05||dist>1.25||Math.abs(from.y-to.y)>.15||!bodyClear(dim,to))return false;const start=fixtureContacts(dim,from);if(!start?.size)return false;
 const n=Math.max(6,Math.ceil(dist*8));for(let i=0;i<=n;i++){const t=i/n,p={x:from.x+(to.x-from.x)*t,y:from.y,z:from.z+(to.z-from.z)*t};if(!allow(p))return false;const contacts=fixtureContacts(dim,p);if(!contacts||[...contacts].some(k=>!start.has(k)))return false;}return true
}
export function fixtureExitPoint(dim,from,allow=()=>true){const [x,y,z]=coord(from);const candidates=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>point(x+dx,y,z+dz)).sort((a,b)=>horizontal(from,a)-horizontal(from,b));return candidates.find(p=>fixtureExit(dim,from,p,allow))??null}
export function* planWalkSteps(dim,from,to,{talk=false,maxNodes=480,nodesPerSlice=16,talkReach=2.6,allow=()=>true,allowStep=null}={}){
 const batch=Math.max(1,Math.min(64,nodesPerSlice));let checks=0,sliceStart=Date.now();const due=()=>Date.now()-sliceStart>=8;
 const underlying=dim,blocks=new Map();
 dim={getBlock(p){const k=key(p.x,p.y,p.z);if(!blocks.has(k)){let block;try{block=underlying.getBlock(p)}catch{}blocks.set(k,block?.typeId?{typeId:block.typeId}:null)}return blocks.get(k)}};
 let [sx,sy,sz]=coord(from);const [tx,ty,tz]=coord(to);let settling=null;
 if(!talk&&Math.abs(from.y-to.y)<=.24){
  const n=Math.max(1,Math.ceil(horizontal(from,to)*4));let clear=true;
  for(let i=0;i<=n;i++){const t=i/n,q={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
   if(!allow(q)||!bodyClear(dim,q)){clear=false;break}if(i>0&&(i%batch===0||due())){yield;sliceStart=Date.now()}
  }
  if(clear)return [{...to}]
 }
 const allowSegment=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*4));for(let i=1;i<=n;i++){const t=i/n;if(!allow({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}))return false}return true};
 const cache=new Map(),solid=(x,y,z)=>{const k=key(x,y,z);if(!cache.has(k))cache.set(k,allow(point(x,y,z))&&bodyClear(dim,point(x,y,z)));return cache.get(k)};
 const goals=new Set();
 for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=-1;dy<=1;dy++){
  if(!talk&&(dx!==0||dz!==0||dy!==0))continue;if(++checks%batch===0||due()){yield;sliceStart=Date.now()};const x=tx+dx,y=ty+dy,z=tz+dz,p=point(x,y,z);
  if(talk&&(Math.hypot(p.x-to.x,p.y-to.y,p.z-to.z)>talkReach||horizontal(p,to)<1.1||!canSee(dim,p,to)))continue;
  if(solid(x,y,z))goals.add(key(x,y,z))
 }
 if(!goals.size)return null;
 const escape=bodyClear(dim,from)?null:fixtureExitPoint(dim,from,allow);if(escape){[sx,sy,sz]=coord(escape);settling=escape;}
 if(!solid(sx,sy,sz)){
  // A resident can be caught one block above a walkable floor while falling.
  // Do not teleport or plan through an unverified cell: allow gravity to
  // settle onto the same column only if the actual footprint below is clear.
  const below={x:from.x,y:sy-1,z:from.z},center=point(sx,sy-1,sz);
  if(from.y-below.y<.15||from.y-below.y>1.15||!solid(sx,sy-1,sz)||!allowSegment(from,center)||!clearAt(dim,below))return null;
  // At a ledge or against a post, the exact footprint may overlap an existing
  // obstruction. Move toward the verified center within the same column only
  // when every obstruction on that short egress was already overlapped at start.
  if(!bodyClear(dim,below)){
   const blockedAt=p=>{const out=new Set();for(const dx of [-.34,.34])for(const dz of [-.34,.34])for(const y of [p.y,p.y+1]){const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),t=typeAt(dim,{x,y,z});if(!t)return null;if(!AIR.has(t))out.add(key(x,y,z))}return out};
   const initial=blockedAt(below);if(!initial||!initial.size||horizontal(below,center)>.75)return null;
   for(let i=1;i<=5;i++){const t=i/5,p={x:below.x+(center.x-below.x)*t,y:below.y,z:below.z+(center.z-below.z)*t},b=blockedAt(p);if(!clearAt(dim,p)||!b||[...b].some(k=>!initial.has(k)))return null}
  }
  sy--;settling=bodyClear(dim,below)?below:center;
 }
 const start=key(sx,sy,sz),scores=new Map([[start,0]]),prev=new Map(),open=[{x:sx,y:sy,z:sz,k:start,f:0,h:Infinity}],closed=new Set();
 const h=(x,y,z)=>Math.max(0,Math.abs(x-tx)+Math.abs(z-tz)-(talk?2:0))+Math.abs(y-ty)*1.2;
 const minx=Math.min(sx,tx)-16,maxx=Math.max(sx,tx)+16,minz=Math.min(sz,tz)-16,maxz=Math.max(sz,tz)+16;
 let count=0;
 while(open.length&&count<maxNodes){
  open.sort((a,b)=>b.f-a.f||b.h-a.h);const a=open.pop();if(closed.has(a.k))continue;closed.add(a.k);count++;if(count%batch===0||due()){yield;sliceStart=Date.now()};
  if(goals.has(a.k)){
   const route=[];let k=a.k;while(k!==start){const [x,y,z]=k.split(",").map(Number);route.unshift(point(x,y,z));k=prev.get(k)}
   if(!route.length)route.push(point(sx,sy,sz));else if(horizontal(from,point(sx,sy,sz))>.12&&!clearLine(dim,from,route[0]))route.unshift(point(sx,sy,sz));
   if(settling)route.unshift(settling);
   // Do not cut a wall at a corner; merge only straight segments with a verified body width.
   const merged=[];let last=from,idx=0;while(idx<route.length){let j=idx;for(let k=idx+1;k<route.length&&k<=idx+7;k++){if(due()){yield;sliceStart=Date.now()}if(!clearLine(dim,last,route[k])||!allowSegment(last,route[k]))break;j=k}merged.push(route[j]);last=route[j];idx=j+1;yield;sliceStart=Date.now()}
   if(!talk&&clearLine(dim,merged.at(-1),to)&&allowSegment(merged.at(-1),to)&&horizontal(merged.at(-1),to)>.1)merged.push({...to});
   return merged
  }
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=a.x+dx,z=a.z+dz;if(x<minx||x>maxx||z<minz||z>maxz)continue;
   for(const dy of [0,1,-1]){if(due()){yield;sliceStart=Date.now()}const y=a.y+dy,k=key(x,y,z);if(closed.has(k)||!solid(x,y,z)||!(dy!==0&&allowStep?allowStep(point(a.x,a.y,a.z),point(x,y,z)):allowSegment(point(a.x,a.y,a.z),point(x,y,z))))continue;
    // Up: headspace above current tile; down: headspace above lower destination.
    if(dy===1&&!AIR.has(typeAt(dim,{x:a.x,y:a.y+2,z:a.z})))continue;
    if(dy===-1&&!AIR.has(typeAt(dim,{x,y:a.y+1,z})))continue;
    const n=scores.get(a.k)+1+Math.abs(dy)*.5;if(n>=(scores.get(k)??Infinity))continue;scores.set(k,n);prev.set(k,a.k);{const estimate=h(x,y,z);open.push({x,y,z,k,f:n+estimate,h:estimate})};break
   }
  }
 }
 return null
}
// Synchronous wrapper for offline verification and small bounded probes; live actor
// movement consumes the generator across game ticks.
export function planWalk(dim,from,to,opts){const gen=planWalkSteps(dim,from,to,opts);let r=gen.next();while(!r.done)r=gen.next();return r.value}
export function faceToward(entity,wp){const loc=entity.location,dx=wp.x-loc.x,dz=wp.z-loc.z;if(Math.hypot(dx,dz)>.01)try{entity.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI})}catch{}}
// At a one-block stair the swept footprint legitimately straddles two floor heights.
// Check the destination footprint and upper-level body/head corridor, rather than
// requiring all corners to stand on the same height during the transition.
export function stepCorridor(dim,from,to){
 const dx=Math.abs(to.x-from.x),dz=Math.abs(to.z-from.z),dy=to.y-from.y;
 if(Math.hypot(dx,dz)>1.75||Math.min(dx,dz)>.38||Math.abs(dy)>1.15||Math.abs(dy)<.08||!bodyClear(dim,to))return false;
 const top=Math.max(Math.ceil(from.y-.06),Math.round(to.y));
 for(let i=0;i<=4;i++){const t=i/4,c={x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t};for(const x of [-.34,.34])for(const z of [-.34,.34])for(const y of [top,top+1])if(!AIR.has(typeAt(dim,{x:c.x+x,y,z:c.z+z})))return false}
 return true
}
export function nextMotion(entity,dim,wp){const loc=entity.location,d=horizontal(loc,wp);if(d<.08)return {ok:true};const vx=(wp.x-loc.x)/d,vz=(wp.z-loc.z)/d;
 const ahead={x:loc.x+vx*Math.min(.52,d),y:loc.y,z:loc.z+vz*Math.min(.52,d)};
 const delta=Math.round(wp.y-footY(loc.y));
 let hop=false;if(!bodyClear(dim,ahead)){if(delta>0&&bodyClear(dim,{...ahead,y:footY(loc.y)+1}))hop=true;else if(delta<0&&bodyClear(dim,{...ahead,y:footY(loc.y)-1})){}else if(fixtureExit(dim,loc,wp)){}else if(stepCorridor(dim,loc,wp)){hop=wp.y>loc.y+.12}else return {ok:false,reason:"blocked or unloaded"}}
 const speed=Math.min(.16,Math.max(.026,d*.19));try{const v=entity.getVelocity();entity.applyImpulse({x:vx*speed-v.x,y:hop?Math.max(0,.40-v.y):0,z:vz*speed-v.z});faceToward(entity,wp);return {ok:true}}catch(e){return {ok:false,reason:"motion API failed: "+e}}
}
export function stopMotion(entity){try{const v=entity.getVelocity();entity.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
