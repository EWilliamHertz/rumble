// Canvas renderer for GlimmerFall Rumble. All art is drawn in code.
import { VIEW, COLORS, STAGES, GUIDE_STEPS, GUIDE_KEY_NOTE, UI, MAX_GLIMMER, REALMS, FIGHTERS } from './config.js';
import { drawFighterArt, drawGhost, drawCrown, drawHudIcon } from './characters.js';
import { getBindings, keyLabel } from './input.js';

// Official GlimmerFall realm icons, from the GlimmerFall asset store.
const FACTION_ICONS = {
  solari: './assets/factions/solari.png',
  aether: './assets/factions/aether.png',
  terra: './assets/factions/terra.png',
  umbri: './assets/factions/umbri.png'
};
const factionArt = {};
if (typeof Image !== 'undefined') {
  for (const [id, src] of Object.entries(FACTION_ICONS)) {
    const img = new Image();
    img.src = src;
    factionArt[id] = img;
  }
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function rr(ctx, x, y, w, h, r) {
  const m = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + m, y);
  ctx.lineTo(x + w - m, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + m);
  ctx.lineTo(x + w, y + h - m);
  ctx.quadraticCurveTo(x + w, y + h, x + w - m, y + h);
  ctx.lineTo(x + m, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - m);
  ctx.lineTo(x, y + m);
  ctx.quadraticCurveTo(x, y, x + m, y);
  ctx.closePath();
}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function percentColor(p) {
  if (p < 50) return '#ffffff';
  if (p < 90) return '#ffe08a';
  if (p < 140) return '#ffb347';
  return '#ff6b5a';
}

export class Renderer {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sx = 1;
    this.sy = 1;
    this.stars = [];
    this.motes = [];
    const rng = (() => { let s = 1337; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
    for (let i = 0; i < 92; i++) {
      this.stars.push({
        x: rng() * 1280, y: rng() * 560, r: 0.5 + rng() * 1.6,
        phase: rng() * TAU, speed: 0.4 + rng() * 1.4,
        color: rng() < 0.25 ? '#ffe6a8' : (rng() < 0.5 ? '#9fdcff' : '#ffffff')
      });
    }
    for (let i = 0; i < 18; i++) {
      this.motes.push({
        x: rng() * 1280, y: 220 + rng() * 400, r: 1 + rng() * 2.2,
        phase: rng() * TAU, speed: 0.3 + rng() * 0.6, drift: 14 + rng() * 26,
        color: rng() < 0.4 ? '#ffd76a' : '#7fd4ff'
      });
    }
  }

  resize(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.sx = w / VIEW.W;
    this.sy = h / VIEW.H;
  }

  // ---------- attract backdrop behind the menu ----------

  renderAttract(time) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(this.sx, 0, 0, this.sy, 0, 0);
    ctx.clearRect(0, 0, VIEW.W, VIEW.H);
    this.drawBackdrop(ctx, time, STAGES.nexus);
    this.drawStage(ctx, time, STAGES.nexus);
    // Two idle silhouettes ready on the stage.
    const demoCrown = { id: 'crown', def: { runSpeed: 355 }, state: 'idle', stateTimer: 0, grounded: true, vx: 0, vy: 0, anim: time * 0.45, index: 0, facing: 1, x: 470, y: 552, glimmer: 0 };
    const demoSeraph = { id: 'seraph', def: { runSpeed: 385 }, state: 'idle', stateTimer: 0, grounded: true, vx: 0, vy: 0, anim: time * 0.45 + 2, index: 1, facing: -1, x: 800, y: 552, glimmer: 0 };
    for (const f of [demoCrown, demoSeraph]) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.facing, 1);
      drawFighterArt(ctx, f, time);
      ctx.restore();
    }
  }

  // ---------- main match render ----------

  render(game, time) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(this.sx, 0, 0, this.sy, 0, 0);
    ctx.clearRect(0, 0, VIEW.W, VIEW.H);

    ctx.save();
    if (game.shakeTime > 0) {
      const m = game.shakeMag * Math.min(1, game.shakeTime / 0.28);
      ctx.translate(Math.sin(time * 127) * m, Math.cos(time * 97) * m * 0.7);
    }

    this.drawBackdrop(ctx, time, game.stage);
    this.drawStage(ctx, time, game.stage, game);
    if (game.mode === 'guided' && !game.guide.finished) this.drawGuideWorld(ctx, game, time);
    this.drawOrbs(ctx, game, time);
    this.drawProjectiles(ctx, game, time);

    for (const f of game.fighters) {
      if (f.state === 'ko') continue;
      for (const g of f.trail) drawGhost(ctx, f, g);
      this.drawFighter(ctx, f, game, time);
    }
    this.drawGuideBolts(ctx, game, time);
    if (game.hazard) this.drawForgeHazard(ctx, game, time);
    this.drawFx(ctx, game);
    if (game.config.showHitboxes && game.mode === 'practice') this.drawHitboxes(ctx, game);
    ctx.restore();

    this.drawHud(ctx, game, time);
    if (game.mode === 'guided') this.drawGuideCard(ctx, game, time);
    if (game.mode === 'practice') this.drawPracticeBar(ctx, game, time);
    this.drawAnnounce(ctx, game, time);

    if (game.flash > 0) {
      ctx.save();
      ctx.fillStyle = hexA(game.flashColor, game.flash * 0.42);
      ctx.fillRect(0, 0, VIEW.W, VIEW.H);
      ctx.restore();
    }
  }

  // ---------- backdrop, portals and Nexus crystal ----------

  drawBackdrop(ctx, time, stage = STAGES.nexus) {
    if (stage.id === 'forge') { this.drawForgeBackdrop(ctx, time); return; }
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW.H);
    bg.addColorStop(0, '#02040e');
    bg.addColorStop(0.45, '#081638');
    bg.addColorStop(0.8, '#050c24');
    bg.addColorStop(1, '#01030a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);

    const haze = ctx.createRadialGradient(640, 360, 30, 640, 360, 610);
    haze.addColorStop(0, 'rgba(34,96,200,0.32)');
    haze.addColorStop(0.55, 'rgba(18,48,120,0.16)');
    haze.addColorStop(1, 'rgba(4,8,24,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);

    // Stars
    ctx.save();
    for (const s of this.stars) {
      const a = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Fractured Nexus lines
    ctx.save();
    ctx.strokeStyle = 'rgba(72,150,255,0.14)';
    ctx.lineWidth = 1.4;
    const fractures = [
      [640, 250, 470, 120, 340, 170, 40, 60],
      [640, 250, 820, 110, 960, 170, 1250, 40],
      [640, 280, 470, 350, 300, 300, 20, 390],
      [640, 280, 830, 360, 1000, 300, 1260, 420],
      [640, 250, 610, 100, 660, 0],
      [640, 300, 640, 440, 500, 610]
    ];
    for (const f of fractures) {
      ctx.beginPath();
      ctx.moveTo(f[0], f[1]);
      for (let i = 2; i + 1 < f.length; i += 2) ctx.lineTo(f[i], f[i + 1]);
      ctx.stroke();
    }
    ctx.restore();

    // Arcane rings under the action
    ctx.save();
    ctx.translate(640, 372);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(time * (i % 2 === 0 ? 0.05 : -0.07) + i * 0.7);
      ctx.strokeStyle = `rgba(86,160,255,${0.13 - i * 0.03})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([46, 26, 12, 30]);
      ctx.beginPath();
      ctx.arc(0, 0, 252 + i * 34, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    const portals = STAGES.nexus.portals;
    for (let i = 0; i < portals.length; i++) this.drawPortal(ctx, portals[i], time, i);
  }

  factionImage(id) {
    const img = factionArt[id];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  drawFactionIcon(ctx, id, cx, cy, size, alpha = 1) {
    const img = this.factionImage(id);
    if (!img) return false;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
    ctx.restore();
    return true;
  }

  drawPortal(ctx, p, time, index) {
    const { x, y, r, color } = p;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.7 + index * 1.3);
    ctx.save();
    // Outer glow
    const gg = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.2);
    gg.addColorStop(0, hexA(color, 0.32 + pulse * 0.08));
    gg.addColorStop(0.5, hexA(color, 0.12));
    gg.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();

    // Stone ring
    ctx.strokeStyle = '#0c1530';
    ctx.lineWidth = 17;
    ctx.beginPath(); ctx.arc(x, y, r + 7, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,140,190,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r + 14, 0, TAU); ctx.stroke();
    ctx.strokeStyle = hexA(color, 0.75);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + 1, -1.25 + time * 0.25, 0.45 + time * 0.25); ctx.stroke();
    // Notches
    for (let k = 0; k < 8; k++) {
      const a = k * (TAU / 8) + time * 0.08;
      ctx.fillStyle = k % 2 === 0 ? hexA(color, 0.8) : 'rgba(233,185,73,0.7)';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7), 3, 0, TAU);
      ctx.fill();
    }

    // Inner vortex
    const inner = ctx.createRadialGradient(x, y, 2, x, y, r - 4);
    inner.addColorStop(0, hexA(color, 0.32));
    inner.addColorStop(0.55, '#07102a');
    inner.addColorStop(1, '#03060f');
    ctx.fillStyle = inner;
    ctx.beginPath(); ctx.arc(x, y, r - 4, 0, TAU); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r - 5, 0, TAU); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const dir = k % 2 === 0 ? 1 : -1;
      const rad = r * (0.25 + k * 0.17);
      const start = time * 0.9 * dir + k * 1.7 + index;
      ctx.strokeStyle = hexA(color, 0.55 - k * 0.07);
      ctx.lineWidth = 5 - k * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, rad, start, start + 1.3);
      ctx.stroke();
    }
    ctx.restore();

    // Official realm faction icon
    const icon = this.factionImage(p.id);
    if (icon) {
      const size = r * 2.35;
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.drawImage(icon, x - size / 2, y - size / 2, size, size);
      ctx.restore();
    }

    // Orbiting sparks
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      const a = time * 0.8 + k * 2.1 + index * 0.7;
      const sx = x + Math.cos(a) * r * 0.62;
      const sy = y + Math.sin(a) * r * 0.42;
      ctx.fillStyle = hexA(color, 0.75);
      ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // Realm label
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = hexA(color, 0.85);
    ctx.fillText(p.name.split('').join(' '), x, y + r + 30);
    ctx.restore();
  }

  drawCrystal(ctx, cx, cy, time) {
    const bob = Math.sin(time * 1.3) * 4;
    const x = cx;
    const y = cy + bob;
    ctx.save();
    // Aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(x, y, 4, x, y, 160);
    aura.addColorStop(0, 'rgba(110,200,255,0.42)');
    aura.addColorStop(0.4, 'rgba(60,140,255,0.16)');
    aura.addColorStop(1, 'rgba(30,80,200,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(x, y, 160, 0, TAU); ctx.fill();
    // Rising light shafts
    for (let i = -1; i <= 1; i++) {
      const g = ctx.createLinearGradient(0, y - 20, 0, y - 175);
      g.addColorStop(0, 'rgba(130,215,255,0.2)');
      g.addColorStop(1, 'rgba(130,215,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x + i * 13 - 6, y - 22);
      ctx.lineTo(x + i * 22 - 14, y - 175);
      ctx.lineTo(x + i * 22 + 14, y - 175);
      ctx.lineTo(x + i * 13 + 6, y - 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Gold halo ring
    ctx.strokeStyle = 'rgba(255,215,106,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 4, 46, 11, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,106,0.16)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 58, 15, 0, 0.3, 2.7); ctx.stroke();

    // Orbiting shards
    for (let i = 0; i < 3; i++) {
      const a = time * 0.6 + i * 2.09;
      const ox = x + Math.cos(a) * 54;
      const oy = y + 8 + Math.sin(a) * 16;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a * 1.4);
      ctx.fillStyle = 'rgba(150,222,255,0.85)';
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(4, 0); ctx.lineTo(0, 7); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Main crystal
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = '#39b7ff';
    ctx.shadowBlur = 26;
    const g = ctx.createLinearGradient(0, -48, 0, 46);
    g.addColorStop(0, '#e4f8ff');
    g.addColorStop(0.4, '#6ac4ff');
    g.addColorStop(1, '#1c48d0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(22, -12);
    ctx.lineTo(13, 32);
    ctx.lineTo(0, 46);
    ctx.lineTo(-13, 32);
    ctx.lineTo(-22, -12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(205,240,255,0.9)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Facets
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(-22, -12); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10,35,120,0.28)';
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(22, -12); ctx.lineTo(13, 32); ctx.lineTo(0, 46); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,245,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, 46); ctx.moveTo(-22, -12); ctx.lineTo(0, 4); ctx.lineTo(22, -12); ctx.stroke();
    // Sparkle
    ctx.globalCompositeOperation = 'lighter';
    const sp = 0.5 + 0.5 * Math.sin(time * 3.1);
    const sx = -8, sy = -18;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + sp * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx - 8, sy); ctx.lineTo(sx + 8, sy); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx, sy + 8); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  drawStage(ctx, time, stage = STAGES.nexus, game = null) {
    if (stage.id === 'forge') { this.drawForgeStage(ctx, time, game); return; }
    // Under-stage aura
    const glow = ctx.createRadialGradient(640, 560, 60, 640, 560, 520);
    glow.addColorStop(0, 'rgba(50,130,255,0.2)');
    glow.addColorStop(1, 'rgba(30,80,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(100, 380, 1080, 340);

    // Nexus floor ellipse
    ctx.save();
    ctx.strokeStyle = 'rgba(102,170,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(640, 596, 380, 42, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(233,185,73,0.12)';
    ctx.beginPath(); ctx.ellipse(640, 596, 330, 32, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    // The Nexus crystal
    this.drawCrystal(ctx, 640, 250, time);

    // Floating platforms
    const order = [STAGES.nexus.soft[2], STAGES.nexus.soft[0], STAGES.nexus.soft[1]];
    for (const p of order) this.drawSoftPlatform(ctx, p, time);
    this.drawMainPlatform(ctx, time);
    this.drawMotes(ctx, time);
  }

  drawSoftPlatform(ctx, p, time) {
    const { x, y, w } = p;
    ctx.save();
    // soft shadow glow below
    const ug = ctx.createLinearGradient(0, y + 8, 0, y + 46);
    ug.addColorStop(0, 'rgba(70,155,255,0.22)');
    ug.addColorStop(1, 'rgba(70,155,255,0)');
    ctx.fillStyle = ug;
    ctx.fillRect(x + 12, y + 8, w - 24, 40);

    const g = ctx.createLinearGradient(0, y - 4, 0, y + 22);
    g.addColorStop(0, '#3a4f85');
    g.addColorStop(0.3, '#1c2d58');
    g.addColorStop(1, '#080f24');
    rr(ctx, x - 6, y - 3, w + 12, 22, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,12,26,0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Gold top line
    const line = ctx.createLinearGradient(x, 0, x + w, 0);
    line.addColorStop(0, 'rgba(233,185,73,0.15)');
    line.addColorStop(0.5, 'rgba(255,224,138,0.95)');
    line.addColorStop(1, 'rgba(233,185,73,0.15)');
    ctx.fillStyle = line;
    rr(ctx, x, y - 3, w, 3.5, 2);
    ctx.fill();

    // Runes
    ctx.fillStyle = 'rgba(110,205,255,0.6)';
    for (let rx = x + 24; rx < x + w - 16; rx += 36) {
      ctx.beginPath(); ctx.arc(rx, y + 10, 2, 0, TAU); ctx.fill();
    }
    // Hanging crystals
    for (const dx of [18, w - 18]) {
      ctx.save();
      ctx.translate(x + dx, y + 18);
      ctx.shadowColor = '#39b7ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(72,170,255,0.7)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, 8); ctx.lineTo(0, 22); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawMainPlatform(ctx, time) {
    const m = STAGES.nexus.main;
    const x = m.x, y = m.y, w = m.w;
    ctx.save();

    // Crystal supports below
    ctx.shadowColor = '#2f9cff';
    ctx.shadowBlur = 16;
    for (const [cx, len, wd] of [[x + 130, 62, 15], [x + 300, 86, 20], [x + 470, 54, 14], [x + 640, 26, 10]]) {
      const g = ctx.createLinearGradient(0, y + 36, 0, y + 36 + len);
      g.addColorStop(0, 'rgba(70,155,255,0.6)');
      g.addColorStop(1, 'rgba(20,46,130,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - wd, y + 34);
      ctx.lineTo(cx + wd, y + 34);
      ctx.lineTo(cx + wd * 0.25, y + 36 + len);
      ctx.lineTo(cx - wd * 0.3, y + 34 + len * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Slab body
    const g = ctx.createLinearGradient(0, y - 8, 0, y + 52);
    g.addColorStop(0, '#2c4278');
    g.addColorStop(0.3, '#14244c');
    g.addColorStop(0.75, '#09122a');
    g.addColorStop(1, '#040712');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 3);
    ctx.lineTo(x + 10, y - 7);
    ctx.lineTo(x + w - 10, y - 7);
    ctx.lineTo(x + w + 18, y + 3);
    ctx.lineTo(x + w - 4, y + 25);
    ctx.lineTo(x + w - 74, y + 40);
    ctx.lineTo(x + 84, y + 50);
    ctx.lineTo(x + 26, y + 31);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(233,185,73,0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top surface
    const top = ctx.createLinearGradient(0, y - 6, 0, y + 4);
    top.addColorStop(0, '#52689d');
    top.addColorStop(1, '#1d2f5e');
    rr(ctx, x - 12, y - 6, w + 24, 9, 4);
    ctx.fillStyle = top;
    ctx.fill();
    const line = ctx.createLinearGradient(x, 0, x + w, 0);
    line.addColorStop(0, 'rgba(255,220,130,0.25)');
    line.addColorStop(0.15, 'rgba(255,224,138,0.95)');
    line.addColorStop(0.5, '#fff3c9');
    line.addColorStop(0.85, 'rgba(255,224,138,0.95)');
    line.addColorStop(1, 'rgba(255,220,130,0.25)');
    ctx.fillStyle = line;
    rr(ctx, x - 4, y - 5, w + 8, 3, 1.5);
    ctx.fill();

    // Front face runes
    for (let rx = x + 84; rx <= x + w - 84; rx += 54) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 2 + rx * 0.03);
      ctx.save();
      ctx.translate(rx, y + 22);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#6fd0ff';
      ctx.shadowColor = '#3aa8ff';
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(4.5, 0); ctx.lineTo(0, 7); ctx.lineTo(-4.5, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(233,185,73,0.55)';
      ctx.beginPath(); ctx.arc(rx + 27, y + 22, 2, 0, TAU); ctx.fill();
    }

    // Gold corner pieces
    for (const [cx, flip] of [[x - 12, 1], [x + w + 12, -1]]) {
      ctx.save();
      ctx.translate(cx, y + 4);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#efbf55';
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(16, -6); ctx.lineTo(8, 0); ctx.lineTo(12, 12); ctx.lineTo(0, 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(80,52,14,.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawMotes(ctx, time, warm = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const y = m.y + Math.sin(time * m.speed + m.phase) * m.drift - ((time * 9 * m.speed) % 70);
      const x = m.x + Math.cos(time * m.speed * 0.7 + m.phase) * 18;
      const a = 0.22 + 0.3 * (0.5 + 0.5 * Math.sin(time * 1.6 + m.phase));
      const color = warm ? (i % 3 === 0 ? '#ffd76a' : (i % 3 === 1 ? '#ff9a3c' : '#ff6b3a')) : m.color;
      ctx.fillStyle = hexA(color, a);
      ctx.beginPath(); ctx.arc(x, y, m.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- The Ember Forge: furnace hall, iron platforms, forge vents ----------

  drawForgeBackdrop(ctx, time) {
    // Warm furnace hall behind the stage.
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW.H);
    bg.addColorStop(0, '#080304');
    bg.addColorStop(0.45, '#1d0a07');
    bg.addColorStop(0.82, '#2a0f08');
    bg.addColorStop(1, '#050202');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);

    // Furnace glow from the lower center.
    const glow = ctx.createRadialGradient(640, 430, 40, 640, 430, 600);
    glow.addColorStop(0, 'rgba(255,120,36,0.34)');
    glow.addColorStop(0.45, 'rgba(170,60,20,0.16)');
    glow.addColorStop(1, 'rgba(40,10,4,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);

    // Distant stone wall blocks.
    ctx.save();
    ctx.fillStyle = 'rgba(12,5,4,0.72)';
    for (let row = 0; row < 4; row++) {
      const y = 70 + row * 74;
      const off = row % 2 ? 48 : 0;
      for (let x = -60 + off; x < VIEW.W; x += 128) {
        rr(ctx, x, y, 116, 62, 8);
        ctx.fill();
      }
    }
    ctx.restore();

    // The great furnace mouth in the center.
    ctx.save();
    const fx = 640, fy = 470;
    ctx.beginPath();
    ctx.moveTo(fx - 160, fy);
    ctx.lineTo(fx - 160, fy - 160);
    ctx.quadraticCurveTo(fx - 160, fy - 300, fx, fy - 300);
    ctx.quadraticCurveTo(fx + 160, fy - 300, fx + 160, fy - 160);
    ctx.lineTo(fx + 160, fy);
    ctx.closePath();
    const mouth = ctx.createLinearGradient(0, fy - 300, 0, fy);
    mouth.addColorStop(0, 'rgba(255,170,70,0.16)');
    mouth.addColorStop(0.55, 'rgba(255,110,36,0.42)');
    mouth.addColorStop(1, 'rgba(255,215,106,0.72)');
    ctx.fillStyle = mouth;
    ctx.fill();
    ctx.strokeStyle = '#2a1510';
    ctx.lineWidth = 20;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(233,185,73,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx - 152, fy - 6);
    ctx.lineTo(fx - 152, fy - 158);
    ctx.quadraticCurveTo(fx - 152, fy - 290, fx, fy - 290);
    ctx.quadraticCurveTo(fx + 152, fy - 290, fx + 152, fy - 158);
    ctx.lineTo(fx + 152, fy - 6);
    ctx.stroke();
    // Iron grate bars across the mouth.
    ctx.strokeStyle = 'rgba(14,6,4,0.8)';
    ctx.lineWidth = 9;
    for (const bx of [fx - 96, fx - 32, fx + 32, fx + 96]) {
      ctx.beginPath();
      ctx.moveTo(bx, fy);
      ctx.lineTo(bx, fy - 250);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(fx - 154, fy - 120);
    ctx.lineTo(fx + 154, fy - 120);
    ctx.stroke();
    ctx.restore();

    // Slow ember glow clouds.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const t = time * 0.35 + i * 2.1;
      const ex = 360 + i * 280 + Math.sin(t) * 30;
      const ey = 300 + Math.cos(t * 0.7) * 26;
      const eg = ctx.createRadialGradient(ex, ey, 4, ex, ey, 160);
      eg.addColorStop(0, 'rgba(255,130,50,0.10)');
      eg.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 160, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Hanging chains for the side catwalks.
    for (const cx of [270, 1010]) {
      for (const ox of [cx - 74, cx + 74]) {
        ctx.save();
        ctx.strokeStyle = '#3b2a22';
        ctx.lineWidth = 4;
        for (let y = 0; y < 376; y += 16) {
          ctx.beginPath();
          ctx.ellipse(ox, y + 8, 4.5, 8, 0, 0, TAU);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,170,80,0.2)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ox - 2, 0);
        ctx.lineTo(ox - 2, 374);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Dark side anvils on the far floor.
    for (const [ax, flip] of [[86, 1], [1194, -1]]) {
      ctx.save();
      ctx.translate(ax, 560);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#120907';
      ctx.beginPath();
      ctx.moveTo(-62, 0);
      ctx.lineTo(50, 0);
      ctx.lineTo(66, -12);
      ctx.lineTo(30, -12);
      ctx.lineTo(22, -24);
      ctx.lineTo(-40, -24);
      ctx.lineTo(-48, -12);
      ctx.lineTo(-70, -16);
      ctx.lineTo(-56, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c0d09';
      ctx.fillRect(-28, 0, 40, 42);
      ctx.fillRect(-44, 40, 72, 10);
      ctx.strokeStyle = 'rgba(255,150,70,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-40, -24);
      ctx.lineTo(22, -24);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawForgeStage(ctx, time, game) {
    const stage = STAGES.forge;
    // Hot air and floor glow under the slab.
    const glow = ctx.createRadialGradient(640, 590, 40, 640, 590, 500);
    glow.addColorStop(0, 'rgba(255,120,40,0.24)');
    glow.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(100, 380, 1080, 340);

    // Ember pool rings on the furnace floor.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,150,70,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(640, 596, 380, 42, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,106,0.13)';
    ctx.beginPath();
    ctx.ellipse(640, 596, 322, 30, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Side catwalks, then the low center anvil, then the main slab.
    this.drawForgeSoftPlatform(ctx, stage.soft[0], time, false);
    this.drawForgeSoftPlatform(ctx, stage.soft[1], time, false);
    this.drawForgeSoftPlatform(ctx, stage.soft[2], time, true);
    this.drawForgeMainPlatform(ctx, time);

    // Dormant vent grates sit on the main slab.
    const hz = game && game.hazard;
    for (let i = 0; i < stage.hazard.vents.length; i++) {
      const active = !!(hz && hz.phase !== 'rest' && hz.index === i);
      this.drawForgeVent(ctx, stage.hazard.vents[i], time, active);
    }

    this.drawMotes(ctx, time, true);
  }

  drawForgeSoftPlatform(ctx, p, time, center) {
    const { x, y, w } = p;
    ctx.save();
    // warm under-glow
    const ug = ctx.createLinearGradient(0, y + 8, 0, y + 44);
    ug.addColorStop(0, 'rgba(255,140,60,0.22)');
    ug.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = ug;
    ctx.fillRect(x + 12, y + 8, w - 24, 38);

    const g = ctx.createLinearGradient(0, y - 4, 0, y + 22);
    g.addColorStop(0, '#5a4036');
    g.addColorStop(0.35, '#33201a');
    g.addColorStop(1, '#120807');
    rr(ctx, x - 6, y - 3, w + 12, 22, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,4,4,0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hot top line
    const line = ctx.createLinearGradient(x, 0, x + w, 0);
    line.addColorStop(0, 'rgba(255,150,70,0.25)');
    line.addColorStop(0.5, center ? '#fff0c2' : '#ffd08a');
    line.addColorStop(1, 'rgba(255,150,70,0.25)');
    ctx.fillStyle = line;
    rr(ctx, x, y - 3, w, 3.5, 2);
    ctx.fill();

    // Rivets
    ctx.fillStyle = 'rgba(255,180,100,0.6)';
    for (let rx = x + 22; rx < x + w - 14; rx += 34) {
      ctx.beginPath();
      ctx.arc(rx, y + 10, 2, 0, TAU);
      ctx.fill();
    }

    if (center) {
      // Anvil horns on both ends of the low center plate.
      for (const [hx, flip] of [[x - 6, 1], [x + w + 6, -1]]) {
        ctx.save();
        ctx.translate(hx, y + 6);
        ctx.scale(flip, 1);
        ctx.fillStyle = '#3d2a22';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(18, -2);
        ctx.lineTo(8, 8);
        ctx.lineTo(0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Hanging iron rings under the side catwalks.
      for (const dx of [22, w - 22]) {
        ctx.strokeStyle = 'rgba(255,160,80,0.55)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x + dx, y + 24, 5, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawForgeMainPlatform(ctx, time) {
    const m = STAGES.forge.main;
    const x = m.x, y = m.y, w = m.w;
    ctx.save();

    // Glowing iron supports below
    ctx.shadowColor = '#ff8a3c';
    ctx.shadowBlur = 14;
    for (const [cx, len, wd] of [[x + 110, 56, 14], [x + 260, 82, 18], [x + 400, 82, 18], [x + 520, 48, 12]]) {
      const g = ctx.createLinearGradient(0, y + 36, 0, y + 36 + len);
      g.addColorStop(0, 'rgba(255,140,60,0.55)');
      g.addColorStop(1, 'rgba(90,30,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - wd, y + 34);
      ctx.lineTo(cx + wd, y + 34);
      ctx.lineTo(cx + wd * 0.25, y + 36 + len);
      ctx.lineTo(cx - wd * 0.3, y + 34 + len * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Slab body: dark iron-stone, warm
    const g = ctx.createLinearGradient(0, y - 8, 0, y + 52);
    g.addColorStop(0, '#5b3b2e');
    g.addColorStop(0.3, '#33201a');
    g.addColorStop(0.75, '#1a0c09');
    g.addColorStop(1, '#090403');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 3);
    ctx.lineTo(x + 10, y - 7);
    ctx.lineTo(x + w - 10, y - 7);
    ctx.lineTo(x + w + 18, y + 3);
    ctx.lineTo(x + w - 4, y + 25);
    ctx.lineTo(x + w - 70, y + 42);
    ctx.lineTo(x + 80, y + 50);
    ctx.lineTo(x + 24, y + 31);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,90,0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top surface
    const top = ctx.createLinearGradient(0, y - 6, 0, y + 4);
    top.addColorStop(0, '#8a5a3e');
    top.addColorStop(1, '#3a2017');
    rr(ctx, x - 12, y - 6, w + 24, 9, 4);
    ctx.fillStyle = top;
    ctx.fill();
    const line = ctx.createLinearGradient(x, 0, x + w, 0);
    line.addColorStop(0, 'rgba(255,170,80,0.25)');
    line.addColorStop(0.15, 'rgba(255,200,110,0.95)');
    line.addColorStop(0.5, '#fff3c9');
    line.addColorStop(0.85, 'rgba(255,200,110,0.95)');
    line.addColorStop(1, 'rgba(255,170,80,0.25)');
    ctx.fillStyle = line;
    rr(ctx, x - 4, y - 5, w + 8, 3, 1.5);
    ctx.fill();

    // Front face ember seams and rivets
    for (let rx = x + 76; rx <= x + w - 76; rx += 58) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 2 + rx * 0.03);
      ctx.save();
      ctx.translate(rx, y + 22);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff7a2a';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,190,120,0.55)';
      ctx.beginPath();
      ctx.arc(rx + 29, y + 22, 2, 0, TAU);
      ctx.fill();
    }

    // Gold-iron corner caps
    for (const [cx, flip] of [[x - 12, 1], [x + w + 12, -1]]) {
      ctx.save();
      ctx.translate(cx, y + 4);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#efbf55';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(16, -6);
      ctx.lineTo(8, 0);
      ctx.lineTo(12, 12);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,52,14,0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawForgeVent(ctx, vent, time, active) {
    const hot = active ? 0.85 : 0.32 + 0.1 * Math.sin(time * 2 + vent.x);
    ctx.save();
    ctx.translate(vent.x, vent.y + 2);
    ctx.fillStyle = '#120806';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 10, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd76a' : 'rgba(255,150,70,0.55)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    const ig = ctx.createRadialGradient(0, 0, 1, 0, 0, 24);
    ig.addColorStop(0, `rgba(255,225,150,${hot})`);
    ig.addColorStop(0.6, `rgba(255,120,40,${hot * 0.7})`);
    ig.addColorStop(1, 'rgba(80,20,5,0)');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 6.5, 0, 0, TAU);
    ctx.fill();
    // Iron bars over the vent.
    ctx.strokeStyle = 'rgba(20,10,8,0.85)';
    ctx.lineWidth = 3;
    for (const ox of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(ox, -5);
      ctx.lineTo(ox, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawForgeHazard(ctx, game, time) {
    const hz = game.hazard;
    if (!hz || hz.phase === 'rest') return;
    const def = game.stage.hazard;
    const vent = def.vents[hz.index];
    const x = vent.x, baseY = vent.y, hw = def.halfWidth, top = baseY - def.height;
    ctx.save();

    if (hz.phase === 'warn') {
      const k = clamp(1 - hz.timer / def.warn, 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(time * 16);
      // Clearly marked column preview, same width and height as the eruption.
      const cg = ctx.createLinearGradient(0, top, 0, baseY);
      cg.addColorStop(0, 'rgba(255,140,60,0)');
      cg.addColorStop(0.5, `rgba(255,140,60,${0.10 + 0.10 * pulse})`);
      cg.addColorStop(1, `rgba(255,180,80,${0.20 + 0.12 * pulse})`);
      ctx.fillStyle = cg;
      ctx.fillRect(x - hw, top, hw * 2, def.height);
      ctx.strokeStyle = `rgba(255,190,110,${0.5 + 0.3 * pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(x - hw, baseY);
      ctx.lineTo(x - hw, top);
      ctx.moveTo(x + hw, baseY);
      ctx.lineTo(x + hw, top);
      ctx.stroke();
      ctx.setLineDash([]);
      // Closing ring on the floor: it reaches vent width when the eruption starts.
      const r = lerp(52, hw + 8, k);
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ff8a3c';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(x, baseY + 2, r, r * 0.3, 0, 0, TAU);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Small rising embers
      for (let i = 0; i < 5; i++) {
        const p = (time * 1.6 + i * 0.23) % 1;
        const ex = x + Math.sin(i * 2.4 + time * 3) * hw * 0.7;
        const ey = baseY - 6 - p * (def.height * 0.6);
        ctx.fillStyle = `rgba(255,180,90,${(1 - p) * 0.8})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, TAU);
        ctx.fill();
      }
      // Clear label above the column.
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(255,215,140,${0.65 + 0.35 * pulse})`;
      ctx.fillText('VENT', x, top - 14);
    } else if (hz.phase === 'erupt') {
      const k = clamp(hz.timer / def.erupt, 0, 1);
      const grow = clamp((1 - k) / 0.16, 0, 1);
      const h = def.height * grow;
      ctx.globalCompositeOperation = 'lighter';
      // Base glow
      const bg = ctx.createRadialGradient(x, baseY, 4, x, baseY, 92);
      bg.addColorStop(0, 'rgba(255,220,150,0.55)');
      bg.addColorStop(0.5, 'rgba(255,130,50,0.22)');
      bg.addColorStop(1, 'rgba(255,100,30,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, baseY, 92, 0, TAU);
      ctx.fill();
      // Layered flame column with wavy edges
      const steps = 8;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const yy = baseY - h * t;
        const wid = hw * (1 - 0.28 * t) + Math.sin(time * 24 + t * 9) * hw * 0.28 * t;
        if (i === 0) ctx.moveTo(x - wid, yy); else ctx.lineTo(x - wid, yy);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const yy = baseY - h * t;
        const wid = hw * (1 - 0.28 * t) + Math.cos(time * 20 + t * 8) * hw * 0.28 * t;
        ctx.lineTo(x + wid, yy);
      }
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, baseY - h, 0, baseY);
      fg.addColorStop(0, 'rgba(255,120,40,0)');
      fg.addColorStop(0.25, 'rgba(255,150,50,0.5)');
      fg.addColorStop(0.65, 'rgba(255,205,100,0.78)');
      fg.addColorStop(1, 'rgba(255,245,210,0.95)');
      ctx.fillStyle = fg;
      ctx.fill();
      // White-hot inner core
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const yy = baseY - h * t;
        const wid = hw * 0.42 * (1 - 0.5 * t);
        if (i === 0) ctx.moveTo(x - wid, yy); else ctx.lineTo(x - wid, yy);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const yy = baseY - h * t;
        const wid = hw * 0.42 * (1 - 0.5 * t);
        ctx.lineTo(x + wid, yy);
      }
      ctx.closePath();
      const core = ctx.createLinearGradient(0, baseY - h, 0, baseY);
      core.addColorStop(0, 'rgba(255,240,190,0)');
      core.addColorStop(0.5, 'rgba(255,240,190,0.5)');
      core.addColorStop(1, 'rgba(255,255,240,0.9)');
      ctx.fillStyle = core;
      ctx.fill();
      // Sparks flying up
      for (let i = 0; i < 14; i++) {
        const t = (time * 2.1 + i * 0.137) % 1;
        const sx = x + Math.sin(i * 3.1 + time * 5) * hw * (0.35 + t * 0.9);
        const sy = baseY - 8 - t * (h + 46);
        ctx.fillStyle = `rgba(255,${190 - Math.round(t * 80)},110,${(1 - t) * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.6 - t * 1.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---------- entities ----------

  drawGuideWorld(ctx, game, time) {
    const g = game.guide;
    const step = GUIDE_STEPS[g.index].id;
    if (step === 'move') {
      const x = g.markerX;
      const bob = Math.sin(time * 3.4) * 5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(0, 550, 0, 452);
      beam.addColorStop(0, 'rgba(255,215,106,0.38)');
      beam.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(x - 18, 552); ctx.lineTo(x - 9, 452); ctx.lineTo(x + 9, 452); ctx.lineTo(x + 18, 552); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,224,138,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, 551, 24, 6.5, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,224,138,0.16)';
      ctx.beginPath(); ctx.ellipse(x, 551, 24, 6.5, 0, 0, TAU); ctx.fill();
      ctx.shadowColor = '#ffd76a';
      ctx.shadowBlur = 16;
      drawCrown(ctx, x, 492 + bob, 0.6);
      ctx.restore();
    } else if (step === 'jump') {
      const rings = [
        { x: 632, y: 470, done: g.jumped.ground, color: '#ffd76a' },
        { x: 632, y: 352, done: g.jumped.double, color: '#8fe6ff' }
      ];
      ctx.save();
      for (const r of rings) {
        ctx.strokeStyle = hexA(r.color, r.done ? 0.95 : 0.55);
        ctx.lineWidth = r.done ? 5 : 3;
        ctx.setLineDash(r.done ? [] : [10, 8]);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(r.x, r.y, 24, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        if (r.done) {
          ctx.fillStyle = hexA(r.color, 0.18);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  drawOrbs(ctx, game, time) {
    for (const orb of game.orbs) {
      const bob = Math.sin(time * 2.3 + orb.phase) * 5;
      const x = orb.x, y = orb.y + bob;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, y, 2, x, y, 44);
      g.addColorStop(0, 'rgba(140,220,255,0.55)');
      g.addColorStop(0.45, 'rgba(70,150,255,0.18)');
      g.addColorStop(1, 'rgba(40,90,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 44, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,106,0.85)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.arc(x, y, 21, time * 1.2, time * 1.2 + TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = '#49b7ff';
      ctx.shadowBlur = 16;
      const cg = ctx.createLinearGradient(0, -15, 0, 15);
      cg.addColorStop(0, '#f0fbff');
      cg.addColorStop(0.45, '#6ac8ff');
      cg.addColorStop(1, '#2059d8');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(0, -16); ctx.lineTo(10, -3); ctx.lineTo(0, 16); ctx.lineTo(-10, -3);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(-10, -3); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  drawProjectiles(ctx, game, time) {
    for (const p of game.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      g.addColorStop(0, 'rgba(190,238,255,0.8)');
      g.addColorStop(0.4, 'rgba(70,160,255,0.32)');
      g.addColorStop(1, 'rgba(40,90,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.rotate(p.rot);
      ctx.shadowColor = '#49b7ff';
      ctx.shadowBlur = 16;
      const cg = ctx.createLinearGradient(-16, 0, 16, 0);
      cg.addColorStop(0, '#e8f8ff');
      cg.addColorStop(0.5, '#68c6ff');
      cg.addColorStop(1, '#2253d8');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(19, 0); ctx.lineTo(5, -9); ctx.lineTo(-16, 0); ctx.lineTo(5, 9);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(-16, 0); ctx.moveTo(5, -9); ctx.lineTo(5, 9); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
      ctx.restore();
    }
  }

  drawGuideBolts(ctx, game, time) {
    for (const b of game.guideBolts) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      g.addColorStop(0, 'rgba(255,240,190,0.95)');
      g.addColorStop(0.45, 'rgba(255,200,90,0.4)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.rotate(b.spin);
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  drawFighter(ctx, f, game, time) {
    // Shadow
    const stage = game.stage;
    let shadowY = null;
    if (f.grounded) shadowY = f.y;
    else if (f.x > stage.main.x && f.x < stage.main.x + stage.main.w) shadowY = stage.main.y;
    else if (!f.grounded) {
      for (const p of stage.soft) {
        if (f.x > p.x && f.x < p.x + p.w && f.y < p.y) { shadowY = p.y; break; }
      }
    }
    if (shadowY !== null) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(f.x, shadowY + 3, f.grounded ? 26 : 17, 5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    let alpha = 1;
    if (f.invuln > 0 && f.state !== 'final') alpha = 0.62 + 0.38 * Math.abs(Math.sin(time * 22));
    if (f.state === 'hitstun') alpha = 1;
    ctx.globalAlpha = alpha;
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    drawFighterArt(ctx, f, time);
    ctx.restore();

    if (f.state === 'shield') this.drawShield(ctx, f, time);

    if (f.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(f.x, f.y - 48, 4, f.x, f.y - 48, 58);
      g.addColorStop(0, `rgba(255,255,255,${f.hitFlash * 0.55})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y - 48, 58, 0, TAU); ctx.fill();
      ctx.restore();
    }

    this.drawTags(ctx, f, game, time);
  }

  drawShield(ctx, f, time) {
    const hp = clamp(f.guardHP / 100, 0, 1);
    const pulse = 0.85 + 0.15 * Math.sin(time * 9);
    ctx.save();
    ctx.translate(f.x, f.y - 46);
    ctx.scale(f.facing, 1);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(4, 0, 8, 4, 0, 54);
    g.addColorStop(0, `rgba(150,220,255,${0.08 + 0.16 * hp})`);
    g.addColorStop(0.7, `rgba(255,215,106,${0.08 + 0.12 * hp})`);
    g.addColorStop(1, 'rgba(80,150,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 52 * pulse, -1.25, 1.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(190,235,255,${0.35 + 0.5 * hp})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 52 * pulse, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = `rgba(255,224,138,${0.3 + 0.5 * hp})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 43 * pulse, -1.05, 1.05); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.shadowColor = '#6fd0ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#c9efff';
    ctx.beginPath(); ctx.moveTo(32, -7); ctx.lineTo(39, 0); ctx.lineTo(32, 7); ctx.lineTo(25, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (hp < 0.32) {
      ctx.strokeStyle = 'rgba(255,180,120,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, -20); ctx.lineTo(39, -8); ctx.lineTo(30, 0); ctx.lineTo(41, 12);
      ctx.moveTo(45, -14); ctx.lineTo(36, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTags(ctx, f, game, time) {
    let label = f.index === 0 ? 'P1' : (f.controlType === 'cpu' ? 'CPU' : (f.controlType === 'human' ? 'P2' : 'SPIRIT'));
    const color = f.index === 0 ? '#ffd76a' : (f.controlType === 'human' ? '#9fe6ff' : '#c7d4f0');
    const ty = f.y - 124 - (f.id === 'crown' ? 4 : 0);
    ctx.save();
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = tw + 16;
    rr(ctx, f.x - pw / 2, ty - 10, pw, 20, 9);
    ctx.fillStyle = 'rgba(3,8,22,0.78)';
    ctx.fill();
    ctx.strokeStyle = hexA(color, 0.65);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, f.x, ty + 0.5);
    ctx.restore();

    if (f.glimmer >= MAX_GLIMMER && game.phase === 'playing') {
      const p = 0.5 + 0.5 * Math.sin(time * 6);
      const text = 'FINAL READY';
      ctx.save();
      ctx.font = '800 10px "Trebuchet MS", sans-serif';
      const w = ctx.measureText(text).width + 18;
      const yy = ty - 24;
      rr(ctx, f.x - w / 2, yy - 9, w, 18, 9);
      ctx.fillStyle = hexA('#ffd76a', 0.78 + p * 0.22);
      ctx.shadowColor = '#ffd76a';
      ctx.shadowBlur = 10 + p * 8;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a1205';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, f.x, yy + 0.5);
      // Pulsing ring at the feet
      ctx.strokeStyle = hexA('#ffe08a', 0.45 + p * 0.4);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(f.x, f.grounded ? f.y + 1 : f.y - 42, 34 + p * 6, 9 + p * 2, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFx(ctx, game) {
    for (const e of game.fx) {
      const k = clamp(e.life / e.max, 0, 1);
      if (e.type === 'ring') {
        const prog = 1 - k;
        const ease = 1 - Math.pow(1 - prog, 3);
        const r = Math.max(0.1, lerp(e.r0, e.r1, ease));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = Math.max(0.5, e.width * (0.4 + 0.6 * k));
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.stroke();
        ctx.restore();
      } else if (e.type === 'spark') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = k;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = e.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - e.vx * 0.03, e.y - e.vy * 0.03);
        ctx.stroke();
        ctx.restore();
      } else if (e.type === 'dot') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = k * 0.85;
        ctx.fillStyle = e.color;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, TAU); ctx.fill();
        ctx.restore();
      } else if (e.type === 'crystal') {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = k;
        ctx.fillStyle = e.color;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, -e.size * 1.4); ctx.lineTo(e.size * 0.7, 0); ctx.lineTo(0, e.size * 1.4); ctx.lineTo(-e.size * 0.7, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (e.type === 'pillar') {
        const prog = 1 - k;
        const w = e.width * (1 - prog * 0.55);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(0, e.y - 310, 0, e.y + 14);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.35, hexA(e.color, 0.28 * k));
        g.addColorStop(0.8, hexA('#ffffff', 0.55 * k));
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(e.x - w * 0.32, e.y - 310);
        ctx.lineTo(e.x + w * 0.32, e.y - 310);
        ctx.lineTo(e.x + w * 0.6, e.y + 14);
        ctx.lineTo(e.x - w * 0.6, e.y + 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (e.type === 'text') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 2.2);
        ctx.font = `800 ${e.size}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(3,6,16,0.86)';
        ctx.strokeText(e.text, e.x, e.y);
        ctx.fillStyle = e.color;
        ctx.fillText(e.text, e.x, e.y);
        ctx.restore();
      }
    }
  }

  drawHitboxes(ctx, game) {
    ctx.save();
    for (const f of game.fighters) {
      if (f.state === 'ko') continue;
      // Hurtbox in green
      ctx.strokeStyle = 'rgba(90,255,150,0.85)';
      ctx.fillStyle = 'rgba(90,255,150,0.1)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(f.x - 21, f.y - 85, 42, 82);
      ctx.strokeRect(f.x - 21, f.y - 85, 42, 82);
      // Active hitbox in red
      if (f.attack && !f.attackHit && ['attack', 'strong', 'special', 'final'].includes(f.state)) {
        const m = f.def[f.attack];
        const isProjectile = f.attack === 'special' && m.kind !== 'dash';
        const el = m.dur - f.stateTimer;
        if (!isProjectile && m.active && el >= m.active[0] && el <= m.active[1]) {
          ctx.fillStyle = 'rgba(255,70,70,0.28)';
          ctx.strokeStyle = 'rgba(255,90,90,0.95)';
          if (m.type === 'final') {
            ctx.beginPath(); ctx.arc(f.x, f.y - 45, m.radius, 0, TAU); ctx.fill(); ctx.stroke();
          } else {
            const hx = f.facing > 0 ? f.x + 4 : f.x - 4 - m.reach;
            ctx.fillRect(hx, f.y + m.hy - m.hh / 2, m.reach, m.hh);
            ctx.strokeRect(hx, f.y + m.hy - m.hh / 2, m.reach, m.hh);
          }
        }
      }
    }
    for (const p of game.projectiles) {
      ctx.fillStyle = 'rgba(255,140,70,0.25)';
      ctx.strokeStyle = 'rgba(255,160,80,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- HUD ----------

  drawHud(ctx, game, time) {
    this.drawPanel(ctx, game, game.player1, 18, time);
    this.drawPanel(ctx, game, game.player2, VIEW.W - 18 - 404, time);

    // Pause button (top center). Arena is live against another player, so it has no pause.
    if (game.mode !== 'arena') {
      const b = UI.pause;
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = 'rgba(5,11,28,0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(233,185,73,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(b.x + b.w / 2 - 8, b.y + 9, 5, 14);
      ctx.fillRect(b.x + b.w / 2 + 3, b.y + 9, 5, 14);
    }

    if (game.mode !== 'practice') {
      ctx.save();
      ctx.font = '600 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(235,242,255,0.62)';
      ctx.fillText(fmtTime(game.matchTime), 640, 57);
      ctx.restore();
    }
  }

  drawPanel(ctx, game, f, x, time) {
    const y = 14, w = 404, h = 86;
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(4,9,24,0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(233,185,73,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent line
    const accent = ctx.createLinearGradient(x + 10, 0, x + w - 10, 0);
    accent.addColorStop(0, hexA(f.def.color, 0.85));
    accent.addColorStop(1, hexA(f.def.color, 0.05));
    ctx.fillStyle = accent;
    rr(ctx, x + 12, y + 3, w - 24, 2.5, 1.5);
    ctx.fill();

    // Fighter icon
    drawHudIcon(ctx, x + 34, y + 45, f.id);

    // Name and realm
    const role = f.index === 0 ? 'P1' : (f.controlType === 'cpu' ? 'CPU' : (f.controlType === 'human' ? 'P2' : 'SPIRIT'));
    ctx.textBaseline = 'middle';
    const playerName = game.config.names && game.config.names[f.index === 0 ? 'p1' : 'p2'];
    const nameText = `${role} · ${playerName || f.def.short}`;
    let nameSize = 15;
    do { ctx.font = `800 ${nameSize}px "Trebuchet MS", sans-serif`; nameSize -= 1; } while (ctx.measureText(nameText).width > 152 && nameSize > 10);
    ctx.fillStyle = f.index === 0 ? '#ffe08a' : '#d9ecff';
    ctx.textAlign = 'left';
    ctx.fillText(nameText, x + 66, y + 24);

    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = hexA(f.def.color, 0.85);
    const realm = REALMS[f.def.realm];
    this.drawFactionIcon(ctx, f.def.realm, x + 232, y + 25, 22, 0.95);
    ctx.fillText((realm ? realm.name : f.def.realm).toUpperCase(), x + 248, y + 24.5);

    // Stocks (or practice note)
    if (game.mode === 'practice') {
      ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = 'rgba(190,215,245,0.7)';
      ctx.textAlign = 'right';
      ctx.fillText('NO RING-OUTS', x + w - 16, y + 24.5);
    } else {
      for (let i = 0; i < 3; i++) {
        const cx = x + w - 24 - i * 21;
        const alive = i < f.stocks;
        ctx.save();
        ctx.globalAlpha = alive ? 1 : 0.22;
        drawCrown(ctx, cx, y + 21, 0.52);
        ctx.restore();
      }
    }

    // Percent
    ctx.textAlign = 'left';
    ctx.font = '800 33px "Trebuchet MS", sans-serif';
    ctx.fillStyle = percentColor(f.percent);
    ctx.fillText(`${Math.round(f.percent)}%`, x + 64, y + 63);

    // Glimmer label and value
    const gx = x + 176, gy = y + 44, gw = w - 176 - 16;
    const full = f.glimmer >= MAX_GLIMMER;
    const pulse = 0.6 + 0.4 * Math.sin(time * 6);
    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#bfe9ff';
    ctx.textAlign = 'left';
    ctx.fillText('GLIMMER', gx, gy);
    ctx.textAlign = 'right';
    if (full) {
      ctx.fillStyle = hexA('#ffd76a', 0.7 + pulse * 0.3);
      const finalKey = f.index === 0 ? ` [${getBindings().final.map(keyLabel).join(' / ')}]` : '';
      ctx.fillText(`FINAL READY!${finalKey}`, gx + gw, gy);
    } else {
      ctx.fillStyle = 'rgba(225,238,255,0.8)';
      ctx.fillText(`${Math.round(f.glimmer)} / 100`, gx + gw, gy);
    }

    // Glimmer bar
    const bx = gx, by = y + 52, bw = gw, bh = 12;
    rr(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = 'rgba(12,24,54,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,170,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const frac = clamp(f.glimmer / MAX_GLIMMER, 0, 1);
    if (frac > 0.01) {
      ctx.save();
      rr(ctx, bx, by, bw, bh, 6);
      ctx.clip();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      if (full) {
        g.addColorStop(0, '#ffd76a');
        g.addColorStop(0.55, '#fff0b0');
        g.addColorStop(1, '#8fe6ff');
      } else {
        g.addColorStop(0, '#2f6fe0');
        g.addColorStop(0.6, '#4fb7ff');
        g.addColorStop(1, '#a8ecff');
      }
      ctx.fillStyle = g;
      if (full) { ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 12 + pulse * 8; }
      ctx.fillRect(bx, by, bw * frac, bh);
      ctx.restore();
    }
    // Ticks
    ctx.fillStyle = 'rgba(3,8,22,0.55)';
    for (const t of [0.25, 0.5, 0.75]) ctx.fillRect(bx + bw * t - 0.7, by + 1, 1.4, bh - 2);
    // Shine
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, bx + 2, by + 1.5, Math.max(0, bw * frac - 4), 3, 1.5);
    ctx.fill();
    ctx.restore();
  }

  drawGuideCard(ctx, game, time) {
    const g = game.guide;
    if (g.finished) return;
    const step = GUIDE_STEPS[g.index];
    const x = 330, top = 102, w = 620;
    // Replace {action} placeholders with the exact keys bound right now.
    const binds = getBindings();
    const stepText = step.text.replace(/\{(\w+)\}/g, (match, action) => (
      binds[action] ? binds[action].map(keyLabel).join(' / ') : match
    ));

    ctx.save();
    ctx.font = '500 16px "Trebuchet MS", sans-serif';
    const lines = wrapText(ctx, stepText, w - 48);
    const h = 72 + lines.length * 21 + 34;
    if (g.stepDone) {
      ctx.shadowColor = '#ffd76a';
      ctx.shadowBlur = 10 + g.flash * 20;
    }
    rr(ctx, x, top, w, h, 16);
    ctx.fillStyle = 'rgba(3,8,22,0.9)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = g.stepDone ? hexA('#ffd76a', 0.95) : 'rgba(233,185,73,0.55)';
    ctx.lineWidth = g.stepDone ? 2.2 : 1.6;
    ctx.stroke();

    // Corner accents
    ctx.strokeStyle = 'rgba(255,224,138,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + 16, top + 1); ctx.lineTo(x + 34, top + 1); ctx.moveTo(x + 1, top + 16); ctx.lineTo(x + 1, top + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 16, top + h - 1); ctx.lineTo(x + w - 34, top + h - 1); ctx.moveTo(x + w - 1, top + h - 16); ctx.lineTo(x + w - 1, top + h - 34); ctx.stroke();

    // Step label
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e9b949';
    ctx.fillText(`STEP ${g.index + 1} OF ${GUIDE_STEPS.length}  ·  LEARN BY PLAYING`, x + 22, top + 22);

    // Title
    ctx.font = '700 24px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#fff4da';
    ctx.fillText(step.title, x + 22, top + 47);

    // Key chips (top right) follow the player's current binds.
    const chipText = (step.actions || [])
      .map((action) => (binds[action] || []).map(keyLabel).join(' / '))
      .join('  /  ');
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    const cw = ctx.measureText(chipText).width + 22;
    const cx = x + w - 16 - cw, cy = top + 12;
    if (g.stepDone) {
      const label = 'NICE!';
      ctx.font = '800 13px "Trebuchet MS", sans-serif';
      const nw = ctx.measureText(label).width + 38;
      const nx = x + w - 16 - nw;
      rr(ctx, nx, cy, nw, 26, 13);
      ctx.fillStyle = '#ffd76a';
      ctx.fill();
      ctx.strokeStyle = '#fff6d8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // check mark
      ctx.strokeStyle = '#1a1205';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(nx + 11, cy + 13); ctx.lineTo(nx + 15.5, cy + 17.5); ctx.lineTo(nx + 23, cy + 9); ctx.stroke();
      ctx.fillStyle = '#1a1205';
      ctx.textAlign = 'left';
      ctx.fillText(label, nx + 29, cy + 13.5);
    } else {
      rr(ctx, cx, cy, cw, 26, 13);
      ctx.fillStyle = 'rgba(233,185,73,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(233,185,73,0.7)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffe6a8';
      ctx.textAlign = 'center';
      ctx.fillText(chipText, cx + cw / 2, cy + 13.5);
    }

    // Text
    ctx.textAlign = 'left';
    ctx.font = '500 16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e7eefc';
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + 22, top + 79 + i * 21);
    }

    // Keybind note: keys are bound by default and can be changed in Controls.
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fc4f2';
    ctx.fillText(GUIDE_KEY_NOTE, x + 22, top + 81 + lines.length * 21);

    // Step diamonds
    for (let i = 0; i < GUIDE_STEPS.length; i++) {
      const px = x + w - 20 - (GUIDE_STEPS.length - 1 - i) * 14;
      const py = top + h - 12;
      const done = i < g.index || (i === g.index && g.stepDone);
      const cur = i === g.index;
      ctx.fillStyle = done ? '#ffd76a' : (cur ? 'rgba(143,230,255,0.95)' : 'rgba(150,170,210,0.25)');
      ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 4); ctx.lineTo(px - 4, py); ctx.closePath(); ctx.fill();
    }
    // Keep text clear of the step diamonds: hide the last line overlap by placing diamonds in the corner only.
    ctx.restore();
  }

  drawPracticeBar(ctx, game, time) {
    const y = UI.practiceY, h = UI.practiceH;
    ctx.save();
    for (const b of UI.practiceButtons) {
      let label = 'Reset';
      let active = false;
      if (b.id === 'hitboxes') { label = `Hitboxes: ${game.config.showHitboxes ? 'On' : 'Off'}`; active = !!game.config.showHitboxes; }
      if (b.id === 'fighter') { const who = FIGHTERS[game.player1.id]; label = `Fighter: ${who ? who.shortName : game.player1.def.name}`; active = false; }
      rr(ctx, b.x, y, b.w, h, 10);
      ctx.fillStyle = active ? 'rgba(233,185,73,0.92)' : 'rgba(5,11,28,0.86)';
      ctx.fill();
      ctx.strokeStyle = active ? '#fff0b8' : 'rgba(233,185,73,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = active ? '#1a1205' : '#ffe6a8';
      ctx.fillText(label, b.x + b.w / 2, y + h / 2 + 0.5);
    }
    ctx.restore();
  }

  drawAnnounce(ctx, game, time) {
    const a = game.announcement;
    if (!a) return;
    const age = a.max - a.timer;
    const inK = clamp(age / 0.16, 0, 1);
    const outK = clamp(a.timer / 0.25, 0, 1);
    const alpha = Math.min(inK, outK);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(640, 318);
    const scale = 0.82 + 0.18 * (1 - Math.pow(1 - inK, 3));
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 52px Georgia, "Times New Roman", serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(3,6,16,0.9)';
    ctx.strokeText(a.text, 0, 0);
    ctx.shadowColor = a.color;
    ctx.shadowBlur = 24;
    ctx.fillStyle = a.color;
    ctx.fillText(a.text, 0, 0);
    ctx.shadowBlur = 0;
    if (a.sub) {
      ctx.font = '700 16px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#f1f6ff';
      ctx.fillText(a.sub, 0, 38);
    }
    ctx.restore();
  }
}
