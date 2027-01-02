import {towaWaterworkProgress} from './towa_waterwork.js';
import {groundChapterProgress} from './ground_chapter.js';
import {noviceGuideGoal} from './novice_companion.js';
import {stationGoalFor} from './opening_station.js';
import {tutorialReady,tutorialProgress} from './tutorial.js';
import {readStory,STORY_KEY} from './story_chapter.js';
import {drainStatus,drainDiscovery} from './drain.js';
import {coastDiscoveries} from './coast_rules.js';
import {oceanProgress} from './ocean.js';
import {eastProgress} from './east.js';
import {sluiceProgress} from './sluice.js';
import {journeyGoal,goalText} from './journey_rules.js';
export function currentJourney(world,p){
 try{
  const s=readStory(world.getDynamicProperty(STORY_KEY));
  const story=s.players.find(x=>x.principal===p.name.normalize('NFC').toLowerCase())??{observed:[],heard:[],reported:false};
  const first=!story.reported&&!story.observed.includes('label')?stationGoalFor(p):null;
  if(first==='light')return {id:'station_light',title:'配達台の灯をつける',detail:'広場の左にあるスイッチをタップ。',target:{x:-3,z:12},command:null};
  if(first==='inspect')return {id:'station_inspect',title:'灯の下の荷札を調べる',detail:'配達台で、消えかけた荷札をタップ。',target:{x:-4,z:13},command:null};
  if(first==='report')return {id:'station_report',title:'ナギに荷札を知らせる',detail:'ナギに荷札を見せよう。夜は宿屋で休んでいることがあるけど、大事な知らせなら起こして話せる。',target:null,command:null};
  const novice=noviceGuideGoal(world,p);if(novice)return novice;
  const ocean=oceanProgress(p),ground=ocean?ocean.ground:null;
  return journeyGoal({story,drainReady:drainStatus(world).status==='complete',drain:drainDiscovery(world,p),tutorialReady:tutorialReady(),tutorial:tutorialProgress(p),towaWaterwork:towaWaterworkProgress(p),underground:p.location.y<70&&p.location.y>=65,coast:coastDiscoveries(world,p),ocean,east:eastProgress(p),sluice:sluiceProgress(p),groundChapter:groundChapterProgress(p),ground:ground&&p.location.y<-12});
 }catch{return journeyGoal()}
}
export function journeyText(world,p,stage=0){return goalText(currentJourney(world,p),stage)}
export function journeyCue(world,p){
 const g=currentJourney(world,p);if(g.id==='unknown')return null;
 return '目的：'+g.title;
}
