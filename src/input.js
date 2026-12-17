// Keyboard and gamepad input for Player 1, plus saved keybinds.
// Default movement set: W jump, A left, S down, D right. Attacks: J, K, L, U, I, O.

export const ACTIONS = ['left', 'right', 'jump', 'down', 'light', 'strong', 'special', 'shield', 'dodge', 'final'];

export const DEFAULT_KEYMAP = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'],
  light: ['KeyJ'], strong: ['KeyK'], special: ['KeyL'], shield: ['KeyU'], dodge: ['KeyI'], final: ['KeyO']
};

// Rows for the Controls and keybind card. Gamepad layout is fixed.
export const ACTION_INFO = [
  { id: 'left', label: 'Move left', pad: 'Left stick / D-pad' },
  { id: 'right', label: 'Move right', pad: 'Left stick / D-pad' },
  { id: 'jump', label: 'Jump / double jump', pad: 'A (Cross)' },
  { id: 'down', label: 'Drop through / fast fall', pad: 'Down' },
  { id: 'light', label: 'Light attack', pad: 'X (Square)' },
  { id: 'strong', label: 'Strong attack', pad: 'Y (Triangle)' },
  { id: 'special', label: 'Special', pad: 'B (Circle)' },
  { id: 'shield', label: 'Shield (hold)', pad: 'RB / R1' },
  { id: 'dodge', label: 'Dodge', pad: 'LB / L1' },
  { id: 'final', label: 'Final Glimmer', pad: 'RT / R2' }
];

const KEY_LABELS = {
  Space: 'Space', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'",
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`',
  ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow',
  Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
  Home: 'Home', End: 'End', PageUp: 'Page up', PageDown: 'Page down'
};

export function keyLabel(code) {
  if (!code) return '?';
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return 'Num ' + code.slice(6);
  return code;
}

const STORAGE_KEY = 'glimmerfall.keybinds.v2';
const MODIFIER_CODES = new Set([
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
  'MetaLeft', 'MetaRight', 'CapsLock', 'ContextMenu'
]);
const RESERVED_CODES = new Set(['Escape', 'Tab']);

const cloneMap = (map) => Object.fromEntries(
  Object.entries(map).map(([action, keys]) => [action, [...keys]])
);

function loadKeymap() {
  const map = cloneMap(DEFAULT_KEYMAP);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return map;
    const saved = JSON.parse(raw);
    const used = new Set();
    for (const action of ACTIONS) {
      let keys = saved && saved[action];
      if (!Array.isArray(keys) || !keys.length || !keys.every((k) => typeof k === 'string' && /^[A-Za-z0-9]+$/.test(k))) {
        keys = [...DEFAULT_KEYMAP[action]];
      }
      keys = [...new Set(keys)].slice(0, 2).filter((k) => !used.has(k));
      if (!keys.length) keys = [...DEFAULT_KEYMAP[action]];
      keys.forEach((k) => used.add(k));
      map[action] = keys;
    }
  } catch (err) { /* storage can be blocked; defaults still work */ }
  return map;
}

let keymap = loadKeymap();
const allMapped = new Set();

function syncMapped() {
  allMapped.clear();
  for (const codes of Object.values(keymap)) codes.forEach((code) => allMapped.add(code));
}

function saveKeymap() {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keymap)); } catch (err) { /* ignore */ }
}

export function getBindings() {
  return cloneMap(keymap);
}

// Bind one key to one action. If the key is already used by another action,
// the two actions swap keys. Returns what changed.
export function rebindKey(action, code) {
  if (!keymap[action]) return { ok: false, error: 'Unknown action.' };
  if (RESERVED_CODES.has(code) || MODIFIER_CODES.has(code)) {
    return { ok: false, error: 'That key is reserved. Press another key.' };
  }
  const current = keymap[action];
  if (current.length === 1 && current[0] === code) return { ok: true, same: true };

  const oldKey = current[0];
  let swapped = null;
  for (const other of ACTIONS) {
    if (other === action) continue;
    const idx = keymap[other].indexOf(code);
    if (idx === -1) continue;
    keymap[other].splice(idx, 1);
    if (!keymap[other].length) keymap[other] = [oldKey];
    else if (!keymap[other].includes(oldKey) && keymap[other].length < 2) keymap[other].push(oldKey);
    swapped = other;
    break;
  }

  keymap[action] = [code];
  syncMapped();
  saveKeymap();
  return { ok: true, swapped, swappedKey: oldKey };
}

export function resetBindings() {
  keymap = cloneMap(DEFAULT_KEYMAP);
  syncMapped();
  saveKeymap();
}

syncMapped();

function blankInput() {
  return {
    left: false, right: false, jump: false, down: false, light: false, strong: false,
    special: false, shield: false, dodge: false, final: false,
    pressed: {
      left: false, right: false, jump: false, down: false, light: false, strong: false,
      special: false, shield: false, dodge: false, final: false
    }
  };
}

function blankPad() {
  return {
    left: false, right: false, jump: false, down: false, light: false, strong: false,
    special: false, shield: false, dodge: false, final: false, pause: false
  };
}

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressedKeys = new Set();
    this.padPrev = blankPad();
    this.active = false;

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (allMapped.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (!this.keys.has(e.code)) this.pressedKeys.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.clearAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clearAll();
    });
  }

  clearAll() {
    this.keys.clear();
    this.pressedKeys.clear();
    this.padPrev = blankPad();
  }

  pollGamepad() {
    if (!navigator.getGamepads) return blankPad();
    let pads;
    try { pads = navigator.getGamepads(); } catch (err) { return blankPad(); }
    const gp = pads && pads[0];
    if (!gp || !gp.connected) return blankPad();
    const b = (n) => {
      const btn = gp.buttons && gp.buttons[n];
      return !!btn && (btn.pressed === true || btn.value > 0.5);
    };
    const ax = gp.axes || [];
    const ax0 = ax[0] || 0;
    const ax1 = ax[1] || 0;
    return {
      left: ax0 < -0.35 || b(14),
      right: ax0 > 0.35 || b(15),
      jump: b(0),
      down: ax1 > 0.55 || b(13),
      light: b(2),
      strong: b(3),
      special: b(1),
      shield: b(5),
      dodge: b(4),
      final: b(7) || b(6),
      pause: b(9)
    };
  }

  poll() {
    const out = { p1: blankInput(), pause: false };

    for (const action of ACTIONS) {
      for (const code of (keymap[action] || [])) {
        if (this.keys.has(code)) out.p1[action] = true;
        if (this.pressedKeys.has(code)) out.p1.pressed[action] = true;
      }
    }

    // Gamepad 0 drives the player.
    const now = this.pollGamepad();
    const prev = this.padPrev;
    for (const action of ACTIONS) {
      if (now[action]) out.p1[action] = true;
      if (now[action] && !prev[action]) out.p1.pressed[action] = true;
    }
    if (now.pause && !prev.pause) out.pause = true;
    this.padPrev = now;

    this.pressedKeys.clear();
    return out;
  }
}

export { blankInput };
