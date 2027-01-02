// Hints are personal, optional, and never part of a puzzle's solution proof.
export const TRIAL_HINTS=Object.freeze([
 Object.freeze([
  '南西の草地。緑の碑が、足もとの重さを待っている。',
  '緑の碑のそばにある石の台を見よう。重い仲間なら何ができる？',
  '召喚獣を呼び、重し台をタップして乗ってもらう。緑の碑を調べよう。',
  '南西の根の碑 X-13 Z24、重し台 X-15 Z24。相棒が乗ったら碑を調べる。'
 ]),
 Object.freeze([
  '北西の宿の裏手。暗い灯火台と碑に光が届く方法を探そう。',
  '手に持てる明かりの道具なら、暗い台を照らせそうだ。',
  '調査灯を手に持ち、自分で灯火台をタップして点灯。隣の碑を調べよう。',
  '灯の碑 X-14 Z-18、灯火台 X-12 Z-18。調査灯は作業台で落ち枝・樹脂・結晶から作る。'
 ]),
 Object.freeze([
  '東の見晴らし台。旅の続きへ吹く風は、どちらから見える？',
  '橋がある方角と風見の矢が向く方角を比べよう。',
  '風見をタップして橋の方角（東）へ向ける。信号が届いたら隣の碑を調べよう。',
  '風の碑 X26 Z-8、風見 X25 Z-8。東に向けてから碑を調べる。'
 ])
]);
export const validHintLevels=v=>v===undefined||Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=-1&&n<=3);
export function trialHintLevel(s){if(!s||!Array.isArray(s.steps)||s.steps.length>=3||!validHintLevels(s.hintLevels))return null;return Math.max(0,s.hintLevels?.[s.steps.length]??-1)}
export function trialHintText(s){if(!s||!Array.isArray(s.steps))return '試練の記録を確認できない。';if(s.steps.length===3)return '古門へ戻ろう。';const level=trialHintLevel(s);return level===null?'ヒントの記録を確認できない。':TRIAL_HINTS[s.steps.length][level]}
export function revealTrialHint(s){if(!s?.clue||!Array.isArray(s.steps)||s.steps.length>=3||!validHintLevels(s.hintLevels))return s;const at=s.steps.length,hintLevels=[...(s.hintLevels??[-1,-1,-1])];if(hintLevels[at]>=3)return s;hintLevels[at]++;return {...s,hintLevels}}
