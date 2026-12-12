// The keeper's instruments: a measured sidebar and an exploration-first map.
import { objective, formatTime } from './state.js';

const CREAM = '#F2E8CF', MUTED = '#8FB3A4', AMBER = '#FFB84D', GOLD = '#E8C84D';
const TAU = Math.PI * 2;

function rounded(ctx, x, y, w, h, r = 10) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function disk(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function tracked(ctx, text, x, y, color = MUTED, size = 12, gap = 1.2, maxWidth = Infinity, serif = false) {
  ctx.save(); ctx.font = `${serif ? 'bold ' : ''}${size}px ${serif ? 'Georgia, serif' : "-apple-system, 'Segoe UI', sans-serif"}`;
  ctx.fillStyle = color;
  const width = [...text].reduce((sum, c) => sum + ctx.measureText(c).width + gap, -gap);
  ctx.translate(x, y); ctx.scale(Math.min(1, maxWidth / width), 1);
  let at = 0; for (const c of text) { ctx.fillText(c, at, 0); at += ctx.measureText(c).width + gap; }
  ctx.restore();
}
function diamond(ctx, x, y, h, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.lineTo(x + h * .35, y);
  ctx.lineTo(x, y + h / 2); ctx.lineTo(x - h * .35, y); ctx.closePath(); ctx.fill();
}
export function exploredPercent(run) {
  let total = 0, explored = 0;
  run.maze.grid.forEach((cell, i) => { if (cell) { total++; explored += Number(!!run.explored[i]); } });
  return Math.round(100 * explored / Math.max(1, total));
}
export function renderMinimap(ctx, run, phase, box = { x: 948, y: 336, w: 288, h: 216 }) {
  const { maze } = run; ctx.save();
  rounded(ctx, box.x, box.y, box.w, box.h); ctx.fillStyle = '#0E1714'; ctx.fill();
  ctx.strokeStyle = '#2A4038'; ctx.lineWidth = 1; ctx.stroke(); ctx.clip();
  const s = Math.min(box.w / maze.width, box.h / maze.height);
  const ox = box.x + (box.w - maze.width * s) / 2, oy = box.y + (box.h - maze.height * s) / 2;
  for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
    const i = y * maze.width + x;
    if (maze.grid[i] && run.explored[i]) { ctx.fillStyle = '#2E4A3E'; ctx.fillRect(ox + x * s, oy + y * s, s + .2, s + .2); }
  }
  ctx.strokeStyle = '#6E9784'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath();
  const wall = (x1, y1, x2, y2) => { ctx.moveTo(ox + x1 * s, oy + y1 * s); ctx.lineTo(ox + x2 * s, oy + y2 * s); };
  for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
    const i = y * maze.width + x; if (!maze.grid[i] || !run.explored[i]) continue;
    const mask = maze.walls?.[i];
    if (mask !== undefined) {
      if (mask & 1) wall(x, y, x + 1, y); if (mask & 2) wall(x + 1, y, x + 1, y + 1);
      if (mask & 4) wall(x, y + 1, x + 1, y + 1); if (mask & 8) wall(x, y, x, y + 1);
    } else {
      if (!maze.grid[(y - 1) * maze.width + x]) wall(x, y, x + 1, y);
      if (!maze.grid[y * maze.width + x + 1]) wall(x + 1, y, x + 1, y + 1);
      if (!maze.grid[(y + 1) * maze.width + x]) wall(x, y + 1, x + 1, y + 1);
      if (!maze.grid[y * maze.width + x - 1]) wall(x, y, x, y + 1);
    }
  }
  ctx.stroke();
  for (const item of maze.items) if (item.type === 'key' && !item.collected && run.explored[item.y * maze.width + item.x]) disk(ctx, ox + (item.x + .5) * s, oy + (item.y + .5) * s, 2.5, GOLD);
  diamond(ctx, ox + (maze.exit.x + .5) * s, oy + (maze.exit.y + .5) * s, 11, '#4DE8B0');
  const px = ox + run.player.x * s, py = oy + run.player.y * s;
  ctx.strokeStyle = 'rgba(255,184,77,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, 6.5 + Math.sin(phase * 2) * .5, 0, TAU); ctx.stroke();
  disk(ctx, px, py, 3.5, AMBER); ctx.strokeStyle = CREAM; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, TAU); ctx.stroke(); ctx.restore();
}
export function drawToolIcon(ctx, name, x, y, size = 30) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 30, size / 30); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.5;
  if (name === 'chalk') {
    ctx.save(); ctx.rotate(-Math.PI / 6); ctx.fillStyle = '#EDE6D6'; rounded(ctx, -9, -12, 7, 23, 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#EDE6D6'; ctx.beginPath(); ctx.moveTo(5, 1); ctx.lineTo(13, 9); ctx.moveTo(13, 1); ctx.lineTo(5, 9); ctx.stroke();
  } else if (name === 'thread') {
    ctx.strokeStyle = '#D8C9A3'; ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(5, -10); ctx.moveTo(-9, 10); ctx.lineTo(5, 10);
    ctx.moveTo(-6, -10); ctx.lineTo(-6, 10); ctx.moveTo(2, -10); ctx.lineTo(2, 10); ctx.moveTo(-6, -5); ctx.lineTo(2, -1); ctx.moveTo(-6, 0); ctx.lineTo(2, 4); ctx.stroke();
    ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(2, 3); ctx.bezierCurveTo(18, 3, 4, 14, 16, 10); ctx.stroke();
  } else if (name === 'flare') {
    ctx.fillStyle = '#FFB84D'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(3, -3); ctx.lineTo(13, 0); ctx.lineTo(3, 3); ctx.lineTo(0, 15); ctx.lineTo(-3, 3); ctx.lineTo(-13, 0); ctx.lineTo(-3, -3); ctx.closePath(); ctx.fill(); disk(ctx, 0, 0, 4.5, '#FFF3D6');
  } else if (name === 'dash') {
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#5E7A6E', '#8FB3A4', '#F2E8CF'][i]; const px = -13 + i * 10; ctx.beginPath(); ctx.moveTo(px, -8); ctx.lineTo(px + 7, 0); ctx.lineTo(px, 8); ctx.stroke(); }
  }
  ctx.restore();
}
function tool(ctx, run, index, name, count, hotkey) {
  const x = 948 + index * 74, y = 588, selected = (run.selectedTool || 'chalk') === name;
  rounded(ctx, x, y, 66, 66, 8); ctx.fillStyle = selected ? '#25392C' : '#15251F'; ctx.fill(); ctx.lineWidth = selected ? 2 : 1; ctx.strokeStyle = selected ? '#E8A33D' : '#2A4038'; ctx.stroke();
  ctx.save(); if (name === 'flare' && !run.flares) ctx.globalAlpha = .32; drawToolIcon(ctx, name, x + 31, y + 29); ctx.restore();
  ctx.font = "11px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = '#8FB3A4'; ctx.fillText(hotkey, x + 7, y + 14);
  if (name === 'dash') {
    ctx.strokeStyle = '#2A4038'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 49, y + 52, 7, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#FFB84D'; ctx.beginPath(); ctx.arc(x + 49, y + 52, 7, -Math.PI / 2, -Math.PI / 2 + TAU * run.player.stamina / 100); ctx.stroke();
  } else {
    ctx.font = "bold 13px 'SF Mono', Consolas, monospace"; ctx.textAlign = 'right'; ctx.fillStyle = CREAM; ctx.fillText(count === Infinity ? '∞' : `×${count}`, x + 59, y + 59); ctx.textAlign = 'left';
  }
}
export function renderHUD(ctx, run, phase) {
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowBlur = 0;
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
  rounded(ctx, 928, 24, 328, 672, 16); ctx.fillStyle = '#101C19'; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.strokeStyle = '#2A4038'; ctx.lineWidth = 1; ctx.stroke();
  tracked(ctx, 'LANTERNFALL', 948, 80, CREAM, 40, 2, 288, true);
  tracked(ctx, 'FIVE DEPTHS · ONE FLAME', 948, 103, MUTED, 13, 3, 288);
  tracked(ctx, objective(run).toUpperCase(), 948, 119, MUTED, 11, 1, 288);
  ctx.strokeStyle = '#2A4038'; ctx.beginPath(); ctx.moveTo(948, 124.5); ctx.lineTo(1236, 124.5); ctx.stroke();
  tracked(ctx, `DEPTH ${run.depthIndex + 1} / 5`, 948, 152, MUTED, 15, 1);
  for (let i = 0; i < 5; i++) { const x = 1148 + i * 18;
    if (i < run.depthIndex) disk(ctx, x, 147, 5, '#E8A33D');
    else if (i === run.depthIndex) { ctx.strokeStyle = '#E8A33D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, 147, 5, 0, TAU); ctx.stroke(); disk(ctx, x, 147, 1.5, AMBER); }
    else disk(ctx, x, 147, 5, '#2A4038');
  }
  tracked(ctx, 'TIME', 948, 176, MUTED, 12, 1.8);
  ctx.font = "44px 'SF Mono', Consolas, 'Roboto Mono', monospace";
  const stolen = run.timeStolen || run.stolenTime || run.hitCount * 10; ctx.fillStyle = stolen > 0 ? '#FF7A5C' : CREAM; ctx.fillText(formatTime(run.time, true), 945, 220);
  if (stolen) { ctx.font = "12px -apple-system, 'Segoe UI', sans-serif"; ctx.fillText(`−${stolen}s stolen`, 1139, 174); }
  const stats = [['EMBERS', `${run.shards}/${run.shardTotal}`, AMBER], ['KEYS', String(run.keysFound || 0), GOLD], ['STEPS', String(run.steps), CREAM]];
  stats.forEach(([label, value, color], i) => { tracked(ctx, label, 948 + i * 98, 251, MUTED, 11, 1.3); ctx.font = "26px 'SF Mono', Consolas, monospace"; ctx.fillStyle = color; ctx.fillText(value, 948 + i * 98, 282); });
  tracked(ctx, 'OIL', 948, 301, run.oil < 25 ? '#FF7A5C' : MUTED, 11, 1);
  ctx.fillStyle = '#2A4038'; rounded(ctx, 981, 293, 217, 5, 2); ctx.fill(); ctx.fillStyle = run.oil < 25 ? '#FF7A5C' : '#FFB84D'; rounded(ctx, 981, 293, Math.max(1, 217 * run.oil / 100), 5, 2); ctx.fill();
  ctx.textAlign = 'right'; ctx.font = "11px 'SF Mono', Consolas, monospace"; ctx.fillText(`${Math.round(run.oil)}%`, 1236, 301); ctx.textAlign = 'left';
  tracked(ctx, 'EXPLORED', 948, 325, MUTED, 13, 1.4); tracked(ctx, `${exploredPercent(run)}%`, 1043, 325, CREAM, 13, .7);
  renderMinimap(ctx, run, phase); tracked(ctx, 'TOOLS', 948, 578, MUTED, 12, 2);
  tool(ctx, run, 0, 'chalk', run.chalk, 'E'); tool(ctx, run, 1, 'thread', Infinity, 'T'); tool(ctx, run, 2, 'flare', run.flares, 'F'); tool(ctx, run, 3, 'dash', 0, 'SHIFT');
  ctx.fillStyle = '#5E7A6E'; ctx.font = "12px -apple-system, 'Segoe UI', sans-serif"; ctx.fillText('WASD move · Shift dash · F flare', 948, 677); ctx.restore();
}
