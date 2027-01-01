# v0.37.0 companion access and battle health

- Normal use of binding whistle opens direct companion selection; swing toggles summon/recall. Wild target capture remains first priority. Selecting the same verified live companion does not refresh health.
- A real companion death persists a per-creature 30-second recoverUntil timestamp in the world ledger, clears the active selection atomically and makes remaining time visible. Other companions can be selected; ordinary recall does not trigger recovery. Trade, reconnect and restart retain the deadline.
- Names of companions, trial guardian and ocean threat show a second-line 10-segment actual HP bar (green/yellow/red), updated only if changed. Existing combat HUD remains unchanged. iOS rendered glyphs/color and menu taps still require device testing.
- In a shrine battle, switching companion changes the enrolled creature identifier and clears its former summon-hit proof; player-hit proof stays, and a hit by the new living companion is required for victory credit.
- Unit tests cover recovery, trade, expiry, menu and health tags, and trial membership switch. Isolated actual BDS QA37_PASS uses normal item and air-swing native inputs, switch selection adapter, HP 2 red nameTag, native death, immediate refusal, alternative living companion, reconnect, restart, and recovery after the deadline.

- QA36_PASS (v0.37 regression) verifies guardian full green/half yellow HP tag, two-player entrance/start/seal, in-arena companion switch to a new enrolled CID, actual two-player co-battle victory with new CID, old victory retained, exit/replay and restart-safe abandonment.
