import {world} from '@minecraft/server';
import {chapterKey,chapterRead,chapterView,chapterNext} from './ground_chapter_rules.js';
import {sendReadable} from './display_ja.js';
const read=k=>world.getDynamicProperty(k);
export const groundChapterProgress=p=>{try{return chapterView(read,p.name)}catch{return null}};
function advance(p,op){try{const s=groundChapterProgress(p),k=chapterKey(p.name);if(!s||!k)return false;const next=chapterNext(read(k),p.name,s.chart,op);if(!next)return false;const raw=JSON.stringify(next);world.setDynamicProperty(k,raw);return read(k)===raw}catch{return false}}
// Only called after actual camp investigation and its save, or a verified village
// resident identity/near conversation. This module never grants items or moves people.
export function chapterArchive(p){const s=groundChapterProgress(p);if(!s)return false;if(!s.archive&&!advance(p,'archive'))return false;return true}
export function chapterCamp(p){const s=groundChapterProgress(p);if(!s?.archive)return false;if(['new','archive'].includes(s.phase)&&!advance(p,'camp'))return false;sendReadable(p,'古い書付：忘れられた名前は「巡り」へ返す。名を残そうとする者は、南の宿を訪ねよ。');sendReadable(p,'航路図にない集落の話と関係があるかもしれない。風麦の休憩宿のルナなら、旅人のことを知っている。');return true}
export function chapterWitnessAvailable(p){return groundChapterProgress(p)?.phase==='camp'}
export function chapterWitness(p){if(!advance(p,'witness'))return false;sendReadable(p,'ルナ：昔、何人かの旅人が宿に来た。でも、その人たちの名前だけが帳面から消えたの。最後に泊まった人が「巡り」という言葉を残していった。');sendReadable(p,'ルナ：忘れた方が楽だと言う人もいる。でも私は、覚えていることを書き残すよ。その人たちはヨシの沼の古い水路を調べていた。何が起きたか、見てきて。');return true}

export function groundChapterSummary(p){const q=groundChapterProgress(p);if(!q)return '\n地上の物語：記録を確認できません。';if(!q.archive)return '';
 const lines=['【消えた名前の手がかり】','北の測量所：地図にない集落への航路を確認した。'];
 if(['camp','witness'].includes(q.phase))lines.push('旧街道の書付：「忘れられた名前は巡りへ返す」。南の宿への手がかり。');
 if(q.phase==='witness')lines.push('ルナの証言：宿の帳面から旅人の名前だけが消えた。ルナは覚えていることを書き残すと決めた。旅人はヨシの沼へ向かった。');
 if(q.phase==='witness'&&q.reed)lines.push('ヨシの沼：古い水路の記録を確認した。');
 return '\n'+lines.join('\n')
}
