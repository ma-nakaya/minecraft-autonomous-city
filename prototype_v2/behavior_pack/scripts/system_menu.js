import {catalogDescription} from './summon_catalog.js';
import {selectedWhistle,allowsSummon} from './whistle_rules.js';
import {BASIC_RECIPE_GUIDE,MATERIAL_GUIDE} from './recipe_reference.js';
import {sendReadable,ReadableForm} from './display_ja.js';
import {FOOD_GUIDE} from './hunger_rules.js';
// v0.5.1: touch-friendly, per-player Adventure Journal. No gameplay state is changed
// directly by menu selections: the existing validated handlers execute the request.
import {abilityText,canForage,canGlow} from './summon_ability_rules.js';
import {readStory,STORY_KEY,MARKERS} from './story_chapter.js';
import {openingPhase} from './opening.js';
import {alchemyJournalText} from './alchemy_plan.js';
import {tradeAtCounter} from './trade_venue.js';
import {readSummonLedger} from './summon_ledger.js';
import {readTreasureLedger,CHESTS} from './treasure.js';
import {interiorDiscoveries} from './interior.js';
import {drainStatus,drainDiscovery} from './drain.js';
import {homeInteriorDiscoveries} from './home_interior.js';
import {canSee} from './navigation.js';
function drainSummary(world,p){if(drainStatus(world).status!=='complete')return '';const d=drainDiscovery(world,p);if(!d)return '';return '\n\n西街の地下水路：'+(d.cabinet?'旧水路の整備記録を発見済み。':d.outlet?'記録箱を調べよう。':d.intake?'水を出すバルブを探そう。':'市場の東南、灯の立つ階段から探索できる。');}
export const MENU_ITEM='lanternmap:adventure_journal';
export const MENU_GRANT='lanternmap:menu.journal.v1';
const INIT='lanternmap:initialized_v2',OVER=['minecraft:overworld','overworld'];
const key=p=>'player:'+p.name;
const near=(a,b,n)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=n;
const roles={nagi:'ナギ',oru:'オル',mitsu:'ミツ',yuno:'ユノ'};
const label=c=>c.name+' Lv'+c.level+' 〔'+c.id+'〕';
const detail=c=>label(c)+'\n'+c.role+' / '+c.xp+' XP'+(c.xpToNext?'（次まで '+c.xpToNext+'）':'（最大Lv）')+(c.recoverUntil>Date.now()?'\n戦闘不能から回復中：あと '+Math.ceil((c.recoverUntil-Date.now())/1000)+'秒':'')+(catalogDescription(c.species)?'\n'+catalogDescription(c.species):'')+(abilityText(c)?'\n'+abilityText(c):'');
const message=(p,m)=>{try{sendReadable(p,m)}catch{}};
export const menuChatCommand=m=>typeof m==='string'&&['メニュー','手帳'].includes(m.trim());
export function hasMenuSelected(p){try{return p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId===MENU_ITEM}catch{return false}}
// Empty slots only. Never replace a stack, never drop overflow, never retry an ambiguous write.
// The item is retained on death and can't be dropped/crafted; chat is the recovery path.
export function grantMenuItem(p,makeItem){
 try{
  const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return 'unavailable';
  let empty=-1;
  for(let i=0;i<inv.size;i++){
   const item=inv.getItem(i);
   if(item?.typeId===MENU_ITEM){if(p.getDynamicProperty(MENU_GRANT)!=='issued')p.setDynamicProperty(MENU_GRANT,'issued');return 'present'}
   if(!item&&empty===-1)empty=i;
  }
  const status=p.getDynamicProperty(MENU_GRANT);
  if(status==='issued'||status==='pending')return 'missing_after_grant';
  if(status!==undefined)return 'unavailable';
  if(empty===-1)return 'full';
  const item=makeItem(MENU_ITEM);item.keepOnDeath=true;item.lockMode='inventory';
  if(item.keepOnDeath!==true||String(item.lockMode)!=='inventory')return 'unavailable';
  p.setDynamicProperty(MENU_GRANT,'pending');
  if(p.getDynamicProperty(MENU_GRANT)!=='pending'||inv.getItem(empty))return 'unavailable';
  inv.setItem(empty,item);
  const check=inv.getItem(empty);
  if(check?.typeId!==MENU_ITEM)return 'uncertain';
  p.setDynamicProperty(MENU_GRANT,'issued');
  return empty<9?'granted_hotbar':'granted_inventory';
 }catch{return 'uncertain'}
}
function journal(world,p){
 const s=readStory(world.getDynamicProperty(STORY_KEY));
 const r=s.players.find(v=>v.principal===p.name.normalize('NFC').toLowerCase())??{observed:[],heard:[],reported:false};
 const obs=r.observed.map(id=>MARKERS.find(m=>m.id===id)?.title??'刻脚の観察');
 const heard=r.heard.map(id=>roles[id]);
 let next;
 if(r.reported)next='序章の帰還報告済み。工房のミツに会い、開拓計画や召喚獣を確認しよう。';
 else if(!r.observed.includes('label'))next='中央通りの南側、オルの荷運び拠点。荷台の白い荷札か灯をタップ。';
 else if(!r.heard.some(id=>['nagi','oru','mitsu'].includes(id)))next='西側の住民から事情を聞こう。話を聞かず探索してもよい。';
 else if(!r.observed.includes('east')||!r.heard.includes('yuno'))next='谷を越え、旧宿場の灯塔の青い調査札をタップしてユノの事情を聞こう。橋、南の尾根、谷の迂回を選べる。';
 else next='トワへ戻り、西側の住民の近くで帰還報告しよう。';
 return '序章　メモリア：失われた世界\n\n◆ 次の目標\n'+next+'\n\n◆ 発見\n'+(obs.join('・')||'まだなし')+'\n\n◆ 証言\n'+(heard.join('・')||'まだなし')+drainSummary(world,p)+alchemyJournalText(world,p);
}
export function nearbyTradePartners(world,p){
 try{return world.getAllPlayers().filter(q=>q.id!==p.id&&q.dimension.id===p.dimension.id&&['survival','adventure'].includes(String(q.getGameMode()).toLowerCase())&&near(p.location,q.location,6)&&canSee(p.dimension,p.location,q.location)).filter(q=>!q.name.includes('|'))}catch{return []}
}
// Each row captures its immutable command/target. Form indices cannot select a different record
// if another player trades while the UI is open. The gameplay handler revalidates ownership.
export function menuController({world,system,ActionFormData,openForms,dispatch,guideStatus=()=>null,civicWorkSummary=()=>"",fieldSummary=()=>"",regionSummary=()=>"",trialSummary=null,journey=null,clockSummary=()=>"",musicSummary=()=>"",shopBalance=()=>null,tradeAccess=tradeAtCounter,onError=()=>{}}){
 const ready=p=>{try{return world.getDynamicProperty(INIT)===true&&OVER.includes(p.dimension.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&world.getAllPlayers().some(q=>q.id===p.id&&q.name===p.name)}catch{return false}};
 const later=()=>new Promise(resolve=>system.runTimeout(resolve,2));
 const pick=async(p,title,body,rows)=>{
  if(!ready(p))return null;
  const form=new ReadableForm(ActionFormData).title(title).body(body);
  for(const r of rows)r.icon?form.button(r.label,r.icon):form.button(r.label);
  const res=await form.show(p);
  if(!ready(p)||res.canceled||!Number.isInteger(res.selection)||!rows[res.selection])return null;
  await later();
  return ready(p)?rows[res.selection]:null;
 };
 const run=(p,command)=>{if(ready(p))dispatch(p,command)};
 const confirm=async(p,title,body)=>!!(await pick(p,title,body,[{label:'確定する',yes:true},{label:'やめる'}]))?.yes;
 const PARENT_LABELS=Object.freeze({main:'メインメニュー',other:'世界・仲間・記録',explore:'近くを探索',summon:'召喚獣',trade:'交換',story:'本編の目的',story_hint:'詳しい道案内',summon_controls:'召喚操作',trial:'試練の記録'});
 const basic=(title,body,rows,parent='main')=>({title,body,rows:[...rows,{label:'← '+(PARENT_LABELS[parent]??'メインメニュー'),page:parent,back:true}]});
 const R=(label,command)=>({label,command});
 const page=(label,page)=>({label,page});
 const main=p=>({title:'旅の手帳',body:journey?journey(p).text:trialSummary?trialSummary(p):openingPhase(world,p)==='label'?'まず荷運び拠点の荷札を探そう。街を自由に歩いても大丈夫。':'メモリア — 次の目的や近くの発見を確認できます。',rows:[
   ...(trialSummary&&!journey?[{...page('継ぎ手の試練','trial'),icon:'textures/items/journal_story'}]:[]),
   {...page(trialSummary&&!journey?'序章・物語の記録':'次にすること','story'),icon:'textures/items/journal_story'},
   {...page('探索の記録','explore'),icon:'textures/items/journal_treasure'},
   {...page('世界・仲間・記録','other'),icon:'textures/items/adventure_journal'},
   ...(guideStatus(p)?[{...page('案内・同行の状況','guide'),icon:'textures/items/northwood_chart'}]:[]),{label:'閉じる',icon:'textures/ui/memoria/bag/close'}
  ]});
 const pages={
   main,
   trial:p=>basic('継ぎ手の試練',trialSummary?.(p)??'準備中です。',[page('相棒を捕獲・召喚','summon'),page('戦闘と道具','combat')]),
   explore:p=>basic('近くを探索','目の前の物をタップして調べるのが基本。宝箱の収集品・鍵・探索片は手帳に記録されます。'+drainSummary(world,p),[
    page('発見の記録・宝箱','treasure'),page('素材とクラフト','field'),page('地域の探索','region')
   ]),
   shop:p=>basic('灯里の共同商店','所持金：'+(shopBalance(p)??'確認待ち')+' 灯貨\n北の共同商店（X=-5 Z=-20）の店員リコか受付をタップして売買。東側の自動扉から入る。落ち枝4個を2灯貨、管殻片1個を3灯貨で売却。旅糧2灯貨、建材3灯貨。住民の生産在庫に限り販売します。',[],'other'),
   field:p=>basic('素材とクラフト',BASIC_RECIPE_GUIDE+'\n\n'+MATERIAL_GUIDE+'\n\n'+fieldSummary(p)+"\n"+FOOD_GUIDE+'\n'+clockSummary(),[],'explore'),
  region:p=>basic('地域の探索',regionSummary(p),[],'explore'),
   other:()=>basic('世界・仲間・記録','ここは情報の参照用。行動は現場や道具から。',[
    {...page('召喚獣','summon'),icon:'textures/items/journal_summon'},
    {...page('街と施設','facility'),icon:'textures/items/journal_facility'},
    {...page('探索と宝箱','treasure'),icon:'textures/items/journal_treasure'},
    {...page('戦闘と道具','combat'),icon:'textures/items/journal_combat'},
    ...(trialSummary&&journey?[page('継ぎ手の試練','trial')]:[]),page('序章の記録','story_all'),page('音楽設定','music'),page('商店と灯貨','shop'),page('遊び方','help'),R('導入を見直す','導入を見る')
   ]),
  music:p=>basic('音楽設定',musicSummary(p),[R('消音','音楽:0'),R('小さめ','音楽:30'),R('標準','音楽:60'),R('大きめ','音楽:100')],'other'),
  guide:p=>{const g=guideStatus(p);return basic('案内・同行の記録',g?g.npc+'：'+g.place+(g.waiting?'（待機中）':'（移動中）')+'\n待機・再開・解散は同行中の住民に直接話しかけて選べます。':'現在案内中の住民はいません。',[])},
  story:p=>{const g=journey?.(p);return basic('本編の目的',g?.text??journal(world,p),[...(g?.target?[page('道に迷ったら：詳しいヒント','story_hint')]:[]),page('素材・クラフト','field'),page('序章の発見と証言','story_all')])},
  story_hint:p=>{const g=journey?.(p);return basic('詳しい道案内',g?.detailText??g?.text??journal(world,p),g?.target?[page('まだ見つからない：地図座標','story_coords')]:[],'story')},
  story_coords:p=>{const g=journey?.(p);return basic('地図座標（最後のヒント）',g?.coordinateText??g?.text??journal(world,p),[],'story_hint')},
  story_all:p=>basic('序章の記録',journal(world,p),[],'story'),
  witness:p=>basic('住民の証言',journal(world,p)+'\n住民のそばで本人に直接話しかけよう。',[],'story'),
  facility:p=>{const d=interiorDiscoveries(p),homes=homeInteriorDiscoveries(p);return basic('街と施設','市場の北西の倉庫には自動扉、二階書庫、地下の水道の点検室があります。\n発見：'+(d?(d.archive?'書庫 ✓　':'書庫 未発見　')+(d.valve?'点検室 ✓':'点検室 未発見'):'記録を確認できません')+(homes?'\n住居・仕事場の家具：'+homes.seen+'/'+homes.total+'\n近くの家具をタップして調べよう。北西の宿は寝台の看板と食卓脇の腰掛けで休憩、北東の工房は金床の看板と奥の工作台でクラフト。装置は現地の操作盤をタップして動かす。':'')+civicWorkSummary()+'\n'+clockSummary(),[
   // 現地の操作盤が操作入口。手帳は参照専用。
  ],'other')},
  treasure:p=>{let body='隠し箱の収集品・探索片・鍵は、自分の旅の手帳に記録します。一部の宝箱では装備などの実物も手に入ります。';try{const t=readTreasureLedger(world,p);body+='\n発見 '+Object.keys(t.opened).length+'/'+CHESTS.length+'　探索片 '+t.shards+'\n古銅の鍵 '+t.keys.bronze+'　銀縁の鍵 '+t.keys.silver}catch{}return basic('探索と宝箱',body+'\n開封済みの現地の箱をしゃがんで調べると手掛かりを購入できます。',[R('探索手帳の詳細を表示','探索手帳')],'explore')},
  combat:()=>basic('戦闘と道具','戦闘では召喚獣との共闘が基本。プレイヤーはレベルを持たず、装備で補助します。\n小枝の杖：落ち枝3本で耐久24。まもりの杖：建材3個で耐久96。L字に置いて作る。管殻虫・裂穹・燈尾虫の近くで杖を持って攻撃できます。',[
   
  ],'other'),
  help:()=>basic('遊び方','旅の手帳を持って「メニュー」ボタンを押すとここを開けます。\n住民の近くでは、いつものチャットで自然に会話できます。会話ボタンから話題も選べます。\n物語を進め、街の設備や谷を探索し、召喚獣と冒険しましょう。',[],'other'),
  summon:p=>{const s=readSummonLedger(world,p);return basic('召喚獣',s.ok?(s.creatures.length?'仲間 '+s.creatures.length+'体　'+(s.active?'召喚中：'+label(s.creatures.find(c=>c.id===s.active)):'召喚中：なし'):'まだ仲間がいません。トワ南の草地にいる芽蹄から始めましょう。'):'記録を確認できません。',[
   page('仲間の記録','creatures'),page('捕獲・契約の方法','capture')
  ],'other')},
  summon_controls:p=>{const s=readSummonLedger(world,p),profile=selectedWhistle(p);return basic((profile?.name??'笛')+'・相棒操作',s.ok?'仲間 '+s.creatures.length+'体\n'+(profile?.guide??'笛を手に持ってください。')+'\n振る＝召喚・帰還。帰還は無料。使う＝仲間の選択と指示。追加効果は60秒ごと。':'契約を確認できません。',[...(s.ok?s.creatures.slice(0,100).map(c=>({label:label(c)+(s.active===c.id?' [召喚中]':'')+(c.recoverUntil>Date.now()?' [回復 '+Math.ceil((c.recoverUntil-Date.now())/1000)+'秒]':''),creature:c})):[]),...(s.ok&&!s.creatures.length?[page('捕獲・契約の方法','capture')]:[]),...(s.ok&&canForage(s.creatures.find(c=>c.id===s.active))?[R('メテ：落ち枝さがし','召喚獣:採食探索')]:[]),...(s.ok&&canGlow(s.creatures.find(c=>c.id===s.active))?[R('トウビムシ：暗がりの灯','召喚獣:暗がりの灯')]:[]),R('護衛を指示','召喚獣:護衛'),R('追従を指示','召喚獣:追従')])},
  capture:()=>basic('捕獲と契約','芽蹄：結び笛（建材2個を縦に並べてクラフト）が必要。建材は宿・果樹園の落ち枝4個を旅人の作業台で加工すると1個。安全な草地で個体の3m以内に近づき、笛を持って個体をタップしてください。笛を空振りすると召喚・帰還を切り替えます。\n刻脚：序章の帰還報告後、ミツの近くで契約報酬を受け取ります。\nレッキュウ：倒した証1つを集め、共同商店で契約すると仲間になります。\n霞背獣：霞野で観察し、香灯を手に持って安全な個体をタップして契約。\nトウビムシ：倒した証2つを集め、共同商店で契約すると仲間になります。',[
  ],'summon'),
  creatures:p=>{const s=readSummonLedger(world,p);return basic('仲間の一覧',s.ok?(s.creatures.length?'仲間を選ぶと個体の詳細が表示されます。':'まだ仲間がいません。'):'記録を確認できません。',[
   ...(s.ok?s.creatures.slice(0,100).map(c=>({label:label(c)+(s.active===c.id?' [召喚中]':'')+(c.recoverUntil>Date.now()?' [回復 '+Math.ceil((c.recoverUntil-Date.now())/1000)+'秒]':''),creature:c})):[])
  ],'summon')},
  trade:p=>{const s=readSummonLedger(world,p);return basic('交換',s.ok?'共同商店の交換受付。双方を帰還させ、受付付近で相手を選びます。60秒以内の承諾が必要です。':'記録を確認できません。',[
   page('新しい交換を提案する','partners'),...(s.ok?(s.contracts??[]).filter(c=>c.count>0).map(c=>c.count>=c.required&&!c.owned?R(c.name+'を仲間にする ('+c.count+'/'+c.required+')','召喚獣:契約 '+c.species):{label:c.name+' を倒した証 '+c.count+'/'+c.required+(c.owned?' [契約済]':'')}):[]),...(s.ok?s.offers.map(o=>({label:(o.direction==='received'?'受信：':'送信：')+label(o.give)+' ⇄ '+label(o.want),offer:o})):[])
  ],'summon')},
  partners:p=>basic('交換相手','見える位置にいる6m以内のプレイヤーを選んでください。',[
   ...nearbyTradePartners(world,p).filter(tradeAccess).map(q=>({label:q.name,partner:{id:q.id,name:q.name}}))
  ],'trade')
 };
 async function exchange(p,partner){
  const target=()=>tradeAccess(p)?nearbyTradePartners(world,p).find(q=>tradeAccess(q)&&q.id===partner.id&&q.name===partner.name):null;
  let q=target();if(!q){message(p,'交換相手が離れました。');return}
  const own=readSummonLedger(world,p),their=readSummonLedger(world,q);
  if(!own.ok||!their.ok){message(p,'交換記録を確認できません。');return}
  const eligible=(state)=>state.creatures.filter(c=>c.id!==state.active&&!state.offers.some(o=>o.giveId===c.id||o.wantId===c.id));
  const mine=eligible(own),other=eligible(their);if(!mine.length||!other.length){message(p,'交換できる仲間がいません。双方の仲間を戻してください。');return}
  const a=await pick(p,'渡す仲間',partner.name+' に渡す自分の仲間を選んでください。',[...mine.slice(0,100).map(c=>({label:label(c),c})),{label:'中止'}]);
  if(!a?.c||!target())return;
  const b=await pick(p,'受け取る仲間',partner.name+' から受け取りたい仲間を選んでください。',[...other.slice(0,100).map(c=>({label:label(c),c})),{label:'中止'}]);
  if(!b?.c||!target())return;
  if(await confirm(p,'交換提案の確認','相手：'+partner.name+'\n渡す：'+detail(a.c)+'\n受け取る：'+detail(b.c)+'\n\n相手が承諾するまで所有者は変わりません。')){
   if(!target()){message(p,'交換相手が離れました。');return}
   run(p,'召喚獣:交換 | '+partner.name+' | '+a.c.id+' | '+b.c.id)
  }
 }
 async function launch(p,entry='main'){
  let name=entry;const history=[entry];const context=entry==='trade'?'trade':entry==='summon_controls'?'whistle':'journal';
  for(let i=0;i<24;i++){
   if(context==='trade'&&!tradeAccess(p)){message(p,'共同商店の交換受付に戻ってください。');return}
   const view=pages[name]?.(p);if(!view)return;
   const rows=view.rows.map(r=>{
    if(!r.back)return r;
    const parent=history.length>1?history[history.length-2]:null;
    return parent?{label:'← '+(PARENT_LABELS[parent]??'前の画面'),page:parent,back:true}:{label:'閉じる',icon:'textures/ui/memoria/bag/close'};
   });
   const selected=await pick(p,view.title,view.body,rows);if(!selected)return;
   if(context==='trade'&&!tradeAccess(p)){message(p,'共同商店の交換受付に戻ってください。');return}
   if(selected.page){if(selected.back)history.pop();else history.push(selected.page);name=history.at(-1);continue}
   if(selected.command){
    // Clearing/capture/report remain server-validated; no accidental treasure spend.
    if(selected.command==='箱:手掛かり'&&!await confirm(p,'手掛かりを購入','探索片を消費して手掛かりを購入しますか？'))return;
    run(p,selected.command);return
   }
   if(selected.creature){const c=selected.creature;const r=await pick(p,'仲間の詳細',detail(c),[...(context==='whistle'&&allowsSummon(selectedWhistle(p),c.species)&&!(c.recoverUntil>Date.now())?[{label:'この仲間を召喚・切替',command:'召喚獣:召喚 '+c.id}]:[]),{label:'← 仲間の一覧',page:'creatures'}]);if(!r)return;if(r.page){name=r.page;continue}if(r.command)run(p,r.command);return}
   if(selected.partner&&context==='trade'){await exchange(p,selected.partner);return}
   if(selected.offer&&context==='trade'){
    const o=selected.offer,received=o.direction==='received';
    const body=(received?'受け取る：'+detail(o.give)+'\n渡す：'+detail(o.want):'渡す：'+detail(o.give)+'\n受け取る：'+detail(o.want))+'\n残り '+Math.max(0,Math.ceil((o.expiresAt-Date.now())/1000))+'秒';
    const r=await pick(p,'交換提案',body,[...(received?[R('承諾する','召喚獣:承諾 '+o.id)]:[]),R('取り消す','召喚獣:取消 '+o.id),page('← 交換','trade')]);
    if(!r)return;if(r.page){name=r.page;continue}
    if(r.command&&await confirm(p,'交換の確認',r.command.includes('承諾')?body+'\nこの交換を成立させますか？':'この提案を取り消しますか？')&&tradeAccess(p))run(p,r.command);
    return
   }
   return
  }
 }
 function open(p,entry='main'){
  if(!ready(p)||openForms.has(key(p))||!['main','summon_controls','trade'].includes(entry)||entry==='trade'&&!tradeAccess(p))return false;
  const k=key(p);openForms.add(k);
  launch(p,entry).catch(e=>{onError(e);message(p,'手帳を開けませんでした。ほかの画面を閉じて、もう一度使ってください。')}).finally(()=>openForms.delete(k));
  return true
 }
 return {open,ready};
}
// Register components at startup (V2 custom component), native item use as fallback.
// Dedupe by player's shared form lock and short cooldown. Do not open a menu from a random item.
export function installSystemMenu({world,system,ActionFormData,ItemStack,openForms,dispatch,guideStatus=()=>null,civicWorkSummary=()=>"",fieldSummary=()=>"",regionSummary=()=>"",trialSummary=null,journey=null,clockSummary=()=>"",musicSummary=()=>"",shopBalance=()=>null,log=()=>{}}){
 const controller=menuController({world,system,ActionFormData,openForms,dispatch,guideStatus,civicWorkSummary,fieldSummary,regionSummary,trialSummary,journey,clockSummary,musicSummary,shopBalance,onError:()=>log('system menu form failed')});
 const requested=new Map(),grants=new Map();
 function request(p,entry='main'){if(!p||!controller.ready(p)||openForms.has(key(p)))return false;const k=key(p),now=system.currentTick;if((requested.get(k)??-1)>now)return false;requested.set(k,now+10);system.run(()=>controller.open(p,entry));return true}
 function give(p){
  if(!controller.ready(p))return;
  const k=key(p),now=system.currentTick,prev=grants.get(k);
  if(prev?.done||prev?.retry>now)return;
  const s=grantMenuItem(p,id=>new ItemStack(id,1));
  const done=['present','granted_hotbar','granted_inventory','missing_after_grant','uncertain'].includes(s);
  grants.set(k,{done,retry:now+400});
  if(s==='granted_hotbar')message(p,'旅の手帳を受け取りました。持ち物欄で選び、メニューボタンを押してください。');
  else if(s==='granted_inventory')message(p,'旅の手帳を受け取りました。持ち物から手帳を手に持ってメニューを開けます。');
  else if(s==='full'&&!prev)message(p,'持ち物に空きができると旅の手帳を受け取れます。ひとまず「メニュー」で開けます。');
  else if(['missing_after_grant','uncertain'].includes(s)&&!prev)message(p,'旅の手帳の所在を確認できません。チャットの「メニュー」で開けます。');
 }
 try{system.beforeEvents.startup.subscribe(ev=>{ev.itemComponentRegistry.registerCustomComponent('lanternmap:open_journal',{onUse:e=>request(e.source),onUseOn:e=>request(e.source)})})}catch{log('system menu custom component unavailable')}
 try{world.afterEvents.itemUse.subscribe(ev=>{if(ev.itemStack?.typeId===MENU_ITEM)request(ev.source)})}catch{log('system menu itemUse unavailable')}
 try{world.afterEvents.playerSpawn.subscribe(ev=>{if(ev.initialSpawn)system.run(()=>give(ev.player))})}catch{log('system menu spawn event unavailable')}
 system.runInterval(()=>{
  if(world.getDynamicProperty(INIT)!==true)return;
  const players=world.getAllPlayers(),keys=new Set(players.map(key));
  for(const p of players)give(p);
  for(const k of grants.keys())if(!keys.has(k))grants.delete(k);
  for(const k of requested.keys())if(!keys.has(k)||requested.get(k)<system.currentTick)requested.delete(k);
 },100);
 return {request,requestSummon:p=>request(p,'summon_controls'),requestTrade:p=>request(p,'trade')};
}
