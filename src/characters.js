// Fighter art dispatch. Figure drawing lives in figures.js:
// sprite sheets rendered from the MOBA 3D models plus card-accurate vector figures.
import { drawFigure, drawFigureGhost, drawFigureHudIcon } from './figures.js';

const TAU = Math.PI * 2;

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

export function drawDiamond(ctx, x, y, hw, hh, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - hh);
  ctx.lineTo(x + hw, y);
  ctx.lineTo(x, y + hh);
  ctx.lineTo(x - hw, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.restore();
}

// Gold crown with a blue crystal: the GlimmerFall emblem.
export function drawCrown(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = '#ffd76a';
  ctx.shadowBlur = 12;
  const g = ctx.createLinearGradient(0, -18, 0, 6);
  g.addColorStop(0, '#fff0b0');
  g.addColorStop(0.45, '#f0bd4c');
  g.addColorStop(1, '#9a651d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-14, 5);
  ctx.lineTo(-16, -10);
  ctx.lineTo(-8, -3);
  ctx.lineTo(-3, -17);
  ctx.lineTo(2, -6);
  ctx.lineTo(7, -19);
  ctx.lineTo(11, -5);
  ctx.lineTo(17, -12);
  ctx.lineTo(15, 5);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#6b4816';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // peak jewels
  ctx.fillStyle = '#ffe89a';
  for (const [px, py] of [[-16, -10], [-3, -17], [7, -19], [17, -12]]) {
    ctx.beginPath(); ctx.arc(px, py, 2.2, 0, TAU); ctx.fill();
  }
  // band
  rr(ctx, -14, 1, 29, 5.5, 2);
  ctx.fillStyle = '#b8791f';
  ctx.fill();
  ctx.strokeStyle = '#6b4816';
  ctx.lineWidth = 1;
  ctx.stroke();
  // blue crystal
  ctx.shadowColor = '#49b7ff';
  ctx.shadowBlur = 10;
  drawDiamond(ctx, 0.5, -2.5, 4.2, 6.2, '#8fe6ff', '#1d62c8');
  ctx.shadowBlur = 0;
  drawDiamond(ctx, 0.2, -4.2, 1.4, 2.2, 'rgba(255,255,255,.8)', null);
  ctx.restore();
}

export function drawHalo(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.shadowColor = '#7fe3ff';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#e3f9ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,224,138,.9)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 3.5, ry + 2.4, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawFighterArt(ctx, f, time) {
  drawFigure(ctx, f, time);
}

export function drawGhost(ctx, f, g) {
  drawFigureGhost(ctx, f, g);
}

export function drawHudIcon(ctx, cx, cy, id) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.fillStyle = 'rgba(7,16,40,.92)';
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.clip();
  drawFigureHudIcon(ctx, id);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.strokeStyle = 'rgba(233,185,73,.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}
