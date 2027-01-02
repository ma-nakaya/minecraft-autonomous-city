import {MARKERS,STORY_KEY,readStory,checkedMarker,inspectStoryMarker} from './story_chapter.js';
import {typeAt,canSee} from './navigation.js';
const INIT='lanternmap:initialized_v2',NS='lanternmap:',AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
export const SURVEY_TYPE=NS+'survey_tag',SURVEY_KEY=NS+'survey.tag.v1.';
const P=(x,y,z)=>({x,y,z});
export const SURVEYS=Object.freeze([
 {id:'overlook',pos:P(28,72,-8),support:NS+'metal'},
 {id:'cargo',pos:P(6,72,-20),support:NS+'metal'},
 {id:'ridge',pos:P(40,72,24),support:NS+'stone'},
 {id:'bridge',pos:P(34,72,-2),support:NS+'metal'},
 {id:'east',pos:P(94,71,-13),support:NS+'ground'}
]);
const exact=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const marker=id=>MARKERS.find(m=>m.id===id);
export function visibleBlock(player,pos,centerY=.35,max=4.5){
 try{
  const a={...player.location,y:player.location.y+1.45},b={x:pos.x+.5,y:pos.y+centerY,z:pos.z+.5},n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*4);
  if(!near(a,b,max))return false;
  for(let i=1;i<n;i++){const t=i/n,q={x:Math.floor(a.x+(b.x-a.x)*t),y:Math.floor(a.y+(b.y-a.y)*t),z:Math.floor(a.z+(b.z-a.z)*t)};
   if(!exact(q,pos)){const t=typeAt(player.dimension,q);if(!AIR.has(t)&&t!=='lanternmap:wire_walkover')return false}
  }
  return true;
 }catch{return false}
}
export function surveyBlock(b){return !!(b?.typeId===SURVEY_TYPE&&SURVEYS.some(x=>exact(b.location,x.pos)))}
export function installSurveys(world,dim,players){
 if(world.getDynamicProperty(INIT)!==true||!over(dim))return {installed:0,total:SURVEYS.length};
 for(const site of SURVEYS){
  try{
   const m=marker(site.id),k=SURVEY_KEY+site.id,old=world.getDynamicProperty(k);
   if(old!==undefined||!players.some(p=>p.dimension.id===dim.id&&near(p.location,m.anchor,18)))continue;
   if(!checkedMarker(dim,m)||typeAt(dim,{...site.pos,y:site.pos.y-1})!==site.support||!AIR.has(typeAt(dim,site.pos)))continue;
   if(dim.getEntities({location:{x:site.pos.x+.5,y:site.pos.y+.4,z:site.pos.z+.5},maxDistance:1.15}).length)continue;
   const b=dim.getBlock(site.pos);if(!b||!AIR.has(b.typeId))continue;
   world.setDynamicProperty(k,'pending');if(world.getDynamicProperty(k)!=='pending'||!AIR.has(b.typeId))continue;
   b.setType(SURVEY_TYPE);if(typeAt(dim,site.pos)===SURVEY_TYPE)world.setDynamicProperty(k,'installed');
  }catch{}
 }
 return {installed:SURVEYS.filter(x=>world.getDynamicProperty(SURVEY_KEY+x.id)==='installed'&&typeAt(dim,x.pos)===SURVEY_TYPE).length,total:SURVEYS.length};
}
export function surveyTap(world,p,b){
 try{
  if(world.getDynamicProperty(INIT)!==true||!over(p.dimension)||!surveyBlock(b))return false;
  const x=SURVEYS.find(v=>exact(b.location,v.pos)),m=marker(x.id);
  if(world.getDynamicProperty(SURVEY_KEY+x.id)!=='installed'||typeAt(p.dimension,x.pos)!==SURVEY_TYPE||typeAt(p.dimension,{...x.pos,y:x.pos.y-1})!==x.support||!visibleBlock(p,x.pos,.35)||!near(p.location,m.anchor,3.5))return false;
  return inspectStoryMarker(world,p,x.id);
 }catch{return false}
}
export function surveyCue(world,p){
 try{
  if(world.getDynamicProperty(INIT)!==true||!over(p.dimension))return null;
  const s=readStory(world.getDynamicProperty(STORY_KEY)),r=s.players.find(x=>x.principal===p.name.normalize('NFC').toLowerCase());
  for(const x of SURVEYS){
   const m=marker(x.id);
   if(r?.observed.includes(x.id)||!near(p.location,m.anchor,3.5)||world.getDynamicProperty(SURVEY_KEY+x.id)!=='installed'||typeAt(p.dimension,x.pos)!==SURVEY_TYPE||typeAt(p.dimension,{...x.pos,y:x.pos.y-1})!==x.support||!checkedMarker(p.dimension,m)||!visibleBlock(p,x.pos,.35))continue;
   try{p.spawnParticle(NS+'opening_glint',{x:x.pos.x+.5,y:x.pos.y+.95,z:x.pos.z+.5})}catch{}
   return m.title+'：青い調査札をタップ';
  }
 }catch{}
 return null;
}
