#!/usr/bin/env python3
"""Generate the exp3 (3-plan comparison) entity definitions.

plan1 (案1 現行): faithful clone of the CURRENT production resident
  (post-celebrate-fix autocity:resident, scheduler removed; the harness
  script drives the phase events). skin_id 0 (アオイ).
plan2 (案2 操舵): same body, but the phase component groups carry ONLY a
  variant marker (5=work / 6=gather / 7=sleep). No locomotion behavior at
  all: the harness script steers it to the phase destination by velocity
  (the diag creatures' proven method), opens the house door by block
  permutation, and hop-assists at 1-block steps. skin_id 3 (カイト).
"""
import copy
import json
import pathlib

OUT = pathlib.Path(__file__).parent / "bp" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

BASE_COMPONENTS = {
    "minecraft:behavior.float": {"priority": 0},
    "minecraft:behavior.panic": {"priority": 1, "speed_multiplier": 1.25},
    "minecraft:behavior.mount_pathing": {"priority": 2},
    "minecraft:behavior.trade_interest": {"priority": 7},
    "minecraft:behavior.look_at_player": {"look_distance": 6.0, "priority": 8},
    "minecraft:behavior.random_look_around": {"priority": 9},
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
    "minecraft:persistent": {},
    "minecraft:physics": {},
    "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
    "minecraft:type_family": {"family": ["villager", "exp3_resident", "mob"]},
}

EVENTS = {
    "autocity:start_work": {
        "add": {"component_groups": ["autocity:work"]},
        "remove": {"component_groups": ["autocity:gather", "autocity:sleep", "autocity:home_stay"]},
    },
    "autocity:start_gather": {
        "add": {"component_groups": ["autocity:gather"]},
        "remove": {"component_groups": ["autocity:work", "autocity:sleep", "autocity:home_stay"]},
    },
    "autocity:start_sleep": {
        "add": {"component_groups": ["autocity:sleep"]},
        "remove": {"component_groups": ["autocity:work", "autocity:gather", "autocity:home_stay"]},
    },
    "autocity:start_home_stay": {
        "add": {"component_groups": ["autocity:home_stay"]},
        "remove": {"component_groups": ["autocity:work", "autocity:gather", "autocity:sleep"]},
    },
    "minecraft:entity_spawned": {"add": {"component_groups": ["autocity:work"]}},
}


def plan1() -> dict:
    components = copy.deepcopy(BASE_COMPONENTS)
    components["minecraft:variant"] = {"value": 0}
    components["minecraft:skin_id"] = {"value": 0}
    groups = {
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
                "mingle_partner_types": ["navtest:plan1"],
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
    return {
        "format_version": "1.21.0",
        "minecraft:entity": {
            "description": {"identifier": "navtest:plan1", "is_spawnable": True, "is_summonable": True},
            "component_groups": groups,
            "components": components,
            "events": EVENTS,
        },
    }


def plan2() -> dict:
    components = copy.deepcopy(BASE_COMPONENTS)
    components["minecraft:variant"] = {"value": 0}
    components["minecraft:skin_id"] = {"value": 3}
    # Marker-only groups: variant tells the script (and an observer reading
    # logs) which phase the body is in. No behavior moves the body.
    groups = {
        "autocity:work": {"minecraft:variant": {"value": 5}},
        "autocity:gather": {"minecraft:variant": {"value": 6}},
        "autocity:sleep": {"minecraft:variant": {"value": 7}},
        "autocity:home_stay": {"minecraft:variant": {"value": 8}},
    }
    return {
        "format_version": "1.21.0",
        "minecraft:entity": {
            "description": {"identifier": "navtest:plan2", "is_spawnable": True, "is_summonable": True},
            "component_groups": groups,
            "components": components,
            "events": EVENTS,
        },
    }


for name, data in {"plan1": plan1(), "plan2": plan2()}.items():
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", path)
