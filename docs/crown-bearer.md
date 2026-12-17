# Fighter sheet — Crown Bearer

**Role:** balanced mascot fighter. Easy for new players.
**Realm:** Solari. **Trait:** Steady Guard — Shield loses 15% less guard.
**Look:** the Solari Standard Bearer card (AWK_131): gold crown with a blue crystal, white-and-gold cloak, white-and-gold tabard with a gold breastplate, and a tall gold pole banner with a sun emblem. Readable at a glance in white, gold, crystal blue and warm brown. The banner swings for melee attacks.

## Base stats

| Stat | Value |
| --- | --- |
| Weight | 102 (Seraph is 86) |
| Run speed | 355 px/s |
| Air speed | 305 px/s |
| Ground / air acceleration | 2900 / 2250 px/s² |
| Gravity | 2000 px/s² |
| Jump / double jump | 825 / 765 px/s |
| Max fall speed | 780 px/s |
| Guard cost factor | 0.85 (takes 15% less guard from blocks) |
| Guard recovery | 24 guard per second after a short delay |

## Moves

Knockback = (base + percent after the hit × scale) × (100 / target weight). Launch speed is in px/s.

| Move | Input | Damage | Base / scale | Angle | Reach | Timing | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Crown Slash** (Light) | J / X | 6% | 230 / 3.4 | 36° | 84 px | 0.34 s total, active 0.09–0.18 s | Fast poke and combo starter. Gives 8 Glimmer per hit. |
| **Gilded Cleave** (Strong) | K / Y | 15% | 430 / 7.6 | 38° | 108 px | 0.60 s total, active 0.20–0.31 s | Slow, heavy kill move. Huge gold-and-blue arc. |
| **Sovereign Shard** (Special) | L / B | 8% | 260 / 4.4 | 32° | Shard, 760 px/s | 0.50 s total, cast at 0.16 s, cooldown 0.62 s | Fires a crystal shard forward. Life 1.35 s. Gives 11 Glimmer per hit. |
| **Crownfall** (Final Glimmer) | O / RT, at 100 Glimmer | 24% | 620 / 10.5 | Radial away from the burst | Radius 198 px | 0.96 s total, burst 0.28–0.42 s | Spends all 100 Glimmer. Invulnerable during the burst startup. Big gold-and-blue nova. |

## Feel

- The Crown Bearer is the “learn the game on me” fighter: average speed, sturdy weight, and two simple routes.
- **Ground plan:** poke with Crown Slash, push the opponent toward the edge with Gilded Cleave, or catch a landing with Sovereign Shard.
- **Air plan:** decent air speed and a high second jump. Attacks keep some air momentum, so jump-in Crown Slash works.
- **Glimmer plan:** two Strong hits and a few pokes fill Glimmer quickly. Crownfall is a close-range burst. It is strongest as a punish after a blocked hit or a whiffed Strong attack.
- **Weakness:** no projectile recovery. If knocked far below the stage, the double jump is the only way back. Recover early.

## Solari realm trait

**Steady Guard.** Every blocked hit costs the Crown Bearer 15% less guard. A Light block costs 13.6 guard instead of 16. This is a small, visible difference. It is shown on the setup card and the HUD shows the Solari name.

## Guard and shield

- Hold Shield on the ground to block all damage. A blocked hit adds no percent.
- Holding Shield spends 6.5 guard per second. A blocked hit spends extra guard: Light 16, Strong 30, Special 24, Final 55, before the Solari reduction.
- Guard recovers at 24 per second after a short delay.
- At zero guard the Crown Bearer suffers a **Guard Break** and is stunned for about 1.15 s.
- The shield arc in front is brighter with more guard and shows cracks below about a third.

## Glimmer and orbs

- Each point of damage dealt gives 1.35 Glimmer. Each Glimmer orb gives 22.
- Glimmer is kept between stocks.
- Final Glimmer needs the full 100 and consumes it.
- The HUD shows the word **GLIMMER**, the exact number from 0 to 100, and **FINAL READY** when full. The fighter also gets a gold ring and a FINAL READY tag.

## Counterplay and tuning notes

- Crownfall is a radial burst. Dodge through it or block it. A blocked Final costs 46.75 guard before the Solari reduction, so it can break a low shield.
- Gilded Cleave is punishable on shield. Its arc is wide but slow.
- The Seraph can outrun the Crown Bearer in the air. The Crown Bearer wins by holding center stage and using the shard to stop approaches.

## Palette

| Use | Color |
| --- | --- |
| Cloak, tabard | `#fffdf4`, `#f0e4c6`, `#d8c49a` |
| Gold armor, crown, banner | `#fff0b0`, `#f0bd4c`, `#e9b949`, `#9a651d` |
| Crystal and crown gem | `#8fe6ff`, `#1d62c8` |
| Banner cloth and sun emblem | `#fff6dc`, `#ffd76a`, `#b8791f` |
| Accent glow | `#ffd76a` |
