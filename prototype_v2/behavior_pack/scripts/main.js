import {quickBenchBlock,quickBenchEligible,quickBenchCue,openQuickBench,quickBenchStatus} from './quick_bench.js';
import {groundWireCapsInstall,groundWireCapsStatus,groundWireCapsProtected} from './ground_wire_caps.js';
import {routeWireCapsInstall,routeWireCapsStatus,routeWireCapsProtected} from './route_wire_caps.js';
import {engineWireCapsInstall,engineWireCapsStatus,engineWireCapsProtected} from './engine_wire_caps.js';
import {towaWireCapsInstall,towaWireCapsStatus,towaWireCapsProtected} from './towa_wire_caps.js';
import {skyWireCasingInstall,skyWireCasingStatus,skyWireCasingProtected} from './sky_wire_casing.js';
import {installSluiceGuide,sluiceGuideStatus,sluiceGuideProtected} from './sluice_guide.js';
import {puzzleHealthReport} from './puzzle_health_rules.js';
import {finalStatus,finalHostiles,finalProtected,finalBlock,finalTap} from './final_encounter.js';
import {outpostStatus,outpostTap} from './outpost_residents.js';
import {outpostScoutStatus,outpostHostiles} from './outpost_scout.js';
import {hollowEncounterStatus,hollowHostiles,hollowStoryBlock,hollowStoryTap} from './hollow_encounter.js';
import {hollowRelayStatus,hollowProtected,hollowRelayBlock,hollowRelayTap} from './hollow_relay.js';
import {kayeriLifeSummary,kayeriLifeStatus} from './kayeri_life.js';
import {kayeriStatus,kayeriResidentTap,kayeriBlock,kayeriTap,kayeriProtected} from './kayeri.js';
import {signalJettyInstall,signalJettyStatus,signalJettyProtected} from './signal_jetty.js';
import {waterworksTrackInstall,waterworksTrackStatus,waterworksTrackProtected} from './waterworks_track.js';
import {northwoodWalkoverInstall,northwoodWalkoverStatus} from './northwood_walkover.js';
import {reefJumpInstall,reefJumpStatus,reefJumpProtected} from './reef_jump.js';
import {coastApproachInstall,coastApproachStatus,coastApproachProtected,coastApproachBlock,coastApproachTap,coastApproachCue} from './coast_approach.js';
import {guardianRewardInstall,guardianRewardStatus,guardianRewardProtected,guardianRewardBlock,guardianRewardTap,guardianRewardCue} from './guardian_reward.js';
import {oldSettlementInstall,oldSettlementStatus,oldSettlementProtected,oldSettlementFacilities,oldSettlementBlock,oldSettlementTap,oldSettlementCue,oldSettlementCanReport,oldSettlementReport,oldSettlementSummary} from './old_settlement_rooms.js';
import {valleyWindInstall,valleyWindStatus,valleyWindProtected,valleyWindBlock,valleyWindTap,valleyWindCue} from './valley_wind.js';
import {valleyGroveInstall,valleyGroveStatus,valleyGroveProtected} from './valley_grove.js';
import {towaTownRoomsInstall,towaTownRoomsStatus,towaTownRoomsProtected} from './towa_town_rooms.js';
import {installFieldBag} from './field_bag.js';
import {towaWaterworkInstall,towaWaterworkStatus,towaWaterworkProtected,towaWaterworkBlock,towaWaterworkTap,towaWaterworkCue,towaWaterworkCanReport,towaWaterworkReport,towaWaterworkSummary} from './towa_waterwork.js';
import {towaInnRoomsInstall,towaInnRoomsStatus,towaInnRoomsProtected} from './towa_inn_rooms.js';
import {meadowCaveInstall,meadowCaveStatus,meadowCaveProtected} from './meadow_cave.js';
import {windridgeLifeStatus,windridgeLifeSummary} from './windridge_life.js';
import {ridgeRamHostiles,ridgeRamStatus} from './ridge_ram.js';
import {mirrorLakeInstall,mirrorLakeStatus,mirrorLakeBlock,mirrorLakeTap,mirrorLakeProtected,mirrorLakeCue,mirrorLakeSummary} from './mirror_lake.js';
import {orchardWorkInstall,orchardWorkStatus,orchardWorkProtected,orchardWorkRest} from './orchard_work.js';
import {orchardInstall,orchardStatus,orchardBlock,orchardTap,orchardProtected,orchardCue,orchardKeeperTap} from './orchard.js';
import {SpeechBubbles} from './speech_bubbles.js';
import {installMinimap,minimapEnabled,setMinimapEnabled,dropMinimapOwnership,minimapStatus} from './minimap_runtime.js';
import {configureTitleObserver} from './display_ja.js';
import {clawVeinInstall,clawVeinStatus,clawVeinBlock,clawVeinRock,clawVeinSample,clawVeinCue,clawVeinProtected,clawVeinVisible,clawVeinClosed,clawVeinStrike} from './claw_vein.js';
import {requestClawVein,clawAbilityStatus,clawAbilityDiagnostic,configureClawVein} from './summon_game.js';
import {summonCatalogStatus} from './summon_ledger.js';
import {springDispatchInstall,springDispatchStatus,springDispatchHostiles,springDispatchBlock,springDispatchTap,springDispatchProtected,springDispatchPlaceProtected} from './spring_dispatch.js';
import {springKeeperStatus,springKeeperTap,springKeeperBlock,springKeeperNote,springKeeperProtected,springKeeperPlaceProtected} from './spring_keeper.js';
import {springPumpInstall,springPumpStatus,springPumpBlock,springPumpTap,springPumpProtected,springPumpPlaceProtected,springPumpCue,springPumpSummary} from './spring_pump.js';
import {wreckInstall,wreckStatus,wreckProtected,wreckPlaceProtected} from './wreck.js';
import {cartInstall,cartStatus,cartBlock,cartTap,cartProtected,cartPlaceProtected,cartCue,cartSummary} from './west_cart.js';
import {groundChapterSummary} from './ground_chapter.js';
import {isStaff} from './staff_rules.js';
import {summonPresentationStatus} from './summon_presentation.js';
import {ridgeKeeperInstall,ridgeKeeperStatus,ridgeKeeperTap,ridgeKeeperBlock,ridgeKeeperNote,ridgeKeeperProtected,ridgeKeeperPlaceProtected} from './ridge_keeper.js';
import {springLifeStatus,springLifeSummary} from './spring_life.js';
import {eastwayLifeInstall,eastwayLifeStatus,eastwayLifeSummary,eastwayLifePlaceProtected,eastwayLifeProtected} from './eastway_life.js';
import {inquiryInstall,inquiryStatus,inquiryBlock,inquiryTap,inquiryOption,inquiryTalk,inquirySummary,inquiryCue} from './family_inquiry.js';
import {workshopInstall,workshopStatus,workshopBlock,workshopLeverBlock,workshopTap,workshopProtected,workshopPlaceProtected,workshopCue} from './east_workshop.js';
import {rareHostiles,rareStatus,rareSummary} from './rare_encounter.js';
import {hasTrace,reportTrace,familySummary,familyCue} from './family_clue.js';
import {erasureInstall,erasureStatus,erasureBlock,erasureTap,erasureProtected,erasurePlaceProtected,erasureSummary,erasureCue} from './erasure_scene.js';
import {noviceGuideGoal,noviceGuideCue,observeNoviceCompanion} from './novice_companion.js';
import {stationInstall,stationStatus,stationBlock,stationTap,stationPlaceProtected,stationProtected,stationCue,stationPlayer} from './opening_station.js';
import {installTravelerMap,travelerMapSnapshot,travelerMapMetrics} from './traveler_map.js';
import {preparePersonalReset,personalResetStatus,applyPersonalReset} from './personal_reset.js';
import {beginIntro,recoverIntro,introStatus,introActive,skipIntro,replayIntro} from './intro.js';
import {annexInstall,annexStatus,annexBlock,annexLeverBlock,annexProtected,annexPlaceProtected,annexTap,annexCue,annexSummary} from './basin_annex.js';
import {cisternInstall,cisternStatus,cisternBlock,cisternProtected,cisternPlaceProtected,cisternTap,cisternCue,cisternSummary} from './cistern_site.js';
import {campInstall,campStatus,campBlock,campProtected,campTap,campCue,campSummary} from './camp_site.js';
import {northwoodHostiles,northwoodLifeStatus,reedLifeStatus} from './northwood_life.js';
import {mineInstall,mineStatus,mineBlock,mineProtected,mineTap,mineCue,mineSummary} from './mine_site.js';
import {mineHostiles,mineWildStatus} from './mine_wildlife.js';
import {basinInstall,basinStatus,basinBlock,basinProtected,basinTap,basinCue,basinSummary} from './sky_basin.js';
import {archiveInstall,archiveStatus,archiveBlock,archiveProtected,archiveTap,archiveCue,archiveSummary} from './northwood_archive.js';
import {groundTileInstall,groundTileStatus,groundTileBlock,groundTileTap,groundVillageFacility} from "./ground_tile.js";
import {isWhistle,protectBasicSlot,protectBasicInventory} from './whistle_rules.js';
import {crowdFree,movingClear,residentRecoveryPoint,residentAhead,RESIDENT_GAP} from './resident_space.js';
import {merchantStatus,merchantTap} from './merchant.js';
import {villagePartnerBlock,villagePartnerTap,villageStatus,villageTap,villageCounter,villageCounterTap,performVillageTrade} from './village_residents.js';
import {explorationCoverage,explorationSummary} from './exploration.js';
import {northwoodPlantBlock,northwoodPlantTap,northwoodPlantCue,northwoodPlantStatus,reedPlantStatus,springPlantStatus} from './northwood_plants.js';
import {merchantBuildInstall,merchantBuildStatus} from './merchant_build.js';
import {sendReadable,readableActionBar,ReadableForm} from './display_ja.js';
import {hungerSnapshot,FOOD_GUIDE} from './hunger_rules.js';
import {artisanBench,restSeat,facilitySign,facilitySignTap,createInnRest,configureGroundFacilities} from "./facility_use.js";
import {innWorkshopInstall,innWorkshopStatus} from "./inn_workshop.js";
import {marketFacilityInstall,marketFacilityStatus} from "./market_facility.js";
import {shrineInstallKick,shrineStatus} from "./trial_shrine.js";
import {townRouteInstall,townRouteStatus} from "./town_routes.js";
import {alchemyInstall,alchemyInstallStatus} from "./alchemy_install.js";
import {alchemyBlock,alchemyBench,alchemyTap,alchemyStatus} from "./alchemy.js";
import {combatMetrics} from "./combat_targets.js";
import {expeditionIntent,expeditionSite,expeditionWilling,validExpedition,expeditionStep} from "./expedition_rules.js";
import {scenicStatus,scenicSummary} from "./scenic.js";
import {hasBattleDisplay,battleDisplayStatus} from "./battle_display.js";
import {beginTutorialInstall,tutorialStatus,tutorialLiveStatus,tutorialBlock,tutorialTap,tutorialCue,tutorialHostiles,configureTutorialOwner} from './tutorial.js';
import {currentJourney,journeyText,journeyCue} from './journey.js';
import {objectiveResidentCommand} from './journey_rules.js';
import {beginSluiceInstall,sluiceStatus,sluiceMechStatus,sluiceBlock,sluiceTap,sluiceCue,sluiceSummary} from './sluice.js';
import {eastNodeState,beginEastInstall,eastStatus,eastFieldStatus,eastBlock,eastTap,eastCue,eastSummary} from './east.js';
import {eastObserve,eastObserveNearest,eastWildStatus,setEastCompanionOwner,eastCaptureVeilback,eastHostiles} from './east_wildlife.js';
import {musicStatus,musicCommand,musicSummary} from './music.js';
import {world,system,ItemStack} from "@minecraft/server";
import {ModalFormData,ActionFormData} from "@minecraft/server-ui";
import {LAYOUT} from "./layout.js";
import {PROFILES,PROFILE_BY_ID} from "./profiles.js";
import {createState,loadState,record,updateNeeds,receiveMessage,makeSnapshot,beginDecision,setPhase,advanceActionClock,endAction,finishWork,finishRestock,finishEating,finishConversation,sleepInvariant,sleepFinish,wake,isNight,distance,clean} from "./engine.js";
import {horizontal,planWalkSteps,typeAt,clearAt,bodyClear,clearLine,canSee,faceToward,nextMotion,stopMotion} from "./navigation.js";
import {tickOuter,outerDangerAt} from "./outer.js";
import {tickCreatures,registerCreatureHit} from "./creature.js";
import {conversationChoices} from "./conversation_menu.js";
import {installTreasureBoxes,handleTreasureBefore,handleTreasureCustom,treasureChatCommand,handleTreasureChat,interactTreasure,treasureBlock,configurePhysicalTreasure} from "./treasure.js";
import {ConversationSessions,partnerOf,isPlayer,NPC_TURNS} from "./conversation_sessions.js";
import {verifiedSites,restrictResidentSites,chooseLeisure,resolveSite,routeCrossesDanger} from "./destinations.js";
import {machineFactsFor,machineChatCommand,handleMachineChat,machineDutyAvailable,operateResidentMachine,civicWorkSummary,machineHealthStatus} from "./machinery.js";
import {DUTIES as MAINTENANCE_DUTIES} from "./civic_rules.js";
import {CITY_DUTIES_MAP,availableDevelopment,performDevelopment,developmentStatus,carriedMaterial,developmentBoard,developmentCue,developmentTap,developmentSummary,developmentFacts} from "./development.js";
import {ECONOMY_JOBS} from "./economy_rules.js";
import {economySite,performEconomy,economyCargo,economySummary,shopBalance,economyFacts,economyStatus,economyBlock,economyTap,settleEconomyMeals,economyManaged,configureTradeEntrance} from "./economy.js";
const DUTIES={...CITY_DUTIES_MAP,...ECONOMY_JOBS,...MAINTENANCE_DUTIES};
import {relayBlock,relayCue,relayTap,relayStatus} from "./highland_relay.js";
import {beginOceanInstall,oceanStatus,oceanBlock,oceanTap,oceanCue,oceanSummary,skyGatewayBlock,offerGroundGate} from './ocean.js';
import {outerStatus} from './outer_guard.js';
import {abyssStatus} from './abyss.js';
import {beginCoastInstall,coastStatus,coastBlock,coastTap,coastCue,coastSummary} from './coast.js';
import {trialBlock,trialTap,trialCue,trialSummary,trialStatus,trialInstallStep,trialAttack,trialCombatRequest,trialCombatMetrics} from "./trial.js";
import {beginRegionInstall,regionStatus,regionBlock,regionTap,regionCue,regionSummary} from "./region.js";
import {DRAIN_PLAN} from "./drain_plan.js";
import {clockStatus,clockSummary} from "./dayclock.js";
import {forageBlock,fieldTap,fieldCue,fieldStatus,fieldSummary,highlandFieldStatus,outpostFieldStatus} from "./forage.js";
import {beginCrossing,crossingStep,advanceCrossing} from "./crossing.js";
import {emitWorkParticles} from "./work_particles.js";
import {selectChatTarget} from "./chat_route.js";
import {brain} from "./brain_client.js";
import {rememberGuide,recallGuideRelationship} from "./experience.js";
import {GUIDE_PLACES,sideAt,guideArea,guidePlayerArea,guideSites,guideDestination,explicitGuideRequest,guideRequestIntent,escortDecision,guideControl,ARRIVAL_NPC} from "./guide.js";
import {installSystemMenu,menuChatCommand,hasMenuSelected} from "./system_menu.js";
import {storyChatCommand,handleStoryChat,tickStory,storyFactsFor,storyNearbyHint} from "./story_chapter.js";
import {openingPhase,installOpeningTag,openingCue,openingTap,openingBlock} from "./opening.js";
import {beginDrainInstall,tickDrainInstall,drainStatus,drainTap,drainTarget,drainCue,migrateDrainDiscovery} from "./drain.js";
import {installSurveys,surveyCue,surveyBlock,surveyTap} from "./investigation.js";
import {installResidentTap} from "./resident_tap.js";
import {summonChatCommand,handleSummonChat,tickSummons,tickSummonMotion,useSummonWhistle,companionDeath,companionOwnerFor,companionParticipated,summonNearbyHint,combatChatCommand,handleCombatChat,playerAttack,configureEastSummons,directCaptureTarget,captureLookTarget,firstWhistleCapture} from "./summon_game.js";
import {tickEcology,onEcologyDeath,tickEcologyMotion,predatorDangerAt,wildlifeFactsFor} from "./ecology.js";
import {beginInteriorInstall,tickInteriorInstall,tickWarehouseGate,interiorStatus,interiorChatCommand,handleInteriorChat,interiorInspectTarget,inspectInteriorTarget,interiorTapHint} from "./interior.js";
import {beginHomeInterior,tickHomeInterior,homeInteriorStatus,handleHomeFurnitureInteract,inspectHomeFurniture,homeFurnitureTarget} from "./home_interior.js";
import {canOffer,optionsFor,applyLetter} from "./letter.js";
import {layoutWithBridge,tickWorld,worldFactsFor,giveStarterToPresent,giveStarterToPlayer} from "./gameplay.js";
configurePhysicalTreasure({inventory:p=>p.getComponent('minecraft:inventory')?.container,read:(inv,i)=>{const v=inv.getItem(i);return v?{type:v.typeId,amount:v.amount}:null},write:(inv,i,item)=>{if(inv.getItem(i))return false;inv.setItem(i,new ItemStack(item.type,item.amount));const v=inv.getItem(i);return v?.typeId===item.type&&v.amount===item.amount}});
configureClawVein({rock:clawVeinRock,visible:clawVeinVisible,closed:clawVeinClosed,strike:clawVeinStrike,tick:()=>system.currentTick});
const NS="lanternmap:",RESIDENT=NS+"resident",CREATURE=NS+"kokuashi",INIT=NS+"initialized_v2";
const TAG=NS+"npc.",DIM="overworld",SESSION=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
const anchors=Object.fromEntries(LAYOUT.residents.map(v=>[v.id,v]));
const lastResidentSave=new Map();const states=new Map(),quarantined=new Set(),pending=new Map(),trips=new Map(),routeJobs=new Map(),due=new Map(),openForms=new Set();
let lastRouteTick=-1,routeRound=0;
const perf={};let perfPlayers=false,previousTickAt=0;
const tickGap={n:0,total:0,max:0,over75:0,over100:0};
system.runInterval(()=>{const now=Date.now();if(perfPlayers&&previousTickAt){const gap=now-previousTickAt;tickGap.n++;tickGap.total+=gap;tickGap.max=Math.max(tickGap.max,gap);if(gap>75)tickGap.over75++;if(gap>100)tickGap.over100++}previousTickAt=now},1);
function timed(kind,fn){const start=Date.now();try{return fn()}finally{const elapsed=Date.now()-start,r=perf[kind]??(perf[kind]={n:0,max:0,over40:0,total:0});r.n++;r.max=Math.max(r.max,elapsed);r.total+=elapsed;if(elapsed>40)r.over40++}}
system.runInterval(()=>{if(world.getDynamicProperty(INIT)&&perfPlayers)log("perf "+JSON.stringify({...perf,tickGap}));for(const key of Object.keys(perf))delete perf[key];for(const key of Object.keys(tickGap))tickGap[key]=0},1200);
const offscreenPause=new Map(),routeFailures=new Map(),guides=new Map();
const residentRecoveries=new Map(),residentRecoveryRetry=new Map();
function residentPeers(id,actors){
 const out=[];for(const [k,e] of actors)if(k!==id&&PROFILE_BY_ID[k])try{out.push({id:k,...e.location})}catch{}return out
}
function reservedResidentPoints(id){return [...residentRecoveries].filter(([k,v])=>k!==id&&v.goal).map(([k,v])=>v.goal)}
function residentRouteFree(p,id,actors){return crowdFree(p,[...residentPeers(id,actors),...reservedResidentPoints(id)],.76)}
function residentMotion(e,d,wp,actors,id){
 const a=e.location,q=residentAhead(a,wp);const peers=residentPeers(id,actors);
 if(!movingClear(a,q,[...peers,...reservedResidentPoints(id)],.76)){stopMotion(e);return {ok:false,reason:'resident occupied'}}
 return nextMotion(e,d,wp)
}
function recoverResidentSpace(e,s,actors){
 const id=s.id,d=dim(),a=e.location,peers=residentPeers(id,actors),blocked=!bodyClear(d,a),crowded=!crowdFree(a,peers);
 let fix=residentRecoveries.get(id);
 const wp=trips.get(id)?.route?.[0]??guides.get(id)?.route?.[0];
 // A loaded vertical route is handled by navigation's verified step corridor, not a flat fixture escape.
 if(!fix&&blocked&&!crowded&&wp&&Math.abs(wp.y-a.y)>.12){residentRecoveryRetry.delete(id);return false}
 if(!fix&&!blocked&&!crowded){residentRecoveryRetry.delete(id);return false}
 if(fix&&horizontal(a,fix.goal)<.16&&Math.abs(a.y-fix.goal.y)<.25&&bodyClear(d,a)&&crowdFree(a,peers)){
  stopMotion(e);residentRecoveries.delete(id);residentRecoveryRetry.delete(id);log('resident space recovered '+id+' '+JSON.stringify(a));return true
 }
 // For a pure crowd collision choose one deterministic yielding actor. If both
 // are embedded in a fixture both must move, but distinct destination reservations prevent re-overlap.
 if(!fix&&!blocked&&crowded&&peers.some(q=>q.id>id&&Math.abs(a.y-q.y)<1.55&&horizontal(a,q)<RESIDENT_GAP)){stopMotion(e);return true}
 if(fix&&(!bodyClear(d,fix.goal)||!crowdFree(fix.goal,[...peers,...reservedResidentPoints(id)],.76)||dangerAt(fix.goal))){residentRecoveries.delete(id);fix=null}
 if(!fix){
  if((residentRecoveryRetry.get(id)??-100)>system.currentTick){stopMotion(e);return true}
  const q=residentRecoveryPoint(d,a,peers,{allow:p=>!dangerAt(p),reserved:reservedResidentPoints(id)});
  if(!q){stopMotion(e);residentRecoveryRetry.set(id,system.currentTick+40);return true}
  fix={goal:q,started:system.currentTick};residentRecoveries.set(id,fix);residentRecoveryRetry.delete(id);
  trips.delete(id);routeJobs.delete(id);const guide=guides.get(id);if(guide){guide.route=null;guide.job=null}
  log('resident space recovery '+id+' '+JSON.stringify({from:a,to:q,blocked,crowded}))
 }
 if(system.currentTick-fix.started>100){stopMotion(e);residentRecoveries.delete(id);residentRecoveryRetry.set(id,system.currentTick+20);return true}
 const move=residentMotion(e,d,fix.goal,actors,id);
 if(!move.ok){stopMotion(e);residentRecoveries.delete(id);residentRecoveryRetry.set(id,system.currentTick+12)}
 return true;
}
function observed(entity,actors,range=48){return [...actors].some(([id,p])=>isPlayer(id)&&p.dimension.id===entity.dimension.id&&distance(p.location,entity.location)<=range)}
let seq=0,brainBackoff=0,lastBrainError=0,initInProgress=false,brainReason="";
const focus=new Map(),playerThrottle=new Map(),nextThought=new Map();
const chatRange=6,focusTicks=20*30,sessions=new ConversationSessions(),speechBubbles=new SpeechBubbles();
const isSpeech=a=>a&&["reply","approach_talk","offer_letter"].includes(a.kind);
const sleeping=s=>["sleeping","sleeping_pending","waking_pending"].includes(s?.action?.phase);
const dangerAt=p=>outerDangerAt(p)||predatorDangerAt(p);
const RESUPPLY_SITES={nagi:"westOrchard",mitsu:"workshopYard",oru:"dispatchYard",yuno:"eastWarehouseGate"};
function clearLease(session,reason){
 if(!session)return;speechBubbles.clearSession(session);
 for(const id of [session.a,session.b]){
  if(!PROFILE_BY_ID[id])continue;const s=state(id);if(!s)continue;
  const other=partnerOf(session,id),req=pending.get(id);
  if(s.action?.kind==="reply"&&s.action.target===other){const a=s.action;replyFailed(s,{replyToId:a.replyIds?.[0],replyTarget:other,replyIds:a.replyIds},"会話を終えました",actorMap());endAction(s,false,"会話を終えた",time());trips.delete(id);store(s)}
  if(req?.sessionId===session.id){pending.delete(id);if(isPlayer(req.replyTarget))replyFailed(s,req,"会話が中断されました",actorMap())}
  if(!session.human||reason==="player-switched"){const prior=s.inbox.length;s.inbox=s.inbox.filter(m=>m.from!==other);
   if(prior!==s.inbox.length)record(s,"conversation_closed",session.human?"旅人が会話相手を切り替えた":"住民同士の会話を終えた",time(),{actor:other});store(s)}
  markDue(id);
 }
}
function beginLease(id,target,{replace=false}={}){
 const previous=sessions.get(id),other=isPlayer(target)?sessions.get(target):null;
 if(other&&other!==previous){if(!replace)return null;clearLease(sessions.release(target),"player-switched")}
 const session=sessions.open(id,target,system.currentTick,{replace});
 if(session&&previous&&previous!==session)clearLease(previous,"preempted");
 return session;
}
function pauseForSpeech(id,e,s,target){
 if(!s||sleeping(s)||s.action?.kind==="guide")return false;
 // Preserve an already committed reply to the same listener; all other autonomous actions are interrupted before side effects.
 if(s.action&&!(isSpeech(s.action)&&s.action.target===target)){
  if(s.action.phase==="acting"&&isSpeech(s.action))return false;
  endAction(s,false,"会話のため行動を中断",time());trips.delete(id);routeJobs.delete(id);if(!store(s))return false;
 }
 const req=pending.get(id);if(req&&!req.replyToId)pending.delete(id);
 stopMotion(e);return true
}
function syncPresentation(e,s,session){
 const talking=!!session&&!sleeping(s),working=!!(!talking&&!sleeping(s)&&s.action?.phase==="acting"&&((s.action.kind==="work"&&distance(e.location,anchors[s.id].work)<1.8)||((DUTIES[s.action.target]?.development||DUTIES[s.action.target]?.machine||DUTIES[s.action.target]?.economy)&&distance(e.location,DUTIES[s.action.target].pos)<.9)));
 const carrying=sleeping(s)?0:(carriedMaterial(s.id)||economyCargo(s.id)),civic=!!(DUTIES[s.action?.target]?.development||DUTIES[s.action?.target]?.economy);
 if(!propertyMatches(e,NS+"carrying",carrying))property(e,NS+"carrying",carrying);
 if(!propertyMatches(e,NS+"civic_work",civic))property(e,NS+"civic_work",civic);
 if(!propertyMatches(e,NS+"working",working))property(e,NS+"working",working);
 if(!propertyMatches(e,NS+"talking",talking))property(e,NS+"talking",talking);
}

function focusPlayer(p,id){focus.set(playerKey(p),{id,until:system.currentTick+focusTicks})}
function notifyPlayer(p,id,message){try{sendReadable(p,"§7["+PROFILE_BY_ID[id].name+"] "+message+"§r")}catch{}}
function replyFailed(s,req,reason,actors){
 if(!req?.replyToId)return;
 speechBubbles.clear(s.id);
 const player=actors.get(req.replyTarget);if(player&&isPlayer(req.replyTarget))notifyPlayer(player,s.id,reason+"。もう一度話しかけられます。");
 s.inbox=s.inbox.filter(m=>!req.replyIds?.includes(m.id));record(s,"conversation_failed",reason,time(),{actor:req.replyTarget});store(s)
}
function playerMessage(s,v){return s.inbox.find(m=>isPlayer(m.from)&&v.actors.some(x=>x.id===m.from&&x.near))}
function npcMessage(s,v,session){if(!session||session.human||session.endingAt!==null)return null;const other=partnerOf(session,s.id);return s.inbox.find(m=>m.from===other&&v.actors.some(x=>x.id===m.from&&x.near))}

function routine(id,e,s,actors,v){
 if(s.action||pending.has(id)||sessions.get(id)||system.currentTick<(due.get(id)||0))return;
 let raw;
 if(isNight(v.tod))raw={action:"sleep",reason:"日課: 夜は寝床へ",target:null,text:""};
 else if(s.needs.hunger>.55&&s.stock.meal>0)raw={action:"eat",reason:"日課: 食事",target:null,text:""};
 else if(s.needs.fatigue<.65&&Object.keys(v.siteDetails).some(k=>v.siteDetails[k].civicDuty)){const keys=Object.keys(v.siteDetails).filter(k=>v.siteDetails[k].civicDuty);const urgent=keys.find(k=>DUTIES[k]?.economy&&(DUTIES[k]?.op==="deliver"||DUTIES[k]?.op==="woodProcess"||DUTIES[k]?.op==="collect"&&s.stock.meal===0));const k=urgent??keys[0];raw={action:"inspect",target:k,reason:"日課: "+v.siteDetails[k].label,text:""}}
 else if(v.workAvailable&&s.stock.supply>0&&s.needs.fatigue<.75&&v.tod<9500)raw={action:"work",reason:"日課: 職場で作業",target:null,text:""};
 else if(v.workAvailable&&s.stock.supply===0&&v.restockSite&&v.tod<9500&&time()>=(s.lastRestock??-1800)+1800)raw={action:"restock",reason:"日課: 作業材料を取りに行く",target:v.restockSite,text:""};
 else raw=chooseLeisure(dim(),PROFILE_BY_ID[id],s,v,{dangerAt,probe:false});
 const failed=routeFailures.get(id+":"+raw.action+":"+(raw.target??""));
 if(failed&&system.currentTick<failed.until){due.set(id,Math.min(failed.until,system.currentTick+200));return}
 const req={id:SESSION+"-routine-"+(++seq),revision:s.revision,expires:Date.now()+3000};const r=beginDecision(s,req,raw,v,time());
 if(r.ok){s.action.routine=true;store(s);due.set(id,system.currentTick+100)}
}

const posePending=new Map(),pendingStoryWake=new Map();
let clockStart=null,clockBase=0;
function time(){
 if(clockStart===null){const saved=world.getDynamicProperty(NS+"sim_clock");clockBase=Number.isSafeInteger(saved)?saved:world.getAbsoluteTime();clockStart=system.currentTick}
 return clockBase+Math.max(0,system.currentTick-clockStart)
}
const log=(s)=>console.log("[lanternmap] "+s);
function dim(){return world.getDimension(DIM)}
function playerKey(p){return "player:"+p.name}
function residentId(e){try{return e.getTags().find(t=>t.startsWith(TAG))?.slice(TAG.length)}catch{return null}}
function loadedResidents(){return dim().getEntities({type:RESIDENT})}
function actorMap(){const map=new Map();for(const e of loadedResidents()){const id=residentId(e);if(id&&PROFILE_BY_ID[id]){if(map.has(id)){quarantined.add(id);log("duplicate resident "+id+"; stopped");map.delete(id)}else if(!quarantined.has(id))map.set(id,e)}}
 for(const p of world.getAllPlayers()){if(p.dimension.id==="minecraft:overworld"||p.dimension.id==="overworld")map.set(playerKey(p),p)}return map}
function residentMemoryStatus(){try{const out={};for(const id of Object.keys(PROFILE_BY_ID).sort()){const raw=world.getDynamicProperty(NS+'brain.'+id);if(typeof raw!=='string')return {valid:false};let a=2166136261,b=0x9e3779b9;for(let i=0;i<raw.length;i++){const x=raw.charCodeAt(i);a=Math.imul(a^x,16777619);b=Math.imul(b^x,2246822519)}out[id]={length:raw.length,digest:(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}}return {valid:true,records:out}}catch{return {valid:false}}}
system.run(()=>log('resident memory boot '+JSON.stringify(residentMemoryStatus())));
function store(s){if(quarantined.has(s.id))return false;try{
 const raw=JSON.stringify(s);if(raw.length>27000)throw Error("resident state too large");world.setDynamicProperty(NS+"sim_clock",time());world.setDynamicProperty(NS+"brain."+s.id,raw);if(world.getDynamicProperty(NS+"brain."+s.id)!==raw)throw Error("resident write not confirmed");
 lastResidentSave.set(s.id,{revision:s.revision,at:system.currentTick});return true;
 }catch(e){quarantined.add(s.id);log(s.id+" persistence failed; stopped until inspected: "+e);return false}}
function state(id){if(quarantined.has(id))return null;if(states.has(id))return states.get(id);
 try{const raw=world.getDynamicProperty(NS+"brain."+id);if(raw===undefined)throw Error("missing state (no auto reset)");const s=loadState(raw,PROFILE_BY_ID[id],time());states.set(id,s);return s}
 catch(e){quarantined.add(id);log(id+" state unavailable: "+e);return null}}
function property(e,key,value){try{e.setProperty(key,value);return true}catch(e){log("property write failed "+key+": "+e);return false}}
function propertyMatches(e,key,value){try{return e.getProperty(key)===value}catch{return false}}
const residentName=e=>PROFILE_BY_ID[residentId(e)]?.name??e.nameTag;
function say(e,line,target){if(target&&target.typeId==="minecraft:player"){sendReadable(target,residentName(e)+"： "+line);const id=residentId(e);if(id)focusPlayer(target,id);return}
 for(const p of world.getAllPlayers()){if(p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=12)sendReadable(p,residentName(e)+"： "+line)}}
function civicSite(id,site,tick,{available=true}={}){
 const job=DUTIES[site];if(!job||job.resident!==id&&job.alternate!==id)return null;
 if(job.development)return availableDevelopment(id,site,{available});
 if(job.economy)return economySite(id,site,states.get(id),{available});
 if(job.machine)return (!available||machineDutyAvailable(site,tick))&&clearAt(dim(),job.pos)?job.pos:null;
 try{return drainStatus(world).status==="complete"&&clearAt(dim(),job.pos)&&typeAt(dim(),{x:-3,y:71,z:21})===NS+"drain_marker"?job.pos:null}catch{return null}
}
function viewFor(id,e,actors,{dynamic=true}={}){const a=anchors[id],sites={home:a.home,work:a.work,meeting:a.meeting,...LAYOUT.sites};if(sites.lightView){delete sites.light;}const visible=[];
 for(const [tid,x] of actors){if(tid===id)continue;try{if(distance(e.location,x.location)>24||!canSee(dim(),e.location,x.location))continue;visible.push({id:tid,name:PROFILE_BY_ID[tid]?.name||x.name,type:PROFILE_BY_ID[tid]?"resident":"player",busy:!!(PROFILE_BY_ID[tid]&&!sessions.available(tid,id)),position:{x:Math.round(x.location.x*10)/10,y:Math.round(x.location.y*10)/10,z:Math.round(x.location.z*10)/10},near:distance(e.location,x.location)<=chatRange})}catch{}}
 const verified=timed("sites",()=>verifiedSites(dim(),sites,e.location,{dangerAt,dynamic,probe:false}));
 restrictResidentSites(verified,e.location,{dangerAt,failed:name=>["move","inspect"].some(kind=>system.currentTick<(routeFailures.get(id+":"+kind+":"+name)?.until??0))});
 for(const [key,job] of Object.entries(DUTIES)){
  if(job.economy&&carriedMaterial(id)>0||job.development&&economyCargo(id)>0)continue;
  if(job.resident!==id&&job.alternate!==id||isNight(world.getTimeOfDay())||system.currentTick<(routeFailures.get(id+":inspect:"+key)?.until??0))continue;
  const last=states.get(id)?.cognition?.places.find(x=>x.key===key);
  if(!job.development&&!job.economy&&last&&time()-last.at<(last.last==="success"?7200:1200))continue;
  const pos=civicSite(id,key,time());if(pos&&(!job.development||e.location.x<=28&&e.location.y>=65&&!dangerAt(pos))&&(!job.economy||Math.abs(pos.x-e.location.x)<48&&!dangerAt(pos))){verified.sites[key]=pos;verified.siteDetails[key]={purpose:"inspect",label:job.label,roles:[id],civicDuty:true};}
 }
 const personal=states.get(id),product=PROFILE_BY_ID[id].product,workAvailable=!!personal&&(personal.stock[product]??0)<8&&!(product==="meal"&&economyManaged(id));
 return {workAvailable,time:time(),canOfferLetter:id==="nagi"&&canOffer(time()),wallTime:Date.now(),tod:world.getTimeOfDay(),location:{x:Math.round(e.location.x*10)/10,y:Math.round(e.location.y*10)/10,z:Math.round(e.location.z*10)/10},actors:visible,sites:verified.sites,siteDetails:verified.siteDetails,guideSites:guideSites(verified.sites,e.location,dangerAt),restockSite:verified.sites[RESUPPLY_SITES[id]]?RESUPPLY_SITES[id]:null,homeSite:"home",workSite:"work"}
}
function fail(s,e,detail){stopMotion(e);trips.delete(s.id);routeJobs.delete(s.id);const a=s.action;
 if(a?.kind==="guide"){finishGuide(e,s,false,detail,actorMap());return}
 if(a&&!isSpeech(a)&&/経路|立ち往生|blocked|unloaded/.test(detail)){const pos=e.location,dest=destination(s,actorMap());log("nav failure "+JSON.stringify({npc:s.id,kind:a.kind,site:a.target??null,from:[Math.round(pos.x*10)/10,Math.round(pos.y*10)/10,Math.round(pos.z*10)/10],to:dest?[Math.round(dest.x*10)/10,Math.round(dest.y*10)/10,Math.round(dest.z*10)/10]:null}))}
 if(a&&!isSpeech(a)&&/経路|立ち往生|blocked|unloaded|時間内/.test(detail)){
  const k=s.id+":"+a.kind+":"+(a.target??"");const prev=routeFailures.get(k);
  if(routeFailures.size>=64&&!routeFailures.has(k))routeFailures.delete(routeFailures.keys().next().value);
  routeFailures.set(k,{until:system.currentTick+Math.min(2400,400*2**Math.min(3,prev?.count??0)),count:(prev?.count??0)+1});
 }
 if(a?.kind==="reply"&&a.target?.startsWith("player:"))replyFailed(s,{replyToId:a.replyIds?.[0],replyTarget:a.target,replyIds:a.replyIds},"会話を届けられませんでした",actorMap());
 endAction(s,false,detail,time());store(s);due.set(s.id,system.currentTick+(isSpeech(a)?40:400));log(s.id+" action failed: "+detail)}
function complete(s,e,detail,fields={}){routeJobs.delete(s.id);if(s.action)routeFailures.delete(s.id+":"+s.action.kind+":"+(s.action.target??""));stopMotion(e);trips.delete(s.id);endAction(s,true,detail,time(),fields);store(s);due.set(s.id,system.currentTick+40)}
function markDue(id){due.set(id,system.currentTick)}
function isServerEvent(ev){return String(ev.sourceType||"").toLowerCase()==="server"&&!ev.sourceEntity}
function blockSolid(p){const t=typeAt(dim(),p);return typeof t==="string"&&t.startsWith(NS)}
function mapReady(){
 const d=dim();if(!LAYOUT.residents.every(a=>clearAt(d,a.spawn)&&typeAt(d,a.bedBlock)===NS+"bed"&&typeAt(d,a.bedFootBlock)===NS+"bed_foot"))return false;
 if(!LAYOUT.waypoints||!Object.values(LAYOUT.waypoints).every(p=>clearAt(d,p)))return false;
 const light=LAYOUT.sites.light;return Boolean(light&&typeAt(d,light)===NS+"lamp"&&clearAt(d,LAYOUT.arrival));
}
function initialize(){
 if(initInProgress){log("initialization already running");return}
 if(world.getDynamicProperty(INIT)){log("already initialized; no regeneration");return}
 if(!mapReady()){log("map not verified/loaded; follow MAP.md, no resident spawned");return}
 initInProgress=true;const d=dim(),tagged=loadedResidents(),verification=[];
 try{
  for(const p of PROFILES){const id=p.id;let matches=tagged.filter(e=>residentId(e)===id);
   if(matches.length>1)throw Error("duplicate "+id);
   let e=matches[0];const exists=world.getDynamicProperty(NS+"brain."+id);
   if(!e&&exists!==undefined)throw Error(id+" existing state but entity not loaded; refusing duplicate");
   if(!e){e=d.spawnEntity(RESIDENT,anchors[id].spawn);e.addTag(TAG+id)}
   e.nameTag=p.name;
   if(!property(e,NS+"variant",p.variant)||!property(e,NS+"lying",false)||!property(e,NS+"working",false)||!property(e,NS+"talking",false))throw Error(id+" property change failed");
   verification.push({p,e,exists})
  }
  // Bedrock entity property writes become observable on a subsequent tick.
  system.runTimeout(()=>{
   try{
    for(const {p,e,exists} of verification){
     if(!propertyMatches(e,NS+"variant",p.variant)||!propertyMatches(e,NS+"lying",false))throw Error(p.id+" model properties not confirmed");
     if(exists===undefined){const s=createState(p,time());states.set(p.id,s);if(!store(s))throw Error("state save failed "+p.id)}
    }
    const creature=d.getEntities({type:CREATURE});if(!creature.length)d.spawnEntity(CREATURE,LAYOUT.creatureSpawn);
    world.setDynamicProperty(INIT,true);giveStarterToPresent();log("prototype initialized; existing world was not touched by script map generation");
   }catch(err){log("initialization incomplete: "+err)}finally{initInProgress=false}
  },3);
 }catch(err){initInProgress=false;log("initialization incomplete: "+err)}
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{
 if(ev.id===NS+'spring_dispatch_install'&&isServerEvent(ev))system.run(()=>log('spring dispatch install '+springDispatchInstall()));
 if(ev.id===NS+'summon_catalog_status'&&isServerEvent(ev))system.run(()=>log('summon catalog status '+JSON.stringify(summonCatalogStatus(world))));
 if(ev.id===NS+'spring_dispatch_status'&&isServerEvent(ev))system.run(()=>log('spring dispatch status '+JSON.stringify(springDispatchStatus())));
 if(ev.id===NS+'spring_pump_install'&&isServerEvent(ev))system.run(()=>log('spring pump install '+springPumpInstall()));
 if(ev.id===NS+'spring_pump_status'&&isServerEvent(ev))system.run(()=>log('spring pump status '+JSON.stringify(springPumpStatus())));
 if(ev.id===NS+'west_cart_install'&&isServerEvent(ev))system.run(()=>log('west cart install '+cartInstall()));
 if(ev.id===NS+'wreck_cabin_install'&&isServerEvent(ev))system.run(()=>log('wreck cabin install '+wreckInstall()));
 if(ev.id===NS+'wreck_cabin_status'&&isServerEvent(ev))system.run(()=>log('wreck cabin status '+JSON.stringify(wreckStatus())));
 if(ev.id===NS+'west_cart_status'&&isServerEvent(ev))system.run(()=>log('west cart status '+JSON.stringify(cartStatus())));
 if(ev.id===NS+'ridge_keeper_install'&&isServerEvent(ev))system.run(()=>log('ridge keeper install '+ridgeKeeperInstall()));
 if(ev.id===NS+'summon_presentation_status'&&isServerEvent(ev))system.run(()=>log('summon presentation status '+JSON.stringify(summonPresentationStatus())));
 if(ev.id===NS+'mirror_lake_install'&&isServerEvent(ev))system.run(()=>log('mirror lake install '+JSON.stringify(mirrorLakeInstall())));
 if(ev.id===NS+'mirror_lake_status'&&isServerEvent(ev))system.run(()=>log('mirror lake status '+JSON.stringify(mirrorLakeStatus())));
 if(ev.id===NS+'windridge_life_status'&&isServerEvent(ev))system.run(()=>log('windridge life status '+JSON.stringify(windridgeLifeStatus())));
 if(ev.id===NS+'towa_waterwork_install'&&isServerEvent(ev))system.run(()=>log('towa waterwork install '+JSON.stringify(towaWaterworkInstall())));
 if(ev.id===NS+'ground_wire_caps_install'&&isServerEvent(ev))system.run(()=>log('ground wire caps install '+JSON.stringify(groundWireCapsInstall())));
 if(ev.id===NS+'ground_wire_caps_status'&&isServerEvent(ev))system.run(()=>log('ground wire caps status '+JSON.stringify(groundWireCapsStatus())));
 if(ev.id===NS+'route_wire_caps_install'&&isServerEvent(ev))system.run(()=>log('route wire caps install '+JSON.stringify(routeWireCapsInstall())));
 if(ev.id===NS+'route_wire_caps_status'&&isServerEvent(ev))system.run(()=>log('route wire caps status '+JSON.stringify(routeWireCapsStatus())));
 if(ev.id===NS+'engine_wire_caps_install'&&isServerEvent(ev))system.run(()=>log('engine wire caps install '+JSON.stringify(engineWireCapsInstall())));
 if(ev.id===NS+'quick_bench_status'&&isServerEvent(ev))system.run(()=>log('quick bench status '+JSON.stringify(quickBenchStatus())));
 if(ev.id===NS+'engine_wire_caps_status'&&isServerEvent(ev))system.run(()=>log('engine wire caps status '+JSON.stringify(engineWireCapsStatus())));
 if(ev.id===NS+'towa_wire_caps_install'&&isServerEvent(ev))system.run(()=>log('towa wire caps install '+JSON.stringify(towaWireCapsInstall())));
 if(ev.id===NS+'towa_wire_caps_status'&&isServerEvent(ev))system.run(()=>log('towa wire caps status '+JSON.stringify(towaWireCapsStatus())));
 if(ev.id===NS+'sky_wire_casing_install'&&isServerEvent(ev))system.run(()=>log('sky wire casing install '+JSON.stringify(skyWireCasingInstall())));
 if(ev.id===NS+'sky_wire_casing_status'&&isServerEvent(ev))system.run(()=>log('sky wire casing status '+JSON.stringify(skyWireCasingStatus())));
 if(ev.id===NS+'valley_wind_install'&&isServerEvent(ev))system.run(()=>log('valley wind install '+JSON.stringify(valleyWindInstall())));
 if(ev.id===NS+'valley_wind_status'&&isServerEvent(ev))system.run(()=>log('valley wind status '+JSON.stringify(valleyWindStatus())));
 if(ev.id===NS+'northwood_walkover_install'&&isServerEvent(ev))system.run(()=>log('northwood walkover install '+JSON.stringify(northwoodWalkoverInstall())));
 if(ev.id===NS+'northwood_walkover_status'&&isServerEvent(ev))system.run(()=>log('northwood walkover status '+JSON.stringify(northwoodWalkoverStatus())));
 if(ev.id===NS+'waterworks_track_install'&&isServerEvent(ev))system.run(()=>log('waterworks track install '+JSON.stringify(waterworksTrackInstall())));
 if(ev.id===NS+'waterworks_track_status'&&isServerEvent(ev))system.run(()=>log('waterworks track status '+JSON.stringify(waterworksTrackStatus())));
 if(ev.id===NS+'signal_jetty_install'&&isServerEvent(ev))system.run(()=>log('signal jetty install '+JSON.stringify(signalJettyInstall())));
 if(ev.id===NS+'signal_jetty_status'&&isServerEvent(ev))system.run(()=>log('signal jetty status '+JSON.stringify(signalJettyStatus())));
 if(ev.id===NS+'reef_jump_install'&&isServerEvent(ev))system.run(()=>log('reef jump install '+JSON.stringify(reefJumpInstall())));
 if(ev.id===NS+'reef_jump_status'&&isServerEvent(ev))system.run(()=>log('reef jump status '+JSON.stringify(reefJumpStatus())));
 if(ev.id===NS+'coast_approach_install'&&isServerEvent(ev))system.run(()=>log('coast approach install '+JSON.stringify(coastApproachInstall())));
 if(ev.id===NS+'coast_approach_status'&&isServerEvent(ev))system.run(()=>log('coast approach status '+JSON.stringify(coastApproachStatus())));
 if(ev.id===NS+'guardian_reward_install'&&isServerEvent(ev))system.run(()=>log('guardian reward install '+JSON.stringify(guardianRewardInstall())));
 if(ev.id===NS+'guardian_reward_status'&&isServerEvent(ev))system.run(()=>log('guardian reward status '+JSON.stringify(guardianRewardStatus())));
 if(ev.id===NS+'old_settlement_install'&&isServerEvent(ev))system.run(()=>log('old settlement install '+JSON.stringify(oldSettlementInstall())));
 if(ev.id===NS+'old_settlement_status'&&isServerEvent(ev))system.run(()=>log('old settlement status '+JSON.stringify(oldSettlementStatus())));
 if(ev.id===NS+'valley_grove_install'&&isServerEvent(ev))system.run(()=>log('valley grove install '+JSON.stringify(valleyGroveInstall())));
 if(ev.id===NS+'valley_grove_status'&&isServerEvent(ev))system.run(()=>log('valley grove status '+JSON.stringify(valleyGroveStatus())));
 if(ev.id===NS+'towa_waterwork_status'&&isServerEvent(ev))system.run(()=>log('towa waterwork status '+JSON.stringify(towaWaterworkStatus())));
 if(ev.id===NS+'towa_town_rooms_install'&&isServerEvent(ev))system.run(()=>log('towa town rooms install '+JSON.stringify(towaTownRoomsInstall())));
 if(ev.id===NS+'towa_town_rooms_status'&&isServerEvent(ev))system.run(()=>log('towa town rooms status '+JSON.stringify(towaTownRoomsStatus())));
 if(ev.id===NS+'towa_inn_rooms_install'&&isServerEvent(ev))system.run(()=>log('towa inn rooms install '+JSON.stringify(towaInnRoomsInstall())));
 if(ev.id===NS+'towa_inn_rooms_status'&&isServerEvent(ev))system.run(()=>log('towa inn rooms status '+JSON.stringify(towaInnRoomsStatus())));
 if(ev.id===NS+'meadow_cave_install'&&isServerEvent(ev))system.run(()=>log('meadow cave install '+JSON.stringify(meadowCaveInstall())));
 if(ev.id===NS+'meadow_cave_status'&&isServerEvent(ev))system.run(()=>log('meadow cave status '+JSON.stringify(meadowCaveStatus())));
 if(ev.id===NS+'orchard_work_install'&&isServerEvent(ev))system.run(()=>log('orchard work install '+JSON.stringify(orchardWorkInstall())));
 if(ev.id===NS+'orchard_work_status'&&isServerEvent(ev))system.run(()=>log('orchard work status '+JSON.stringify(orchardWorkStatus())));
 if(ev.id===NS+'orchard_install'&&isServerEvent(ev))system.run(()=>log('orchard install '+JSON.stringify(orchardInstall())));
 if(ev.id===NS+'ridge_ram_status'&&isServerEvent(ev))system.run(()=>log('ridge ram status '+JSON.stringify(ridgeRamStatus())));
 if(ev.id===NS+'orchard_status'&&isServerEvent(ev))system.run(()=>log('orchard status '+JSON.stringify(orchardStatus())));
 if(ev.id===NS+'final_status'&&isServerEvent(ev))system.run(()=>log('final status '+JSON.stringify(finalStatus())));
 if(ev.id===NS+'puzzle_health'&&isServerEvent(ev))system.run(()=>log('puzzle health '+JSON.stringify(puzzleHealthReport({trial:trialStatus,sluice:sluiceStatus,sluiceMech:sluiceMechStatus,cistern:cisternStatus,pump:springPumpStatus,relay:hollowRelayStatus,finale:finalStatus,guide:sluiceGuideStatus},Date.now()))));
 if(ev.id===NS+'hollow_encounter_status'&&isServerEvent(ev))system.run(()=>log('hollow encounter status '+JSON.stringify(hollowEncounterStatus())));
 if(ev.id===NS+'outpost_field_status'&&isServerEvent(ev))system.run(()=>log('outpost field status '+JSON.stringify(outpostFieldStatus())));
 if(ev.id===NS+'outpost_status'&&isServerEvent(ev))system.run(()=>log('outpost status '+JSON.stringify(outpostStatus())));
 if(ev.id===NS+'outpost_scout_status'&&isServerEvent(ev))system.run(()=>log('outpost scout status '+JSON.stringify(outpostScoutStatus())));
 if(ev.id===NS+'hollow_relay_status'&&isServerEvent(ev))system.run(()=>log('hollow relay status '+JSON.stringify(hollowRelayStatus())));
 if(ev.id===NS+'kayeri_status'&&isServerEvent(ev))system.run(()=>log('kayeri status '+JSON.stringify(kayeriStatus())));
 if(ev.id===NS+'spring_keeper_status'&&isServerEvent(ev))system.run(()=>log('spring keeper status '+JSON.stringify(springKeeperStatus())));
 if(ev.id===NS+'ridge_keeper_status'&&isServerEvent(ev))system.run(()=>log('ridge keeper status '+JSON.stringify(ridgeKeeperStatus())));
 if(ev.id===NS+'eastway_life_install'&&isServerEvent(ev))system.run(()=>log('eastway life install '+eastwayLifeInstall()));
 if(ev.id===NS+'eastway_life_status'&&isServerEvent(ev))system.run(()=>log('eastway life status '+JSON.stringify(eastwayLifeStatus())));
 if(ev.id===NS+'kayeri_life_status'&&isServerEvent(ev))system.run(()=>log('kayeri life status '+JSON.stringify(kayeriLifeStatus())));
 if(ev.id===NS+'spring_life_status'&&isServerEvent(ev))system.run(()=>log('spring life status '+JSON.stringify(springLifeStatus())));
 if(ev.id===NS+'family_inquiry_install'&&isServerEvent(ev))system.run(()=>log('family inquiry install '+inquiryInstall()));
 if(ev.id===NS+'family_inquiry_status'&&isServerEvent(ev))system.run(()=>log('family inquiry status '+JSON.stringify(inquiryStatus())));
 if(ev.id===NS+'east_workshop_install'&&isServerEvent(ev))system.run(()=>log('east workshop install '+workshopInstall()));
 if(ev.id===NS+'east_workshop_status'&&isServerEvent(ev))system.run(()=>log('east workshop status '+JSON.stringify(workshopStatus())));
 if(ev.id===NS+'erasure_install'&&isServerEvent(ev))system.run(()=>log('erasure install '+erasureInstall()));
 if(ev.id===NS+'erasure_status'&&isServerEvent(ev))system.run(()=>log('erasure status '+JSON.stringify(erasureStatus())));
 if(ev.id===NS+'opening_station_install'&&isServerEvent(ev))system.run(()=>log('opening station install '+stationInstall()));
 if(ev.id===NS+'opening_station_status'&&isServerEvent(ev))system.run(()=>log('opening station status '+JSON.stringify(stationStatus())));
 if(ev.id===NS+"init"){if(isServerEvent(ev))system.run(initialize);else log("init refused: dedicated console only")}
 if(ev.id===NS+"drain_install"){if(isServerEvent(ev)&&world.getDynamicProperty(INIT))system.run(()=>log("drain install "+JSON.stringify(beginDrainInstall(world,dim()))));else log("drain install refused")}
 if(ev.id===NS+"drain_status"&&isServerEvent(ev))system.run(()=>log("drain status "+JSON.stringify(drainStatus(world))));
 if(ev.id===NS+"interior_install"){if(isServerEvent(ev))system.run(()=>log("interior install "+JSON.stringify(beginInteriorInstall(world,dim()))));else log("interior install refused: dedicated console only")}
 if(ev.id===NS+"home_install"){if(isServerEvent(ev))system.run(()=>log("home install "+JSON.stringify(beginHomeInterior(world,dim()))));else log("home install refused: dedicated console only")}
 if(ev.id===NS+"home_status"&&isServerEvent(ev))system.run(()=>log("home status "+JSON.stringify(homeInteriorStatus(world))));
 if(ev.id===NS+"interior_status"&&isServerEvent(ev))system.run(()=>log("interior status "+JSON.stringify(interiorStatus(world))));
 if(ev.id===NS+"machine_health"&&isServerEvent(ev))system.run(()=>log("machine health status "+JSON.stringify(machineHealthStatus())));
 if(ev.id===NS+"clock_status"&&isServerEvent(ev))system.run(()=>log("clock status "+JSON.stringify(clockStatus())));
 if(ev.id===NS+"tutorial_install"&&isServerEvent(ev))system.run(()=>log("tutorial install "+beginTutorialInstall()));
 if(ev.id===NS+"trial_combat_status"&&isServerEvent(ev))system.run(()=>log("trial combat status "+JSON.stringify(trialCombatMetrics())));
 if(ev.id===NS+"scenic_status"&&isServerEvent(ev))system.run(()=>log("scenic status "+JSON.stringify(scenicStatus())));
 if(ev.id===NS+"resident_memory_status"&&isServerEvent(ev))system.run(()=>log("resident memory status "+JSON.stringify(residentMemoryStatus())));
 if(ev.id===NS+"speech_bubble_status"&&isServerEvent(ev))system.run(()=>log("speech bubble status "+JSON.stringify(speechBubbles.status())));
 if(ev.id===NS+"minimap_status"&&isServerEvent(ev))system.run(()=>log("minimap status "+JSON.stringify(minimapStatus())));
 if(ev.id===NS+"battle_display_status"&&isServerEvent(ev))system.run(()=>log("battle display status "+JSON.stringify(battleDisplayStatus())));
 if(ev.id===NS+"tutorial_status"&&isServerEvent(ev))system.run(()=>log("tutorial status "+JSON.stringify(tutorialStatus())));
 if(ev.id===NS+"tutorial_live_status"&&isServerEvent(ev))system.run(()=>log("tutorial live status "+JSON.stringify(tutorialLiveStatus())));
 if(ev.id===NS+"ground_tile_install"&&isServerEvent(ev))system.run(()=>log("ground tile install "+groundTileInstall(ev.message)));
 if(ev.id===NS+"ground_tile_status"&&isServerEvent(ev))system.run(()=>log("ground tile status "+JSON.stringify(groundTileStatus(ev.message))));
 if(ev.id===NS+"sluice_install"&&isServerEvent(ev))system.run(()=>log("sluice install "+beginSluiceInstall()));
 if(ev.id===NS+"sluice_status"&&isServerEvent(ev))system.run(()=>log("sluice status "+JSON.stringify(sluiceStatus())));
 if(ev.id===NS+'sluice_guide_install'&&isServerEvent(ev))system.run(()=>{installSluiceGuide();log('sluice guide status '+JSON.stringify(sluiceGuideStatus()))});
 if(ev.id===NS+'sluice_guide_status'&&isServerEvent(ev))system.run(()=>log('sluice guide status '+JSON.stringify(sluiceGuideStatus())));
 if(ev.id===NS+"sluice_mech_status"&&isServerEvent(ev))system.run(()=>log("sluice mech status "+JSON.stringify(sluiceMechStatus())));
 if(ev.id===NS+"east_install"&&isServerEvent(ev))system.run(()=>log("east install "+beginEastInstall()));
 if(ev.id===NS+"east_status"&&isServerEvent(ev))system.run(()=>log("east status "+JSON.stringify(eastStatus())));
 if(ev.id===NS+"east_field_status"&&isServerEvent(ev))system.run(()=>log("east field status "+JSON.stringify(eastFieldStatus())));
 if(ev.id===NS+"east_wild_status"&&isServerEvent(ev))system.run(()=>log("east wild status "+JSON.stringify(eastWildStatus())));
 if(ev.id===NS+"ocean_install"&&isServerEvent(ev))system.run(()=>log("ocean install "+beginOceanInstall()));
 if(ev.id===NS+"music_status"&&isServerEvent(ev))system.run(()=>log("music status "+JSON.stringify(musicStatus())));
 if(ev.id===NS+"ocean_status"&&isServerEvent(ev))system.run(()=>log("ocean status "+JSON.stringify(oceanStatus())));
 if(ev.id===NS+"outer_status"&&isServerEvent(ev))system.run(()=>log("outer status "+JSON.stringify(outerStatus())));
 if(ev.id===NS+"abyss_status"&&isServerEvent(ev))system.run(()=>log("abyss status "+JSON.stringify(abyssStatus())));
 if(ev.id===NS+"coast_install"&&isServerEvent(ev))system.run(()=>log("coast install "+beginCoastInstall()));
 if(ev.id===NS+"coast_status"&&isServerEvent(ev))system.run(()=>log("coast status "+JSON.stringify(coastStatus())));
 if(ev.id===NS+"region_install"&&isServerEvent(ev))system.run(()=>log("region install "+beginRegionInstall()));
 if(ev.id===NS+"shrine_install"&&isServerEvent(ev))system.run(()=>log("shrine install "+shrineInstallKick()));
 if(ev.id===NS+"shrine_status"&&isServerEvent(ev))system.run(()=>log("shrine status "+JSON.stringify(shrineStatus())));
 if(ev.id===NS+"inn_workshop_install"&&isServerEvent(ev))system.run(()=>log("inn workshop install "+innWorkshopInstall()));
 if(ev.id===NS+"inn_workshop_status"&&isServerEvent(ev))system.run(()=>log("inn workshop status "+JSON.stringify(innWorkshopStatus())));
 if(ev.id===NS+"claw_vein_install"&&isServerEvent(ev))system.run(()=>log("claw vein install "+JSON.stringify(clawVeinInstall())));
 if(ev.id===NS+"claw_vein_status"&&isServerEvent(ev))system.run(()=>log("claw vein status "+JSON.stringify({...clawVeinStatus(),work:clawAbilityStatus(),diagnostic:clawAbilityDiagnostic()})));
 if(ev.id===NS+"north_mine_install"&&isServerEvent(ev))system.run(()=>log("north mine install "+JSON.stringify(mineInstall())));
  if(ev.id===NS+"north_mine_status"&&isServerEvent(ev))system.run(()=>log("north mine status "+JSON.stringify(mineStatus())));
  if(ev.id===NS+"north_mine_wild_status"&&isServerEvent(ev))system.run(()=>log("north mine wild status "+JSON.stringify(mineWildStatus())));
  if(ev.id===NS+"personal_reset_prepare"&&isServerEvent(ev))system.run(()=>log("personal reset prepare "+JSON.stringify(preparePersonalReset(ev.message))));
  if(ev.id===NS+"personal_reset_status"&&isServerEvent(ev))system.run(()=>log("personal reset status "+JSON.stringify(personalResetStatus(ev.message))));
  if(ev.id===NS+"basin_annex_install"&&isServerEvent(ev))system.run(()=>log("basin annex install "+JSON.stringify(annexInstall())));
  if(ev.id===NS+"basin_annex_status"&&isServerEvent(ev))system.run(()=>log("basin annex status "+JSON.stringify(annexStatus())));
  if(ev.id===NS+"sky_basin_install"&&isServerEvent(ev))system.run(()=>log("sky basin install "+JSON.stringify(basinInstall())));
  if(ev.id===NS+"sky_basin_status"&&isServerEvent(ev))system.run(()=>log("sky basin status "+JSON.stringify(basinStatus())));
  if(ev.id===NS+"northwood_archive_install"&&isServerEvent(ev))system.run(()=>log("northwood archive install "+JSON.stringify(archiveInstall())));
  if(ev.id===NS+"northwood_archive_status"&&isServerEvent(ev))system.run(()=>log("northwood archive status "+JSON.stringify(archiveStatus())));
  if(ev.id===NS+"northwood_camp_install"&&isServerEvent(ev))system.run(()=>log("northwood camp install "+JSON.stringify(campInstall())));
  if(ev.id===NS+"northwood_camp_status"&&isServerEvent(ev))system.run(()=>log("northwood camp status "+JSON.stringify(campStatus())));
  if(ev.id===NS+"reed_cistern_install"&&isServerEvent(ev))system.run(()=>log("reed cistern install "+JSON.stringify(cisternInstall())));
  if(ev.id===NS+"reed_cistern_status"&&isServerEvent(ev))system.run(()=>log("reed cistern status "+JSON.stringify(cisternStatus())));
  if(ev.id===NS+"rare_status"&&isServerEvent(ev))system.run(()=>log("rare status "+JSON.stringify(rareStatus())));
  if(ev.id===NS+"northwood_life_status"&&isServerEvent(ev))system.run(()=>log("northwood life status "+JSON.stringify(northwoodLifeStatus())));
  if(ev.id===NS+"reed_life_status"&&isServerEvent(ev))system.run(()=>log("reed life status "+JSON.stringify(reedLifeStatus())));
  if(ev.id===NS+"northwood_plant_status"&&isServerEvent(ev))system.run(()=>log("northwood plant status "+JSON.stringify(northwoodPlantStatus())));
  if(ev.id===NS+"reed_plant_status"&&isServerEvent(ev))system.run(()=>log("reed plant status "+JSON.stringify(reedPlantStatus())));
  if(ev.id===NS+"spring_plant_status"&&isServerEvent(ev))system.run(()=>log("spring plant status "+JSON.stringify(springPlantStatus())));
 if(ev.id===NS+"village_status"&&isServerEvent(ev))system.run(()=>log("village status "+JSON.stringify(villageStatus())));
 if(ev.id===NS+"merchant_status"&&isServerEvent(ev))system.run(()=>log("merchant status "+JSON.stringify(merchantStatus())));
 if(ev.id===NS+"merchant_build_install"&&isServerEvent(ev))system.run(()=>log("merchant build install "+merchantBuildInstall()));
 if(ev.id===NS+"merchant_build_status"&&isServerEvent(ev))system.run(()=>log("merchant build status "+JSON.stringify(merchantBuildStatus())));
 if(ev.id===NS+"market_facility_install"&&isServerEvent(ev))system.run(()=>log("market facility install "+marketFacilityInstall()));
 if(ev.id===NS+"market_facility_status"&&isServerEvent(ev))system.run(()=>log("market facility status "+JSON.stringify(marketFacilityStatus())));
 if(ev.id===NS+"town_route_install"&&isServerEvent(ev))system.run(()=>log("town route install "+townRouteInstall()));
 if(ev.id===NS+"town_route_status"&&isServerEvent(ev))system.run(()=>log("town route status "+JSON.stringify(townRouteStatus())));
 if(ev.id===NS+"alchemy_install"&&isServerEvent(ev))system.run(()=>log("alchemy install "+alchemyInstall()));
 if(ev.id===NS+"alchemy_status"&&isServerEvent(ev))system.run(()=>log("alchemy status "+JSON.stringify({install:alchemyInstallStatus(),archive:alchemyStatus()})));
 if(ev.id===NS+"trial_migrate"&&isServerEvent(ev))system.run(()=>log("trial migrate "+trialInstallStep()));
 if(ev.id===NS+"trial_status"&&isServerEvent(ev))system.run(()=>log("trial status "+JSON.stringify(trialStatus())));
 if(ev.id===NS+"region_status"&&isServerEvent(ev))system.run(()=>log("region status "+JSON.stringify(regionStatus())));
 if(ev.id===NS+"economy_status"&&isServerEvent(ev))system.run(()=>log("economy status "+JSON.stringify(economyStatus())));
 if(ev.id===NS+"highland_relay_status"&&isServerEvent(ev))system.run(()=>log("highland relay status "+JSON.stringify(relayStatus())));
 if(ev.id===NS+"highland_field_status"&&isServerEvent(ev))system.run(()=>log("highland field status "+JSON.stringify(highlandFieldStatus())));
 if(ev.id===NS+"field_status"&&isServerEvent(ev))system.run(()=>log("field status "+JSON.stringify(fieldStatus())));
 if(ev.id===NS+"development_status"&&isServerEvent(ev))system.run(()=>log("development status "+JSON.stringify(developmentStatus())));
 if(ev.id===NS+"status"&&isServerEvent(ev)){for(const p of PROFILES){const s=state(p.id), e=actorMap().get(p.id); log(JSON.stringify({id:p.id,pos:e?.location,lying:e?.getProperty(NS+"lying"),quarantined:quarantined.has(p.id),action:s?.action,revision:s?.revision,needs:s?.needs,pending:pending.has(p.id)}))}}
});
function queueDecision(id,e,s,actors){
 if(quarantined.has(id)||pending.has(id)||sleeping(s)||s.action?.kind==="guide")return;
 // Avoid building costly destination snapshots for actors already executing, or on cooldown.
 const hasInbox=s.inbox.some(m=>actors.has(m.from));
 if(!hasInbox&&(s.action||sessions.get(id)||system.currentTick<(due.get(id)||0)))return;
 if(!hasInbox&&!observed(e,actors))return;
 const v=viewFor(id,e,actors,{dynamic:hasInbox||!isNight(world.getTimeOfDay())}),human=playerMessage(s,v);
 let session=sessions.get(id);
 const direct=human||npcMessage(s,v,session);
 const online=v.actors.some(a=>a.type==="player"),mayThink=online&&Date.now()>=brainBackoff&&system.currentTick>=(nextThought.get(id)||0);
 if(direct&&Date.now()<brainBackoff){replyFailed(s,{replyToId:direct.id,replyTarget:direct.from,replyIds:s.inbox.filter(m=>m.from===direct.from).map(m=>m.id)},brainReason||"会話AIが一時停止中",actors);if(!isPlayer(direct.from))clearLease(sessions.release(id),"ai-unavailable");return}
 if(session&&!direct)return; // lease owns the actor during the listening/response gap
 if(direct&&!isPlayer(direct.from)&&!online){clearLease(sessions.release(id),"no-observer");return}
 if(!direct&&(isNight(v.tod)||!mayThink||system.currentTick<(due.get(id)||0))){routine(id,e,s,actors,v);return}
 if(s.action&&(!direct&&s.action.phase!=="waiting"))return;
 if(s.action?.kind==="reply")return;
 if(direct){
  if(!session||partnerOf(session,id)!==direct.from){
   if(!isPlayer(direct.from))return;
   session=beginLease(id,direct.from,{replace:true});if(!session)return
  }
  if(!pauseForSpeech(id,e,s,direct.from))return;
 }
 const req={id:SESSION+"-"+id+"-"+(++seq),revision:s.revision,expires:Date.now()+26000,submitted:false,polling:false,polled:0};
 const snap=makeSnapshot(PROFILE_BY_ID[id],s,v);snap.world.siteDetails=v.siteDetails;snap.world.restockSite=s.stock.supply===0&&time()>=(s.lastRestock??-1800)+1800?v.restockSite:null;
 if(direct){req.replyToId=direct.id;req.replyTarget=direct.from;req.replyIds=s.inbox.filter(m=>m.from===direct.from).map(m=>m.id);req.sessionId=session.id;
  snap.world.replyTarget=direct.from;if(isPlayer(direct.from))snap.resident.selfModel.relationship=recallGuideRelationship(s,direct.from);
  req.guideSites=isPlayer(direct.from)?snap.world.guideSites:{};
  if(!isPlayer(direct.from)||guideByPlayer(direct.from)){snap.world.guideSites={};req.guideSites={};snap.world.availableActions=snap.world.availableActions.filter(a=>a!=="guide")}
  else {
   const offer=[...s.history].reverse().find(h=>h.kind==="action_complete"&&h.to===direct.from&&h.action==="reply")?.text??"";
   const expedition=expeditionIntent(direct.text)&&expeditionWilling(s,{tod:v.tod,cargo:carriedMaterial(id)||economyCargo(id)});
   const site=expedition?expeditionSite(req.guideSites,e.location):null;
   const explicit=site?{site,recipient:direct.from,mode:"expedition"}:explicitGuideRequest(direct.text,req.guideSites,direct.from,offer);
   if(expeditionIntent(direct.text)&&!site){replyFailed(s,req,"今は同行できる状況ではありません",actors);clearLease(sessions.release(id),"expedition-unavailable");return}
   if(site){req.expedition=true;req.guideSites[site]={...req.guideSites[site],detail: req.guideSites[site].detail+"。旅人が先導し、住民がついていく短い散策の誘い。"};}
   if(explicit){req.guideSites={[explicit.site]:req.guideSites[explicit.site]};snap.world.guideSites=req.guideSites;snap.world.guideRequest=explicit}
  }
  snap.world.exchangeRemaining=session.human?null:NPC_TURNS-session.turns;
  snap.resident.messages=s.inbox.filter(m=>req.replyIds.includes(m.id));snap.resident.memory=snap.resident.memory.filter(m=>!(m.from?.startsWith("player:")&&m.from!==direct.from)&&!(m.to?.startsWith("player:")&&m.to!==direct.from));}
 if(!direct){snap.world.guideSites={};snap.world.availableActions=snap.world.availableActions.filter(a=>a!=="guide");snap.resident.memory=snap.resident.memory.filter(m=>!m.from?.startsWith("player:")&&!m.to?.startsWith("player:"));snap.resident.messages=[]}
 pending.set(id,req);due.set(id,system.currentTick+100);nextThought.set(id,system.currentTick+20*90);
 if(req.replyToId&&isPlayer(req.replyTarget))speechBubbles.showWaiting({id,e,base:PROFILE_BY_ID[id].name,tick:system.currentTick});
 brain.submit(req.id,snap,req.expires).then(r=>{
   if(pending.get(id)!==req)return;
   if(["accepted","working","ready"].includes(r?.status)){req.submitted=true;return}
   throw Error("会話AIが要求を受理できない")
 }).catch(err=>system.run(()=>{if(pending.get(id)!==req)return;pending.delete(id);brainUnavailable(err);replyFailed(s,req,brainReason,actorMap())}))
}
function brainUnavailable(err,seconds=30){brainBackoff=Math.max(brainBackoff,Date.now()+seconds*1000);brainReason="会話AIに接続できません";if(Date.now()-lastBrainError>30000){lastBrainError=Date.now();log("AI unavailable: "+clean(String(err),100))}}
function pollDecisions(actors){
 for(const [id,req] of pending){const now=Date.now(),s=state(id);if(now>req.expires){pending.delete(id);due.set(id,system.currentTick+100);if(s)replyFailed(s,req,"会話AIの応答がタイムアウトしました",actors);continue}
  if(!req.submitted||req.polling||now-req.polled<350)continue;req.polling=true;req.polled=now;
  brain.poll(req.id).then(r=>{req.polling=false;if(pending.get(id)!==req)return;
   if(r.status==="working"||r.status==="accepted")return;pending.delete(id);
   system.run(()=>{const live=actorMap(),e=live.get(id),s=state(id);if(!e||!s)return;
    if(r.status!=="ready"){due.set(id,system.currentTick+100);const quota=r.code==="credit_balance_exhausted"||r.code==="insufficient_quota";const budget=r.code==="budget_exhausted";if(r.code==="background_budget_exhausted"){nextThought.set(id,system.currentTick+20*300);if(req.replyToId){replyFailed(s,req,"会話AIの余暇利用上限",live);clearLease(sessions.release(id),"budget")};return}const reason=quota?"会話AIのAPI残高不足":budget?"会話AIの利用上限に到達":["deadline_expired","queue_timeout","request_timeout"].includes(r.code)?"会話AIの期限内に応答できませんでした":"会話AIが応答できません";
     if(quota||budget){brainUnavailable(reason,600);brainReason=reason}
     log(id+" AI failed: "+clean(r.code||r.error,100));replyFailed(s,req,reason,live);return}
    if(req.sessionId&&sessions.get(id)?.id!==req.sessionId){replyFailed(s,req,"会話相手が離れました",live);return}
    if(!req.sessionId&&sessions.get(id)){log(id+" autonomous plan discarded during conversation");return}
    if(r.decision?.action==="guide"&&guideByPlayer(req.replyTarget)){replyFailed(s,req,"すでに別の住民と案内中です",live);return}
    const result=beginDecision(s,req,r.decision,viewFor(id,e,live),time());
    if(!result.ok){due.set(id,system.currentTick+40);log(id+" rejected AI plan: "+result.error);replyFailed(s,req,"会話相手が離れたか、AIの判断が無効でした",live);return}
    speechBubbles.clear(id);
    trips.delete(id);routeJobs.delete(id);if(result.action.kind==="guide"){if(req.expedition&& !prepareExpedition(e,s,live)){finishGuide(e,s,false,"同行の条件が変わりました",live);return}activateGuide(e,s,live);return}if(!store(s))return;log(id+" "+result.action.kind);
   })
  }).catch(err=>{req.polling=false;brainUnavailable(err)})
 }
}
function mattress(a){return {x:(a.bedBlock.x+a.bedFootBlock.x)/2+.5,y:a.bedBlock.y+7/16,z:(a.bedBlock.z+a.bedFootBlock.z)/2+.5}}
function bedCheck(e,id){const a=anchors[id],m=mattress(a);return {bedPresent:typeAt(dim(),a.bedBlock)===NS+"bed"&&typeAt(dim(),a.bedFootBlock)===NS+"bed_foot",onBed:horizontal(e.location,m)<.08&&Math.abs(e.location.y-m.y)<.08}}
// Main-story conversations are urgent enough to wake the actual NPC on a
// nearby tap. Wait for the existing pose reconciliation and saved wake state.
function storyObjectiveFor(p,id){return id==='nagi'&&stationPlayer(p)?.phase==='found'?'物語:ナギ':objectiveResidentCommand(currentJourney(world,p)?.id,id)}
function performStoryObjective(p,e,id,cmd){handleStoryChat(world,p,cmd,id);if(id==='yuno'&&oldSettlementCanReport(p))oldSettlementReport(p,e)}
function requestStoryWake(p,e,s,id,cmd){
 try{if(!cmd||distance(p.location,e.location)>3.5||p.dimension.id!==e.dimension.id||!canSee(dim(),e.location,p.location))return false;
  const now=system.currentTick,requests=pendingStoryWake.get(id)??new Map();for(const [k,v] of requests)if(v.until<now)requests.delete(k);
  if(requests.size>=4&&!requests.has(p.id))return false;requests.set(p.id,{cmd,until:now+40});pendingStoryWake.set(id,requests);
  sendReadable(p,PROFILE_BY_ID[id].name+'を起こして、大事な知らせを伝えよう。');
  if(posePending.get(id)?.kind!=='wake')attemptWake(e,s,'旅人からの大事な知らせ');
  return true
 }catch{return false}
}
function finishStoryWake(e,id){
 const requests=pendingStoryWake.get(id);pendingStoryWake.delete(id);if(!requests||quarantined.has(id)||!propertyMatches(e,NS+'lying',false))return;
 for(const p of world.getAllPlayers()){const q=requests.get(p.id);if(!q||q.until<system.currentTick||p.dimension.id!==e.dimension.id||distance(p.location,e.location)>4||!canSee(dim(),e.location,p.location)||storyObjectiveFor(p,id)!==q.cmd)continue;performStoryObjective(p,e,id,q.cmd)}
}
function attemptWake(e,s,why){
 stopMotion(e);
 if(!property(e,NS+"lying",false)){quarantined.add(s.id);log(s.id+" could not clear lying property; stopped");return false}
 posePending.set(s.id,{kind:"wake",at:system.currentTick+3,why});
 if(s.action?.kind==="sleep"){setPhase(s,"waking_pending",time());store(s)}
 return false;
}
function reconcile(e,s){
 const actual=posePending.get(s.id);
 const a=anchors[s.id],d=dim();
 if(actual){
  if(system.currentTick<actual.at)return false;
  posePending.delete(s.id);
  if(actual.kind==="enter"){
   const {bedPresent,onBed}=bedCheck(e,s.id);
   if(bedPresent&&onBed&&isNight(world.getTimeOfDay())&&propertyMatches(e,NS+"lying",true)){
    if(!sleepFinish(s,time(),true)||!store(s))property(e,NS+"lying",false);else routeFailures.delete(s.id+":sleep:");
    return false;
   }
   return attemptWake(e,s,"寝床・姿勢の遅延検証に失敗");
  }
  if(!propertyMatches(e,NS+"lying",false)){quarantined.add(s.id);log(s.id+" wake pose not verified; stopped");return false}
  if(distance(e.location,mattress(a))<1.1&&clearAt(d,a.home)&&distance(e.location,a.home)<3){try{e.teleport(a.home)}catch(err){log(s.id+" wake position correction failed: "+err)}}
  wake(s,time(),actual.why);if(store(s))finishStoryWake(e,s.id);else pendingStoryWake.delete(s.id);trips.delete(s.id);markDue(s.id);return false;
 }
 if(["sleeping_pending","waking_pending"].includes(s.action?.phase))return attemptWake(e,s,"再読込後の未確定姿勢を解除");
 let lying;try{lying=e.getProperty(NS+"lying")===true}catch(err){quarantined.add(s.id);log(s.id+" cannot read pose: "+err);return false}
 const sleeping=s.action?.phase==="sleeping";
 if(!sleeping&&!lying)return true;
 const {bedPresent,onBed}=bedCheck(e,s.id);
 if(sleeping&&isNight(world.getTimeOfDay())&&bedPresent&&!onBed&&distance(e.location,mattress(a))<1.2){
  try{e.teleport(mattress(a),{rotation:{x:0,y:a.bedYaw??0},keepVelocity:false});stopMotion(e);
   if(property(e,NS+"lying",true)){setPhase(s,"sleeping_pending",time());store(s);posePending.set(s.id,{kind:"enter",at:system.currentTick+3});return false}
  }catch{}
 }
 const check=sleepInvariant({recordedSleeping:sleeping,night:isNight(world.getTimeOfDay()),bedPresent,onBed,lying});
 if((check==="maintain"||check==="restore_pose")&&Math.abs(e.getRotation().y-(a.bedYaw??0))>1)try{e.setRotation({x:0,y:a.bedYaw??0})}catch{}
 if(check==="restore_pose"){if(!property(e,NS+"lying",true))return attemptWake(e,s,"寝姿勢の復元に失敗");return false}
 if(check==="clear_pose"||check==="wake")return attemptWake(e,s,"時刻・寝床・身体状態を照合して起床");
 return check==="awake";
}
function cancelAtDawn(e,s){stopMotion(e);trips.delete(s.id);routeJobs.delete(s.id);endAction(s,false,"夜が明けたので就寝を取りやめた",time());store(s);markDue(s.id);log(s.id+" sleep cancelled at dawn")}
function trySleep(e,s){
 if(!isNight(world.getTimeOfDay())){cancelAtDawn(e,s);return}
 const a=anchors[s.id],d=dim();if(typeAt(d,a.bedBlock)!==NS+"bed"||typeAt(d,a.bedFootBlock)!==NS+"bed_foot"||distance(e.location,a.home)>.90||distance(a.home,a.bed)>2.8){fail(s,e,"夜・寝床・到達の条件を満たしていない");return}
 try{e.teleport(mattress(a),{rotation:{x:0,y:a.bedYaw??0},keepVelocity:false})}catch(err){fail(s,e,"ベッド移動失敗 "+err);return}
 stopMotion(e);trips.delete(s.id);
 if(!property(e,NS+"lying",true)){fail(s,e,"就寝姿勢変更失敗");return}
 setPhase(s,"sleeping_pending",time());if(!store(s)){property(e,NS+"lying",false);return}
 posePending.set(s.id,{kind:"enter",at:system.currentTick+3});
}
// Long surface-to-underground searches can exhaust the node budget.
const drainPath=DRAIN_PLAN.routes[0].map(p=>({x:p.x+.5,y:p.y,z:p.z+.5}));
function nearDrainPoint(e){if(!e)return -1;let best=-1,dist=1.55;for(let i=0;i<drainPath.length;i++){const n=distance(e.location,drainPath[i]);if(n<dist){dist=n;best=i}}return best}
function passageTarget(s,e){
 const a=s.action;if(!a||!e)return null;
 const inbound=a.kind==="inspect"&&a.target==="civicDrain";
 if(!inbound&&(isSpeech(a)||a.kind==="guide"||e.location.y>=70.5&&!Number.isInteger(a.passageOut)))return null;
 if(drainStatus(world).status!=="complete")return null;
 if(inbound){
  const idx=Number.isInteger(a.passageIn)?a.passageIn:(e.location.y<70.5&&nearDrainPoint(e)>=0?nearDrainPoint(e):drainPath.length-1);
  if(idx<0||idx>=drainPath.length)return null;
  return {idx,step:drainPath[idx],inbound:true};
 }
 const near=nearDrainPoint(e);
 if(Number.isInteger(a.passageOut)||e.location.y<70.5&&near>=0){
  const idx=Number.isInteger(a.passageOut)?a.passageOut:near;
  if(idx>=0&&idx<drainPath.length)return {idx,step:drainPath[idx],inbound:false}
 }
 return null
}
function returnAnchor(s){const a=s.action,anchor=anchors[s.id];return ["sleep","eat"].includes(a?.kind)||a?.kind==="move"&&a.target==="home"?anchor.home:a?.kind==="work"||a?.kind==="move"&&a.target==="work"?anchor.work:null}
function destination(s,actors){const a=s.action,anchor=anchors[s.id],pass=passageTarget(s,actors.get(s.id));if(pass)return clearAt(dim(),pass.step)?pass.step:null;const cross=crossingStep(a.crossing);if(cross)return clearAt(dim(),cross)&&!dangerAt(cross)?cross:null;switch(a.kind){
 case "work":return anchor.work;case "eat":case "sleep":return anchor.home;
 case "move":case "inspect":case "restock":return DUTIES[a.target]?civicSite(s.id,a.target,time(),{available:false}):a.target==="home"?anchor.home:a.target==="work"?anchor.work:a.target==="meeting"?anchor.meeting:resolveSite(dim(),LAYOUT.sites,a.target,{dangerAt});
 case "guide":return guideDestination(dim(),LAYOUT.sites,a.target,guides.get(s.id)?.side,dangerAt);
 case "approach_talk":case "reply":case "offer_letter":return actors.get(a.target)?.location;default:return null}}
function deliver(e,s,target,actors){
 const a=s.action,held=sessions.get(s.id),range=held?.human&&a?.kind==="reply"?chatRange:3.5;if(!a||!target||distance(e.location,target.location)>range||!canSee(dim(),e.location,target.location)){fail(s,e,"会話相手が不在または話せる位置ではない");return}
 const existing=sessions.get(s.id);if(existing&&partnerOf(existing,s.id)!==a.target){fail(s,e,"別の会話中");return}
 let session=beginLease(s.id,a.target);
 if(!session){fail(s,e,"相手は別の会話中");return}
 if(!session.human){
  const other=state(a.target);
  if(!other||sleeping(other)||!pauseForSpeech(a.target,target,other,s.id)){clearLease(sessions.release(s.id),"listener-unavailable");fail(s,e,"相手が会話できる状態ではない");return}
  faceToward(target,e.location);
 }
 // Record pre-send stage; a restart at this stage must stop rather than replay uncertain delivery.
 faceToward(e,target.location);setPhase(s,"acting",time());if(!store(s))return;
 let publicSpeech=null,duplicateSpeech=false;try{
  if(a.kind==="offer_letter"){
   const result=applyLetter({operation:"offer",player:a.target,npc:s.id,revision:optionsFor(a.target,s.id,time()).revision},time());
   if(!result.ok){fail(s,e,result.error);return}
   say(e,a.text+"（話しかけると手紙の依頼を確認できます）",target);
  }else if(a.target.startsWith("player:"))say(e,a.text,target);
  else {const other=state(a.target);if(!other)throw Error("相手の状態が未確認");
   const seen=receiveMessage(other,{id:a.id,from:s.id,fromName:PROFILE_BY_ID[s.id].name,text:a.text},time());
   if(seen&&!store(other))throw Error("相手の記憶の保存に失敗");
   if(seen){markDue(a.target);publicSpeech={text:a.text,event:a.id,listenerId:a.target}}else duplicateSpeech=true
  }
  if(finishConversation(s,a.target,time(),true)){if(!store(s))return;if(!duplicateSpeech)sessions.noteSpeech(s.id,a.target,system.currentTick);trips.delete(s.id);due.set(s.id,system.currentTick+80);
   if(publicSpeech){say(e,publicSpeech.text,null);const observed=[...actors.values()].some(p=>p.typeId==='minecraft:player'&&p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=12&&canSee(dim(),p.location,e.location));speechBubbles.show({id:s.id,listenerId:publicSpeech.listenerId,e,target,base:PROFILE_BY_ID[s.id].name,text:publicSpeech.text,event:publicSpeech.event,session,tick:system.currentTick,committed:true,publicSpeech:true,observed})}
  }
 }catch(err){fail(s,e,"会話の配達が確認できなかった: "+err)}
}
function guideByPlayer(key){for(const [id,g] of guides)if(g.who===key)return {id,g};return null}
function prepareExpedition(e,s,actors){
 const a=s.action,p=actors.get(a.recipient),side=sideAt(e.location),origin={...e.location};
 if(!p||guideByPlayer(a.recipient)||!expeditionWilling(s,{tod:world.getTimeOfDay(),cargo:carriedMaterial(s.id)||economyCargo(s.id)})||!guideArea(side,origin)||!guidePlayerArea(side,p.location)||dangerAt(origin)||dangerAt(p.location)||!clearLine(dim(),origin,origin)||!canSee(dim(),origin,p.location)||distance(origin,p.location)>chatRange)return false;
 a.expedition={v:1,origin,side,phase:"follow",reached:false,reason:""};
 return validExpedition(a.expedition)
}
function activateGuide(e,s,actors){
 const a=s.action,player=actors.get(a.recipient),side=sideAt(e.location);
 if(!player||guideByPlayer(a.recipient)||!guideArea(side,e.location)||!guidePlayerArea(side,player.location)||distance(e.location,player.location)>chatRange){
  finishGuide(e,s,false,"今は安全に同行できません",actors);return
 }
 // The conversation lease is not a walking lease. Commit the request and consume the
 // original message once, then release the former lease (without replaying its reply).
 s.inbox=s.inbox.filter(m=>!a.replyIds?.includes(m.id));sessions.release(s.id);
 const g={id:a.id,who:a.recipient,actorId:player.id,side,waitSince:null,paused:false,started:false,lastWaitMessage:false,expedition:!!a.expedition};
 guides.set(s.id,g);if(a.expedition){record(s,"expedition_started","旅人の誘いを受け、同行に出発",time(),{to:g.who,site:a.target,actionId:a.id});if(!store(s)){guides.delete(s.id);return}const q=destination(s,actors);notifyPlayer(player,s.id,"一緒に行こう。"+GUIDE_PLACES[a.target].label+"（X="+Math.floor(q?.x??e.location.x)+" Z="+Math.floor(q?.z??e.location.z)+"）へ、先に歩いてね。");return}
 record(s,"guide_requested","案内を引き受ける判断をした",time(),{to:g.who,site:a.target,actionId:a.id});
 if(!store(s)){guides.delete(s.id);return}
 notifyPlayer(player,s.id,GUIDE_PLACES[a.target].label+" への安全な経路を確認しています。");log(s.id+" guide requested "+a.target)
}
function finishGuide(e,s,ok,reason,actors){
 const a=s.action;if(a?.kind!=="guide")return;
 if(a.expedition){finishExpedition(e,s,ok,reason,actors);return}
 const g=guides.get(s.id),who=a.recipient,p=actors.get(who),place=GUIDE_PLACES[a.target]?.label??"目的地";
 guides.delete(s.id);trips.delete(s.id);routeJobs.delete(s.id);stopMotion(e);sessions.release(s.id);
 s.inbox=s.inbox.filter(m=>!a.replyIds?.includes(m.id));
 rememberGuide(s,a,ok,reason,time());endAction(s,ok,ok?place+"に同行者と到着した":reason,time(),{site:a.target,to:who,guide:true});
 if(store(s)&&p){if(ok)say(e,"ここが"+place+"だよ。自分でも調べてみてね。",p);else notifyPlayer(p,s.id,"案内終了："+reason)}
 due.set(s.id,system.currentTick+100);log(s.id+" guide "+(ok?"arrived":"ended")+" "+a.target)
}
function startGuideSpeech(e,s,g,player){
 if(g.started)return true;
 g.started=true;record(s,"guide_started","安全な案内経路を確認して出発",time(),{site:s.action.target,to:g.who,actionId:s.action.id});
 if(!store(s))return false;
 say(e,GUIDE_PLACES[s.action.target].label+"へ行こう。ついてきてね。",player);log(s.id+" guide started "+s.action.target);return true
}

function expeditionControl(text){
 const m=String(text??"").trim().replace(/[。！!？?]+$/,"");
 if(["同行をやめる","同行中止","冒険をやめる","解散","帰って"].includes(m))return "cancel";
 if(["同行を待って","同行待機"].includes(m))return "pause";
 if(["同行再開","同行を続ける"].includes(m))return "resume";return null
}
function finishExpedition(e,s,ok,reason,actors){
 const a=s.action,exp=a?.expedition;if(!exp)return;const p=actors.get(a.recipient),site=GUIDE_PLACES[a.target]?.label??"散策先";
 guides.delete(s.id);trips.delete(s.id);routeJobs.delete(s.id);stopMotion(e);sessions.release(s.id);
 s.inbox=s.inbox.filter(m=>!a.replyIds?.includes(m.id));
 const done=ok&&exp.reached&&exp.phase==="return";
 rememberGuide(s,a,done,reason,time());
 endAction(s,done,done?site+"を一緒に訪れ、出発地点へ戻った":reason,time(),{site:a.target,to:a.recipient,expedition:true,reached:exp.reached,returned:ok});
 if(store(s)&&p)notifyPlayer(p,s.id,done?"一緒に散策できて良かった。また誘ってね。":(ok?"元の場所へ戻りました。":"同行を終了："+reason));
 due.set(s.id,system.currentTick+100);log(s.id+" expedition "+(done?"complete":"ended")+" "+reason)
}
function returnExpedition(e,s,g,reason,actors){
 const a=s.action,exp=a.expedition;if(exp.phase==="return")return;
 exp.phase="return";exp.reason=reason.slice(0,100);g.job=null;g.route=null;g.waitSince=null;g.paused=false;g.failures=0;g.moveAt=system.currentTick;g.returnAt=system.currentTick;
 stopMotion(e);record(s,"expedition_returning",reason,time(),{to:a.recipient,site:a.target,actionId:a.id});
 if(!store(s))return;const p=actors.get(g.who);if(p)notifyPlayer(p,s.id,"元の場所に戻るね。"+reason);
}
function followMotion(e,g,target,talk,actors,id){
 const d=dim(),now=system.currentTick,allow=p=>guideArea(g.side,p)&&!dangerAt(p)&&residentRouteFree(p,id,actors);
 if(!g.route||!g.dest||distance(g.dest,target)>1.9){
  if(lastRouteTick===now){stopMotion(e);return "planning"}lastRouteTick=now;
  if(!g.job||distance(g.job.dest,target)>1.4||distance(g.job.from,e.location)>.6){const from={...e.location};g.job={from,dest:{...target},gen:planWalkSteps(d,from,target,{talk,nodesPerSlice:16,maxNodes:480,allow})}}
  const r=g.job.gen.next();if(!r.done){stopMotion(e);return "planning"}g.job=null;
  if(!r.value?.length||r.value.some(p=>!allow(p))||routeCrossesDanger(e.location,r.value,dangerAt)){stopMotion(e);return "blocked"}
  g.route=r.value;g.dest={...target};g.moveAt=now;g.moveFrom={...e.location};
 }
 while(g.route.length&&horizontal(e.location,g.route[0])<.12&&Math.abs(e.location.y-g.route[0].y)<.30)g.route.shift();
 if(!g.route.length){g.route=null;stopMotion(e);return "arrived"}
 if(!allow(g.route[0])||routeCrossesDanger(e.location,[g.route[0]],dangerAt)){g.route=null;stopMotion(e);return "blocked"}
 if(now-(g.moveAt??now)>=60){if(distance(g.moveFrom,e.location)<.18){g.route=null;stopMotion(e);return "blocked"}g.moveAt=now;g.moveFrom={...e.location}}
 const m=residentMotion(e,d,g.route[0],actors,id);if(!m.ok){g.route=null;stopMotion(e);return "blocked"}return "moving"
}
function tickExpedition(e,s,actors){
 const a=s.action,exp=a.expedition;let g=guides.get(s.id);
 if(!validExpedition(exp)){finishExpedition(e,s,false,"同行記録の確認待ち",actors);return}
 if(!g||g.id!==a.id){
  // A restart ends follow authority, not the resident's obligation to return.
  g={id:a.id,who:a.recipient,actorId:null,side:exp.side,expedition:true,waitSince:null,paused:false,failures:0,returnAt:system.currentTick};guides.set(s.id,g);
  returnExpedition(e,s,g,"再起動で同行を中断",actors)
 }
 const p=actors.get(g.who),player=p&&p.id===g.actorId&&p.dimension.id===e.dimension.id&&p.getComponent("minecraft:health")?.currentValue>0?p:null;
 const dest=guideDestination(dim(),LAYOUT.sites,a.target,g.side,dangerAt);
 const now=system.currentTick,step=expeditionStep({a:exp,npc:e.location,player:player?.location,dest,tick:now,waitSince:g.waitSince,paused:g.paused,visible:!!player&&canSee(dim(),e.location,player.location),danger:dangerAt,tired:!expeditionWilling(s,{tod:world.getTimeOfDay()})||time()-a.startedAt>2400});
 if(step.kind==="stop"){finishExpedition(e,s,false,step.reason,actors);return}
 if(step.kind==="returned"){finishExpedition(e,s,true,exp.reason||"帰還",actors);return}
 if(step.kind==="reached"){exp.reached=true;record(s,"expedition_reached",GUIDE_PLACES[a.target].label+"を一緒に訪れた",time(),{to:a.recipient,site:a.target,actionId:a.id});returnExpedition(e,s,g,"目的地に着いた",actors);return}
 if(step.kind==="return"&&exp.phase==="follow"){returnExpedition(e,s,g,step.reason,actors);return}
 if(step.kind==="wait"||step.kind==="stay"){
  stopMotion(e);if(player)faceToward(e,player.location);g.route=null;g.job=null;
  if(step.kind==="wait"){if(g.waitSince===null&&player)notifyPlayer(player,s.id,"少し離れたね。ここで待つよ。");g.waitSince=step.since}else g.waitSince=null;
  return
 }
 if(exp.phase==="return"&&now-(g.returnAt??now)>1600){finishExpedition(e,s,false,"帰還経路を確保できないため中断",actors);return}
 g.waitSince=null;
 const status=followMotion(e,g,exp.phase==="return"?exp.origin:player.location,exp.phase==="follow",actors,s.id);
 if(status==="blocked"){g.failures=(g.failures??0)+1;if(g.failures>=4){if(exp.phase==="follow")returnExpedition(e,s,g,"安全な同行経路が見つからない",actors);else finishExpedition(e,s,false,"帰還経路が見つからない",actors)}}
 else if(status==="moving")g.failures=0;
 if(player&&!hasBattleDisplay(player))try{readableActionBar(player,PROFILE_BY_ID[s.id].name+"：同行中 / 同行中止")}catch{}
}
function tickGuide(e,s,actors){
 const a=s.action;if(a.expedition){tickExpedition(e,s,actors);return}const g=guides.get(s.id);
 if(!g||g.id!==a.id){finishGuide(e,s,false,"再起動または中断により案内を終了しました",actors);return}
 const player=actors.get(g.who),dest=destination(s,actors);
 if(!player||player.id!==g.actorId||player.dimension.id!==e.dimension.id){finishGuide(e,s,false,"同行者がいなくなりました",actors);return}
 if(time()-a.startedAt>4200){finishGuide(e,s,false,"案内の時間切れ",actors);return}
 if(!dest){finishGuide(e,s,false,"目的地が現在利用できません",actors);return}
 const visible=canSee(dim(),e.location,player.location);
 const d=escortDecision({npc:e.location,player:player.location,destination:dest,tick:system.currentTick,waitSince:g.waitSince,paused:g.paused,visible,side:g.side,dangerAt});
 if(d.kind==="cancel"){finishGuide(e,s,false,d.reason,actors);return}
 if(d.kind==="arrived"){finishGuide(e,s,true,"",actors);return}
 if(d.kind==="wait"){
  g.waitSince=d.since;stopMotion(e);faceToward(e,player.location);
  const trip=trips.get(s.id);if(trip){trip.last=Date.now();trip.at={...e.location};trip.blocked=0}
  if(!g.lastWaitMessage){g.lastWaitMessage=true;say(e,"ここで待っているね。",player)}
  try{if(!hasBattleDisplay(player))readableActionBar(player,PROFILE_BY_ID[s.id].name+"：待機中 / 案内を中止")}catch{}
  return
 }
 if(g.waitSince!==null){g.waitSince=null;g.lastWaitMessage=false;if(g.started)say(e,"じゃあ、続けよう。",player)}
 try{if(!hasBattleDisplay(player))readableActionBar(player,PROFILE_BY_ID[s.id].name+"： "+(g.started?"案内中":"経路確認中")+" / "+GUIDE_PLACES[a.target].label)}catch{}
 act(e,s,actors)
}
function controlGuide(p,command,expectedId=null){
 const active=guideByPlayer(playerKey(p));if(!active||active.g.actorId!==p.id||(expectedId&&active.g.id!==expectedId))return false;
 const actors=actorMap(),s=state(active.id),e=actors.get(active.id);
 if(!s||s.action?.kind!=="guide")return false;
 if(!e){finishGuide(null,s,false,"案内する住民が読み込まれていません",actors);return true}
 if(s.action.expedition&&command==="cancel"){returnExpedition(e,s,active.g,"旅人から解散を申し出た",actors);return true}
 if(s.action.expedition?.phase==="return"){notifyPlayer(p,active.id,"すでに元の場所に戻っています");return true}
 if(command==="cancel"){finishGuide(e,s,false,"同行者が中止しました",actors);return true}
 if(command==="pause"){active.g.paused=true;active.g.waitSince??=system.currentTick;stopMotion(e);notifyPlayer(p,active.id,"待機します。再開は「案内を再開」");return true}
 active.g.paused=false;notifyPlayer(p,active.id,"近くに来たら案内を再開します");return true
}
function act(e,s,actors){
 const a=s.action;if(!a||["sleeping","sleeping_pending","waking_pending"].includes(a.phase))return;const id=s.id;if(a.kind==="sleep"&&!isNight(world.getTimeOfDay())){cancelAtDawn(e,s);return}advanceActionClock(a);
 if(a.phase==="waiting"){if(a.phaseTicks>=100)complete(s,e,"待機を終えた");return}
 if(a.activeTicks>4200){log("action timeout "+JSON.stringify({npc:id,kind:a.kind,site:isSpeech(a)?null:a.target,phase:a.phase,routePending:routeJobs.has(id),replans:a.replans??0}));fail(s,e,"移動または作業が時間内に完了しなかった");return}
 if(a.phase==="acting"){
   // This phase is persisted before externally observable speech; if it survived an interruption, do not replay.
   if(["reply","approach_talk","offer_letter"].includes(a.kind)){fail(s,e,"会話の配達結果が未確認のため再送しない");return}
   if(a.kind==="inspect"&&DUTIES[a.target]?.development){
   if(a.phaseTicks<100||a.phaseTicks%16>=4)return;
   const result=performDevelopment(a.target,e,a.id,time());
   if(result.status==="complete"){complete(s,e,DUTIES[a.target].label+"（現場の変化を確認）",{site:a.target,stage:result.stage});return}
   if(a.phaseTicks>600){fail(s,e,"資材や施工場所の確認ができない");return}
   return;
  }
  if(a.kind==="inspect"&&DUTIES[a.target]?.economy){
   if(a.phaseTicks<80||a.phaseTicks%20>=4)return;
   const result=performEconomy(a.target,e,a.id,time(),s);
   if(result.status==="complete"){settleEconomyMeals(s);complete(s,e,DUTIES[a.target].label+"（共同炊事場の台帳と実体を確認）",{site:a.target});return}
   if(a.phaseTicks>240)fail(s,e,"食料や現場の確認待ち");return;
  }
  if(a.kind==="inspect"&&DUTIES[a.target]?.machine){
   if((a.phaseTicks)%20>=4)return;
   const result=operateResidentMachine(a.target,e,a.id,time());
   if(result.status==="complete"){complete(s,e,DUTIES[a.target].label+"を完了した（実動作確認）",{site:a.target,cycle:result.cycle});return}
   if(result.status==="interrupted"){fail(s,e,"設備の占有が続いたため作業を中断した");return}
    if(result.status==="running"){return}
   if(a.phaseTicks>240){fail(s,e,"保守設備が利用できない");return}
   return;
  }
  if(a.kind==="work"&&a.phaseTicks>=160){const valid=distance(e.location,anchors[id].work)<1.8&&clearAt(dim(),anchors[id].work);if(finishWork(s,PROFILE_BY_ID[id],time(),valid&&!(PROFILE_BY_ID[id].product==="meal"&&economyManaged(id)))){store(s);markDue(id)}else fail(s,e,"材料または現場の確認失敗");return}
   if(a.kind==="restock"&&a.phaseTicks>=60){const dest=resolveSite(dim(),LAYOUT.sites,a.target,{dangerAt});if(finishRestock(s,time(),!!dest&&distance(e.location,dest)<1.8&&a.target===RESUPPLY_SITES[id])){store(s);markDue(id)}else fail(s,e,"資材の調達先が確認できない");return}
   if(a.kind==="work"&&clearAt(dim(),anchors[id].work))emitWorkParticles(id,e,s,anchors[id].work,time(),()=>world.getAllPlayers());
   if(a.kind==="eat"&&a.phaseTicks>=40){if(finishEating(s,time(),distance(e.location,anchors[id].home)<1.8)){store(s);markDue(id)}else fail(s,e,"食事の確認失敗");return}
   return;
 }
 const priorFailure=routeFailures.get(id+":"+a.kind+":"+(a.target??""));
 if(!isSpeech(a)&&priorFailure&&system.currentTick<priorFailure.until){endAction(s,false,"経路再試行待ち",time());store(s);due.set(id,Math.min(priorFailure.until,system.currentTick+200));return}
 const anchor=returnAnchor(s);if(anchor&&!a.crossing&&!a.crossed&&!passageTarget(s,e)){const cross=beginCrossing(e.location,anchor);if(cross){a.crossing=cross;store(s);trips.delete(id);routeJobs.delete(id);log(id+" ridge crossing "+cross.dir)}}
 const priorTrip=trips.get(id),cachedDest=!passageTarget(s,e)&&!a.crossing&&!isSpeech(a)&&priorTrip?.action===a.id&&system.currentTick-(priorTrip.verifiedAt??-100)<20?priorTrip.dest:null;
 const dest=cachedDest??destination(s,actors);if(priorTrip&&!cachedDest&&dest)priorTrip.verifiedAt=system.currentTick;if(!dest){fail(s,e,"目的地が現在利用できない");return}
 const pass=passageTarget(s,e),talk=["approach_talk","reply","offer_letter"].includes(a.kind),d=distance(e.location,dest),threshold=pass||a.crossing||DUTIES[a.target]?.economy ? .28 : talk?(sessions.get(id)?.human&&a.kind==="reply"?chatRange:3.2):0.65;
 if(a.kind==="guide"&&d<=ARRIVAL_NPC){stopMotion(e);return}
 if(d<=threshold&&(!talk||canSee(dim(),e.location,dest))&&(!DUTIES[a.target]?.economy||bodyClear(dim(),e.location))){
  if(cachedDest&&!destination(s,actors)){fail(s,e,"目的地が現在利用できない");return}
  stopMotion(e);trips.delete(id);routeJobs.delete(id);
  if(pass&&pass.inbound&&pass.idx>0){a.passageIn=pass.idx-1;store(s);return}
  if(pass&&!pass.inbound){if(pass.idx<drainPath.length-1)a.passageOut=pass.idx+1;else delete a.passageOut;store(s);return}
   if(a.crossing){const next=advanceCrossing(a.crossing);if(next)a.crossing=next;else {delete a.crossing;a.crossed=true;log(id+" ridge crossing completed")}a.replans=0;store(s);return}
  if(talk){deliver(e,s,actors.get(a.target),actors);return}
  if(a.kind==="sleep"){trySleep(e,s);return}
  if(a.kind==="work"||a.kind==="eat"||a.kind==="restock"){setPhase(s,"acting",time());store(s);return}
  if(a.kind==="inspect"&&(DUTIES[a.target]?.machine||DUTIES[a.target]?.development||DUTIES[a.target]?.economy)){setPhase(s,"acting",time());store(s);return}
   if(a.kind==="inspect"&&a.target==="civicDrain"){if(!civicSite(id,a.target,time(),{available:false})){fail(s,e,"水路の点検場所が確認できない");return}
    if(!s.knownSites.includes(a.target))s.knownSites.push(a.target);complete(s,e,"地下水路の点検室に到着し、現地を確認した",{site:a.target});log("civic drain inspected "+id);return}
   if(a.kind==="inspect"){if(!s.knownSites.includes(a.target))s.knownSites.push(a.target);complete(s,e,"現地 "+a.target+" に到達し、周囲を確認した",{site:a.target});return}
  complete(s,e,"目的地 "+a.target+" に到着",{site:a.target});return
 }
 let trip=trips.get(id);
 if(!trip||distance(trip.dest,dest)>(pass ? .2 : 2)||trip.action!==a.id){
  // One expensive path search per four-tick scheduling cycle. Others keep their existing paths.
  if(lastRouteTick===system.currentTick){stopMotion(e);return}
  lastRouteTick=system.currentTick;
  let job=routeJobs.get(id);
  if(!job||job.action!==a.id||distance(job.dest,dest)>1.2||distance(job.from,e.location)>.5){
   const from={...e.location};job={action:a.id,from,dest:{...dest},gen:planWalkSteps(dim(),from,dest,{talk,nodesPerSlice:16,maxNodes:Math.min(1200,480+Math.ceil(horizontal(from,dest)/10)*100),allow:p=>!dangerAt(p)&&residentRouteFree(p,id,actors)&&(a.kind!=="guide"||guideArea(guides.get(id)?.side,p))})};routeJobs.set(id,job)
  }
  const result=timed("routeSlice",()=>job.gen.next());
  if(!result.done){stopMotion(e);return}
  routeJobs.delete(id);const route=result.value;
  if(!route?.length||routeCrossesDanger(e.location,route,dangerAt)||(a.kind==="guide"&&route.some(p=>!guideArea(guides.get(id)?.side,p)))){fail(s,e,"安全な経路が見つからない");return}
  trip={action:a.id,route,dest:{...dest},last:Date.now(),at:{...e.location},blocked:0,verifiedAt:system.currentTick};trips.set(id,trip)
  if(a.kind==="guide"&&!startGuideSpeech(e,s,guides.get(id),actors.get(a.recipient))){stopMotion(e);return}
 }
 while(trip.route.length&&horizontal(e.location,trip.route[0])<.12&&Math.abs(e.location.y-trip.route[0].y)<.30)trip.route.shift();
 if(!trip.route.length){trips.delete(id);return}
 if(Date.now()-trip.last>2000){if(distance(e.location,trip.at)<.12)trip.blocked++;else trip.blocked=0;trip.last=Date.now();trip.at={...e.location};if(trip.blocked>=3){trips.delete(id);if((a.replans??0)>=2)fail(s,e,"経路を再探索しても立ち往生した");else {a.replans=(a.replans??0)+1;store(s)};return}}
 const move=residentMotion(e,dim(),trip.route[0],actors,id);if(!move.ok){stopMotion(e);trip.blocked++;if(trip.blocked>=8){trips.delete(id);if((a.replans??0)>=2){log("motion blocked "+JSON.stringify({npc:id,from:e.location,waypoint:trip.route[0],dest:trip.dest}));fail(s,e,move.reason)}else {a.replans=(a.replans??0)+1;store(s)}}}
}
function directGuide(player,id,site,text){
 const actors=actorMap(),e=actors.get(id),s=state(id),key=playerKey(player);
 if(!e||!s||sleeping(s)||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>chatRange||!canSee(dim(),e.location,player.location)){notifyPlayer(player,id,"案内する住民の近くで選び直してください");return false}
 if(guideByPlayer(key)||s.action?.kind==="guide"){notifyPlayer(player,id,"すでに案内中です");return false}
 const v=viewFor(id,e,actors,{dynamic:false});
 if(!v.guideSites[site]||!guideDestination(dim(),LAYOUT.sites,site,sideAt(e.location),dangerAt)){notifyPlayer(player,id,"その場所には今は安全に案内できません");return false}
 const held=sessions.get(id),busy=pending.get(id);
 if(held?.human&&partnerOf(held,id)!==key){notifyPlayer(player,id,"今は別の旅人と会話しています");return false}
 if(busy?.replyToId&&busy.replyTarget!==key){notifyPlayer(player,id,"今は別の会話に応答しています");return false}
 const lease=beginLease(id,key,{replace:true});if(!lease||!pauseForSpeech(id,e,s,key)){notifyPlayer(player,id,"今は案内できません");return false}
 pending.delete(id);const mid=SESSION+"-msg-"+(++seq);
 if(!receiveMessage(s,{id:mid,from:key,fromName:player.name,text:clean(text,240)},time())||!store(s))return false;
 const req={id:SESSION+"-guide-"+(++seq),revision:s.revision,expires:Date.now()+3000,replyToId:mid,replyTarget:key,replyIds:s.inbox.filter(m=>m.from===key).map(m=>m.id),guideSites:{[site]:v.guideSites[site]}};
 const result=beginDecision(s,req,{action:"guide",target:site,recipient:key,reason:"旅人が実在する目的地への案内を選んだ"},v,time());
 if(!result.ok){replyFailed(s,req,"案内を開始できません",actors);return false}
 focusPlayer(player,id);trips.delete(id);routeJobs.delete(id);activateGuide(e,s,actors);return guides.has(id)
}
async function pickGuideSite(player,id){
 const a=actorMap(),e=a.get(id);if(!e||distance(e.location,player.location)>chatRange){notifyPlayer(player,id,"相手の近くで選んでください");return null}
 const v=viewFor(id,e,a,{dynamic:false}),sites=Object.entries(v.guideSites).sort((x,y)=>distance(e.location,x[1].position)-distance(e.location,y[1].position));
 if(!sites.length){notifyPlayer(player,id,"安全に案内できる場所は今ありません");return null}
 const form=new ReadableForm(ActionFormData).title("行き先を選ぶ").body("一緒に歩いて案内します。行き先を選んでください。");
 for(const [_,site] of sites)form.button(site.label);
 await new Promise(resolve=>system.runTimeout(resolve,2));
 const res=await form.show(player);return !res.canceled&&Number.isInteger(res.selection)&&sites[res.selection]?sites[res.selection][0]:null
}
function offerGuideMenu(player,id){
 const key=playerKey(player);if(openForms.has(key)){notifyPlayer(player,id,"会話メニューから行き先を選んでください");return}
 openForms.add(key);system.runTimeout(()=>{pickGuideSite(player,id).then(site=>{if(site)system.run(()=>directGuide(player,id,site,GUIDE_PLACES[site].label+"へ案内して"))}).catch(()=>notifyPlayer(player,id,"行き先メニューを開けませんでした")).finally(()=>openForms.delete(key))},4)
}

function acceptPlayerSpeech(player,id,msg){
 const actors=actorMap(),e=actors.get(id),s=state(id),key=playerKey(player);
 if(!e||!s||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>chatRange||!canSee(dim(),e.location,player.location)){notifyPlayer(player,id,"相手の近くで話しかけてください");return}
 if(s.action?.kind==="guide"){const g=guides.get(id);if(s.action.recipient!==key||g?.actorId!==player.id){notifyPlayer(player,id,"今は別の旅人を案内しています");return}const cmd=expeditionControl(msg)||guideControl(msg,{allowShort:true});if(cmd){controlGuide(player,cmd);return}notifyPlayer(player,id,GUIDE_PLACES[s.action.target].label+"へ案内中だよ。到着したらゆっくり話そう。");return}
 if(propertyMatches(e,NS+"lying",true)||s.action?.phase==="sleeping"){notifyPlayer(player,id,"眠っています");return}
 if(system.currentTick<(playerThrottle.get(key)||0)){notifyPlayer(player,id,"少し間を空けてください");return}
 const wantsExpedition=expeditionIntent(msg);
 if(wantsExpedition){const v=viewFor(id,e,actors,{dynamic:false});if(guideByPlayer(key)||!expeditionWilling(s,{tod:v.tod,cargo:carriedMaterial(id)||economyCargo(id),working:!!(s.action?.phase==="acting"&&["work","inspect","restock","eat"].includes(s.action.kind))})||!expeditionSite(v.guideSites,e.location)){notifyPlayer(player,id,"今は同行できません。仕事・体調・時間や安全な散策先を確かめてね。");return}}
 const guideIntent=!wantsExpedition&&guideRequestIntent(msg),acceptOffer=/^(?:はい|うん|お願い(?:します)?|ぜひ|いいよ|頼む)[。！!、\s]*$/.test(String(msg).trim());
 if(guideIntent||acceptOffer){const guideView=viewFor(id,e,actors,{dynamic:false}),offer=[...s.history].reverse().find(h=>h.kind==="action_complete"&&h.to===key&&h.action==="reply")?.text??"",explicit=explicitGuideRequest(msg,guideView.guideSites,key,offer);
  if(explicit){playerThrottle.set(key,system.currentTick+20);directGuide(player,id,explicit.site,msg);return}
  if(guideIntent){offerGuideMenu(player,id);return}
 }
 if(Date.now()<brainBackoff){notifyPlayer(player,id,brainReason||"会話AIが一時停止中");return}
 playerThrottle.set(key,system.currentTick+20);focusPlayer(player,id);
 if(!receiveMessage(s,{id:SESSION+"-msg-"+(++seq),from:key,fromName:player.name,text:clean(msg,240)},time())||!store(s))return;
 // A direct player request supersedes an uncommitted autonomous plan; a pending player reply remains targeted.
 if(pending.has(id)&&!pending.get(id).replyToId)pending.delete(id);
 markDue(id);sendReadable(player, "§7あなた → "+residentName(e)+"： "+clean(msg,240)+"§r");
 try{if(!hasBattleDisplay(player))readableActionBar(player,residentName(e)+" が考えています…")}catch{}
 const active=sessions.get(id),req=pending.get(id);
 if(!active||!active.human||partnerOf(active,id)===key||(!req?.replyToId&&s.action?.kind!=="reply")){
  const session=beginLease(id,key,{replace:true});
  if(session){pauseForSpeech(id,e,s,key);faceToward(e,player.location)}
 }
 queueDecision(id,e,s,actors)
}
// One concise initial orientation per join; no reward or progression mutation.
try{world.afterEvents.playerSpawn.subscribe(ev=>{const p=ev.player;if(!ev.initialSpawn){system.run(()=>recoverIntro(p));return}system.runTimeout(()=>{try{if(!world.getDynamicProperty(INIT)||!world.getAllPlayers().some(q=>q.id===p.id))return;if(!applyPersonalReset(p))return;giveStarterToPlayer(p);migrateDrainDiscovery(world,p);if(beginIntro(p))return;const g=currentJourney(world,p);sendReadable(p,'【メモリア】'+(g.id==='label'?'この世界では、人や土地の記憶が消え始めている。原因を探そう。 ':'')+'次の目的：'+g.title+'。詳細は旅の手帳。')}catch{}},50)})}catch{}
configureTitleObserver(dropMinimapOwnership);
const fieldBag=installFieldBag({openForms,blocked:p=>introActive(p)||hasBattleDisplay(p)});
const travelerMap=installTravelerMap({openForms,blocked:introActive,minimap:{enabled:minimapEnabled,set:setMinimapEnabled}});
installMinimap({snapshot:travelerMapSnapshot,blocked:p=>introActive(p)||hasBattleDisplay(p)||openForms.has('player:'+p.name)});
const menu=installSystemMenu({world,system,ActionFormData,ItemStack,openForms,civicWorkSummary:()=>civicWorkSummary()+developmentSummary()+economySummary(),fieldSummary,regionSummary:p=>(p.location.y< -12?oceanSummary(p)+eastSummary(p)+sluiceSummary(p):regionSummary(p)+coastSummary(p)+oceanSummary(p)+eastSummary(p)+sluiceSummary(p)+scenicSummary(p))+explorationSummary(p)+groundChapterSummary(p)+eastwayLifeSummary(p)+springLifeSummary(p)+kayeriLifeSummary(p)+mirrorLakeSummary(p)+windridgeLifeSummary(p)+springPumpSummary(p)+cartSummary(p)+archiveSummary(p)+basinSummary(p)+annexSummary(p)+erasureSummary(p)+familySummary(p)+towaWaterworkSummary(p)+oldSettlementSummary(p)+inquirySummary(p)+rareSummary(p)+mineSummary(p)+campSummary(p)+cisternSummary(p),trialSummary,journey:p=>({...currentJourney(world,p),text:journeyText(world,p),detailText:journeyText(world,p,1),coordinateText:journeyText(world,p,2)}),clockSummary,musicSummary,shopBalance,log:m=>log(m),guideStatus:p=>{
 const a=guideByPlayer(playerKey(p)),s=a&&state(a.id);return a&&a.g.actorId===p.id&&s?.action?.kind==="guide"?{id:a.g.id,npc:PROFILE_BY_ID[a.id].name,expedition:!!s.action.expedition,returning:s.action.expedition?.phase==="return",place:(s.action.expedition?"同行："+(s.action.expedition.phase==="return"?"帰還中":GUIDE_PLACES[s.action.target].label):GUIDE_PLACES[s.action.target].label),waiting:a.g.waitSince!==null}:null
},dispatch:(p,m)=>{
 if(m==='導入を見る'){replayIntro(p);return}
 if(m==="生物調査"){eastObserveNearest(p);return}
 if(musicCommand(p,m))return;
 const c=/^案内操作:([A-Za-z0-9_-]+):(pause|resume|cancel)$/.exec(m);
 if(c){if(!controlGuide(p,c[2],c[1]))sendReadable(p,"案内はすでに終了しました。");return}
 if(storyChatCommand(m)==='journal'){sendReadable(p,journeyText(world,p));return}
 if(storyChatCommand(m))handleStoryChat(world,p,m);
 else if(summonChatCommand(m))handleSummonChat(world,p,m);
 else if(interiorChatCommand(m))handleInteriorChat(world,p,m);
 else if(machineChatCommand(m))handleMachineChat(p,m);
 else if(treasureChatCommand(m))handleTreasureChat(world,p,m);
 else if(combatChatCommand(m)&&!trialCombatRequest(p))handleCombatChat(world,p,m)
}});
configureTradeEntrance(p=>menu.requestTrade(p));
try{
 world.beforeEvents.chatSend.subscribe(ev=>{
  const p=ev.sender;if(!world.getDynamicProperty(INIT)||!p||!ev.message||ev.message.startsWith("/"))return;
  if(ev.message.trim()==='導入を見る'){ev.cancel=true;system.run(()=>replayIntro(p));return}
  if(introActive(p)&&['導入スキップ','スキップ'].includes(ev.message.trim())){ev.cancel=true;system.run(()=>skipIntro(p));return}
  const cmd=expeditionControl(ev.message)||guideControl(ev.message);if(cmd&&guideByPlayer(playerKey(p))){ev.cancel=true;system.run(()=>controlGuide(p,cmd));return}
  if(ev.message==="生物調査"){ev.cancel=true;system.run(()=>eastObserveNearest(p));return}
  if(/^音楽:(0|30|60|100)$/.test(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>musicCommand(p,m));return}
  if(menuChatCommand(ev.message)){ev.cancel=true;system.run(()=>menu.request(p));return}
  if(combatChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>{if(!trialCombatRequest(p))handleCombatChat(world,p,m)});return}
  if(interiorChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>handleInteriorChat(world,p,m));return}
  if(storyChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>storyChatCommand(m)==='journal'?sendReadable(p,journeyText(world,p)):handleStoryChat(world,p,m));return}
  if(summonChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>handleSummonChat(world,p,m));return}
  if(machineChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>handleMachineChat(p,m));return}
  if(treasureChatCommand(ev.message)){ev.cancel=true;const m=ev.message;system.run(()=>handleTreasureChat(world,p,m));return}
  const actors=actorMap(),key=playerKey(p),near=[];
  for(const [id,e] of actors){if(!PROFILE_BY_ID[id]||e.dimension.id!==p.dimension.id||distance(e.location,p.location)>chatRange||!canSee(dim(),p.location,e.location))continue;near.push({id,name:PROFILE_BY_ID[id].name,distance:distance(e.location,p.location)})}
  const f=focus.get(key),people=[...actors].some(([id,e])=>id.startsWith("player:")&&id!==key&&e.dimension.id===p.dimension.id);
  const route=selectChatTarget(ev.message,near,f&&f.until>=system.currentTick?f.id:null,people);
  if(!route){const explicit=PROFILES.find(x=>[x.name+":",x.name+"：","@"+x.name+" ","＠"+x.name+" "].some(prefix=>ev.message.trim().startsWith(prefix)));if(explicit){ev.cancel=true;system.run(()=>notifyPlayer(p,explicit.id,"相手の近くで話しかけてください"))};return}
  ev.cancel=true;system.run(()=>{if(route.text==="話題"||route.text==="話題を選ぶ"){onPlayerInput(p,actorMap().get(route.id),route.id);return}if(["物語","手がかり"].includes(route.text)){handleStoryChat(world,p,"物語:"+PROFILE_BY_ID[route.id].name);return}acceptPlayerSpeech(p,route.id,route.text)})
 });log("native chat route registered")
}catch(err){log("native chat route unavailable: "+err)}
const foodHintDue=new Map();
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;const actors=actorMap();
 for(const [key,p] of actors){if(!key.startsWith("player:"))continue;if(introActive(p)||hasBattleDisplay(p))continue;observeNoviceCompanion(world,p);const food=hungerSnapshot(p);if(food&&food.value<=6&&(foodHintDue.get(key)??0)<=system.currentTick){foodHintDue.set(key,system.currentTick+1800);try{sendReadable(p,"おなかがすいています。"+FOOD_GUIDE)}catch{}}if(guideByPlayer(key))continue;const f=focus.get(key);if(f&&f.until>=system.currentTick&&actors.has(f.id))continue;
  const nearby=[...actors].filter(([id,e])=>PROFILE_BY_ID[id]&&p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=chatRange&&canSee(dim(),p.location,e.location)).sort((a,b)=>distance(p.location,a[1].location)-distance(p.location,b[1].location));
  const storyHint=(openingPhase(world,p)==='label'?stationCue(p):null)||quickBenchCue(p)||noviceGuideCue(world,p)||openingCue(world,p)||coastApproachCue(p)||guardianRewardCue(p)||oldSettlementCue(p)||valleyWindCue(p)||towaWaterworkCue(p)||tutorialCue(p)||trialCue(p)||sluiceCue(p)||eastCue(p)||cisternCue(p)||springPumpCue(p)||cartCue(p)||campCue(p)||mirrorLakeCue(p)||orchardCue(p)||clawVeinCue(p)||mineCue(p)||workshopCue(p)||erasureCue(p)||inquiryCue(p)||familyCue(p)||annexCue(p)||basinCue(p)||archiveCue(p)||northwoodPlantCue(p)||oceanCue(p)||coastCue(p)||relayCue(p)||regionCue(p)||drainCue(world,p)||interiorTapHint(world,p)||surveyCue(world,p)||summonNearbyHint(world,p)||developmentCue(p)||fieldCue(p)||storyNearbyHint(world,p);if(storyHint){try{readableActionBar(p,storyHint)}catch{};continue}
  const next=journeyCue(world,p);if(next){try{readableActionBar(p,next)}catch{};continue}
  if(nearby.length){try{readableActionBar(p,"近くの住民："+nearby.slice(0,3).map(([id])=>PROFILE_BY_ID[id].name).join("・")+" | チャットで会話・手帳で冒険")}catch{}}
 }for(const key of foodHintDue.keys())if(!actors.has(key))foodHintDue.delete(key);for(const key of focus.keys())if(!actors.has(key)||focus.get(key).until<system.currentTick){focus.delete(key);playerThrottle.delete(key)}
  for(const key of lastOpeningTap.keys())if(!actors.has(key))lastOpeningTap.delete(key);
},40);
function onPlayerInput(player,entity,id,source="interact"){
 const key=playerKey(player),s=state(id);
 if(!s||!entity||openForms.has(key)||player.dimension.id!==entity.dimension.id||distance(player.location,entity.location)>chatRange||!canSee(dim(),entity.location,player.location))return;
 if(s.action?.kind==="guide"){
  const g=guides.get(id);if(s.action.recipient!==key||g?.actorId!==player.id){notifyPlayer(player,id,"今は別の旅人と行動中です。");return}
  openForms.add(key);const ops=["pause","resume","cancel"],form=new ReadableForm(ActionFormData).title(PROFILE_BY_ID[id].name+" と同行").body("相手に直接指示を伝えます。"+(g.waitSince!==null?"\n現在は待機中。":""));for(const label of ["ここで待って","再開して","解散する","閉じる"])form.button(label);
  form.show(player).then(r=>{if(!r.canceled&&ops[r.selection])system.run(()=>{const e=actorMap().get(id);if(e&&distance(player.location,e.location)<=chatRange&&canSee(dim(),e.location,player.location))controlGuide(player,ops[r.selection],g.id)})}).catch(()=>{}).finally(()=>openForms.delete(key));return
 }
 const objective=storyObjectiveFor(player,id);if(sleeping(s)||propertyMatches(entity,NS+"lying",true)){if(objective&&requestStoryWake(player,entity,s,id,objective))return;notifyPlayer(player,id,"眠っています");return}
 // An explicit delivery objective is the primary action of tapping Nagi.
 // The story service rechecks the actual awake nearby resident and stored physical inspection.
 if(objective){performStoryObjective(player,entity,id,objective);return}
 if(id==='yuno'&&oldSettlementCanReport(player)&&oldSettlementReport(player,entity))return;
 if(inquiryOption(player,id)&&player.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex)?.typeId===NS+"erased_trace"&&inquiryTalk(player,entity,id))return;
 if(id==="nagi"&&hasTrace(player,true)&&reportTrace(player,entity))return;
 const wasWorking=s.action?.kind==="work"&&s.action.phase==="acting",wasCommitted=!!(s.action?.phase==="acting"&&["work","inspect","restock","eat"].includes(s.action.kind))||!!(carriedMaterial(id)||economyCargo(id)),prior=sessions.get(id),req=pending.get(id);
 let menuLease=null;
 if(!prior||!prior.human||partnerOf(prior,id)===key||(!req?.replyToId&&s.action?.kind!=="reply")){
  menuLease=beginLease(id,key,{replace:true});if(menuLease)pauseForSpeech(id,entity,s,key)
 }
 openForms.add(key);
 const letter=optionsFor(key,id,time()),choices=conversationChoices(PROFILE_BY_ID[id],{working:wasWorking,letterOptions:letter.options});
 const novice=noviceGuideGoal(world,player);
 choices.unshift({label:"行き先を選んで案内を頼む",kind:"guide"},{label:"物語の手がかりを聞く",kind:"story"},{label:"調査結果を報告する",kind:"story_report"});
 if(!wasCommitted)choices.unshift({label:"近くを一緒に冒険に行こう",kind:"expedition"});
 const inquiry=inquiryOption(player,id);if(inquiry)choices.unshift({label:inquiry,kind:'family_inquiry'});
 if(id==="yuno"&&oldSettlementCanReport(player))choices.unshift({label:"古い家で見つけた作業日誌を見せる",kind:"old_settlement_report"});
 if(id==="nagi"&&towaWaterworkCanReport(player))choices.unshift({label:"地下水路で見つけた記録を見せる",kind:"towa_waterwork_report"});
  if(id==="nagi"&&hasTrace(player))choices.unshift({label:"名前の消えた札の写しを見せる",kind:"family_trace"});
 if(id==="mitsu")choices.unshift({label:"契約報酬を受け取る",kind:"summon_report"},{label:"召喚獣について",kind:"summon_help"});
 const opening=openingPhase(world,player);if(opening==='witness'||id==='nagi'&&opening==='label'){const i=choices.findIndex(c=>c.kind==='story');if(i>=0){const item=choices.splice(i,1)[0];choices.unshift({...item,label:'困っていることを聞く（手がかり）'})}}
 if(novice?.site&&sideAt(entity.location)==='west')choices.unshift({label:novice.phase==='capture'?'メテの草地へ案内して':novice.phase==='food'?'休憩できる場所へ案内して':'笛を作る作業台へ案内して',kind:'novice_guide',site:novice.site,phase:novice.phase});
 let selected=false;
 async function choose(){
  const menu=new ReadableForm(ActionFormData).title(PROFILE_BY_ID[id].name+" と話す").body("話題を選ぶと、会話AIがその内容に答えます。自由に話すこともできます。");
  for(const item of choices)menu.button(item.label);
  if(source==="tap")log("resident tap conversation form offered "+id);
  const res=await menu.show(player);if(res.canceled||!Number.isInteger(res.selection)||!choices[res.selection])return;
  const item=choices[res.selection];
  if(item.kind==="family_inquiry"){system.run(()=>{if(!inquiryTalk(player,actorMap().get(id),id))sendReadable(player,"本人と札の写し、調べた記録を確認しよう。")});return}
  if(item.kind==="old_settlement_report"){system.run(()=>{if(!oldSettlementReport(player,actorMap().get(id)))sendReadable(player,"ユノ本人の近くで日誌を見せよう。")});return}
  if(item.kind==="towa_waterwork_report"){system.run(()=>{if(!towaWaterworkReport(player,actorMap().get(id)))sendReadable(player,"ナギ本人の近くで、確認した記録を見せよう。")});return}
   if(item.kind==="family_trace"){system.run(()=>{if(!reportTrace(player,actorMap().get(id)))sendReadable(player,"写しと、近くにいるナギを確認しよう。")});return}
  if(item.kind==="summon_report"){system.run(()=>handleSummonChat(world,player,"召喚獣:報告"));return}
  if(item.kind==="summon_help"){system.run(()=>handleSummonChat(world,player,"召喚獣"));return}
  if(item.kind==="story"||item.kind==="story_report"){system.run(()=>handleStoryChat(world,player,item.kind==="story_report"?"物語:報告":"物語:"+PROFILE_BY_ID[id].name));return}
  if(item.kind==="letter"){
   selected=true;system.run(()=>{
    const e=actorMap().get(id),now=state(id);if(!e||!now||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>4||!canSee(dim(),e.location,player.location)){sendReadable(player,"相手が離れました。");return}
    const r=applyLetter({operation:item.operation,player:key,npc:id,revision:letter.revision},time());if(!r.ok){sendReadable(player,r.error);return}
    record(now,"letter",item.label,time(),{sourceId:r.event.id,actor:key});store(now);markDue(id);sendReadable(player,item.label+"：記録に残しました。");
   });return
  }
  if(item.kind==="novice_guide"){const live=noviceGuideGoal(world,player);if(live?.phase===item.phase&&live.site===item.site){selected=true;system.run(()=>directGuide(player,id,item.site,GUIDE_PLACES[item.site].label+"へ案内して"))}return}
  if(item.kind==="guide"){const site=await pickGuideSite(player,id);if(site){selected=true;system.run(()=>directGuide(player,id,site,GUIDE_PLACES[site].label+"へ案内して"))}return}
   if(item.kind==="expedition"){selected=true;system.run(()=>acceptPlayerSpeech(player,id,"一緒に探索しよう。近くの安全な場所へ、私が先に歩くよ。"));return}
   if(item.kind==="topic"){selected=true;system.run(()=>acceptPlayerSpeech(player,id,item.message));return}
  const form=new ReadableForm(ModalFormData).title(PROFILE_BY_ID[id].name+" と話す").textField("何を伝えますか？","会話、相談、質問など",{defaultValue:""});
  const input=await form.show(player);if(input.canceled)return;const msg=clean(input.formValues?.[0],240);if(!msg)return;
  selected=true;system.run(()=>acceptPlayerSpeech(player,id,msg))
 }
 choose().catch(err=>log("conversation form failed: "+err)).finally(()=>{
  openForms.delete(key);
  if(!selected&&menuLease&&menuLease!==prior&&!menuLease.turns&&sessions.get(id)===menuLease&&!pending.has(id))system.run(()=>clearLease(sessions.release(id),"menu-cancelled"))
 })
}
try{system.beforeEvents.startup.subscribe(ev=>{ev.blockComponentRegistry.registerCustomComponent("lanternmap:cache_open",{onPlayerInteract:event=>{if(world.getDynamicProperty(INIT)&&event.player&&(finalBlock(event.block)||hollowRelayBlock(event.block)||hollowStoryBlock(event.block)||kayeriBlock(event.block)||coastApproachBlock(event.block)||guardianRewardBlock(event.block)||oldSettlementBlock(event.block)||valleyWindBlock(event.block)||springDispatchBlock(event.block)||springPumpBlock(event.block)||cartBlock(event.block)||campBlock(event.block)||treasureBlock(event.block)))takeOpeningTap(event.player,event.block.location)}})})}catch(err){log("treasure custom component unavailable")}
try{system.beforeEvents.startup.subscribe(ev=>{ev.blockComponentRegistry.registerCustomComponent("lanternmap:home_inspect",{onPlayerInteract:event=>{if(world.getDynamicProperty(INIT)&&event.player&&(finalBlock(event.block)||hollowRelayBlock(event.block)||hollowStoryBlock(event.block)||kayeriBlock(event.block)||coastApproachBlock(event.block)||guardianRewardBlock(event.block)||oldSettlementBlock(event.block)||valleyWindBlock(event.block)||towaWaterworkBlock(event.block)||springKeeperBlock(event.block)||ridgeKeeperBlock(event.block)||restSeat(event.block)||homeFurnitureTarget(event.block)))takeOpeningTap(event.player,event.block.location)}})})}catch(err){log("home furniture custom component unavailable")}
configureGroundFacilities(()=>{const f=groundVillageFacility();return {...f,rests:[...f.rests,...orchardWorkRest()],signs:[...f.signs,...oldSettlementFacilities().signs]}});
const innRest=createInnRest({world,system,ready:()=>world.getDynamicProperty(INIT)===true&&homeInteriorStatus(world).status==="complete"});
const lastOpeningTap=new Map();
 function investigationBlock(b){return finalBlock(b)||hollowRelayBlock(b)||hollowStoryBlock(b)||kayeriBlock(b)||coastApproachBlock(b)||guardianRewardBlock(b)||oldSettlementBlock(b)||valleyWindBlock(b)||towaWaterworkBlock(b)||mirrorLakeBlock(b)||orchardBlock(b)||clawVeinBlock(b)||springDispatchBlock(b)||springPumpBlock(b)||cartBlock(b)||springKeeperBlock(b)||ridgeKeeperBlock(b)||inquiryBlock(b)||workshopBlock(b)||erasureBlock(b)||stationBlock(b)||cisternBlock(b)||campBlock(b)||mineBlock(b)||annexBlock(b)||basinBlock(b)||archiveBlock(b)||groundTileBlock(b)||restSeat(b)||!!facilitySign(b)||alchemyBlock(b)||tutorialBlock(b)||sluiceBlock(b)||eastBlock(b)||northwoodPlantBlock(b)||oceanBlock(b)||coastBlock(b)||trialBlock(b)||relayBlock(b)||regionBlock(b)||villagePartnerBlock(b)||villageCounter(b)||economyBlock(b)||forageBlock(b)||developmentBoard(b)||!!drainTarget(b)||openingBlock(b)||surveyBlock(b)||!!interiorInspectTarget(b)||homeFurnitureTarget(b)||treasureBlock(b)}
 function takeOpeningTap(p,b,mode="interact"){const key=playerKey(p),now=system.currentTick,blockKey=p.dimension.id+":"+b.x+","+b.y+","+b.z,old=lastOpeningTap.get(key);lastOpeningTap.set(key,{blockKey,now});if(old?.blockKey===blockKey&&now-old.now<10)return;system.run(()=>{try{
  const live=p.dimension.getBlock(b);if(!live)return;
  let ok=false,kind="";
  if(finalBlock(live)){kind="final";ok=finalTap(p,live)}
  else if(hollowRelayBlock(live)){kind="hollow-relay";ok=hollowRelayTap(p,live)}
  else if(hollowStoryBlock(live)){kind="hollow";ok=hollowStoryTap(p,live)}
  else if(kayeriBlock(live)){kind="kayeri";ok=kayeriTap(p,live)}
  else if(springDispatchBlock(live)){kind="spring-dispatch";ok=springDispatchTap(p,live)}
  else if(springPumpBlock(live)){kind="spring-pump";ok=springPumpTap(p,live)}
  else if(cartBlock(live)){kind="west-cart";ok=cartTap(p,live)}
  else if(mirrorLakeBlock(live)){kind="mirror-lake";ok=mirrorLakeTap(p,live)}
  else if(orchardBlock(live)){kind="orchard";ok=orchardTap(p,live)}
  else if(springKeeperBlock(live)){kind="spring-keeper-note";ok=springKeeperNote(p,live)}
  else if(ridgeKeeperBlock(live)){kind="ridge-keeper-note";ok=ridgeKeeperNote(p,live)}
  else if(inquiryBlock(live)){kind="family-inquiry";ok=inquiryTap(p,live)}
  else if(workshopBlock(live)){kind="east-workshop";ok=workshopTap(p,live)}
  else if(erasureBlock(live)){kind="erasure-scene";ok=erasureTap(p,live)}
   else if(stationBlock(live)){kind="opening-station";ok=stationTap(p,live)}
  else if(cisternBlock(live)){kind="reed-cistern";ok=cisternTap(p,live)}
   else if(campBlock(live)){kind="northwood-camp";ok=campTap(p,live)}
   else if(clawVeinBlock(live)){kind="claw-vein";ok=clawVeinRock(live)?requestClawVein(world,p,live):clawVeinSample(p,live)}
   else if(mineBlock(live)){kind="north-mine";ok=mineTap(p,live)}
   else if(annexBlock(live)){kind="basin-annex";ok=annexTap(p,live)}
    else if(basinBlock(live)){kind="sky-basin";ok=basinTap(p,live)}
   else if(archiveBlock(live)){kind="northwood-archive";ok=archiveTap(p,live)}
   else if(groundTileBlock(live)){kind="ground-tile";ok=groundTileTap(p,live)}
  else if(facilitySign(live)){kind="facility-sign";ok=facilitySignTap(p,live)}
  else if(restSeat(live)){kind="inn-rest";inspectHomeFurniture(world,p,live.location);ok=innRest.request(p,live)}
  else if(alchemyBlock(live)){kind="alchemy";ok=alchemyTap(p,live)}
   else if(coastApproachBlock(live)){kind="coast-approach";ok=coastApproachTap(p,live)}
    else if(guardianRewardBlock(live)){kind="guardian-reward";ok=guardianRewardTap(p,live)}
    else if(oldSettlementBlock(live)){kind="old-settlement";ok=oldSettlementTap(p,live)}
    else if(valleyWindBlock(live)){kind="valley-wind";ok=valleyWindTap(p,live)}
    else if(towaWaterworkBlock(live)){kind="towa-waterwork";ok=towaWaterworkTap(p,live)}
   else if(tutorialBlock(live)){kind="tutorial";ok=tutorialTap(p,live)}
   else if(trialBlock(live)){kind="trial";ok=trialTap(p,live)}
   else if(relayBlock(live)){kind="relay";ok=relayTap(p,live)}
   else if(sluiceBlock(live)){kind="sluice";ok=sluiceTap(p,live)}
   else if(eastBlock(live)){kind="east";ok=eastTap(p,live)}
  else if(northwoodPlantBlock(live)){kind="northwood-plant";ok=northwoodPlantTap(p,live)}
   else if(oceanBlock(live)){kind="ocean";ok=oceanTap(p,live)}
   else if(coastBlock(live)){kind="coast";ok=coastTap(p,live);if(ok&&skyGatewayBlock(live))offerGroundGate(p,"down")}
   else if(regionBlock(live)){kind="region";ok=regionTap(p,live)}
  else if(villagePartnerBlock(live)){kind="village-partner";ok=villagePartnerTap(p,live)}
  else if(villageCounter(live)){kind="village-counter";ok=villageCounterTap(p,live)}
  else if(economyBlock(live)){kind="economy";ok=economyTap(p,live)}
  else if(forageBlock(live)){kind="forage";ok=fieldTap(p,live)}
   else if(developmentBoard(live)){kind="development";ok=developmentTap(p,live)}
   else if(drainTarget(live)){kind="drain";ok=drainTap(world,p,live)}
  else if(openingBlock(live)){kind="label";ok=openingTap(world,p,live)}
  else if(surveyBlock(live)){kind="survey";ok=surveyTap(world,p,live)}
  else if(interiorInspectTarget(live)){kind="facility";ok=inspectInteriorTarget(world,p,live)}
  else if(homeFurnitureTarget(live)){kind="furniture";ok=inspectHomeFurniture(world,p,live.location)}
  else if(treasureBlock(live)){kind="cache";ok=interactTreasure(world,{player:p,block:live,sneaking:mode==="interact"&&p.isSneaking,isFirstEvent:true})}
  if(ok)log("investigation tap handled "+kind);
 }catch{}})}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:facility_sign",{onPlayerInteract:event=>{if(event.player&&facilitySign(event.block))takeOpeningTap(event.player,event.block.location)}}))}catch{log("facility sign component unavailable")}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:opening_inspect",{onPlayerInteract:event=>{if(event.player&&(erasureBlock(event.block)||stationBlock(event.block)||openingBlock(event.block)))takeOpeningTap(event.player,event.block.location)}}))}catch{log("opening custom component unavailable")}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:facility_inspect",{onPlayerInteract:event=>{if(event.player&&(basinBlock(event.block)||restSeat(event.block)||interiorInspectTarget(event.block)))takeOpeningTap(event.player,event.block.location)}}))}catch{log("facility custom component unavailable")}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:drain_inspect",{onPlayerInteract:event=>{if(event.player&&(drainTarget(event.block)||tutorialBlock(event.block)))takeOpeningTap(event.player,event.block.location)}}));log("drain tap route registered")}catch{log("drain custom component unavailable")}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:field_interact",{onPlayerInteract:event=>{if(event.player&&quickBenchEligible(event.player,event.block)){if(world.getDynamicProperty(INIT))openQuickBench(event.player,event.block.location,'component');return}if(event.player&&(mirrorLakeBlock(event.block)||orchardBlock(event.block)||clawVeinBlock(event.block)||mineBlock(event.block)||tutorialBlock(event.block)||sluiceBlock(event.block)||eastBlock(event.block)||northwoodPlantBlock(event.block)||forageBlock(event.block)||villagePartnerBlock(event.block)||villageCounter(event.block)||economyBlock(event.block)||relayBlock(event.block)))takeOpeningTap(event.player,event.block.location)}}))}catch{log("field custom component unavailable")}
 try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("lanternmap:survey_inspect",{onPlayerInteract:event=>{if(event.player&&(finalBlock(event.block)||hollowRelayBlock(event.block)||hollowStoryBlock(event.block)||kayeriBlock(event.block)||coastApproachBlock(event.block)||guardianRewardBlock(event.block)||oldSettlementBlock(event.block)||valleyWindBlock(event.block)||towaWaterworkBlock(event.block)||springDispatchBlock(event.block)||springPumpBlock(event.block)||cartBlock(event.block)||springKeeperBlock(event.block)||ridgeKeeperBlock(event.block)||inquiryBlock(event.block)||workshopBlock(event.block)||erasureBlock(event.block)||cisternBlock(event.block)||campBlock(event.block)||mineBlock(event.block)||annexBlock(event.block)||basinBlock(event.block)||archiveBlock(event.block)||groundTileBlock(event.block)||alchemyBlock(event.block)||surveyBlock(event.block)||developmentBoard(event.block)||regionBlock(event.block)||coastBlock(event.block)||oceanBlock(event.block)||eastBlock(event.block)||sluiceBlock(event.block)||trialBlock(event.block)))takeOpeningTap(event.player,event.block.location)}}))}catch{log("survey custom component unavailable")}
 try{world.beforeEvents.playerInteractWithBlock.subscribe(ev=>{if(!world.getDynamicProperty(INIT))return;if(quickBenchEligible(ev.player,ev.block)){ev.cancel=true;if(ev.isFirstEvent!==false){const q={...ev.block.location},p=ev.player;system.run(()=>openQuickBench(p,q,'before'))}return}if(alchemyBench(ev.block)||artisanBench(ev.block))return; // actual native recipe UI, not a simulated menu.
  if(ev.itemStack&&!coastApproachBlock(ev.block)&&!guardianRewardBlock(ev.block)&&!oldSettlementBlock(ev.block)&&!valleyWindBlock(ev.block)&&!towaWaterworkBlock(ev.block)&&!mirrorLakeBlock(ev.block)&&!orchardBlock(ev.block)&&!clawVeinBlock(ev.block)&&!springDispatchBlock(ev.block)&&!springPumpBlock(ev.block)&&!cartBlock(ev.block)&&!workshopBlock(ev.block)&&!erasureBlock(ev.block)&&!stationBlock(ev.block)&&!cisternBlock(ev.block)&&!annexBlock(ev.block)&&!annexLeverBlock(ev.block)){const v={up:[0,1,0],down:[0,-1,0],north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0]}[String(ev.blockFace).toLowerCase()];if(v){const q=ev.block.location,t={x:q.x+v[0],y:q.y+v[1],z:q.z+v[2]};if(engineWireCapsProtected(t,ev.block.dimension)||routeWireCapsProtected(t,ev.block.dimension)||groundWireCapsProtected(t,ev.block.dimension)||towaWireCapsProtected(t,ev.block.dimension)||skyWireCasingProtected(t,ev.block.dimension)||sluiceGuideProtected(t,ev.block.dimension)||finalProtected(t,ev.block.dimension)||hollowProtected(t,ev.block.dimension)||kayeriProtected(t,ev.block.dimension)||mirrorLakeProtected(t,ev.block.dimension)||orchardProtected(t,ev.block.dimension)||orchardWorkProtected(t,ev.block.dimension)||meadowCaveProtected(t,ev.block.dimension)||valleyWindProtected(t,ev.block.dimension)||valleyGroveProtected(t,ev.block.dimension)||towaTownRoomsProtected(t,ev.block.dimension)||towaInnRoomsProtected(t,ev.block.dimension)||towaWaterworkProtected(t,ev.block.dimension)||clawVeinProtected(t,ev.block.dimension)||wreckPlaceProtected(t,ev.block.dimension)||springDispatchPlaceProtected(t,ev.block.dimension)||springPumpPlaceProtected(t,ev.block.dimension)||cartPlaceProtected(t,ev.block.dimension)||springKeeperPlaceProtected(t,ev.block.dimension)||ridgeKeeperPlaceProtected(t,ev.block.dimension)||eastwayLifePlaceProtected(t,ev.block.dimension)||workshopPlaceProtected(t,ev.block.dimension)||erasurePlaceProtected(t,ev.block.dimension)||stationPlaceProtected(t,ev.block.dimension)||cisternPlaceProtected(t)||annexPlaceProtected(t)){ev.cancel=true;return}}}

 if(investigationBlock(ev.block)){ev.cancel=true;if(ev.isFirstEvent!==false)takeOpeningTap(ev.player,ev.block.location);return}})}catch(err){log("treasure/opening interaction unavailable")}
 // The mobile "tap to break" gesture may be delivered as an entityHitBlock event.
 try{world.afterEvents.entityHitBlock.subscribe(ev=>{if(world.getDynamicProperty(INIT)&&ev.damagingEntity?.typeId==="minecraft:player"){if(quickBenchEligible(ev.damagingEntity,ev.hitBlock))openQuickBench(ev.damagingEntity,ev.hitBlock.location,'hit');else if(investigationBlock(ev.hitBlock))takeOpeningTap(ev.damagingEntity,ev.hitBlock.location,"hit")}});log("investigation tap route registered")}catch{log("investigation tap route unavailable")}
 // Protect the authored investigation evidence from a prolonged tap; unrelated building is untouched.
 try{world.beforeEvents.playerPlaceBlock?.subscribe(ev=>{if(world.getDynamicProperty(INIT)&&(engineWireCapsProtected(ev.block.location,ev.block.dimension)||routeWireCapsProtected(ev.block.location,ev.block.dimension)||groundWireCapsProtected(ev.block.location,ev.block.dimension)||towaWireCapsProtected(ev.block.location,ev.block.dimension)||skyWireCasingProtected(ev.block.location,ev.block.dimension)||sluiceGuideProtected(ev.block.location,ev.block.dimension)||finalProtected(ev.block.location,ev.block.dimension)||hollowProtected(ev.block.location,ev.block.dimension)||kayeriProtected(ev.block.location,ev.block.dimension)||mirrorLakeProtected(ev.block.location,ev.block.dimension)||orchardProtected(ev.block.location,ev.block.dimension)||orchardWorkProtected(ev.block.location,ev.block.dimension)||meadowCaveProtected(ev.block.location,ev.block.dimension)||waterworksTrackProtected(ev.block.location,ev.block.dimension)||signalJettyProtected(ev.block.location,ev.block.dimension)||reefJumpProtected(ev.block.location,ev.block.dimension)||coastApproachProtected(ev.block.location,ev.block.dimension)||guardianRewardProtected(ev.block.location,ev.block.dimension)||oldSettlementProtected(ev.block.location,ev.block.dimension)||valleyWindProtected(ev.block.location,ev.block.dimension)||valleyGroveProtected(ev.block.location,ev.block.dimension)||towaTownRoomsProtected(ev.block.location,ev.block.dimension)||towaInnRoomsProtected(ev.block.location,ev.block.dimension)||towaWaterworkProtected(ev.block.location,ev.block.dimension)||clawVeinProtected(ev.block.location,ev.block.dimension)||wreckPlaceProtected(ev.block.location,ev.block.dimension)||springDispatchPlaceProtected(ev.block.location,ev.block.dimension)||springPumpPlaceProtected(ev.block.location,ev.block.dimension)||cartPlaceProtected(ev.block.location,ev.block.dimension)||springKeeperPlaceProtected(ev.block.location,ev.block.dimension)||ridgeKeeperPlaceProtected(ev.block.location,ev.block.dimension)||eastwayLifePlaceProtected(ev.block.location,ev.block.dimension)||workshopPlaceProtected(ev.block.location,ev.block.dimension)||erasurePlaceProtected(ev.block.location,ev.block.dimension)||stationPlaceProtected(ev.block.location,ev.block.dimension)||cisternPlaceProtected(ev.block.location)||annexPlaceProtected(ev.block.location)))ev.cancel=true})}catch{}
 try{world.beforeEvents.playerBreakBlock.subscribe(ev=>{if(world.getDynamicProperty(INIT)&&(quickBenchBlock(ev.block)||engineWireCapsProtected(ev.block.location,ev.block.dimension)||routeWireCapsProtected(ev.block.location,ev.block.dimension)||groundWireCapsProtected(ev.block.location,ev.block.dimension)||towaWireCapsProtected(ev.block.location,ev.block.dimension)||skyWireCasingProtected(ev.block.location,ev.block.dimension)||sluiceGuideProtected(ev.block.location,ev.block.dimension)||finalProtected(ev.block.location,ev.block.dimension)||hollowProtected(ev.block.location,ev.block.dimension)||kayeriProtected(ev.block.location,ev.block.dimension)||mirrorLakeProtected(ev.block.location,ev.block.dimension)||orchardProtected(ev.block.location,ev.block.dimension)||orchardWorkProtected(ev.block.location,ev.block.dimension)||meadowCaveProtected(ev.block.location,ev.block.dimension)||waterworksTrackProtected(ev.block.location,ev.block.dimension)||signalJettyProtected(ev.block.location,ev.block.dimension)||reefJumpProtected(ev.block.location,ev.block.dimension)||coastApproachProtected(ev.block.location,ev.block.dimension)||guardianRewardProtected(ev.block.location,ev.block.dimension)||oldSettlementProtected(ev.block.location,ev.block.dimension)||valleyWindProtected(ev.block.location,ev.block.dimension)||valleyGroveProtected(ev.block.location,ev.block.dimension)||towaTownRoomsProtected(ev.block.location,ev.block.dimension)||towaInnRoomsProtected(ev.block.location,ev.block.dimension)||towaWaterworkProtected(ev.block.location,ev.block.dimension)||clawVeinProtected(ev.block.location,ev.block.dimension)||wreckProtected(ev.block)||springDispatchProtected(ev.block)||springPumpProtected(ev.block)||cartProtected(ev.block)||springKeeperProtected(ev.block)||ridgeKeeperProtected(ev.block)||eastwayLifeProtected(ev.block)||workshopProtected(ev.block)||erasureProtected(ev.block)||stationProtected(ev.block)||investigationBlock(ev.block)||archiveProtected(ev.block)||annexProtected(ev.block)||basinProtected(ev.block)||mineProtected(ev.block)||campProtected(ev.block)||cisternProtected(ev.block))){ev.cancel=true;}})}catch{log("investigation break protection unavailable")}
 let openingInstalled=false,lastSurveyCount=-1;
 system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;try{const ps=world.getAllPlayers();if(!ps.length)return;if(!openingInstalled){const status=installOpeningTag(world,dim(),ps);if(status==='installed'){openingInstalled=true;log('opening cargo tag verified')}}if(lastSurveyCount!==5){const n=installSurveys(world,dim(),ps);if(n.installed!==lastSurveyCount){lastSurveyCount=n.installed;log("survey plaques ready "+n.installed+"/"+n.total)}}}catch{}},100);
let lastTreasureCount=-1;
system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;try{const r=installTreasureBoxes(world,dim());if(r.installed!==lastTreasureCount){lastTreasureCount=r.installed;log("treasure caches ready "+r.installed+"/"+r.total)}}catch(err){log("treasure installation check failed")}},100);
const residentTap=installResidentTap({world,system,ready:()=>world.getDynamicProperty(INIT)===true,
 resolve:e=>{if(e.typeId!==NS+"resident")return null;const id=residentId(e);return PROFILE_BY_ID[id]?id:null},
 open:(p,e,id)=>onPlayerInput(p,e,id,"tap"),log});


const directItemAt=new Map();
function directCombatItem(p,type,mode="toggle",target=null){
 try{
  if(!p?.isValid||!world.getDynamicProperty(INIT)||p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId!==type)return false;
  if(isWhistle(type)){const hit=p.getBlockFromViewDirection({maxDistance:4})?.block;if(villagePartnerBlock(hit)){takeOpeningTap(p,hit.location);return true}}
  const key=p.id+":"+type,now=system.currentTick;if((directItemAt.get(key)??0)>now)return false;directItemAt.set(key,now+12);
  system.run(()=>{if(p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId!==type)return;if(isWhistle(type)){const wild=target??captureLookTarget(p);if(target||wild)directCaptureTarget(world,p,wild);else if(mode==="toggle"){if(firstWhistleCapture(world,p))return;if(menu.requestSummon(p))log("whistle controls requested");}else useSummonWhistle(world,p,mode)}else if(!trialCombatRequest(p))playerAttack(world,p,null,Date.now(),true)});return true
 }catch{return false}
}
try{system.beforeEvents.startup.subscribe(ev=>{ev.itemComponentRegistry.registerCustomComponent(NS+"use_whistle",{onUse:e=>{const t=e.source.getComponent('minecraft:inventory')?.container?.getItem(e.source.selectedSlotIndex)?.typeId;if(isWhistle(t))directCombatItem(e.source,t)}});ev.itemComponentRegistry.registerCustomComponent(NS+"use_staff",{onUse:e=>{const t=e.source.getComponent("minecraft:inventory")?.container?.getItem(e.source.selectedSlotIndex)?.typeId;if(isStaff(t))directCombatItem(e.source,t)}})});log("direct combat items registered")}catch{log("direct combat items unavailable")}
try{world.afterEvents.itemUse.subscribe(ev=>{if((isWhistle(ev.itemStack?.typeId)||isStaff(ev.itemStack?.typeId)))directCombatItem(ev.source,ev.itemStack.typeId)})}catch{}
// The attack swing is distinct from the normal Use interaction. Keep the same dedup window.
try{world.afterEvents.playerSwingStart.subscribe(ev=>{const t=ev.heldItemStack?.typeId;if(!["Attack","Mine","None"].includes(String(ev.swingSource)))return;const p=ev.player;if(residentTap.swing(p))return;if(isWhistle(t))directCombatItem(p,t,"swing")});log("whistle swing route registered")}catch{log("whistle swing route unavailable")}

setEastCompanionOwner(companionOwnerFor);
const hostileProviders=[eastHostiles,tutorialHostiles,mineHostiles,northwoodHostiles,rareHostiles,springDispatchHostiles,hollowHostiles,outpostHostiles,finalHostiles,ridgeRamHostiles],hostileFailures=new Set();
function collectHostiles(d){const rows=[];for(const provider of hostileProviders)try{rows.push(...provider(d));hostileFailures.delete(provider)}catch(e){if(!hostileFailures.has(provider)){hostileFailures.add(provider);log('hostile provider unavailable '+provider.name+' '+String(e).slice(0,100))}}return rows}
configureEastSummons({capture:eastCaptureVeilback,hostiles:collectHostiles,node:eastNodeState});
configureTutorialOwner(companionOwnerFor);
// Mobile taps can be melee rather than the native interaction button. Treat an exact
// unbonded wild target with the selected binding whistle as a capture gesture, not damage.
function wildWhistleTap(p,e){try{const t=p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId;if(!world.getDynamicProperty(INIT)||p?.typeId!=="minecraft:player"||!isWhistle(t)||![NS+"mete",NS+"veilback"].includes(e?.typeId)||e.getTags().some(x=>x.startsWith("bond:")))return false;directCombatItem(p,t,"toggle",e);return true}catch{return false}}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.damageSource?.cause==="entityAttack"&&wildWhistleTap(ev.damageSource.damagingEntity,ev.hurtEntity))ev.cancel=true});log("wild capture melee guard registered")}catch{log("wild capture melee guard unavailable")}
try{world.afterEvents.entityHitEntity.subscribe(ev=>{if(ev.damagingEntity?.typeId==="minecraft:player"&&(kayeriResidentTap(ev.damagingEntity,ev.hitEntity)||orchardKeeperTap(ev.damagingEntity,ev.hitEntity)||springKeeperTap(ev.damagingEntity,ev.hitEntity)||ridgeKeeperTap(ev.damagingEntity,ev.hitEntity)))return;wildWhistleTap(ev.damagingEntity,ev.hitEntity)});log("wild capture tap route registered")}catch{log("wild capture tap route unavailable")}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.target?.typeId!==NS+'ridge_keeper')return;const p=ev.player,e=ev.target;ev.cancel=true;system.run(()=>ridgeKeeperTap(p,e))});log('ridge keeper native interact route registered')}catch{log('ridge keeper native interact route unavailable')}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(![NS+'spring_keeper',NS+'orchard_keeper',NS+'kayeri_resident'].includes(ev.target?.typeId))return;const p=ev.player,e=ev.target;ev.cancel=true;system.run(()=>e.typeId===NS+'kayeri_resident'?kayeriResidentTap(p,e):e.typeId===NS+'orchard_keeper'?orchardKeeperTap(p,e):springKeeperTap(p,e))});log('spring keeper native interact route registered')}catch{log('spring keeper native interact route unavailable')}
try{world.beforeEvents.entityHurt.subscribe(ev=>{const e=ev.hurtEntity,p=ev.damageSource?.damagingEntity;if(e?.typeId!==NS+'ridge_keeper'||p?.typeId!=='minecraft:player'||ev.damageSource.cause!=='entityAttack')return;ev.cancel=true;system.run(()=>ridgeKeeperTap(p,e))});log('ridge keeper melee route registered')}catch{log('ridge keeper melee route unavailable')}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId===NS+'kayeri_resident'){ev.cancel=true}})}catch{}
try{world.beforeEvents.entityHurt.subscribe(ev=>{const e=ev.hurtEntity,p=ev.damageSource?.damagingEntity;if(![NS+'spring_keeper',NS+'orchard_keeper',NS+'kayeri_resident'].includes(e?.typeId)||p?.typeId!=='minecraft:player'||ev.damageSource.cause!=='entityAttack')return;ev.cancel=true;system.run(()=>e.typeId===NS+'kayeri_resident'?kayeriResidentTap(p,e):e.typeId===NS+'orchard_keeper'?orchardKeeperTap(p,e):springKeeperTap(p,e))});log('spring keeper melee route registered')}catch{log('spring keeper melee route unavailable')}
try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>{if(outpostTap(ev.player,ev.target)||kayeriResidentTap(ev.player,ev.target)||orchardKeeperTap(ev.player,ev.target)||springKeeperTap(ev.player,ev.target)||ridgeKeeperTap(ev.player,ev.target)||villageTap(ev.player,ev.target)||merchantTap(ev.player,ev.target))return;if(residentTap.queue(ev.player,ev.target))return;if([NS+"mete",NS+"veilback"].includes(ev.target.typeId)&&!ev.target.getTags().some(t=>t.startsWith("bond:"))){const p=ev.player,t=ev.target,held=p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId;if(isWhistle(held)){directCombatItem(p,held,"toggle",t);return}if(t.typeId===NS+"mete"||held===NS+"scent_lantern"){system.run(()=>directCaptureTarget(world,p,t));return}}if([NS+'cinderling',NS+'pipe_shell',NS+'mine_claw',NS+'briar_wolf',NS+'camp_watcher',NS+'reed_stalker',NS+'dusk_maw',NS+'spring_dispatcher',NS+'bark_ram',NS+'hollow_warden',NS+'outpost_scout',NS+'final_regent'].includes(ev.target.typeId)&&isStaff(ev.player.getComponent('minecraft:inventory')?.container?.getItem(ev.player.selectedSlotIndex)?.typeId)){const p=ev.player,target=ev.target;system.run(()=>playerAttack(world,p,target,Date.now(),true));return}if(eastObserve(ev.player,ev.target))return;if(hasMenuSelected(ev.player)){menu.request(ev.player);return}if(ev.target.typeId==="lanternmap:trial_guardian"){const p=ev.player,target=ev.target;system.run(()=>trialAttack(p,target));return}if(ev.target.typeId==="lanternmap:rekkyu"){const p=ev.player,target=ev.target;system.run(()=>playerAttack(world,p,target,Date.now(),true));return}})}catch(err){log("interact unavailable: "+err)}
try{world.afterEvents.entityHurt.subscribe(ev=>registerCreatureHit(ev.hurtEntity,system.currentTick))}catch(err){log("creature hurt event unavailable: "+err)}
try{world.afterEvents.entityDie.subscribe(ev=>{if(world.getDynamicProperty(INIT)){if(!companionDeath(world,ev.deadEntity))onEcologyDeath(world,ev,companionOwnerFor,Date.now(),companionParticipated)}})}catch(err){log("ecology death event unavailable")}
system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;try{const ps=world.getAllPlayers();perfPlayers=ps.length>0;timed("ecology",()=>tickEcology(world,dim(),ps));timed("summons",()=>tickSummons(world,dim(),ps))}catch(e){if(system.currentTick%200===0)log("ecology/summons tick unavailable")}},20);
system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;try{tickDrainInstall(world,dim());tickInteriorInstall(world,dim());tickHomeInterior(world,dim());tickWarehouseGate(world,dim())}catch{if(system.currentTick%200===0)log("interior tick unavailable")}},20);
system.runInterval(()=>timed("main4",()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=timed("actors4",actorMap);speechBubbles.reconcile(actors,PROFILE_BY_ID,sessions,system.currentTick);timed("summonMotion",()=>tickSummonMotion(world,dim()));timed("predatorMotion",()=>tickEcologyMotion(dim()));timed("neutralCreature",()=>tickCreatures(dim(),world.getAllPlayers(),system.currentTick));try{tickOuter(world,dim(),system.currentTick,m=>log("outer: "+m))}catch(err){if(system.currentTick%200===0)log("outer creature: "+err)}
 for(const [id,g] of guides){
  if(actors.has(id)){g.missingSince=null;continue}
  g.missingSince??=system.currentTick;
  if(system.currentTick-g.missingSince>=40){const s=state(id);if(s?.action?.expedition){guides.delete(id);continue}if(s?.action?.kind==="guide")finishGuide(null,s,false,"案内する住民が読み込まれなくなりました",actors);else guides.delete(id)}
 }
 for(const ended of sessions.expire(system.currentTick,(a,b)=>{const x=actors.get(a),y=actors.get(b);return !!(x&&y&&x.dimension.id===y.dimension.id&&distance(x.location,y.location)<=chatRange+.5&&canSee(dim(),x.location,y.location))})){clearLease(ended.session,ended.reason)}
 for(const id of residentRecoveries.keys())if(!actors.has(id))residentRecoveries.delete(id);
 const ordered=[...actors].filter(([id])=>PROFILE_BY_ID[id]);const offset=routeRound++%Math.max(1,ordered.length);
 for(const [id,e] of [...ordered.slice(offset),...ordered.slice(0,offset)]){const s=state(id);if(!s)continue;try{
  const awake=timed("residentReconcile",()=>reconcile(e,s)),session=sessions.get(id);timed("residentPresentation",()=>syncPresentation(e,s,session));
  if(!awake||quarantined.has(id)){residentRecoveries.delete(id);continue}
  if(observed(e,actors)&&timed('residentSpace',()=>recoverResidentSpace(e,s,actors)))continue;
  if(s.action?.kind==="guide"){tickGuide(e,s,actors);continue}
  if(session){
   const other=partnerOf(session,id),target=actors.get(other);
   if(target){stopMotion(e);faceToward(e,target.location)}
   if(isSpeech(s.action)&&s.action.target===other&&session.endingAt===null&&target&&distance(e.location,target.location)<=chatRange&&canSee(dim(),e.location,target.location))act(e,s,actors);
   continue
  }
  if(!observed(e,actors,s.action?.crossing||s.action?.crossed?100:48)){if(!offscreenPause.has(id)){offscreenPause.set(id,time());trips.delete(id);routeJobs.delete(id);stopMotion(e)}continue}
  if(offscreenPause.has(id)){const elapsed=Math.max(0,time()-offscreenPause.get(id));offscreenPause.delete(id);if(s.action){s.action.startedAt+=elapsed;s.action.phaseAt+=elapsed;store(s)}}
  act(e,s,actors)
 }catch(err){fail(s,e,"runtime: "+err)}}

}),4);
let stateRound=0;
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=timed("actors10",actorMap),hasPlayer=[...actors.keys()].some(isPlayer);pollDecisions(actors);
 if(stateRound%4===0&&hasPlayer){tickWorld();tickStory(world,dim())}
 const residentEntries=[...actors].filter(([id])=>PROFILE_BY_ID[id]);const selected=residentEntries[stateRound++%Math.max(1,residentEntries.length)];
 for(const [id,e] of selected?[selected]:[]){const s=state(id);if(!s)continue;
 try{if(settleEconomyMeals(s))store(s);for(const fact of (observed(e,actors)?[...worldFactsFor(e),...machineFactsFor(e),...developmentFacts(e),...economyFacts(e),...storyFactsFor(world,e),...wildlifeFactsFor(dim(),e,time())]:[])){if(!s.history.some(h=>h.factId===fact.id))record(s,"observed",fact.text,time(),{factId:fact.id})}updateNeeds(s,time(),{working:s.action?.kind==="work"&&s.action.phase==="acting",sleeping:s.action?.phase==="sleeping",social:[...actors].some(([x,o])=>x!==id&&distance(e.location,o.location)<=4)});
 const lr=sessions.get(id);const filtered=s.inbox.filter(m=>isPlayer(m.from)?actors.has(m.from)&&time()-m.tick<20*90:!!lr&&!lr.human&&partnerOf(lr,id)===m.from&&time()-m.tick<20*90);if(filtered.length!==s.inbox.length){s.inbox=filtered;record(s,"conversation_expired","会話の有効期限切れ",time())}
 const saved=lastResidentSave.get(id);if(saved&&saved.revision===s.revision&&system.currentTick-saved.at<100||timed("residentCheckpoint",()=>store(s)))queueDecision(id,e,s,actors)}catch(err){log(id+" state tick "+err)}}
},10);


system.afterEvents.scriptEventReceive.subscribe(ev=>{if(isServerEvent(ev)&&ev.id===NS+"common_combat_status")log("common combat status "+JSON.stringify(combatMetrics()))});

try{world.afterEvents.playerInventoryItemChange.subscribe(ev=>protectBasicSlot(ev.player,ev.slot));log('basic whistle inventory protection registered')}catch{log('basic whistle inventory event unavailable')}
try{world.afterEvents.playerSpawn.subscribe(ev=>protectBasicInventory(ev.player))}catch{}
system.runInterval(()=>{for(const p of world.getAllPlayers())protectBasicInventory(p)},100);
