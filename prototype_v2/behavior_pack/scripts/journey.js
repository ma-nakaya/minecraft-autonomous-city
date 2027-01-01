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
  const ocean=oceanProgress(p),ground=ocean?ocean.ground:null;
  return journeyGoal({story,drainReady:drainStatus(world).status==='complete',drain:drainDiscovery(world,p),tutorialReady:tutorialReady(),tutorial:tutorialProgress(p),underground:p.location.y<70&&p.location.y>=65,coast:coastDiscoveries(world,p),ocean,east:eastProgress(p),sluice:sluiceProgress(p),ground:ground&&p.location.y<-12});
 }catch{return journeyGoal()}
}
export function journeyText(world,p){return goalText(currentJourney(world,p))}
export function journeyCue(world,p){
 const g=currentJourney(world,p);if(g.id==='unknown')return null;
 return '目的：'+g.title+(g.target?' | X'+g.target.x+' Z'+g.target.z:'');
}
