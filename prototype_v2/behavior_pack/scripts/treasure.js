import {MEADOW_CAVE,MEADOW_CAVE_KEY} from './meadow_cave_plan.js';
import {GROUND_WINDRIDGE as WINDRIDGE,GROUND_WINDRIDGE_SHA as WINDRIDGE_SHA} from './ground_windridge_plan.js';
import {journal as tileJournal} from './coast_rules.js';
const WINDRIDGE_KEY='lanternmap:ground_tile.windridge_07.v1';
import {sendReadable} from './display_ja.js';
import {physicalReward,claimPhysical} from './physical_treasure_rules.js';
import {WRECK_PLAN,WRECK_KEY} from './wreck_plan.js';
import {exactRecord} from './exact_site_rules.js';
const CHESTS=[
 {id:"inn",x:-20,y:71,z:-18,hint:"西の宿の裏手、北風の通る路地。",key:"bronze"},
 {id:"forge",x:4,y:71,z:-14,hint:"工房の外壁沿い。道具を置く場所とは少し離れている。"},
 {id:"store",x:-18,y:71,z:8,hint:"西側の倉庫、入口から見えづらい隅。",locked:"bronze"},
 {id:"ridge",x:42,y:71,z:25,hint:"南の迂回路の岩陰。橋を渡らなくても届く。",key:"silver"},
 {id:"east",x:67,y:71,z:-16,hint:"対岸の住居より北、建物の裏。"},
 {id:"depot",x:87,y:71,z:19,hint:"対岸の倉庫の外、南側の狭い隙間。",locked:"silver"},
 {id:"cargo",x:18,y:71,z:-17,hint:"古い貨物線の近く、線路と工房の間。"},
 {id:"east_workshop",x:455,y:-51,z:110,hint:"東の街道、古い荷物工房の倉。",requires:"lanternmap:east.workshop.gate.v1"},
 {id:"wreck_cabin",x:WRECK_PLAN.cache[0],y:WRECK_PLAN.cache[1],z:WRECK_PLAN.cache[2],hint:"沈んだ荷船。折れた帆柱の裏、残った船室に箱がある。水の息の薬が役立つ。",site:WRECK_KEY,underwater:true,relic:"古い羅針盤"},
 {id:"meadow_wayfarer_cave",x:MEADOW_CAVE.cache[0],y:MEADOW_CAVE.cache[1],z:MEADOW_CAVE.cache[2],hint:"草原の北の道。岩と茂みに隠れた横穴の奥、昔の旅人の忘れ物。",site:MEADOW_CAVE_KEY,relic:"旅人の記念札"},
 {id:"windridge_shelter",x:WINDRIDGE.cache[0],y:WINDRIDGE.cache[1],z:WINDRIDGE.cache[2],hint:"風切りの丘の南の谷道。岩の重なった奥に旅人の忘れ物がある。",site:WINDRIDGE_KEY,relic:"風見の旅札"}
];
export {CHESTS};
export const TAG="lanternmap:treasure.v1";
const WATER=new Set(["minecraft:water","minecraft:flowing_water"]);
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const FLOOR=new Set(["lanternmap:ground","lanternmap:stone","lanternmap:path","lanternmap:beam","lanternmap:metal","lanternmap:plaster","lanternmap:moss"]);
const KEYS={bronze:"古銅の鍵",silver:"銀縁の鍵"};
const RELICS=["風紋の石片","擦れた銘板","蒼い硝子片","真鍮の歯車","緋色の封蝋","星模様の陶片","遠い街の旅札"];
function authoredReady(world,c){return (!c.requires||world.getDynamicProperty(c.requires)==="open")&&(!c.site||c.site===MEADOW_CAVE_KEY&&exactRecord(world.getDynamicProperty(c.site),MEADOW_CAVE)?.phase==='complete'||c.site===WRECK_KEY&&exactRecord(world.getDynamicProperty(c.site),WRECK_PLAN)?.phase==="complete"||c.site===WINDRIDGE_KEY&&tileJournal(world.getDynamicProperty(c.site),WINDRIDGE_SHA,WINDRIDGE.volumes.length)?.phase==="complete")}
function type(c){return c.locked?"lanternmap:locked_cache":"lanternmap:cache"}
function block(d,p){try{return d.getBlock({x:p.x,y:p.y,z:p.z})}catch{return null}}
function typeAt(d,p){return block(d,p)?.typeId}
function offset(c,dx,dy,dz){return {x:c.x+dx,y:c.y+dy,z:c.z+dz}}
function walkable(d,p){return AIR.has(typeAt(d,p))&&AIR.has(typeAt(d,offset(p,0,1,0)))&&FLOOR.has(typeAt(d,offset(p,0,-1,0)))}
function clearPlacement(d,c){
 return walkable(d,c)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>walkable(d,offset(c,x,0,z)));
}
// Installation retries only when unloaded. A previously installed box is never recreated if removed.
export function installTreasureBoxes(world,dim){
 for(const c of CHESTS){
  const marker=TAG+".installed."+c.id;
  if(!authoredReady(world,c))continue;
  try{
   if(world.getDynamicProperty(marker)===true)continue;
   const b=block(dim,c);if(!b)continue;
   if(b.typeId===type(c)){world.setDynamicProperty(marker,true);continue}
   if(c.requires||c.site)continue; // authored site caches are installed only by the exact-site migration
   if(!clearPlacement(dim,c))continue;
   if(typeof dim.getEntities==="function"&&dim.getEntities({location:{x:c.x+.5,y:c.y+.5,z:c.z+.5},maxDistance:1.5}).length)continue;
   b.setType(type(c));
   if(typeAt(dim,c)===type(c))world.setDynamicProperty(marker,true);
  }catch{/* unloaded, edited, or unregistered: no replacement or retry loop here */}
 }
 return {installed:CHESTS.filter(c=>world.getDynamicProperty(TAG+".installed."+c.id)===true&&typeAt(dim,c)===type(c)).length,total:CHESTS.length};
}
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function fresh(seed){return {v:1,seed,opened:{},keys:{bronze:0,silver:0},shards:0,hints:[]}}
function requireState(raw,seed){
 if(raw===undefined)return fresh(seed);
 if(typeof raw!=="string")throw Error("invalid treasure state");
 const s=JSON.parse(raw);
 if(s.v!==1||typeof s.seed!=="string"||!s.opened||!s.keys||!Array.isArray(s.hints)||!Number.isSafeInteger(s.shards)||s.shards<0)throw Error("invalid treasure state");
 for(const k of Object.keys(KEYS))if(!Number.isSafeInteger(s.keys[k])||s.keys[k]<0||s.keys[k]>1)throw Error("invalid key state");
 for(const [id,r] of Object.entries(s.opened)){const c=CHESTS.find(c=>c.id===id);if(!c||!r||!(c.relic?r.relic===c.relic:RELICS.includes(r.relic))||!Number.isSafeInteger(r.shards)||r.shards<1||r.shards>3)throw Error("invalid claim state");}
 return s;
}
// Online-mode BDS supplies an authenticated Gamertag. Entity IDs (including simulated
// player IDs) are not stable across sessions. Names are case-insensitive; nameTag is UI only.
// This canonical principal is private local world state, never emitted in chat/logs.
function normalizedPrincipal(player){
 const name=player?.name;
 if(typeof name!=="string"||!name.length||name.length>128||name.includes("|"))throw Error("invalid player identity");
 return name.normalize("NFC").toLowerCase();
}
export function treasureLedgerKey(player){
 const principal=normalizedPrincipal(player);
 return TAG+".account."+hash("a:"+principal).toString(16).padStart(8,"0")+hash(principal+":b").toString(16).padStart(8,"0");
}
function seedMatches(seed,principal){if(seed===principal)return true;const i=seed.lastIndexOf('|');return i>0&&i<seed.length-1&&seed.slice(0,i).normalize('NFC').toLowerCase()===principal}
function loadLedger(world,player){
 const principal=normalizedPrincipal(player),key=treasureLedgerKey(player),raw=world.getDynamicProperty(key);
 if(raw!==undefined){
  if(typeof raw!=="string")throw Error("invalid world ledger");
  const record=JSON.parse(raw);
  if(record?.principal!==principal)throw Error("world ledger principal mismatch");
  if(!record.state||typeof record.state!=="object")throw Error("invalid world ledger state");
  const state=requireState(JSON.stringify(record.state),principal);if(!seedMatches(state.seed,principal))throw Error('world ledger seed mismatch');return {key,principal,state,migrate:false};
 }
 // Explicit one-way migration from the legacy entity property only when no world record.
 const legacy=player.getDynamicProperty(TAG);
 if(legacy!==undefined){
  const state=requireState(legacy,principal),split=state.seed.lastIndexOf("|");
  if(split<1||state.seed.slice(0,split).normalize("NFC").toLowerCase()!==principal)throw Error("legacy ledger principal mismatch");
  return {key,principal,state,migrate:true};
 }
 return {key,principal,state:fresh(principal),migrate:false};
}
// A claim is committed only after the exact persisted state is read back.
export function saveLedger(world,l){const raw=JSON.stringify({principal:l.principal,state:l.state});world.setDynamicProperty(l.key,raw);if(world.getDynamicProperty(l.key)!==raw)throw Error('treasure ledger write unverified');return true}
export function readTreasureLedger(world,player){
 const l=loadLedger(world,player);if(l.migrate)saveLedger(world,l);return l.state;
}
export function claim(s,c){
 if(s.opened[c.id])return {ok:false,reason:"opened"};
 if(c.locked&&s.keys[c.locked]!==1)return {ok:false,reason:"locked"};
 const h=hash(s.seed+"|"+c.id),reward={relic:c.relic??RELICS[h%RELICS.length],shards:1+((h>>>7)%3)};
 if(c.locked)s.keys[c.locked]=0;
 if(c.key)s.keys[c.key]=1;
 s.opened[c.id]=reward;s.shards+=reward.shards;
 return {ok:true,reward,key:c.key};
}
export function buyHint(s){
 const c=CHESTS.find(x=>!s.opened[x.id]&&!s.hints.includes(x.id)&&(!x.locked||s.keys[x.locked]));
 if(!c||s.shards<1)return null;
 s.shards--;s.hints.push(c.id);return c.hint;
}
function ledger(s){
 const list=Object.values(s.opened).map(x=>x.relic).join("、")||"なし";
 const keys=Object.keys(KEYS).filter(x=>s.keys[x]).map(x=>KEYS[x]).join("、")||"なし";
 return "探索手帳 "+Object.keys(s.opened).length+"/"+CHESTS.length+"箱｜探索片 "+s.shards+"｜鍵 "+keys+"｜収集品 "+list;
}
let physicalInventory=null;
export function configurePhysicalTreasure(adapter){physicalInventory=adapter}
function physicalPayout(world,player,l,c){
 const reward=physicalReward(c.id);if(!reward||!l.state.opened[c.id])return false;
 let result='uncertain';try{const inv=physicalInventory?.inventory(player);if(!inv)return false;const key=l.key+'.physical.'+c.id;
 result=claimPhysical({raw:world.getDynamicProperty(key),who:l.principal,id:c.id,size:inv.size,read:i=>physicalInventory.read(inv,i),write:(i,item)=>physicalInventory.write(inv,i,item),save:r=>{const raw=JSON.stringify(r);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}})}catch{}
 if(result==='granted')sendReadable(player,'宝箱から '+reward.label+' を手に入れた！');
 else if(result==='recovered')sendReadable(player,reward.label+' の受け取りを確認した。');
 else if(result==='full')sendReadable(player,'宝箱に '+reward.label+' が残っている。持ち物を空けて、もう一度調べよう。');
 else if(result==='pending'||result==='uncertain')sendReadable(player,'装備の受け取り記録を確認できない。二重取得を防ぐため、追加の受け取りは保留した。');
 return result!=='already';
}
export function treasureBlock(b){return !!b&&CHESTS.some(c=>b.location?.x===c.x&&b.location?.y===c.y&&b.location?.z===c.z&&b.typeId===type(c))}
function near(player,c){const p=player.location;return Math.hypot(p.x-c.x-.5,p.y-c.y,p.z-c.z-.5)<=5}
export function interactTreasure(world,ev){
 const player=ev.player,b=ev.block;
 if(ev.isFirstEvent===false)return false;
 const c=CHESTS.find(x=>b?.location?.x===x.x&&b.location.y===x.y&&b.location.z===x.z);
 if(!c||b.typeId!==type(c))return false;
 try{
  if(player.dimension.id!=="minecraft:overworld"&&player.dimension.id!=="overworld")return false;
  if(!authoredReady(world,c))return false;
  if(!near(player,c)||!canSeeChest(player,c)||world.getDynamicProperty(TAG+".installed."+c.id)!==true)return false;
  const l=loadLedger(world,player),s=l.state;
  const r=claim(s,c);
  if(r.ok){
   saveLedger(world,l); // single durable mutation for key, loot and first-open
   sendReadable(player,"探索手帳に記録しました：収集品「"+r.reward.relic+"」／探索片 +"+r.reward.shards+(r.key?"／手帳の鍵「"+KEYS[r.key]+"」":"")+(physicalReward(c.id)?"（記録は手帳へ）":"（持ち物欄には入りません）"));physicalPayout(world,player,l,c);return true;
  }else if(r.reason==="locked"){if(l.migrate)saveLedger(world,l);sendReadable(player,"鍵が掛かっています。必要："+KEYS[c.locked]);}
  else if(ev.sneaking??player.isSneaking){
   const hint=buyHint(s);
   if(!hint&&l.migrate)saveLedger(world,l);
   if(hint){saveLedger(world,l);sendReadable(player,"探索片 -1｜手掛かり："+hint)}
   else sendReadable(player,"新しい手掛かりはありません。");
  }else {if(l.migrate)saveLedger(world,l);if(physicalPayout(world,player,l,c))return true;sendReadable(player,"自分の箱は開封済み。しゃがんで調べると探索片1で手掛かりを購入できます。");}
  sendReadable(player,"手帳の記録： "+ledger(s));
 }catch{try{sendReadable(player,"探索手帳を確認できません。報酬は再発行しません。")}catch{}}
 return true;
}

// Before-event handles empty-hand input and prevents held tools/blocks from affecting caches.
export function handleTreasureBefore(world,system,ev){
 const b=ev.block,p=b?.location,c=CHESTS.find(x=>p?.x===x.x&&p?.y===x.y&&p?.z===x.z);
 if(!c||b.typeId!==type(c))return false;
 const player=ev.player;
 if(!["overworld","minecraft:overworld"].includes(player.dimension.id))return false;
 ev.cancel=true;
 if(ev.isFirstEvent===false)return true;
 const sneaking=player.isSneaking;
 system.run(()=>{try{const live=block(player.dimension,c);if(live)interactTreasure(world,{player,block:live,sneaking,isFirstEvent:true})}catch{}});
 return true;
}
export function treasureChatCommand(message){
 const m=String(message??"").trim().replace("：",":");
 if(m==="探索手帳")return "ledger";
 if(m==="箱:開く")return "open";
 if(m==="箱:手掛かり"||m==="箱:手がかり")return "hint";
 return null;
}
function chestDistance(player,c){const p=player.location;return Math.hypot(p.x-c.x-.5,p.y-c.y,p.z-c.z-.5)}
function canSeeChest(player,c){
 const from=c.underwater?player.getHeadLocation():{...player.location,y:player.location.y+1.45};
 if(c.underwater&&!WATER.has(typeAt(player.dimension,{x:Math.floor(from.x),y:Math.floor(from.y),z:Math.floor(from.z)})))return false;
 const to={x:c.x+.5,y:c.y+.55,z:c.z+.5};
 const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)*5));
 for(let i=1;i<n;i++){const t=i/n,q={x:Math.floor(from.x+(to.x-from.x)*t),y:Math.floor(from.y+(to.y-from.y)*t),z:Math.floor(from.z+(to.z-from.z)*t)};
  if(q.x===c.x&&q.y===c.y&&q.z===c.z)continue;
  const actual=typeAt(player.dimension,q);if(!AIR.has(actual)&&!(c.underwater&&WATER.has(actual)))return false;
 }
 return true;
}
// Caller must cancel native chat synchronously and invoke this outside restricted before-event mode.
export function handleTreasureChat(world,player,message){
 const cmd=treasureChatCommand(message);if(!cmd)return false;
 try{
  if(cmd==="ledger"){
   const s=readTreasureLedger(world,player);sendReadable(player,"探索手帳に保存された自分専用の記録です。持ち物欄のアイテムではありません。"+ledger(s));
   for(const hintId of s.hints){const c=CHESTS.find(x=>x.id===hintId);if(c&&!s.opened[c.id])sendReadable(player,"購入済みの手掛かり："+c.hint)}
   sendReadable(player,"箱が見える3m以内で「箱：開く」。開封済み箱では「箱：手掛かり」で探索片を使えます。");return true;
  }
  if(!["overworld","minecraft:overworld"].includes(player.dimension.id)){sendReadable(player,"近くに隠し箱がありません。");return true}
  const c=CHESTS.filter(c=>authoredReady(world,c)&&chestDistance(player,c)<=3&&world.getDynamicProperty(TAG+".installed."+c.id)===true&&typeAt(player.dimension,c)===type(c)&&canSeeChest(player,c)).sort((a,b)=>chestDistance(player,a)-chestDistance(player,b))[0];
  if(!c){sendReadable(player,"見える位置の箱から3m以内に近づいてください。");return true}
  if(cmd==="hint"){const s=readTreasureLedger(world,player);if(!s.opened[c.id]){sendReadable(player,"先に自分の箱を開けてください。");return true}}
  const b=block(player.dimension,c);if(b)interactTreasure(world,{player,block:b,sneaking:cmd==="hint",isFirstEvent:true});
 }catch{try{sendReadable(player,"探索手帳を確認できません。報酬は再発行しません。")}catch{}}
 return true;
}

const customTap=new Map();
export function handleTreasureCustom(world,system,ev){
 const player=ev.player,b=ev.block,pos=b?.location;
 if(!player||!pos)return;
 const c=CHESTS.find(x=>pos.x===x.x&&pos.y===x.y&&pos.z===x.z);
 if(!c||b.typeId!==type(c))return;
 const key=player.id+"|"+c.id,tick=system.currentTick;
 if(tick<(customTap.get(key)||0))return;
 customTap.set(key,tick+15);
 if(customTap.size>100)for(const [k,v] of customTap)if(v<tick)customTap.delete(k);
 const sneaking=player.isSneaking;
 system.run(()=>{try{const live=block(player.dimension,c);if(live)interactTreasure(world,{player,block:live,sneaking,isFirstEvent:true})}catch{}});
}
