// Verified, local guide destinations and a small, deterministic co-op escort rule.
// The model selects purpose/site; only the server accepts, starts, waits or completes.
import {distance} from "./engine.js";
import {resolveSite} from "./destinations.js";
export const GUIDE_PLACES=Object.freeze({
 firstWorkbench:{label:"広場の作業台",detail:"結び笛を作れる共用の作業台",side:"west"},
 westCargoWest:{label:"旧荷車路の保守記録",detail:"荷運び機・保守札を調べられる場所",side:"west"},
 westCargoSouth:{label:"旧荷車路南側",detail:"荷運び機の路線を確認する場所",side:"west"},
 workshopYard:{label:"工房の作業場",detail:"ミツの仕事場の外側",side:"west"},
 dispatchYard:{label:"街道の荷運び拠点",detail:"オルの事務所そば",side:"west"},
 westBridgeBank:{label:"旧橋の西側",detail:"橋の手前から街道を観察する場所",side:"west"},
 streetShelter:{label:"街道の休憩所",detail:"住民の施工状況を示す青い掲示札",side:"west"},
 westMarket:{label:"南の街路",detail:"市場の近く",side:"west"},
 westInnGarden:{label:"宿の庭",detail:"宿の周辺",side:"west"},
 westOrchard:{label:"西の果樹園",detail:"果樹のある広場",side:"west"},
 eastWarehouseGate:{label:"旧宿場の倉庫入口",detail:"東側の倉庫入口",side:"east"},
 eastDepotGate:{label:"旧宿場の荷運び入口",detail:"東側の荷運び施設",side:"east"},
 eastBeaconStreet:{label:"灯塔への街路",detail:"灯塔の入口に近い街路",side:"east"},
 eastOrchard:{label:"東の果樹園",detail:"東側の果樹園",side:"east"},
 eastGarden:{label:"東の庭",detail:"薬草房の外側の庭",side:"east"}
});
export function sideAt(p){return p?.x<=36?"west":p?.x>=58?"east":null}
export function guideArea(side,p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.y>=70.85&&p.y<=72.1&&p.z>=-25&&p.z<=25&&(side==="west"?p.x>=-22&&p.x<=36:side==="east"?p.x>=58&&p.x<=97:false)}
export function guidePlayerArea(side,p){return !!p&&p.y>=70&&p.y<=74&&guideArea(side,{...p,y:71})}
export function guideSites(sites,location,dangerAt=()=>false){
 const side=sideAt(location),out={};if(!guideArea(side,location))return out;
 for(const [id,s] of Object.entries(GUIDE_PLACES)){const p=sites[id];if(p&&s.side===side&&guideArea(side,p)&&!dangerAt(p)&&distance(location,p)<=40)out[id]={label:s.label,detail:s.detail,position:p}}
 return out
}
export function guideDestination(dim,base,id,side,dangerAt=()=>false){
 const info=GUIDE_PLACES[id];if(!info||info.side!==side)return null;
 const p=resolveSite(dim,base,id,{dangerAt});return p&&guideArea(side,p)&&!dangerAt(p)?p:null
}
export const FOLLOW_MAX=6,RESUME_MAX=4.5,ARRIVAL_NPC=.78,ARRIVAL_PLAYER=4,WAIT_TICKS=20*20;
export function escortDecision({npc,player,destination,tick,waitSince=null,paused=false,visible=true,side,dangerAt=()=>false}){
 if(!npc||!player||!destination||!guideArea(side,npc)||!guidePlayerArea(side,player)||!guideArea(side,destination)||dangerAt(npc)||dangerAt(player))return {kind:"cancel",reason:"安全な案内範囲を外れました"};
 const gap=distance(npc,player);
 if(distance(npc,destination)<=ARRIVAL_NPC&&distance(player,destination)<=ARRIVAL_PLAYER&&visible)return {kind:"arrived"};
 if(waitSince!==null&&tick-waitSince>=WAIT_TICKS)return {kind:"cancel",reason:"同行者を待ちましたが合流できませんでした"};
 if(paused||gap>FOLLOW_MAX||(!visible&&gap>3.5)||(waitSince!==null&&gap>RESUME_MAX)||distance(npc,destination)<=ARRIVAL_NPC)return {kind:"wait",since:waitSince??tick};
 return {kind:"walk"}
}
export function guideControl(text,{allowShort=false}={}){
 const m=String(text??"").trim().replace(/[。！!？?]+$/,"");
 if(["案内中止","案内を中止","案内をやめて","案内キャンセル","案内をキャンセル"].includes(m))return "cancel";
 if(["案内を待って","案内待って","案内を一時停止"].includes(m)||(allowShort&&["待って","ちょっと待って","少し待って"].includes(m)))return "pause";
 if(["案内を再開","案内再開","案内を続けて"].includes(m))return "resume";
 return null
}


// When a player names a real destination and clearly asks for an escort, bind
// the location deterministically before asking the resident whether to accept.
const GUIDE_ALIASES=Object.freeze({
 westCargoWest:["旧荷車路の保守記録","保守区画の記録","保守区画","保守記録","保守札","荷運び機","旧荷車路"],
 westCargoSouth:["旧荷車路南側","荷車路南","荷運び路南側"],workshopYard:["工房の作業場","工房","作業場"],
 dispatchYard:["街道の荷運び拠点","荷運び拠点","街道事務所","オルの事務所"],westBridgeBank:["旧橋の西側","旧橋","橋の手前"],
 streetShelter:["街道の休憩所","休憩所","施工現場"],westMarket:["南の街路","市場"],westInnGarden:["宿の庭","宿屋","宿"],westOrchard:["西の果樹園","果樹園"],
 eastWarehouseGate:["旧宿場の倉庫入口","倉庫入口","倉庫"],eastDepotGate:["旧宿場の荷運び入口","荷運び施設"],
 eastBeaconStreet:["灯塔への街路","灯塔"],eastOrchard:["東の果樹園","果樹園"],eastGarden:["東の庭","薬草房","庭"]
});
const explicitAsk=t=>/(?:案内して|案内を?お願い|案内を?頼|まで案内|案内よろしく|連れて[い行]って|つれて[い行]って)/.test(t)&&!/(?:案内しないで|案内は不要|案内しなくて|案内しない|案内中止)/.test(t);
export const guideRequestIntent=t=>typeof t==="string"&&explicitAsk(t);
function namedSite(text,offered){
 let best=0,keys=[];
 for(const [id,site] of Object.entries(offered??{})){
  const labels=[site.label,...(GUIDE_ALIASES[id]??[])].filter(x=>typeof x==="string"&&text.includes(x));
  const score=Math.max(0,...labels.map(x=>x.length));if(!score)continue;
  if(score>best){best=score;keys=[id]}else if(score===best){keys.push(id)}
 }
 return keys.length===1?keys[0]:null
}
export function explicitGuideRequest(text,offered,recipient,previousOffer=""){
 if(typeof text!=="string"||!recipient?.startsWith("player:"))return null;
 const m=text.trim(),offer=typeof previousOffer==="string"?previousOffer:"";
 let site;
 if(explicitAsk(m))site=namedSite(m,offered);
 // A short yes is only an acceptance if the last actual utterance made an offer
 // naming one eligible site. Never infer consent from unrelated dialogue.
 if(!site&&(/^(?:はい|うん|お願い(?:します)?|ぜひ|いいよ|頼む)[。！!、\s]*$/.test(m)||explicitAsk(m))&&/(?:案内しようか|案内できる|案内しましょうか|案内してあげようか|連れて[い行]こうか|一緒に[い行]く[？?])/.test(offer))site=namedSite(offer,offered);
 if(!site)return null;
 return {site,recipient,label:offered[site].label}
}
