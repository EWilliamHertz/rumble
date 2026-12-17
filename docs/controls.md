# Control scheme

The controls work on a keyboard or a standard gamepad for Player 1. Every action has a default key. You can change any key in **Controls & Keys**. There are no touch buttons and no local second player.

## Player 1 — keyboard

The default movement set is **W A S D**.

| Action | Key | What it does |
| --- | --- | --- |
| Move | A / D | Walk left or right. In the air, moves left or right. |
| Jump | W | Ground jump. Press again in the air for one double jump. |
| Down | S | Press once on a floating platform to drop through it. Fast fall when pressed in the air. |
| Light attack | J | Fast light attack. |
| Strong attack | K | Slow, heavy strong attack. |
| Special | L | Each Entity has its own Special. |
| Shield | U (hold) | Guard on the ground. Blocks all damage and spends guard. |
| Dodge | I | Short dash with a moment of invulnerability. |
| Final Glimmer | O | Available only at 100 Glimmer. Spends the full meter. |
| Pause | Esc | Opens Pause. Esc again resumes. |

## Change your keys (keybinds)

Every button and action has a default key. The key table above are the defaults.

1. Open **Controls & Keys** from the main menu, the Versus setup card, or the Pause card.
2. Find an action in the **Player 1 · Keyboard** table.
3. Select **Change**, then press the key you want. Press **Esc** to cancel.
4. If the new key is already used by another action, the two actions swap keys.
5. Your keys are saved in this browser on this device. **Reset defaults** puts every key back.

Esc cannot be rebound, because it always opens Pause and closes cards. Tab is also reserved. Gamepad buttons have a fixed layout; the keyboard binds apply to the same actions.

The guided first duel shows your exact current keys on each step. The step text and the key chip both use the live binds, and the note on the card says: "These are your current keys. Change any key in Controls." For example, with default keys the Move step says "Hold A or D to walk to the gold mark." with the chip "A / D". If you bind Move left to Q, it says "Hold Q or D to walk to the gold mark." with the chip "Q / D".

## Gamepad

Any standard gamepad that the browser reports works for Player 1. Only the first connected gamepad is used. Gamepad buttons are fixed and cannot be rebound.

| Action | Button |
| --- | --- |
| Move | Left stick or D-pad |
| Jump / double jump | A (Cross) |
| Down | Down on the stick or D-pad |
| Light attack | X (Square) |
| Strong attack | Y (Triangle) |
| Special | B (Circle) |
| Shield | RB / R1, hold |
| Dodge | LB / L1 |
| Final Glimmer | RT / R2 (LT / L2 also works) |
| Pause / resume | Start |

If a browser asks for a button press before it lists a controller, press any button on the gamepad once.

## Pause button

The **Pause** button is at the top center of the stage. Pressing it opens Pause with Controls & Keys, Menu, Restart and Resume. You can also press Esc or gamepad Start. The game scales to the screen. Landscape gives the widest view.

## Practice shortcuts

In Practice, three buttons sit below the Pause button at the top center of the stage. Click or tap them:

- **Reset** — puts both fighters back on their spawns and clears percent, Glimmer, projectiles and the clock state.
- **Hitboxes: Off / On** — shows hurtboxes in green, active hitboxes in red and projectiles in orange. Off by default.
- **Fighter: Crown / Seraph / Emberwing / Vanguard / Sprite / Prism / Assassin / Stalker / Stag / Granith** — switches Player 1's Entity through all 10 and resets the positions. Hitbox setting is kept.

## Entities and realm traits

Each Entity carries the trait of its realm:

- **Solari · Steady Guard** — Shield loses 15% less guard. (Crown Bearer, The Seraph, Emberwing Courier, Solari Vanguard)
- **Aether · Flare Draw** — Special cooldown is 20% shorter. (Aether Sprite, Prism Courier)
- **Umbri · Quiet Step** — Dodge cooldown is 25% shorter. (Umbral Assassin, Void Stalker)
- **Terra · Deep Roots** — takes 10% less knockback. (Bramble Stag, Granith Behemoth)

Each Entity has its own light attack, strong attack, Special and Final Glimmer, drawn in code.

## Rules that help new players

- **Glimmer (0 to 100):** deal damage to earn Glimmer. A Glimmer orb gives 22. Final Glimmer needs 100 and spends all of it.
- **Percent damage:** higher percent means more knockback. There is no health bar. Ring-out removes a stock.
- **Stocks:** 3 per fighter in Versus. Last fighter with a stock wins.
- **Shield:** blocks all damage, but it only works on the ground. Holding Shield drains guard slowly. Each blocked hit drains more. At zero guard the fighter is stunned.
- **Dodge:** 0.30 s move with 0.22 s of invulnerability, then a short cooldown. Holding left or right on the ground dashes that way; with no direction it is a spot dodge. In the air it drifts away from the facing direction.
- **Buffer:** a Jump press is remembered for 0.12 s and a Light press for 0.14 s, so the move comes out as soon as the fighter is free.
- **Final Glimmer:** the fighter is invulnerable during the burst startup, and the burst hits all around them.

## Stage hazard — Forge Vents (The Ember Forge only)

The Nexus has no hazards. The guided duel and Practice always use The Nexus. On The Ember Forge, two forge vents sit on the main platform and take turns:

- **Warning (1.5 s):** the next vent glows, shows a dashed column of the exact eruption size, closes a gold ring on the floor and shows the label VENT. A low sound plays.
- **Eruption (about 1 s):** a bright flame column fills the marked space. A fighter inside takes 9% and pops up and toward the center, once per eruption.
- **How to stay safe:** step out of the column, jump over it, hold Shield to block it (guard cost), or Dodge with invulnerability. A vent hit is not credited to the other fighter.

See [The Ember Forge stage sheet](ember-forge.md) for exact positions and timings.

## Sound

Use the **Sound: On / Off** button on the main menu to mute or unmute the code-made effects. The setting is not saved between visits.
