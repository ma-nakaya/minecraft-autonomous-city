#!/usr/bin/env python3
"""Generate navtest entity variants from one shared template.

Variants (one variable changed each, vs the production resident):
  base      : faithful clone of behavior_pack/entities/autocity_resident.json
              (scheduler and skin groups removed; script drives phase events;
              mingle partner list points at the variant's own type so a partner
              exists inside the test arena)
  minglefix : gather group uses the vanilla villager_v2 mingle parameters
              (mingle_partner_type, singular) instead of mingle_partner_types
  prof      : dweller gains preferred_profession=farmer
  vparams   : behavior.work / behavior.sleep use vanilla villager_v2 parameters
"""
import copy
import json
import pathlib

OUT = pathlib.Path(__file__).parent / "bp" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

BASE_COMPONENTS = {
    "minecraft:behavior.celebrate": {
        "celebration_sound": "celebrate",
        "duration": 30.0,
        "jump_interval": {"range_max": 3.5, "range_min": 1.0},
        "on_celebration_end_event": {},
        "priority": 5,
        "sound_interval": {"range_max": 7.0, "range_min": 2.0},
    },
    "minecraft:behavior.float": {"priority": 0},
    "minecraft:behavior.look_at_player": {"look_distance": 6.0, "priority": 8},
    "minecraft:behavior.mount_pathing": {"priority": 2},
    "minecraft:behavior.panic": {"priority": 1, "speed_multiplier": 1.25},
    "minecraft:behavior.random_look_around": {"priority": 9},
    "minecraft:behavior.trade_interest": {"priority": 7},
    "minecraft:collision_box": {"height": 1.9, "width": 0.6},
    "minecraft:dweller": {
        "can_find_poi": True,
        "can_migrate": True,
        "dweller_role": "inhabitant",
        "dwelling_type": "village",
        "first_founding_reward": 0,
        "update_interval_base": 60,
        "update_interval_variant": 40,
    },
    "minecraft:health": {"max": 20, "value": 20},
    "minecraft:jump.static": {},
    "minecraft:movement": {"value": 0.25},
    "minecraft:movement.basic": {},
    "minecraft:nameable": {"allow_name_tag_renaming": True, "always_show": True},
    "minecraft:navigation.walk": {
        "avoid_damage_blocks": True,
        "avoid_water": True,
        "can_open_doors": True,
        "can_open_iron_doors": False,
        "can_pass_doors": True,
        "can_path_over_water": True,
    },
    "minecraft:physics": {},
    "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
    "minecraft:type_family": {"family": ["villager", "navtest_resident", "mob"]},
}


def groups_for(identifier: str) -> dict:
    return {
        "autocity:work": {
            "minecraft:behavior.random_stroll": {
                "priority": 8, "speed_multiplier": 0.7, "xz_dist": 12, "y_dist": 3,
            },
            "minecraft:behavior.work": {"priority": 6},
        },
        "autocity:gather": {
            "minecraft:behavior.mingle": {
                "chance_to_mingle": 0.9,
                "duration": 30.0,
                "mingle_partner_types": [identifier],
                "priority": 6,
            },
            "minecraft:behavior.random_stroll": {
                "priority": 8, "speed_multiplier": 0.7, "xz_dist": 7, "y_dist": 2,
            },
        },
        "autocity:sleep": {
            "minecraft:behavior.sleep": {
                "goal_radius": 1.5, "priority": 6, "speed_multiplier": 1.0,
                "target_dist": 0.0, "timeout_cooldown": 10.0,
            }
        },
        "autocity:home_stay": {
            "minecraft:behavior.move_indoors": {"priority": 6},
            "minecraft:behavior.random_stroll": {
                "priority": 8, "speed_multiplier": 0.6, "xz_dist": 4, "y_dist": 1,
            },
        },
    }


EVENTS = {
    "autocity:start_gather": {
        "add": {"component_groups": ["autocity:gather"]},
        "remove": {"component_groups": ["autocity:work", "autocity:sleep", "autocity:home_stay"]},
    },
    "autocity:start_sleep": {
        "add": {"component_groups": ["autocity:sleep"]},
        "remove": {"component_groups": ["autocity:work", "autocity:gather", "autocity:home_stay"]},
    },
    "autocity:start_work": {
        "add": {"component_groups": ["autocity:work"]},
        "remove": {"component_groups": ["autocity:gather", "autocity:sleep", "autocity:home_stay"]},
    },
    "autocity:start_home_stay": {
        "add": {"component_groups": ["autocity:home_stay"]},
        "remove": {"component_groups": ["autocity:work", "autocity:gather", "autocity:sleep"]},
    },
    "minecraft:entity_spawned": {"add": {"component_groups": ["autocity:work"]}},
}


def build(identifier: str, mutate=None) -> dict:
    components = copy.deepcopy(BASE_COMPONENTS)
    groups = groups_for(identifier)
    if mutate:
        mutate(components, groups)
    return {
        "format_version": "1.21.0",
        "minecraft:entity": {
            "description": {"identifier": identifier, "is_spawnable": True, "is_summonable": True},
            "component_groups": groups,
            "components": components,
            "events": EVENTS,
        },
    }


def mut_minglefix(components, groups):
    groups["autocity:gather"]["minecraft:behavior.mingle"] = {
        "cooldown_time": 10,
        "duration": 30,
        "mingle_distance": 2,
        "mingle_partner_type": "navtest:minglefix",
        "priority": 7,
        "speed_multiplier": 0.5,
    }


def mut_prof(components, groups):
    components["minecraft:dweller"]["preferred_profession"] = "farmer"


def mut_vparams(components, groups):
    groups["autocity:work"]["minecraft:behavior.work"] = {
        "priority": 7,
        "active_time": 250,
        "can_work_in_rain": False,
        "speed_multiplier": 0.5,
        "goal_cooldown": 200,
        "sound_delay_max": 200,
        "sound_delay_min": 100,
        "work_in_rain_tolerance": 100,
    }
    groups["autocity:sleep"]["minecraft:behavior.sleep"] = {
        "priority": 3,
        "sleep_collider_height": 0.3,
        "sleep_collider_width": 1,
        "sleep_y_offset": 0.6,
        "speed_multiplier": 0.6,
        "timeout_cooldown": 10,
    }


VARIANTS = {
    "base": ("navtest:base", None),
    "minglefix": ("navtest:minglefix", mut_minglefix),
    "prof": ("navtest:prof", mut_prof),
    "vparams": ("navtest:vparams", mut_vparams),
}

for key, (identifier, mut) in VARIANTS.items():
    data = build(identifier, mut)
    path = OUT / f"nav_{key}.json"
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", path)


# --- Round 2: mechanism probes ---------------------------------------------

MINIMAL_COMPONENTS = {
    "minecraft:collision_box": {"height": 1.9, "width": 0.6},
    "minecraft:health": {"max": 20, "value": 20},
    "minecraft:jump.static": {},
    "minecraft:movement": {"value": 0.25},
    "minecraft:movement.basic": {},
    "minecraft:nameable": {"allow_name_tag_renaming": True, "always_show": True},
    "minecraft:navigation.walk": {
        "avoid_damage_blocks": True,
        "avoid_water": True,
        "can_open_doors": True,
        "can_open_iron_doors": False,
        "can_pass_doors": True,
        "can_path_over_water": True,
    },
    "minecraft:physics": {},
    "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
    "minecraft:persistent": {},
    "minecraft:variant": {"value": 0},
    "minecraft:type_family": {"family": ["villager", "navtest_resident", "mob"]},
}

STROLL = {"priority": 8, "speed_multiplier": 0.7, "xz_dist": 12, "y_dist": 3}

# probe: stroll lives in BASE components; two events swap variant groups so the
# script can read back whether triggerEvent really changes component groups.
probe = {
    "format_version": "1.21.0",
    "minecraft:entity": {
        "description": {"identifier": "navtest:probe", "is_spawnable": True, "is_summonable": True},
        "component_groups": {
            "navtest:mark_a": {"minecraft:variant": {"value": 7}},
            "navtest:mark_b": {"minecraft:variant": {"value": 3}},
        },
        "components": dict(MINIMAL_COMPONENTS, **{"minecraft:behavior.random_stroll": STROLL}),
        "events": {
            "navtest:set_a": {
                "add": {"component_groups": ["navtest:mark_a"]},
                "remove": {"component_groups": ["navtest:mark_b"]},
            },
            "navtest:set_b": {
                "add": {"component_groups": ["navtest:mark_b"]},
                "remove": {"component_groups": ["navtest:mark_a"]},
            },
        },
    },
}
(OUT / "nav_probe.json").write_text(json.dumps(probe, indent=1), encoding="utf-8")
print("wrote", OUT / "nav_probe.json")

# groupstroll: stroll exists ONLY in a group added by minecraft:entity_spawned
# (the production pattern). Phase events all map to stroll-only groups.
gs_groups = {
    "autocity:work": {"minecraft:behavior.random_stroll": STROLL},
    "autocity:gather": {"minecraft:behavior.random_stroll": STROLL},
    "autocity:sleep": {"minecraft:behavior.random_stroll": STROLL},
    "autocity:home_stay": {"minecraft:behavior.random_stroll": STROLL},
}
groupstroll = {
    "format_version": "1.21.0",
    "minecraft:entity": {
        "description": {"identifier": "navtest:groupstroll", "is_spawnable": True, "is_summonable": True},
        "component_groups": gs_groups,
        "components": copy.deepcopy(MINIMAL_COMPONENTS),
        "events": EVENTS,
    },
}
(OUT / "nav_groupstroll.json").write_text(json.dumps(groupstroll, indent=1), encoding="utf-8")
print("wrote", OUT / "nav_groupstroll.json")


# --- Round 4: the fix -------------------------------------------------------
# Root cause (round 3): minecraft:behavior.celebrate in the BASE components
# freezes every lower-priority goal. fix1 removes it; fix2 also switches
# mingle to the vanilla parameter form.
def mut_fix1(components, groups):
    components.pop("minecraft:behavior.celebrate", None)


def mut_fix2(components, groups):
    del components["minecraft:behavior.celebrate"]
    groups["autocity:gather"]["minecraft:behavior.mingle"] = {
        "cooldown_time": 10,
        "duration": 30,
        "mingle_distance": 2,
        "mingle_partner_type": "navtest:fix2",
        "priority": 7,
        "speed_multiplier": 0.5,
    }


def mut_fix3(components, groups):
    mut_fix1(components, groups)
    components["minecraft:dweller"]["preferred_profession"] = "farmer"


def mut_fix4(components, groups):
    mut_fix1(components, groups)
    components["minecraft:type_family"]["family"] = ["villager", "peasant", "farmer", "autocity_resident", "mob"]


def mut_fix5(components, groups):
    mut_fix3(components, groups)
    mut_fix4(components, groups)


def mut_fix6(components, groups):
    mut_fix1(components, groups)
    components["minecraft:behavior.move_towards_dwelling_restriction"] = {
        "priority": 11, "speed_multiplier": 0.6,
    }


def _move_to_block(blocks):
    return {
        "priority": 5,
        "speed_multiplier": 1.0,
        "search_range": 24,
        "search_height": 6,
        "goal_radius": 1.2,
        "tick_interval": 20,
        "target_block_types": blocks,
    }


def mut_fix7(components, groups):
    # POI-free navigation: move_to_block per phase group.
    mut_fix1(components, groups)
    groups["autocity:work"]["minecraft:behavior.move_to_block"] = _move_to_block(["minecraft:composter"])
    groups["autocity:gather"]["minecraft:behavior.move_to_block"] = _move_to_block(["minecraft:bell"])
    groups["autocity:sleep"]["minecraft:behavior.move_to_block"] = _move_to_block(["minecraft:bed"])


def mut_fix8(components, groups):
    # fix1 + can_migrate off: is the dweller's migration drive what carries
    # residents away from their POIs (esp. during the stroll-less sleep phase)?
    mut_fix1(components, groups)
    components["minecraft:dweller"]["can_migrate"] = False


for key, mut in {"fix1": mut_fix1, "fix2": mut_fix2, "fix3": mut_fix3, "fix4": mut_fix4, "fix5": mut_fix5, "fix6": mut_fix6, "fix7": mut_fix7, "fix8": mut_fix8}.items():
    data = build(f"navtest:{key}", mut)
    if key in ("fix7", "fix8"):
        # Phase markers: variant value reveals which group is actually active.
        groups = data["minecraft:entity"]["component_groups"]
        groups["autocity:work"]["minecraft:variant"] = {"value": 5}
        groups["autocity:gather"]["minecraft:variant"] = {"value": 6}
        groups["autocity:sleep"]["minecraft:variant"] = {"value": 7}
    path = OUT / f"nav_{key}.json"
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", path)

# --- Round 7: directed behaviors in isolation -------------------------------
# Minimal base + dweller; ONE directed behavior in the spawn group; no stroll
# to compete. Field harness places the matching POI 8 blocks away.
DWELLER_PROD = {
    "can_find_poi": True, "can_migrate": True, "dweller_role": "inhabitant",
    "dwelling_type": "village", "first_founding_reward": 0,
    "update_interval_base": 60, "update_interval_variant": 40,
}


def iso(identifier, group_components):
    comps = copy.deepcopy(MINIMAL_COMPONENTS)
    comps["minecraft:dweller"] = copy.deepcopy(DWELLER_PROD)
    return {
        "format_version": "1.21.0",
        "minecraft:entity": {
            "description": {"identifier": identifier, "is_spawnable": True, "is_summonable": True},
            "component_groups": {"navtest:test": group_components},
            "components": comps,
            "events": {
                "minecraft:entity_spawned": {"add": {"component_groups": ["navtest:test"]}},
            },
        },
    }


ISO = {
    "iso_move": _move_to_block(["minecraft:composter"]),
    "iso_sleep": {"minecraft:behavior.sleep": {
        "goal_radius": 1.5, "priority": 6, "speed_multiplier": 1.0,
        "target_dist": 0.0, "timeout_cooldown": 10.0,
    }},
    "iso_work": {"minecraft:behavior.work": {"priority": 6}},
}
for key, comp in ISO.items():
    behavior = {"minecraft:behavior.move_to_block": comp} if key == "iso_move" else comp
    data = iso(f"navtest:{key}", behavior)
    path = OUT / f"nav_{key}.json"
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", path)

# --- Round 3: bisect the production base components -------------------------
# groupstroll moves; the production clone does not. The only difference during
# the work phase is the base component set. Add ONE production component at a
# time to the (moving) groupstroll base and see which one freezes it.
GS_BASE = None  # filled below from groupstroll


def gs_with(identifier, extra):
    data = copy.deepcopy(groupstroll)
    data["minecraft:entity"]["description"]["identifier"] = identifier
    data["minecraft:entity"]["components"].update(extra)
    return data


PROD_COMPONENTS = {
    "f_dweller": {"minecraft:dweller": {
        "can_find_poi": True, "can_migrate": True, "dweller_role": "inhabitant",
        "dwelling_type": "village", "first_founding_reward": 0,
        "update_interval_base": 60, "update_interval_variant": 40}},
    "f_trade": {"minecraft:behavior.trade_interest": {"priority": 7}},
    "f_celebrate": {"minecraft:behavior.celebrate": {
        "celebration_sound": "celebrate", "duration": 30.0,
        "jump_interval": {"range_max": 3.5, "range_min": 1.0},
        "on_celebration_end_event": {}, "priority": 5,
        "sound_interval": {"range_max": 7.0, "range_min": 2.0}}},
    "f_panic": {"minecraft:behavior.panic": {"priority": 1, "speed_multiplier": 1.25}},
    "f_float": {"minecraft:behavior.float": {"priority": 0}},
    "f_mount": {"minecraft:behavior.mount_pathing": {"priority": 2}},
    "f_looks": {
        "minecraft:behavior.look_at_player": {"look_distance": 6.0, "priority": 8},
        "minecraft:behavior.random_look_around": {"priority": 9}},
}

for key, extra in PROD_COMPONENTS.items():
    data = gs_with(f"navtest:{key}", extra)
    path = OUT / f"nav_{key}.json"
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", path)

# probe26: identical to probe but with the current vanilla format_version,
# to rule out old-format parsing dropping behaviors on a 1.26 server.
probe26 = copy.deepcopy(probe)
probe26["format_version"] = "1.26.20"
probe26["minecraft:entity"]["description"]["identifier"] = "navtest:probe26"
(OUT / "nav_probe26.json").write_text(json.dumps(probe26, indent=1), encoding="utf-8")
print("wrote", OUT / "nav_probe26.json")

# nowork: production clone, but the work group has no behavior.work (stroll only)
def mut_nowork(components, groups):
    groups["autocity:work"] = {"minecraft:behavior.random_stroll": dict(STROLL)}


data = build("navtest:nowork", mut_nowork)
(OUT / "nav_nowork.json").write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
print("wrote", OUT / "nav_nowork.json")
