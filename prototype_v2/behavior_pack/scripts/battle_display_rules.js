export const PRESENTATIONS=Object.freeze({
 final:{title:"巡り手の長 レグナ",subtitle:"最後の装置"},
 hollow:{title:"巡り手の番人",subtitle:"忘れられた研究所"},
 trial:{title:"古門の守り手",subtitle:"灯里・地図継ぎの試練"},
 abyss:{title:"遠潮の巨影",subtitle:"遠潮海・深き水の異形"},
 outer:{title:"外縁の追跡群",subtitle:"未踏の大地"},
 rare:{title:"ヨイカムイ",subtitle:"北の森・まれなヌシ"},
 dispatch:{title:"巡り手の使い",subtitle:"泉の森・見張り所"},
 camp:{title:"旧街道のヨルガラ",subtitle:"北の森・野営地"}
});
const valid=e=>e&&typeof e.id==="string"&&Number.isFinite(e.hp)&&Number.isFinite(e.max)&&e.hp>0&&e.max>0&&e.hp<=e.max;
export function validFrame(f){return !!f&&Object.hasOwn(PRESENTATIONS,f.kind)&&typeof f.key==="string"&&f.key.length>0&&Array.isArray(f.enemies)&&f.enemies.length>0&&f.enemies.length<=12&&f.enemies.every(valid)&&new Set(f.enemies.map(e=>e.id)).size===f.enemies.length&&typeof f.warning==="string"}
const bar=(hp,max)=>{const n=Math.min(12,Math.max(1,Math.ceil(hp/max*12)));return "["+"|".repeat(n)+".".repeat(12-n)+"] "+Math.ceil(hp)+"/"+Math.ceil(max)};
export function frameLine(f){
 if(!validFrame(f))return null;
 const hp=f.enemies.reduce((a,e)=>a+e.hp,0),max=f.enemies.reduce((a,e)=>a+e.max,0);
 const name=f.kind==="outer"?"追跡中 "+f.enemies.length+"体":f.kind==="camp"?"ヨルガラ "+f.enemies.length+"体":PRESENTATIONS[f.kind].title;
 return name+" "+bar(hp,max)+(f.warning?" | "+f.warning:"");
}
export function chooseFrame(frames,previous){
 // Prefer a continuing encounter even if an additional adversary emerges.
 const eligible=frames.filter(f=>validFrame(f)&&(!["outer","camp"].includes(f.kind)||f.enemies.length>=2||previous?.key===f.key));
 return eligible.find(f=>f.key===previous?.key)??eligible.sort((a,b)=>["final","abyss","trial","hollow","dispatch","rare","outer","camp"].indexOf(a.kind)-["final","abyss","trial","hollow","dispatch","rare","outer","camp"].indexOf(b.kind))[0]??null;
}
export function advanceDisplay(previous,frames){
 const frame=chooseFrame(frames,previous);
 if(!frame)return {state:null,clear:!!previous,start:false,line:null};
 const state={kind:frame.kind,key:frame.key};
 // Rich HUD gauge tracks one target (the frame's first enemy), never a summed
 // pool; group frames already carry their count in the heading name.
 const target=frame.enemies[0],name=frame.kind==='outer'?'追跡中 '+frame.enemies.length+'体':frame.kind==='camp'?'ヨルガラ '+frame.enemies.length+'体':PRESENTATIONS[frame.kind].title;
 return {state,clear:false,start:previous?.key!==frame.key,line:frameLine(frame),title:PRESENTATIONS[frame.kind],hud:{hp:target.hp,max:target.max,target:target.id,others:frame.enemies.length-1,heading:name+'  '+Math.ceil(target.hp)+'/'+Math.ceil(target.max),warning:frame.warning}};
}
