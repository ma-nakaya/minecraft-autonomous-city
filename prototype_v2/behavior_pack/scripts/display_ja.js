// Display-only text boundary. Never pass commands/IDs through this function.
import {READABLE_TERMS} from './readable_terms.js';
const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const words=new RegExp(Object.keys(READABLE_TERMS).sort((a,b)=>b.length-a.length).map(escaped).join('|'),'g');
export function readableText(s){return typeof s==='string'?s.replace(words,k=>READABLE_TERMS[k]):s}
export function sendReadable(target,s){return target.sendMessage(readableText(s))}
export function readableActionBar(target,s){return target.onScreenDisplay.setActionBar(readableText(s))}
let titleObserver=null;export function configureTitleObserver(f){titleObserver=f}
export function readableTitle(target,s,o){try{titleObserver?.(target,o)}catch{}return target.onScreenDisplay.setTitle(readableText(s),o?.subtitle===undefined?o:{...o,subtitle:readableText(o.subtitle)})}
export class ReadableForm{constructor(Ctor){this.form=new Ctor()}title(s){this.form.title(readableText(s));return this}body(s){this.form.body(readableText(s));return this}button(s,...args){this.form.button(readableText(s),...args);return this}textField(label,placeholder,...args){this.form.textField(readableText(label),readableText(placeholder),...args);return this}show(p){return this.form.show(p)}}
