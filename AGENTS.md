# Repository development instructions

- The only current game is prototype_v2/ (Lantern Map). Start with its README and docs/DEVELOPER_HANDOFF.md, then the relevant GitHub issue (#21 is the roadmap).
- Do not revive or import the superseded well-water prototype. Adopt design ideas only via docs/INHERITED_IDEAS.md and current requirements.
- Keep generated assets reproducible through build.py; run unit, Python and isolated real BDS verification. Do not embed test fixtures into production packs.
- Maintain persistent IDs and ledgers; do not infer success from chat text or unloaded state. Validate actual player/NPC/entity and block outcomes.
- Never run setup on an existing world or publish secrets, real player data or production connection details. Deployment uses validated copy/backup/rollback; coordinate with the project owner and avoid concurrent live operations.
- Keep the roadmap/issue evidence up to date; incomplete issues remain open.
