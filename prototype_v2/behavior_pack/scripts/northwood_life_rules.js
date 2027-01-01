export const lifeTag=(s,r)=>'northlife:'+s.id+':'+r.gen;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const coord=q=>Math.floor(q.x)+','+Math.floor(q.z);
export const allowed=(area,q,tol=.9)=>{const y=area.get(coord(q));return Number.isFinite(y)&&Math.abs(q.y-y)<=tol};
export const center=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
export function escapeGoal(area,from,threat,neighbors=[]){
 const rows=[];for(const [code,y] of area){const [x,z]=code.split(',').map(Number),q={x:x+.5,y,z:z+.5},d=distance(q,from);if(d>=1.2&&d<=4.5&&distance(q,threat)>distance(from,threat)+.5&&neighbors.every(v=>distance(q,v)>=1.15))rows.push({q,score:distance(q,threat)-d*.3-Math.abs(q.y-from.y)*.15})}
 return rows.sort((a,b)=>b.score-a.score)[0]?.q??null;
}
export const hungry=(r,now)=>r.lastMeal===0||now-r.lastMeal>60000;
export const initialStrike=()=>({target:null,until:0,cooldown:0});
export function strike(m,now,target,range,visible,inside){
 if(m.until>0){if(now<m.until)return {kind:'warn',m};return {kind:target===m.target&&inside&&visible&&range<=2.4?'hit':'miss',m:{target:null,until:0,cooldown:now+28}}}
 if(!target||!inside)return {kind:'idle',m};
 if(now<m.cooldown)return {kind:'cooldown',m};
 return range<=2.4&&visible?{kind:'tell',m:{target,until:now+12,cooldown:0}}:{kind:'pursue',m};
}
