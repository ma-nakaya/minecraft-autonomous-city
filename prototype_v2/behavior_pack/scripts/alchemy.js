import {sendReadable} from './display_ja.js';
import {world,system} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {ALCHEMY_BENCH,ALCHEMY_RUNESTONE,ALCHEMY_ARCHIVE,ALCHEMY_GATE,ALCHEMY_POTION,ALCHEMY_EFFECT,ALCHEMY_DURATION,ALCHEMY_GATE_KEY,ALCHEMY_USE_KEY,ALCHEMY_READ_KEY,alchemyReady,gateDecision} from './alchemy_plan.js';
const NS='lanternmap:',init=NS+'initialized_v2',closed=NS+'alchemy_door',air='minecraft:air';
const exact=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z;
const survival=p=>{try{return p?.typeId==='minecraft:player'&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&['overworld','minecraft:overworld'].includes(p.dimension.id)&&p.getComponent('minecraft:health')?.currentValue>0}catch{return false}};
const say=(p,t)=>{try{sendReadable(p,'[錬金術] '+t)}catch{}};
const save=(key,value)=>{world.setDynamicProperty(key,value);return world.getDynamicProperty(key)===value};
const principal=p=>encodeURIComponent(p.name.normalize('NFC').toLowerCase());
function inSight(p,m){return survival(p)&&typeAt(p.dimension,m)===m.type&&Math.hypot(p.location.x-(m.x+.5),p.location.y-m.y,p.location.z-(m.z+.5))<=4.3&&visibleBlock(p,m,.5,4.6)}
export const alchemyBench=b=>!!b&&b.typeId===ALCHEMY_BENCH.type&&exact(b.location,ALCHEMY_BENCH);
export const alchemyBlock=b=>!!b&&[ALCHEMY_BENCH,ALCHEMY_RUNESTONE,ALCHEMY_ARCHIVE].some(m=>b.typeId===m.type&&exact(b.location,m));
export function alchemyActive(p){try{const until=p.getDynamicProperty(ALCHEMY_USE_KEY);return survival(p)&&Number.isFinite(until)&&until>Date.now()&&!!p.getEffect(ALCHEMY_EFFECT)}catch{return false}}
export function alchemyConsume(p){if(!survival(p)||world.getDynamicProperty(init)!==true)return false;try{p.addEffect(ALCHEMY_EFFECT,ALCHEMY_DURATION,{showParticles:false});const until=Date.now()+ALCHEMY_DURATION*50;p.setDynamicProperty(ALCHEMY_USE_KEY,until);if(!alchemyActive(p)){say(p,'薄明薬の効き目を確認できない。');return false}say(p,'薄明薬が効いた。60秒間、暗い場所と薬草房脇の地下書庫の光紋を調べられる。');return true}catch{return false}}
export const BREATHING_DURATION=900;
export const BREATHING_EFFECT='water_breathing';
export function breathingConsume(p){
 if(!survival(p)||world.getDynamicProperty(init)!==true)return false;
 try{
  const before=p.getEffect(BREATHING_EFFECT);
  if(!before||before.duration<BREATHING_DURATION-1)p.addEffect(BREATHING_EFFECT,BREATHING_DURATION,{showParticles:true});
  const after=p.getEffect(BREATHING_EFFECT);if(!after||after.duration<BREATHING_DURATION-2){say(p,'水の息の薬の効き目を確認できない。');return false}
  say(p,'水の息の薬が効いた。45秒間は水中で息ができる。海のヌシや敵からは守ってくれない。');return true
 }catch{return false}
}
try{system.beforeEvents.startup.subscribe(ev=>{ev.itemComponentRegistry.registerCustomComponent(NS+'alchemy_consume',{onConsume:e=>alchemyConsume(e.source)});ev.itemComponentRegistry.registerCustomComponent(NS+'breathing_consume',{onConsume:e=>breathingConsume(e.source)});console.log('[lanternmap] alchemy consume registered')})}catch{console.warn('[lanternmap] alchemy consume registration unavailable')}
function gateTypes(d){return ALCHEMY_GATE.map(c=>typeAt(d,c))}
export function alchemyStatus(){try{const d=world.getDimension('overworld');return {ready:alchemyReady(world),gate:world.getDynamicProperty(ALCHEMY_GATE_KEY)??null,types:gateTypes(d),bench:typeAt(d,ALCHEMY_BENCH),rune:typeAt(d,ALCHEMY_RUNESTONE),archive:typeAt(d,ALCHEMY_ARCHIVE)}}catch{return {ready:false,error:'unavailable'}}}
function openGate(p){const d=p.dimension;let raw=world.getDynamicProperty(ALCHEMY_GATE_KEY),r=gateDecision(raw,gateTypes(d),alchemyActive(p));if(r==='locked'){say(p,'光紋は眠っている。ユノの薬草作業台で樹脂と鉱晶を混ぜた薄明薬を飲んでから触れよう。');return true}if(r==='open'){say(p,'光紋の扉はすでに開いている。');return true}if(!['reserve','resume'].includes(r)){say(p,'扉の状態を確認できない。無理に動かさず休止する。');return true}
 if(r==='reserve'&&!save(ALCHEMY_GATE_KEY,'pending'))return true;
 for(const c of ALCHEMY_GATE){const b=d.getBlock(c);if(!b||![closed,air].includes(b.typeId))return true;if(b.typeId===closed)b.setType(air);if(typeAt(d,c)!==air)return true}
 if(!save(ALCHEMY_GATE_KEY,'open'))return true;say(p,'薄明の光に反応し、封じられた書庫の扉が開いた。');return true;
}
export function alchemyTap(p,b){try{if(!alchemyBlock(b)||!survival(p)||world.getDynamicProperty(init)!==true)return false;
 if(alchemyBench(b)){if(!inSight(p,ALCHEMY_BENCH))return false;say(p,'薬草作業台。朝焼けの薬：木の樹液1＋光る石1。水の息の薬：カラのかけら1＋カスミ花のはなびら1、または湖のしんじゅ貝2＋スズ草の花1（45秒間、水中で息ができる）。作業台を使って調合しよう。カラは地下の虫、花は地上のカスミ野。');return true}
 if(!alchemyReady(world))return false;
 if(exact(b.location,ALCHEMY_RUNESTONE)&&inSight(p,ALCHEMY_RUNESTONE))return openGate(p);
 if(exact(b.location,ALCHEMY_ARCHIVE)&&inSight(p,ALCHEMY_ARCHIVE)){
  if(gateDecision(world.getDynamicProperty(ALCHEMY_GATE_KEY),gateTypes(p.dimension),false)!=='open'){say(p,'扉を開けて調査しよう。');return true}
  const k=ALCHEMY_READ_KEY+'.'+principal(p);const prior=world.getDynamicProperty(k);if(prior!==undefined&&prior!==true){say(p,'調査記録の確認が必要。');return true}if(prior===true){say(p,'薬草房の古い書庫は調査済み。');return true}if(save(k,true))say(p,'ユノの書庫：天空の島がまだ地上と行き来していた時代、旅人は灯の薬で暗い回廊を渡ったらしい。記録を手帳に残した。');return true
 }
 return false}catch{return false}}
export function alchemyJournal(p){try{return world.getDynamicProperty(ALCHEMY_READ_KEY+'.'+principal(p))===true?'薄明の書庫：調査済み':'薄明の書庫：未調査'}catch{return '薄明の書庫：確認不能'}}
