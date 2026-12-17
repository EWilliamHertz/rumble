# Arena — live two-player over the internet

Arena is a new mode on the main menu. Two players on two different devices fight live with the same rules as Versus: 3 stocks, percent damage, Glimmer and Final Glimmer, the same 10 Entities and their realm traits, the same two stages (The Nexus and The Ember Forge with its vents) and the same default keys (W A S D move, J K L U I O attacks). Nothing in Versus, Practice, the guided duel or the keybinds changed.

## What the player sees

1. **Title screen -> Arena.**
2. **Arena lobby.** Enter a name (remembered on this device), then:
   - **Create room** gives a short 5-character room code (letters and digits, no 0/O or 1/I) to share.
   - **Join with code** joins a room by its code.
   - **Quick Match** joins any open Quick Match room, or opens one and waits for the next player. It only looks for real open rooms; there is no invented player count or online counter.
3. **Room.** Shows the code, both players' names and Entities, the stage picker, a Ready button and the connection status. Each player picks their own Entity. The host (P1) picks the stage. Changing an Entity clears that player's Ready; changing the stage clears both Ready flags. The match starts by itself when both players are Ready. The guest cannot press Ready until the other player is connected.
4. **Match.** Same HUD and rules as Versus, with player names in place of P1/P2 Entity short names. There is no Pause button and Esc does nothing in a live Arena match.
5. **Results.** Winner, stocks left, and the real numbers from that match (damage, hits, KOs, falls, Glimmer orbs, Final Glimmer hits, match time). Buttons: **Rematch** (same Entities and stage, new random seed) and **Leave**. Rematch starts when both players press it.
6. **Leaving or dropping.** If the other player leaves or drops, the remaining player returns to the Arena lobby with a plain message (`The other player left.` or `The other player disconnected.`). The match is dropped, no result card appears, and nothing counts as a win.

## Why this setup (free and reliable)

The site is static and the owner cannot pay for servers. Arena uses two free pieces:

- **Firebase Firestore (project `glimmerfall-shared`, REST only) for the lobby and room.**
  - One small document per room in the new collection `rumble_arena_rooms`.
  - The document holds the two players, Entity picks, stage, Ready flags, status and the two WebRTC connection messages (offer and answer).
  - Calls use the Firestore REST API with the public web config already used by the other GlimmerFall sites. No Firebase SDK is loaded, so the page stays light.
  - Why Firestore: the project already exists and has a free Spark tier, it is reliable and globally reachable, and it needs no server of your own.
- **WebRTC data channel for the live match.**
  - Gameplay inputs go directly from browser to browser, not through Firestore. That keeps the match fast and keeps Firestore usage tiny (no writes per frame).
  - Free public STUN servers (Google) help the two devices find each other.
- **Firestore room relay (automatic backup).**
  - Some networks cannot make a direct WebRTC link (strict or symmetric NAT, mobile hotspots, office Wi-Fi).
  - When the direct link does not open in time, both browsers switch to the same room document. Small batches of inputs go through two fields (`relayH`, `relayG`) and the other browser polls them. The first direct link is still used when it works.
  - The relay uses a longer input delay (42 ticks, about 0.7 s) and batches writes (about 10 per second per player while playing) to stay light on the free Firestore tier. Moves can feel slower on this route, but the match rules and results are the same.
  - The room shows `Connecting through the Arena relay...` while it switches. The Ready buttons work as soon as either link is open.

## Firestore usage

- Room document fields: `code`, `hostId`, `hostName`, `hostEntity`, `guestId`, `guestName`, `guestEntity`, `stage`, `quick`, `hostReady`, `guestReady`, `status`, `offer`, `answer`, `matchId`, `seed`, `createdAt`, `updatedAt`.
- `status`: `waiting` -> `playing` -> `done` (or the room is deleted on leave/drop/close).
- In a room, each browser reads that one small room document every 650 ms (`ARENA_POLL_MS`). While a host waits alone, it writes `updatedAt` once every 4 s so Quick Match can tell live rooms from stale ones. Connected gameplay traffic bypasses Firestore.
- On leave, close, drop (page hide) or drop detection (WebRTC close or heartbeat timeout), the host deletes the room. Guests clear their seat when they leave a lobby room.
- Quick Match ignores rooms with no update for 30 s and removes unclaimed Quick Match rooms older than 2 minutes. Quick Match converges when two players search at the same time (the lower client id joins the other room).
- Connection handshake timeout is 16 s. Data-channel heartbeat is a ping every 2 s; 12 s without any message counts as a disconnect. Room-code polling for the offer/answer is every 350 ms.

## Match sync

Both browsers run the same `Game` code with the same seed. The seed makes Glimmer orb timing and spots identical on both sides. The match uses lockstep input sync in `src/arena-match.js`:

- Each player sends their input 8 ticks ahead (about 133 ms).
- Tick T runs on both sides only after both inputs for tick T are present.
- Messages over the data channel are small JSON objects: `{t:'in', m, k, h, p}` (match id, tick, held bitmask, pressed bitmask).
- Other messages: `start` (host to guest: match id, seed, stage, both Entities and names), `rematch`, `leave`, `ping`/`pong`.
- The host is P1 (left side in The Nexus / left side in The Ember Forge); the guest is P2.

## Files

| File | Job |
| --- | --- |
| `src/arena-config.js` | Public Firebase web config, collection name, STUN list, poll and timeout values, local test switch |
| `src/arena-net.js` | Firestore REST room store, room code and id helpers, WebRTC `PeerLink` |
| `src/arena-match.js` | Lockstep input sync (`ArenaMatch`) |
| `src/arena.js` | Arena lobby, room, connection, match start, results, rematch, leave and drop handling |
| `src/fighter-icons.js` | Entity and stage icons shared by the setup card and the Arena room |
| `firestore-arena.rules` | Rules snippet to paste into the existing `glimmerfall-shared` rules |
| `server.mjs` | Dev server; adds an in-memory mock of the Firestore REST calls for local Arena tests |
| `index.html`, `styles.css`, `src/main.js`, `src/render.js`, `src/game.js` | Arena screens, styles, loop hook, HUD names, arena mode and seeded RNG |

## Local test mode

`npm run dev` serves the game at <http://localhost:3002>. Add `?arenaLocal=1` to use the local mock of the Firestore REST API instead of the real project:

```
http://localhost:3002/?arenaLocal=1
```

The mock lives only in `server.mjs` (dev server). It is not copied to `dist/` and not used by Firebase Hosting; the live site always uses Firestore. Use two browser tabs or two browser windows on the same local URL to test create/join, Quick Match, a full match, Rematch, Leave and a disconnect.

## Put Arena live — what the owner must do

Arena code is already in the static site. Two steps need the owner's Firebase access, because this workspace has no `FIREBASE_TOKEN`:

### 1. Add the Arena rule to Firestore (required)

The existing `glimmerfall-shared` rules do not know the new collection, so live Arena calls return `PERMISSION_DENIED` until you add it.

1. Open the Firebase Console for project **glimmerfall-shared**.
2. Go to **Firestore Database -> Rules**.
3. Do **not** replace the existing rules. Inside the existing `match /databases/{database}/documents { ... }` block, add:

   ```
   match /rumble_arena_rooms/{roomCode} {
     allow read, create, update, delete: if true;
   }
   ```

   The same block is in [`firestore-arena.rules`](../firestore-arena.rules) with notes.
4. Click **Publish**. It takes effect in a few seconds.

Do not run `firebase deploy --only firestore:rules` with the snippet file: the CLI deploys the whole rules file and would replace every other rule in the project. Also do not replace the rules with the file on its own.

The rule is open because Arena has no sign-in. Rooms hold only display names, Entity/stage picks, Ready flags and the two connection messages. Do not put private data in a room. If abuse ever becomes a problem, the next step is Firebase App Check or a tighter rule, not a paid server.

### 2. Deploy the site to Firebase Hosting (required)

From a computer with a browser, signed in to the Google account that owns `glimmerfall-shared`:

```bash
cd glimmerfall-rumble
npx --yes firebase-tools@15 login
npx --yes firebase-tools@15 use glimmerfall-shared
npm run build
npx --yes firebase-tools@15 deploy --only hosting
```

If `glimmerfall-shared` hosts more than one site (the other GlimmerFall sites), the CLI may ask which Hosting site to use. List the sites and pick the Rumble one:

```bash
npx --yes firebase-tools@15 hosting:sites:list --project glimmerfall-shared
npx --yes firebase-tools@15 target:apply hosting rumble <rumble-site-id>
```

Then add `"target": "rumble"` inside `"hosting"` in `firebase.json` and run the deploy command again. To use the **rumble.glimmerfall.online** domain, add it under Hosting -> Add custom domain as before.

### Or let Freebuff deploy with a token

1. On your computer run `npx --yes firebase-tools@15 login:ci` and copy the token.
2. In Freebuff open **Settings -> Project settings -> Secrets**, add a secret named `FIREBASE_TOKEN` with that token.
3. Ask me to deploy. I will run `npm run build` and `npx --yes firebase-tools@15 deploy --only hosting --project glimmerfall-shared --non-interactive`.

The token is not in any file and is not needed to test locally.

## Checks already run (local mock, desktop Chromium)

Two separate browser contexts with isolated storage played against each other through `?arenaLocal=1`:

- **Room-code flow, The Ember Forge:** host `Host A` created room `Y47KL`; guest `Guest B` joined with the code; both connected over WebRTC. Host picked Emberwing Courier and The Ember Forge; guest picked The Seraph. Both pressed Ready and the match started on both sides with the same seed and match id.
- **Full match:** 0:08, 3 stocks to 0, 3 falls for the guest, 0 damage on both sides. Both browsers reached the results card at the same lockstep tick (587) with identical stats, stocks and match time; the host card read `Host A wins!` with the real numbers.
- **Rematch:** both pressed Rematch; match 2 started on both sides with a new seed (different from match 1), same Entities and stage, match id 2. It finished with identical results on both sides.
- **Leave after match:** host pressed Leave; both returned to the Arena lobby, the results card closed, and the guest saw `The other player left.` with no fake win.
- **Room leave:** host left a new room with a connected guest; the guest returned to the lobby with `The other player left.`.
- **Quick Match:** two fresh pages pressed Quick Match at the same time, landed in the same room (one host, one guest), connected, and started a match.
- **Disconnect during a match:** the guest page closed with its leave message delivered -> host immediately returned to the lobby with `The other player left.`; the room document was deleted. A second run closed the guest data channel with no leave message -> host returned to the lobby after about 11 s with `The other player disconnected.`, no results card and the room deleted.
- **Bad code:** joining `ZZZZZ` showed `Room not found. Check the code.`
- **Single-player smoke:** guided duel start and Pause, Practice start, Versus setup with The Ember Forge and Entity picks, Versus start, Pause menu, return to menu, Arena opening from the menu and Back returning to the menu. Default keybinds were still W A S D and J K L U I O; no page errors.
- **Not checked:** real Firestore and real Hosting (rules are not published yet, no token), a real iPad or Safari, and two devices on different networks. Local two-context tests used loopback WebRTC.
