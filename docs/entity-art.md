# Entity figures: references and render pipeline

Every Entity figure in GlimmerFall Rumble now follows the real GlimmerFall art: the official MOBA 3D models and the GlimmerFall trading cards. The runtime loads only small WebP images and one extra JavaScript module. It does not load a 3D engine or any GLB file.

![All ten Entities with their new figures](screenshots/entities.png)

## Reference map

| Rumble Entity | Real reference | How it is drawn in Rumble |
| --- | --- | --- |
| Void Stalker | MOBA model `void-stalker.glb`; card Void Stalker AWK_026 | Sprite sheet + portrait rendered from `void-stalker.glb` |
| Umbral Assassin | MOBA model `umbri-thrall.glb`; card Umbral Assassin AWK_028 | Sprite sheet + portrait rendered from `umbri-thrall.glb` |
| Emberwing Courier | MOBA model `courier.glb`; card Emberwing Courier AWK_011 | Sprite sheet + portrait rendered from `courier.glb` |
| Solari Vanguard | MOBA model `vanguard.glb`; card Solari Vanguard AWK_001 | Sprite sheet + portrait rendered from `vanguard.glb` |
| The Seraph | MOBA model `seraph.glb`; Blazing Seraph AWK_155 / Citadel Seraph AWK_024 | Sprite sheet + portrait rendered from `seraph.glb` |
| Crown Bearer | Card Solari Standard Bearer AWK_131 (nearest real card) | Vector figure: gold crown, white-and-gold cloak, tall gold sun banner |
| Aether Sprite | Card Aether Sprite AWK_076 | Vector figure: glowing cyan fairy with big translucent wings |
| Prism Courier | Card Prism Courier AWK_086 | Vector figure: crystalline blue bird carrying a gold parcel |
| Bramble Stag | Card Bramble Stag AWK_072 | Vector figure: dark branch stag with huge antlers, golden leaves and teal glow |
| Granith Behemoth | Card Granite Behemoth AWK_053 | Vector figure: mossy stone golem with glowing gold eyes |

### Note on Void Stalker

The card art (AWK_026) shows a sleek black panther with one glowing pale eye and a long tail. The official MOBA 3D model (`void-stalker.glb`) is the spiky purple-black rift beast with a long whip tail and a purple glowing eye. Rumble uses the MOBA model render for Void Stalker, as the owner asked ("generate or use the moba 3d models"). The old Rumble figure, which matched neither, is gone. If the owner prefers the card's sleek panther in Rumble, replace `assets/sprites/stalker.webp` and `assets/portraits/stalker.webp` with panther art; the layout and frame positions below are the only contract.

## Sources

- MOBA models: <https://github.com/EWilliamHertz/moba>, branch `main`, folder `public/models/entities/`: `courier.glb`, `vanguard.glb`, `seraph.glb`, `umbri-thrall.glb`, `void-stalker.glb`. Each model has idle, walk, run, attack and death clips.
- MOBA reference stills and portraits: same repo, `public/images/entities/` and `public/images/entities/3d/`.
- Card art: <https://www.glimmerfalltcg.com/api/cards> (`image_url` per card) and card images for AWK_001, AWK_011, AWK_024, AWK_026, AWK_028, AWK_053, AWK_072, AWK_076, AWK_086, AWK_131 and AWK_155.

## Render settings

The five model Entities were rendered with three.js r170 in a temporary local page in desktop Chromium, using `GLTFLoader` with the Draco decoder from the MOBA repo (`public/draco/`). Each model was normalised to 1.95 units tall with its feet at y = 0 and centred on x/z. Lighting: `RoomEnvironment` (PMREM, intensity 0.55), a hemisphere light (sky `#bcd8f2`, ground `#1c2836`, 2.1), a warm key light (2.7), a blue-violet rim light (0.85) and a soft ambient fill. ACES Filmic tone mapping, sRGB output, transparent background. Materials were boosted (`envMapIntensity` 1.25, metalness capped at 0.92, roughness floor 0.28); the two dark Umbri models also got exposure 1.3 and an emissive/colour boost of 1.8 so the purple details read on the dark stages.

| Model | Rotation Y (rad) | Exposure | Camera half-height (ortho) | Camera centre (x, y) |
| --- | --- | --- | --- | --- |
| `courier.glb` | 1.15 | 1.1 | 1.55 | (0, 1.05) |
| `vanguard.glb` | 1.05 | 1.1 | 1.35 | (0, 1.05) |
| `seraph.glb` | 1.1 | 1.0 | 1.4 | (0, 1.05) |
| `umbri-thrall.glb` | 1.25 | 1.3 | 1.55 | (0, 1.05) |
| `void-stalker.glb` | 1.45 | 1.3 | 1.85 | (0, 1.05) |

Portraits use the same rotation and exposure, a 192 px square, camera y 1.48 and half-height 0.72 for the four humanoids; Void Stalker uses camera x 1.12, y 1.27, half-height 0.63 to frame the head and glowing eye.

## Sprite sheet layout

All sheets are 1344 × 384 px WebP (quality 0.92): 7 columns × 2 rows of 192 px cells.

| Frames | Clip | Timing |
| --- | --- | --- |
| 0–3 (row 1, columns 1–4) | Idle `human_000090` (8.33 s) | 0%, 25%, 50%, 75% of the clip |
| 4–9 (row 1 columns 5–7, row 2 columns 1–3) | Run `human_000067` (1.07 s) | k/6 of the clip for k = 0..5 |
| 10–13 (row 2, columns 4–7) | Attack `human_000004` when present (`vanguard`, `void-stalker`), else `human_000064` | 12%, 40%, 66%, 86% of the clip |

`src/figures.js` picks a frame from the fighter state:

- Attack, Strong, Special or Final Glimmer: frames 10–13 by time through the move.
- Hitstun or Guard Break: idle frames, faster cycle.
- Shield or Dodge: frame 0.
- Airborne: run frame 7 rising, frame 8 falling.
- Ground run: frames 4–9 by `anim`.
- Idle: frames 0–3 by `anim`.

Each sprite is drawn at the feet with a per-Entity visual height (Emberwing 98 px, Vanguard 98 px, Seraph 98 px, Umbral Assassin 96 px, Void Stalker 74 px) and a soft vector fallback silhouette if the image has not finished loading. The HUD icon and select card use `assets/portraits/<id>.webp` clipped to a circle.

## Card-drawn figures

The five Entities without a matching MOBA model are vector figures in `src/figures.js`. Each has idle, run, air, Shield, Dodge, hit, attack (light, strong, Special) and Final Glimmer poses, drawn with Canvas 2D paths, gradients and small additive glows:

- **Crown Bearer** (`drawCrownBearer`): gold crown with blue crystal, white cloak with gold trim, white-and-gold tabard, gold breastplate and a tall gold pole banner with a sun emblem. The banner swings for attacks.
- **Aether Sprite** (`drawAetherSprite`): glowing cyan fairy, four translucent wings, big dark-blue eyes, trailing sparkles and a palm flare.
- **Prism Courier** (`drawPrismCourier`): faceted crystal blue bird with translucent crystal wings, long crystal tail feathers, gold beak, and a isometric gold parcel with straps and a blue gem on its back.
- **Bramble Stag** (`drawBrambleStag`): bark body and legs, glowing teal eye, huge branching antlers with gold leaves, teal wind ribbons and an attack lunge.
- **Granith Behemoth** (`drawGranith`): mossy stone boulder body, heavy arms and fists, small head with glowing gold eyes, moss caps and cracks; the front arm swings for attacks.

Attack arcs use the Entity glow colour. Ghosts (dodge afterimages) draw the same figure at low alpha.

## File sizes shipped

| File | Bytes |
| --- | --- |
| `assets/sprites/emberwing.webp` | 45,260 |
| `assets/sprites/vanguard.webp` | 56,230 |
| `assets/sprites/seraph.webp` | 45,310 |
| `assets/sprites/assassin.webp` | 80,608 |
| `assets/sprites/stalker.webp` | 67,476 |
| `assets/portraits/emberwing.webp` | 6,878 |
| `assets/portraits/vanguard.webp` | 6,298 |
| `assets/portraits/seraph.webp` | 5,750 |
| `assets/portraits/assassin.webp` | 10,540 |
| `assets/portraits/stalker.webp` | 11,358 |
| **All new images** | **335,708** |
| `src/figures.js` (gzip) | about 11,300 |

All new image files total about 336 KB. `scripts/build-public.mjs` copies `assets/sprites` and `assets/portraits` into `dist/`.

## How to change a sheet later

1. Edit the temporary renderer or replace the WebP files directly. Keep the 7 × 2 grid of 192 px cells; if you replace a whole sheet with new art, keep idle in 0–3, run in 4–9 and attack in 10–13.
2. If a character's proportions change, update `height` (and, for a new camera, `half`) in `SPRITE_CONFIG` in `src/figures.js`.
3. Portrait files are square 192 px images; the HUD and select card crop the centre circle.
4. Run `npm run build` and refresh the Chromium screenshots.
