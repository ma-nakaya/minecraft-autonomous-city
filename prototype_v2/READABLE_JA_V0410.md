# v0.41.0 Japanese readability: system-wide display boundary

- User feedback: very early setting relied too heavily on hard-to-read kanji. Keep original story and IDs, but use simple names and action wording in the actual display. A shared `tools/readable_ja.json` glossary builds `readable_terms.js` and applies the same replacement to Japanese resource pack translations, never to keys.
- Common examples: 風紋土→風の土、霞硝子→すりガラス、結び笛→召喚の笛、旧宿場→古い町、導水弁→水路バルブ、祠→ほこら、薄霞花→カスミ花、琥根草→コハク草、旅糧→携帯食、芽蹄→メテ、裂穹→レッキュウ、採食探索→落ち枝さがし。
- Chat notifications, action bar, battle titles/subtitles, entity health nametags and action/modal forms now go through the same display-only helper. Commands, IDs, in-world coordinates, storage and recipe data are not translated. Form selection order, textures, raw message keys, original input/defaults, and old commands are preserved. Friendly aliases for カスミ, 落ち枝さがし and related companion controls retain access.
- This is a whole-output boundary plus a curated first glossary, not a claim that every remaining sentence is perfect. Continue context-aware revisions from actual player feedback; iOS appearance still requires device review.

- Regression QA: actual two-player BDS native whistle/menu request, old/new alias equivalence, actual companion name tag, hunger and food/rest, shop and resident interaction; no runtime errors. Actual shrine central start, readable guardian name with actual HP, 2-person seal, in-battle summon switch, co-battle victory, preserved prior victory and restart/replay/abandonment. Node320/Python12/build.
