export function springViewCandidate(head,view,target,max=8,radius=.55){
 if(!head||!view||!target||![head,view,target].every(p=>[p.x,p.y,p.z].every(Number.isFinite)))return null;
 const n=Math.hypot(view.x,view.y,view.z);if(n<.01)return null;
 const v={x:target.x-head.x,y:target.y-head.y,z:target.z-head.z},distance=Math.hypot(v.x,v.y,v.z),along=(v.x*view.x+v.y*view.y+v.z*view.z)/n;
 if(along<=0||distance>max||Math.sqrt(Math.max(0,distance*distance-along*along))>radius)return null;
 return distance;
}
export function springViewClear(head,target,read,fish){
 const d=Math.hypot(head.x-target.x,head.y-target.y,head.z-target.z),n=Math.ceil(d*6);for(let i=1;i<=n;i++){
  const t=i/n,q={x:head.x+(target.x-head.x)*t,y:head.y+(target.y-head.y)*t,z:head.z+(target.z-head.z)*t},v=read(q);
  if(v!=='minecraft:air'&&!(fish&&['minecraft:water','minecraft:flowing_water'].includes(v)))return false;
 }return true
}
