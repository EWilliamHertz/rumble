// Match rules for GlimmerFall Rumble: platform fighter base, Glimmer meter, guided duel and CPU.
import {
  FIGHTERS, STAGES, GUIDE_STEPS, ORB_GLIMMER, MAX_GLIMMER, STOCKS
} from './config.js';
import { ACTIONS, blankInput } from './input.js';
import { sound } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
const rand = (a, b) => a + Math.random() * (b - a);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class Game {
  constructor(config) {
    this.config = config;
    this.mode = config.mode;
    // Arena matches pass the same seed to both browsers so Glimmer orb timing and spots stay in sync.
    this.seed = Number.isInteger(config.seed) ? config.seed : null;
    this.rngState = this.seed !== null ? (this.seed >>> 0) : 0;
    this.phase = 'playing';
    this.time = 0;
    this.matchTime = 0;
    this.endingTimer = 0;
    this.result = null;

    this.hitstop = 0;
    this.pending = { p1: {}, p2: {} };
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flash = 0;
    this.flashColor = '#ffffff';
    this.announcement = null;
    this.fx = [];

    // Stage chosen on the setup screen. Guided duel and Practice pass The Nexus.
    this.stage = STAGES[config.stage] || STAGES.nexus;
    this.platforms = [
      { ...this.stage.main, isMain: true },
      ...this.stage.soft.map((p) => ({ ...p, isMain: false }))
    ];
    this.hazard = null;
    if (this.stage.hazard) {
      this.hazard = {
        index: 0,
        phase: 'rest',
        timer: this.stage.hazard.firstRest,
        cycle: 0,
        hit: new Set()
      };
    }

    this.fighters = [
      this.createFighter(0, config.p1, 'human'),
      this.createFighter(1, config.p2, config.p2Type || 'human')
    ];
    this.player1 = this.fighters[0];
    this.player2 = this.fighters[1];

    this.projectiles = [];
    this.guideBolts = [];
    this.orbs = [];
    this.orbTimer = this.mode === 'versus' || this.mode === 'arena' ? 2.2 : 1.5;

    this.guide = {
      index: 0, stepDone: false, transition: 0, timer: 0, flash: 0, finished: false,
      markerX: 720, jumped: { ground: false, double: false }, count: 0, boltTimer: 0.9
    };
    if (this.mode === 'guided') this.setupGuideStep(0);
  }

  createFighter(index, fighterId, controlType) {
    const def = FIGHTERS[fighterId];
    const spawn = this.stage.spawns[index];
    return {
      index,
      id: fighterId,
      def,
      controlType,
      isCPU: controlType === 'cpu',
      x: spawn.x,
      y: this.stage.main.y,
      vx: 0,
      vy: 0,
      facing: spawn.facing,
      w: 44,
      h: 86,
      percent: 0,
      stocks: STOCKS,
      glimmer: 0,
      state: 'idle',
      stateTimer: 0,
      attack: null,
      attackHit: false,
      attackSpawned: false,
      grounded: true,
      support: this.platforms[0],
      supportIsMain: true,
      jumpsLeft: 1,
      invuln: 0,
      hitFlash: 0,
      hitstunMax: 0,
      guardHP: 100,
      guardDelay: 0,
      dodgeCooldown: 0,
      specialCooldown: 0,
      dodgeVx: 0,
      dropTimer: 0,
      coyote: 0,
      jumpBuffer: 0,
      attackBuffer: 0,
      respawnTimer: 0,
      anim: Math.random() * 8,
      trail: [],
      trailTimer: 0,
      lastHitBy: null,
      lastHitTime: -99,
      stats: { damage: 0, hits: 0, kos: 0, falls: 0, orbs: 0, finalsUsed: 0, finalsHit: 0, blocks: 0, dodges: 0 },
      ai: { cooldown: 0.5, think: 0.4, jumpCd: 0, react: 0, shieldTime: 0 }
    };
  }

  // Seeded random in Arena; normal random chance in the other modes.
  nextRand() {
    if (this.seed === null) return Math.random();
    let t = (this.rngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- main update ----------

  update(dt, snapshot) {
    if (this.phase === 'done') return;
    this.updateEffects(dt);

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      for (const key of ['p1', 'p2']) {
        for (const action of ACTIONS) {
          if (snapshot && snapshot[key] && snapshot[key].pressed[action]) this.pending[key][action] = true;
        }
      }
      return;
    }

    if (this.phase === 'ending') {
      this.endingTimer -= dt;
      this.updateFighter(this.player1, this.player2, blankInput(), dt);
      this.updateFighter(this.player2, this.player1, blankInput(), dt);
      if (this.endingTimer <= 0) this.phase = 'done';
      return;
    }

    this.matchTime += dt;

    let in1 = this.mergedInput(snapshot && snapshot.p1, 'p1');
    let in2 = this.mergedInput(snapshot && snapshot.p2, 'p2');
    if (this.player2.controlType === 'cpu') {
      in2 = this.cpuThink(this.player2, this.player1, dt);
    } else if (this.player2.controlType === 'dummy' || this.player2.controlType === 'guide') {
      in2 = blankInput();
    }
    if (this.player1.controlType === 'dummy') in1 = blankInput();

    this.updateFighter(this.player1, this.player2, in1, dt);
    this.updateFighter(this.player2, this.player1, in2, dt);
    this.resolveCombat(dt);
    this.updateOrbs(dt);
    if (this.hazard) this.updateHazard(dt);

    if (this.mode === 'guided') this.updateGuide(dt);
  }

  mergedInput(snap, key) {
    const base = snap || blankInput();
    const inp = { ...base, pressed: { ...base.pressed } };
    for (const action of ACTIONS) {
      if (this.pending[key][action]) {
        inp.pressed[action] = true;
        this.pending[key][action] = false;
      }
    }
    return inp;
  }

  // ---------- fighter update ----------

  updateFighter(f, opp, inp, dt) {
    f.anim += dt;
    const def = f.def;

    if (f.state === 'ko') {
      if (this.phase !== 'playing') return;
      f.respawnTimer -= dt;
      if (f.respawnTimer <= 0) this.respawn(f);
      return;
    }

    f.invuln = Math.max(0, f.invuln - dt);
    f.hitFlash = Math.max(0, f.hitFlash - dt * 5);
    f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
    f.specialCooldown = Math.max(0, f.specialCooldown - dt);
    f.guardDelay = Math.max(0, f.guardDelay - dt);
    f.dropTimer = Math.max(0, f.dropTimer - dt);
    f.coyote = Math.max(0, f.coyote - dt);
    f.jumpBuffer = Math.max(0, f.jumpBuffer - dt);
    f.attackBuffer = Math.max(0, f.attackBuffer - dt);
    if (inp.pressed.jump) f.jumpBuffer = 0.12;
    if (inp.pressed.light) f.attackBuffer = 0.14;

    if (f.trail.length) {
      for (const g of f.trail) g.life -= dt;
      f.trail = f.trail.filter((g) => g.life > 0);
    }
    if (f.state === 'dodge') {
      f.trailTimer -= dt;
      if (f.trailTimer <= 0) {
        f.trail.push({ x: f.x, y: f.y, facing: f.facing, life: 0.2, max: 0.2 });
        f.trailTimer = 0.035;
      }
    }

    if (f.state !== 'shield' && f.guardDelay <= 0) {
      f.guardHP = Math.min(100, f.guardHP + def.guardRegen * dt);
    }

    // Hitstun and guard break: no inputs.
    if (f.state === 'hitstun' || f.state === 'shieldbreak') {
      f.stateTimer -= dt;
      if (f.grounded) {
        f.vy = 0;
        f.vx = approach(f.vx, 0, (f.state === 'shieldbreak' ? 700 : 1300) * dt);
      } else {
        f.vy = Math.min(def.maxFall, f.vy + def.gravity * dt);
        f.vx = approach(f.vx, 0, 45 * dt);
      }
      this.moveFighter(f, dt);
      if (f.stateTimer <= 0) {
        f.state = 'idle';
        f.attack = null;
      }
      return;
    }

    // Dodge: short burst with invulnerability.
    if (f.state === 'dodge') {
      f.stateTimer -= dt;
      const k = clamp(f.stateTimer / 0.30, 0, 1);
      f.vx = f.dodgeVx * (0.3 + 0.7 * k);
      if (f.grounded) f.vy = 0;
      else f.vy = Math.min(def.maxFall, f.vy + def.gravity * 0.22 * dt);
      this.moveFighter(f, dt);
      if (f.stateTimer <= 0) f.state = 'idle';
      return;
    }

    // Shield: hold to guard. Only on the ground.
    if (f.state === 'shield') {
      if (!inp.shield || !f.grounded) {
        f.state = 'idle';
      } else {
        f.vx = 0;
        f.vy = 0;
        f.guardHP -= 6.5 * dt;
        f.guardDelay = 0.15;
        if (f.guardHP <= 0) this.breakShield(f);
        return;
      }
    }

    // Attacks and Final Glimmer.
    if (f.state === 'attack' || f.state === 'strong' || f.state === 'special' || f.state === 'final') {
      const m = f.attack ? def[f.attack] : null;
      if (!m) { f.state = 'idle'; f.attack = null; return; }
      f.stateTimer -= dt;
      const elapsed = m.dur - f.stateTimer;

      if (f.attack === 'special') {
        if (m.kind === 'shard') {
          if (!f.attackSpawned && elapsed >= m.cast) {
            f.attackSpawned = true;
            this.spawnShard(f, m);
          }
          if (f.grounded) f.vx = approach(f.vx, 0, def.friction * dt);
          else { f.vy = Math.min(def.maxFall, f.vy + def.gravity * dt); f.vx = approach(f.vx, 0, 120 * dt); }
        } else if (m.kind === 'dash') {
          const dashing = elapsed >= m.dashStart && elapsed <= m.dashEnd;
          if (dashing) {
            f.vx = f.facing * m.dashV;
            if (!f.attackSpawned) { f.attackSpawned = true; sound.special(); }
            if (Math.random() < 0.7) this.addFx({ type: 'dot', x: f.x - f.facing * 14, y: f.y - rand(28, 72), vx: -f.facing * rand(20, 100), vy: rand(-30, 30), life: 0.28, max: 0.28, color: def.glow, size: rand(2, 5), gravity: 0 });
          } else {
            if (f.grounded) f.vx = approach(f.vx, 0, 7000 * dt);
            else f.vx = approach(f.vx, 0, 500 * dt);
          }
          if (f.grounded) f.vy = 0;
          else f.vy = Math.min(def.maxFall, f.vy + def.gravity * (dashing ? 0.35 : 1) * dt);
        }
      } else if (f.attack === 'final') {
        if (!f.attackSpawned && elapsed >= m.active[0]) {
          f.attackSpawned = true;
          this.spawnFinalBurst(f, m);
        }
        if (f.grounded) f.vx = approach(f.vx, 0, def.friction * dt);
        else { f.vy = Math.min(def.maxFall, f.vy + def.gravity * dt); f.vx = approach(f.vx, 0, 120 * dt); }
      } else {
        if (f.grounded) f.vx = approach(f.vx, 0, def.friction * dt);
        else { f.vy = Math.min(def.maxFall, f.vy + def.gravity * dt); f.vx = approach(f.vx, 0, 140 * dt); }
      }

      this.moveFighter(f, dt);
      if (f.stateTimer <= 0) {
        f.state = 'idle';
        f.attack = null;
      }
      return;
    }

    // Neutral (idle / run / jump / fall).
    if (inp.left && !inp.right) f.facing = -1;
    else if (inp.right && !inp.left) f.facing = 1;

    if (inp.pressed.final && f.glimmer >= MAX_GLIMMER) { this.startAttack(f, 'final'); return; }
    if (inp.pressed.dodge && f.dodgeCooldown <= 0) { this.startDodge(f, inp); return; }
    if (inp.shield && f.grounded && f.guardHP > 2) {
      f.state = 'shield';
      f.vx = 0;
      f.vy = 0;
      f.guardDelay = 0.15;
      return;
    }
    if (inp.pressed.light || f.attackBuffer > 0) {
      f.attackBuffer = 0;
      this.startAttack(f, 'light');
      return;
    }
    if (inp.pressed.strong) { this.startAttack(f, 'strong'); return; }
    if (inp.pressed.special && f.specialCooldown <= 0) { this.startAttack(f, 'special'); return; }

    // Drop through a floating platform with one Down press (S, Down arrow or D-pad Down).
    if (inp.pressed.down && f.grounded && !f.supportIsMain) {
      this.dropThrough(f);
      return;
    }

    // Jump, double jump, and the older Down + Jump drop-through.
    if (f.jumpBuffer > 0) {
      if (inp.down && f.grounded && !f.supportIsMain) {
        this.dropThrough(f);
      } else if (f.grounded || f.coyote > 0) {
        this.doJump(f);
      } else if (f.jumpsLeft > 0) {
        this.doDoubleJump(f);
      }
    }

    if (inp.pressed.down && !f.grounded && f.vy > -120 && f.dropTimer <= 0) {
      f.vy = Math.max(f.vy, 520);
    }

    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const maxSpeed = f.grounded ? def.runSpeed : def.airSpeed;
    const accel = f.grounded ? def.groundAccel : def.airAccel;
    if (dir !== 0) {
      f.vx = approach(f.vx, dir * maxSpeed, accel * dt);
    } else {
      f.vx = approach(f.vx, 0, (f.grounded ? def.friction : 55) * dt);
    }

    if (!f.grounded) {
      f.vy = Math.min(def.maxFall, f.vy + def.gravity * dt);
    } else {
      f.vy = 0;
    }

    this.moveFighter(f, dt);
  }

  moveFighter(f, dt) {
    const prevY = f.y;
    const prevVy = f.vy;
    const wasAirborne = !f.grounded;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (!f.grounded) {
      if (f.vy >= 0) {
        let land = null;
        for (const p of this.platforms) {
          if (!p.isMain && f.dropTimer > 0) continue;
          const withinX = f.x >= p.x - 12 && f.x <= p.x + p.w + 12;
          if (withinX && prevY <= p.y + 0.5 && f.y >= p.y) {
            if (!land || p.y < land.y) land = p;
          }
        }
        if (land) {
          f.grounded = true;
          f.support = land;
          f.supportIsMain = land.isMain;
          f.y = land.y;
          f.vy = 0;
          f.jumpsLeft = 1;
          f.dropTimer = 0;
          f.coyote = 0;
          if (f.state === 'idle' && wasAirborne) this.landingFx(f.x, land.y, prevVy, f.def.color);
        }
      }
    } else {
      const s = f.support;
      if (!s || f.x < s.x - 12 || f.x > s.x + s.w + 12) {
        f.grounded = false;
        f.support = null;
        f.supportIsMain = false;
        f.coyote = 0.1;
      } else {
        f.y = s.y;
        f.vy = 0;
      }
    }
  }

  dropThrough(f) {
    f.grounded = false;
    f.support = null;
    f.supportIsMain = false;
    f.y += 6;
    f.vy = 90;
    f.dropTimer = 0.22;
    f.jumpBuffer = 0;
    f.coyote = 0;
  }

  doJump(f) {
    f.grounded = false;
    f.support = null;
    f.supportIsMain = false;
    f.vy = -f.def.jumpV;
    f.jumpsLeft = 1;
    f.coyote = 0;
    f.jumpBuffer = 0;
    f.dropTimer = 0;
    this.addFx({ type: 'ring', x: f.x, y: f.y - 2, r0: 8, r1: 34, life: 0.22, max: 0.22, color: f.def.glow, width: 3 });
    if (f.index === 0 || this.mode === 'versus' || this.mode === 'arena') sound.jump();
    if (f.index === 0) this.notifyGuide('jump', { double: false });
  }

  doDoubleJump(f) {
    f.jumpsLeft -= 1;
    f.vy = -f.def.doubleJumpV;
    f.grounded = false;
    f.support = null;
    f.supportIsMain = false;
    f.dropTimer = 0;
    f.jumpBuffer = 0;
    this.addFx({ type: 'ring', x: f.x, y: f.y - 28, r0: 10, r1: 48, life: 0.28, max: 0.28, color: f.def.glow, width: 4 });
    this.spawnSparks(f.x, f.y - 20, f.def.glow, 6, 180, 0, 90);
    sound.doubleJump();
    if (f.index === 0) this.notifyGuide('jump', { double: true });
  }

  startAttack(f, type) {
    const m = f.def[type];
    if (!m) return;
    if (type === 'final') {
      if (f.glimmer < MAX_GLIMMER) return;
      f.glimmer = 0;
      f.invuln = Math.max(f.invuln, m.active[1] + 0.06);
      f.stats.finalsUsed += 1;
      this.announce('FINAL GLIMMER!', m.label, 1.15, f.def.color);
      this.flash = Math.max(this.flash, 0.5);
      this.flashColor = f.def.glow;
      this.addShake(8, 0.35);
      sound.finalCast();
      this.addFx({ type: 'ring', x: f.x, y: f.y - 46, r0: 20, r1: m.radius, life: 0.55, max: 0.55, color: f.def.color, width: 5 });
      this.addFx({ type: 'pillar', x: f.x, y: f.y, life: 0.7, max: 0.7, color: f.def.glow, width: 96 });
    } else if (type === 'special') {
      // Aether trait, Flare Draw: Special cooldown is 20% shorter.
      f.specialCooldown = m.cooldown * (f.def.realm === 'aether' ? 0.8 : 1);
      if (m.kind === 'shard') sound.light();
    } else if (type === 'light') sound.light();
    else if (type === 'strong') sound.strong();

    f.state = type === 'light' ? 'attack' : type;
    f.attack = type;
    f.stateTimer = m.dur;
    f.attackHit = false;
    f.attackSpawned = false;
    f.jumpBuffer = 0;
    f.attackBuffer = 0;
    if (f.grounded) f.vx = 0;
  }

  startDodge(f, inp) {
    let dir = 0;
    if (inp.left && !inp.right) dir = -1;
    else if (inp.right && !inp.left) dir = 1;
    const wasGrounded = f.grounded;
    if (wasGrounded) {
      f.dodgeVx = dir * 650;
    } else {
      const airDir = dir !== 0 ? dir : -f.facing;
      f.dodgeVx = airDir * 460;
      f.vy = Math.min(f.vy, -40);
    }
    f.state = 'dodge';
    f.stateTimer = 0.30;
    f.invuln = Math.max(f.invuln, 0.22);
    // Umbri trait, Quiet Step: Dodge cooldown is 25% shorter.
    f.dodgeCooldown = f.def.realm === 'umbri' ? 0.435 : 0.58;
    f.guardDelay = 0.4;
    f.trail = [];
    f.trailTimer = 0;
    f.attack = null;
    f.stats.dodges += 1;
    this.addFx({ type: 'ring', x: f.x, y: f.y - 44, r0: 12, r1: 46, life: 0.25, max: 0.25, color: f.def.glow, width: 3 });
    sound.dodge();
    if (f.index === 0) this.notifyGuide('dodge');
  }

  breakShield(f) {
    f.state = 'shieldbreak';
    f.stateTimer = 1.15;
    f.guardHP = 0;
    f.guardDelay = 1.2;
    f.grounded = false;
    f.support = null;
    f.supportIsMain = false;
    f.vy = -330;
    f.vx = 0;
    f.attack = null;
    this.announce('GUARD BREAK!', '', 0.8, '#ffd76a');
    this.addFx({ type: 'ring', x: f.x, y: f.y - 44, r0: 10, r1: 80, life: 0.4, max: 0.4, color: '#9fdcff', width: 6 });
    this.spawnCrystals(f.x, f.y - 44, '#8fdcff', 12, 320);
    sound.shieldBreak();
    this.addShake(9, 0.3);
  }

  // ---------- combat ----------

  spawnShard(f, m) {
    this.projectiles.push({
      owner: f.index, x: f.x + f.facing * 34, y: f.y - 50,
      vx: f.facing * m.speed, vy: 0, r: 12, life: m.life, maxLife: m.life,
      dmg: m.dmg, baseKb: m.baseKb, kbScale: m.kbScale, angle: m.angle,
      label: m.label, color: f.def.glow, rot: 0
    });
    this.addFx({ type: 'ring', x: f.x + f.facing * 34, y: f.y - 50, r0: 6, r1: 28, life: 0.2, max: 0.2, color: f.def.glow, width: 3 });
    sound.special();
  }

  spawnFinalBurst(f, m) {
    const cx = f.x;
    const cy = f.y - 45;
    this.addFx({ type: 'ring', x: cx, y: cy, r0: 30, r1: m.radius + 40, life: 0.5, max: 0.5, color: f.def.color, width: 9 });
    this.addFx({ type: 'ring', x: cx, y: cy, r0: 16, r1: m.radius, life: 0.7, max: 0.7, color: f.def.glow, width: 5 });
    this.addFx({ type: 'ring', x: cx, y: cy, r0: 8, r1: m.radius + 80, life: 0.9, max: 0.9, color: '#ffffff', width: 2 });
    this.spawnSparks(cx, cy, f.def.color, 26, 620, 0, 0, true);
    this.spawnSparks(cx, cy, f.def.glow, 18, 500, 0, 0, true);
    this.spawnCrystals(cx, cy, f.def.glow, 12, 520);
    this.addShake(13, 0.4);
    this.flash = Math.max(this.flash, 0.45);
    this.flashColor = f.def.glow;
  }

  resolveCombat(dt) {
    // Melee and radial Final Glimmer hits.
    for (const f of this.fighters) {
      const t = f === this.player1 ? this.player2 : this.player1;
      if (!f.attack || f.attackHit) continue;
      if (!['attack', 'strong', 'special', 'final'].includes(f.state)) continue;
      const m = f.def[f.attack];
      if (f.attack === 'special' && m.kind !== 'dash') continue;
      const elapsed = m.dur - f.stateTimer;
      if (elapsed < m.active[0] || elapsed > m.active[1]) continue;
      if (t.state === 'ko') continue;

      if (m.type === 'final') {
        const cx = f.x;
        const cy = f.y - 45;
        const dist = Math.hypot(t.x - cx, (t.y - 45) - cy);
        if (dist <= m.radius + 16) {
          const res = this.applyHit(f, t, m, { fromX: cx, fromY: cy });
          if (res) f.attackHit = true;
        }
        continue;
      }
      const hx = f.facing > 0 ? f.x + 4 : f.x - 4 - m.reach;
      const hitbox = { x: hx, y: f.y + m.hy - m.hh / 2, w: m.reach, h: m.hh };
      const hurt = { x: t.x - 21, y: t.y - 85, w: 42, h: 82 };
      if (overlap(hitbox, hurt)) {
        const res = this.applyHit(f, t, m, { type: m.type });
        if (res) f.attackHit = true;
      }
    }

    // Crown Bearer crystal shards.
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      p.rot += dt * 14;
      if (Math.random() < 0.6) {
        this.addFx({ type: 'dot', x: p.x, y: p.y + rand(-5, 5), vx: -p.vx * 0.08, vy: rand(-25, 25), life: 0.24, max: 0.24, color: p.color, size: rand(2, 4), gravity: 0 });
      }
      const owner = this.fighters[p.owner];
      const t = this.fighters[1 - p.owner];
      let remove = p.life <= 0 || p.x < -90 || p.x > 1370 || p.y < -100 || p.y > 760;
      if (!remove && t.state !== 'ko' && t.invuln <= 0) {
        const hit = p.x > t.x - 24 - p.r && p.x < t.x + 24 + p.r && p.y > t.y - 86 - p.r && p.y < t.y - 2 + p.r;
        if (hit) {
          const move = { type: 'special', label: p.label, dmg: p.dmg, baseKb: p.baseKb, kbScale: p.kbScale, angle: p.angle, projectile: true };
          const res = this.applyHit(owner, t, move, { type: 'special', fromX: p.x, fromY: p.y });
          if (res) remove = true;
        }
      }
      if (remove) {
        this.addFx({ type: 'ring', x: p.x, y: p.y, r0: 6, r1: 30, life: 0.2, max: 0.2, color: p.color, width: 3 });
        this.projectiles.splice(i, 1);
      }
    }

    // Guided duel test bolts.
    for (let i = this.guideBolts.length - 1; i >= 0; i--) {
      const b = this.guideBolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      b.spin += dt * 9;
      if (Math.random() < 0.5) {
        this.addFx({ type: 'dot', x: b.x, y: b.y, vx: -b.vx * 0.1, vy: rand(-20, 20), life: 0.2, max: 0.2, color: '#ffd15c', size: rand(2, 4), gravity: 0 });
      }
      let remove = b.life <= 0 || b.x < -60 || b.x > 1340 || b.y < 0 || b.y > 760;
      const t = this.player1;
      if (!remove && t.state !== 'ko' && t.invuln <= 0) {
        const hit = b.x > t.x - 24 - b.r && b.x < t.x + 24 + b.r && b.y > t.y - 86 - b.r && b.y < t.y - 2 + b.r;
        if (hit) {
          const move = { type: 'guide', label: 'Test Bolt', dmg: 4, baseKb: 170, kbScale: 0.6, angle: 28, projectile: true };
          const res = this.applyHit(this.player2, t, move, { type: 'guide', fromX: b.x, fromY: b.y });
          if (res) remove = true;
        }
      }
      if (remove) this.guideBolts.splice(i, 1);
    }

    // Ring-out check.
    for (const f of this.fighters) {
      if (f.state === 'ko') continue;
      const b = this.stage.blast;
      if (f.x < b.left || f.x > b.right || f.y < b.top || f.y > b.bottom) this.handleKO(f);
    }
  }

  applyHit(attacker, target, move, info) {
    if (target.state === 'ko' || target.invuln > 0) return false;

    // Shield blocks the hit and spends guard.
    if (target.state === 'shield') {
      const baseCost = move.type === 'final' ? 55 : move.type === 'strong' ? 30 : move.type === 'special' ? 24 : 16;
      const cost = baseCost * target.def.guardEffort;
      target.guardHP -= cost;
      target.guardDelay = 0.9;
      target.stats.blocks += 1;
      const cx = target.x + target.facing * 22;
      const cy = target.y - 46;
      this.addFx({ type: 'ring', x: cx, y: cy, r0: 10, r1: 58, life: 0.28, max: 0.28, color: '#8fdcff', width: 5 });
      this.spawnSparks(info.fromX !== undefined ? info.fromX : cx - target.facing * 24, info.fromY !== undefined ? info.fromY : cy, '#ffe08a', 8, 280, 0, 0);
      this.addShake(move.type === 'final' ? 8 : 4, 0.2);
      sound.block();
      if (target.index === 0) this.notifyGuide('block');
      if (target.guardHP <= 0) {
        target.guardHP = 0;
        this.breakShield(target);
      }
      attacker.glimmer = Math.min(MAX_GLIMMER, attacker.glimmer + 2);
      return 'block';
    }

    // Damage and knockback. Percent feeds knockback.
    target.percent = Math.min(999, target.percent + move.dmg);
    let kb = (move.baseKb + target.percent * move.kbScale) * (100 / target.def.weight);
    // Terra trait, Deep Roots: takes 10% less knockback.
    if (target.def.realm === 'terra') kb *= 0.9;
    const guidedDummy = this.mode === 'guided' && target === this.player2 && move.type !== 'final';
    if (guidedDummy) kb *= move.type === 'light' ? 0.18 : 0.42;

    let dirx, diry;
    if (move.type === 'final' && info && info.fromX !== undefined) {
      const dx = target.x - info.fromX;
      const dy = (target.y - 45) - info.fromY;
      const len = Math.hypot(dx, dy) || 1;
      dirx = dx / len;
      diry = dy / len;
      if (diry > -0.32) diry = -0.32;
      const n = Math.hypot(dirx, diry) || 1;
      dirx /= n; diry /= n;
    } else {
      const ang = (move.angle * Math.PI) / 180;
      dirx = Math.cos(ang) * attacker.facing;
      diry = -Math.sin(ang);
    }

    target.vx = dirx * kb;
    target.vy = diry * kb;
    target.grounded = false;
    target.support = null;
    target.supportIsMain = false;
    target.y -= 1;
    target.state = 'hitstun';
    target.hitstunMax = Math.min(0.95, 0.08 + kb * 0.0165);
    target.stateTimer = target.hitstunMax;
    target.state = 'hitstun';
    target.attack = null;
    target.hitFlash = 1;
    target.lastHitBy = attacker;
    target.lastHitTime = this.time;
    target.jumpsLeft = Math.max(target.jumpsLeft, 1);
    target.facing = attacker.x < target.x ? -1 : 1;
    target.dropTimer = 0;
    target.coyote = 0;
    target.jumpBuffer = 0;
    if (guidedDummy) target.stateTimer = 0.16;

    attacker.glimmer = Math.min(MAX_GLIMMER, attacker.glimmer + move.dmg * 1.35);
    attacker.stats.damage += move.dmg;
    attacker.stats.hits += 1;
    if (move.type === 'final') attacker.stats.finalsHit += 1;
    target.stats.damageTaken = (target.stats.damageTaken || 0) + move.dmg;

    // Impact feedback.
    const tx = target.x;
    const ty = target.y - 46;
    const power = clamp(kb / 1100, 0.25, 1.6);
    const fxColor = move.type === 'final' ? attacker.def.color : (move.type === 'guide' ? '#ffd15c' : attacker.def.color);
    this.addFx({ type: 'ring', x: tx, y: ty, r0: 12, r1: 46 + power * 46, life: 0.3, max: 0.3, color: fxColor, width: 5 });
    this.spawnSparks(tx, ty, fxColor, Math.round(7 + power * 9), 260 + power * 420, attacker.facing, -0.4);
    if (power > 0.6) this.spawnCrystals(tx, ty, attacker.def.glow, Math.round(3 + power * 4), 260 + power * 300);
    this.addFx({ type: 'text', x: target.x, y: target.y - 104, vy: -58, life: 0.75, max: 0.75, text: `-${move.dmg}%`, color: move.type === 'final' ? '#ffd76a' : '#ffffff', size: move.type === 'final' ? 30 : 22 });
    if (move.type !== 'guide') {
      this.hitstop = Math.max(this.hitstop, move.type === 'final' ? 0.11 : guidedDummy ? 0.035 : clamp(0.03 + kb * 0.000045, 0.035, 0.085));
      this.addShake(move.type === 'final' ? 14 : clamp(3 + kb * 0.006, 4, 12), 0.26);
    }
    if (move.type === 'final') sound.finalHit();
    else sound.hit(power);

    if (this.mode === 'guided' && attacker === this.player1 && target === this.player2) {
      this.notifyGuide('hit', { moveType: move.type });
    }
    return 'hit';
  }

  // ---------- knockouts and match end ----------

  handleKO(f) {
    if (f.state === 'ko') return;
    f.stats.falls += 1;
    if (f.lastHitBy && f.lastHitBy !== f && this.time - f.lastHitTime < 8) f.lastHitBy.stats.kos += 1;

    const px = clamp(f.x, 24, 1256);
    const py = clamp(f.y, 24, 696);
    this.addFx({ type: 'ring', x: px, y: py, r0: 16, r1: 150, life: 0.55, max: 0.55, color: f.def.color, width: 8 });
    this.addFx({ type: 'ring', x: px, y: py, r0: 8, r1: 90, life: 0.4, max: 0.4, color: '#ffffff', width: 4 });
    this.spawnSparks(px, py, f.def.color, 26, 560, 0, 0, true);
    this.spawnCrystals(px, py, f.def.glow, 12, 480);
    sound.ko();
    this.addShake(16, 0.45);
    this.flash = Math.max(this.flash, 0.3);
    this.flashColor = '#bfe9ff';

    f.state = 'ko';
    f.vx = 0; f.vy = 0;
    f.attack = null;
    f.grounded = false;
    f.support = null;
    f.invuln = 0;
    f.lastHitBy = null;
    f.trail = [];

    if (this.mode === 'versus' || this.mode === 'arena') {
      if (this.phase !== 'playing') return;
      f.stocks -= 1;
      if (f.stocks <= 0) {
        this.finishMatch(f.index === 0 ? 1 : 0);
        return;
      }
      f.respawnTimer = 1.15;
      this.announce('KO!', f.index === 0 ? 'P2 scores' : 'P1 scores', 0.85, f.def.color);
    } else if (this.mode === 'practice') {
      f.respawnTimer = 0.65;
    } else {
      f.respawnTimer = 0.85;
    }
  }

  respawn(f) {
    f.percent = 0;
    f.glimmer = f.glimmer; // Glimmer is kept between stocks.
    f.vx = 0; f.vy = 0;
    f.state = 'idle';
    f.stateTimer = 0;
    f.attack = null;
    f.guardHP = 100;
    f.attackHit = false;
    f.attackSpawned = false;
    f.dodgeCooldown = 0;
    f.specialCooldown = 0;
    f.dropTimer = 0;
    f.coyote = 0;
    f.jumpBuffer = 0;
    f.attackBuffer = 0;
    f.jumpsLeft = 1;
    f.trail = [];
    f.lastHitBy = null;
    if (this.mode === 'versus' || this.mode === 'arena') {
      f.x = this.stage.respawn.x + (f.index === 1 ? -1 : 1) * 8;
      f.y = this.stage.respawn.y;
      f.grounded = false;
      f.support = null;
      f.supportIsMain = false;
      f.invuln = 2.0;
    } else {
      const sp = this.stage.spawns[f.index];
      f.x = sp.x;
      f.y = this.stage.main.y;
      f.facing = sp.facing;
      f.grounded = true;
      f.support = this.platforms[0];
      f.supportIsMain = true;
      f.invuln = 1.25;
    }
    this.addFx({ type: 'ring', x: f.x, y: f.y - 45, r0: 80, r1: 14, life: 0.45, max: 0.45, color: f.def.color, width: 5 });
    this.spawnSparks(f.x, f.y - 45, f.def.glow, 12, 260, 0, 0, true);
    sound.doubleJump();
  }

  finishMatch(winnerIndex) {
    if (this.phase !== 'playing') return;
    this.phase = 'ending';
    this.endingTimer = 1.25;
    this.result = { mode: this.mode, winner: winnerIndex };
    this.announce('GAME!', winnerIndex === null ? 'Draw' : '', 1.3, '#ffd76a');
    sound.matchEnd();
  }

  finishGuide() {
    if (this.guide.finished) return;
    this.guide.finished = true;
    this.phase = 'ending';
    this.endingTimer = 0.55;
    this.result = { mode: 'guided', winner: 0 };
    this.announce('DUEL COMPLETE!', '', 1.4, '#ffd76a');
    sound.matchEnd();
  }

  // ---------- practice helpers ----------

  resetPositions() {
    if (this.phase !== 'playing') return;
    const a = this.player1;
    const b = this.player2;
    const place = (f, sp) => {
      f.x = sp.x; f.y = this.stage.main.y; f.vx = 0; f.vy = 0; f.facing = sp.facing;
      f.grounded = true; f.support = this.platforms[0]; f.supportIsMain = true;
      f.state = 'idle'; f.attack = null; f.stateTimer = 0; f.percent = 0; f.glimmer = 0;
      f.guardHP = 100; f.invuln = 0.6; f.jumpsLeft = 1; f.dropTimer = 0; f.trail = []; f.attackBuffer = 0; f.jumpBuffer = 0;
    };
    place(a, this.stage.spawns[0]);
    place(b, this.stage.spawns[1]);
    this.resetHazard();
    this.projectiles = [];
    this.guideBolts = [];
    this.hitstop = 0;
    this.announce('RESET', '', 0.6, '#9fdcff');
    sound.ui();
  }

  // ---------- stage hazard: Forge Vents ----------

  updateHazard(dt) {
    const hz = this.hazard;
    const def = this.stage.hazard;
    hz.timer -= dt;
    if (hz.phase === 'rest') {
      if (hz.timer <= 0) {
        hz.phase = 'warn';
        hz.timer = def.warn;
        sound.ventWarn();
      }
      return;
    }
    if (hz.phase === 'warn') {
      if (hz.timer <= 0) {
        hz.phase = 'erupt';
        hz.timer = def.erupt;
        hz.cycle += 1;
        hz.hit.clear();
        const vent = def.vents[hz.index];
        this.addFx({ type: 'ring', x: vent.x, y: vent.y - 2, r0: 18, r1: 92, life: 0.36, max: 0.36, color: '#ffb347', width: 6 });
        this.addShake(6, 0.22);
        sound.ventErupt();
      }
      return;
    }
    // Eruption: one hit per fighter per eruption.
    const vent = def.vents[hz.index];
    for (const f of this.fighters) {
      if (f.state === 'ko' || hz.hit.has(f.index)) continue;
      const inColumn = f.y > vent.y - def.height && f.y < vent.y + 10 && Math.abs(f.x - vent.x) < def.halfWidth + 16;
      if (inColumn && this.hitByHazard(f, vent)) hz.hit.add(f.index);
    }
    if (hz.timer <= 0) {
      hz.phase = 'rest';
      hz.timer = def.rest;
      hz.index = (hz.index + 1) % def.vents.length;
      hz.hit.clear();
    }
  }

  resetHazard() {
    if (!this.hazard) return;
    this.hazard.index = 0;
    this.hazard.phase = 'rest';
    this.hazard.timer = this.stage.hazard.firstRest;
    this.hazard.hit.clear();
  }

  hitByHazard(f, vent) {
    if (f.state === 'ko' || f.state === 'shieldbreak' || f.invuln > 0) return false;
    const def = this.stage.hazard;
    // Shield blocks the vent and spends guard, the same way it blocks a hit.
    if (f.state === 'shield') {
      f.guardHP -= 18 * f.def.guardEffort;
      f.guardDelay = 0.9;
      f.stats.blocks += 1;
      const cx = f.x + f.facing * 22;
      const cy = f.y - 46;
      this.addFx({ type: 'ring', x: cx, y: cy, r0: 10, r1: 58, life: 0.28, max: 0.28, color: '#8fdcff', width: 5 });
      this.spawnSparks(cx, cy, '#ffe08a', 8, 280, 0, 0);
      this.addShake(4, 0.2);
      sound.block();
      if (f.guardHP <= 0) {
        f.guardHP = 0;
        this.breakShield(f);
      }
      return true;
    }

    f.percent = Math.min(999, f.percent + def.damage);
    const kb = def.baseKb + f.percent * def.kbScale;
    // The vent pops the fighter up and a little toward the center, so the stage stays fair.
    const inward = vent.x < 640 ? 1 : -1;
    f.vx = inward * kb * 0.28;
    f.vy = -kb;
    f.grounded = false;
    f.support = null;
    f.supportIsMain = false;
    f.y -= 1;
    f.state = 'hitstun';
    f.hitstunMax = Math.min(0.85, 0.09 + kb * 0.013);
    f.stateTimer = f.hitstunMax;
    f.attack = null;
    f.hitFlash = 1;
    f.jumpsLeft = Math.max(f.jumpsLeft, 1);
    // A stage hit is not credited to the other fighter.
    f.lastHitBy = null;
    f.lastHitTime = -99;
    f.dropTimer = 0;
    f.coyote = 0;
    f.jumpBuffer = 0;
    f.stats.damageTaken = (f.stats.damageTaken || 0) + def.damage;

    const tx = f.x;
    const ty = f.y - 46;
    this.addFx({ type: 'ring', x: tx, y: ty, r0: 10, r1: 54, life: 0.3, max: 0.3, color: '#ff9a3c', width: 5 });
    this.spawnSparks(tx, ty, '#ffb347', 12, 320, 0, -0.4);
    this.addFx({ type: 'text', x: f.x, y: f.y - 104, vy: -58, life: 0.75, max: 0.75, text: `-${def.damage}%`, color: '#ffd76a', size: 22 });
    this.hitstop = Math.max(this.hitstop, 0.04);
    this.addShake(5, 0.2);
    sound.hit(0.6);
    return true;
  }

  // ---------- Glimmer orbs ----------

  updateOrbs(dt) {
    this.orbTimer -= dt;
    if (this.orbTimer <= 0 && this.orbs.length < 2) {
      this.orbTimer = 3.1 + this.nextRand() * 1.1;
      this.spawnOrb();
    }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.age += dt;
      for (const f of this.fighters) {
        if (f.state === 'ko') continue;
        if (this.mode === 'guided' && f.index === 1) continue;
        if (f.glimmer >= MAX_GLIMMER) continue;
        const dx = f.x - orb.x;
        const dy = (f.y - 45) - orb.y;
        if (dx * dx + dy * dy < 46 * 46) {
          f.glimmer = Math.min(MAX_GLIMMER, f.glimmer + ORB_GLIMMER);
          f.stats.orbs += 1;
          this.addFx({ type: 'ring', x: orb.x, y: orb.y, r0: 10, r1: 54, life: 0.32, max: 0.32, color: '#8fdcff', width: 4 });
          this.spawnSparks(orb.x, orb.y, '#8fdcff', 10, 260, 0, 0, true);
          this.addFx({ type: 'text', x: orb.x, y: orb.y - 22, vy: -46, life: 0.8, max: 0.8, text: `+${ORB_GLIMMER} GLIMMER`, color: '#bfe9ff', size: 17 });
          sound.orb();
          if (f.index === 0) this.notifyGuide('orb');
          this.orbs.splice(i, 1);
          break;
        }
      }
    }
  }

  spawnOrb() {
    const choices = this.stage.orbs.filter((c) => !this.orbs.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 80));
    if (!choices.length) return;
    const c = choices[Math.floor(this.nextRand() * choices.length)];
    this.orbs.push({ x: c.x, y: c.y, age: 0, phase: Math.random() * 6 });
    this.addFx({ type: 'ring', x: c.x, y: c.y, r0: 4, r1: 34, life: 0.4, max: 0.4, color: '#8fdcff', width: 2 });
  }

  // ---------- guided first duel ----------

  setupGuideStep(index) {
    const g = this.guide;
    g.index = index;
    g.stepDone = false;
    g.transition = 0;
    g.flash = 0;
    g.timer = 0;
    g.jumped = { ground: false, double: false };
    g.count = 0;
    g.boltTimer = 0.9;

    this.projectiles = [];
    this.guideBolts = [];
    const step = GUIDE_STEPS[index].id;
    const p1 = this.player1;
    const p2 = this.player2;

    const place = (f, x, facing) => {
      f.x = x; f.y = this.stage.main.y; f.vx = 0; f.vy = 0; f.facing = facing;
      f.grounded = true; f.support = this.platforms[0]; f.supportIsMain = true;
      f.state = 'idle'; f.attack = null; f.stateTimer = 0; f.percent = 0;
      f.guardHP = 100; f.jumpsLeft = 1; f.dropTimer = 0; f.coyote = 0; f.jumpBuffer = 0; f.attackBuffer = 0;
      f.hitFlash = 0; f.trail = []; f.invuln = 0;
    };

    let p1x = 505, p2x = 640;
    if (step === 'move') { p1x = 480; p2x = 900; g.markerX = 720; }
    else if (step === 'jump') { p1x = 640; p2x = 930; }
    else if (step === 'light') { p1x = 548; p2x = 640; }
    else if (step === 'strong') { p1x = 538; p2x = 640; }
    else if (step === 'shield' || step === 'dodge') { p1x = 555; p2x = 815; }
    else if (step === 'special') { p1x = 515; p2x = 640; }
    else if (step === 'final') { p1x = 520; p2x = 640; p1.glimmer = MAX_GLIMMER; }

    place(p1, p1x, 1);
    place(p2, p2x, -1);
    p2.stocks = STOCKS;
    p1.stocks = STOCKS;
    p2.specialCooldown = 0;
    p2.hitstunMax = 0;

    // Light the player's way at the start of each lesson.
    this.addFx({ type: 'ring', x: p1.x, y: p1.y - 44, r0: 70, r1: 14, life: 0.4, max: 0.4, color: '#ffd76a', width: 3 });
  }

  updateGuide(dt) {
    const g = this.guide;
    if (g.finished) return;
    g.timer += dt;
    if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 2.2);

    if (g.stepDone) {
      g.transition -= dt;
      if (g.transition <= 0) {
        if (g.index < GUIDE_STEPS.length - 1) this.setupGuideStep(g.index + 1);
        else this.finishGuide();
      }
      return;
    }

    const step = GUIDE_STEPS[g.index].id;
    const p1 = this.player1;

    if (step === 'move') {
      if (p1.state !== 'ko' && p1.x >= g.markerX - 8) this.completeStep();
    } else if (step === 'shield' || step === 'dodge') {
      g.boltTimer -= dt;
      if (g.boltTimer <= 0) {
        g.boltTimer = 1.3;
        if (this.guideBolts.length < 3) this.fireGuideBolt();
      }
    }
  }

  fireGuideBolt() {
    const p2 = this.player2;
    const p1 = this.player1;
    const ox = p2.x - 26;
    const oy = p2.y - 50;
    const dx = p1.x - ox;
    const dy = (p1.y - 46) - oy;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 440;
    this.guideBolts.push({
      x: ox, y: oy, vx: (dx / len) * speed, vy: (dy / len) * speed,
      r: 11, life: 2.4, spin: 0
    });
    this.addFx({ type: 'ring', x: ox, y: oy, r0: 4, r1: 24, life: 0.25, max: 0.25, color: '#ffd15c', width: 3 });
    sound.light();
  }

  completeStep() {
    const g = this.guide;
    if (g.stepDone || g.finished) return;
    g.stepDone = true;
    g.transition = 0.9;
    g.flash = 1;
    sound.success();
    const p1 = this.player1;
    this.addFx({ type: 'ring', x: p1.x, y: p1.y - 44, r0: 16, r1: 86, life: 0.45, max: 0.45, color: '#ffd76a', width: 4 });
    this.spawnSparks(p1.x, p1.y - 50, '#ffe08a', 12, 260, 0, 0, true);
  }

  notifyGuide(type, data = {}) {
    if (this.mode !== 'guided') return;
    const g = this.guide;
    if (g.finished || g.stepDone) return;
    const step = GUIDE_STEPS[g.index].id;
    if (step === 'jump' && type === 'jump') {
      if (data.double) g.jumped.double = true;
      else g.jumped.ground = true;
      if (g.jumped.ground && g.jumped.double) this.completeStep();
    } else if (step === 'light' && type === 'hit' && data.moveType === 'light') {
      g.count += 1;
      if (g.count >= 2) this.completeStep();
    } else if (step === 'strong' && type === 'hit' && data.moveType === 'strong') {
      this.completeStep();
    } else if (step === 'shield' && type === 'block') {
      this.completeStep();
    } else if (step === 'dodge' && type === 'dodge') {
      this.completeStep();
    } else if (step === 'special' && type === 'hit' && data.moveType === 'special') {
      this.completeStep();
    } else if (step === 'final' && type === 'hit' && data.moveType === 'final') {
      this.completeStep();
    }
  }

  // ---------- CPU rival ----------

  cpuThink(f, opp, dt) {
    const inp = blankInput();
    const ai = f.ai;
    ai.cooldown = Math.max(0, ai.cooldown - dt);
    ai.think = Math.max(0, ai.think - dt);
    ai.jumpCd = Math.max(0, ai.jumpCd - dt);
    ai.react = Math.max(0, ai.react - dt);

    if (f.state === 'ko' || f.state === 'hitstun' || f.state === 'shieldbreak') return inp;

    if (ai.shieldTime > 0) {
      ai.shieldTime -= dt;
      if (f.grounded) {
        inp.shield = true;
        return inp;
      }
      ai.shieldTime = 0;
    }

    const def = f.def;
    const main = this.stage.main;
    const mLeft = main.x;
    const mRight = main.x + main.w;
    const dx = opp.x - f.x;
    const dy = opp.y - f.y;
    const adx = Math.abs(dx);
    const toward = dx >= 0 ? 1 : -1;
    const offMain = f.x < mLeft - 15 || f.x > mRight + 15;

    // Recovery: move toward the stage and double jump early.
    if (!f.grounded && (f.y > main.y + 10 || (offMain && f.y > main.y - 100))) {
      if (f.x < 640) inp.right = true; else inp.left = true;
      if ((offMain || f.y > main.y + 20) && f.jumpsLeft > 0 && ai.jumpCd <= 0 && f.vy > -80) {
        inp.pressed.jump = true;
        ai.jumpCd = 0.2;
      }
      return inp;
    }

    if (opp.state === 'ko') {
      if (Math.abs(f.x - 640) > 30) {
        if (f.x < 640) inp.right = true; else inp.left = true;
      }
      return inp;
    }

    // On a floating platform with the target below: drop through to reach the main stage.
    if (f.grounded && !f.supportIsMain && dy > 55) {
      if (f.x > mLeft + 28 && f.x < mRight - 28) {
        inp.down = true;
        inp.pressed.jump = true;
      } else if (f.x < mLeft + 28) {
        inp.right = true;
      } else {
        inp.left = true;
      }
      return inp;
    }

    // Hold the stage when the opponent is offstage. Do not chase past the edge.
    const oppOffstage = !opp.grounded && (opp.x < mLeft - 10 || opp.x > mRight + 10 || opp.y > main.y + 20);
    if (oppOffstage && f.grounded) {
      if (f.supportIsMain) {
        if (f.x < mLeft + 60) inp.right = true;
        else if (f.x > mRight - 60) inp.left = true;
      }
      return inp;
    }

    // Ground and air approach, staying on the main platform.
    let move = 0;
    if (!f.grounded) {
      if (dx > 16) move = 1; else if (dx < -16) move = -1;
    } else if (adx > 64 || f.facing !== toward) {
      move = toward;
    }
    if (f.grounded && f.supportIsMain) {
      if (move > 0 && f.x > mRight - 46) move = 0;
      if (move < 0 && f.x < mLeft + 46) move = 0;
    }
    if (move < 0) inp.left = true;
    else if (move > 0) inp.right = true;

    // Jump after a target on a higher platform. Stay grounded on the outer part of a side platform.
    // Short cooldown lets the double jump start near the first jump's apex so heavy Entities reach high platforms.
    const safeGround = f.supportIsMain || (f.x > mLeft + 40 && f.x < mRight - 40);
    if (dy < -55 && adx < 175 && !oppOffstage) {
      if (f.grounded && ai.jumpCd <= 0 && safeGround) {
        inp.pressed.jump = true; ai.jumpCd = 0.28; return inp;
      }
      if (!f.grounded && f.jumpsLeft > 0 && f.vy > -120 && ai.jumpCd <= 0 && f.x > mLeft + 40 && f.x < mRight - 40) {
        inp.pressed.jump = true; ai.jumpCd = 0.35; return inp;
      }
    }

    // React to a nearby attack: shield, dodge, or take the hit.
    const threatRange = opp.state === 'final' ? 225 : 138;
    const threat = ['attack', 'strong', 'special', 'final'].includes(opp.state) && adx < threatRange && Math.abs(dy) < 96;
    if (threat && ai.react <= 0) {
      ai.react = 0.3;
      const r = Math.random();
      if (opp.state === 'final' && r < 0.6 && f.grounded && f.dodgeCooldown <= 0) {
        inp.pressed.dodge = true;
        inp.left = dx > 0; inp.right = dx < 0;
        return inp;
      }
      if (r < 0.42 && f.guardHP > 25) {
        ai.shieldTime = 0.28 + Math.random() * 0.22;
        inp.shield = true;
        inp.left = false; inp.right = false;
        return inp;
      }
      if (r < 0.62 && f.dodgeCooldown <= 0) {
        inp.pressed.dodge = true;
        inp.left = dx > 0; inp.right = dx < 0;
        return inp;
      }
    }

    // Final Glimmer when close enough, and only while safely over the main platform.
    const safeFinal = f.x > mLeft + 30 && f.x < mRight - 30 && f.y < main.y + 20;
    if (f.glimmer >= MAX_GLIMMER && safeFinal && adx < 155 && Math.abs(dy) < 100 && ai.cooldown <= 0) {
      inp.pressed.final = true;
      ai.cooldown = 1.15;
      return inp;
    }

    const sameLevel = Math.abs(f.y - opp.y) < 80;
    // A dash Special covers about 175 px. Keep the CPU from dashing off the main platform.
    const dashRoom = f.x + toward * 220;
    const canDash = def.special.kind !== 'dash' || (f.grounded && dashRoom > mLeft + 10 && dashRoom < mRight - 10);

    // Close attacks, only when facing the opponent.
    if (adx < 90 && sameLevel && f.facing === toward && f.y < main.y + 20 && ai.cooldown <= 0) {
      const r = Math.random();
      if (r < 0.36) inp.pressed.strong = true;
      else if (r < 0.8) inp.pressed.light = true;
      else if (def.special.kind === 'shard' && adx > 108) inp.pressed.special = true;
      else if (def.special.kind === 'dash' && canDash) inp.pressed.special = true;
      else inp.pressed.light = true;
      ai.cooldown = 0.58 + Math.random() * 0.55;
      return inp;
    }

    // Mid-range Special.
    if (ai.think <= 0) {
      ai.think = 0.45 + Math.random() * 0.35;
      if (sameLevel && !oppOffstage && def.special.kind === 'shard' && adx > 120 && adx < 430 && f.facing === toward && Math.random() < 0.55) {
        inp.pressed.special = true;
        return inp;
      }
      if (sameLevel && !oppOffstage && def.special.kind === 'dash' && canDash && adx >= 82 && adx < 172 && f.facing === toward && Math.random() < 0.45) {
        inp.pressed.special = true;
        return inp;
      }
    }
    return inp;
  }

  // ---------- effects ----------

  updateEffects(dt) {
    this.time += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.2);
    if (this.announcement) {
      this.announcement.timer -= dt;
      if (this.announcement.timer <= 0) this.announcement = null;
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const e = this.fx[i];
      e.life -= dt;
      if (e.life <= 0) { this.fx.splice(i, 1); continue; }
      if (e.type === 'spark' || e.type === 'dot' || e.type === 'crystal') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.gravity) e.vy += e.gravity * dt;
        e.vx *= 1 - Math.min(1, (e.drag || 1.4) * dt);
        if (e.type === 'crystal') e.rot += e.vr * dt;
      } else if (e.type === 'text') {
        e.y += e.vy * dt;
        e.vy *= 1 - Math.min(1, 1.6 * dt);
      }
    }
  }

  addFx(e) {
    this.fx.push(e);
    if (this.fx.length > 420) this.fx.splice(0, this.fx.length - 420);
  }

  announce(text, sub, timer, color) {
    this.announcement = { text, sub: sub || '', timer, max: timer, color: color || '#ffd76a' };
  }

  addShake(mag, time) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, time);
  }

  spawnSparks(x, y, color, count, speed, dirX = 0, dirY = 0, radial = false) {
    for (let i = 0; i < count; i++) {
      const a = radial ? Math.random() * Math.PI * 2 : (dirX >= 0 ? -0.9 : Math.PI + 0.9) + rand(-0.9, 0.9);
      const sp = speed * rand(0.35, 1);
      this.addFx({
        type: 'spark', x, y,
        vx: Math.cos(a) * sp + dirX * speed * 0.25,
        vy: Math.sin(a) * sp + dirY * speed * 0.25 + rand(-40, 40),
        life: rand(0.22, 0.5), max: 0.5, color, size: rand(1.6, 3.4), gravity: 500, drag: 2.2
      });
    }
  }

  spawnCrystals(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * rand(0.3, 1);
      this.addFx({
        type: 'crystal', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: rand(0.4, 0.75), max: 0.75, color, size: rand(4, 9),
        rot: Math.random() * 6, vr: rand(-9, 9), gravity: 720, drag: 0.8
      });
    }
  }

  landingFx(x, y, prevVy, color) {
    if (prevVy < 260) return;
    this.addFx({ type: 'ring', x, y: y - 2, r0: 6, r1: 26, life: 0.2, max: 0.2, color, width: 2 });
    for (let i = 0; i < 4; i++) {
      this.addFx({
        type: 'dot', x: x + rand(-10, 10), y: y - 4, vx: rand(-90, 90), vy: rand(-70, -15),
        life: 0.28, max: 0.28, color: '#b7c8ea', size: rand(2, 4), gravity: 120
      });
    }
  }
}
