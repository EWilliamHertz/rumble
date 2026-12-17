// Arena controller: lobby, room, connection, match start/rematch and plain leave/disconnect handling.
// Room state lives in Firestore (small REST calls). Live gameplay runs on a direct WebRTC link.

import { FIGHTERS, REALMS, STAGES } from './config.js';
import { sound } from './audio.js';
import { Game } from './game.js';
import { fighterIconHtml, stageIconHtml } from './fighter-icons.js';
import { ArenaMatch } from './arena-match.js';
import {
  RoomStore, PeerLink, RelayLink, makeRoomCode, makeClientId, randomSeed, normalizeCode, cleanName
} from './arena-net.js';
import { ARENA_POLL_MS, ARENA_RELAY_INPUT_DELAY } from './arena-config.js';

const $ = (id) => document.getElementById(id);
const FIGHTER_IDS = Object.keys(FIGHTERS);
const STAGE_IDS = Object.keys(STAGES);

const NAME_KEY = 'glimmerfall.arena.name';
const ENTITY_KEY = 'glimmerfall.arena.entity';

const ROOM_STALE_MS = 30000;        // a waiting room with no update for this long is treated as stale in Quick Match
const ROOM_DELETE_STALE_MS = 120000; // stale unclaimed quick rooms older than this are removed
const HEARTBEAT_WRITE_MS = 4000;    // host refreshes updatedAt while waiting alone
const QUICK_WATCH_MS = 1500;        // quick host looks for another open quick room at this pace

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export class Arena {
  constructor(opts = {}) {
    this.opts = opts;
    this.store = new RoomStore();
    this.clientId = makeClientId();

    this.state = 'none'; // none | lobby | room | match | results
    this.searching = false;
    this.busy = false;
    this.searchToken = 0;

    this.code = null;
    this.isHost = false;
    this.quickRoom = false;
    this.room = null;
    this.roomSig = null;
    this.peer = null;
    this.connected = false;
    this.connecting = false;
    this.waitingRelay = false;
    this.connectingGuestId = null;
    this.starting = false;
    this.startCheckBusy = false;

    this.roomPollTimer = null;
    this.pollBusy = false;
    this.lastHbWrite = 0;
    this.quickWatchTimer = null;
    this.watchToken = 0;
    this.quickJoining = false;

    this.match = null;
    this._game = null;
    this.matchId = 0;
    this.matchInfo = null;
    this.side = null;
    this.rematchMe = false;
    this.rematchOther = false;

    this.busyReady = false;
    this.pickBusy = false;
    this.lobbyMsg = '';
    this.lobbyMsgTone = '';
    this.roomMsg = '';
    this.roomMsgTone = '';

    this.name = this.loadName();
    this.bindUi();
  }

  // ---------- small storage helpers ----------

  loadName() {
    try { return String(window.localStorage.getItem(NAME_KEY) || '').slice(0, 14); } catch (err) { return ''; }
  }

  saveName(v) {
    this.name = String(v || '').replace(/[<>]/g, '').slice(0, 14);
    try { window.localStorage.setItem(NAME_KEY, this.name); } catch (err) { /* storage can be blocked */ }
  }

  currentName() {
    const input = $('arena-name');
    const raw = input ? input.value : this.name;
    return cleanName(raw);
  }

  savedEntity() {
    try {
      const id = window.localStorage.getItem(ENTITY_KEY);
      if (id && FIGHTERS[id]) return id;
    } catch (err) { /* ignore */ }
    const fallback = this.opts.defaultEntity ? this.opts.defaultEntity() : null;
    return fallback && FIGHTERS[fallback] ? fallback : 'crown';
  }

  saveEntity(id) {
    try { window.localStorage.setItem(ENTITY_KEY, id); } catch (err) { /* ignore */ }
  }

  // ---------- UI events ----------

  bindUi() {
    $('arena-name').addEventListener('input', (e) => {
      const v = String(e.target.value || '').replace(/[<>]/g, '').slice(0, 14);
      if (v !== e.target.value) e.target.value = v;
      this.saveName(v);
    });

    $('arena-create').addEventListener('click', () => {
      sound.unlock(); sound.ui();
      this.createRoomFlow(false);
    });
    $('arena-quick').addEventListener('click', () => {
      sound.unlock(); sound.ui();
      this.startQuickMatch();
    });
    $('arena-cancel').addEventListener('click', () => {
      sound.ui();
      this.stopSearch();
    });
    $('arena-join').addEventListener('click', () => {
      sound.unlock(); sound.ui();
      this.joinByCode();
    });
    $('arena-code').addEventListener('input', (e) => {
      const v = normalizeCode(e.target.value);
      if (v !== e.target.value) e.target.value = v;
    });
    $('arena-code').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.joinByCode(); }
    });
    $('arena-back').addEventListener('click', () => {
      sound.ui();
      this.stopSearch(true);
      this.resetRoomState();
      this.state = 'none';
      this.opts.onBackToMenu();
    });
    $('arena-controls').addEventListener('click', () => {
      sound.ui();
      this.opts.onOpenControls();
    });

    $('room-leave').addEventListener('click', () => { sound.ui(); this.leaveRoom(); });
    $('room-ready').addEventListener('click', () => { sound.unlock(); this.toggleReady(); });
    $('room-copy').addEventListener('click', () => this.copyCode());

    $('room-entities').addEventListener('click', (e) => {
      const b = e.target.closest('.fighter-option');
      if (!b) return;
      sound.ui();
      this.pickEntity(b.dataset.fighter);
    });
    $('room-stages').addEventListener('click', (e) => {
      const b = e.target.closest('.stage-option');
      if (!b) return;
      if (!this.isHost) {
        this.roomMsg = 'The host picks the stage.';
        this.roomMsgTone = 'is-info';
        this.renderRoom();
        return;
      }
      sound.ui();
      this.pickStage(b.dataset.stage);
    });

    $('modal').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-arena]');
      if (!btn) return;
      const action = btn.dataset.arena;
      sound.unlock();
      sound.ui();
      if (action === 'rematch') this.requestRematch();
      else if (action === 'leave') this.leaveResults();
    });

    window.addEventListener('pagehide', () => this.onPageHide());
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) { this.resetRoomState(); this.state = 'lobby'; this.showLobby('', ''); }
    });
  }

  // ---------- enter / shutdown ----------

  enter() {
    this.stopSearch(true);
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.resetRoomState();
    this.name = this.loadName();
    this.state = 'lobby';
    this.lobbyMsg = '';
    this.lobbyMsgTone = '';
    this.searching = false;
    this.busy = false;
    this.opts.onArenaScreen();
    $('arena').classList.remove('hidden');
    $('arena-room').classList.add('hidden');
    $('arena-name').value = this.name;
    this.renderLobby();
  }

  // Called when the player goes back to the main menu from outside the Arena screens.
  shutdown() {
    if (this.state === 'room' || this.state === 'match' || this.state === 'results') {
      const wasHost = this.isHost;
      const code = this.code;
      this.sendLeaveAndClose();
      if (wasHost && code) this.store.deleteRoom(code).catch(() => {});
      else if (code) this.store.clearGuest(code).catch(() => {});
    }
    this.stopSearch(true);
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.sendLeaveAndClose();
    this.resetRoomState();
    this.state = 'none';
    this.searching = false;
    this.busy = false;
    this.lobbyMsg = '';
    this.lobbyMsgTone = '';
  }

  get game() { return this._game; }

  // ---------- lobby ----------

  netError(err, fallback) {
    if (err && err.network) return 'No connection to the server. Check your internet and try again.';
    if (err && /failed \(403\)/.test(String(err.message || ''))) return 'The Arena server refused the request. The room rules may not be set up yet.';
    return fallback;
  }

  setLobbyStatus(msg, tone) {
    this.lobbyMsg = msg || '';
    this.lobbyMsgTone = tone || '';
    this.renderLobby();
  }

  renderLobby() {
    if (this.state !== 'lobby') return;
    const nameInput = $('arena-name');
    if (document.activeElement !== nameInput) nameInput.value = this.name;
    const lock = this.searching || this.busy;
    $('arena-create').disabled = lock;
    $('arena-quick').disabled = lock;
    $('arena-join').disabled = lock;
    $('arena-code').disabled = this.searching;
    $('arena-name').disabled = this.searching;
    $('arena-cancel').classList.toggle('hidden', !this.searching);
    const st = $('arena-status');
    st.textContent = this.lobbyMsg || '';
    st.className = 'arena-status' + (this.lobbyMsgTone ? ` ${this.lobbyMsgTone}` : '');
  }

  stopSearch(silent = false) {
    this.searchToken = (this.searchToken || 0) + 1;
    const was = this.searching;
    this.searching = false;
    this.busy = false;
    if (was && !silent && this.state === 'lobby') {
      this.lobbyMsg = 'Search cancelled.';
      this.lobbyMsgTone = '';
      this.renderLobby();
    }
  }

  async createRoomFlow(quick) {
    if (this.busy || this.searching) return;
    const name = this.currentName();
    this.busy = true;
    this.lobbyMsg = quick ? 'Finding an open player...' : 'Creating room...';
    this.lobbyMsgTone = 'is-info';
    this.renderLobby();
    try {
      const { code, room } = await this.createFreshRoom({ quick, hostName: name });
      this.busy = false;
      this.enterRoom(code, true, room);
    } catch (err) {
      this.busy = false;
      this.setLobbyStatus(this.netError(err, 'Could not create a room. Check your connection and try again.'), 'is-error');
    }
  }

  async createFreshRoom({ quick, hostName }) {
    const entity = this.savedEntity();
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = makeRoomCode(5);
      const now = Date.now();
      const data = {
        code,
        hostId: this.clientId,
        hostName,
        hostEntity: entity,
        guestId: '',
        guestName: '',
        guestEntity: '',
        stage: 'nexus',
        quick: !!quick,
        hostReady: false,
        guestReady: false,
        status: 'waiting',
        offer: '',
        answer: '',
        relayHost: false,
        relayGuest: false,
        relayH: '',
        relayG: '',
        matchId: 0,
        createdAt: now,
        updatedAt: now
      };
      const res = await this.store.createRoom(code, data);
      if (!res.conflict) return { code, room: res.room || data };
    }
    throw new Error('Could not get a free room code. Try again.');
  }

  async startQuickMatch() {
    if (this.busy || this.searching) return;
    const name = this.currentName();
    this.stopSearch(true);
    const token = this.searchToken;
    this.searching = true;
    this.busy = true;
    this.lobbyMsg = 'Finding an open player...';
    this.lobbyMsgTone = 'is-info';
    $('arena-code').value = '';
    this.renderLobby();
    try {
      const joined = await this.tryJoinQuick(name, token);
      if (token !== this.searchToken) return;
      if (joined) {
        this.searching = false;
        this.busy = false;
        return;
      }
      if (!this.searching) return;
      const { code, room } = await this.createFreshRoom({ quick: true, hostName: name });
      if (token !== this.searchToken) {
        this.store.deleteRoom(code).catch(() => {});
        return;
      }
      this.searching = false;
      this.busy = false;
      this.enterRoom(code, true, room);
      this.startQuickWatch();
    } catch (err) {
      if (token === this.searchToken) {
        this.searching = false;
        this.busy = false;
        this.setLobbyStatus(this.netError(err, 'Quick Match could not reach the server. Check your connection and try again.'), 'is-error');
      }
    }
  }

  recentEnough(room) {
    const t = Number(room && room.updatedAt) || 0;
    return Date.now() - t <= ROOM_STALE_MS;
  }

  async tryJoinQuick(name, token) {
    const rooms = await this.store.queryWaiting();
    const now = Date.now();
    for (const r of rooms) {
      if (!r || r.code == null) continue;
      if (r.status === 'waiting' && !r.guestId && r.updatedAt && now - Number(r.updatedAt) > ROOM_DELETE_STALE_MS) {
        this.store.deleteRoom(r.code).catch(() => {});
      }
    }
    if (token !== this.searchToken || !this.searching) return false;
    const cands = rooms.filter((r) => r && r.quick === true && r.status === 'waiting' && !r.guestId
      && r.hostId && r.hostId !== this.clientId && this.recentEnough(r)
      && FIGHTERS[r.hostEntity] && STAGES[r.stage])
      .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0));
    for (const r of cands) {
      if (token !== this.searchToken || !this.searching) return false;
      const joined = await this.tryJoinRoom(r.code, name);
      if (joined) {
        this.enterRoom(r.code, false, joined);
        return true;
      }
    }
    return false;
  }

  async tryJoinRoom(code, name) {
    const room = await this.store.getRoom(code);
    if (!room || room.status !== 'waiting' || room.guestId) return null;
    if (!room.hostId || !FIGHTERS[room.hostEntity] || !STAGES[room.stage]) return null;
    const entity = this.savedEntity();
    const partial = {
      guestId: this.clientId,
      guestName: name,
      guestEntity: entity,
      guestReady: false,
      answer: '',
      relayHost: false,
      relayGuest: false,
      relayH: '',
      relayG: '',
      updatedAt: Date.now()
    };
    const updated = await this.store.updateRoom(code, partial);
    if (!updated) return null;
    const check = await this.store.getRoom(code);
    if (!check || check.guestId !== this.clientId || check.status !== 'waiting') return null;
    return check;
  }

  async joinByCode() {
    if (this.busy || this.searching) return;
    const input = $('arena-code');
    const code = normalizeCode(input.value);
    input.value = code;
    if (code.length !== 5) {
      this.setLobbyStatus('Enter the 5-character room code.', 'is-error');
      return;
    }
    const name = this.currentName();
    this.busy = true;
    this.lobbyMsg = 'Joining room...';
    this.lobbyMsgTone = 'is-info';
    this.renderLobby();
    try {
      const room = await this.store.getRoom(code);
      this.busy = false;
      if (!room || room.status === 'closed') {
        this.setLobbyStatus('Room not found. Check the code.', 'is-error');
        return;
      }
      if (room.status !== 'waiting' || room.guestId) {
        this.setLobbyStatus('That room is already full or in a match.', 'is-error');
        return;
      }
      const joined = await this.tryJoinRoom(code, name);
      if (!joined) {
        this.setLobbyStatus('That room is already full or no longer open.', 'is-error');
        return;
      }
      this.enterRoom(code, false, joined);
    } catch (err) {
      this.busy = false;
      this.setLobbyStatus(this.netError(err, 'Could not join the room. Check your connection and try again.'), 'is-error');
    }
  }

  startQuickWatch() {
    this.clearQuickWatch();
    const token = ++this.watchToken;
    this.quickWatchTimer = setInterval(() => this.quickHostTick(token), QUICK_WATCH_MS);
  }

  clearQuickWatch() {
    this.watchToken = (this.watchToken || 0) + 1;
    if (this.quickWatchTimer) clearInterval(this.quickWatchTimer);
    this.quickWatchTimer = null;
    this.quickJoining = false;
  }

  async quickHostTick(token) {
    if (token !== this.watchToken) return;
    if (this.state !== 'room' || !this.isHost || !this.quickRoom) return;
    if (!this.room || this.room.guestId) { this.clearQuickWatch(); return; }
    if (this.quickJoining || this.connecting) return;
    this.quickJoining = true;
    try {
      const rooms = await this.store.queryWaiting();
      if (token !== this.watchToken) return;
      if (this.state !== 'room' || !this.isHost || !this.quickRoom) return;
      if (!this.room || this.room.guestId) { this.clearQuickWatch(); return; }
      // Tie-break: only the lower client id joins, so two searching players meet in one room.
      const cand = rooms.filter((r) => r && r.quick === true && r.code !== this.code
        && r.status === 'waiting' && !r.guestId && r.hostId && r.hostId > this.clientId
        && this.recentEnough(r) && FIGHTERS[r.hostEntity] && STAGES[r.stage])
        .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0))[0];
      if (!cand) return;
      const joined = await this.tryJoinRoom(cand.code, this.currentName());
      if (!joined) return;
      if (token !== this.watchToken) {
        return;
      }
      const oldCode = this.code;
      this.clearQuickWatch();
      this.stopRoomPoll();
      this.cancelRoomHeartbeat();
      this.sendLeaveAndClose();
      this.store.deleteRoom(oldCode).catch(() => {});
      this.resetRoomState();
      this.enterRoom(cand.code, false, joined);
    } catch (err) {
      /* Quick Match lookup is best effort; the room keeps waiting. */
    } finally {
      this.quickJoining = false;
    }
  }

  // ---------- room ----------

  enterRoom(code, isHost, roomData) {
    this.stopSearch(true);
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.closePeer(0);
    this.code = code;
    this.isHost = isHost;
    this.room = roomData || null;
    this.quickRoom = !!(roomData && roomData.quick);
    this.connected = false;
    this.connecting = false;
    this.waitingRelay = false;
    this.connectingGuestId = null;
    this.starting = false;
    this.roomMsg = '';
    this.roomMsgTone = '';
    this.roomSig = null;
    this.match = null;
    this._game = null;
    this.matchId = (roomData && Number(roomData.matchId)) || 0;
    this.matchInfo = null;
    this.side = null;
    this.rematchMe = false;
    this.rematchOther = false;
    this.busyReady = false;
    this.pickBusy = false;
    this.busy = false;
    this.state = 'room';

    this.opts.onArenaScreen();
    $('arena').classList.add('hidden');
    $('arena-room').classList.remove('hidden');
    this.renderRoom(true);
    this.startRoomPoll();
    if (!isHost) this.connectGuest();
  }

  startRoomPoll() {
    this.stopRoomPoll();
    this.lastHbWrite = 0;
    this.pollBusy = false;
    this.roomPollTimer = setInterval(() => this.roomPollTick(), ARENA_POLL_MS);
    this.roomPollTick();
  }

  stopRoomPoll() {
    if (this.roomPollTimer) clearInterval(this.roomPollTimer);
    this.roomPollTimer = null;
    this.pollBusy = false;
  }

  cancelRoomHeartbeat() { this.lastHbWrite = 0; }

  async roomPollTick() {
    if (this.state !== 'room' || !this.code || this.pollBusy) return;
    this.pollBusy = true;
    let networkError = false;
    try {
      if (this.isHost && !this.connected && Date.now() - this.lastHbWrite > HEARTBEAT_WRITE_MS) {
        this.lastHbWrite = Date.now();
        this.store.updateRoom(this.code, { updatedAt: Date.now() }).catch(() => {});
      }
      const room = await this.store.getRoom(this.code);
      if (this.state !== 'room' || !this.code) return;
      if (!room || room.status === 'closed') {
        this.returnFromMissingRoom();
        return;
      }
      if (!this.isHost && room.guestId !== this.clientId) {
        this.bailToLobby('That room is no longer open.', 'is-info', false);
        return;
      }
      // Host was connecting to a guest who has since cleared their slot.
      if (this.isHost && this.connecting && this.connectingGuestId && room.guestId !== this.connectingGuestId) {
        this.bailToLobby('The other player left.', 'is-info', true);
        return;
      }
      this.room = room;
      if (this.isHost && this.connected && !room.guestId) {
        this.handleOtherGone('leave');
        return;
      }
      if (this.waitingRelay && room.relayHost && room.relayGuest) {
        this.startRelayLink();
      } else if (this.isHost && room.guestId && !this.peer && !this.connecting) {
        this.clearQuickWatch();
        this.connectHost(room.guestId);
      }
      this.renderRoom();
      if (this.isHost && this.connected && room.hostReady && room.guestReady && room.guestId && room.status === 'waiting' && !this.starting) {
        this.checkStart();
      }
    } catch (err) {
      networkError = true;
      if (this.state === 'room') {
        if (this.roomMsg !== 'Connection problem. Retrying...') {
          this.roomMsg = 'Connection problem. Retrying...';
          this.roomMsgTone = 'is-error';
          this.renderRoom();
        }
      }
    } finally {
      this.pollBusy = false;
      if (!networkError && this.state === 'room' && this.roomMsg === 'Connection problem. Retrying...') {
        this.roomMsg = '';
        this.roomMsgTone = '';
        this.renderRoom();
      }
    }
  }

  returnFromMissingRoom() {
    const wasHost = this.isHost;
    if (wasHost && this.code) this.store.deleteRoom(this.code).catch(() => {});
    this.bailToLobby('The room was closed.', 'is-info', false);
  }

  // Close everything for this room and show the lobby with a plain message.
  bailToLobby(msg, tone, deleteRoom) {
    const code = this.code;
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.stopSearch(true);
    this.sendLeaveAndClose();
    if (deleteRoom && code) this.store.deleteRoom(code).catch(() => {});
    this.resetRoomState();
    this.showLobby(msg, tone);
  }

  sendLeaveAndClose() {
    const peer = this.peer;
    this.peer = null;
    if (peer) {
      if (peer.opened) peer.send({ t: 'leave' });
      if (peer.closeWhenFlushed && peer.opened) peer.closeWhenFlushed();
      else setTimeout(() => peer.close(), 140);
    }
  }

  closePeer(delay = 0) {
    const peer = this.peer;
    this.peer = null;
    if (!peer) return;
    if (delay > 0) setTimeout(() => peer.close(), delay);
    else peer.close();
  }

  resetRoomState() {
    this.closePeer(0);
    this.code = null;
    this.isHost = false;
    this.quickRoom = false;
    this.room = null;
    this.roomSig = null;
    this.connected = false;
    this.connecting = false;
    this.waitingRelay = false;
    this.connectingGuestId = null;
    this.starting = false;
    this.startCheckBusy = false;
    this.match = null;
    this._game = null;
    this.matchId = 0;
    this.matchInfo = null;
    this.side = null;
    this.rematchMe = false;
    this.rematchOther = false;
    this.busyReady = false;
    this.pickBusy = false;
    this.roomMsg = '';
    this.roomMsgTone = '';
  }

  // ---------- connection ----------

  makePeer(role, remoteId, kind = 'direct') {
    const Link = kind === 'relay' ? RelayLink : PeerLink;
    const peer = new Link({
      role,
      store: this.store,
      code: this.code,
      myId: this.clientId,
      remoteId,
      onOpen: () => this.onPeerOpen(peer),
      onMessage: (msg) => this.onPeerMessage(peer, msg),
      onClose: (reason) => this.onPeerClose(peer, reason)
    });
    this.peer = peer;
    return peer;
  }

  async connectHost(guestId) {
    if (this.state !== 'room' || !this.isHost) return;
    this.connecting = true;
    this.connected = false;
    this.connectingGuestId = guestId;
    this.roomMsg = 'Connecting to the other player...';
    this.roomMsgTone = 'is-info';
    this.renderRoom();
    const peer = this.makePeer('host', guestId);
    try {
      await peer.open();
    } catch (err) {
      if (this.peer !== peer) return;
      this.peer = null;
      this.connecting = false;
      this.connected = false;
      this.connectingGuestId = null;
      if (this.state !== 'room') return;
      const gone = err && (err.message === 'room-gone' || err.message === 'room-closed');
      if (gone) {
        this.returnFromMissingRoom();
        return;
      }
      this.startRelayWait();
    }
  }

  async connectGuest() {
    if (this.state !== 'room' || this.isHost || !this.room || !this.room.hostId) return;
    this.connecting = true;
    this.roomMsg = 'Connecting to the other player...';
    this.roomMsgTone = 'is-info';
    this.renderRoom();
    const peer = this.makePeer('guest', this.room.hostId);
    try {
      await peer.open();
    } catch (err) {
      if (this.peer !== peer) return;
      this.peer = null;
      this.connecting = false;
      this.connected = false;
      if (this.state !== 'room') return;
      const gone = err && (err.message === 'room-gone' || err.message === 'room-closed');
      if (gone) {
        this.bailToLobby('The room was closed.', 'is-info', false);
        return;
      }
      this.startRelayWait();
    }
  }

  // Direct WebRTC could not connect. Mark this side ready for the Firestore room relay and wait for the other side.
  async startRelayWait() {
    if (this.state !== 'room' || !this.code) return;
    const otherPresent = this.isHost ? !!(this.room && this.room.guestId) : !!(this.room && this.room.hostId);
    if (!otherPresent) {
      this.bailToLobby(this.isHost ? 'The other player left.' : 'The room was closed.', 'is-info', this.isHost);
      return;
    }
    this.waitingRelay = true;
    this.connecting = true;
    this.connected = false;
    this.connectingGuestId = this.isHost ? (this.room && this.room.guestId) || null : null;
    this.roomMsg = 'Connecting through the Arena relay...';
    this.roomMsgTone = 'is-info';
    this.renderRoom();
    const field = this.isHost ? 'relayHost' : 'relayGuest';
    try {
      const updated = await this.store.updateRoom(this.code, { [field]: true, updatedAt: Date.now() });
      if (this.state !== 'room') return;
      if (!updated) { this.returnFromMissingRoom(); return; }
      this.room = updated;
      if (this.waitingRelay && updated.relayHost && updated.relayGuest) {
        this.startRelayLink();
      } else if (this.waitingRelay) {
        this.renderRoom();
      }
    } catch (err) {
      if (this.state !== 'room' || !this.waitingRelay) return;
      this.waitingRelay = false;
      this.connecting = false;
      this.connectingGuestId = null;
      const code = this.code;
      if (!this.isHost && code) this.store.clearGuest(code).catch(() => {});
      this.bailToLobby('Could not connect to the other player. Try again.', 'is-error', this.isHost);
    }
  }

  startRelayLink() {
    if (this.state !== 'room' || this.peer || this.connected || !this.room) return;
    const remoteId = this.isHost ? this.room.guestId : this.room.hostId;
    if (!remoteId) return;
    this.waitingRelay = false;
    this.connecting = true;
    this.connectingGuestId = null;
    const peer = this.makePeer(this.isHost ? 'host' : 'guest', remoteId, 'relay');
    peer.open().catch((err) => {
      if (this.peer !== peer) return;
      this.peer = null;
      this.connecting = false;
      this.connected = false;
      if (this.state !== 'room') return;
      const gone = err && (err.message === 'room-gone' || err.message === 'room-closed');
      const code = this.code;
      if (!this.isHost && code) this.store.clearGuest(code).catch(() => {});
      if (gone) this.returnFromMissingRoom();
      else this.bailToLobby('Could not connect to the other player. Try again.', 'is-error', this.isHost);
    });
  }

  onPeerOpen(peer) {
    if (this.peer !== peer || this.state !== 'room') return;
    this.connecting = false;
    this.waitingRelay = false;
    this.connectingGuestId = null;
    this.connected = true;
    this.roomMsg = '';
    this.roomMsgTone = '';
    this.renderRoom();
  }

  onPeerMessage(peer, msg) {
    if (this.peer !== peer) return;
    if (msg.t === 'leave') {
      this.handleOtherGone('leave');
      return;
    }
    if (msg.t === 'start') {
      if (this.isHost) return;
      if (this.state === 'room' || (this.state === 'results' && this.rematchMe)) {
        if (Number(msg.m) <= (this.matchId || 0)) return;
        this.beginMatch({
          m: Number(msg.m),
          seed: Number(msg.seed) | 0,
          stage: msg.stage,
          hostEntity: msg.hostEntity,
          guestEntity: msg.guestEntity,
          hostName: msg.hostName,
          guestName: msg.guestName
        }, 'p2');
      }
      return;
    }
    if (msg.t === 'in') {
      if (this.match && !this.match.finished && msg.m === this.matchId) this.match.receive(msg);
      return;
    }
    if (msg.t === 'rematch') {
      if (this.state !== 'results' || msg.m !== this.matchId) return;
      this.rematchOther = true;
      this.renderResults();
      if (this.isHost && this.rematchMe) this.hostLaunchRematch();
    }
  }

  onPeerClose(peer, reason) {
    if (this.peer !== peer) return;
    this.handleOtherGone(reason === 'leave' || reason === 'room-gone' ? 'leave' : 'disconnected');
  }

  handleOtherGone(reason) {
    if (this.state === 'lobby' || this.state === 'none') {
      this.closePeer(0);
      return;
    }
    const wasHost = this.isHost;
    const code = this.code;
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.sendLeaveAndClose();
    if (wasHost && code) this.store.deleteRoom(code).catch(() => {});
    const msg = reason === 'leave' ? 'The other player left.' : 'The other player disconnected.';
    this.resetRoomState();
    this.showLobby(msg, 'is-info');
  }

  // ---------- room actions ----------

  async pickEntity(id) {
    if (!FIGHTERS[id] || this.state !== 'room' || this.pickBusy) return;
    const room = this.room || {};
    const current = this.isHost ? room.hostEntity : room.guestEntity;
    if (current === id) return;
    this.pickBusy = true;
    this.saveEntity(id);
    const partial = this.isHost
      ? { hostEntity: id, hostReady: false, updatedAt: Date.now() }
      : { guestEntity: id, guestReady: false, updatedAt: Date.now() };
    try {
      const updated = await this.store.updateRoom(this.code, partial);
      if (this.state !== 'room') return;
      if (!updated) { this.returnFromMissingRoom(); return; }
      this.room = { ...(this.room || {}), ...partial };
      this.roomMsg = '';
      this.roomMsgTone = '';
      this.renderRoom();
    } catch (err) {
      if (this.state === 'room') {
        this.roomMsg = 'Connection problem. Try again.';
        this.roomMsgTone = 'is-error';
        this.renderRoom();
      }
    } finally {
      this.pickBusy = false;
    }
  }

  async pickStage(id) {
    if (!STAGES[id] || this.state !== 'room' || !this.isHost) return;
    if (this.room && this.room.stage === id) return;
    this.pickBusy = true;
    const partial = { stage: id, hostReady: false, guestReady: false, updatedAt: Date.now() };
    try {
      const updated = await this.store.updateRoom(this.code, partial);
      if (this.state !== 'room') return;
      if (!updated) { this.returnFromMissingRoom(); return; }
      this.room = { ...(this.room || {}), ...partial };
      this.roomMsg = '';
      this.roomMsgTone = '';
      this.renderRoom();
    } catch (err) {
      if (this.state === 'room') {
        this.roomMsg = 'Connection problem. Try again.';
        this.roomMsgTone = 'is-error';
        this.renderRoom();
      }
    } finally {
      this.pickBusy = false;
    }
  }

  async toggleReady() {
    if (this.state !== 'room' || this.busyReady || !this.room) return;
    const otherPresent = this.isHost ? !!this.room.guestId : !!this.room.hostId;
    if (!this.connected || !this.peer || !otherPresent) {
      this.roomMsg = otherPresent ? 'Still connecting to the other player...' : 'Waiting for the other player to join.';
      this.roomMsgTone = 'is-info';
      this.renderRoom();
      return;
    }
    const myReady = this.isHost ? !!this.room.hostReady : !!this.room.guestReady;
    const next = !myReady;
    this.busyReady = true;
    const partial = this.isHost
      ? { hostReady: next, updatedAt: Date.now() }
      : { guestReady: next, updatedAt: Date.now() };
    try {
      const updated = await this.store.updateRoom(this.code, partial);
      if (this.state !== 'room') return;
      if (!updated) { this.returnFromMissingRoom(); return; }
      this.room = { ...(this.room || {}), ...partial };
      this.roomMsg = '';
      this.roomMsgTone = '';
      sound.ui();
      this.renderRoom();
      if (this.isHost && next && this.room.guestReady) this.checkStart();
    } catch (err) {
      if (this.state === 'room') {
        this.roomMsg = 'Connection problem. Try again.';
        this.roomMsgTone = 'is-error';
        this.renderRoom();
      }
    } finally {
      this.busyReady = false;
    }
  }

  async checkStart() {
    if (this.state !== 'room' || this.isHost !== true || !this.connected || this.starting) return;
    if (this.startCheckBusy) return;
    this.startCheckBusy = true;
    try {
      const room = await this.store.getRoom(this.code);
      if (this.state !== 'room' || !this.isHost || !this.connected || this.starting) return;
      if (!room || room.status !== 'waiting' || !room.guestId) return;
      this.room = room;
      this.renderRoom();
      if (room.hostReady && room.guestReady) this.hostLaunchFromRoom(room);
    } catch (err) {
      /* the next room poll tries again */
    } finally {
      this.startCheckBusy = false;
    }
  }

  hostLaunchFromRoom(room) {
    if (this.starting || this.state !== 'room' || !this.isHost || !this.peer) return;
    const stage = STAGES[room.stage] ? room.stage : 'nexus';
    const hostEntity = FIGHTERS[room.hostEntity] ? room.hostEntity : this.savedEntity();
    const guestEntity = FIGHTERS[room.guestEntity] ? room.guestEntity : 'seraph';
    const info = {
      m: (Number(room.matchId) || 0) + 1,
      seed: randomSeed(),
      stage,
      hostEntity,
      guestEntity,
      hostName: cleanName(room.hostName),
      guestName: cleanName(room.guestName)
    };
    this.starting = true;
    this.store.updateRoom(this.code, {
      status: 'playing', matchId: info.m, seed: info.seed, stage,
      hostEntity, guestEntity, hostReady: false, guestReady: false, updatedAt: Date.now()
    }).catch(() => {});
    this.peer.send({ t: 'start', ...info });
    this.beginMatch(info, 'p1');
  }

  hostLaunchRematch() {
    if (this.state !== 'results' || !this.isHost || !this.matchInfo || !this.peer) return;
    const mi = this.matchInfo;
    const m = (this.matchId || 0) + 1;
    const info = {
      m,
      seed: randomSeed(),
      stage: mi.stage,
      hostEntity: mi.hostEntity,
      guestEntity: mi.guestEntity,
      hostName: mi.hostName,
      guestName: mi.guestName
    };
    this.store.updateRoom(this.code, { status: 'playing', matchId: m, seed: info.seed, updatedAt: Date.now() }).catch(() => {});
    this.peer.send({ t: 'start', ...info });
    this.beginMatch(info, 'p1');
  }

  async copyCode() {
    const code = this.code || '';
    if (!code) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        this.roomMsg = 'Room code copied.';
        this.roomMsgTone = 'is-ok';
      } else {
        this.roomMsg = 'Copy the room code above.';
        this.roomMsgTone = 'is-info';
      }
    } catch (err) {
      this.roomMsg = 'Copy the room code above.';
      this.roomMsgTone = 'is-info';
    }
    if (this.state === 'room') this.renderRoom();
  }

  // ---------- room rendering ----------

  playerCardHtml(roleTag, p, fallbackName) {
    if (!p.present) {
      return `<span class="rp-tag">${roleTag}</span>
        <span class="rp-main"><span class="rp-icon" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="16" fill="none" stroke="rgba(150,180,230,0.4)" stroke-width="2" stroke-dasharray="4 4"/></svg></span><span class="rp-name">Waiting for player...</span></span>
        <span class="rp-sub">Share the room code.</span>`;
    }
    const entity = FIGHTERS[p.entity] ? p.entity : 'crown';
    const f = FIGHTERS[entity];
    const ready = p.ready ? 'Ready' : 'Not ready';
    return `<span class="rp-tag">${roleTag}${p.you ? ' · YOU' : ''}</span>
      <span class="rp-main"><span class="rp-icon" aria-hidden="true">${fighterIconHtml(entity)}</span><span class="rp-name">${esc(p.name || fallbackName)}</span></span>
      <span class="rp-sub">${f.name} · ${ready}</span>`;
  }

  renderRoom(force = false) {
    if (this.state !== 'room') return;
    const room = this.room;
    if (!room) return;
    const stage = STAGES[room.stage] || STAGES.nexus;
    const myEntity = (this.isHost ? room.hostEntity : room.guestEntity) || this.savedEntity();
    const otherPresent = this.isHost ? !!room.guestId : !!room.hostId;

    $('room-code').textContent = this.code || room.code || '-----';
    $('room-eyebrow').textContent = `ARENA ROOM · ${stage.name.toUpperCase()}`;
    $('room-code-hint').textContent = this.isHost ? 'Share this code with the other player.' : 'Room code. Keep this page open.';

    // Status line
    const myReadyNow = this.isHost ? !!room.hostReady : !!room.guestReady;
    const otherReadyNow = this.isHost ? !!room.guestReady : !!room.hostReady;
    let statusText = '';
    let statusTone = '';
    if (this.roomMsg) { statusText = this.roomMsg; statusTone = this.roomMsgTone || 'is-info'; }
    else if (!otherPresent) { statusText = 'Waiting for the other player to join.'; statusTone = ''; }
    else if (this.waitingRelay) { statusText = 'Connecting through the Arena relay...'; statusTone = 'is-info'; }
    else if (this.connecting) { statusText = 'Connecting to the other player...'; statusTone = 'is-info'; }
    else if (this.connected) {
      if (room.hostReady && room.guestReady) { statusText = 'Starting the match...'; statusTone = 'is-ok'; }
      else if (myReadyNow && !otherReadyNow) { statusText = 'You are ready. Waiting for the other player to press Ready.'; statusTone = 'is-ok'; }
      else if (!myReadyNow && otherReadyNow) { statusText = 'The other player is ready. Press Ready to start.'; statusTone = 'is-ok'; }
      else { statusText = 'Connected. Both players press Ready to start.'; statusTone = 'is-ok'; }
    }
    else { statusText = 'Waiting for the other player...'; statusTone = ''; }
    const st = $('room-status');
    st.textContent = statusText;
    st.className = 'arena-status' + (statusTone ? ` ${statusTone}` : '');

    // Ready button
    const myReady = this.isHost ? !!room.hostReady : !!room.guestReady;
    const bothReady = !!room.hostReady && !!room.guestReady;
    const readyBtn = $('room-ready');
    let readyLabel = 'Ready';
    if (bothReady) readyLabel = 'Starting...';
    else if (myReady) readyLabel = 'Cancel ready';
    readyBtn.innerHTML = `<span class="btn-title">${readyLabel}</span>`;
    readyBtn.disabled = !this.connected || !otherPresent || this.busyReady || bothReady;

    const sig = [this.isHost ? 1 : 0, room.hostId || '', room.hostName || '', room.hostEntity || '', room.hostReady ? 1 : 0,
      room.guestId || '', room.guestName || '', room.guestEntity || '', room.guestReady ? 1 : 0, room.stage || ''].join('|');
    if (!force && sig === this.roomSig) return;
    this.roomSig = sig;

    const hostP = { present: !!room.hostId, name: room.hostName, entity: room.hostEntity, ready: !!room.hostReady, you: this.isHost };
    const guestP = { present: !!room.guestId, name: room.guestName, entity: room.guestEntity, ready: !!room.guestReady, you: !this.isHost };
    $('room-p1').innerHTML = this.playerCardHtml('P1 · HOST', hostP, 'Host');
    $('room-p2').innerHTML = this.playerCardHtml('P2 · GUEST', guestP, 'Player');

    $('room-entity-title').textContent = this.isHost ? 'Your Entity (P1)' : 'Your Entity (P2)';
    $('room-entities').innerHTML = FIGHTER_IDS.map((id) => {
      const f = FIGHTERS[id];
      const realm = REALMS[f.realm];
      const on = id === myEntity;
      return `<button type="button" class="fighter-option${on ? ' selected' : ''}" data-fighter="${id}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="fo-icon" aria-hidden="true">${fighterIconHtml(id)}</span>
        <span class="fo-text"><span class="fo-name">${esc(f.name)}</span><span class="fo-desc">${esc(f.shortName)} · ${esc(realm ? realm.name : '')}</span></span>
      </button>`;
    }).join('');

    $('room-stages').innerHTML = STAGE_IDS.map((id) => {
      const s = STAGES[id];
      const on = id === stage.id;
      const locked = !this.isHost;
      return `<button type="button" class="stage-option${on ? ' selected' : ''}${locked ? ' readonly' : ''}" data-stage="${id}" role="radio" aria-checked="${on ? 'true' : 'false'}"${locked ? ' aria-disabled="true"' : ''}>
        <span class="so-icon" aria-hidden="true">${stageIconHtml(id)}</span>
        <span class="fo-text"><span class="fo-name">${esc(s.name)}</span><span class="fo-desc">${esc(s.tagline)}</span></span>
      </button>`;
    }).join('');
    const hazardNote = stage.hazard ? ` Hazard: ${stage.hazard.name}.` : ' No hazards.';
    $('room-stage-hint').textContent = this.isHost
      ? `${stage.desc}${hazardNote} You pick the stage.`
      : `${stage.desc}${hazardNote} The host picks the stage.`;
  }

  // ---------- match launch ----------

  beginMatch(info, side) {
    const p1 = FIGHTERS[info.hostEntity] ? info.hostEntity : 'crown';
    const p2 = FIGHTERS[info.guestEntity] ? info.guestEntity : 'seraph';
    const stage = STAGES[info.stage] ? info.stage : 'nexus';
    const hostName = cleanName(info.hostName);
    const guestName = cleanName(info.guestName);
    const config = {
      mode: 'arena',
      p1,
      p2,
      p2Type: 'human',
      stage,
      showHitboxes: false,
      stocks: 3,
      seed: Number(info.seed) | 0,
      names: { p1: hostName, p2: guestName }
    };
    const game = new Game(config);
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.stopSearch(true);
    this.matchId = Number(info.m) || (this.matchId + 1);
    this.matchInfo = { stage, hostEntity: p1, guestEntity: p2, hostName, guestName };
    this.side = side;
    this._game = game;
    this.rematchMe = false;
    this.rematchOther = false;
    this.starting = false;
    this.startCheckBusy = false;
    this.roomMsg = '';
    this.state = 'match';
    this.match = new ArenaMatch({
      side,
      matchId: this.matchId,
      peer: this.peer,
      game,
      onDone: (g) => this.onGameDone(g),
      inputDelay: this.peer && this.peer.isRelay ? ARENA_RELAY_INPUT_DELAY : undefined
    });
    this.opts.onEnterMatch(game);
  }

  frame(dt, polled) {
    if (this.state !== 'match' || !this.match || !this._game) return;
    if (this._game.phase === 'done') return;
    this.match.frame(dt, polled);
  }

  onGameDone() {
    if (this.state !== 'match') return;
    this.state = 'results';
    this.rematchMe = false;
    this.rematchOther = false;
    if (this.isHost && this.code) {
      this.store.updateRoom(this.code, { status: 'done', updatedAt: Date.now() }).catch(() => {});
    }
    this.opts.onShowResults();
    this.renderResults();
  }

  // ---------- results ----------

  renderResults() {
    if (this.state !== 'results' || !this._game || !this.matchInfo) return;
    const game = this._game;
    const mi = this.matchInfo;
    const hostName = mi.hostName;
    const guestName = mi.guestName;
    const p1 = game.player1;
    const p2 = game.player2;
    const winnerIdx = game.result ? game.result.winner : null;
    const winner = winnerIdx === 0 ? p1 : (winnerIdx === 1 ? p2 : null);
    const winName = winner ? (winner.index === 0 ? hostName : guestName) : '';
    const title = winner ? `${winName} wins!` : 'Draw';
    const sub = winner
      ? `${winName} ends the duel with ${winner.stocks} of 3 stocks left. Every number below comes from this match.`
      : 'Both fighters ran out of stocks at the same time.';
    const rows = [
      ['Damage dealt', `${Math.round(p1.stats.damage)}%`, `${Math.round(p2.stats.damage)}%`],
      ['Hits landed', p1.stats.hits, p2.stats.hits],
      ['KOs', p1.stats.kos, p2.stats.kos],
      ['Falls', p1.stats.falls, p2.stats.falls],
      ['Glimmer orbs', p1.stats.orbs, p2.stats.orbs],
      ['Final Glimmer hits', p1.stats.finalsHit, p2.stats.finalsHit]
    ];
    const table = `
      <table class="stats">
        <thead><tr><th>Match result</th><th>P1 · ${esc(hostName)}</th><th>P2 · ${esc(guestName)}</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody>
      </table>`;
    let note;
    if (this.rematchMe) note = 'Waiting for the other player.';
    else if (this.rematchOther) note = 'The other player wants a rematch.';
    else note = 'Rematch keeps the same Entities and stage.';
    const rematchDisabled = this.rematchMe ? ' disabled' : '';
    const rematchTitle = this.rematchMe ? 'Waiting for other player...' : 'Rematch';
    $('modal-card').innerHTML = `
      <p class="eyebrow">ARENA · ${game.stage.name.toUpperCase()}</p>
      <h2>${esc(title)}</h2>
      <p class="result-sub">${esc(sub)}</p>
      ${table}
      <p class="result-time">Match time ${fmtClock(game.matchTime)} · 3 stocks · ${game.stage.name}</p>
      <p class="result-time" id="arena-rematch-note">${esc(note)}</p>
      <div class="modal-buttons">
        <button type="button" class="btn-ghost" data-arena="leave">Leave</button>
        <button type="button" class="btn btn-primary" data-arena="rematch"${rematchDisabled}><span class="btn-title">${esc(rematchTitle)}</span></button>
      </div>`;
    $('modal').classList.remove('hidden');
  }

  requestRematch() {
    if (this.state !== 'results' || this.rematchMe || !this.peer) return;
    if (!this.peer.send({ t: 'rematch', m: this.matchId })) return;
    this.rematchMe = true;
    this.renderResults();
    if (this.isHost && this.rematchOther) this.hostLaunchRematch();
  }

  leaveResults() {
    if (this.state !== 'results') return;
    const wasHost = this.isHost;
    const code = this.code;
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.sendLeaveAndClose();
    if (wasHost && code) this.store.deleteRoom(code).catch(() => {});
    this.resetRoomState();
    this.showLobby('', '');
  }

  leaveRoom() {
    if (this.state !== 'room') return;
    const wasHost = this.isHost;
    const code = this.code;
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.stopSearch(true);
    this.sendLeaveAndClose();
    if (wasHost) {
      if (code) this.store.deleteRoom(code).catch(() => {});
    } else if (code) {
      this.store.clearGuest(code).catch(() => {});
    }
    this.resetRoomState();
    this.showLobby('', '');
  }

  showLobby(msg, tone) {
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.stopSearch(true);
    this.resetRoomState();
    this.state = 'lobby';
    this.lobbyMsg = msg || '';
    this.lobbyMsgTone = tone || '';
    this.searching = false;
    this.busy = false;
    this.opts.onArenaScreen();
    $('arena').classList.remove('hidden');
    $('arena-room').classList.add('hidden');
    $('arena-name').value = this.name;
    this.renderLobby();
  }

  // ---------- page unload ----------

  onPageHide() {
    if (this.state === 'lobby' || this.state === 'none') return;
    const wasHost = this.isHost;
    const code = this.code;
    const peer = this.peer;
    this.peer = null;
    if (peer) {
      if (peer.opened) peer.send({ t: 'leave' });
      if (peer.closeWhenFlushed && peer.opened) peer.closeWhenFlushed();
      else peer.close();
    }
    if (code) {
      if (wasHost) this.store.deleteRoom(code).catch(() => {});
      else this.store.clearGuest(code).catch(() => {});
    }
    this.stopRoomPoll();
    this.clearQuickWatch();
    this.cancelRoomHeartbeat();
    this.resetRoomState();
  }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
