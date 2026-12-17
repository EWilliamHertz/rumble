# Build order

Small steps, each one playable and checkable. Steps 0 to 13 are done in this first playable. Later steps are planned.

## Done in v0.1

### Step 0 — Shell and look
- Static folder `glimmerfall-rumble/` with `index.html`, `styles.css`, `src/`, and a zero-dependency `server.mjs`.
- Main menu with the official GlimmerFall gold crown and blue crystal logo, the wordmark **GLIMMER** white and **FALL** gold, four real realm faction icons, and three large choices: Play, Versus, Practice.
- Setup card for Versus: Player 1 Entity and CPU opponent Entity, from all 10 Entities. There is no local Player 2 option and no touch control.
- Controls card, Sound toggle, the "fan-made, non-commercial" line, and the Glimmer / Tix wording.

### Step 1 — Canvas and The Nexus
- Fixed 1280 × 720 drawing space that scales to any screen and renders sharp on high-density screens.
- Code-drawn Nexus backdrop: star field, fracture lines, arcane rings, four realm portals with the real Solari, Aether, Terra and Umbri faction icons, blue crystal, floating motes.
- Main platform and three floating platforms with gold trim, blue runes and hanging crystals.
- Attract scene behind the menu with the two idle starter fighters.

### Step 2 — Movement and platforms
- WASD default movement set: W jump, A left, S down, D right. J, K, L, U, I, O for attacks and defense.
- Run, air drift, gravity, ground jump, double jump, one-way platforms, drop-through with S, fast fall.
- Jump buffer, coyote time, landing effects, and walking off an edge into a fall.
- Blast zones and three-stock ring-out with top-center respawn and invulnerability.

### Step 3 — Basic combat
- Light attack, Strong attack, hitboxes and hurtboxes, one hit per swing.
- Damage percent, knockback from base + percent × scale, weight, hitstun, hitstop, screen shake, damage numbers and hit sparks.
- Knockback and percent tuned so Strong KOs around high percent near the edge and Final Glimmer KOs near center at mid percent.

### Step 4 — Defense
- Ground Shield: blocks all damage, spends guard on hold and on each block, Guard Break stun at zero, guard recovery and a visible shield arc with cracks.
- Dodge: timed invulnerability, direction dash or spot dodge, afterimages and cooldown.
- Four real realm traits: Solari Steady Guard (15% less guard lost), Aether Flare Draw (20% shorter Special cooldown), Umbri Quiet Step (25% shorter Dodge cooldown), Terra Deep Roots (10% less knockback taken).

### Step 5 — Glimmer and Final Glimmer
- Glimmer meter 0 to 100. Earn 1.35 per damage dealt, 2 on a block, 22 per Glimmer orb.
- Glimmer orbs: two at most on stage, timed respawn, six fixed spots, collect effects, no pickup at 100.
- Final Glimmer at 100: invulnerable burst startup, radial hit, large ring and pillar effects, full meter spent.
- HUD shows percent, three stock crowns, the realm, **GLIMMER**, exact value, and FINAL READY! [O] when full (the key shown follows the current bind).
- In-fighter FINAL READY tag and gold foot ring.

### Step 6 — Crown Bearer
- Vector fighter: cloak, gold armor, crown with blue crystal, crystal sword, run cycle, air pose, shield pose, hit pose, dodge pose and attack arcs.
- Sovereign Shard projectile Special.
- Art and stats moved into `characters.js`, `config.js` and `game.js`.

### Step 7 — The Seraph
- Vector fighter: floating pose, layered crystal-light wings, halo, pale robe, light sword, attack arcs and dash trail.
- Crystal Arc dash Special with its own hit window.
- Distinct weight, speed, gravity and jump values from the Crown Bearer.

### Step 8 — CPU rival
- Approach, jump toward higher targets, drop through a floating platform to a lower target, recover with double jump, attack with light, strong and dash/shards, use shield and dodge against nearby attacks, and use Final Glimmer at full meter.
- Stage safety: steer toward center when recovering or when the opponent is KO'd, hold the stage instead of chasing an airborne opponent past the edge, keep dash Special and Final Glimmer over the main platform, save the double jump near the edges, and wait until below the side platforms before the recovery double jump.
- CPU plays all 10 Entities. Works against Player 1.

### Step 9 — Guided first duel
- Eight steps: Move, Jump, Light Attack, Strong Attack, Shield, Dodge, Special, Final Glimmer.
- Card with step count, title, one short line, key chips, step diamonds and a NICE! flash on success.
- Step text and key chips use the exact keys bound right now, with the note "These are your current keys. Change any key in Controls."
- Training Seraph takes reduced knockback so the lesson stays smooth, fires slow gold test bolts for Shield and Dodge, and gives the player the full Glimmer meter for the final step.
- Marker for the move step and two jump rings for the jump step.
- Results card with real numbers from the lesson.

### Step 10 — Practice
- No ring-outs, non-attacking dummy, top-center bar for Reset, Hitboxes Off/On, and Fighter switch through all 10 Entities.
- Hitboxes off by default. Green hurtboxes, red active hitboxes, orange projectile circles.

### Step 11 — Pause, results and input
- Pause with Resume, Restart and Menu. Gamepad Start toggles Pause. Esc toggles Pause.
- Results with winner, stocks left, damage dealt, hits, KOs, falls, Glimmer orbs, Final Glimmer hits and match time. Rematch, Change fighters and Menu.
- Gamepad mapping with left stick or D-pad, A jump, X light, Y strong, B special, RB shield, LB dodge, RT Final, Start pause.
- Player 1 keyboard with WASD defaults; single keybind table; rebinding saves on the device, swaps on a conflict, and resets to defaults. Keys are not bound to a second player.
- Touch buttons removed. The game accepts keyboard and one gamepad only.

### Step 12 — Entities, documents and checks
- Eight new Entities added to the original two: Emberwing Courier, Solari Vanguard, Aether Sprite, Prism Courier, Umbral Assassin, Void Stalker, Bramble Stag and Granith Behemoth. Each has its own stats, moves, code-drawn art, HUD icon and ghost, and a realm trait. All Specials use the proven shard or dash patterns so the CPU can play every Entity.
- Setup card generated from the Entity list, with a small icon, name, tagline and realm for each. Practice cycles through all 10.
- One-page pitch, Crown Bearer fighter sheet, Nexus stage sheet, this control scheme, and this build order.
- Browser checks: menu, setup with 10 Entities for each side, CPU-only Versus, guided card showing current keys after a rebind, Controls card rebind/swap/reset, WASD movement and jump, S drop-through, Practice cycling all 10 Entities, practice hitbox toggle, and all 10 Entities drawn in matches.
- Headless CPU check after those change: 10 idle matches, one per Entity as the CPU against an idle Player 1. All 10 finished, no timeouts, 10 CPU wins, 0 CPU self-falls (17 s to 34 s per match). Earlier check on the first two fighters: 24 idle matches, 24 CPU wins, 0 CPU self-falls.
- Each bug found in earlier checks was fixed: light attack state name, attack buffer, training dummy invulnerability, projectile Special crash, dash Special hit window, Final Glimmer guide credit.

### Step 13 — Second stage: The Ember Forge
- `STAGES` table in `config.js`: `nexus` (default) and `forge`, each with layout, blast zones, spawns, respawn point, Glimmer orb spots, name, tagline and pause line. The Nexus keeps its original data. The guided duel and Practice always pass `stage: 'nexus'`.
- Setup card gets a Stage picker with two cards, a small icon, a tagline and a hint. The eyebrow and the pause and results cards show the chosen stage name.
- Ember Forge layout: main slab x 330 to 950 at y 552; two high side catwalks x 170 to 370 and x 910 to 1110 at y 384; low center anvil x 540 to 740 at y 448; six orb spots.
- Ember Forge look: warm furnace hall, brick wall, great arched furnace mouth with iron bars, hanging chains, dark side anvils, hot iron platforms with ember seams, warm motes.
- One hazard, the Forge Vent: two grates on the main slab at x 400 and x 880. They take turns. Each cycle has a 1.5 s warning (glowing grate, dashed column at full eruption size, closing floor ring, VENT label, rising embers and a sound) then a 1.05 s eruption (bright wavy flame column, light, sparks, small screen shake). A hit deals 9% and pops the fighter up and toward the center, one hit per fighter per eruption. Shield blocks it for 18 × guard effort, Dodge invulnerability avoids it, and a stage hit is not credited to the other fighter.
- Checks: hazard test (hit adds 9%, vents alternate 0 > 1 > 0 > 1, Shield blocks with 0% and 1 block), headless CPU check on both stages (10 idle matches each: Nexus 10/10 wins, Forge 10/10 wins, 0 timeouts, 0 CPU self-falls), desktop Chromium checks (stage pick, full Versus match on The Ember Forge to the results card, Pause on Forge, vent warning and eruption seen, guided duel start on The Nexus, Practice stays on The Nexus), screenshots refreshed.

### Step 13.5 — Real Entity figures (art pass)
- `src/figures.js` replaces `src/entities.js` and the old code-drawn fighters. Five Entities use sprite sheets and portraits pre-rendered from the official MOBA 3D models (`courier.glb`, `vanguard.glb`, `seraph.glb`, `umbri-thrall.glb`, `void-stalker.glb` with three.js r170 and the Draco decoder) as WebP: 7 x 2 cells of 192 px (4 idle, 6 run, 4 attack) plus a 192 px portrait. Five Entities use new vector figures drawn from their GlimmerFall cards: Crown Bearer (Solari Standard Bearer AWK_131), Aether Sprite (AWK_076), Prism Courier (AWK_086), Bramble Stag (AWK_072) and Granith Behemoth (Granite Behemoth AWK_053).
- HUD icons and setup card pictures updated: GLB-model Entities show their portrait render, card-drawn Entities show new icons. `characters.js` is now a thin dispatch module and still exports `drawCrown`, `drawHalo`, `drawDiamond`, `drawFighterArt`, `drawGhost`, `drawHudIcon`.
- Void Stalker follows the MOBA `void-stalker.glb` spiky purple-black beast with a long whip tail and glowing eye (the card AWK_026 shows a sleek black panther; the MOBA model was chosen as the owner asked for the MOBA 3D models).
- CPU jump timing for a target on a higher platform now starts the double jump near the first jump's apex, so heavy Solari Vanguard can reach the top-centre platform instead of stalling below it.
- Checks: all 10 Entities on screen in desktop Chromium through run, jump, light, strong, Special, Shield and Dodge with no page errors; guided start stays on The Nexus; Forge warning and eruption seen; full Versus matches reached the results card on both stages; headless CPU check on both stages (10 idle matches each: Nexus 10/10 wins, Forge 10/10 wins, 0 timeouts, 0 CPU self-falls); fresh page load in Chromium transferred about 3.70 MB total, of which the new art is about 336 KB and `figures.js` about 11 KB gzipped, with no GLB or three.js requested; screenshots refreshed and `docs/screenshots/entities.png` added; `npm run build` passes.
- Documents: `docs/entity-art.md` added (reference map, render settings, sheet layout, file sizes); README, pitch, Crown Bearer sheet, build order and `assets/README.md` updated.

### Step 13.6 — Arena: live two-player over the internet
- New Arena button on the menu and two touch-friendly screens: the lobby (name, Create room, Join with code, Quick Match, Cancel search, status line) and the room (room code, Copy code, both player cards with names and Entities, own Entity picker, host stage picker, Ready, Leave, connection status). No invented player counts or online counters.
- `src/arena-net.js`: Firestore REST room store (no Firebase SDK; typed values, create/get/PATCH with update mask/delete/runQuery) and `PeerLink` (RTCPeerConnection, STUN only, non-trickle ICE wait, offer/answer through the room document, ordered data channel, ping/pong heartbeat, connect timeout). Room codes are 5 characters from an unambiguous alphabet. Client ids and seeds use `crypto.getRandomValues`.
- `src/arena-match.js`: lockstep input sync. Both browsers run the same `Game` with the shared seed; each sends held/pressed input bitmasks 8 ticks ahead; a tick runs only when both inputs are present. `Game` uses the seed only for orb timing and orb spot choice in Arena; other modes keep normal random calls and the same balance.
- `src/arena.js`: lobby search, room polling (650 ms), Quick Match with stale-room cleanup and tie-break join, host/guest WebRTC handshake, Entity and stage picks (changing a pick clears Ready; stage change clears both), Ready, automatic start on the host, results card with real match numbers, Rematch (same Entities and stage, new seed, next match id), Leave, `pagehide` leave, and plain `The other player left.` / `The other player disconnected.` returns to the lobby with no fake win.
- `src/game.js`: `arena` mode treated like Versus for stocks, ring-outs, respawn, orb timer and jump sound; seeded `nextRand`. `src/render.js`: pause glyph hidden in Arena, HUD shows player names when `config.names` is present. `src/main.js`: Arena flow, loop hook, Esc and no pause in a live match. `src/fighter-icons.js` shares Entity and stage icons between setup and the room.
- `server.mjs`: dev-only in-memory mock of the Firestore REST calls for `?arenaLocal=1`. `firestore-arena.rules`: rules snippet for `rumble_arena_rooms` to paste into the existing project rules; no standalone rules deploy.
- Checks (local mock, two separate browser contexts): room-code flow on The Ember Forge with Entity picks and both Ready; full match to results on both sides with identical lockstep tick, seed, stats and stocks; Rematch (match 2, new seed); Leave after match (host and guest back to lobby, guest message `The other player left.`); host leaving a room; Quick Match placing two fresh pages in one room; guest page close (host gets `The other player left.`, room deleted); guest link drop with no leave message (host gets `The other player disconnected.` after about 11 s, no results card, room deleted); bad code message `Room not found. Check the code.`; single-player smoke (guided, Practice, Versus with Forge, pause, menu, keybinds unchanged) with no page errors.
- Not yet done: live Firestore and Hosting check (needs the owner to publish the `rumble_arena_rooms` rule and deploy the site; no `FIREBASE_TOKEN` in this workspace), real iPad/Safari check, and a two-network test. Steps are in `docs/arena.md`.
- Documents: `docs/arena.md` added; README and pitch updated; Arena screenshots added.

## Next steps (after v0.1)

### Step 14 — Match options
- Add timed matches (2:00) with KO count and falls as the real scoreboard, plus a stock/timed choice in the setup card.
- Save sound and last-Entity choices on the device.

### Step 15 — First real tablet and Safari pass
- Test in Safari on a real tablet with a keyboard or gamepad attached. Check safe areas, audio unlock, frame rate and font sizes.
- Touch buttons are removed, so a touch-only device cannot play in this version.

### Step 16 — Roster depth
- Give more Entities unique Special patterns beyond shard and dash.
- Add a larger fighter select view with role and realm filters.

### Step 17 — Stage growth
- Add the remaining five stages, one at a time, each with its own layout, look and one simple, readable hazard. The Ember Forge is the second stage; The Nexus stays hazard-free.
- Later, add the light stage interactions from the master prompt: portal platform swap, breakable pillars, anvil and table cups, leaf platforms, crypt gate, card-pack walls.

### Step 18 — Cards as items
- Drop-in GlimmerFall cards that play one effect once.
- Item toggle in setup. Cards never sold for power.

### Step 19 — More play
- The Path of Seven, Flow Trials and Training with hitbox tools.
- Earn fighters and stages by playing. Tix stays money only and gives no power edge. No shop in the first version.

### Step 20 — Polish
- Original music and richer code-made sound.
- Accessibility pass: remapping, color contrast, reduced motion, larger text option.
