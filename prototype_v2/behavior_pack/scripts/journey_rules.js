// Read-only, personal adventure route. No new completion flags or invented facts.
// Goals describe existing authored interactions; optional routes never lock the world.
export const PURPOSE='あなたは旅の地図師。土地や大切な人の記憶が消えていく。人々を救うため、手掛かりを探して異変の原因を突き止めよう。地図はその旅を助ける道具だ。';
const goal=(id,title,detail,x,z,command=null)=>({id,title,detail,target:x===null?null:{x,z},command});
const WAIT=goal('unknown','冒険の記録を確認中','手帳を開き直そう。まだ確認できない記録を完了したことにはしない。',null,null);
const has=(a,k)=>Array.isArray(a)&&a.includes(k);
export function journeyGoal({story,drain,drainReady,tutorialReady=false,tutorial=null,underground=false,coast,ocean,east,sluice,ground,regionReady=true}={}){
 if(!story||!Array.isArray(story.observed)||!Array.isArray(story.heard)||typeof story.reported!=='boolean')return WAIT;
 // A player who took a different legitimate path can keep exploring. Never send
 // a player already on the ground back to the sky to repeat an earlier chapter.
 if(ground===true){
  if(!ocean||!east||!Array.isArray(east.markers)||!Array.isArray(ocean.found))return WAIT;
  const e=east.markers;
  if(!has(ocean.found,'signal')&&!e.length)return goal('earth_signal','地上の航路記録を探す','地上の港から東の岩礁へ。灯のそばの調査札をタップ。海中の巨大異形には近づかない。',34,-164);
  if(!e.length)return goal('earth_road','霞野の街道へ','港の東、斜面を下って霞野の道標を調べよう。',89,-174);
  if(!has(e,'supply')&&!has(e,'gate')&&!has(e,'archive'))return goal('earth_supply','旧荷継ぎ小屋で霧を照らす道具を学ぶ','道標の先の小屋で、霧を照らすランプの記録を読もう。北の木立と小屋西の花、南東の斜面の草を探す。',108,-182);
  if(!has(e,'gate')&&!has(e,'archive'))return goal('earth_gate','霧を照らすランプで門を開く','カスミ花の花弁1個とコハク草の根1個を小屋の作業台で組み合わせる（並べ方自由）。香りランプを持ち、東の信号塔の門の札をタップ。',136,-172);
  if(!has(e,'archive'))return goal('earth_archive','信号塔の記録を読む','開いた門の奥、灯塔の調査札で地上の航路記録を確認。',135,-181);
  if(!sluice)return WAIT;
  if(sluice.phase!=='done')return goal('earth_sluice','水返しの工房の仕掛けに挑む','霞野から東へ。荷重盤を重り・相棒・仲間で作動させ、導水弁を開いて奥の証を得る。',170,-174);
  return goal('earth_free','地上の地図を広げる','霞野の生物と素材を図鑑へ。隠れた場所や旧設備を探索しよう。次の地域への道は今後の開拓で増える。',null,null);
 }
 if(ground===null)return WAIT;
 if(!has(story.observed,'label')&&!story.reported)return goal('label','古い荷札を調べる','中央通りの南側、オルの荷運び拠点。白い荷札か荷台の灯をタップ。光の道標に沿って歩こう。',17,16,'物語:調べる');
 if(!story.reported&&!has(story.observed,'east')&&!story.heard.some(x=>['nagi','mitsu','oru'].includes(x)))return goal('witness','街の住民に荷札の話を聞く','ナギ、オル、ミツの近くで「手がかり」の話題を選ぶ。古い宿場の事情と谷を越える理由がわかる。',17,16);
 if(!story.reported&&!has(story.observed,'east')&&drainReady){
  if(!drain)return WAIT;
  if(!drain.intake)return goal('underground_intake','地下水路で旧街道の手掛かりを探す','市場の東南、灯の立つ階段（X=-3 Z=21）から地下へ。貯水槽の取水弁を調べる。地下調査は別の道を選んでも進められる。',underground?-15:-3,underground?16:21);
  if(!drain.outlet)return goal('underground_outlet','導水路をたどって排水弁へ','青い水路に沿って排水弁をタップ。地下で水がどこへ運ばれるかを確かめる。',-11,18);
  if(!drain.cabinet)return goal('underground_cabinet','旧水路の整備記録を読む','取水弁と排水弁を調べたので、奥の記録箱をタップ。旧宿場への手掛かりがある。',-11,20);
 }
 if(!story.reported&&!has(story.observed,'east')&&tutorialReady&&drain?.cabinet){
  if(!tutorial)return WAIT;
  if(!tutorial.defeated)return goal('tutorial_fight','地下の管殻虫を退治する','旧水路の西側に点検室がある。小枝の杖（落ち枝3本を旅人の作業台でL字）またはまもりの杖（建材3個をL字）を装備。管殻虫が膨らんだら一歩下がり、反撃しよう。相棒の護衛でも良い。先へ行く別ルートも自由。',underground?-18:-3,underground?15:21);
  if(tutorial.reward==='new')return goal('tutorial_record','点検弁を回し奥の記録箱を調べる','管殻虫を倒した。点検室の弁をタップして扉を開け、奥の記録箱で管殻片と記録を受け取る。',-19,17);
  if(tutorial.reward==='pending')return goal('tutorial_uncertain','点検材料の受領結果を確認する','受領が未確定のため同じ素材は再付与しない。旧宿場への旅は続けられる。',-19,17);
 }
 if(!story.reported&&!has(story.observed,'east'))return goal('east_tower','谷の向こうの旧宿場へ','旧宿場の灯塔へ。南の尾根道、谷の迂回、旧橋の補修から選べる。灯塔の青い調査札をタップ。',92,-15);
 if(!story.reported&&!has(story.heard,'yuno'))return goal('yuno','旧宿場のユノに話を聞く','灯塔付近のユノに「手がかり」の話題を選ぶ。なぜ地図から消えたのか確かめよう。',92,-15,'物語:ユノ');
 if(!story.reported)return goal('report','トワへ帰って調査を報告する','西側のミツ、ナギ、オルの近くで帰還報告。見つけた記録から小さな街の発展が始まる。',0,13,'物語:報告');
 // Main story moves onward to ground rather than an endless list of features.
 if(!Array.isArray(coast))return WAIT;
 if(!has(coast,'shore'))return goal('shore','地上につながる航路を探す','街の北へ。斜面を下り潮砂浜の標をタップ。高原の試練などは寄り道してもよい。',7,-56);
 if(!has(coast,'reef'))return goal('reef','潮渡りの標を見つける','浜から浅瀬と岩礁を渡り、風渡り台の標をタップ。',9,-81);
 return goal('descent','風渡り台から地上へ降りる','岩礁の風渡り台の青い標を再度タップし「地上へ降りる」を選ぶ。いよいよ地上の冒険へ。',9,-81);
}
const firstHints={label:'中央通りの南、荷運びの場所へ。白い荷札が目印。',witness:'荷札のことを、近くにいる住民に聞いてみよう。',underground_intake:'街の地下へ。青い水路の入口を探そう。',underground_outlet:'水路の流れをたどって奥へ。',underground_cabinet:'水路の奥に整備の記録がある。',tutorial_fight:'点検室の西側にいる小さな怪物を退治しよう。',tutorial_record:'点検室の奥の扉を調べよう。',east_tower:'谷の向こうに見える灯塔を目指そう。',yuno:'灯塔の近くでユノに話を聞こう。',report:'街に戻って、調査で分かったことを伝えよう。',shore:'街の北、海へ続く斜面を下ろう。',reef:'浅瀬の向こうに見える岩礁へ。',descent:'岩礁の標から地上へ降りよう。',earth_signal:'港の東、岩礁の灯りを探そう。',earth_road:'港から東へ、斜面を下ろう。',earth_supply:'道標から先の小屋を目指そう。霧に役立つ道具がある。',earth_gate:'小屋で学んだ道具を持って、東の信号塔へ。',earth_archive:'門の奥に残された記録を探そう。',earth_sluice:'東へ向かい、水を使う工房を探そう。'};
export function goalText(g,stage=0){return PURPOSE+'\n\n【次の目的】'+g.title+'\n'+(stage===0?firstHints[g.id]??g.detail:g.detail)+(stage>=2&&g.target?'\n目印：X='+g.target.x+' Z='+g.target.z:'')}
