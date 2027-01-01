// Design/inspection catalog; never imported by the per-tick game loop.
// Existing authoritative placement plans are referenced, not copied or re-positioned.
import {pathToFileURL} from 'node:url';
import {LAYOUT} from '../behavior_pack/scripts/layout.js';
import {REGION_PLAN} from '../behavior_pack/scripts/region_plan.js';
import {COAST_PLAN} from '../behavior_pack/scripts/coast_plan.js';
import {OCEAN_PLAN} from '../behavior_pack/scripts/ocean_plan.js';
import {EAST_PLAN} from '../behavior_pack/scripts/east_plan.js';
import {SLUICE_PLAN} from '../behavior_pack/scripts/sluice_plan.js';
import {DRAIN_PLAN} from '../behavior_pack/scripts/drain_plan.js';
import {HOME_INTERIOR_PLAN} from '../behavior_pack/scripts/home_interior_plan.js';
import {INTERIOR_PLAN} from '../behavior_pack/scripts/interior_plan.js';
import {TUTORIAL_PLAN} from '../behavior_pack/scripts/tutorial_plan.js';
import {ALCHEMY_BENCH,ALCHEMY_ENTRY,ALCHEMY_RUNESTONE,ALCHEMY_ARCHIVE,ALCHEMY_GATE} from '../behavior_pack/scripts/alchemy_plan.js';
import {SHRINE_ROOM,SHRINE_EXIT,SHRINE_ALTAR} from '../behavior_pack/scripts/shrine_plan.js';
import {TOWN_ROUTES,OPENING_SHORT_POINTS,TOWN_ROUTE_DIGEST} from '../behavior_pack/scripts/town_route_plan.js';
export const MAP_CATALOG=Object.freeze({
 sky:{role:'arrival, living town, island exploration',arrival:LAYOUT.arrival,sites:LAYOUT.sites,residents:LAYOUT.residents.map(({id,home,work,meeting})=>({id,home,work,meeting})),roads:{waypoints:LAYOUT.waypoints,edges:LAYOUT.edges,revision:TOWN_ROUTES,opening:OPENING_SHORT_POINTS,digest:TOWN_ROUTE_DIGEST}},
 interiors:{role:'inhabited homes, work and storage',rooms:HOME_INTERIOR_PLAN.rooms,warehouse:{bounds:INTERIOR_PLAN.bounds,gate:INTERIOR_PLAN.gate,routes:INTERIOR_PLAN.routes}},
 underground:{role:'city water operation, tutorial and trial',drain:{bounds:DRAIN_PLAN.bounds,sites:DRAIN_PLAN.sites},tutorial:{entry:TUTORIAL_PLAN.entry,arena:TUTORIAL_PLAN.arena},shrine:{bounds:SHRINE_ROOM,exit:SHRINE_EXIT,altar:SHRINE_ALTAR},herbArchive:{bench:ALCHEMY_BENCH,entry:ALCHEMY_ENTRY,rune:ALCHEMY_RUNESTONE,archive:ALCHEMY_ARCHIVE,gate:ALCHEMY_GATE}},
 highland:{role:'regional exploration',bounds:REGION_PLAN.bounds,sites:REGION_PLAN.sites,markers:REGION_PLAN.markers},
 inlet:{role:'shore and diving',bounds:COAST_PLAN.bounds,markers:COAST_PLAN.markers},
 ocean:{role:'ground-level port and danger waters',bounds:OCEAN_PLAN.bounds,seaBounds:OCEAN_PLAN.seaBounds,markers:OCEAN_PLAN.markers},
 east:{role:'ground eastern wilderness',bounds:EAST_PLAN.bounds,markers:EAST_PLAN.markers,plants:EAST_PLAN.plants,slots:EAST_PLAN.slots},
 sluice:{role:'physical waterworks dungeon',bounds:SLUICE_PLAN.bounds,fixtures:SLUICE_PLAN.fixtures}
});
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(MAP_CATALOG,null,2));
