# Stage sheet — The Ember Forge

**Legal form:** one short main slab, two high side catwalks, one low center anvil platform, and two forge vents that alternate.
**Fantasy:** an old crucible under the mountain, where iron glows and the forge never fully sleeps.
**Where it is used:** Versus only, picked on the setup card. The Nexus stays the default. The guided first duel and Practice always stay on The Nexus.

![The Ember Forge with the left vent in warning](screenshots/versus-forge-warning.png)

## Layout

All positions are in the game's 1280 × 720 drawing space. Fighters stand with their feet on a platform's top edge.

| Piece | X range | Top Y | Notes |
| --- | --- | --- | --- |
| Main slab | 330 to 950 (620 wide) | 552 | Dark iron-stone slab with a hot top line, ember seams, rivets and gold-iron corner caps |
| Left catwalk | 170 to 370 (200 wide) | 384 | One-way soft platform, held by two chains from above |
| Right catwalk | 910 to 1110 (200 wide) | 384 | One-way soft platform, held by two chains from above |
| Center anvil | 540 to 740 (200 wide) | 448 | One-way soft platform, low over the main slab, with anvil horns on both ends |

The side catwalks are higher and wider than The Nexus side platforms, and they sit mostly outside the main slab. The center platform is much lower than The Nexus top platform, so the middle of the stage is a step, not a tower.

**Platform rules**

- All three floating platforms are one-way: fighters jump up through them and land from above.
- Press down on a floating platform to drop through it. On a keyboard that is the bound Down key, S by default. On a gamepad it is Down. Press it again in the air to fast-fall.
- Fighters can move through each other. There are no ledges to grab.

## Blast zones and spawns

The blast zones, spawn points and respawn point match The Nexus, so recovery distances stay familiar.

| Zone | Position |
| --- | --- |
| Left blast | x = −190 |
| Right blast | x = 1470 |
| Top blast | y = −250 |
| Bottom blast | y = 900 |

- Starting spawns: Player 1 at (490, 552) facing right; the CPU opponent at (790, 552) facing left. Both start clear of the vents.
- Respawn in Versus: top center at (648, 140) and (632, 140), falling onto the center anvil platform with 2.0 s of invulnerability and 0% damage.
- Falling out removes one stock in Versus.

## Glimmer orb spots

A Glimmer orb gives 22 Glimmer. Up to two are on stage at once. A new one appears every 3.1 to 4.2 seconds when there is room. Orbs cannot be collected at 100 Glimmer.

| Spot | Position | Where it floats |
| --- | --- | --- |
| 1 | (640, 404) | Just above the center anvil |
| 2 | (270, 340) | Above the left catwalk |
| 3 | (1010, 340) | Above the right catwalk |
| 4 | (470, 502) | Over the left half of the main slab |
| 5 | (810, 502) | Over the right half of the main slab |
| 6 | (640, 502) | Over the center of the main slab |

## Hazard — Forge Vents

Two round vent grates sit on the main slab at **x = 400** and **x = 880**, both at **y = 552**. They never fire together. The vents take turns in a fixed order: left, right, left, right.

| Phase | Time | What the player sees and hears |
| --- | --- | --- |
| Rest | 3.4 s (first rest 1.8 s) | Dormant grate with a faint orange glow. No danger. |
| Warning | 1.5 s | The next vent brightens. A dashed column shows the exact eruption size (54 px wide, 132 px tall), a gold ring closes on the floor, small embers rise, the label **VENT** sits above the column, and a low warning sound plays. |
| Eruption | 1.05 s | A bright layered flame column fills the marked space, with a white-hot core, a base glow, flying sparks, a ring effect and a small screen shake. |

**What a hit does**

- A fighter inside the column takes **9%** damage and is popped upward, with a small push toward the center of the stage (0.28 × the knockback value). Knockback is 300 + 1.25 × the fighter's percent after the hit.
- Each fighter can be hit only once per eruption. Invulnerable fighters (respawn or Dodge) are not hit.
- **Shield** blocks the vent. It costs 18 × the fighter's guard effort from guard, counts as a block, and adds no percent.
- A vent hit is **not credited to the other fighter**. If the vent knocks a fighter out, the other fighter gets no KO credit.
- The column is 132 px tall. A single jump clears it, and a fighter can also step out to the side during the 1.5 s warning.

The hazard never fires in the guided duel or Practice, because those always run on The Nexus.

## Art and mood

- **Palette:** furnace black `#080304` to ember brown `#2a0f08`, iron `#33201a` and `#5b3b2e`, hot orange `#ff9a3c` and amber `#ffb347`, bright flame `#fff0c2`, and GlimmerFall gold `#e9b949` and `#ffd76a`.
- **Background:** a warm brick furnace hall with a great arched furnace mouth in the center, iron bars across the glow, slow ember clouds, four chains holding the side catwalks, dark side anvils on the far floor and warm drifting motes. Unlike The Nexus, there are no portals and no blue crystal; the light comes from the furnace.
- **Main slab:** dark iron-stone with a warm top surface, a bright hot top line, glowing ember diamonds and rivets on the front face, gold-iron corner caps and four glowing supports below.
- **Soft platforms:** dark iron plates with a hot top line and rivets. The side catwalks have hanging iron rings; the center anvil has anvil horns on both ends.
- **Vents:** round iron grates with three bars and an orange inner glow. During a warning they sit inside the closing gold ring; during an eruption the flame column and sparks sit in front of the fighters so the danger is easy to read.

## Why it is a fair second stage

- The warning lasts 1.5 s and shows the exact width and height of the eruption before any damage happens.
- The ring, dashed column, label and sound all point at the same vent.
- A vent hit is small: 9% and a short upward pop toward the center. It does not launch a fighter sideways toward a blast zone.
- The two vents never fire together, and the next vent always alternates, so the pattern is easy to learn.
- Both spawn points start 90 px away from the nearest vent, and the first rest is 1.8 s.
- Shield and Dodge work on the vent the same way they work on a fighter hit.

## Checked

- Vent warning, eruption and rest cycle: rest > warn > erupt; vent order 0 > 1 > 0 > 1.
- Standing in a vent during an eruption added 9% and popped the fighter up.
- Holding Shield through an eruption kept percent at 0, counted 1 block, and spent guard.
- Headless CPU check: all 10 Entities as the CPU beat an idle Player 1 on The Ember Forge, 10/10 wins, 0 timeouts, 0 CPU self-falls.
- Desktop Chromium: stage pick on the setup card, a full Versus match on The Ember Forge to the results card, Pause on The Ember Forge, the vent warning and eruption on screen, and the guided duel start on The Nexus.

![The Ember Forge with the left vent erupting](screenshots/versus-forge.png)
![Versus results on The Ember Forge](screenshots/versus-forge-results.png)
