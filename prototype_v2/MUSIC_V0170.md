# v0.17.0 — Original score / personal music director

Five environments (sky town, field, ground harbor, sea, danger), each with two original arrangements, 377 seconds total. These are independently composed chamber-orchestral pieces using deterministic original MIDI-like note events and synthesized timbres; no third-party song, theme, samples or recordings. Rebuild with `python build.py` (numpy 2.0.2). WAV PCM16 mono 22050 Hz, music category, streamed; sound assets are generated, not committed.

Music director checks once per second per connected player. Danger takes precedence; ordinary transitions require 3 seconds of stable scene. Stop before play, independent volume/persistence by normalized player principal, no repeated command while a track is active, staggered silence between tracks. Adventure Journal > Other > Music Settings (0/30/60/100%), chat fallback 音楽:0/30/60/100. No system volume, no API requests. Native Bedrock per-player playMusic/stopMusic; cannot infer client audio output from server call success. Existing effects retained. Apple's Bedrock client playback, actual sound balance, vanilla music interaction and subjective taste remain human-playtest checks. The setting controls the custom score; vanilla automatic playback is platform-dependent.

Tests: music rules, independent preference, invalid state, failures and cooldown; isolated BDS simulated-player scene transition, independent mute/loud, departure/restart. Existing terrain/asset regressions, deterministic audio samples. 
Official API: https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/player and https://learn.microsoft.com/minecraft/creator/documents/addcustomsounds.

