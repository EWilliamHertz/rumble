// Lockstep input sync for an Arena match.
// Both browsers run the same Game simulation with the same Entity data and the same random seed.
// Each side sends its local input for tick T a few ticks early. Tick T runs on both sides only when
// the local input and the other player's input for tick T are both present.
// Messages: { t: 'in', m: matchId, k: tick, h: heldBitmask, p: pressedBitmask }

import { ACTIONS, blankInput } from './input.js';

const STEP = 1 / 60;
export const ARENA_INPUT_DELAY = 8; // ticks (about 133 ms) of input delay to cover normal internet delay

const BITS = {};
ACTIONS.forEach((a, i) => { BITS[a] = 1 << i; });

function encodeInput(held, pressed) {
  let h = 0;
  let p = 0;
  for (const a of ACTIONS) {
    if (held[a]) h |= BITS[a];
    if (pressed[a]) p |= BITS[a];
  }
  return { h, p };
}

function decodeInput(h, p) {
  const inp = blankInput();
  for (const a of ACTIONS) {
    inp[a] = !!(h & BITS[a]);
    inp.pressed[a] = !!(p & BITS[a]);
  }
  return inp;
}

export class ArenaMatch {
  constructor({ side, matchId, peer, game, onDone, inputDelay }) {
    this.side = side; // 'p1' for the host, 'p2' for the guest
    this.matchId = matchId;
    this.peer = peer;
    this.game = game;
    this.onDone = onDone;
    this.delay = Number.isInteger(inputDelay) && inputDelay > 0 ? inputDelay : ARENA_INPUT_DELAY;
    this.simTick = 0;
    this.nextEmit = this.delay;
    this.acc = 0;
    this.finished = false;
    this.localQueue = new Map();
    this.remoteQueue = new Map();
    this.held = blankInput();
    this.pendingPressed = blankInput().pressed;

    // Start with a few neutral ticks so both sides can send input ahead before tick 0 needs it.
    const zero = encodeInput(this.held, this.held);
    for (let t = 0; t < this.delay; t++) {
      this.localQueue.set(t, blankInput());
      this.peer.send({ t: 'in', m: this.matchId, k: t, h: zero.h, p: zero.p });
    }
  }

  receive(msg) {
    if (this.finished || msg.m !== this.matchId) return;
    if (!Number.isInteger(msg.k) || msg.k < this.simTick) return;
    this.remoteQueue.set(msg.k, decodeInput((msg.h | 0), (msg.p | 0)));
  }

  frame(dt, polled) {
    if (this.finished) return;
    const p1 = polled && polled.p1;
    if (p1) {
      for (const a of ACTIONS) {
        if (p1[a]) this.held[a] = true; else this.held[a] = false;
        if (p1.pressed && p1.pressed[a]) this.pendingPressed[a] = true;
      }
    }
    this.acc = Math.min(this.acc + dt, 0.12);
    let guard = 0;
    while (this.acc >= STEP && guard++ < 5) {
      const t = this.simTick;
      const localIn = this.localQueue.get(t);
      const remoteIn = this.remoteQueue.get(t);
      if (!localIn || !remoteIn) break; // wait for the other player's input for this tick

      // Send the local input for the tick that is one input delay ahead.
      if (this.nextEmit === t + this.delay) {
        const { h, p } = encodeInput(this.held, this.pendingPressed);
        this.localQueue.set(this.nextEmit, decodeInput(h, p));
        this.peer.send({ t: 'in', m: this.matchId, k: this.nextEmit, h, p });
        for (const a of ACTIONS) this.pendingPressed[a] = false;
        this.nextEmit++;
      }

      const snapshot = {
        p1: this.side === 'p1' ? localIn : remoteIn,
        p2: this.side === 'p2' ? localIn : remoteIn,
        pause: false
      };
      this.game.update(STEP, snapshot);
      this.localQueue.delete(t);
      this.remoteQueue.delete(t);
      this.simTick++;
      this.acc -= STEP;

      if (this.game.phase === 'done') {
        this.finished = true;
        this.onDone(this.game);
        break;
      }
    }
  }
}

export { encodeInput, decodeInput };
