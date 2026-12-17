// Arena networking:
// 1. RoomStore talks to Firestore with plain REST calls (no Firebase SDK). It stores lobby state and
//    the two WebRTC connection messages (offer and answer).
// 2. PeerLink opens a direct WebRTC data channel between the two browsers. Gameplay inputs travel
//    over this channel, not through Firestore.

import {
  ARENA_FIREBASE, ARENA_COLLECTION, ARENA_ICE, ARENA_SIGNAL_POLL_MS,
  ARENA_CONNECT_TIMEOUT_MS, ARENA_HEARTBEAT_MS, ARENA_PEER_TIMEOUT_MS,
  ARENA_RELAY_POLL_MS, ARENA_RELAY_FLUSH_MS, ARENA_RELAY_LOG_SIZE, firestoreDocsBase
} from './arena-config.js';

// ---------- small helpers ----------

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function randomInts(count) {
  const out = new Uint32Array(count);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(out);
  else for (let i = 0; i < count; i++) out[i] = Math.floor(Math.random() * 0xffffffff);
  return out;
}

export function makeRoomCode(len = 5) {
  let code = '';
  const ints = randomInts(len);
  for (let i = 0; i < len; i++) code += ROOM_ALPHABET[ints[i] % ROOM_ALPHABET.length];
  return code;
}

export function makeClientId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) { try { return crypto.randomUUID().replace(/-/g, ''); } catch (err) { /* fall through */ } }
  const ints = randomInts(4);
  return Array.from(ints, (n) => n.toString(36)).join('').slice(0, 24);
}

export function randomSeed() {
  return randomInts(1)[0] & 0x7fffffff;
}

export function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

export function cleanName(raw) {
  const s = String(raw || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 14);
  return s || 'Player';
}

// ---------- Firestore REST value encoding ----------

function encValue(v) {
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v === null || v === undefined) return { nullValue: null };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encValue) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) if (val !== undefined) fields[k] = encValue(val);
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

function decValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return !!v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = decValue(val);
    return out;
  }
  return null;
}

function encodeFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj || {})) if (v !== undefined) fields[k] = encValue(v);
  return fields;
}

function decodeDoc(doc) {
  if (!doc || !doc.fields) return null;
  const out = { _name: doc.name || '', _updateTime: doc.updateTime || '' };
  for (const [k, v] of Object.entries(doc.fields)) out[k] = decValue(v);
  out._id = (doc.name || '').split('/').pop();
  return out;
}

// ---------- Firestore room store ----------

export class RoomStore {
  constructor(opts = {}) {
    this.base = opts.base || firestoreDocsBase();
    this.key = opts.key || ARENA_FIREBASE.apiKey;
    this.collection = opts.collection || ARENA_COLLECTION;
  }

  docsUrl(path) {
    const sep = path.includes('?') ? '&' : '?';
    return `${this.base}${path}${sep}key=${encodeURIComponent(this.key)}`;
  }

  async request(url, options = {}) {
    let res;
    try {
      res = await fetch(url, options);
    } catch (err) {
      const e = new Error('network'); e.network = true; throw e;
    }
    if (res.status === 404) return { ok: false, notFound: true, status: 404, json: null };
    let json = null;
    try { json = await res.json(); } catch (err) { /* empty body */ }
    return { ok: res.ok, status: res.status, json };
  }

  async getRoom(code) {
    const r = await this.request(this.docsUrl(`/${this.collection}/${encodeURIComponent(code)}`), { method: 'GET', cache: 'no-store' });
    if (r.notFound) return null;
    if (!r.ok) throw new Error(`Firestore read failed (${r.status})`);
    return decodeDoc(r.json);
  }

  async createRoom(code, data) {
    const url = this.docsUrl(`/${this.collection}?documentId=${encodeURIComponent(code)}`);
    const r = await this.request(url, {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: encodeFields(data) })
    });
    if (r.status === 409) return { conflict: true };
    if (!r.ok) throw new Error(`Firestore create failed (${r.status})`);
    return { conflict: false, room: decodeDoc(r.json) };
  }

  async updateRoom(code, partial) {
    const keys = Object.keys(partial || {});
    if (!keys.length) return null;
    const mask = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
    // Only update a room that still exists. This stops a late relay write from re-creating a room after it is deleted.
    const url = this.docsUrl(`/${this.collection}/${encodeURIComponent(code)}?${mask}&currentDocument.exists=true`);
    const r = await this.request(url, {
      method: 'PATCH', cache: 'no-store', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: encodeFields(partial) })
    });
    if (r.notFound) return null;
    if (!r.ok) throw new Error(`Firestore update failed (${r.status})`);
    return decodeDoc(r.json);
  }

  async deleteRoom(code) {
    const r = await this.request(this.docsUrl(`/${this.collection}/${encodeURIComponent(code)}`), { method: 'DELETE', keepalive: true });
    if (r.notFound) return true;
    if (!r.ok) throw new Error(`Firestore delete failed (${r.status})`);
    return true;
  }

  // Guest leaves before the match: clear the guest seat so the host knows the seat is open.
  async clearGuest(code) {
    return this.updateRoom(code, {
      guestId: '', guestName: '', guestEntity: '', guestReady: false, answer: '', updatedAt: Date.now()
    });
  }

  // Returns rooms with status "waiting". The caller filters quick rooms and freshness.
  async queryWaiting(limit = 30) {
    const body = {
      structuredQuery: {
        from: [{ collectionId: this.collection }],
        where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'waiting' } } },
        limit
      }
    };
    const r = await this.request(this.docsUrl(':runQuery'), {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`Firestore query failed (${r.status})`);
    const rows = Array.isArray(r.json) ? r.json : [];
    return rows.map((row) => (row && row.document ? decodeDoc(row.document) : null)).filter(Boolean);
  }
}

// ---------- WebRTC direct link ----------

function waitIceGathering(pc, timeoutMs = 1600) {
  return new Promise((resolve) => {
    if (!pc || pc.iceGatheringState === 'complete') { resolve(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { pc.removeEventListener('icegatheringstatechange', onChange); } catch (err) { /* ignore */ }
      clearTimeout(timer);
      resolve();
    };
    const onChange = () => { if (pc.iceGatheringState === 'complete') finish(); };
    const timer = setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

async function pollFor(fn, timeoutMs, intervalMs, cancelled) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (cancelled()) return null;
    const value = await fn();
    if (value) return value;
    const left = deadline - Date.now();
    if (left <= 0) break;
    await sleep(Math.min(intervalMs, left));
  }
  return null;
}

export class PeerLink {
  constructor({ role, store, code, myId, remoteId, onOpen, onMessage, onClose }) {
    this.role = role; // 'host' | 'guest'
    this.store = store;
    this.code = code;
    this.myId = myId;
    this.remoteId = remoteId;
    this.onOpen = onOpen || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onClose = onClose || (() => {});
    this.isRelay = false;
    this.pc = null;
    this.dc = null;
    this.closed = false;
    this.opened = false;
    this._settled = false;
    this._resolveOpen = null;
    this._rejectOpen = null;
    this._openPromise = new Promise((resolve, reject) => { this._resolveOpen = resolve; this._rejectOpen = reject; });
    this._hbTimer = null;
    this._discTimer = null;
    this._overallTimer = null;
    this._lastSeen = 0;
  }

  async open() {
    this._overallTimer = setTimeout(() => this.fail(new Error('timeout')), ARENA_CONNECT_TIMEOUT_MS);
    try {
      if (this.role === 'host') await this.hostHandshake();
      else await this.guestHandshake();
    } catch (err) {
      this.fail(err);
      throw err;
    }
    await this._openPromise;
    return this;
  }

  makePc() {
    const pc = new RTCPeerConnection({ iceServers: ARENA_ICE });
    this.pc = pc;
    pc.onconnectionstatechange = () => {
      if (this.closed || pc !== this.pc) return;
      const st = pc.connectionState;
      if (st === 'failed' || st === 'closed') this.peerClosed('failed');
      else if (st === 'disconnected') {
        clearTimeout(this._discTimer);
        this._discTimer = setTimeout(() => { if (!this.closed && pc === this.pc && pc.connectionState !== 'connected') this.peerClosed('disconnected'); }, 3500);
      } else if (st === 'connected') {
        clearTimeout(this._discTimer);
      }
    };
    return pc;
  }

  attachDc(dc) {
    this.dc = dc;
    dc.onopen = () => {
      if (this.closed) return;
      this.opened = true;
      this._lastSeen = Date.now();
      clearTimeout(this._overallTimer);
      this.startHeartbeat();
      this.settleOpen();
      this.onOpen();
    };
    dc.onmessage = (ev) => {
      if (this.closed) return;
      this._lastSeen = Date.now();
      let msg = null;
      try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ''); } catch (err) { return; }
      if (!msg || typeof msg.t !== 'string') return;
      if (msg.t === 'ping') { this.send({ t: 'pong' }); return; }
      if (msg.t === 'pong') return;
      this.onMessage(msg);
    };
    dc.onclose = () => { if (!this.closed) this.peerClosed('closed'); };
    dc.onerror = () => { /* onclose or connection state handles this */ };
  }

  startHeartbeat() {
    clearInterval(this._hbTimer);
    this._hbTimer = setInterval(() => {
      if (this.closed) return;
      if (Date.now() - this._lastSeen > ARENA_PEER_TIMEOUT_MS) { this.peerClosed('timeout'); return; }
      this.send({ t: 'ping' });
    }, ARENA_HEARTBEAT_MS);
  }

  settleOpen() {
    if (this._settled) return;
    this._settled = true;
    if (this._resolveOpen) this._resolveOpen(this);
  }

  settleReject(err) {
    if (this._settled) return;
    this._settled = true;
    if (this._rejectOpen) this._rejectOpen(err);
  }

  send(obj) {
    if (this.closed || !this.dc || this.dc.readyState !== 'open') return false;
    try { this.dc.send(JSON.stringify(obj)); return true; } catch (err) { return false; }
  }

  async hostHandshake() {
    const pc = this.makePc();
    const dc = pc.createDataChannel('gfr-arena', { ordered: true });
    this.attachDc(dc);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitIceGathering(pc);
    if (this.closed) return;
    const offerPayload = JSON.stringify({ sdp: pc.localDescription.sdp, from: this.myId, to: this.remoteId });
    await this.store.updateRoom(this.code, { offer: offerPayload, answer: '', updatedAt: Date.now() });
    const deadline = Date.now() + ARENA_CONNECT_TIMEOUT_MS;
    const answer = await pollFor(async () => {
      const room = await this.store.getRoom(this.code);
      if (!room) throw new Error('room-gone');
      if (room.status === 'closed') throw new Error('room-closed');
      if (!room.answer) return null;
      try {
        const a = JSON.parse(room.answer);
        if (a && a.to === this.myId && a.from === this.remoteId && a.sdp) return a;
      } catch (err) { /* answer not ready */ }
      return null;
    }, Math.max(500, deadline - Date.now()), ARENA_SIGNAL_POLL_MS, () => this.closed);
    if (!answer || this.closed) throw new Error(answer ? 'closed' : 'timeout');
    await pc.setRemoteDescription({ type: 'answer', sdp: answer.sdp });
  }

  async guestHandshake() {
    const pc = this.makePc();
    pc.ondatachannel = (ev) => { if (!this.closed && ev.channel) this.attachDc(ev.channel); };
    const offer = await pollFor(async () => {
      const room = await this.store.getRoom(this.code);
      if (!room) throw new Error('room-gone');
      if (room.status === 'closed') throw new Error('room-closed');
      if (!room.offer) return null;
      try {
        const o = JSON.parse(room.offer);
        if (o && o.to === this.myId && o.from === this.remoteId && o.sdp) return o;
      } catch (err) { /* offer not ready */ }
      return null;
    }, ARENA_CONNECT_TIMEOUT_MS, ARENA_SIGNAL_POLL_MS, () => this.closed);
    if (!offer || this.closed) throw new Error(offer ? 'closed' : 'timeout');
    await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitIceGathering(pc);
    if (this.closed) return;
    const answerPayload = JSON.stringify({ sdp: pc.localDescription.sdp, from: this.myId, to: this.remoteId });
    await this.store.updateRoom(this.code, { answer: answerPayload, updatedAt: Date.now() });
  }

  peerClosed(reason) {
    if (this.closed) return;
    const wasOpened = this.opened;
    this.closed = true;
    this.cleanup();
    this.settleReject(new Error(reason));
    if (wasOpened) this.onClose(reason);
  }

  fail(err) {
    if (this.closed) return;
    this.closed = true;
    this.cleanup();
    this.settleReject(err);
  }

  // Close silently. The caller sends {t:'leave'} first when it wants the other side to know why.
  close() {
    if (!this.closed) {
      this.closed = true;
      this.cleanup();
      this.settleReject(new Error('closed'));
    }
  }

  cleanup() {
    clearTimeout(this._overallTimer);
    clearTimeout(this._discTimer);
    clearInterval(this._hbTimer);
    this._overallTimer = null;
    this._discTimer = null;
    this._hbTimer = null;
    try { if (this.dc) { this.dc.onopen = null; this.dc.onmessage = null; this.dc.onclose = null; this.dc.onerror = null; this.dc.close(); } } catch (err) { /* ignore */ }
    try { if (this.pc) { this.pc.onconnectionstatechange = null; this.pc.ondatachannel = null; this.pc.close(); } } catch (err) { /* ignore */ }
    this.dc = null;
    this.pc = null;
  }
}

// ---------- Firestore relay fallback ----------
// Same small interface as PeerLink (open, send, close, onOpen, onMessage, onClose).
// Each side writes its own recent-message list to its own field in the room document.
// The other side polls that field. Inputs are batched; control messages go out at once.
export class RelayLink {
  constructor({ role, store, code, myId, remoteId, onOpen, onMessage, onClose }) {
    this.role = role; // 'host' | 'guest'
    this.store = store;
    this.code = code;
    this.myId = myId;
    this.remoteId = remoteId;
    this.onOpen = onOpen || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onClose = onClose || (() => {});
    this.isRelay = true;
    this.opened = false;
    this.closed = false;
    this.peerField = role === 'host' ? 'relayH' : 'relayG';
    this.remoteField = role === 'host' ? 'relayG' : 'relayH';
    this.seq = 0;
    this.remoteSeq = 0;
    this.log = [];
    this._dirty = false;
    this._flushing = false;
    this._flushTimer = null;
    this._pollTimer = null;
    this._hbTimer = null;
    this._pollBusy = false;
    this._lastSeen = 0;
    this._closeWhenFlushed = false;
  }

  async open() {
    if (this.closed) throw new Error('closed');
    this.opened = true;
    this._lastSeen = Date.now();
    this._pollTimer = setInterval(() => this.pollOnce(), ARENA_RELAY_POLL_MS);
    this._hbTimer = setInterval(() => this.heartbeat(), ARENA_HEARTBEAT_MS);
    this.pollOnce();
    this.onOpen();
    return this;
  }

  send(obj) {
    if (this.closed || !obj) return false;
    const seq = ++this.seq;
    this.log.push([seq, obj]);
    if (this.log.length > ARENA_RELAY_LOG_SIZE) this.log.splice(0, this.log.length - ARENA_RELAY_LOG_SIZE);
    this._dirty = true;
    if (obj.t === 'in') this.scheduleFlush(false);
    else this.scheduleFlush(true);
    return true;
  }

  scheduleFlush(immediate) {
    if (this.closed) return;
    if (immediate) {
      if (this._flushTimer) { clearTimeout(this._flushTimer); this._flushTimer = null; }
      this.flush();
      return;
    }
    if (!this._flushTimer && !this._flushing) {
      this._flushTimer = setTimeout(() => { this._flushTimer = null; this.flush(); }, ARENA_RELAY_FLUSH_MS);
    }
  }

  async flush() {
    if (this._flushing) return;
    this._flushing = true;
    try {
      while (this._dirty) {
        this._dirty = false;
        const payload = JSON.stringify(this.log);
        try {
          const res = await this.store.updateRoom(this.code, { [this.peerField]: payload, updatedAt: Date.now() });
          if (res === null) { this.peerClosed('room-gone'); break; }
        } catch (err) { /* the next message tries again */ }
      }
    } finally {
      this._flushing = false;
      if (this._closeWhenFlushed) this.close();
      else if (this._dirty && !this.closed) this.scheduleFlush(true);
    }
  }

  async pollOnce() {
    if (this.closed || this._pollBusy) return;
    this._pollBusy = true;
    try {
      const room = await this.store.getRoom(this.code);
      if (this.closed) return;
      if (!room) { this.peerClosed('room-gone'); return; }
      const raw = room[this.remoteField];
      if (typeof raw !== 'string' || !raw) return;
      let entries;
      try { entries = JSON.parse(raw); } catch (err) { return; }
      if (!Array.isArray(entries)) return;
      for (const item of entries) {
        if (this.closed) return;
        if (!Array.isArray(item) || item.length < 2) continue;
        const s = Number(item[0]) || 0;
        if (s <= this.remoteSeq) continue;
        this.remoteSeq = s;
        this._lastSeen = Date.now();
        const msg = item[1];
        if (!msg || typeof msg.t !== 'string') continue;
        if (msg.t === 'ping') { this.send({ t: 'pong' }); continue; }
        if (msg.t === 'pong') continue;
        this.onMessage(msg);
      }
    } catch (err) { /* transient network error; the next poll tries again */ }
    finally { this._pollBusy = false; }
  }

  heartbeat() {
    if (this.closed) return;
    if (Date.now() - this._lastSeen > ARENA_PEER_TIMEOUT_MS) { this.peerClosed('timeout'); return; }
    this.send({ t: 'ping' });
  }

  closeWhenFlushed() {
    if (this.closed) return;
    if (!this._dirty && !this._flushing) { this.close(); return; }
    this._closeWhenFlushed = true;
    this.flush();
  }

  peerClosed(reason) {
    if (this.closed) return;
    const wasOpened = this.opened;
    this.closed = true;
    this.cleanup();
    if (wasOpened) this.onClose(reason);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.cleanup();
  }

  cleanup() {
    clearTimeout(this._flushTimer);
    clearInterval(this._pollTimer);
    clearInterval(this._hbTimer);
    this._flushTimer = null;
    this._pollTimer = null;
    this._hbTimer = null;
  }
}
