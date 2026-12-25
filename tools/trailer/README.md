# Steam trailer (65 s, 1080p30)

1. Serve the web build: `node tools/build.mjs && (cd www && python3 -m http.server 8093)`.
2. Record table scenes in slow motion with a seeded RNG (frames go to `raw/<scene>/`):
   `node rec_bj.mjs 3`, `node rec_rou.mjs 11`, `node rec_craps.mjs 3`, `node rec_bac.mjs 1`, `node rec_slot.mjs 5`, `node rec_story.mjs`, `node still_lesson.mjs`.
3. Captions: `python3 render_ovl.py` (game fonts, transparent PNGs in `ovl/`).
4. `python3 render.py preview` (contact sheet), then `python3 render.py render` (one mp4 per segment in `seg/`).
5. Audio: `python3 mix.py timeline.json mix.wav` (music: Maple Leaf Rag arrangement from the poker game's CC0/public-domain music set, plus the game's SFX).
6. `python3 render.py join` → `trailer_1080p.mp4`.

Scripts assume they run from a scratch folder (default `/home/claude/trailer`).
