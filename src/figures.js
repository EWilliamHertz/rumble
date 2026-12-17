// Figure art for GlimmerFall Rumble.
// Five Entities use sprite sheets rendered from the official MOBA 3D models:
//   emberwing <- courier.glb, vanguard <- vanguard.glb, seraph <- seraph.glb,
//   assassin <- umbri-thrall.glb, stalker <- void-stalker.glb.
// The other five use vector art drawn to match their GlimmerFall cards:
//   crown <- Solari Standard Bearer AWK_131, sprite <- Aether Sprite AWK_076,
//   prism <- Prism Courier AWK_086, stag <- Bramble Stag AWK_072,
//   granith <- Granite Behemoth AWK_053.
// Local coordinates: origin at the fighter's feet, facing right. The renderer flips X for facing.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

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

function poly(ctx, pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function diamond(ctx, x, y, hw, hh, fill, stroke) {
  poly(ctx, [x, y - hh, x + hw, y, x, y + hh, x - hw, y], fill, stroke, 1.2);
}

function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}

function rad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}

function softGlow(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function sunMark(ctx, x, y, r, color = '#e9b949', core = '#fff0c2') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.75);
    ctx.lineTo(r * 0.34, -r * 0.85);
    ctx.lineTo(-r * 0.34, -r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = rad(ctx, 0, 0, 1, r, [[0, core], [0.6, '#ffd76a'], [1, color]]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(107,72,22,.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(107,72,22,.75)';
  ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.08, r * 0.11, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.32, -r * 0.08, r * 0.11, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------- sprite-backed figures (MOBA 3D models) ----------

// Layout: 7 columns x 2 rows of 192 px cells. Frames 0-3 idle, 4-9 run, 10-13 attack.
const SPRITE_CONFIG = {
  emberwing: { half: 1.55, height: 98 },
  vanguard: { half: 1.35, height: 98 },
  seraph: { half: 1.4, height: 98 },
  assassin: { half: 1.55, height: 96 },
  stalker: { half: 1.85, height: 74 }
};
const SPRITE_IDS = new Set(Object.keys(SPRITE_CONFIG));
const spriteImages = {};
const portraitImages = {};
if (typeof Image !== 'undefined') {
  for (const id of SPRITE_IDS) {
    const s = new Image();
    s.src = `./assets/sprites/${id}.webp`;
    spriteImages[id] = s;
    const p = new Image();
    p.src = `./assets/portraits/${id}.webp`;
    portraitImages[id] = p;
  }
}

const ARC_COLORS = {
  crown: '#ffd76a',
  seraph: '#8fe6ff',
  emberwing: '#ffb35c',
  vanguard: '#ffd76a',
  sprite: '#8fe9ff',
  prism: '#9ad8ff',
  assassin: '#b98aff',
  stalker: '#a486ff',
  stag: '#7ff0c8',
  granith: '#ffd76a'
};

function spriteFrame(f) {
  const st = f.state || 'idle';
  const def = f.def || {};
  if (st === 'attack' || st === 'strong' || st === 'special' || st === 'final') {
    const m = f.attack ? def[f.attack] : null;
    if (m) {
      const el = clamp(m.dur - (f.stateTimer || 0), 0, m.dur);
      return 10 + Math.min(3, Math.floor((el / m.dur) * 3.999));
    }
    return 10;
  }
  if (st === 'hitstun' || st === 'shieldbreak') return Math.floor(((f.anim || 0) * 14) % 4);
  if (st === 'shield' || st === 'dodge') return 0;
  if (f.grounded === false) return (f.vy || 0) < 0 ? 7 : 8;
  if (Math.abs(f.vx || 0) > 35) return 4 + (Math.floor((f.anim || 0) * 11) % 6);
  return Math.floor((f.anim || 0) * 3.2) % 4;
}

function drawSpriteFigure(ctx, id, f) {
  const cfg = SPRITE_CONFIG[id];
  const img = spriteImages[id];
  const frame = spriteFrame(f);
  const sx = (frame % 7) * 192;
  const sy = Math.floor(frame / 7) * 192;
  const charPx = (1.95 / (2 * cfg.half)) * 192;
  const feetRow = ((1.05 + cfg.half) / (2 * cfg.half)) * 192;
  const s = cfg.height / charPx;
  const size = 192 * s;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, 192, 192, -96 * s, -feetRow * s, size, size);
    ctx.restore();
    return;
  }
  // Loading fallback: a soft silhouette so the fighter is visible on the first frame.
  ctx.save();
  ctx.fillStyle = id === 'stalker' ? '#241d33' : '#b8c9e8';
  ctx.beginPath();
  if (id === 'stalker') {
    ctx.ellipse(0, -40, 38, 20, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath(); ctx.arc(34, -52, 12, 0, TAU); ctx.fill();
  } else {
    ctx.ellipse(0, -46, 16, 30, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, -78, 11, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- shared pose ----------

function getPose(f) {
  const def = f.def || {};
  const st = f.state || 'idle';
  const grounded = f.grounded !== false;
  const moving = grounded && Math.abs(f.vx || 0) > 35;
  const air = !grounded;
  const anim = f.anim || 0;
  const m = f.attack && def[f.attack] ? def[f.attack] : null;
  const el = m ? clamp(m.dur - (f.stateTimer || 0), 0, m.dur) : 0;
  const ap = m ? clamp(el / m.dur, 0, 1) : 0;
  let atk = -1;
  if (m && m.active) {
    const t0 = m.active[0] - 0.06;
    const t1 = m.active[1] + 0.12;
    if (el >= t0 && el <= t1) atk = clamp((el - t0) / (t1 - t0), 0, 1);
  }
  return {
    def, st, grounded, moving, air, anim, m, el, ap, atk,
    run: anim * 11.5,
    hurt: st === 'hitstun' || st === 'shieldbreak',
    guarding: st === 'shield',
    dodging: st === 'dodge',
    final: st === 'final',
    attacking: m !== null && st !== 'idle'
  };
}

function drawAttackArc(ctx, f, p) {
  if (!p.m || p.atk < 0 || p.m.type === 'final') return;
  const color = ARC_COLORS[f.id] || '#ffd76a';
  const big = p.m.type === 'strong';
  const radius = big ? 88 : 70;
  const center = lerp(-1.25, 0.35, p.atk);
  const span = big ? 1.12 : 0.92;
  const width = big ? 16 : 10;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const cy = -56;
  const stroke = (r, w, col, a) => {
    ctx.beginPath();
    ctx.arc(0, cy, r, center - span, center + span);
    ctx.strokeStyle = col;
    ctx.globalAlpha = a;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  stroke(radius, width, color, 0.55 * (1 - p.atk * 0.3));
  stroke(radius, width * 0.42, '#ffffff', 0.75 * (1 - p.atk * 0.4));
  if (big) stroke(radius * 0.64, 5, '#ffffff', 0.55 * (1 - p.atk * 0.4));
  ctx.restore();
}

// ---------- Crown Bearer: Solari Standard Bearer (AWK_131) ----------

function drawCrownBearer(ctx, f, p) {
  const t = p.anim;
  const bob = p.grounded ? Math.sin(t * 3.1) * 1.4 : 0;
  const swing = p.moving ? Math.sin(p.run) : 0;
  const lean = p.hurt ? -0.24 : p.air ? (f.vy < 0 ? 0.1 : -0.08) : p.moving ? 0.07 : 0;

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(lean + (p.dodging ? 0.12 : 0));

  // Flowing white cloak with gold edge (card: white and gold cape).
  const flutter = Math.sin(t * 3.4) * 3 + (p.moving ? 4 : 0);
  ctx.beginPath();
  ctx.moveTo(-6, -69);
  ctx.quadraticCurveTo(-28, -62, -34 - flutter * 0.5, -18);
  ctx.quadraticCurveTo(-22, -24, -13, -10);
  ctx.quadraticCurveTo(-2, -32, 5, -66);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -34, -60, 6, -20, [[0, '#fffdf4'], [0.55, '#f0e4c6'], [1, '#c9b48a']]);
  ctx.fill();
  ctx.strokeStyle = '#e9b949';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Back leg
  for (const [lx, phase, shade, back] of [[-5, swing, '#b9a57c', true], [5, -swing, '#e8d7b2', false]]) {
    ctx.save();
    ctx.translate(lx, -39);
    ctx.rotate(p.moving ? Math.sin(p.run + (back ? Math.PI : 0)) * 0.4 : (p.air ? (back ? -0.25 : 0.25) : 0));
    rr(ctx, -3.6, 0, 7.2, 22, 3);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = 'rgba(107,72,22,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Gold boot
    rr(ctx, -4.4, 19, 11, 12, 3.5);
    ctx.fillStyle = lin(ctx, 0, 19, 0, 31, [[0, '#ffd76a'], [0.5, '#e9b949'], [1, '#9a651d']]);
    ctx.fill();
    ctx.strokeStyle = '#6b4816';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // White tabard with gold trim
  ctx.beginPath();
  ctx.moveTo(-11, -67);
  ctx.lineTo(11, -67);
  ctx.lineTo(15, -32);
  ctx.lineTo(-14, -32);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -12, -66, 12, -32, [[0, '#fffaf0'], [0.55, '#f4e8cc'], [1, '#d8c49a']]);
  ctx.fill();
  ctx.strokeStyle = '#e9b949';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Gold center panel
  poly(ctx, [0, -66, 5, -60, 5, -36, 0, -32, -5, -36, -5, -60], '#e9b949', '#8a5f1e', 1);

  // Gold breastplate and belt
  rr(ctx, -10, -64, 20, 17, 5);
  ctx.fillStyle = lin(ctx, 0, -64, 0, -47, [[0, '#fff0c2'], [0.45, '#f0bd4c'], [1, '#b8791f']]);
  ctx.fill();
  ctx.strokeStyle = '#6b4816';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#6b4816';
  ctx.fillRect(-12, -40, 24, 4);
  diamond(ctx, 0, -38, 3.4, 4.2, '#8fe6ff', '#1d62c8');

  // Small sun crest on the chest
  sunMark(ctx, 0, -55, 3.6, '#b8791f', '#fff6dc');

  // Head
  ctx.beginPath();
  ctx.arc(2, -79, 10, 0, TAU);
  ctx.fillStyle = lin(ctx, -4, -88, 8, -70, [[0, '#fbe3c8'], [1, '#e2b98f']]);
  ctx.fill();
  ctx.fillStyle = '#4a3320';
  ctx.beginPath();
  ctx.arc(0, -82, 10.4, Math.PI * 0.95, Math.PI * 2.02);
  ctx.quadraticCurveTo(10, -86, 4, -87);
  ctx.quadraticCurveTo(-7, -86, -6, -73);
  ctx.closePath();
  ctx.fill();
  // Eye
  ctx.fillStyle = '#2a1b12';
  ctx.beginPath();
  ctx.arc(8, -78.5, 1.2, 0, TAU);
  ctx.fill();

  // Gold crown with sun points and a blue crystal (card crown + GlimmerFall emblem)
  ctx.save();
  ctx.translate(2, -88);
  ctx.fillStyle = lin(ctx, 0, -14, 0, 2, [[0, '#fff0b0'], [0.45, '#f0bd4c'], [1, '#9a651d']]);
  ctx.beginPath();
  ctx.moveTo(-10, 2);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-6, -3);
  ctx.lineTo(-3, -14);
  ctx.lineTo(1, -5);
  ctx.lineTo(5, -15);
  ctx.lineTo(8, -4);
  ctx.lineTo(12, -9);
  ctx.lineTo(11, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4816';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  rr(ctx, -10, -1, 21, 4.5, 2);
  ctx.fillStyle = '#b8791f';
  ctx.fill();
  diamond(ctx, 0.5, 0.5, 2.6, 3.6, '#8fe6ff', '#1d62c8');
  ctx.restore();

  // Banner hand position and swing
  let ba = -0.06 + Math.sin(t * 1.6) * 0.035;
  if (p.moving) ba = -0.26 + Math.sin(p.run) * 0.04;
  if (p.air) ba = (f.vy || 0) < 0 ? -0.2 : 0.12;
  if (p.guarding) ba = 0.14;
  if (p.hurt) ba = 0.55;
  if (p.m) {
    const e = ease(p.ap);
    if (p.st === 'attack') ba = lerp(-0.9, 0.55, e);
    else if (p.st === 'strong') ba = lerp(-1.28, 0.86, e);
    else if (p.st === 'special') ba = lerp(-0.55, 0.3, e);
    else if (p.st === 'final') ba = lerp(-0.35, 0.04, e) + Math.sin(t * 18) * 0.02;
    else if (p.st === 'dodge') ba = 0.35;
  }

  // Arm to the banner hand
  ctx.strokeStyle = '#f0bd4c';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -62);
  ctx.lineTo(17, -55);
  ctx.stroke();
  ctx.strokeStyle = '#fff0c2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, -63);
  ctx.lineTo(17, -56);
  ctx.stroke();

  // Banner pole and cloth, swung around the hand
  ctx.save();
  ctx.translate(17, -55);
  ctx.rotate(ba);
  if (p.final) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rad(ctx, 14, -85, 6, 70, [[0, 'rgba(255,224,138,.55)'], [1, 'rgba(255,190,60,0)']]);
    ctx.beginPath();
    ctx.arc(14, -85, 70, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // Pole
  ctx.strokeStyle = '#9a651d';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(0, -109);
  ctx.stroke();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-0.9, 22);
  ctx.lineTo(-0.9, -106);
  ctx.stroke();
  // Finial: sun disc and blue crystal
  diamond(ctx, 0, -114, 4, 7, '#8fe6ff', '#1d62c8');
  // Banner cloth with swallowtail and gentle wave
  const wv = Math.sin(t * 3.2) * 2.2;
  const wv2 = Math.sin(t * 3.2 + 1.3) * 2.4;
  ctx.beginPath();
  ctx.moveTo(1, -104);
  ctx.quadraticCurveTo(20, -106, 38 + wv, -101);
  ctx.lineTo(32 + wv, -83);
  ctx.lineTo(37 + wv2, -61);
  ctx.quadraticCurveTo(18, -66, 1, -62);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -104, 38, -62, [[0, '#fffdf4'], [0.55, '#fff0c2'], [1, '#e9c97a']]);
  ctx.fill();
  ctx.strokeStyle = '#e9b949';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Inner gold line
  ctx.strokeStyle = 'rgba(185,121,31,.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, -99);
  ctx.quadraticCurveTo(19, -100, 33 + wv, -96);
  ctx.stroke();
  // Sun emblem on the banner
  sunMark(ctx, 17, -82, 8, '#b8791f', '#fff6dc');
  // Ribbon tails
  ctx.strokeStyle = '#e9b949';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, -61);
  ctx.quadraticCurveTo(24 + wv, -50, 20 + wv2, -42);
  ctx.stroke();
  // Hand over the pole
  ctx.fillStyle = '#fbe3c8';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Shoulder guard on the front arm
  ctx.fillStyle = lin(ctx, 6, -68, 16, -56, [[0, '#fff0c2'], [1, '#b8791f']]);
  ctx.beginPath();
  ctx.ellipse(8, -63, 6, 5, -0.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#6b4816';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

// ---------- Aether Sprite: AWK_076 (glowing cyan fairy with big wings) ----------

function drawFairyWing(ctx, angle, len, width, alpha) {
  ctx.save();
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(225,252,255,${0.9 * alpha})`);
  g.addColorStop(0.45, `rgba(130,228,255,${0.62 * alpha})`);
  g.addColorStop(1, `rgba(63,169,255,${0.08 * alpha})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -width, len, 0);
  ctx.quadraticCurveTo(len * 0.45, width, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `rgba(235,253,255,${0.7 * alpha})`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.4 * alpha})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.lineTo(len * 0.82, 0);
  ctx.moveTo(len * 0.35, 0);
  ctx.lineTo(len * 0.62, -width * 0.45);
  ctx.moveTo(len * 0.35, 0);
  ctx.lineTo(len * 0.62, width * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawAetherSprite(ctx, f, p) {
  const t = p.anim;
  const bob = Math.sin(t * 2.7) * 4;
  const flap = Math.sin(t * 10) * 0.24 + (p.moving ? Math.sin(p.run) * 0.18 : 0);
  const lean = p.hurt ? -0.3 : p.moving ? 0.16 : p.m ? 0.16 : 0.02;
  const s = 1.08;

  ctx.save();
  ctx.translate(0, bob);
  ctx.scale(s, s);
  ctx.rotate(lean);

  softGlow(ctx, 0, -46, 46, '109,230,255', 0.28);

  // Big translucent fairy wings, four blades behind the body.
  ctx.save();
  ctx.translate(-3, -47);
  drawFairyWing(ctx, -2.62 + flap * 0.6, 36, 12, 0.9);
  drawFairyWing(ctx, -2.18 + flap, 42, 14, 1);
  drawFairyWing(ctx, -1.72 + flap * 0.7, 30, 10, 0.75);
  drawFairyWing(ctx, 2.5 - flap * 0.5, 26, 9, 0.7);
  ctx.restore();

  // Trailing sparkles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const a = t * 1.8 + i * 1.37;
    const sx = -8 - ((i * 7 + (t * 14 + i * 6) % 22));
    const sy = -36 + Math.sin(a) * 13 + i * 3;
    const al = 0.35 + 0.35 * Math.sin(t * 4 + i);
    ctx.fillStyle = `rgba(180,245,255,${al})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6 + (i % 2) * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Lower wisp body
  ctx.beginPath();
  ctx.moveTo(-4, -38);
  ctx.quadraticCurveTo(-9, -22, -3, -8);
  ctx.quadraticCurveTo(1, -16, 3, -8);
  ctx.quadraticCurveTo(9, -24, 4, -38);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -40, 0, -6, [[0, 'rgba(215,250,255,.95)'], [0.6, 'rgba(110,228,255,.75)'], [1, 'rgba(63,169,255,0)']]);
  ctx.fill();

  // Small torso and arms
  ctx.fillStyle = lin(ctx, 0, -54, 0, -36, [[0, '#f0fdff'], [0.6, '#9fe9ff'], [1, '#3fa9ff']]);
  ctx.beginPath();
  ctx.ellipse(0, -45, 8, 11, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#c8f6ff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -48);
  ctx.quadraticCurveTo(13, -51, 16, -48);
  ctx.stroke();

  // Head with bright eyes and a small smile
  ctx.beginPath();
  ctx.arc(4, -62, 12.5, 0, TAU);
  ctx.fillStyle = rad(ctx, 6, -65, 2, 15, [[0, '#ffffff'], [0.5, '#d4f8ff'], [1, '#7fe2ff']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(63,169,255,.6)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top tufts / antennae
  ctx.strokeStyle = '#bfefff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1, -73);
  ctx.quadraticCurveTo(-8, -82, -10, -78);
  ctx.moveTo(4, -74);
  ctx.quadraticCurveTo(6, -85, 10, -83);
  ctx.stroke();
  ctx.fillStyle = '#e6fcff';
  ctx.beginPath(); ctx.arc(-10, -78, 2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -83, 2, 0, TAU); ctx.fill();

  // Eyes (card: big bright eyes)
  for (const ex of [1.5, 8.5]) {
    ctx.fillStyle = '#134a9c';
    ctx.beginPath();
    ctx.ellipse(ex, -62, 2.3, 3.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 0.7, -63.4, 0.9, 0, TAU);
    ctx.fill();
  }
  // Cheeks and smile
  ctx.fillStyle = 'rgba(255,170,210,.55)';
  ctx.beginPath(); ctx.arc(-1.5, -57, 1.7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(10.5, -57, 1.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d62c8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(3.5, -56);
  ctx.quadraticCurveTo(5.5, -54.5, 7.5, -56);
  ctx.stroke();

  // Front hand flare during attacks and Final Glimmer
  if (p.m || p.final) {
    const flare = p.final ? 1 : Math.min(1, p.ap * 1.6);
    softGlow(ctx, 19, -47, 16 + flare * 16, '143,233,255', 0.55);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(19, -47, 3 + flare * 3.5, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

// ---------- Prism Courier: AWK_086 (crystal blue bird carrying a gold parcel) ----------

function drawCrystalWing(ctx, angle, len, alpha, accent) {
  ctx.save();
  ctx.rotate(angle);
  const blades = [
    [0, 0, len, -5, len * 0.55, -14, 6],
    [0, 2, len * 0.82, 4, len * 0.5, -6, 4],
    [0, 5, len * 0.6, 11, len * 0.34, 2, 2]
  ];
  for (let i = 0; i < blades.length; i++) {
    const [x0, y0, x1, y1, xm, ym, wd] = blades[i];
    const g = ctx.createLinearGradient(0, 0, x1, 0);
    g.addColorStop(0, `rgba(225,250,255,${0.92 * alpha})`);
    g.addColorStop(0.45, i === 1 && accent ? `rgba(255,157,226,${0.62 * alpha})` : `rgba(109,230,255,${0.68 * alpha})`);
    g.addColorStop(1, `rgba(47,111,224,${0.18 * alpha})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(xm, ym - wd);
    ctx.lineTo(x1, y1);
    ctx.lineTo(xm * 0.7, ym + wd * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(235,253,255,${0.62 * alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.42 * alpha})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(x1 * 0.9, y1 * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPrismCourier(ctx, f, p) {
  const t = p.anim;
  const bob = Math.sin(t * 2.8) * 3.6;
  const flap = Math.sin(t * 9.5) * 0.3 + (p.moving ? Math.sin(p.run) * 0.16 : 0);
  const lean = p.hurt ? -0.24 : p.m ? 0.14 : p.moving ? 0.13 : 0.02;

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(lean);

  softGlow(ctx, 0, -50, 40, '109,230,255', 0.18);

  // Long faceted crystal tail feathers behind
  for (let i = 0; i < 3; i++) {
    const a = 2.72 + i * 0.2 + Math.sin(t * 2.6 + i) * 0.05;
    ctx.save();
    ctx.translate(-14, -46);
    ctx.rotate(a);
    const len = 32 - i * 5;
    ctx.fillStyle = lin(ctx, 0, 0, len, 0, [[0, '#bfe9ff'], [0.55, i === 1 ? '#ff9de2' : '#6de6ff'], [1, 'rgba(63,169,255,.15)']]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, -4);
    ctx.lineTo(len * 0.72, 2);
    ctx.lineTo(len, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,253,255,.65)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  // Far wing (behind body)
  ctx.save();
  ctx.translate(-2, -56);
  drawCrystalWing(ctx, -2.42 + flap * 0.7, 48, 0.88, true);
  drawCrystalWing(ctx, -2.95 + flap * 0.55, 38, 0.72, false);
  ctx.restore();

  // Body: faceted crystal bird
  ctx.beginPath();
  ctx.ellipse(0, -46, 19, 13.5, -0.12, 0, TAU);
  ctx.fillStyle = lin(ctx, -18, -56, 18, -34, [[0, '#e6faff'], [0.4, '#7fdcff'], [0.8, '#3fa9ff'], [1, '#1d62c8']]);
  ctx.fill();
  ctx.strokeStyle = '#d6f5ff';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Facets
  ctx.strokeStyle = 'rgba(235,253,255,.6)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-12, -52);
  ctx.lineTo(2, -46);
  ctx.lineTo(13, -50);
  ctx.moveTo(2, -46);
  ctx.lineTo(-2, -35);
  ctx.moveTo(2, -46);
  ctx.lineTo(10, -38);
  ctx.stroke();

  // Neck and head
  poly(ctx, [8, -52, 18, -68, 25, -62, 15, -44], lin(ctx, 8, -66, 20, -46, [[0, '#bfe9ff'], [1, '#3fa9ff']]), 'rgba(235,253,255,.65)', 1);
  ctx.beginPath();
  ctx.arc(22, -68, 9.5, 0, TAU);
  ctx.fillStyle = rad(ctx, 25, -71, 2, 12, [[0, '#f0fbff'], [0.55, '#8fe4ff'], [1, '#2f8fe0']]);
  ctx.fill();
  ctx.strokeStyle = '#d6f5ff';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Beak: sharp gold crystal beak pointing right
  poly(ctx, [29, -70, 41, -66, 30, -62], lin(ctx, 29, -68, 41, -66, [[0, '#ffe08a'], [1, '#c9922e']]), '#6b4816', 1.1);
  // Eye
  ctx.fillStyle = '#0c2a5e';
  ctx.beginPath();
  ctx.arc(26.5, -70.5, 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(27.2, -71.3, 0.7, 0, TAU);
  ctx.fill();
  // Crystal crest feathers on the head
  for (const [a, len] of [[-2.4, 14], [-2.05, 17], [-1.75, 12]]) {
    ctx.save();
    ctx.translate(19, -76);
    ctx.rotate(a + flap * 0.15);
    ctx.fillStyle = lin(ctx, 0, 0, len, 0, [[0, '#e6faff'], [1, 'rgba(109,230,255,.25)']]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, -2.5);
    ctx.lineTo(len, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Gold parcel on the back, with straps and a blue gem
  ctx.save();
  ctx.translate(-4, -67);
  ctx.rotate(-0.08 + Math.sin(t * 3) * 0.03);
  const hw = 11;
  // cube top face
  poly(ctx, [-hw, -4, -hw + 5, -10, hw + 5, -10, hw, -4], '#ffe08a', '#7a5518', 1.2);
  // left face
  poly(ctx, [-hw, -4, hw, -4, hw, 12, -hw, 12], lin(ctx, 0, -4, 0, 12, [[0, '#e9b949'], [1, '#b8791f']]), '#7a5518', 1.2);
  // right side face
  poly(ctx, [hw, -4, hw + 5, -10, hw + 5, 6, hw, 12], '#9a651d', '#7a5518', 1.1);
  // Straps
  ctx.strokeStyle = '#8a4a2e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(-3, 12);
  ctx.moveTo(-hw, 4);
  ctx.lineTo(hw, 4);
  ctx.stroke();
  diamond(ctx, 4, 4, 3, 3.8, '#8fe6ff', '#1d62c8');
  ctx.restore();

  // Near wing (in front of body)
  ctx.save();
  ctx.translate(2, -54);
  drawCrystalWing(ctx, -2.1 + flap, 44, 0.95, false);
  drawCrystalWing(ctx, -1.72 + flap * 0.8, 30, 0.8, true);
  ctx.restore();

  // Small tucked talons
  ctx.strokeStyle = '#e9b949';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -34);
  ctx.lineTo(4, -27);
  ctx.lineTo(8, -26);
  ctx.moveTo(-4, -35);
  ctx.lineTo(-3, -28);
  ctx.lineTo(1, -27);
  ctx.stroke();

  ctx.restore();
}

// ---------- Bramble Stag: AWK_072 (branch stag with huge antlers and teal glow) ----------

function drawStagLeg(ctx, hx, hy, ang, back) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  ctx.strokeStyle = back ? '#2a1c16' : '#4a3427';
  ctx.lineWidth = back ? 4.6 : 5.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(2, 16);
  ctx.lineTo(-1, 33);
  ctx.stroke();
  ctx.strokeStyle = back ? 'rgba(150,110,80,.22)' : 'rgba(170,130,90,.36)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1, 2);
  ctx.lineTo(1, 15);
  ctx.stroke();
  // Hoof
  rr(ctx, -3.5, 31, 8.5, 6, 2);
  ctx.fillStyle = '#1c1512';
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx, x, y, ang, len, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBrambleStag(ctx, f, p) {
  const t = p.anim;
  const runA = p.moving ? Math.sin(p.run) : 0;
  const bob = p.moving ? Math.abs(Math.sin(p.run)) * 2 : Math.sin(t * 2.4) * 1.3;
  const charge = p.m ? ease(p.ap) : 0;
  const lean = p.hurt ? -0.16 : p.air ? (f.vy < 0 ? 0.1 : -0.12) : p.m ? 0.08 * charge : 0;

  ctx.save();
  ctx.translate(0, -bob * 0.4);
  ctx.rotate(lean);

  // Teal aura and wind ribbon behind the stag (card glow).
  softGlow(ctx, -2, -56, 46, '73,231,255', 0.2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(110,240,225,.42)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const off = Math.sin(t * 2.2 + i * 1.6) * 5;
    ctx.beginPath();
    ctx.moveTo(-10, -30 - i * 12);
    ctx.bezierCurveTo(-28, -24 + off, -36, -46 - i * 10, -22, -58 - i * 8);
    ctx.stroke();
  }
  ctx.restore();

  // Back legs
  const backSwing = p.air ? -0.45 : runA * 0.55;
  drawStagLeg(ctx, -18, -38, backSwing, true);
  drawStagLeg(ctx, 8, -38, -backSwing - (p.air ? -0.2 : 0), true);

  // Tail
  ctx.strokeStyle = '#3b2a22';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -48);
  ctx.quadraticCurveTo(-34, -54 + Math.sin(t * 4) * 3, -33, -44 + Math.sin(t * 4) * 2);
  ctx.stroke();
  drawLeaf(ctx, -33, -44, 1.4, 7, '#ffd76a', 0.85);

  // Bark torso
  ctx.beginPath();
  ctx.ellipse(-4, -47, 27, 15, -0.06, 0, TAU);
  ctx.fillStyle = lin(ctx, -28, -58, 24, -36, [[0, '#2c1e18'], [0.45, '#4a3427'], [0.8, '#5d4433'], [1, '#2a1c16']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,10,8,.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Bark lines
  ctx.strokeStyle = 'rgba(160,120,80,.38)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-22, -50);
  ctx.quadraticCurveTo(-8, -56, 8, -52);
  ctx.moveTo(-18, -42);
  ctx.quadraticCurveTo(-4, -46, 12, -42);
  ctx.stroke();
  // Mossy/leafy saddle along the back
  for (const [lx, ly, a, col] of [[-16, -59, -2.4, '#ffd76a'], [-6, -61, -2.1, '#e9b949'], [5, -59, -1.7, '#ffd76a'], [14, -55, -1.2, '#d6a73c']]) {
    drawLeaf(ctx, lx, ly, a, 8, col, 0.95);
  }

  // Front legs (in front of body)
  drawStagLeg(ctx, -10, -38, -backSwing + (p.air ? 0.3 : 0), false);
  drawStagLeg(ctx, 15, -38, backSwing + (p.air ? 0.6 : 0), false);

  // Neck, head and antlers, lunging forward on attacks.
  ctx.save();
  ctx.translate(charge * 7, charge * 1.5);
  // Neck
  poly(ctx, [8, -54, 20, -70, 31, -64, 18, -44], lin(ctx, 8, -66, 24, -46, [[0, '#4a3427'], [1, '#2c1e18']]), 'rgba(18,10,8,.9)', 1.3);
  // Head
  ctx.beginPath();
  ctx.moveTo(19, -71);
  ctx.quadraticCurveTo(30, -76, 38, -69);
  ctx.quadraticCurveTo(43, -65, 39, -61);
  ctx.quadraticCurveTo(29, -59, 20, -63);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 20, -74, 38, -60, [[0, '#5d4433'], [0.6, '#3b2a22'], [1, '#241814']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,10,8,.9)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Snout highlight and nose
  ctx.fillStyle = '#17100d';
  ctx.beginPath();
  ctx.arc(39.5, -64, 2.4, 0, TAU);
  ctx.fill();
  // Ear
  poly(ctx, [21, -71, 14, -82, 24, -76], '#3b2a22', 'rgba(18,10,8,.9)', 1.1);
  // Glowing teal eye
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rad(ctx, 30, -69, 0.5, 7, [[0, 'rgba(160,250,255,.95)'], [1, 'rgba(73,231,255,0)']]);
  ctx.beginPath(); ctx.arc(30, -69, 7, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d8ffff';
  ctx.beginPath();
  ctx.arc(30, -69, 2, 0, TAU);
  ctx.fill();

  // Huge branching antlers (card silhouette)
  ctx.strokeStyle = '#4a3427';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const antler = (pts, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.stroke();
  };
  // main beams
  antler([24, -74, 16, -92, 4, -104, -10, -112], 4.4);
  antler([27, -74, 26, -96, 18, -114, 8, -122], 4);
  // branches
  antler([16, -92, 8, -96, 0, -90], 3);
  antler([20, -102, 30, -108, 36, -118], 3);
  antler([14, -106, 4, -110, -4, -102], 2.6);
  antler([6, -110, 6, -120, 12, -126], 2.6);
  antler([-4, -112, -16, -116, -22, -110], 2.4);
  antler([26, -86, 36, -92, 40, -100], 2.6);
  // Light bark highlights
  ctx.strokeStyle = 'rgba(170,130,90,.45)';
  ctx.lineWidth = 1.2;
  antler([24, -74, 16, -92, 4, -104], 1.2);
  // Gold and teal leaves on the antler tips
  for (const [lx, ly, a, col] of [[-10, -112, -2.4, '#ffd76a'], [-22, -110, 2.9, '#e9b949'], [8, -122, -2.0, '#ffd76a'], [36, -118, -1.1, '#e9b949'], [12, -126, -1.6, '#ffd76a'], [40, -100, -0.7, '#d6a73c'], [-4, -102, 2.6, '#49e7ff']]) {
    drawLeaf(ctx, lx, ly, a, 7.5, col, 0.95);
  }
  ctx.restore();

  ctx.restore();
}

// ---------- Granith Behemoth: Granite Behemoth (AWK_053) ----------

function drawRock(ctx, pts, stops, stroke = '#232724', lw = 1.6) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  const xs = pts.filter((_, i) => i % 2 === 0);
  const ys = pts.filter((_, i) => i % 2 === 1);
  const g = ctx.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
  for (const [at, col] of stops) g.addColorStop(at, col);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawMoss(ctx, pts, color = '#6fa84a') {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawGranith(ctx, f, p) {
  const t = p.anim;
  const stomp = p.moving ? Math.abs(Math.sin(p.run)) * 2.6 : Math.sin(t * 2.1) * 1.1;
  const stride = p.moving ? Math.sin(p.run) : 0;
  const lean = p.hurt ? -0.1 : p.m ? 0.045 : 0;

  ctx.save();
  ctx.translate(0, -stomp * 0.35);
  ctx.rotate(lean);

  // Back arm (left), a heavy boulder limb.
  ctx.save();
  ctx.translate(-23, -66);
  ctx.rotate(p.moving ? stride * 0.25 : Math.sin(t * 2.1) * 0.05);
  drawRock(ctx, [-10, -4, 4, -8, 10, 6, 6, 22, -8, 24, -13, 10], [[0, '#8a8f88'], [0.5, '#5a5f5a'], [1, '#2f3431']]);
  drawRock(ctx, [-11, 20, 4, 18, 12, 28, 6, 40, -10, 38, -15, 28], [[0, '#7b807a'], [0.6, '#4a4f4b'], [1, '#282c2a']]);
  ctx.restore();

  // Legs (short, stout stone pillars)
  for (const [lx, phase, back] of [[-12, stride, true], [12, -stride, false]]) {
    ctx.save();
    ctx.translate(lx, -30);
    ctx.rotate(p.air ? (back ? -0.18 : 0.18) : phase * 0.16);
    drawRock(ctx, [-9, 0, 8, 0, 10, 16, 7, 30, -8, 30, -11, 14], back ? [[0, '#646963'], [1, '#2c302d']] : [[0, '#8b9089'], [0.6, '#565b56'], [1, '#2f3431']]);
    // Stone foot
    drawRock(ctx, [-11, 27, 12, 25, 17, 34, 10, 39, -10, 38, -14, 33], [[0, '#8f948d'], [0.6, '#545954'], [1, '#2a2e2b']]);
    // Moss tuft on the knee
    if (!back) drawMoss(ctx, [-9, 5, 2, 1, 9, 6, 2, 10, -6, 11], '#6fa84a');
    ctx.restore();
  }

  // Torso: massive boulder chest
  drawRock(ctx, [-22, -68, -4, -76, 20, -72, 27, -52, 22, -34, 4, -28, -16, -32, -27, -50], [[0, '#a3a8a1'], [0.35, '#787d76'], [0.72, '#4d524d'], [1, '#262b28']], '#232724', 1.8);
  // Chest facets and cracks
  ctx.strokeStyle = 'rgba(25,29,26,.65)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-12, -64);
  ctx.lineTo(-4, -52);
  ctx.lineTo(-10, -42);
  ctx.moveTo(8, -68);
  ctx.lineTo(14, -56);
  ctx.lineTo(10, -44);
  ctx.moveTo(-1, -36);
  ctx.lineTo(3, -48);
  ctx.stroke();
  // Light facet on the chest
  poly(ctx, [-19, -64, -6, -70, 2, -62, -4, -52, -16, -54], 'rgba(196,202,194,.28)', null);
  // Moss on the chest and waist
  drawMoss(ctx, [-26, -56, -18, -66, -7, -66, -2, -58, -10, -54, -20, -50], '#5f9440');
  drawMoss(ctx, [-18, -36, -4, -40, 8, -36, 2, -30, -10, -30], '#6fa84a');
  // Small golden glint in a chest crack
  ctx.fillStyle = 'rgba(255,215,106,.75)';
  ctx.beginPath(); ctx.arc(1, -45, 1.4, 0, TAU); ctx.fill();

  // Boulder shoulders with moss caps
  drawRock(ctx, [-40, -64, -34, -80, -20, -86, -8, -78, -8, -64, -18, -56, -32, -56], [[0, '#a8ada6'], [0.45, '#747972'], [1, '#3a3f3b']], '#232724', 1.7);
  drawMoss(ctx, [-39, -68, -33, -81, -19, -86, -10, -79, -18, -76, -26, -70, -34, -64], '#6fa84a');
  drawRock(ctx, [12, -78, 26, -86, 40, -78, 42, -64, 32, -56, 18, -58, 10, -66], [[0, '#b0b5ad'], [0.45, '#7a7f78'], [1, '#3d423e']], '#232724', 1.7);
  drawMoss(ctx, [14, -78, 27, -86, 40, -79, 38, -72, 27, -76, 18, -73], '#78b052');

  // Head: small boulder sunk between the shoulders, glowing gold eyes.
  drawRock(ctx, [0, -90, 10, -94, 20, -88, 23, -78, 16, -70, 4, -70, -3, -80], [[0, '#9ba09a'], [0.5, '#6b706b'], [1, '#333834']], '#232724', 1.5);
  drawMoss(ctx, [1, -89, 10, -95, 19, -89, 12, -87, 4, -85], '#6fa84a');
  // Brow shadow
  poly(ctx, [0, -86, 21, -84, 20, -80, 1, -82], 'rgba(20,24,22,.55)', null);
  // Glowing eyes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of [8, 16]) {
    ctx.fillStyle = rad(ctx, ex, -80, 0.5, 7, [[0, 'rgba(255,230,150,.95)'], [1, 'rgba(255,190,60,0)']]);
    ctx.beginPath(); ctx.arc(ex, -80, 7, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#fff0b2';
  for (const ex of [8, 16]) {
    ctx.beginPath();
    ctx.ellipse(ex, -80, 2.4, 1.7, 0, 0, TAU);
    ctx.fill();
  }
  // Heavy stone jaw line
  ctx.strokeStyle = 'rgba(25,29,26,.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, -75);
  ctx.lineTo(11, -73);
  ctx.lineTo(17, -75);
  ctx.stroke();

  // Front arm (right): big shoulder, stone arm and fist. Swings on attacks.
  const armSwing = p.moving ? -stride * 0.24 : Math.sin(t * 2.1 + 1) * 0.05;
  let armAngle = armSwing;
  if (p.m) {
    const e = ease(p.ap);
    if (p.st === 'attack') armAngle = lerp(-0.85, 0.95, e);
    else if (p.st === 'strong') armAngle = lerp(-1.15, 1.1, e);
    else if (p.st === 'special') armAngle = lerp(-1.5, -0.35, e);
    else if (p.st === 'final') armAngle = lerp(-0.2, -2.2, e);
    else if (p.st === 'dodge') armAngle = 0.35;
  } else if (p.air) armAngle = -0.25;
  ctx.save();
  ctx.translate(25, -67);
  ctx.rotate(armAngle);
  // upper arm boulder
  drawRock(ctx, [-7, -2, 8, -4, 13, 10, 8, 24, -6, 24, -11, 10], [[0, '#9da29b'], [0.5, '#686d68'], [1, '#333834']], '#232724', 1.6);
  // forearm boulder
  drawRock(ctx, [-9, 21, 7, 19, 12, 31, 5, 43, -10, 41, -14, 30], [[0, '#8f948d'], [0.55, '#5a5f5a'], [1, '#2a2f2c']], '#232724', 1.6);
  // Fist: biggest boulder
  drawRock(ctx, [-14, 38, 2, 34, 15, 39, 18, 51, 9, 60, -7, 59, -17, 50], [[0, '#adb2ab'], [0.45, '#757a73'], [1, '#303531']], '#232724', 1.8);
  drawMoss(ctx, [-12, 40, 0, 36, 12, 40, 3, 44, -8, 45], '#78b052');
  // Knuckle cracks
  ctx.strokeStyle = 'rgba(25,29,26,.6)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, 47);
  ctx.lineTo(-1, 56);
  ctx.moveTo(7, 44);
  ctx.lineTo(9, 55);
  ctx.stroke();
  ctx.restore();

  // A few drifting dust motes when moving
  if (p.moving) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(200,190,160,.35)';
    const dx = (t * 40) % 18;
    ctx.beginPath(); ctx.arc(-22 - dx, -3 + (t * 7) % 4, 2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-30 - dx * 0.7, -6 + (t * 5) % 3, 1.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------- entry points ----------

export function drawFigure(ctx, f, time) {
  const id = f.id;
  if (SPRITE_IDS.has(id)) {
    drawSpriteFigure(ctx, id, f);
    drawAttackArc(ctx, f, getPose(f));
    return;
  }
  const p = getPose(f);
  if (id === 'sprite') drawAetherSprite(ctx, f, p);
  else if (id === 'prism') drawPrismCourier(ctx, f, p);
  else if (id === 'assassin' || id === 'stalker') {
    if (!drawSpriteLike(ctx, f, id)) drawFallback(ctx, id);
  } else if (id === 'stag') drawBrambleStag(ctx, f, p);
  else if (id === 'granith') drawGranith(ctx, f, p);
  else drawCrownBearer(ctx, f, p);
  drawAttackArc(ctx, f, p);
}

function drawSpriteLike(ctx, f, id) {
  drawSpriteFigure(ctx, id, f);
  return true;
}

function drawFallback(ctx, id) {
  ctx.save();
  ctx.fillStyle = id === 'stalker' ? '#241d33' : '#3a2a6a';
  ctx.beginPath();
  ctx.ellipse(0, -46, 16, 30, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -78, 11, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawFigureGhost(ctx, f, g) {
  const a = (g.life / g.max) * 0.32;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.facing, 1);
  ctx.globalAlpha = a;
  const fake = {
    id: f.id, def: f.def, state: 'idle', attack: null, stateTimer: 0,
    anim: 0, grounded: true, vx: 0, vy: 0, glimmer: 0
  };
  drawFigure(ctx, fake, 0);
  ctx.restore();
}

// Small HUD / select portraits and icons, drawn around (0, 0) inside a 50 px circle.
export function drawFigureHudIcon(ctx, id) {
  if (SPRITE_IDS.has(id)) {
    const img = portraitImages[id];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, TAU);
      ctx.clip();
      ctx.drawImage(img, -27, -28, 54, 54);
      ctx.restore();
      return;
    }
  }
  ctx.save();
  if (id === 'crown') {
    // Standard Bearer: gold banner with sun and crown
    ctx.strokeStyle = '#c9922e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, 20); ctx.lineTo(-9, -18); ctx.stroke();
    poly(ctx, [-8, -18, 16, -15, 12, -6, 16, 3, -8, 1], lin(ctx, -8, -18, 16, 2, [[0, '#fffdf4'], [1, '#f0d79a']]), '#e9b949', 1.3);
    ctx.fillStyle = '#e9b949'; ctx.beginPath(); ctx.arc(3, -8, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff0c2'; ctx.beginPath(); ctx.arc(3, -8, 2.4, 0, TAU); ctx.fill();
    poly(ctx, [-17, 5, -5, 5, -7, -5, -11, -5, -6, -10, -9, -12, -13, -6, -17, -12, -18, -10, -15, -5, -19, -5], '#ffd76a', '#6b4816', 1.1);
    diamond(ctx, -12, 3, 2, 2.6, '#8fe6ff', '#1d62c8');
  } else if (id === 'sprite') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawFairyWing(ctx, -2.5, 22, 7, 0.95);
    drawFairyWing(ctx, -2.0, 24, 8, 1);
    drawFairyWing(ctx, 2.5, 17, 6, 0.8);
    ctx.restore();
    ctx.fillStyle = rad(ctx, 3, -4, 1, 14, [[0, '#ffffff'], [0.55, '#d4f8ff'], [1, '#6fdcff']]);
    ctx.beginPath(); ctx.arc(2, -4, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#134a9c';
    ctx.beginPath(); ctx.ellipse(-1, -4, 2, 2.8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -4, 2, 2.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-0.4, -5.2, 0.8, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(6.6, -5.2, 0.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1d62c8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0.5, 2); ctx.quadraticCurveTo(2.5, 3.5, 4.5, 2); ctx.stroke();
  } else if (id === 'prism') {
    ctx.save(); ctx.translate(2, 6);
    drawCrystalWing(ctx, -2.3, 24, 1, true);
    drawCrystalWing(ctx, -1.8, 20, 0.9, false);
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(-2, 6, 13, 9, -0.15, 0, TAU);
    ctx.fillStyle = lin(ctx, -14, 0, 10, 14, [[0, '#e6faff'], [0.5, '#6de6ff'], [1, '#2f8fe0']]); ctx.fill();
    ctx.strokeStyle = '#d6f5ff'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -4, 7, 0, TAU); ctx.fillStyle = '#8fe4ff'; ctx.fill(); ctx.stroke();
    poly(ctx, [15, -6, 22, -4, 15, -1], '#ffd76a', '#6b4816', 1);
    ctx.fillStyle = '#0c2a5e'; ctx.beginPath(); ctx.arc(12, -5.5, 1.6, 0, TAU); ctx.fill();
    // gold parcel
    ctx.save(); ctx.translate(-8, -9);
    poly(ctx, [-8, -3, -3, -8, 8, -8, 7, -3, -2, 1, -8, -3], '#ffe08a', '#7a5518', 1);
    poly(ctx, [-8, -3, 7, -3, 7, 10, -8, 10], '#e9b949', '#7a5518', 1);
    poly(ctx, [7, -3, 8, -8, 8, 5, 7, 10], '#9a651d', '#7a5518', 1);
    ctx.strokeStyle = '#8a4a2e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-1, -3); ctx.lineTo(-1, 10); ctx.stroke();
    ctx.restore();
  } else if (id === 'stag') {
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2, 2); ctx.lineTo(-2, -8); ctx.lineTo(-10, -14);
    ctx.moveTo(-2, -8); ctx.lineTo(1, -18);
    ctx.moveTo(2, 2); ctx.lineTo(9, -10); ctx.lineTo(15, -16);
    ctx.moveTo(9, -10); ctx.lineTo(10, -19);
    ctx.moveTo(-10, -14); ctx.lineTo(-15, -12);
    ctx.moveTo(15, -16); ctx.lineTo(19, -13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, 5); ctx.quadraticCurveTo(4, -2, 14, 5); ctx.quadraticCurveTo(15, 15, 5, 18); ctx.quadraticCurveTo(-4, 15, -5, 5); ctx.closePath();
    ctx.fillStyle = lin(ctx, -5, 0, 14, 18, [[0, '#5d4433'], [1, '#2a1c16']]); ctx.fill();
    ctx.strokeStyle = 'rgba(18,10,8,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rad(ctx, 11, 6, 0.5, 5, [[0, 'rgba(160,250,255,.95)'], [1, 'rgba(73,231,255,0)']]);
    ctx.beginPath(); ctx.arc(11, 6, 5, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#d8ffff'; ctx.beginPath(); ctx.arc(11, 6, 1.6, 0, TAU); ctx.fill();
    drawLeaf(ctx, -10, -14, -2.4, 5, '#ffd76a'); drawLeaf(ctx, 10, -19, -1.6, 5, '#ffd76a'); drawLeaf(ctx, 19, -13, -0.8, 5, '#e9b949');
  } else if (id === 'granith') {
    // Mossy boulder head with gold eyes
    drawRock(ctx, [-16, -4, -10, -16, 4, -19, 16, -13, 18, 2, 10, 14, -4, 15, -15, 8], [[0, '#a8ada6'], [0.45, '#747972'], [1, '#363b37']], '#232724', 1.5);
    drawMoss(ctx, [-14, -6, -8, -17, 5, -19, 14, -13, 6, -12, -3, -8, -9, -2], '#6fa84a');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const ex of [-5, 6]) {
      ctx.fillStyle = rad(ctx, ex, 2, 0.5, 6, [[0, 'rgba(255,230,150,.95)'], [1, 'rgba(255,190,60,0)']]);
      ctx.beginPath(); ctx.arc(ex, 2, 6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#fff0b2';
    for (const ex of [-5, 6]) { ctx.beginPath(); ctx.ellipse(ex, 2, 2.2, 1.6, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(25,29,26,.7)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-6, 9); ctx.lineTo(0, 11); ctx.lineTo(7, 9); ctx.stroke();
  } else {
    ctx.fillStyle = '#8fe6ff';
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
