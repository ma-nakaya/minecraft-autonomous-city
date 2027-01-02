import {world,system} from '@minecraft/server';
import {GROUND_KAYERI as P} from './ground_kayeri_plan.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {bodyClear,canSee,clearLine,nextMotion,stopMotion,planWalkSteps,typeAt,faceToward} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {visibleBlock} from './investigation.js';
import {living} from './combat_targets.js';
import {tradeOwner,tradeInventory,inventorySignature,writeInventorySlot} from './trade_inventory.js';
import {claimArchery} from './archery_supply_rules.js';
import {kayeriKey,kayeriRead,kayeriAdvance,kayeriShot,gateRead,gateAction} from './kayeri_rules.js';
import {SITE_KEY,STATE_KEY,dispatchRead,dispatchReceipt,receiptKey} from './spring_dispatch_rules.js';
import {exactRecord} from './exact_site_rules.js';
import {SPRING_DISPATCH as DISPATCH} from './spring_dispatch_plan.js';
const N='lanternmap:',TYPE=N+'kayeri_resident',G=N+'kayeri.gate.v1',AIR='minecraft:air',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],over=dim=>['overworld','minecraft:overworld'].includes(dim?.id);
const ARCHERY_SHELF=P.objects['home_cargo_shelf:merchant_store:709,103'];
const ready=()=>groundTileReady(P.id),near=(p,c,r)=>dist(p.location,c)<r;
const valid=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
function save(k,s){if(!k||!s)return false;try{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}catch{return false}}
const read=k=>world.getDynamicProperty(k);
function prior(p){try{return exactRecord(read(SITE_KEY),DISPATCH)?.phase==='complete'&&dispatchRead(read(STATE_KEY))?.phase==='cleared'&&dispatchReceipt(read(receiptKey(p.name)),p.name)?.phase==='read'}catch{return false}}
export function kayeriProgress(p){try{return ready()&&prior(p)?kayeriRead(read(kayeriKey(p.name)),p.name):null}catch{return null}}
function advance(p,op){return save(kayeriKey(p.name),kayeriAdvance(kayeriProgress(p),op,true))}
function sync(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
const defs=[{id:'rita',name:'リタ',variant:0,home:q(P.ritaHome),work:q(P.ritaWork)},{id:'ao',name:'アオ',variant:1,home:q(P.merchantSpawn),work:{x:710.5,y:-58,z:101.5}}];
const actors=defs.map(v=>({...v,e:null,route:[],job:null,goal:null,replan:0,talk:0,walks:0,health:'idle',schedule:null,routeIndex:null}));
const key=a=>N+'kayeri.actor.v1.'+a.id,tag=(a,r)=>'kayeri:'+a.id+':'+r.gen;
const match=(a,e,r)=>{try{return !!r&&e?.typeId===TYPE&&e.hasTag(tag(a,r))}catch{return false}};
function reset(a){a.route=[];a.job=null;a.goal=null;a.replan=0}
function scan(){if(!ready())return;const dim=d(),ps=world.getAllPlayers().filter(valid);
 for(const a of actors)try{
  if(!ps.some(p=>near(p,a.home,45))){if(a.e&&living(a.e))stopMotion(a.e);a.e=null;reset(a);continue}
  const r=slotRecord(read(key(a)));if(!r){a.health='corrupt';continue}
  const all=dim.getEntities({type:TYPE,location:a.home,maxDistance:45}).filter(e=>e.getTags().some(t=>t.startsWith('kayeri:'+a.id+':'))),es=all.filter(e=>match(a,e,r));
  if(all.length!==es.length||es.length>1){a.e=null;a.health='conflict';continue}
  const op=spawnDecision(r,es.length,Date.now(),true);
  if(op==='confirm'&&!save(key(a),{...r,phase:'alive'}))continue;
  if(es.length===1){if(a.e?.id!==es[0].id&&es[0].getProperty(N+'talk_request')===true)es[0].setProperty(N+'talk_request',false);a.e=es[0];a.health='ready';continue}
  a.e=null;reset(a);if(op!=='spawn'||!bodyClear(dim,a.home)||ps.some(p=>near(p,a.home,1.6))||dim.getEntities({location:a.home,maxDistance:.9}).length)continue;
  const n=prepareSpawn(r);if(!save(key(a),n))continue;const e=dim.spawnEntity(TYPE,a.home);e.addTag(tag(a,n));e.setProperty(N+'variant',a.variant);e.nameTag=a.name;if(!match(a,e,n)||!save(key(a),{...n,phase:'alive'})){a.health='pending';continue}a.e=e;a.health='ready'
 }catch{a.health='unavailable'}
}
const allowed=p=>p.x>=663&&p.x<=721&&p.z>=94&&p.z<=128&&p.y>=-60&&p.y<=-55;
function walk(a,t){
 const e=a.e,loc=e.location;if(dist(loc,t)<.15){stopMotion(e);reset(a);return true}
 if(!a.goal||dist(a.goal,t)>.2){reset(a);a.goal=t}
 if(world.getAllPlayers().some(p=>over(p.dimension)&&dist(p.location,loc)<.95&&dist(p.location,t)<dist(loc,t))){stopMotion(e);return false}
 if(Math.abs(loc.y-t.y)<.2&&clearLine(d(),loc,t)&&nextMotion(e,d(),t).ok){a.walks++;return false}
 if(a.job){let v=a.job.next();if(v.done){a.route=v.value??[];a.job=null;if(!a.route.length)a.replan=system.currentTick+40}return false}
 if(!a.route.length){stopMotion(e);if(system.currentTick<a.replan)return false;a.replan=system.currentTick+40;a.job=planWalkSteps(d(),loc,t,{maxNodes:480,nodesPerSlice:10,allow:allowed});return false}
 while(a.route.length&&dist(loc,a.route[0])<.10)a.route.shift();if(!a.route.length)return false;
 if(!nextMotion(e,d(),a.route[0]).ok){reset(a);stopMotion(e)}else a.walks++;return false;
}
function tick(){for(const a of actors)try{
 const e=a.e;if(!living(e)||!match(a,e,slotRecord(read(key(a)))))continue;
 // Native component interaction is a second confirmed input path on Bedrock versions
 // where the script interact event is not delivered. Do not guess among nearby players.
 if(e.getProperty(N+'talk_request')===true){e.setProperty(N+'talk_request',false);const near=world.getAllPlayers().filter(p=>valid(p)&&dist(p.location,e.location)<4&&p.getEntitiesFromViewDirection({maxDistance:4}).some(v=>v.entity.id===e.id));if(near.length===1)kayeriResidentTap(near[0],e);else if(near.length>1)for(const p of near)sendReadable(p,'一人ずつ話しかけよう。')}
 if(Date.now()<a.talk){stopMotion(e);sync(e,'working',false);sync(e,'talking',true);continue}sync(e,'talking',false);
 const night=world.getTimeOfDay()>=12000;
 let target=night?a.home:a.work,route=null;
 if(a.id==='rita'){
  route=[a.home,q(P.ritaDoor),{x:680.5,y:-57,z:105.5},{x:690.5,y:-57,z:121.5},{x:688.5,y:-57,z:120.5},a.work];
  if(night)route.reverse();
  if(a.schedule!==night||a.routeIndex===null){a.schedule=night;a.routeIndex=route.reduce((best,v,i)=>dist(v,e.location)<dist(route[best],e.location)?i:best,0);reset(a)}
  target=route[a.routeIndex];
 }
 const arrived=walk(a,target);if(arrived&&route&&a.routeIndex<route.length-1){a.routeIndex++;sync(e,'working',false)}else sync(e,'working',arrived&&!night);
 }catch{}}
system.runInterval(scan,20);system.runInterval(tick,4);
export function kayeriResidentTap(p,e){try{
 if(e?.typeId!==TYPE||!valid(p))return false;const a=actors.find(a=>a.e?.id===e.id&&match(a,e,slotRecord(read(key(a)))));if(!a||dist(p.location,e.location)>4||!canSee(d(),p.location,e.location))return false;
 if(Date.now()<a.talk)return true;a.talk=Date.now()+1800;reset(a);faceToward(e,p.location);stopMotion(e);
 const s=kayeriProgress(p);
 if(a.id==='rita'){
  if(s?.phase==='diary'&&advance(p,'rita'))sendReadable(p,'リタ：セナは連れ去られたの。名前を消す仮面の人たちに。アオの店に運び先を記した帳面がある。お願い、セナを助けて。')
  else if(!s||s.phase==='new')sendReadable(p,'リタ：友達のセナが帰ってこない。隣の家にまだ日記があるの。')
  else sendReadable(p,'リタ：セナが帰るまで、わたしはここで待つ。')
 }else{
  if(s?.phase==='ledger'&&advance(p,'ao'))sendReadable(p,'アオ：うちの渡り商会が運んだ荷だ。まさか人を運ぶとは。東の倉庫にセナがいるはずだ。奥の扉は高い所の的に矢が当たると開く。弓と矢がなければ、この店の棚で練習用を借りよう。共同作業所でも作れる。')
  else if(s?.phase==='ao')sendReadable(p,'アオ：倉庫の的の真ん中を狙え。弓矢がなければ、この店の棚をタップしてね。近くから手を伸ばしても反応しない。')
  else sendReadable(p,'アオ：ここは渡り商会の店だ。荷物の記録なら机の上にある。')
 }return true
 }catch{return false}}
export function kayeriBlock(b){return ready()&&over(b?.dimension)&&([P.diary,P.tradeNote,P.depotRecord].some(a=>same(b,a))&&b.typeId===N+'survey_tag'||same(b,ARCHERY_SHELF)&&b.typeId===N+'home_cargo_shelf')}
function archerySupply(p,s){
 if(s?.phase!=='ao'||s.shot){sendReadable(p,'アオの弓の練習用の棚。まずアオに話を聞こう。');return true}
 const inv=tradeInventory(p),who=tradeOwner(p),k=N+'kayeri.archery.v1.'+encodeURIComponent(who);
 let result='uncertain';try{if(inv)result=claimArchery({raw:read(k),who,now:Date.now(),size:inv.size,read:i=>inventorySignature(inv,i),write:(i,item)=>!inv.getItem(i)&&writeInventorySlot(inv,{slot:i,item}),save:r=>save(k,r)})}catch{}
 const messages={granted:'練習用の弓矢を受け取った！ 倉庫の的をねらおう。',equipped:'弓と矢はもう持っている。倉庫の的をねらおう。',cooldown:'練習用の補充には少し時間がかかる。2分ほど待とう。',full:'バッグに空きが必要だよ。荷物を整理してもう一度。',recovered:'受け取りを確認できた。',pending:'受け取りを確認できない。重複を防ぐため保留中。',uncertain:'受け取りを確認できない。重複を防ぐため保留中。'};
 sendReadable(p,messages[result]);return true
}
export function kayeriTap(p,b){if(!kayeriBlock(b)||!valid(p)||!visibleBlock(p,b.location,.35,4))return false;const s=kayeriProgress(p);
 if(same(b,ARCHERY_SHELF))return archerySupply(p,s);
 if(!s){sendReadable(p,'見知らぬ人の記録だ。まずは泉の森で手がかりを集めよう。');return true}
 if(same(b,P.diary)){if(s.phase==='new'&&!advance(p,'diary'))return false;sendReadable(p,'セナの日記：リタと明日も木の実を集める約束をした。駅のような倉庫へ向かう人が、私の名前を聞いてきた。');return true}
 if(same(b,P.tradeNote)){if(s.phase==='rita'){if(!advance(p,'ledger'))return false;sendReadable(p,'荷物の帳面：渡り商会、東の倉庫行き。荷の欄にセナの名前がある。店のアオに聞こう。')}else sendReadable(p,s.phase==='new'||s.phase==='diary'?'まずセナを知るリタに話を聞こう。':'帳面：東の倉庫。セナの名前が残っている。');return true}
 if(same(b,P.depotRecord)){if(s.phase==='ao'&&s.shot&&gateRead(read(G))?.phase==='open'&&P.gate.every(a=>typeAt(d(),q(a))===AIR)){if(!advance(p,'depot'))return false;sendReadable(p,'空いた荷台の記録：セナはすでに次の施設へ連れていかれた。積み荷に古い地下の入り口を示す図がある。')}else if(s.phase==='depot')sendReadable(p,'倉庫の記録：セナを追い、地下の施設へ。');else sendReadable(p,'倉庫の荷はまだ確認できない。アオから話を聞き、的を射て扉を開けよう。');return true}
 return false;
}
function gate(){if(!ready())return;try{
 const s=gateRead(read(G)),types=P.gate.map(a=>typeAt(d(),q(a))),action=gateAction(s,types,false);
 if(action==='open'){for(const [i,a] of P.gate.entries())if(types[i]===N+'metal')d().getBlock(q(a)).setType(AIR)}
 else if(action==='confirm')save(G,{...s,phase:'open'})
 }catch{}}
const shots=new Map();
const targetCenter={x:P.target[0]+.5,y:P.target[1]+.5,z:P.target[2]+.5};
function observeShot(p){if(!p||p.typeId!=='minecraft:player'||!valid(p)||kayeriProgress(p)?.phase!=='ao'||dist(p.location,targetCenter)<3||dist(p.location,targetCenter)>18)return;shots.set(p.id,{p,until:system.currentTick+18})}
try{world.afterEvents.projectileHitBlock.subscribe(ev=>{try{
 if(!ready()||ev.projectile?.typeId!=='minecraft:arrow'||!same(ev.getBlockHit()?.block,P.target))return;
 observeShot(ev.source??ev.projectile.getComponent('minecraft:projectile')?.owner)
 }catch{}})}catch{}
let priorSignal=0;
function signal(){
 try{const wire=d().getBlock(q(P.wire)),v=wire?.typeId==='minecraft:redstone_wire'?wire.permutation.getState('redstone_signal'):null;
  for(const [id,s] of shots)if(system.currentTick>s.until)shots.delete(id);
  const rising=Number.isInteger(v)&&v>=7&&priorSignal<7;priorSignal=Number.isInteger(v)?v:0;if(!Number.isInteger(v)||v<7)return;
  // Some Bedrock builds omit projectileHitBlock for embedded arrows. The actual arrow
  // entity with a native owner AND actual target signal are still required.
  if(rising)for(const e of d().getEntities({type:'minecraft:arrow',location:targetCenter,maxDistance:1.15}))observeShot(e.getComponent('minecraft:projectile')?.owner);
  const validShots=[...shots.values()].filter(({p})=>valid(p)&&kayeriProgress(p)?.phase==='ao'&&kayeriShot(v,true,true));
  // Never credit a bystander or attribute simultaneous ambiguous arrows.
  if(validShots.length!==1)return;const {p}=validShots[0];shots.delete(p.id);
  const story=kayeriProgress(p);if(story?.shot)return;
  const s=gateRead(read(G)),types=P.gate.map(a=>typeAt(d(),q(a))),action=gateAction(s,types,true);
  if(action==='reserve'&&!save(G,{...s,phase:'pending'}))return;
  if(!['reserve','done','open','confirm'].includes(action)||!advance(p,'shot'))return;sendReadable(p,'的の仕掛けが反応した！ 倉庫の奥へ進もう。')
 }catch{}}
system.runInterval(()=>{if(ready()&&world.getAllPlayers().some(p=>valid(p)&&near(p,q(P.depotEntry),30))){signal();gate()}else {shots.clear();priorSignal=0}},2);
export function kayeriProtected(x,dim){return ready()&&over(dim)&&([P.diary,P.tradeNote,P.depotRecord,ARCHERY_SHELF].some(a=>x.x===a[0]&&(x.y===a[1]||x.y===a[1]-1)&&x.z===a[2])||x.x>=727&&x.x<=742&&x.z>=113&&x.z<=129&&x.y>=P.depotFloor&&x.y<=P.depotFloor+8)}
export function kayeriStatus(){return {ready:ready(),actors:actors.map(a=>({id:a.id,record:slotRecord(read(key(a))),loc:a.e?.location??null,health:a.health,walks:a.walks})),gate:gateRead(read(G)),signal:ready()&&typeAt(d(),q(P.wire))==='minecraft:redstone_wire'?d().getBlock(q(P.wire))?.permutation.getState('redstone_signal'):null}}
