// App controller for GlimmerFall Rumble: menus, flow, keybinds, Arena and the game loop.
// Single player: guided duel, Practice, and Versus vs CPU. Arena: live two-player matches over the internet.
import { FIGHTERS, REALMS, STAGES, UI, VIEW } from './config.js';
import { Input, ACTION_INFO, getBindings, keyLabel, rebindKey, resetBindings } from './input.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { sound } from './audio.js';
import { fighterIconHtml, stageIconHtml } from './fighter-icons.js';
import { Arena } from './arena.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = new Renderer();
const input = new Input();
const FIGHTER_IDS = Object.keys(FIGHTERS);


let appState = 'menu'; // menu | setup | arena | playing | paused | results
let game = null;
let resultsShown = false;
let modalMode = null; // pause | results | controls
let practiceFighter = 'crown';
let setup = { p1: 'crown', p2: 'seraph', stage: 'nexus' };
let lastTs = performance.now();
let controlsReturn = null; // null | 'pause'
let rebindTarget = null; // action id while waiting for a key press
let controlsStatus = '';
let controlsStatusTone = '';

// ---------- menu and screen flow ----------

function hideScreens() {
  $('menu').classList.add('hidden');
  $('setup').classList.add('hidden');
  $('arena').classList.add('hidden');
  $('arena-room').classList.add('hidden');
  $('modal').classList.add('hidden');
  document.body.classList.remove('modal-open');
  modalMode = null;
  controlsReturn = null;
  rebindTarget = null;
  controlsStatus = '';
  controlsStatusTone = '';
}

function openMenu() {
  if (arena) arena.shutdown();
  appState = 'menu';
  game = null;
  resultsShown = false;
  input.active = false;
  input.clearAll();
  hideScreens();
  document.body.classList.remove('in-match');
  $('menu').classList.remove('hidden');
  $('menu').scrollTop = 0;
}

function openSetup() {
  appState = 'setup';
  input.active = false;
  input.clearAll();
  hideScreens();
  document.body.classList.remove('in-match');
  syncSetupUI();
  $('setup').classList.remove('hidden');
  $('setup').scrollTop = 0;
}

function openArena() {
  hideScreens();
  arena.enter();
}

// Shared setup for Arena screens: stop any single-player match and hide the other screens.
function arenaScreenBase() {
  appState = 'arena';
  game = null;
  resultsShown = false;
  input.active = false;
  input.clearAll();
  $('menu').classList.add('hidden');
  $('setup').classList.add('hidden');
  $('modal').classList.add('hidden');
  modalMode = null;
  controlsReturn = null;
  rebindTarget = null;
  controlsStatus = '';
  controlsStatusTone = '';
  document.body.classList.remove('in-match');
  document.body.classList.remove('modal-open');
}

function arenaEnterMatch() {
  appState = 'playing';
  game = null;
  resultsShown = false;
  hideScreens();
  document.body.classList.remove('modal-open');
  document.body.classList.add('in-match');
  input.active = true;
  input.clearAll();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function arenaShowResults() {
  appState = 'results';
  modalMode = null;
  input.active = false;
  input.clearAll();
  document.body.classList.add('modal-open');
}

function guidedConfig() {
  // The guided duel always stays on The Nexus.
  return { mode: 'guided', p1: 'crown', p2: 'seraph', p2Type: 'guide', stage: 'nexus', showHitboxes: false, stocks: 3 };
}

function practiceConfig(fighterId) {
  return {
    mode: 'practice',
    p1: fighterId,
    p2: fighterId === 'seraph' ? 'crown' : 'seraph',
    p2Type: 'dummy',
    stage: 'nexus',
    showHitboxes: false,
    stocks: 3
  };
}

function startMatch(config) {
  sound.unlock();
  hideScreens();
  game = new Game(config);
  resultsShown = false;
  appState = 'playing';
  input.active = true;
  input.clearAll();
  document.body.classList.add('in-match');
  document.body.classList.remove('modal-open');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function startVersus() {
  startMatch({ mode: 'versus', p1: setup.p1, p2: setup.p2, p2Type: 'cpu', stage: setup.stage, showHitboxes: false, stocks: 3 });
}

function startPractice() {
  practiceFighter = setup.p1 || 'crown';
  startMatch(practiceConfig(practiceFighter));
}

// ---------- keybind helpers ----------

function actionLabel(action) {
  const info = ACTION_INFO.find((a) => a.id === action);
  return info ? info.label : action;
}

function bindLabel(action) {
  return (getBindings()[action] || []).map(keyLabel).join(' / ');
}

// ---------- setup UI ----------

function renderFighterOptions() {
  const html = FIGHTER_IDS.map((id) => {
    const f = FIGHTERS[id];
    const realm = REALMS[f.realm];
    return `<button type="button" class="fighter-option" data-fighter="${id}">
      <span class="fo-icon" aria-hidden="true">${fighterIconHtml(id)}</span>
      <span class="fo-text"><span class="fo-name">${f.name}</span><span class="fo-desc">${f.tagline} · ${realm.name}</span></span>
    </button>`;
  }).join('');
  $('p1-fighters').innerHTML = html;
  $('p2-fighters').innerHTML = html;
}

function renderStageOptions() {
  const html = Object.keys(STAGES).map((id) => {
    const s = STAGES[id];
    return `<button type="button" class="stage-option" data-stage="${id}" role="radio">
      <span class="so-icon" aria-hidden="true">${stageIconHtml(id)}</span>
      <span class="fo-text"><span class="fo-name">${s.name}</span><span class="fo-desc">${s.tagline}</span></span>
    </button>`;
  }).join('');
  $('stage-options').innerHTML = html;
}

function syncSetupUI() {
  for (const key of ['p1', 'p2']) {
    document.querySelectorAll(`#${key}-fighters .fighter-option`).forEach((b) => {
      const on = b.dataset.fighter === setup[key];
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  const p1f = FIGHTERS[setup.p1];
  const r1 = REALMS[p1f.realm];
  $('p1-hint').innerHTML = `<img src="./assets/factions/${p1f.realm}.png" alt="">${r1.name} realm · ${p1f.tagline} ${r1.trait}: ${r1.note} Every action has a default WASD or attack key. Change keys in Controls &amp; Keys.`;
  const p2f = FIGHTERS[setup.p2];
  const r2 = REALMS[p2f.realm];
  $('p2-hint').textContent = `CPU ${p2f.name} · ${r2.name} · ${r2.trait}: ${r2.note}`;

  const stage = STAGES[setup.stage] || STAGES.nexus;
  document.querySelectorAll('#stage-options .stage-option').forEach((b) => {
    const on = b.dataset.stage === stage.id;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  $('setup-eyebrow').textContent = `VERSUS CPU · ${stage.name.toUpperCase()}`;
  const hazardNote = stage.hazard
    ? ` Hazard: ${stage.hazard.name}. A vent glows and shows its column for 1.5 s, then erupts for about 1 s.`
    : ' No hazards.';
  $('stage-hint').textContent = `${stage.desc}${hazardNote} Guided duel and Practice stay on The Nexus.`;
}

// ---------- pause, results, controls ----------

function pauseText() {
  return `P1 keys: ${bindLabel('left')} / ${bindLabel('right')} move · ${bindLabel('jump')} jump · ${bindLabel('down')} drop / fast fall · ${bindLabel('light')} light · ${bindLabel('strong')} strong · ${bindLabel('special')} special · ${bindLabel('shield')} shield · ${bindLabel('dodge')} dodge · ${bindLabel('final')} Final Glimmer. Open Controls & Keys to change them.`;
}

function renderPauseModal() {
  const modeName = game.mode === 'guided' ? 'Guided Duel' : game.mode === 'practice' ? 'Practice' : 'Versus';
  const stage = game.stage;
  $('modal-card').innerHTML = `
    <p class="eyebrow">PAUSED · ${stage.name.toUpperCase()}</p>
    <h2>${modeName}</h2>
    <p class="result-sub">Take a breath. ${stage.pausedLine}</p>
    <p class="pause-tip">${pauseText()}</p>
    <div class="modal-buttons">
      <button type="button" class="btn-ghost" data-modal="controls">Controls &amp; Keys</button>
      <button type="button" class="btn-ghost" data-modal="menu">Menu</button>
      <button type="button" class="btn-ghost" data-modal="restart">Restart</button>
      <button type="button" class="btn btn-primary" data-modal="resume"><span class="btn-title">Resume</span></button>
    </div>`;
  $('modal').classList.remove('hidden');
}

function showPause() {
  if (appState !== 'playing' || !game || game.phase !== 'playing') return;
  appState = 'paused';
  modalMode = 'pause';
  input.active = false;
  input.clearAll();
  document.body.classList.add('modal-open');
  renderPauseModal();
}

function resumeMatch() {
  if (appState !== 'paused') return;
  appState = 'playing';
  modalMode = null;
  input.active = true;
  input.clearAll();
  $('modal').classList.add('hidden');
  document.body.classList.remove('modal-open');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function showResults() {
  if (resultsShown || !game) return;
  resultsShown = true;
  appState = 'results';
  modalMode = 'results';
  input.active = false;
  input.clearAll();
  document.body.classList.add('modal-open');

  const p1 = game.player1;
  const p2 = game.player2;
  const guided = game.mode === 'guided';
  const p1Tag = `P1 · ${p1.def.short}`;
  const p2Tag = `${p2.controlType === 'cpu' ? 'CPU' : 'SPIRIT'} · ${p2.def.short}`;

  let eyebrow, title, sub, actions;
  if (guided) {
    eyebrow = 'GUIDED DUEL COMPLETE';
    title = 'First duel complete';
    sub = 'You moved, jumped, struck, guarded, dodged, and landed your Final Glimmer. Next: try Versus against the CPU.';
    actions = `
      <button type="button" class="btn-ghost" data-modal="menu">Menu</button>
      <button type="button" class="btn-ghost" data-modal="rematch">Replay lesson</button>
      <button type="button" class="btn btn-primary" data-modal="versus-setup"><span class="btn-title">Open Versus</span></button>`;
  } else {
    const winner = game.result && game.result.winner === 0 ? p1 : (game.result && game.result.winner === 1 ? p2 : null);
    eyebrow = `VERSUS · ${game.stage.name.toUpperCase()}`;
    title = winner ? `${winner.def.name} wins!` : 'Draw';
    sub = winner
      ? `${winner.def.name} ends the duel with ${winner.stocks} of 3 stocks left. Every number below comes from this match.`
      : 'Both fighters ran out of stocks at the same time.';
    actions = `
      <button type="button" class="btn-ghost" data-modal="menu">Menu</button>
      <button type="button" class="btn-ghost" data-modal="versus-setup">Change fighters</button>
      <button type="button" class="btn btn-primary" data-modal="rematch"><span class="btn-title">Rematch</span></button>`;
  }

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
      <thead><tr><th>Match result</th><th>${p1Tag}</th><th>${p2Tag}</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody>
    </table>`;

  $('modal-card').innerHTML = `
    <p class="eyebrow">${eyebrow}</p>
    <h2>${title}</h2>
    <p class="result-sub">${sub}</p>
    ${table}
    <p class="result-time">Match time ${fmtTime(game.matchTime)} · 3 stocks · ${game.stage.name}</p>
    <div class="modal-buttons">${actions}</div>`;
  $('modal').classList.remove('hidden');
}

function controlsRows() {
  return ACTION_INFO.map((info) => {
    const active = rebindTarget === info.id;
    return `<tr${active ? ' class="rebinding"' : ''}>
      <td>${info.label}</td>
      <td><span class="key-chip${active ? ' is-waiting' : ''}">${active ? 'Press a key...' : bindLabel(info.id)}</span></td>
      <td><button type="button" class="rebind-btn${active ? ' active' : ''}" data-rebind="${info.id}">${active ? 'Cancel' : 'Change'}</button></td>
    </tr>`;
  }).join('');
}

function renderControls() {
  const status = controlsStatus
    ? `<p class="controls-status ${controlsStatusTone}" role="status">${controlsStatus}</p>`
    : '';
  $('modal-card').innerHTML = `
    <p class="eyebrow">CONTROLS &amp; KEYBINDS</p>
    <h2>Pick up and play</h2>
    <p class="controls-note">The default movement set is <strong>W A S D</strong>: W jumps, A moves left, S drops down or fast-falls, D moves right. Default attacks are J, K, L, U, I and O. Select <strong>Change</strong> next to any action, then press the key you want. Keys save on this device. If a key is already in use, the two actions swap keys. The gamepad keeps its fixed layout.</p>
    <p class="controls-note controls-note-small">In the guided first duel, every step shows your exact current keys. Open this card any time from the menu or Pause. Shield blocks all damage, but holding it spends guard. Pause is always Esc or gamepad Start.</p>
    ${status}
    <div class="control-col">
      <h3>PLAYER 1 · KEYBOARD</h3>
      <table class="control-table">
        <tr class="head"><td>Action</td><td>Key</td><td>Change</td></tr>
        ${controlsRows()}
      </table>
    </div>
    <p class="controls-footnote"><strong>Gamepad:</strong> fixed buttons. Left stick moves · A jump · X light · Y strong · B special · RB shield · LB dodge · RT Final · Start pause.<br><strong>Drop down:</strong> press your bound Down key once on a floating platform. Press it again in the air to fast-fall.</p>
    <div class="modal-buttons">
      <button type="button" class="btn-ghost" data-controls="reset">Reset defaults</button>
      <button type="button" class="btn btn-primary" data-modal="close-controls"><span class="btn-title">${controlsReturn === 'pause' ? 'Back to pause' : 'Close'}</span></button>
    </div>`;
  $('modal').classList.remove('hidden');
}

function openControls(returnTo = null) {
  controlsReturn = returnTo || (appState === 'paused' ? 'pause' : null);
  rebindTarget = null;
  controlsStatus = '';
  controlsStatusTone = '';
  modalMode = 'controls';
  document.body.classList.add('modal-open');
  renderControls();
}

function closeControls() {
  rebindTarget = null;
  controlsStatus = '';
  controlsStatusTone = '';
  if (controlsReturn === 'pause' && appState === 'paused' && game) {
    controlsReturn = null;
    modalMode = 'pause';
    renderPauseModal();
    return;
  }
  controlsReturn = null;
  $('modal').classList.add('hidden');
  modalMode = null;
  document.body.classList.remove('modal-open');
}

function startRebind(action) {
  if (rebindTarget === action) {
    rebindTarget = null;
    controlsStatus = 'Change cancelled.';
    controlsStatusTone = '';
  } else {
    rebindTarget = action;
    controlsStatus = `Press the key you want for ${actionLabel(action)}. Press Esc to cancel.`;
    controlsStatusTone = 'is-info';
  }
  renderControls();
}

// ---------- canvas buttons and practice bar ----------

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function handlePracticeButton(id) {
  if (!game || game.mode !== 'practice' || game.phase !== 'playing') return;
  if (id === 'reset') {
    game.resetPositions();
  } else if (id === 'hitboxes') {
    game.config.showHitboxes = !game.config.showHitboxes;
    sound.ui();
  } else if (id === 'fighter') {
    const show = !!game.config.showHitboxes;
    const idx = FIGHTER_IDS.indexOf(practiceFighter);
    const next = FIGHTER_IDS[(idx + 1) % FIGHTER_IDS.length];
    practiceFighter = next;
    setup.p1 = next;
    const cfg = practiceConfig(next);
    cfg.showHitboxes = show;
    startMatch(cfg);
    game.announce('PRACTICE', game.player1.def.name, 0.9, game.player1.def.color);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!game || appState !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * VIEW.W;
  const y = ((e.clientY - rect.top) / rect.height) * VIEW.H;
  if (inRect(x, y, UI.pause)) {
    e.preventDefault();
    showPause();
    return;
  }
  if (game.mode === 'practice') {
    for (const b of UI.practiceButtons) {
      if (inRect(x, y, { x: b.x, y: UI.practiceY, w: b.w, h: UI.practiceH })) {
        e.preventDefault();
        handlePracticeButton(b.id);
        return;
      }
    }
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- modal button actions ----------

$('modal').addEventListener('click', (e) => {
  const rb = e.target.closest('[data-rebind]');
  if (rb) {
    sound.unlock();
    sound.ui();
    startRebind(rb.dataset.rebind);
    return;
  }
  const ctrl = e.target.closest('[data-controls]');
  if (ctrl && ctrl.dataset.controls === 'reset') {
    sound.unlock();
    sound.ui();
    resetBindings();
    rebindTarget = null;
    controlsStatus = 'All keys are back to their defaults: W A S D move, J K L U I O attack.';
    controlsStatusTone = 'is-ok';
    renderControls();
    return;
  }
  const btn = e.target.closest('[data-modal]');
  if (!btn) return;
  const action = btn.dataset.modal;
  sound.unlock();
  sound.ui();
  if (action === 'resume') resumeMatch();
  else if (action === 'restart' || action === 'rematch') {
    const cfg = { ...game.config };
    startMatch(cfg);
  } else if (action === 'menu' || action === 'quit') openMenu();
  else if (action === 'versus-setup') openSetup();
  else if (action === 'controls') openControls('pause');
  else if (action === 'close-controls') closeControls();
});

// ---------- menu and setup buttons ----------

$('btn-play').addEventListener('click', () => { sound.unlock(); sound.ui(); startMatch(guidedConfig()); });
$('btn-arena').addEventListener('click', () => { sound.unlock(); sound.ui(); openArena(); });
$('btn-versus').addEventListener('click', () => { sound.unlock(); sound.ui(); openSetup(); });
$('btn-practice').addEventListener('click', () => { sound.unlock(); sound.ui(); startPractice(); });
$('btn-controls').addEventListener('click', () => { sound.unlock(); sound.ui(); openControls(); });
$('btn-sound').addEventListener('click', () => {
  sound.unlock();
  const muted = sound.toggleMute();
  $('btn-sound').textContent = muted ? 'Sound: Off' : 'Sound: On';
  if (!muted) sound.ui();
});

$('setup-back').addEventListener('click', () => { sound.ui(); openMenu(); });
$('setup-controls').addEventListener('click', () => { sound.ui(); openControls(); });
$('setup-start').addEventListener('click', () => { sound.ui(); startVersus(); });

$('p1-fighters').addEventListener('click', (e) => {
  const b = e.target.closest('.fighter-option');
  if (!b) return;
  setup.p1 = b.dataset.fighter;
  sound.ui();
  syncSetupUI();
});
$('p2-fighters').addEventListener('click', (e) => {
  const b = e.target.closest('.fighter-option');
  if (!b) return;
  setup.p2 = b.dataset.fighter;
  sound.ui();
  syncSetupUI();
});
$('stage-options').addEventListener('click', (e) => {
  const b = e.target.closest('.stage-option');
  if (!b) return;
  setup.stage = b.dataset.stage;
  sound.ui();
  syncSetupUI();
});

// ---------- keyboard shortcuts and unlock ----------

// Capture a new key while the Controls card waits for one.
window.addEventListener('keydown', (e) => {
  if (!rebindTarget) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.repeat) return;
  const action = rebindTarget;
  if (e.code === 'Escape') {
    rebindTarget = null;
    controlsStatus = 'Change cancelled.';
    controlsStatusTone = '';
    renderControls();
    return;
  }
  const res = rebindKey(action, e.code);
  if (!res.ok) {
    controlsStatus = res.error;
    controlsStatusTone = 'is-error';
    renderControls();
    return;
  }
  rebindTarget = null;
  if (res.same) {
    controlsStatus = `${actionLabel(action)} already uses ${keyLabel(e.code)}.`;
  } else if (res.swapped) {
    controlsStatus = `${actionLabel(action)} is now ${keyLabel(e.code)}. ${actionLabel(res.swapped)} now uses ${keyLabel(res.swappedKey)}.`;
  } else {
    controlsStatus = `${actionLabel(action)} is now ${keyLabel(e.code)}.`;
  }
  controlsStatusTone = 'is-ok';
  renderControls();
}, true);

window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (e.code === 'Escape') {
    if (appState === 'playing' && game && game.phase === 'playing') {
      e.preventDefault();
      showPause();
    } else if (appState === 'paused' && modalMode === 'pause') {
      e.preventDefault();
      resumeMatch();
    } else if (modalMode === 'controls') {
      e.preventDefault();
      closeControls();
    } else if (appState === 'setup') {
      e.preventDefault();
      openMenu();
    } else if (appState === 'arena' && arena && arena.state === 'lobby') {
      e.preventDefault();
      openMenu();
    }
  }
});
window.addEventListener('pointerdown', () => sound.unlock(), { passive: true });
window.addEventListener('blur', () => input.clearAll());
window.addEventListener('resize', () => renderer.resize(canvas));
window.addEventListener('orientationchange', () => setTimeout(() => renderer.resize(canvas), 250));
if (window.ResizeObserver) new ResizeObserver(() => renderer.resize(canvas)).observe($('frame'));

// ---------- main loop ----------

function loop(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  const time = now / 1000;

  if (appState === 'playing' && arena && arena.state === 'match') {
    // Arena: local input goes to the lockstep match; there is no pause in a live match.
    arena.frame(dt, input.poll());
  } else if (game && appState === 'playing') {
    const snap = input.poll();
    if (snap.pause && game.phase === 'playing') {
      showPause();
    } else if (appState === 'playing') {
      game.update(dt, snap);
      if (game.phase === 'done' && !resultsShown) showResults();
    }
  }

  const shown = (arena && arena.game) || game;
  if (shown) renderer.render(shown, time);
  else renderer.renderAttract(time);
  requestAnimationFrame(loop);
}

// ---------- boot ----------

const arena = new Arena({
  defaultEntity: () => setup.p1,
  onArenaScreen: () => arenaScreenBase(),
  onEnterMatch: () => arenaEnterMatch(),
  onShowResults: () => arenaShowResults(),
  onBackToMenu: () => openMenu(),
  onOpenControls: () => openControls()
});

renderFighterOptions();
renderStageOptions();
syncSetupUI();
openMenu();
renderer.resize(canvas);
requestAnimationFrame((t) => { lastTs = t; loop(t); });

// Small debug hook for local checks. It is not used by the game.
window.__glimmerfall = {
  get state() { return appState; },
  get game() { return game; },
  get arena() { return arena; },
  get input() { return input; },
  startVersus: (cfg) => startMatch(cfg || { mode: 'versus', p1: setup.p1, p2: setup.p2, p2Type: 'cpu', stage: setup.stage, showHitboxes: false, stocks: 3 }),
  openArena,
  openSetup,
  openMenu,
  openControls,
  fighters: FIGHTER_IDS,
  stages: Object.keys(STAGES),
  keys: { get: getBindings, rebind: rebindKey, reset: resetBindings }
};
