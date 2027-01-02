import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
test('minimap UI is a bounded opt-in patch and runtime scripts parse',()=>{
 const ui=JSON.parse(readFileSync(new URL('../resource_pack/ui/hud_screen.json',import.meta.url),'utf8'));
 assert.equal(ui.namespace,'hud');assert.equal(ui.hud_title_text,undefined);for(const path of ['hud_title_text/title_frame/title','hud_title_text/subtitle_frame/subtitle']){
 const m=ui[path].modifications[0];assert.equal(m.array_name,'bindings');assert.equal(m.operation,'insert_back');assert.ok(m.value.some(x=>x.source_property_name?.includes("not (#hud_subtitle_text_string = 'LanternMapHUD_v1')")));
 }
 const modifications=ui.root_panel.modifications;assert.deepEqual(modifications.map(m=>Object.keys(m.value)[0]),['lantern_minimap@hud.lantern_minimap_panel','memoria_battle@hud.memoria_battle_panel']);assert.ok(modifications.every(m=>m.array_name==='controls'&&m.operation==='insert_back'));
 assert.equal(ui.lantern_minimap_panel.anchor_to,'top_right');assert.deepEqual(ui.lantern_minimap_panel.size,[98,112]);assert.ok(ui.lantern_minimap_panel.bindings.some(x=>x.source_property_name?.includes("'LanternMapHUD_v1'")));
 const rich=ui.memoria_battle_panel;assert.equal(rich.anchor_to,'top_middle');assert.equal(rich.controls.length,14);
 for(let n=0;n<=12;n++){const gauge=rich.controls[n+1]['health_'+n];assert.ok(gauge.bindings.some(x=>x.source_property_name?.includes("'MemoriaBattleHUD_v1_"+n+"'")));const p=readFileSync(new URL('../resource_pack/'+gauge.texture+'.png',import.meta.url));assert.equal(p.readUInt32BE(16),256);assert.equal(p.readUInt32BE(20),16)}
 for(const key of ['hud_title_text/title_frame/title','hud_title_text/subtitle_frame/subtitle'])assert.ok(ui[key].modifications[0].value.some(x=>x.source_property_name?.includes("MemoriaBattleHUD_v1_12")));
 const grid=ui.lantern_minimap_panel.controls[1].lantern_minimap_grid;assert.equal(grid.color.join(','),'1,1,1');const png=readFileSync(new URL('../resource_pack/font/glyph_EA.png',import.meta.url));assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);assert.equal(grid.bindings[0].binding_name,'#hud_title_text_string');
 for(const n of ['minimap_runtime','minimap_rules','display_ja','traveler_map','main'])execFileSync(process.execPath,['--check',fileURLToPath(new URL('../behavior_pack/scripts/'+n+'.js',import.meta.url))])
});
