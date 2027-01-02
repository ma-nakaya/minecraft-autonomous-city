import {BASIC_RECIPE_GUIDE,MATERIAL_GUIDE} from './recipe_reference.js';
import {sendReadable} from './display_ja.js';
import {hungerSnapshot,emergencyHunger,writeHunger} from './hunger_rules.js';
import {visibleBlock} from './investigation.js';
import {typeAt} from './navigation.js';
export const REST_KEY='lanternmap:inn_rest.until.v1',REST_TICKS=100,REST_COOLDOWN_MS=120000;
const NS='lanternmap:',restPos={x:-16,y:71,z:-5};
const signs=[{x:-12,y:73,z:-3,type:NS+'inn_sign',text:'【旅人宿】食卓の隣の腰掛けをタップして休憩。空腹がひどい時は軽食もとれます。5秒動かずにいると負傷を少し回復します。'},{x:12,y:73,z:-3,type:NS+'workshop_sign',text:'【工房】奥の工作台で、木材や素材から建材・ランプ・道具を実際にクラフトできます。'}];
let moreFacilities=()=>({rests:[],signs:[]});export function configureGroundFacilities(source){moreFacilities=source;}
const same=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z;
export const artisanBench=b=>b?.typeId===NS+'home_artisan_bench';
export const restSeat=b=>b?.typeId===NS+'home_stool'&&[restPos,...moreFacilities().rests].some(pos=>same(b.location,pos));
export const facilitySign=b=>[...signs,...moreFacilities().signs].find(s=>b?.typeId===s.type&&same(b.location,s))??null;
export function facilitySignTap(p,b){const s=facilitySign(b);if(!s||!visibleBlock(p,s,.55,4))return false;sendReadable(p,s.text+(s.type===NS+'workshop_sign'?"\n"+BASIC_RECIPE_GUIDE+"\n"+MATERIAL_GUIDE:""));return true}
// Authenticated player.name is stable across reconnect, unlike runtime actor IDs.
function restPrincipal(p){const n=p?.name;if(typeof n!=='string'||!n.trim()||n.length>128||/[\u0000-\u001f\u007f|]/.test(n))throw Error('invalid rest principal');return 'p:'+n.normalize('NFC').toLowerCase()}
function restLedger(w){const raw=w.getDynamicProperty(REST_KEY);if(raw===undefined)return {};const v=JSON.parse(raw);if(!v||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).length>512||Object.entries(v).some(([k,t])=>!k.startsWith('p:')||!Number.isSafeInteger(t)||t<0))throw Error('invalid rest ledger');return v}
export function restCooldown(w,p){try{return restLedger(w)[restPrincipal(p)]??null}catch{return undefined}}
function recordRest(w,p,now){const entries=Object.fromEntries(Object.entries(restLedger(w)).filter(([,t])=>t>now)),key=restPrincipal(p);if(Object.hasOwn(entries,key)||Object.keys(entries).length>=512)return false;entries[key]=now+REST_COOLDOWN_MS;const raw=JSON.stringify(entries);w.setDynamicProperty(REST_KEY,raw);return w.getDynamicProperty(REST_KEY)===raw}
const say=(p,s)=>{try{sendReadable(p,s)}catch{}};
export function createInnRest({world,system,ready=()=>true,now=()=>Date.now(),visible=visibleBlock,at=typeAt}){
 const pending=new Map();
 const restName=seat=>same(seat,{x:526,y:-56,z:121})?'森の休憩所':'旅人宿';
 const snapshot=(p,seat=restPos)=>{try{
  if(!ready()||!p||p.isValid===false||!['overworld','minecraft:overworld'].includes(p.dimension.id)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return null;
  const c=p.getComponent('minecraft:health'),hp=c?.currentValue,max=c?.effectiveMax??c?.defaultValue;
  if(!Number.isFinite(hp)||!Number.isFinite(max)||hp<=0||hp>max||!restSeat({typeId:at(p.dimension,seat),location:seat})||!visible(p,seat,.35,2.5))return null;
  return {c,hp,max,hunger:hungerSnapshot(p),pos:{...p.location}};
 }catch{return null}};
 function request(p,b){
  if(!restSeat(b))return false;
  const seat={...b.location},s=snapshot(p,seat);if(!s){say(p,restName(seat)+'の休憩席に近づいてください。');return true}
  let key;try{key=restPrincipal(p)}catch{return true}if(pending.has(key))return true;
  try{const next=restCooldown(world,p),t=now();if(next===undefined||next>t){say(p,'休憩はしばらくしてから再利用できます。');return true}}catch{return true}
  if(s.hp>=s.max&&emergencyHunger(s.hunger)===null){say(p,'体力は十分です。休憩の必要はありません。');return true}
  pending.set(key,{p,id:p.id,hp:s.hp,pos:s.pos,seat,until:system.currentTick+REST_TICKS});
  say(p,'['+restName(seat)+'] 5秒間、席のそばで動かず休憩してください。');return true;
 }
 function tick(){
  if(!pending.size)return;
  const ids=new Set(world.getAllPlayers().map(p=>p.id));
  for(const [id,r] of pending){const p=r.p,s=ids.has(r.id)?snapshot(p,r.seat):null;
   if(!s||s.hp<r.hp||Math.hypot(s.pos.x-r.pos.x,s.pos.y-r.pos.y,s.pos.z-r.pos.z)>.65){pending.delete(id);say(p,'休憩を中断しました。');continue}
   if(system.currentTick<r.until)continue;pending.delete(id);
   if(s.hp>=s.max&&emergencyHunger(s.hunger)===null){say(p,'体力は十分です。');continue}
   try{const t=now(),old=restCooldown(world,p);if(old===undefined||old>t||!recordRest(world,p,t))continue;
    const target=Math.min(s.max,s.hp+4);if(s.hp<target)s.c.setCurrentValue(target);const food=emergencyHunger(s.hunger);if(food!==null&&writeHunger(s.hunger,food))say(p,'['+restName(r.seat)+'] 軽食で空腹が少し回復した。もっと食べるには共同商店へ。');
    if(s.hp<target&&s.c.currentValue>=target)say(p,'['+restName(r.seat)+'] 休憩で体力を回復しました。');
   }catch{say(p,'休憩の結果を確認できませんでした。')}
  }
 }
 system.runInterval(tick,5);
 return {request,tick,pending:()=>pending.size};
}

