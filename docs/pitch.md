# GlimmerFall Rumble — one-page pitch

**A fan crossover of Super Smash Bros and GlimmerFall.**
Prepared for GlimmerFall founder Ernst-William Hertz. Fan-made, non-commercial concept.

## The idea in one line

Fast platform fighting in the GlimmerFall universe: ring-out on floating stages, percent damage that feeds knockback, and a **Glimmer** meter that ends the fight with a Final Glimmer.

## Why this crossover works

Super Smash Bros gives players a fight they understand in ten seconds: hit the other fighter, grow the percent, knock them off the stage, hold your stocks. GlimmerFall gives that fight a home with its own look, words and worlds.

The Nexus is fractured. Seven worlds open through realm portals around one blue crystal. The fight happens on that crossroads, where Solari gold, Umbri violet, Terra green and Aether cyan light the dark.

The one rule above all: everything must feel like GlimmerFall.

- The battle resource is **Glimmer**.
- The money is **Tix**. Tix buys no power. The first version has no shop.
- The emblem is the **gold crown with a blue crystal**.
- The wordmark is **GLIMMER** in white and **FALL** in gold.
- No bolt symbol for a resource. Never a hidden system.

## Look and feel

Dark fantasy with glowing crystal light. Black, deep blue and gold. Clean, readable silhouettes so every hit is easy to follow.

Every Entity figure follows the real GlimmerFall art. Five are rendered from the official MOBA 3D models as small sprite sheets: Emberwing Courier, Solari Vanguard, The Seraph, Umbral Assassin and Void Stalker. The other five are drawn from their GlimmerFall cards: Crown Bearer from Solari Standard Bearer, plus Aether Sprite, Prism Courier, Bramble Stag and Granith Behemoth (Granite Behemoth). A player who knows the cards sees the same character.

Each Entity carries one realm with a small, visible trait:
- **Solari · Steady Guard** — Shield loses 15% less guard.
- **Aether · Flare Draw** — Special cooldown is 20% shorter.
- **Umbri · Quiet Step** — Dodge cooldown is 25% shorter.
- **Terra · Deep Roots** — takes 10% less knockback.

## The ten Entities in this version

- **Crown Bearer** (Solari) — balanced mascot in white and gold with a gold crown and tall sun banner, crystal shard Special.
- **The Seraph** (Solari) — fast air fighter, crystal wings and halo, arc dash Special.
- **Emberwing Courier** (Solari) — fast air courier with golden wings, burning shard Special.
- **Solari Vanguard** (Solari) — armored knight with gold sword and shield, steady spear, hard to move.
- **Aether Sprite** (Aether) — tiny floaty cyan fairy with big wings, quick flare dash Special.
- **Prism Courier** (Aether) — swift crystalline blue bird carrying a gold parcel, prism shard Special.
- **Umbral Assassin** (Umbri) — fast hooded shadow striker, shadow step Special.
- **Void Stalker** (Umbri) — spiky purple-black void beast with a long whip tail, void bolt Special.
- **Bramble Stag** (Terra) — heavy bark stag with huge antlers and golden leaves, thorn volley Special.
- **Granith Behemoth** (Terra) — colossal mossy stone golem with glowing gold eyes, boulder toss Special.

## The first two minutes

The first two minutes decide everything. A new player does not read a manual. They press **Play** and enter a guided first duel on The Nexus.

One idea at a time: Move, Jump, Light Attack, Strong Attack, Shield, Dodge, Special, Final Glimmer. A small card explains each idea as it happens and shows the exact keys bound right now. The training Seraph takes hits, fires a test bolt for Shield and Dodge, and gives the player room to try the Final Glimmer at full Glimmer. The lesson takes about two minutes and ends with a real results card.

Then the player goes to Versus, picks an Entity, and fights the CPU.

## Stages

Two stages are built now, picked on the Versus setup card:

1. **The Nexus (default)** — crossroads with four realm portals around a blue crystal. One flat main slab and three floating platforms. No hazards. The guided first duel and Practice stay here.
2. **The Ember Forge** — heat, sparks, hanging chains and old iron. A shorter main slab, two high side catwalks and a low center anvil platform. Two forge vents take turns: the active one glows and shows a dashed column for 1.5 s, then erupts for about 1 s. An eruption deals 9% and pops the fighter up and toward the center, once per eruption. Fair, readable, and never credited as a fighter KO.

### Later stages (full vision)

The other five worlds, added one at a time:

3. **The Shattered Crystal Hall** — crystal pillars that break under heavy hits.
4. **The Tournament Table** — a giant stone table where cups become platforms.
5. **The Forest of the Titans** — giant roots and moving leaf platforms.
6. **The Crypts, Floor One** — dark corridors, lantern light, a gate that opens on a hard launch.
7. **The Booster Box Chamber** — gold and black glow, card packs as breakable walls.

## Modes

- **Arena** — live two-player matches over the internet with the same rules as Versus. Create a room with a short code, join with a code, or use Quick Match. Both Ready starts the match; Rematch and Leave follow the results. If the other player leaves or drops, a plain message returns you to the lobby and nothing counts as a fake win.
- **Versus** — 1 player against the CPU, 3 stocks.
- **Guided first duel** — the short lesson described above.
- **Practice** — free play with hitboxes off, all 10 Entities selectable.
- Later: **The Path of Seven**, **Flow Trials** and **Training**.

## First playable scope (v0.1)

Built now: two stages (The Nexus and The Ember Forge with one simple vent hazard), a stage picker on Versus setup, ten playable Entities with four realm traits, 1 player vs CPU with 3 stocks, live two-player Arena over the internet with rooms, Quick Match, Rematch and plain leave/drop handling, Glimmer and Final Glimmer, Glimmer orbs, the 8-step guided duel on The Nexus with live key names, Practice on The Nexus with hitboxes off, keyboard with WASD defaults and one gamepad for Player 1. No touch buttons for fighting and no local second player.

Left for later: timed mode, the other five stages, cards as items, the Path of Seven, Flow Trials, Training, unlocks, music and voice. No 3D at runtime: the model-based figures are pre-rendered as small WebP sprite sheets. No story campaign. No monetization.

Every fighter and stage can be earned by playing. Nothing sold gives a power edge.

## Why build this first

This version proves the three things that matter most: the fight feels good, the stages look like GlimmerFall, and a new player can play within seconds. It runs in a browser on a desktop with no paid services and no build step.
