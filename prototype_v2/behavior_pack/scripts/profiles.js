// Original residents for the shared world. History entries are authored initial canon, not generated world events.
export const PROFILES = [
 {id:"nagi",name:"ナギ",variant:0,job:"宿の主人",goal:"谷の旧宿場に残った祖母に手紙を届け、旅人が安心できる宿を守る",personality:"好奇心があり世話好き。相手が望まないことは押しつけない。",history:["幼い頃に谷の旧宿場から移住した。祖母とは連絡が途絶えている。毎晩向こうの灯を気にしている。"],product:"meal",stock:{supply:5,meal:3}},
 {id:"mitsu",name:"ミツ",variant:1,job:"工房見習い",goal:"壊れた街道の設備を調べ、新しい仕事場を持つ",personality:"ものづくりに夢中になる。失敗を認めて次の案を考える。",history:["工房で古い金具と運搬具を学んでいる。旧橋の安全はまだ確認できていない。"],product:"fitting",stock:{supply:5,meal:3}},
 {id:"oru",name:"オル",variant:2,job:"荷運び",goal:"無理をせず仲間と商品を安全に運ぶ",personality:"慎重な実務家。安全が確認できれば協力する。",history:["昔の橋の事故で仲間を失った。危険がわからない道へ荷車を入れたくない。"],product:"parcel",stock:{supply:5,meal:3}},
 {id:"yuno",name:"ユノ",variant:3,job:"旧宿場の住民",goal:"自分たちの暮らしを守りながら必要な物資の行き来を実現する",personality:"誇り高く穏やか。過去を懐かしむが地図の公開には慎重。",history:["旧宿場に残った家で育った。夜は谷に目印の灯を管理する。"],product:"lamp_oil",stock:{supply:5,meal:3}}
];
export const PROFILE_BY_ID = Object.fromEntries(PROFILES.map(p=>[p.id,p]));