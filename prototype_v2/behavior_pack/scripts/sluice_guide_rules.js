// An authored guidance sign is not a solution flag. Install only at the surveyed
// air cell with its original wall and investigation marker still present.
export const GUIDE=Object.freeze({pos:Object.freeze({x:170,y:-50,z:-174}),support:Object.freeze({x:169,y:-50,z:-174}),tag:Object.freeze({x:170,y:-51,z:-174}),type:'minecraft:wall_sign',facing:5,text:'ふたつの盤を\n同時に押そう\n重り・仲間も\n使えるよ'});
export function guideRead(raw){if(raw===undefined)return {v:1,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&['pending','done'].includes(s.phase)?s:null}catch{return null}}
const base=o=>o?.support==='lanternmap:stone'&&o?.old==='lanternmap:survey_tag';
const sign=o=>o?.type===GUIDE.type&&o.facing===GUIDE.facing&&o.sign===true;
export const guideVerified=o=>base(o)&&sign(o)&&o.text===GUIDE.text&&o.waxed===true;
export function guideDecision(s,o){
 if(!s)return 'corrupt';if(!o||!o.type||!o.support||!o.old)return 'unobserved';if(!base(o))return 'conflict';
 if(s.phase==='done')return guideVerified(o)?'verified':'conflict';
 if(s.phase==='new')return o.type==='minecraft:air'?'reserve':'conflict';
 if(s.phase==='pending')return o.type==='minecraft:air'||sign(o)&&(o.text===''||o.text===GUIDE.text)&&(!o.waxed||o.text===GUIDE.text)?'resume':'conflict';
 return 'corrupt'
}
