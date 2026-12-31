import {TRACKS} from './music_tracks.js';
export const VOLUMES=[0,.3,.6,1],DEFAULT_VOLUME=.6;
export function sceneFor({x,y,z,ground,sea,danger,inland=false,over=true}){
 if(!over)return null;
 if(danger)return 'danger';
 if(ground)return sea?'sea':inland?'field':'harbor';
 return y>=63&&x>=-24&&x<=24&&z>=-19&&z<=23?'town':'field';
}
export function preferences(raw){
 if(raw===undefined)return [];
 try{const r=JSON.parse(raw);if(r?.v!==1||!Array.isArray(r.rows)||r.rows.length>256)return null;
 const seen=new Set();for(const e of r.rows){if(typeof e.name!=='string'||!e.name.length||e.name.length>64||seen.has(e.name)||!VOLUMES.includes(e.volume))return null;seen.add(e.name)}return r.rows}catch{return null}
}
export function chooseVolume(rows,name,volume){
 if(!rows||!VOLUMES.includes(volume)||!name||name.length>64)return null;
 const next=rows.filter(e=>e.name!==name);if(next.length>=256)return null;return [...next,{name,volume}];
}
export class MusicDirector{
 constructor(){this.sessions=new Map();this.metrics={plays:0,stops:0,errors:0};}
 removeAbsent(ids){for(const k of this.sessions.keys())if(!ids.has(k))this.sessions.delete(k);}
 update(id,scene,volume,now,adapter){
  let s=this.sessions.get(id);
  if(!s){s={scene:null,candidate:null,since:now,track:null,end:0,ready:now,volume:null,rotation:{},retry:0};this.sessions.set(id,s);}
  const stop=()=>{try{adapter.stop();this.metrics.stops++;s.track=null;return true}catch{this.metrics.errors++;s.retry=now+200;return false}};
  if(now<s.retry)return;
  if(s.candidate!==scene){s.candidate=scene;s.since=now;}
  const change=scene!==s.scene&&(scene==='danger'||scene===null||now-s.since>=60);
  if(s.volume!==volume||change){
   // Only switch after confirmed stop: failures never start a second track.
   if(!stop())return;
   const first=s.volume===null;
   s.volume=volume;if(change)s.scene=scene;
   s.ready=now+(first?20:scene==='danger'?20:60);
  }
  if(!s.scene||!volume)return;
  if(s.track&&now>=s.end){
   if(!stop())return;
   s.ready=now+(s.scene==='danger'?35:100);
  }
  if(s.track||now<s.ready)return;
  const list=TRACKS[s.scene];if(!list)return;
  const index=(s.rotation[s.scene]??0)%list.length,track=list[index];
  try{adapter.play(track.id,volume);this.metrics.plays++;s.rotation[s.scene]=index+1;s.track=track.id;s.end=now+Math.ceil(track.seconds*20)+20}
  catch{this.metrics.errors++;s.retry=now+200;/* ambiguous play: next attempt must stop first */s.volume=null}
 }
 status(){return {players:this.sessions.size,active:[...this.sessions.values()].filter(s=>s.track).length,scenes:[...this.sessions.values()].map(s=>({scene:s.scene,track:s.track,volume:s.volume})),...this.metrics};}
}

