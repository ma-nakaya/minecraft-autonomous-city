import {principal} from './exploration_rules.js';
import {chartRecord} from './northwood_archive_rules.js';
export const CHAPTER_PREFIX='lanternmap:ground.chapter2.v1.',chartKey=w=>'lanternmap:northwood.archive.chart.v1.'+encodeURIComponent(w);
export const chapterKey=name=>principal(name)?CHAPTER_PREFIX+encodeURIComponent(principal(name)):null;
export function chapterRead(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['new','archive','camp','witness'].includes(s.phase)?s:null}catch{return null}}
export function chapterView(read,name){const who=principal(name);if(!who)return null;const c=chartRecord(read(chartKey(who)),who),s=chapterRead(read(chapterKey(who)),name),reed=read('lanternmap:reed.cistern.discovery.v1.'+encodeURIComponent(who));if(!c||!s||reed!==undefined&&reed!==who)return null;return {chart:c.phase,archive:c.phase==='done'||s.phase!=='new',phase:s.phase,reed:reed===who}}
export function chapterNext(raw,name,chart,op){const s=chapterRead(raw,name);if(!s)return null;if(op==='archive'&&s.phase==='new')return {...s,phase:'archive'};if(op==='camp'&&(s.phase==='archive'||s.phase==='new'&&chart==='done'))return {...s,phase:'camp'};if(op==='witness'&&s.phase==='camp')return {...s,phase:'witness'};return null}
