# Stage sheet — The Nexus

**Legal form:** one flat main platform and three floating platforms. No hazards.
**Fantasy:** the crossroads of the fractured Nexus, where the four realm portals gather around one blue crystal.
**Where it is used:** the default stage. The guided first duel and Practice always use The Nexus. The second stage is [The Ember Forge](ember-forge.md), picked on the Versus setup card.

![The Nexus in a guided duel](screenshots/guided.png)

## Layout

All positions are in the game's 1280 × 720 drawing space. Fighters stand with their feet on a platform's top edge.

| Piece | X range | Top Y | Notes |
| --- | --- | --- | --- |
| Main platform | 310 to 970 (660 wide) | 552 | Flat stone slab with gold trim, blue runes and hanging crystal fins |
| Left platform | 180 to 390 (210 wide) | 412 | One-way soft platform |
| Right platform | 890 to 1100 (210 wide) | 412 | One-way soft platform |
| Center top platform | 535 to 745 (210 wide) | 292 | One-way soft platform, directly under the Nexus crystal |

**Platform rules in v0.1**

- All three floating platforms are one-way: fighters jump up through them and land from above.
- Press down on a floating platform to drop through it. On a keyboard that is the bound Down key, S by default. On a gamepad it is Down. Press it again in the air to fast-fall.
- Fighters can move through each other. There are no ledges to grab.

## Blast zones and spawns

| Zone | Position |
| --- | --- |
| Left blast | x = −190 |
| Right blast | x = 1470 |
| Top blast | y = −250 |
| Bottom blast | y = 900 |

- Starting spawns: Player 1 at (490, 552) facing right; the CPU opponent at (790, 552) facing left.
- Respawn in Versus: top center at (648, 140) and (632, 140), falling onto the top platform with 2.0 s of invulnerability and 0% damage.
- Respawn in Practice and the Guided Duel: back at the starting spawns on the main platform, with the Guided Duel resetting both fighters for the next step.
- Falling out removes one stock in Versus. In Practice and the Guided Duel, stocks are kept.

## Glimmer orb spots

A Glimmer orb gives 22 Glimmer. Up to two are on stage at once. A new one appears every 3.1 to 4.2 seconds when there is room. Orbs cannot be collected at 100 Glimmer.

| Spot | Position | Where it floats |
| --- | --- | --- |
| 1 | (640, 252) | Above the center top platform, under the crystal |
| 2 | (285, 376) | Above the left platform |
| 3 | (995, 376) | Above the right platform |
| 4 | (470, 502) | Over the left half of the main platform |
| 5 | (810, 502) | Over the right half of the main platform |
| 6 | (640, 502) | Over the center of the main platform |

## Art and mood

- **Palette:** black `#02040e`, deep blue `#07122e` to `#0c1c44`, gold `#e9b949` and `#ffd76a`, crystal blue `#3fa9ff` and `#bfe9ff`.
- **The blue crystal:** floats at about (640, 250) above the center platform. It has a bright blue aura, rising light shafts, a gold halo ring and three orbiting shards.
- **Four realm portals** around the stage. Each has a stone ring, a colored vortex, the official realm faction icon inside the vortex, orbiting sparks and a spaced realm label:
  - **SOLARI** gold at (158, 230), upper left.
  - **AETHER** cyan at (1122, 230), upper right.
  - **TERRA** green at (74, 494), lower left.
  - **UMBRI** violet at (1206, 494), lower right.
- **Background:** a dark blue star field, faint fracture lines across the sky, slow arcane rings under the stage and drifting gold and blue motes.
- **Main slab:** layered dark stone, a bright gold top edge, a pulsing blue rune row on the front face, gold corner caps and four blue crystal supports below.
- **Soft platforms:** dark stone with a gold top line, small blue runes, a blue under-glow and a hanging crystal at each end.

## Why it is a good first stage

- The flat main platform makes the guided duel simple: the mark, the Seraph and every lesson share one floor.
- The three platforms give vertical play for air fighters, shard Specials and drop-through attacks.
- The layout fits one fixed screen. Players can always see both fighters and the blast edges.
- No hazards, no moving parts in v0.1, and no hidden changes.

## Full vision (not in v0.1)

In the full stage concept, the four Nexus portals pulse and swap the center platform position. In this first playable the portals glow and animate, but the platform stays still so the guided duel and balance stay predictable. The swap is planned for a later build.

## Sound

No music or third-party sound. The game uses short code-made effects for hits, jumps, blocks, orbs, Guard Break, ring-outs and Final Glimmer.
