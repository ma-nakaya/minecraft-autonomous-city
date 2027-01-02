import {finalProgress} from './final_encounter.js';
import {recoveryProgress} from './outpost_residents.js';
import {hollowProgress} from './hollow_relay.js';
import {kayeriProgress} from './kayeri.js';
import {SPRING_DISPATCH as DISPATCH} from './spring_dispatch_plan.js';
import {SITE_KEY,STATE_KEY,dispatchRead,dispatchReceipt,receiptKey} from './spring_dispatch_rules.js';
import {exactRecord} from './exact_site_rules.js';
import {principal} from './exploration_rules.js';
import {pumpReceipt} from './spring_pump_rules.js';
import {groundTileReady} from './ground_tile.js';
import {world} from '@minecraft/server';
import {chapterKey,chapterRead,chapterView,chapterNext} from './ground_chapter_rules.js';
import {readTreasureLedger} from './treasure.js';
import {sendReadable} from './display_ja.js';
const read=k=>world.getDynamicProperty(k);
export const groundChapterProgress=p=>{try{const s=chapterView(read,p.name);if(!s)return null;if(s.road==='read'){s.workshop=!!readTreasureLedger(world,p).opened.east_workshop;s.springAvailable=groundTileReady('springwood_06');const who=principal(p.name),r=pumpReceipt(read('lanternmap:spring.pump.player.v1.'+encodeURIComponent(who)),who);s.springPump=r?.phase==='done';s.spring=s.spring??'none';if(s.spring==='read'){const site=exactRecord(read(SITE_KEY),DISPATCH),st=dispatchRead(read(STATE_KEY)),receipt=dispatchReceipt(read(receiptKey(p.name)),p.name);s.dispatchAvailable=site?.phase==='complete';s.dispatchCleared=st?.phase==='cleared';s.dispatch=receipt?.phase??'unknown';if(s.dispatch==='read'){s.kayeri=kayeriProgress(p);if(s.kayeri?.phase==='depot'){s.hollow=hollowProgress(p);if(s.hollow?.phase==='escape'){s.recovery=recoveryProgress(p);if(s.recovery?.phase==='ready')s.final=finalProgress(p)}}}}}return s}catch{return null}};
function advance(p,op){try{const s=groundChapterProgress(p),k=chapterKey(p.name);if(!s||!k)return false;const next=chapterNext(read(k),p.name,s.chart,op,s.reed,!!(s.workshop&&s.springAvailable&&s.springPump));if(!next)return false;const raw=JSON.stringify(next);world.setDynamicProperty(k,raw);return read(k)===raw}catch{return false}}
// Only called after actual camp investigation and its save, or a verified village
// resident identity/near conversation. This module never grants items or moves people.
export function chapterArchive(p){const s=groundChapterProgress(p);if(!s)return false;if(!s.archive&&!advance(p,'archive'))return false;return true}
export function chapterCamp(p){const s=groundChapterProgress(p);if(!s?.archive)return false;if(['new','archive'].includes(s.phase)&&!advance(p,'camp'))return false;sendReadable(p,'古い書付：忘れられた名前は「巡り」へ返す。名を残そうとする者は、南の宿を訪ねよ。');sendReadable(p,'ルート地図にない集落の話と関係があるかもしれない。風麦の休憩宿のルナなら、旅人のことを知っている。');return true}
export function chapterWitnessAvailable(p){return groundChapterProgress(p)?.phase==='camp'}
export function chapterWitness(p){if(!advance(p,'witness'))return false;sendReadable(p,'ルナ：昔、何人かの旅人が宿に来た。でも、その人たちの名前だけが帳面から消えたの。最後に泊まった人が「巡り」という言葉を残していった。');sendReadable(p,'ルナ：忘れた方が楽だと言う人もいる。でも私は、覚えていることを書き残すよ。その人たちはヨシの沼の古い水路を調べていた。何が起きたか、見てきて。');return true}

export function chapterRoadRequest(p){const s=groundChapterProgress(p);if(!s||s.phase!=='witness'||!s.reed)return false;return s.road!=='none'||advance(p,'roadRequest')}
export function chapterRoadRead(p){const s=groundChapterProgress(p);if(!s||!s.reed||s.phase!=='witness'||s.road==='none')return false;return s.road==='read'||advance(p,'roadRead')}
export function chapterSpringAvailable(p){const s=groundChapterProgress(p);return !!s?.workshop&&s.springAvailable&&s.road==='read'}
export function chapterSpringRequest(p){const s=groundChapterProgress(p);if(!chapterSpringAvailable(p)||!s.springPump)return false;return s.spring!=='none'||advance(p,'springRequest')}
export function chapterSpringRead(p){const s=groundChapterProgress(p);if(!chapterSpringAvailable(p)||!s.springPump||s.spring==='none')return false;return s.spring==='read'||advance(p,'springRead')}
export function groundChapterSummary(p){const q=groundChapterProgress(p);if(!q)return '\n地上の物語：記録を確認できません。';if(!q.archive)return '';
 const lines=['【消えた名前の手がかり】','北の測量所：地図にない集落への航路を確認した。'];
 if(['camp','witness'].includes(q.phase))lines.push('旧街道の書付：「忘れられた名前は巡りへ返す」。南の宿への手がかり。');
 if(q.phase==='witness')lines.push('ルナの証言：宿の帳面から旅人の名前だけが消えた。ルナは覚えていることを書き残すと決めた。旅人はヨシの沼へ向かった。');
 if(q.phase==='witness'&&q.reed)lines.push('ヨシの沼：古い水路の記録を確認した。');
 if(q.road==='requested')lines.push('路番ルゥに水路の記録を示した。新しい書付ができるのを待とう。');if(q.road==='read')lines.push('道守りの書付：記録を守る旅人たちは巡り手に逆らう。西の旧荷物工房に残る荷物を確かめよう。');if(q.workshop)lines.push('旧荷物工房：残された荷物の記録を取り戻した。');if(q.springPump)lines.push('泉の森：壊れた水くみ設備を直した。');if(q.spring==='requested')lines.push('水番イオに荷物の記録を示した。書付を待とう。');if(q.spring==='read')lines.push('イオの証言：渡り商会は持ち主の消えた荷物を売る。巡り手は人の名前も消しており、まだ次の土地へ進んでいる。');if(q.dispatch==='read')lines.push('見張り所で巡り手の荷札を確認した。次の土地へ運ばれる名前はセナ。名前を消す道具も移送される。');if(q.kayeri&&q.kayeri.phase!=='new')lines.push('カエリの里：セナの日記を読んだ。');if(['rita','ledger','ao','depot'].includes(q.kayeri?.phase))lines.push('リタの話：セナは仮面の一団に連れ去られた。');if(['ledger','ao','depot'].includes(q.kayeri?.phase))lines.push('渡り商会の帳面：東の倉庫へ向かった。');if(q.kayeri?.phase==='depot')lines.push('倉庫：セナはさらに地下の施設へ運ばれた。');if(q.hollow&&q.hollow.phase!=='new')lines.push('研究所の二つの仕掛けを動かした。');if(['loss','escape'].includes(q.hollow?.phase))lines.push('セナは名前を消され、別の生き物になった。セナの記憶を守るため、巡り手を止めよう。');if(q.recovery&&q.recovery.phase!=='new')lines.push('道守りのミラにセナの話をした。');if(q.recovery?.gear)lines.push('道守りのコートを装備した。');if(['trained','ready'].includes(q.recovery?.phase))lines.push('砦の外で巡り手の斥候を追い払った。');if(q.recovery?.phase==='ready')lines.push('巡り手の本拠地への道をミラに教わった。');if(q.final&&q.final.phase!=='new')lines.push('山の中の光る仕掛けを動かし、最後の扉を開けた。');if(q.final?.phase==='challenge')lines.push('巡り手の長レグナと戦う。相棒と力を合わせる。');if(['finished','memorial'].includes(q.final?.phase))lines.push(q.final.participated?'レグナを倒し、世界を変える装置を止めた。':'装置が止まり、新しい世界に向かう記録を見つけた。');if(q.final?.phase==='memorial')lines.push('消えた人々の記憶を胸に、相棒と次の旅へ。海の向こうにも世界が続いている。');return '\n'+lines.join('\n')
}
