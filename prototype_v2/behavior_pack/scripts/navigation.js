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
export function typeAt(dim,p){try{return dim.getBlock({x:Math.floor(p.x),y:Math.floor(p.y),z:Math.floor(p.z)})?.typeId??null}catch(e){return null}}
export function clearAt(dim,p){const a=typeAt(dim,p),b=typeAt(dim,{...p,y:p.y+1}),floor=typeAt(dim,{...p,y:p.y-1});return AIR.has(a)&&AIR.has(b)&&floor!==null&&!AIR.has(floor)}
export function clearLine(dim,from,to){if(Math.abs(from.y-to.y)>1.25)return false;const d=horizontal(from,to);const n=Math.max(1,Math.ceil(d*2));for(let i=0;i<=n;i++){const t=i/n,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};if(!clearAt(dim,p))return false}return true}
export function nextMotion(entity,dim,wp){const loc=entity.location,d=horizontal(loc,wp);if(d<0.05)return {ok:false,reason:"zero segment"};const vx=(wp.x-loc.x)/d,vz=(wp.z-loc.z)/d;const ahead={x:loc.x+vx*.55,y:loc.y,z:loc.z+vz*.55};let hop=false;if(!clearAt(dim,ahead)){if(clearAt(dim,{...ahead,y:ahead.y+1}))hop=true;else return {ok:false,reason:"blocked or unloaded"}};const speed=Math.min(.18,Math.max(.06,d*.16));try{const v=entity.getVelocity();entity.applyImpulse({x:vx*speed-v.x,y:hop?Math.max(0,.36-v.y):0,z:vz*speed-v.z});entity.setRotation({x:0,y:Math.atan2(-vx,vz)*180/Math.PI});return {ok:true}}catch(e){return {ok:false,reason:"motion API failed: "+e}}}
export function stopMotion(entity){try{const v=entity.getVelocity();entity.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
