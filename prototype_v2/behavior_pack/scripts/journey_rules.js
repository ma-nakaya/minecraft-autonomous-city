// Read-only, personal adventure route. No new completion flags or invented facts.
// Goals describe existing authored interactions; optional routes never lock the world.
export const PURPOSE='あなたは旅の地図師。土地や大切な人の記憶が消えていく。人々を救うため、手掛かりを探して異変の原因を突き止めよう。地図はその旅を助ける道具だ。';
const goal=(id,title,detail,x,z,command=null)=>({id,title,detail,target:x===null?null:{x,z},command});
const WAIT=goal('unknown','冒険の記録を確認中','手帳を開き直そう。まだ確認できない記録を完了したことにはしない。',null,null);
const has=(a,k)=>Array.isArray(a)&&a.includes(k);
export function journeyGoal({story,drain,drainReady,tutorialReady=false,tutorial=null,towaWaterwork=null,underground=false,coast,ocean,east,sluice,groundChapter,ground,regionReady=true}={}){
 if(!story||!Array.isArray(story.observed)||!Array.isArray(story.heard)||typeof story.reported!=='boolean')return WAIT;
 // A player who took a different legitimate path can keep exploring. Never send
 // a player already on the ground back to the sky to repeat an earlier chapter.
 if(ground===true){
  if(!ocean||!east||!Array.isArray(east.markers)||!Array.isArray(ocean.found))return WAIT;
  const e=east.markers;
  if(!has(ocean.found,'signal')&&!e.length)return goal('earth_signal','地上の航路記録を探す','地上の港から東へ。岸に沿って古い木の桟橋を探そう。沖の見張り台の灯のそばの調査札をタップ。深い海の巨大な影には近づかない。',34,-164);
  if(!e.length)return goal('earth_road','霞野の街道へ','港の東、斜面を下って霞野の道標を調べよう。',89,-174);
  if(!has(e,'supply')&&!has(e,'gate')&&!has(e,'archive'))return goal('earth_supply','旧荷継ぎ小屋で霧を照らす道具を学ぶ','道標の先の小屋で、霧を照らすランプの記録を読もう。北の木立と小屋西の花、南東の斜面の草を探す。',108,-182);
  if(!has(e,'gate')&&!has(e,'archive'))return goal('earth_gate','霧を照らすランプで門を開く','カスミ花のはなびら1個とコハク草の根1個を小屋の作業台で組み合わせる（並べ方自由）。香りランプを持ち、東の信号塔の門の札をタップ。',136,-172);
  if(!has(e,'archive'))return goal('earth_archive','信号塔の記録を読む','開いた門の奥、灯塔の調査札で地上の航路記録を確認。',135,-181);
  if(!sluice)return WAIT;
  if(sluice.phase!=='done')return goal('earth_sluice','水返しの工房の仕掛けに挑む','霞野から東へ。荷重盤を重り・相棒・仲間で作動させ、導水弁を開いて奥の証を得る。',170,-174);
  if(groundChapter!==undefined){if(!groundChapter)return WAIT;
   if(!groundChapter.archive)return goal('earth_north_archive','消えた集落の記録を探す','工房の西口から外へ出て、南側の小道を東へ。草原の分かれ道を北へ進もう。水鏡の湖の北側に古い測量所がある。香りランプと重さ板で奥の記録室を開く。',268,-320);
   if(['new','archive'].includes(groundChapter.phase))return goal('earth_camp_trace','ルート地図に残された旧街道を調べる','北の森の西の街道へ。木々の向こうに煙と古い布屋根が見える。野営地の記録を調べよう。敵との戦闘は必須ではない。',236,-280);
   if(groundChapter.phase==='camp')return goal('earth_runa_witness','消えた旅人についてルナに聞く','南の風麦の休憩宿でルナに話しかけ、「古い書付を見せる」を選ぼう。昼は受付にいる。',278,-81);
   if(!groundChapter.reed)return goal('earth_reed_trace','旅人が向かったヨシの沼を探す','南東に広がるヨシの沼。水見小屋から旧い水路へ、取水と排水の仕掛けを調べる。',351,78);
   if(groundChapter.road===undefined||groundChapter.road==='none')return goal('earth_road_report','水路の記録を道の番人に見せる','ヨシの沼の東へ。赤土の街道の休憩所にいるルゥに話しかけよう。ルゥが近くにいるときは地図の机からも相談できる。',469,106);
   if(groundChapter.road==='requested')return goal('earth_road_note','ルゥの書付を読む','ルゥが机に向かって記録を書き、本棚の上へ置く。書付ができたらタップしよう。',466,106);
   if(!groundChapter.workshop)return goal('earth_road_workshop','巡り手の荷物を調べる','道守りの休憩所から少し西へ。古い荷物工房の二つの信号を合わせ、奥の荷物を確認しよう。',455,110);
   if(groundChapter.springAvailable){if(!groundChapter.springPump)return goal('earth_spring_pump','泉の森の水くみ設備を直す','赤土の街道を東へ。泉の森の水くみ小屋には壊れた設備がある。水番イオを探し、電源と踏み板を使おう。',618,65);if(groundChapter.spring==='none'||groundChapter.spring===undefined)return goal('earth_spring_witness','水番イオに荷物の記録を見せる','泉の森の水くみ小屋で、イオに旧荷物工房のことを話そう。',609,70);if(groundChapter.spring==='requested')return goal('earth_spring_note','イオの書付を読む','イオが小屋の棚の上に書付を残す。近くで待ち、できたら調べよう。',613,72);if(groundChapter.spring==='read'&&groundChapter.dispatchAvailable){if(groundChapter.dispatch==='read'&&groundChapter.kayeri){const k=groundChapter.kayeri;if(k.phase==='new')return goal('earth_kayeri_diary','セナの家を探す','泉の森から東に進むとカエリの里がある。広場の北西の家を調べよう。',689,103);if(k.phase==='diary')return goal('earth_kayeri_rita','リタに話を聞く','セナの家の西隣か、南の共同作業所にリタがいる。',675,105);if(k.phase==='rita')return goal('earth_kayeri_ledger','渡り商会の帳面を探す','広場から東の商店へ。机の上を調べよう。',708,104);if(k.phase==='ledger')return goal('earth_kayeri_ao','アオに話を聞く','商店の中にいるアオに帳面を尋ねよう。',711,104);if(k.phase==='ao')return goal('earth_kayeri_depot','東の倉庫を調べる','倉庫の高い所にある的を弓で射よう。奥に残された記録を探す。',733,117);if(k.phase==='depot'&&groundChapter.hollow?.phase==='new')return goal('earth_hollow_relay','研究所へ入る','里の北東の道を進み、山の入り口を探そう。的と足元の仕掛けは同時に動かす。',786,110);if(k.phase==='depot'&&groundChapter.hollow?.phase==='relay')return goal('earth_hollow_arena','セナを探す','研究所の奥から光がもれている。扉の先へ進もう。',805,122);if(k.phase==='depot'&&groundChapter.hollow?.phase==='confrontation')return goal('earth_hollow_fight','セナを救う','巡り手の番人と戦い、装置を止めよう。',808,130);if(k.phase==='depot'&&groundChapter.hollow?.phase==='loss')return goal('earth_hollow_escape','研究所から逃げる','非常口が開いた。セナを忘れず外に出よう。',831,126);if(k.phase==='depot'&&groundChapter.hollow?.phase==='escape'&&groundChapter.recovery){const r=groundChapter.recovery;if(r.phase==='new')return goal('earth_recovery_mira','道守りの砦を訪ねる','研究所の出口から東へ。砦のミラにセナの話をしよう。',864,124);if(r.phase==='heard')return goal('earth_recovery_scout','斥候を追い払う','工房で装備を整え、砦の東の見張りを追い払おう。',882,140);if(r.phase==='trained')return goal('earth_recovery_report','ミラに報告する','砦に戻ってミラと話そう。',864,124);if(r.phase==='ready'&&groundChapter.final){const f=groundChapter.final;if(f.phase==='new')return goal('earth_final_entry','最後の装置へ','砦の東の道から山へ。ふたつの的と足場を探そう。',918,128);if(f.phase==='entry'||f.phase==='challenge')return goal('earth_final_battle','レグナを止める','光る導線を弓で狙い、盾が消えたら相棒と攻めよう。強い波は柱で防ごう。',941,128);if(f.phase==='finished')return goal('earth_final_memorial','記憶の館へ','装置の奥で残された記録を読もう。',963,125);if(f.phase==='memorial')return goal('earth_postgame','新しい世界へ','本編クリア。仲間と世界を巡り、まだ見ぬ土地への旅を続けよう。',null,null)}if(r.phase==='ready')return goal('earth_recovery_final','巡り手の本拠地へ','ミラから東への道を聞いた。最後の施設は今後開く。',null,null)}if(k.phase==='depot'&&groundChapter.hollow?.phase==='escape')return goal('earth_hollow_recover','セナの記憶を守る','番人の装置を止める方法を探そう。道守りの砦へ続く道は今後開拓する。',null,null);if(k.phase==='depot')return goal('earth_kayeri_complete','セナの行方を追う','倉庫の記録から、セナは地下へ運ばれたと分かった。次の土地は今後開拓する。',null,null)}if(groundChapter.dispatch==='read')return goal('earth_dispatch_complete','セナの名前を取り戻す','巡り手の荷札で次の犠牲者の名が判明した。東に運ばれる荷と道具の行方を追おう。次の地域は今後開拓する。',null,null);if(groundChapter.dispatchCleared)return goal('earth_dispatch_cache','巡り手の荷札を確かめる','見張り所の奥に残された箱を調べよう。',623,142);return goal('earth_dispatch_chase','巡り手の使いをしりぞける','泉の森の南東、石造りの見張り所の北に使いがいる。相棒と共闘できる。危険なら西の道へ退こう。',618,129)}if(groundChapter.spring==='read')return goal('earth_spring_complete','名前を消す巡り手を追う','イオの書付で、巡り手が人の名前をわざと消していることが分かった。次の土地への道を探ろう。新しい航路は今後の開拓で増える。',null,null);}
   return goal('earth_chapter2_complete','消えた名前の謎を追う','ルナが覚えていた旅人のこと、北のルート地図、古い水路の記録を得た。記録は手帳に残る。道守りの書付を読み、西の旧荷物工房の荷物を確認した。巡り手の計画を止めるため、さらに実物の証拠を探そう。',null,null);
  }
  return goal('earth_free','地上の地図を広げる','霞野の生物と素材を図鑑へ。隠れた場所や旧設備を探索しよう。次の地域への道は今後の開拓で増える。',null,null);
 }
 if(ground===null)return WAIT;
 if(!has(story.observed,'label')&&!story.reported)return goal('label','古い荷運び場の記録を探す','ナギの話に出た荷運び場は中央通りの南東。白い荷札か荷台の灯をタップ。光の道標に沿って歩こう。',17,16,'物語:調べる');
 if(!story.reported&&!has(story.observed,'east')&&!story.heard.some(x=>['nagi','mitsu','oru'].includes(x)))return goal('witness','街の住民に荷札の話を聞く','ナギ、オル、ミツの近くで「手がかり」の話題を選ぶ。古い宿場の事情と谷を越える理由がわかる。',17,16);
 if(!story.reported&&!has(story.observed,'east')&&drainReady){
  if(!drain)return WAIT;
  if(!drain.intake)return goal('underground_intake','地下水路で旧街道の手掛かりを探す','市場の東南、灯の立つ階段（X=-3 Z=21）から地下へ。水タンクの水を入れるバルブを調べる。地下調査は別の道を選んでも進められる。',underground?-15:-3,underground?16:21);
  if(!drain.outlet)return goal('underground_outlet','導水路をたどって水を出すバルブへ','青い水路に沿って水を出すバルブをタップ。地下で水がどこへ運ばれるかを確かめる。',-11,18);
  if(!drain.cabinet)return goal('underground_cabinet','旧水路の整備記録を読む','水を入れるバルブと水を出すバルブを調べたので、奥の記録箱をタップ。旧宿場への手掛かりがある。',-11,20);
 }
 if(!story.reported&&!has(story.observed,'east')&&tutorialReady&&drain?.cabinet){
  if(!tutorial)return WAIT;
  if(!tutorial.defeated)return goal('tutorial_fight','地下の管殻虫を退治する','旧水路の西側に点検室がある。小枝の杖（落ち枝3本を旅人の作業台でL字）またはまもりの杖（建材3個をL字）を装備。管殻虫が膨らんだら一歩下がり、反撃しよう。相棒の護衛でも良い。先へ行く別ルートも自由。',underground?-18:-3,underground?15:21);
  if(tutorial.reward==='new')return goal('tutorial_record','点検室の奥に残された記録を探す','管殻虫を倒した。点検設備の扉を調べ、奥の記録を確認しよう。',-19,17);
  if(tutorial.reward==='pending')return goal('tutorial_uncertain','点検材料の受領結果を確認する','受領が未確定のため同じ素材は再付与しない。旧宿場への旅は続けられる。',-19,17);
  if(towaWaterwork?.phase==='new')return goal('towa_sabotage','水路に隠された異変を止める','点検室の先、旧い整備室。二つの回路と、そこで消された名前の記録を探そう。道具がなければ棚を調べよう。',-21,23);
  if(towaWaterwork?.phase==='proved')return goal('towa_sabotage_record','異変を起こした人物の記録を調べる','開いた格子の奥へ。水路の異変と荷札が消えた事件につながる手がかりがある。',-22,27);

 }
 if(!story.reported&&!has(story.observed,'east'))return goal('east_tower','谷の向こうの旧宿場へ','旧宿場の灯塔へ。南の尾根道、谷の迂回、旧橋の補修から選べる。灯塔の青い調査札をタップ。',92,-15);
 if(!story.reported&&!has(story.heard,'yuno'))return goal('yuno','旧宿場のユノに話を聞く','灯塔付近のユノをタップして話を聞こう。なぜ地図から消えたのか確かめよう。',92,-15,'物語:ユノ');
 if(!story.reported)return goal('report','トワへ帰って調査を報告する','西側のミツ、ナギ、オルの誰かをタップして、消えた記憶のことを伝えよう。',0,13,'物語:報告');
 // Main story moves onward to ground rather than an endless list of features.
 if(!Array.isArray(coast))return WAIT;
 if(!has(coast,'shore'))return goal('shore','地上につながる航路を探す','街の北へ。斜面を下り潮砂浜の標をタップ。高原の試練などは寄り道してもよい。',7,-56);
 if(!has(coast,'reef'))return goal('reef','潮渡りの標を見つける','浜の東側にある岩場をたどろう。海の小さな岩をジャンプで渡るか泳ぎ、風渡り台の標をタップ。陸の相棒は笛で戻しておこう。',9,-81);
 return goal('descent','風渡り台から地上へ降りる','岩礁の風渡り台の青い標を再度タップし「地上へ降りる」を選ぶ。いよいよ地上の冒険へ。',9,-81);
}
const firstHints={earth_recovery_mira:'研究所の出口から東の砦へ。',earth_recovery_scout:'砦の東の見張りに気をつけよう。',earth_recovery_report:'砦のミラに報告しよう。',earth_hollow_fight:'セナのいる部屋を探し、番人を止めよう。',earth_hollow_escape:'研究所の東に非常口が開いた。外へ。',earth_hollow_relay:'里の北東、山の入り口へ。',earth_hollow_arena:'扉の奥を探そう。',earth_kayeri_diary:'泉の森から東へ。集落の広場を探そう。',earth_kayeri_rita:'セナを知る人に話を聞こう。',earth_kayeri_ledger:'商店の帳面を探そう。',earth_kayeri_ao:'商店のアオに尋ねよう。',earth_kayeri_depot:'倉庫の扉を開ける仕掛けを探そう。',label:'ナギが教えてくれた南東の荷運び場へ。白い荷札が目印。',witness:'荷札のことを、近くにいる住民に聞いてみよう。',underground_intake:'街の地下へ。青い水路の入口を探そう。',underground_outlet:'水路の流れをたどって奥へ。',underground_cabinet:'水路の奥に整備の記録がある。',tutorial_fight:'点検室の西側にいる小さな怪物を退治しよう。',tutorial_record:'点検室の奥の扉を調べよう。',towa_sabotage:'点検室の奥。二本の配線と灯りを観察しよう。',towa_sabotage_record:'格子の奥に残されていた記録を読もう。',east_tower:'谷の向こうに見える灯塔を目指そう。',yuno:'灯塔の近くでユノに話を聞こう。',report:'街に戻って、調査で分かったことを伝えよう。',shore:'街の北、海へ続く斜面を下ろう。',reef:'浜の東側、海に顔を出した岩を探そう。',descent:'岩礁の標から地上へ降りよう。',earth_signal:'港の東の岸をたどり、沖の灯を探そう。',earth_road:'港から東へ、斜面を下ろう。',earth_supply:'道標から先の小屋を目指そう。霧に役立つ道具がある。',earth_gate:'小屋で学んだ道具を持って、東の信号塔へ。',earth_archive:'門の奥に残された記録を探そう。',earth_sluice:'東へ向かい、水を使う工房を探そう。',earth_north_archive:'工房の西口を出て、南側の小道を東へ。草原の分かれ道から北の森へ。',earth_camp_trace:'森の西の道で、煙の上がる布屋根を探そう。',earth_runa_witness:'風麦の里の宿でルナに書付を見せよう。',earth_reed_trace:'ヨシの沼の水見小屋から古い水路へ。',earth_road_report:'赤土の街道でルゥを探そう。',earth_road_note:'休憩所の本棚の上に書付が置かれる。',earth_road_workshop:'休憩所から西の古い荷物工房へ。',earth_spring_pump:'赤土の街道の東、泉の森にある水くみ小屋へ。',earth_spring_witness:'水くみ小屋にいるイオを探そう。',earth_spring_note:'水くみ小屋の資材棚に書付が置かれる。',earth_dispatch_chase:'泉の森の南東、石造りの見張り所の北の高台へ。',earth_dispatch_cache:'石造りの見張り所の奥を調べよう。'};
export function goalText(g,stage=0){return PURPOSE+'\n\n【次の目的】'+g.title+'\n'+(stage===0?firstHints[g.id]??g.detail:g.detail)+(stage>=2&&g.target?'\n目印：X='+g.target.x+' Z='+g.target.z:'')}

// The current main-story objective wins an ordinary tap only at its own NPC.
export function objectiveResidentCommand(goalId,npcId){if(goalId==='yuno'&&npcId==='yuno')return '物語:ユノ';if(goalId==='report'&&['nagi','mitsu','oru'].includes(npcId))return '物語:報告';return null;}
