import {guideArea,guidePlayerArea} from "./guide.js";
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const EXPEDITION_SITES=["westOrchard","westInnGarden","streetShelter","eastGarden","eastOrchard"];
export const expeditionIntent=t=>typeof t==="string"&&/(?:冒険に?行|冒険に?い|冒険し|一緒に冒険|冒険に付き合|一緒に探索|散策し|散歩し|同行して|ついてきて|付いてきて)/.test(t)&&!/(?:行かない|いかない|しない|同行しない|中止|やめ|不要)/.test(t);
export function expeditionSite(sites,loc){return EXPEDITION_SITES.filter(k=>sites?.[k]?.position&&dist(loc,sites[k].position)>=5&&dist(loc,sites[k].position)<=35).sort((a,b)=>dist(loc,sites[a].position)-dist(loc,sites[b].position))[0]??null}
export function expeditionWilling(s,{tod,cargo=0,working=false}={}){
 return !!s&&Number.isFinite(tod)&&tod<11500&&s.needs.hunger<.72&&s.needs.fatigue<.72&&!cargo&&!working&&!["sleeping","sleeping_pending","waking_pending"].includes(s.action?.phase)
}
export function validExpedition(x){return x&&x.v===1&&["west","east"].includes(x.side)&&["follow","return"].includes(x.phase)&&typeof x.reached==="boolean"&&guideArea(x.side,x.origin)&&typeof x.reason==="string"&&x.reason.length<=100}
export function expeditionStep({a,npc,player,dest,tick,waitSince=null,paused=false,visible=true,danger=()=>false,tired=false}){
 if(!validExpedition(a)||!guideArea(a.side,npc)||danger(npc))return {kind:"stop",reason:"現在地の安全を確認できない"};
 if(a.phase==="return")return dist(npc,a.origin)<.8?{kind:"returned"}:{kind:"return"};
 if(!player||!guidePlayerArea(a.side,player)||danger(player)||!dest||tired)return {kind:"return",reason:"安全範囲・生活の都合で帰る"};
 const gap=dist(npc,player);
 if(gap>14||waitSince!==null&&tick-waitSince>=400)return {kind:"return",reason:"旅人と離れたため帰る"};
 if(dist(npc,dest)<3.5&&dist(player,dest)<4&&visible)return {kind:"reached"};
 if(paused||gap>8||!visible&&gap>5||waitSince!==null&&gap>5)return {kind:"wait",since:waitSince??tick};
 if(gap<=2.6&&visible)return {kind:"stay"};
 return {kind:"follow"};
}
