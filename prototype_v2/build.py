"""Generate deterministic original art, then build a standalone .mcaddon and BDS pack bundle."""
import json, shutil, subprocess, sys, zipfile
from pathlib import Path
here=Path(__file__).resolve().parent
subprocess.run([sys.executable,str(here/"tools/generate_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_work_particles.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_outer.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_machinery.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_treasure.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ecology.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_interior.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_system_menu.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_home_interior.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_opening.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_drain.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_field.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_highland.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_trial.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_region.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_coast_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_coast.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ocean_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ocean.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_music.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_east_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_east.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_sluice_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_sluice.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_tutorial_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_tutorial.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_scenic_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_alchemy.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_market_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_inn_workshop_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_shrine_seal.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_merchant_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_whistle_variants.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ground_tile.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ground_village.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_village_residents.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_northwood_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ground_northwood.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ground_reed_basin.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_eastway_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_ground_eastway.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_archive_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_northwood_archive.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_camp_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_northwood_life_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/plan_northwood_life.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_camp.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_cistern_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_cistern.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_reed_life_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/plan_reed_life.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_mine_assets.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_mine.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_sky_basin.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/generate_exploration_mask.py")],cwd=here,check=True)
subprocess.run([sys.executable,str(here/"tools/localize_display.py")],cwd=here,check=True)
out=here/"dist"
out.mkdir(exist_ok=True)
bp=here/"behavior_pack";rp=here/"resource_pack"
def pack(src,target):
    with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED) as z:
        for p in sorted(src.rglob("*")):
            if p.is_file():z.write(p,p.relative_to(src).as_posix())
for src,name in [(bp,"lantern_map_bp"),(rp,"lantern_map_rp")]:
    pack(src,out/(name+".mcpack"))
    root=out/"bds"/src.name/"lantern_map"
    shutil.copytree(src,root,dirs_exist_ok=True)
with zipfile.ZipFile(out/"lantern_map_prototype.mcaddon","w",compression=zipfile.ZIP_DEFLATED) as z:
    for name in ("lantern_map_bp.mcpack","lantern_map_rp.mcpack"):z.write(out/name,name)
world=out/"bds"/"worlds"/"lantern_map_scratch"
world.mkdir(parents=True,exist_ok=True)
for src,name in [(bp,"world_behavior_packs.json"),(rp,"world_resource_packs.json")]:
    manifest=json.loads((src/"manifest.json").read_text(encoding="utf-8")); h=manifest["header"]
    (world/name).write_text(json.dumps([{"pack_id":h["uuid"],"version":h["version"]}],indent=2),encoding="utf-8")
print("Built",out/"lantern_map_prototype.mcaddon")
