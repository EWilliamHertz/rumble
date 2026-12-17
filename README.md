# GlimmerFall Rumble — first playable (v0.1)

A browser platform fighter set in the GlimmerFall universe, on The Nexus and The Ember Forge. It plays like a fast ring-out fighter: percent damage feeds knockback, three stocks, last fighter on stage wins. Arena adds live two-player matches over the internet with the same rules as Versus.

This is a **fan-made, non-commercial concept** for GlimmerFall founder Ernst-William Hertz. It is not affiliated with Nintendo or Super Smash Bros. No third-party music, names or sound effects are used. Official GlimmerFall art is used with the founder's permission: the logo and four realm faction icons from the GlimmerFall asset store, and renders of five Entities from the official GlimmerFall MOBA 3D models (five more are drawn in code to match their GlimmerFall cards). The stages and sound effects are drawn or made in code.

![Main menu](docs/screenshots/menu.png)
![All ten Entities with the new figures](docs/screenshots/entities.png)

## Run it

You need Node.js 18 or newer. There are no dependencies, so there is nothing to install.

```bash
cd glimmerfall-rumble
npm run dev
```

Open <http://localhost:3002>. Set `PORT` to use another port: `PORT=8080 npm run dev`.

Any static file server works too, because the game is plain HTML, CSS and JavaScript modules with no build step:

```bash
cd glimmerfall-rumble
python3 -m http.server 8080
```

Open <http://localhost:8080>. Use a server, not `file://`, because browsers block ES modules on local files.

## Host on Firebase Hosting

This folder is ready for Firebase Hosting. `npm run build` copies only the playable files into `dist/` (page, styles, `src/`, logo, faction icons, Entity sprite sheets and portraits). Docs, the temporary art sources, the local server and project files are not uploaded. `firebase.json` serves `dist/` with short cache rules.

From a computer with a browser:

```bash
cd glimmerfall-rumble
npx --yes firebase-tools@15 login
npx --yes firebase-tools@15 use glimmerfall-shared
npm run build
npx --yes firebase-tools@15 deploy --only hosting
```

The live site appears at `https://<your-firebase-project-id>.web.app` and `.firebaseapp.com`. If `glimmerfall-shared` hosts more than one site, pick the Rumble Hosting site (see [docs/arena.md](docs/arena.md) for the exact `hosting:sites:list` and `target:apply` commands).

**Arena also needs one Firestore rule.** Before or after deploying the site, open the Firebase Console for `glimmerfall-shared` -> Firestore Database -> Rules, and add the `rumble_arena_rooms` block from [`firestore-arena.rules`](firestore-arena.rules) inside the existing `match /databases/{database}/documents { ... }` block. Do not replace your other rules and do not deploy that snippet file with `firebase deploy --only firestore:rules`. Full steps are in [docs/arena.md](docs/arena.md). Without the rule, live Arena joins show a plain server error message.

To use **rumble.glimmerfall.online**: open the Firebase Console, go to **Hosting**, select the site, click **Add custom domain**, enter `rumble.glimmerfall.online`, and add the DNS records that Firebase shows at the provider for `glimmerfall.online` (a verification TXT record and the A or CNAME records for the subdomain). Firebase issues the SSL certificate after DNS points to the site; this can take up to 24 hours.

## What is in this version

- **Official GlimmerFall art and model renders.** The real GlimmerFall logo sits on the main menu and in the browser tab. The four realm portals, the fighter HUD, the setup card and the menu show the real Solari, Aether, Terra and Umbri faction icons. Five Entity figures are pre-rendered from the official MOBA 3D models as small WebP sprite sheets and portraits (Emberwing Courier, Solari Vanguard, The Seraph, Umbral Assassin, Void Stalker); the other five are drawn in code to match their GlimmerFall cards. The runtime loads no 3D engine and no GLB files. Files live in `assets/`; see [assets/README.md](assets/README.md) and [docs/entity-art.md](docs/entity-art.md).
- **Two stages, picked on the Versus setup card.**
  - **The Nexus (default)** — a dark fantasy crossroads with a blue crystal, four glowing realm portals (Solari gold, Umbri violet, Terra green, Aether cyan) with their real faction icons, one flat main slab and three floating platforms. No hazards. The guided duel and Practice stay here.
  - **The Ember Forge** — a hot furnace hall with a great arched furnace mouth, hanging chains, dark anvils and an ember-lit floor. A shorter main slab (620 wide), two high side catwalks (200 wide each) and a low center anvil platform (200 wide). Two forge vents sit on the main slab and take turns: the active vent glows, shows a dashed column and closes a gold ring for 1.5 s, then erupts for about 1 s. An eruption deals 9% and pops the fighter up and toward the center, once per eruption. Shield blocks it for guard; Dodge invulnerability avoids it. A vent hit is never credited as a fighter KO.
- **Ten playable Entities.** Choose any two on the Versus setup card: your Entity and the CPU opponent.
  - **Crown Bearer** (Solari) — balanced; gold crown with a blue crystal, white-and-gold cloak, tall sun banner (Solari Standard Bearer card AWK_131), and a crystal shard Special.
  - **The Seraph** (Solari) — fast air fighter rendered from `seraph.glb`; floating light, crystal wings and halo, and a bright arc dash Special.
  - **Emberwing Courier** (Solari) — fast air courier rendered from `courier.glb`; golden wings, a burning shard Special.
  - **Solari Vanguard** (Solari) — armored knight rendered from `vanguard.glb`; gold sword and shield, steady spear, hard to move.
  - **Aether Sprite** (Aether) — tiny floaty trickster from card AWK_076; glowing cyan fairy with big wings and a quick flare dash.
  - **Prism Courier** (Aether) — swift crystalline blue bird carrying a gold parcel (card AWK_086); crystal blade and a bright prism shard.
  - **Umbral Assassin** (Umbri) — fast hooded shadow striker rendered from `umbri-thrall.glb`; quick shadow step.
  - **Void Stalker** (Umbri) — spiky purple-black void beast with a long whip tail and glowing eye, rendered from `void-stalker.glb`; void bolt from the rift.
  - **Bramble Stag** (Terra) — heavy forest guardian from card AWK_072; dark bark stag with huge antlers, golden leaves and teal glow, slow, strong and sturdy.
  - **Granith Behemoth** (Terra) — mossy stone golem with glowing gold eyes (Granite Behemoth card AWK_053), the heaviest Entity, with a boulder toss.
- **Four real realm traits.** Each Entity carries the trait of its realm:
  - **Solari · Steady Guard** — Shield loses 15% less guard.
  - **Aether · Flare Draw** — Special cooldown is 20% shorter.
  - **Umbri · Quiet Step** — Dodge cooldown is 25% shorter.
  - **Terra · Deep Roots** — takes 10% less knockback.
- **Glimmer (0 to 100).** Deal damage, block hits, or collect blue Glimmer orbs to fill it. At 100, spend it on your **Final Glimmer** move.
- **Four modes from the menu.**
  - **Play** — the guided first duel. Eight steps, one idea at a time, about two minutes. Each step shows your exact current keys and notes that every key can be changed.
  - **Arena** — live two-player matches over the internet with the same rules as Versus. Create a room for a short room code, join with a code, or use Quick Match. The room shows both names, each player's Entity pick, the stage (host picks), Ready, and a plain connection status. Both Ready starts the match. Results offer Rematch and Leave. If the other player leaves or drops, a plain message appears and the game returns to the lobby with no fake win. See [docs/arena.md](docs/arena.md).
  - **Versus** — 1 player against the CPU, 3 stocks. Choose your Entity, the CPU Entity and the stage. There is no local second player.
  - **Practice** — no ring-outs. A dummy Entity does not attack. Hitboxes are off by default. Reset, toggle hitboxes, or switch through all 10 Entities from the bar at the top of the stage. Always on The Nexus.
- **Keyboard or one gamepad for Player 1.** The default movement set is **W A S D**: W jump, A left, S down, D right. Every action has a default key. Open **Controls & Keys** to change any key. Keys save on the device, swap on a conflict, and can be reset to defaults. There are no touch buttons.
- **Real match results only.** The results card shows damage dealt, hits, KOs, falls, Glimmer orbs, Final Glimmer hits and match time from that match.

## Guided first duel

| Step | Idea | Goal |
| --- | --- | --- |
| 1 | Move | Walk to the gold mark |
| 2 | Jump | Jump, then double jump |
| 3 | Light attack | Hit the Seraph twice |
| 4 | Strong attack | Hit the Seraph once |
| 5 | Shield | Hold Shield to block a gold bolt |
| 6 | Dodge | Dodge to slip past a bolt |
| 7 | Special | Land the Sovereign Shard |
| 8 | Final Glimmer | Glimmer is full. Land the Final Glimmer |

A small card explains each new move as it appears. It shows the keys that are bound right now, for example **W** for Jump or **A / D** for Move. If you change a key in Controls, the step text and key chip change with it. There is no wall of text before the first hit.

## Controls at a glance

Default Player 1 keys:

| Action | Player 1 keyboard | Player 1 gamepad |
| --- | --- | --- |
| Move | A / D | Left stick or D-pad |
| Jump / double jump | W | A (Cross) |
| Drop through / fast fall | S | Down |
| Light attack | J | X (Square) |
| Strong attack | K | Y (Triangle) |
| Special | L | B (Circle) |
| Shield (hold) | U | RB / R1 |
| Dodge | I | LB / L1 |
| Final Glimmer | O | RT / R2 |
| Pause | Esc | Start |

Full details are in [docs/controls.md](docs/controls.md).

To change a key, open **Controls & Keys**, select **Change** next to an action, and press the new key. Esc and Tab are reserved. Gamepad buttons have a fixed layout. Keys are saved in this browser; **Reset defaults** restores the table above.

## What works (checked in the browser)

- **Entity figures on screen in desktop Chromium:** all 10 Entities were placed in matches on The Nexus and taken through run, jump, light, strong, Special, Shield and Dodge with no page errors. Setup card icons, HUD icons, portraits and dodge ghosts use the same new art.
- **Page load:** a fresh desktop Chromium load with the cache off transferred about 3.70 MB in total, dominated by the existing official logo and faction PNGs. The new Entity art adds about 336 KB (294,884 bytes of sprite sheets and 40,824 bytes of portraits); `figures.js` is about 11 KB gzipped. No GLB or three.js file is requested. The load event fired at about 2.3 s in the cloud browser (remote network).
- Menu, setup card, Controls & Keys card and Sound toggle.
- Setup card shows all 10 Entities for Player 1 and all 10 for the CPU opponent. There is no Player 2 option. Starting a duel creates a CPU opponent that moves and attacks on its own.
- Stage pick: the setup card lists The Nexus (default) and The Ember Forge. Choosing The Ember Forge updates the eyebrow to "VERSUS CPU · THE EMBER FORGE" and starts a Versus match on the Forge layout (4 platforms, vent hazard on).
- Full Versus match on The Ember Forge in desktop Chromium: CPU Granith beat idle Emberwing in 14.5 s with 3 of 3 stocks left. The results card read "VERSUS · THE EMBER FORGE" and "Match time 0:14 · 3 stocks · The Ember Forge". Pause read "PAUSED · THE EMBER FORGE". The vent warning and eruption both appeared on screen.
- Guided duel start stays on The Nexus (mode guided, step 1, no hazard). Practice stays on The Nexus.
- Headless CPU check on both stages (fresh run after the figure pass): 10 idle matches per stage, one per Entity as the CPU against an idle Player 1. The Nexus: 10/10 CPU wins, 0 timeouts, 0 CPU self-falls, 15.2 s to 20.1 s. The Ember Forge: 10/10 CPU wins, 0 timeouts, 0 CPU self-falls, 14.2 s to 20.7 s. A one-line CPU jump-timing change (double jump starts near the first jump's apex when chasing a target on a higher platform) lets heavy Solari Vanguard reach the top-centre platform.
- Forge Vent check: a vent hit added 9% and popped the fighter up; vents alternated left, right, left, right; holding Shield through an eruption kept percent at 0, counted 1 block and spent guard.
- Keybinds: default keys are W A S D for movement and J K L U I O for attacks; rebinding a key works immediately; a conflict swaps the two keys; Reset defaults restores every key; the Controls card has one Player 1 table.
- Guided card: after rebinding Move left to Q, the step text read "Hold Q or D to walk to the gold mark." and the key chip read "Q / D". The note reads "These are your current keys. Change any key in Controls."
- WASD in a match: A moved left, D moved right, W jumped, S dropped through a floating platform.
- Practice: hitbox toggle, Reset, and Fighter switch cycles through all 10 Entities.
- All 10 Entities render and fight. A headless check of 10 idle matches (each Entity as the CPU against an idle Player 1) finished every match with no timeouts, won all 10, and had 0 CPU self-falls.
- Gamepad mapping with a synthetic standard controller (jump, double jump, move, pause, resume). No errors in the final guided, CPU or practice runs.

- **Arena (local mock Firestore, two separate browser contexts, desktop Chromium):** room-code create/join on The Ember Forge, Entity picks, both Ready, and a full match from both sides (0:08, 3 stocks to 0, 3 falls). Both browsers finished at the same lockstep tick with identical real stats and the results card read "Host A wins!". Rematch started match 2 on both sides with a new seed and the same Entities and stage. Host Leave returned both to the lobby and the guest saw "The other player left." with no fake win. Quick Match put two fresh pages into the same room and started a match. Closing the guest page returned the host to the lobby with "The other player left."; closing only the guest data channel (no leave message) returned the host after about 11 s with "The other player disconnected.", no results card and the room deleted. Bad room code showed "Room not found. Check the code.". Single-player smoke after the Arena changes: guided start and Pause, Practice start, Versus setup with Forge and Entity picks, Versus start, Pause and menu return; default keybinds unchanged; no page errors. Details are in [docs/arena.md](docs/arena.md).
- **Arena not yet checked live:** real Firestore and Hosting (Arena rules are not published yet and there is no `FIREBASE_TOKEN` here) and two real devices on different networks. Local Arena tests ran over loopback WebRTC with the dev-server mock selected by `?arenaLocal=1`.

The guided duel, results flow and Versus results card were checked in the browser before the key changes; the 8-step lesson was not replayed from start to finish after the switch to WASD defaults. Its step logic and inputs are unchanged.

**Not yet checked on a real iPad or in Safari.** Touch buttons have been removed, so a tablet or phone needs a keyboard or a gamepad. The game uses ES modules, pointer events, safe-area insets and `dvh` fallbacks, and the new figures are single pre-rendered WebP images (no 3D at runtime), but frame rate and memory still need a check on a real device.

## Not in this version

Cut from the full master prompt so the first playable stays small and runs:

- Timed matches (this version is 3 stocks only).
- The other 5 stages.
- Cards as drop-in items and the item on/off switch.
- The Path of Seven, Flow Trials and Training.
- Unlock progression and any use for Tix. There is no shop, as asked. Tix is money only and gives no power.
- Music and voice. Sounds are short code-made effects only.
- Touch controls for fighting and local two-player on one device. Arena menus are touch-friendly, but a live match still uses a keyboard or a gamepad. Arena also has no accounts, ranks or reconnect. Arena uses a direct WebRTC link when it can, with an automatic relay through the Firestore room when it cannot.

## Documents

- [Arena: live two-player, how it works and how to put it live](docs/arena.md)
- [One-page pitch](docs/pitch.md)
- [Fighter sheet: Crown Bearer](docs/crown-bearer.md)
- [Entity figures: references and render pipeline](docs/entity-art.md)
- [Stage sheet: The Nexus](docs/nexus.md)
- [Stage sheet: The Ember Forge](docs/ember-forge.md)
- [Control scheme](docs/controls.md)
- [Build order](docs/build-order.md)
- [Entity figures: references and render pipeline](docs/entity-art.md)

## Project layout

```
glimmerfall-rumble/
  index.html          page shell, menu, setup card, dialog
  styles.css          layout, dark fantasy UI, responsive styles
  server.mjs          zero-dependency dev server used by npm run dev; also answers the local Arena mock (?arenaLocal=1)
  firestore-arena.rules  rules snippet to paste into the existing glimmerfall-shared Firestore rules
  assets/             official logo and realm icons, Entity sprite sheets (sprites/) and portraits (portraits/)
  scripts/            build-public.mjs: copy playable files to dist/ for Firebase Hosting
  src/
    main.js           app flow: menu, setup, pause, results, controls, main loop
    game.js           match rules, platform physics, combat, Glimmer, CPU, guide
    render.js         canvas scene: The Nexus and The Ember Forge, portals, crystal, furnace and vents, FX, HUD, cards
    characters.js     fighter art dispatch, GlimmerFall crown and halo, HUD badge
    figures.js        Entity figure art: MOBA model sprite sheets and card-drawn figures, portraits, HUD icons, ghosts
    input.js          keyboard and gamepad input for Player 1, keybinds
    audio.js          small code-made sound effects
    config.js         Entities, realms, stages, guide steps, UI rectangles
    arena.js          Arena lobby, room, results, rematch, leave and drop handling
    arena-net.js      Firestore REST room store, room code helpers, WebRTC PeerLink
    arena-match.js    lockstep input sync for an Arena match
    arena-config.js   public Firebase web config, STUN list, poll and timeout values, local test switch
    fighter-icons.js  Entity and stage icons shared by the setup card and Arena room
  docs/               pitch, sheets, controls, build order, screenshots
```

## Rules that stay fixed

- The battle resource is **Glimmer**. Tix is money only.
- The emblem is the **gold crown with a blue crystal**.
- The wordmark is **GLIMMER** in white and **FALL** in gold.
- No hidden systems. Each of the ten Entities carries one of four small, readable realm traits.

![Controls and keybinds](docs/screenshots/controls.png)
![The Nexus with the real realm faction icons](docs/screenshots/nexus-factions.png)
![Guided duel](docs/screenshots/guided.png)
![Guided duel results](docs/screenshots/results.png)
![Versus versus CPU](docs/screenshots/versus-cpu.png)
![Versus results versus CPU](docs/screenshots/versus-cpu-results.png)
![Practice](docs/screenshots/practice.png)
![Practice with hitboxes on](docs/screenshots/practice-hitboxes.png)
![Versus setup with ten Entities](docs/screenshots/setup.png)
![Versus setup with The Ember Forge picked](docs/screenshots/setup-forge.png)
![The Ember Forge: vent warning](docs/screenshots/versus-forge-warning.png)
![The Ember Forge: vent eruption](docs/screenshots/versus-forge.png)
![Versus results on The Ember Forge](docs/screenshots/versus-forge-results.png)
![Arena room with both players connected](docs/screenshots/arena-room.png)
![Arena match on The Ember Forge](docs/screenshots/arena-match.png)
![Arena results](docs/screenshots/arena-results.png)
