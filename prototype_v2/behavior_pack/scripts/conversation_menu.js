const letterLabels={accept:"手紙の依頼を引き受ける",decline:"今は引き受けない",return:"預かった手紙を返す",deliver:"ナギからの手紙を届ける"};
export function conversationChoices(profile,{working=false,letterOptions=[]}={}){
 const topics=[
  {label:"挨拶する",message:"こんにちは。少し話してもいい？"},
  {label:working?"今の作業について":"仕事について",message:working?"今は何の作業をしているの？":"普段はどんな仕事をしているの？"},
  {label:"町・道について",message:"この町や周辺の道について教えて。"},
  {label:"最近の出来事",message:"最近この辺で何か気になることはあった？"},
  {label:"手伝えること",message:"今、私に手伝えることはある？"},
  {label:"あなた自身について",message:"あなたのことをもう少し教えてくれる？"}
 ];
 // Free input is always accessible and every selected topic uses the same conversational model.
 return [...topics.map(x=>({...x,kind:"topic"})),{label:"自由に話す",kind:"free"},...letterOptions.filter(o=>letterLabels[o]).map(o=>({label:letterLabels[o],kind:"letter",operation:o}))];
}
