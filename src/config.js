// Shared rules, numbers and GlimmerFall terms for GlimmerFall Rumble.
// The one resource is Glimmer. Tix is money only and has no shop in this version.

export const VIEW = { W: 1280, H: 720 };

export const COLORS = {
  black: '#03040a',
  deepBlue: '#07122e',
  navy: '#0c1c44',
  gold: '#e9b949',
  goldBright: '#ffd76a',
  goldPale: '#fff0c2',
  crystal: '#3fa9ff',
  crystalPale: '#bfe9ff',
  white: '#f7fbff',
  violet: '#a86bff',
  green: '#55e08a',
  cyan: '#49e7ff'
};

// Realm traits. Each trait is real and small.
export const REALMS = {
  solari: { name: 'Solari', color: '#ffd15c', trait: 'Steady Guard', note: 'Shield loses 15% less guard.' },
  umbri: { name: 'Umbri', color: '#a86bff', trait: 'Quiet Step', note: 'Dodge cooldown is 25% shorter.' },
  terra: { name: 'Terra', color: '#55e08a', trait: 'Deep Roots', note: 'Takes 10% less knockback.' },
  aether: { name: 'Aether', color: '#49e7ff', trait: 'Flare Draw', note: 'Special cooldown is 20% shorter.' }
};

// Two stages. The Nexus is the default, and the guided duel and Practice always use it.
// The Ember Forge has its own layout and one simple, clearly marked hazard: two forge vents.
export const STAGES = {
  nexus: {
    id: 'nexus',
    name: 'The Nexus',
    tagline: 'Crossroads of the four realms.',
    desc: 'One flat slab and three floating platforms.',
    pausedLine: 'The crystal will wait.',
    main: { x: 310, w: 660, y: 552, h: 34 },
    soft: [
      { x: 180, w: 210, y: 412 },
      { x: 890, w: 210, y: 412 },
      { x: 535, w: 210, y: 292 }
    ],
    blast: { left: -190, right: 1470, top: -250, bottom: 900 },
    spawns: [
      { x: 490, y: 552, facing: 1 },
      { x: 790, y: 552, facing: -1 }
    ],
    respawn: { x: 640, y: 140 },
    orbs: [
      { x: 640, y: 252 },
      { x: 285, y: 376 },
      { x: 995, y: 376 },
      { x: 470, y: 502 },
      { x: 810, y: 502 },
      { x: 640, y: 502 }
    ],
    portals: [
      { id: 'solari', name: 'SOLARI', x: 158, y: 230, r: 68, color: '#ffd15c' },
      { id: 'aether', name: 'AETHER', x: 1122, y: 230, r: 68, color: '#49e7ff' },
      { id: 'terra', name: 'TERRA', x: 74, y: 494, r: 54, color: '#55e08a' },
      { id: 'umbri', name: 'UMBRI', x: 1206, y: 494, r: 54, color: '#a86bff' }
    ]
  },
  forge: {
    id: 'forge',
    name: 'The Ember Forge',
    tagline: 'Hot crucible under old iron.',
    desc: 'High side catwalks, a low center anvil, and two forge vents that warn first, then erupt.',
    pausedLine: 'The forge will wait.',
    main: { x: 330, w: 620, y: 552, h: 34 },
    soft: [
      { x: 170, w: 200, y: 384 },
      { x: 910, w: 200, y: 384 },
      { x: 540, w: 200, y: 448 }
    ],
    blast: { left: -190, right: 1470, top: -250, bottom: 900 },
    spawns: [
      { x: 490, y: 552, facing: 1 },
      { x: 790, y: 552, facing: -1 }
    ],
    respawn: { x: 640, y: 140 },
    orbs: [
      { x: 640, y: 404 },
      { x: 270, y: 340 },
      { x: 1010, y: 340 },
      { x: 470, y: 502 },
      { x: 810, y: 502 },
      { x: 640, y: 502 }
    ],
    hazard: {
      name: 'Forge Vent',
      vents: [
        { x: 400, y: 552 },
        { x: 880, y: 552 }
      ],
      halfWidth: 27,
      height: 132,
      firstRest: 1.8,
      rest: 3.4,
      warn: 1.5,
      erupt: 1.05,
      damage: 9,
      baseKb: 300,
      kbScale: 1.25
    }
  }
};

// Clickable in-canvas controls (virtual 1280 x 720 coordinates).
export const UI = {
  pause: { x: 604, y: 12, w: 72, h: 32 },
  practiceY: 58,
  practiceH: 34,
  practiceButtons: [
    { id: 'reset', x: 448, w: 96 },
    { id: 'hitboxes', x: 548, w: 136 },
    { id: 'fighter', x: 688, w: 144 }
  ]
};

export const ORB_GLIMMER = 22;
export const MAX_GLIMMER = 100;
export const STOCKS = 3;

// Ten playable Entities. Crown Bearer and The Seraph are the original two.
// All Specials use the proven shard or dash patterns so the CPU can play every Entity.
export const FIGHTERS = {
  crown: {
    id: 'crown',
    index: 1,
    name: 'Crown Bearer',
    short: 'CROWN BEARER',
    shortName: 'Crown',
    realm: 'solari',
    color: '#ffd15c',
    accent: '#2f8fff',
    glow: '#62c6ff',
    tagline: 'Balanced. Easy to learn.',
    desc: 'Gold crown, blue crystal. A steady blade and a long-range crystal shard.',
    weight: 102,
    runSpeed: 355,
    airSpeed: 305,
    groundAccel: 2900,
    airAccel: 2250,
    friction: 2600,
    gravity: 2000,
    jumpV: 825,
    doubleJumpV: 765,
    maxFall: 780,
    guardEffort: 0.85,
    guardRegen: 24,
    light: { type: 'light', label: 'Crown Slash', dur: 0.34, active: [0.09, 0.18], reach: 84, hy: -66, hh: 66, dmg: 6, baseKb: 230, kbScale: 3.4, angle: 36 },
    strong: { type: 'strong', label: 'Gilded Cleave', dur: 0.60, active: [0.20, 0.31], reach: 108, hy: -68, hh: 74, dmg: 15, baseKb: 430, kbScale: 7.6, angle: 38 },
    special: { type: 'special', label: 'Sovereign Shard', kind: 'shard', dur: 0.50, cast: 0.16, cooldown: 0.62, speed: 760, dmg: 8, baseKb: 260, kbScale: 4.4, angle: 32, life: 1.35 },
    final: { type: 'final', label: 'Crownfall', dur: 0.96, active: [0.28, 0.42], radius: 198, dmg: 24, baseKb: 620, kbScale: 10.5 }
  },
  seraph: {
    id: 'seraph',
    index: 2,
    name: 'The Seraph',
    short: 'SERAPH',
    shortName: 'Seraph',
    realm: 'solari',
    color: '#bfefff',
    accent: '#ffe08a',
    glow: '#8fe6ff',
    tagline: 'Fast air fighter.',
    desc: 'Floating light, wings of crystal light, and a bright arc dash.',
    weight: 86,
    runSpeed: 385,
    airSpeed: 342,
    groundAccel: 2900,
    airAccel: 2500,
    friction: 2500,
    gravity: 1700,
    jumpV: 800,
    doubleJumpV: 800,
    maxFall: 640,
    guardEffort: 0.85,
    guardRegen: 24,
    light: { type: 'light', label: 'Light Cut', dur: 0.29, active: [0.07, 0.15], reach: 94, hy: -68, hh: 68, dmg: 5, baseKb: 220, kbScale: 3.2, angle: 34 },
    strong: { type: 'strong', label: 'Dawn Arc', dur: 0.56, active: [0.18, 0.29], reach: 112, hy: -70, hh: 76, dmg: 12, baseKb: 420, kbScale: 7.3, angle: 36 },
    special: { type: 'special', label: 'Crystal Arc', kind: 'dash', dur: 0.50, active: [0.10, 0.24], dashStart: 0.08, dashEnd: 0.22, dashV: 830, reach: 118, hy: -70, hh: 78, dmg: 10, baseKb: 300, kbScale: 4.8, angle: 34, cooldown: 0.56 },
    final: { type: 'final', label: 'Sevenfold Dawn', dur: 0.92, active: [0.26, 0.40], radius: 206, dmg: 22, baseKb: 600, kbScale: 10.8 }
  },
  emberwing: {
    id: 'emberwing',
    index: 3,
    name: 'Emberwing Courier',
    short: 'EMBERWING',
    shortName: 'Emberwing',
    realm: 'solari',
    color: '#ff9a3c',
    accent: '#ffd76a',
    glow: '#ffb35c',
    tagline: 'Fast air courier.',
    desc: 'Wings of flame and a burning letter. Quick in the air.',
    weight: 84,
    runSpeed: 380,
    airSpeed: 350,
    groundAccel: 2900,
    airAccel: 2500,
    friction: 2500,
    gravity: 1750,
    jumpV: 815,
    doubleJumpV: 790,
    maxFall: 660,
    guardEffort: 0.85,
    guardRegen: 24,
    light: { type: 'light', label: 'Ember Slash', dur: 0.30, active: [0.07, 0.15], reach: 88, hy: -66, hh: 66, dmg: 5, baseKb: 220, kbScale: 3.3, angle: 34 },
    strong: { type: 'strong', label: 'Flare Dive', dur: 0.56, active: [0.18, 0.29], reach: 108, hy: -68, hh: 74, dmg: 12, baseKb: 410, kbScale: 7.2, angle: 36 },
    special: { type: 'special', label: 'Cinder Letter', kind: 'shard', dur: 0.46, cast: 0.14, cooldown: 0.52, speed: 820, dmg: 7, baseKb: 240, kbScale: 4.0, angle: 30, life: 1.2 },
    final: { type: 'final', label: 'Skyfire Gale', dur: 0.90, active: [0.26, 0.40], radius: 196, dmg: 21, baseKb: 590, kbScale: 10.2 }
  },
  vanguard: {
    id: 'vanguard',
    index: 4,
    name: 'Solari Vanguard',
    short: 'VANGUARD',
    shortName: 'Vanguard',
    realm: 'solari',
    color: '#ffc94a',
    accent: '#fff0b8',
    glow: '#ffd76a',
    tagline: 'Armored shield knight.',
    desc: 'A steady spear and a golden shield. Hard to move.',
    weight: 110,
    runSpeed: 335,
    airSpeed: 290,
    groundAccel: 2800,
    airAccel: 2150,
    friction: 2600,
    gravity: 2000,
    jumpV: 800,
    doubleJumpV: 740,
    maxFall: 780,
    guardEffort: 0.85,
    guardRegen: 26,
    light: { type: 'light', label: 'Sun Spear', dur: 0.35, active: [0.09, 0.18], reach: 92, hy: -66, hh: 68, dmg: 7, baseKb: 240, kbScale: 3.6, angle: 36 },
    strong: { type: 'strong', label: 'Vanguard Sweep', dur: 0.62, active: [0.21, 0.32], reach: 114, hy: -68, hh: 76, dmg: 16, baseKb: 445, kbScale: 7.8, angle: 38 },
    special: { type: 'special', label: 'Dawn Lance', kind: 'shard', dur: 0.52, cast: 0.18, cooldown: 0.70, speed: 720, dmg: 9, baseKb: 280, kbScale: 4.6, angle: 34, life: 1.25 },
    final: { type: 'final', label: 'Solar Bastion', dur: 1.00, active: [0.30, 0.44], radius: 204, dmg: 24, baseKb: 610, kbScale: 10.4 }
  },
  sprite: {
    id: 'sprite',
    index: 5,
    name: 'Aether Sprite',
    short: 'SPRITE',
    shortName: 'Sprite',
    realm: 'aether',
    color: '#6de6ff',
    accent: '#d8fbff',
    glow: '#7fe9ff',
    tagline: 'Tiny floaty trickster.',
    desc: 'A bright spirit with light wings and a quick flare dash.',
    weight: 76,
    runSpeed: 400,
    airSpeed: 365,
    groundAccel: 3000,
    airAccel: 2700,
    friction: 2550,
    gravity: 1550,
    jumpV: 790,
    doubleJumpV: 830,
    maxFall: 600,
    guardEffort: 1.0,
    guardRegen: 24,
    light: { type: 'light', label: 'Spark Flick', dur: 0.26, active: [0.06, 0.13], reach: 80, hy: -64, hh: 60, dmg: 4, baseKb: 200, kbScale: 2.9, angle: 32 },
    strong: { type: 'strong', label: 'Prism Pop', dur: 0.50, active: [0.16, 0.26], reach: 100, hy: -66, hh: 70, dmg: 11, baseKb: 390, kbScale: 6.9, angle: 36 },
    special: { type: 'special', label: 'Flare Step', kind: 'dash', dur: 0.44, active: [0.08, 0.20], dashStart: 0.07, dashEnd: 0.20, dashV: 880, reach: 104, hy: -68, hh: 72, dmg: 8, baseKb: 270, kbScale: 4.2, angle: 32, cooldown: 0.46 },
    final: { type: 'final', label: 'Starfall Twinkle', dur: 0.86, active: [0.24, 0.38], radius: 190, dmg: 20, baseKb: 570, kbScale: 10.0 }
  },
  prism: {
    id: 'prism',
    index: 6,
    name: 'Prism Courier',
    short: 'PRISM',
    shortName: 'Prism',
    realm: 'aether',
    color: '#9ad8ff',
    accent: '#ff9de2',
    glow: '#9fe6ff',
    tagline: 'Swift crystal blade.',
    desc: 'A courier with prism shards and a fast, bright shard shot.',
    weight: 92,
    runSpeed: 372,
    airSpeed: 330,
    groundAccel: 2900,
    airAccel: 2400,
    friction: 2520,
    gravity: 1850,
    jumpV: 810,
    doubleJumpV: 780,
    maxFall: 700,
    guardEffort: 1.0,
    guardRegen: 24,
    light: { type: 'light', label: 'Prism Cut', dur: 0.30, active: [0.07, 0.16], reach: 90, hy: -66, hh: 66, dmg: 5, baseKb: 225, kbScale: 3.3, angle: 34 },
    strong: { type: 'strong', label: 'Refract Arc', dur: 0.56, active: [0.18, 0.29], reach: 110, hy: -68, hh: 74, dmg: 12, baseKb: 415, kbScale: 7.2, angle: 36 },
    special: { type: 'special', label: 'Prism Shard', kind: 'shard', dur: 0.46, cast: 0.14, cooldown: 0.50, speed: 860, dmg: 7, baseKb: 250, kbScale: 4.1, angle: 32, life: 1.2 },
    final: { type: 'final', label: 'Seven Hues', dur: 0.90, active: [0.26, 0.40], radius: 200, dmg: 22, baseKb: 595, kbScale: 10.4 }
  },
  assassin: {
    id: 'assassin',
    index: 7,
    name: 'Umbral Assassin',
    short: 'UMBRAL',
    shortName: 'Umbral',
    realm: 'umbri',
    color: '#b07aff',
    accent: '#e2d0ff',
    glow: '#b98aff',
    tagline: 'Fast shadow striker.',
    desc: 'A violet blade in the dark. Quick steps and sharp hits.',
    weight: 82,
    runSpeed: 415,
    airSpeed: 345,
    groundAccel: 3100,
    airAccel: 2500,
    friction: 2500,
    gravity: 1850,
    jumpV: 820,
    doubleJumpV: 790,
    maxFall: 720,
    guardEffort: 1.0,
    guardRegen: 24,
    light: { type: 'light', label: 'Shade Cut', dur: 0.27, active: [0.06, 0.14], reach: 88, hy: -66, hh: 66, dmg: 5, baseKb: 215, kbScale: 3.2, angle: 34 },
    strong: { type: 'strong', label: 'Silent Fang', dur: 0.54, active: [0.17, 0.28], reach: 106, hy: -68, hh: 72, dmg: 13, baseKb: 425, kbScale: 7.4, angle: 36 },
    special: { type: 'special', label: 'Shadow Step', kind: 'dash', dur: 0.46, active: [0.09, 0.21], dashStart: 0.07, dashEnd: 0.21, dashV: 900, reach: 112, hy: -68, hh: 74, dmg: 9, baseKb: 285, kbScale: 4.5, angle: 34, cooldown: 0.50 },
    final: { type: 'final', label: 'Thousand Cuts', dur: 0.88, active: [0.25, 0.39], radius: 194, dmg: 22, baseKb: 590, kbScale: 10.2 }
  },
  stalker: {
    id: 'stalker',
    index: 8,
    name: 'Void Stalker',
    short: 'VOID STALKER',
    shortName: 'Stalker',
    realm: 'umbri',
    color: '#8b6bff',
    accent: '#c9b8ff',
    glow: '#a486ff',
    tagline: 'Hunter of the rift.',
    desc: 'A masked hunter with a void bolt and long claws.',
    weight: 96,
    runSpeed: 360,
    airSpeed: 318,
    groundAccel: 2850,
    airAccel: 2300,
    friction: 2550,
    gravity: 1900,
    jumpV: 805,
    doubleJumpV: 770,
    maxFall: 720,
    guardEffort: 1.0,
    guardRegen: 24,
    light: { type: 'light', label: 'Rift Claw', dur: 0.32, active: [0.08, 0.17], reach: 86, hy: -66, hh: 68, dmg: 6, baseKb: 235, kbScale: 3.5, angle: 35 },
    strong: { type: 'strong', label: 'Null Rend', dur: 0.60, active: [0.20, 0.31], reach: 110, hy: -68, hh: 74, dmg: 14, baseKb: 435, kbScale: 7.5, angle: 37 },
    special: { type: 'special', label: 'Void Bolt', kind: 'shard', dur: 0.50, cast: 0.16, cooldown: 0.62, speed: 780, dmg: 8, baseKb: 270, kbScale: 4.5, angle: 32, life: 1.3 },
    final: { type: 'final', label: 'Devouring Gate', dur: 0.94, active: [0.28, 0.42], radius: 202, dmg: 23, baseKb: 605, kbScale: 10.5 }
  },
  stag: {
    id: 'stag',
    index: 9,
    name: 'Bramble Stag',
    short: 'BRAMBLE STAG',
    shortName: 'Stag',
    realm: 'terra',
    color: '#6fe08a',
    accent: '#d6ffb0',
    glow: '#7ff0a0',
    tagline: 'Heavy forest guardian.',
    desc: 'Great antlers and a cloak of leaves. Slow, strong and sturdy.',
    weight: 116,
    runSpeed: 330,
    airSpeed: 285,
    groundAccel: 2800,
    airAccel: 2150,
    friction: 2600,
    gravity: 1950,
    jumpV: 815,
    doubleJumpV: 750,
    maxFall: 740,
    guardEffort: 1.0,
    guardRegen: 24,
    light: { type: 'light', label: 'Thorn Jab', dur: 0.35, active: [0.09, 0.18], reach: 90, hy: -66, hh: 68, dmg: 7, baseKb: 245, kbScale: 3.7, angle: 36 },
    strong: { type: 'strong', label: 'Antler Charge', dur: 0.64, active: [0.22, 0.33], reach: 116, hy: -68, hh: 78, dmg: 16, baseKb: 455, kbScale: 8.0, angle: 38 },
    special: { type: 'special', label: 'Thorn Volley', kind: 'shard', dur: 0.54, cast: 0.18, cooldown: 0.72, speed: 690, dmg: 9, baseKb: 285, kbScale: 4.7, angle: 34, life: 1.3 },
    final: { type: 'final', label: 'Wildwood Bloom', dur: 0.98, active: [0.29, 0.43], radius: 204, dmg: 24, baseKb: 615, kbScale: 10.6 }
  },
  granith: {
    id: 'granith',
    index: 10,
    name: 'Granith Behemoth',
    short: 'GRANITH',
    shortName: 'Granith',
    realm: 'terra',
    color: '#9bd46f',
    accent: '#e6ffc4',
    glow: '#a8e07a',
    tagline: 'Colossal stone giant.',
    desc: 'A walking mountain. The heaviest fighter, with a boulder throw.',
    weight: 136,
    runSpeed: 285,
    airSpeed: 250,
    groundAccel: 2400,
    airAccel: 1900,
    friction: 2700,
    gravity: 2150,
    jumpV: 790,
    doubleJumpV: 700,
    maxFall: 820,
    guardEffort: 1.0,
    guardRegen: 22,
    light: { type: 'light', label: 'Stone Fist', dur: 0.40, active: [0.12, 0.22], reach: 98, hy: -64, hh: 70, dmg: 9, baseKb: 270, kbScale: 4.2, angle: 38 },
    strong: { type: 'strong', label: 'Quake Smash', dur: 0.72, active: [0.27, 0.39], reach: 122, hy: -64, hh: 82, dmg: 19, baseKb: 480, kbScale: 8.4, angle: 40 },
    special: { type: 'special', label: 'Boulder Toss', kind: 'shard', dur: 0.58, cast: 0.20, cooldown: 0.82, speed: 620, dmg: 11, baseKb: 310, kbScale: 5.0, angle: 36, life: 1.4 },
    final: { type: 'final', label: 'Mountain Fall', dur: 1.04, active: [0.32, 0.46], radius: 216, dmg: 27, baseKb: 640, kbScale: 11.0 }
  }
};

// The guided duel. {action} placeholders are replaced with the CURRENT bound key names.
export const GUIDE_STEPS = [
  {
    id: 'move', title: 'Move',
    text: 'Hold {left} or {right} to walk to the gold mark.',
    actions: ['left', 'right']
  },
  {
    id: 'jump', title: 'Jump',
    text: 'Press {jump} to jump. Press {jump} again in the air for a double jump.',
    actions: ['jump']
  },
  {
    id: 'light', title: 'Light Attack',
    text: 'Press {light} for a quick Light Attack. Hit the Seraph twice.',
    actions: ['light']
  },
  {
    id: 'strong', title: 'Strong Attack',
    text: 'Press {strong} for a slow, heavy Strong Attack. Hit the Seraph once.',
    actions: ['strong']
  },
  {
    id: 'shield', title: 'Shield',
    text: 'Hold {shield} to block the gold bolt. A blocked hit adds no percent.',
    actions: ['shield']
  },
  {
    id: 'dodge', title: 'Dodge',
    text: 'Press {dodge} to slip past the next bolt. You cannot be hurt for a moment.',
    actions: ['dodge']
  },
  {
    id: 'special', title: 'Special',
    text: 'Press {special} to throw the Sovereign Shard. Hit the Seraph once.',
    actions: ['special']
  },
  {
    id: 'final', title: 'Final Glimmer',
    text: 'Dealing damage fills Glimmer. It is full now! Press {final} to land your Final Glimmer.',
    actions: ['final']
  }
];

export const GUIDE_KEY_NOTE = 'These are your current keys. Change any key in Controls.';
