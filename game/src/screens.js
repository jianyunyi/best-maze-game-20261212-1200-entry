// Depth selection and the quiet celebrations between descents, all drawn locally.
import { DEPTHS } from './config.js';
import { formatTime } from './state.js';
import { drawToolIcon } from './render-hud.js';

const CREAM = '#F2E8CF', GOLD = '#E8A33D', MUTED = '#8FB3A4', MINT = '#4DE8B0', TAU = Math.PI * 2;

function rounded(ctx, x, y, w, h, r = 10) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function tracked(ctx, text, x, y, color = GOLD, size = 12, gap = 2, center = false, maxWidth = Infinity, serif = false) {
  ctx.save(); ctx.font = `${serif ? 'bold ' : ''}${size}px ${serif ? 'Georgia, serif' : "-apple-system, 'Segoe UI', sans-serif"}`; ctx.fillStyle = color;
  const width = [...text].reduce((sum, c) => sum + ctx.measureText(c).width + gap, -gap), scale = Math.min(1, maxWidth / width);
  ctx.translate(center ? x - width * scale / 2 : x, y); ctx.scale(scale, 1);
  let at = 0; for (const c of text) { ctx.fillText(c, at, 0); at += ctx.measureText(c).width + gap; } ctx.restore();
}
function rule(ctx, x, y, w, color = '#2A4038') { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + .5); ctx.lineTo(x + w, y + .5); ctx.stroke(); }
function star(ctx, x, y, radius, filled = true) {
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? radius * .43 : radius; i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fillStyle = filled ? GOLD : '#2A4038'; ctx.fill(); ctx.strokeStyle = filled ? '#FFD98A' : '#5E7A6E'; ctx.lineWidth = 1; ctx.stroke();
}
function lock(ctx, x, y, color = '#5E7A6E') {
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 4, 5, Math.PI, 0); ctx.lineTo(x + 5, y + 2); ctx.moveTo(x - 5, y - 4); ctx.lineTo(x - 5, y + 2); ctx.stroke();
  rounded(ctx, x - 7, y, 14, 11, 2); ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = '#101C19'; ctx.fillRect(x - 1, y + 3, 2, 5);
}
function button(ctx, buttons, id, text, x, y, w, h = 44, primary = false, extra = {}) {
  rounded(ctx, x, y, w, h, 10); ctx.fillStyle = primary ? '#E8A33D' : '#15251F'; ctx.fill(); ctx.strokeStyle = primary ? '#FFB84D' : '#5E7A6E'; ctx.lineWidth = 1; ctx.stroke();
  tracked(ctx, text, x + w / 2, y + h / 2 + 5, primary ? '#101C19' : CREAM, h >= 50 ? 16 : 12, h >= 50 ? 2 : 1.5, true, w - 24);
  buttons.push({ id, x, y, w, h, ...extra });
}
function wispDot(ctx, x, y, size = 12) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 12, size / 12); ctx.fillStyle = '#7AD0FF'; ctx.beginPath(); ctx.moveTo(1, -7); ctx.bezierCurveTo(1, -2, 6, -2, 5, 2); ctx.bezierCurveTo(4, 8, -5, 7, -5, 1); ctx.bezierCurveTo(-5, -2, -1, -3, 1, -7); ctx.fill(); ctx.restore();
}
function menuBackdrop(ctx, maze) {
  ctx.fillStyle = '#0B1210'; ctx.fillRect(0, 0, 1280, 720);
  const sx = 1280 / maze.width, sy = 720 / maze.height;
  ctx.save(); ctx.globalAlpha = .28; ctx.strokeStyle = '#5E8574'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const offset of [0, 1]) {
    ctx.beginPath();
    const edge = (x1, y1, x2, y2) => { ctx.moveTo(x1 * sx + offset, y1 * sy + offset); ctx.lineTo(x2 * sx + offset, y2 * sy + offset); };
    for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
      const i = y * maze.width + x, mask = maze.walls?.[i];
      if (mask !== undefined) { if (mask & 1) edge(x, y, x + 1, y); if (mask & 8) edge(x, y, x, y + 1); if (x === maze.width - 1 && mask & 2) edge(x + 1, y, x + 1, y + 1); if (y === maze.height - 1 && mask & 4) edge(x, y + 1, x + 1, y + 1); }
      else if (!maze.grid[i]) { edge(x, y + .5, x + 1, y + .5); }
    }
    ctx.stroke(); ctx.globalAlpha = .07;
  }
  ctx.restore();
  const glow = ctx.createRadialGradient(640, 225, 0, 640, 225, 340); glow.addColorStop(0, 'rgba(255,184,77,.17)'); glow.addColorStop(.5, 'rgba(255,184,77,.055)'); glow.addColorStop(1, 'rgba(255,184,77,0)'); ctx.fillStyle = glow; ctx.fillRect(300, 0, 680, 565);
  const veil = ctx.createLinearGradient(0, 0, 0, 720); veil.addColorStop(0, 'rgba(11,18,16,.28)'); veil.addColorStop(.48, 'rgba(11,18,16,.16)'); veil.addColorStop(1, 'rgba(11,18,16,.8)'); ctx.fillStyle = veil; ctx.fillRect(0, 0, 1280, 720);
}
function nameLines(ctx, name, width) {
  const words = name.split(' '), lines = []; let line = '';
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line); return lines;
}
function menu(ctx, app, phase, buttons) {
  menuBackdrop(ctx, app.menuMaze || app.run.maze);
  tracked(ctx, 'A DESCENT IN FIVE DEPTHS', 640, 141, MINT, 15, 6, true);
  tracked(ctx, 'LANTERNFALL', 640, 237, CREAM, 88, 4, true, 1080, true);
  tracked(ctx, 'FIVE DEPTHS · ONE FLAME', 640, 278, MUTED, 16, 3.5, true);
  tracked(ctx, 'CHOOSE YOUR DEPTH', 188, 337, MUTED, 12, 2);
  const unlocked = app.progress?.unlocked ?? 0;
  for (let i = 0; i < 5; i++) {
    const d = DEPTHS[i], x = 188 + i * 184, y = 360, w = 168, h = 120, available = i <= unlocked, best = app.progress?.bests?.[i];
    rounded(ctx, x, y, w, h, 10); ctx.fillStyle = available ? '#15251F' : '#101C19'; ctx.fill(); ctx.lineWidth = i === 0 ? 2 : 1; ctx.strokeStyle = i === 0 ? GOLD : '#2A4038'; ctx.stroke();
    ctx.fillStyle = available ? CREAM : MUTED; ctx.font = '28px Georgia, serif'; ctx.fillText(['I','II','III','IV','V'][i], x + 14, y + 32);
    if (!available) lock(ctx, x + 145, y + 18);
    ctx.font = "13px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = available ? CREAM : MUTED;
    nameLines(ctx, d.name, 142).forEach((line, row) => ctx.fillText(line, x + 14, y + 55 + row * 16));
    ctx.font = "12px 'SF Mono', Consolas, monospace"; ctx.fillStyle = MUTED; ctx.fillText(`${d.width}×${d.height}`, x + 14, y + 92);
    for (let j = 0; j < d.wisps; j++) wispDot(ctx, x + 96 + j * 16, y + 87, 10);
    ctx.fillStyle = '#5E7A6E'; ctx.font = "11px -apple-system, 'Segoe UI', sans-serif"; ctx.fillText(`${d.lightRadius || [170,160,150,130,110][i]}px light · ${d.keys} seal${d.keys > 1 ? 's' : ''}`, x + 14, y + 110);
    if (best) {
      for (let j = 0; j < 3; j++) star(ctx, x + 117 + j * 15, 500, 5, j < best.stars);
      ctx.font = "11px 'SF Mono', Consolas, monospace"; ctx.fillStyle = GOLD; ctx.fillText(`BEST ${formatTime(best.time)}`, x, 504);
    } else if (!available) tracked(ctx, 'SEALED', x + 14, 504, '#5E7A6E', 11, 1);
    else tracked(ctx, 'DESCEND', x + 14, 504, GOLD, 11, 1);
    if (available) buttons.push({ id: 'depth', depth: i, x, y, w, h });
  }
  const tools = [['chalk', 'CHALK · MARK A TURN'], ['thread', 'THREAD · FIND THE WAY'], ['flare', 'FLARE · PUSH BACK'], ['dash', 'DASH · SLIP PAST']];
  tools.forEach(([icon, text], i) => { const x = 188 + i * 232; drawToolIcon(ctx, icon, x + 17, 557, 26); tracked(ctx, text, x + 41, 562, MUTED, 11, .4, false, 178); });
  rule(ctx, 188, 604, 904);
  const bests = app.progress?.bests || [], total = bests.length === 5 && bests.every(Boolean) ? bests.reduce((sum, best) => sum + best.time, 0) : app.bestDescent || app.progress?.bestDescent;
  tracked(ctx, total ? `BEST DESCENT ${formatTime(total, true)}` : 'ENTER TO BEGIN THE DESCENT', 188, 644, MUTED, 14, .7);
  ctx.font = "14px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = MUTED; ctx.textAlign = 'right'; ctx.fillText('WASD / Arrows — move · Shift — dash', 1092, 644); ctx.textAlign = 'left';
}
function modalBase(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,10,9,.78)'; ctx.fillRect(0, 0, 1280, 720); rounded(ctx, x, y, w, h, 16); ctx.fillStyle = '#101C19'; ctx.fill(); ctx.strokeStyle = '#2A4038'; ctx.lineWidth = 1; ctx.stroke();
  rule(ctx, x + 28, y + 16, w - 56, '#5E7A6E');
}
function help(ctx, buttons) {
  modalBase(ctx, 262, 58, 756, 606); tracked(ctx, 'NOTES FROM A LANTERN-KEEPER', 640, 105, GOLD, 12, 2, true);
  ctx.font = '40px Georgia, serif'; ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.fillText('A light in the labyrinth', 640, 154); ctx.textAlign = 'left';
  const rows = [['WASD / ARROWS','Move. The cream thread remembers your recent path.'],['CLICK A CORRIDOR','Walk the dotted route. Any key takes back control.'],['SHIFT','Dash while your stamina lasts. Slip past spirits.'],['F / Q  FLARE','Reveal distant turns and drive the wisps away.'],['E  CHALK','Leave an X at a junction. Recognize your route.'],['T / P / R / M','Thread / pause / restart depth / mute.']];
  rows.forEach(([key, text], i) => { const y = 202 + i * 45; tracked(ctx, key, 304, y, MUTED, 11, .5); ctx.font = "14px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = CREAM; ctx.fillText(text, 489, y); });
  rule(ctx, 304, 473, 672); ctx.fillStyle = GOLD; ctx.font = '18px Georgia, serif'; ctx.fillText('The rules of the deep', 304, 505);
  ctx.fillStyle = MUTED; ctx.font = "14px -apple-system, 'Segoe UI', sans-serif"; ctx.fillText('Find brass keys in side passages. They open matching gates.', 304, 532); ctx.fillText('Embers reward dead ends. Oil keeps you quick. Wisps steal oil and time.', 304, 555); ctx.fillText('The mint beacon always marks the exit, even through the fog.', 304, 578);
  button(ctx, buttons, 'close-help', 'KEEP THE LIGHT', 505, 601, 270, 40, true);
}
function pause(ctx, app, buttons) {
  modalBase(ctx, 390, 160, 500, 401); tracked(ctx, 'THE CITY CAN WAIT', 640, 214, GOLD, 12, 2, true);
  ctx.textAlign = 'center'; ctx.font = '49px Georgia, serif'; ctx.fillStyle = CREAM; ctx.fillText('A moment of light', 640, 278); ctx.font = "16px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = MUTED; ctx.fillText('Your lantern rests. Your time stands still.', 640, 314); ctx.textAlign = 'left';
  button(ctx, buttons, 'resume', 'RETURN TO THE MAZE', 437, 350, 406, 48, true); button(ctx, buttons, 'restart', 'RESTART DEPTH', 437, 413, 196, 42); button(ctx, buttons, 'menu', 'DEPTH SELECT', 647, 413, 196, 42); tracked(ctx, 'P / ESC TO RESUME', 640, 512, MUTED, 11, 1.5, true);
}
function metric(ctx, x, y, label, value, sub = '') {
  tracked(ctx, label, x, y, MUTED, 11, 1.3, true); ctx.textAlign = 'center'; ctx.font = "32px 'SF Mono', Consolas, monospace"; ctx.fillStyle = CREAM; ctx.fillText(String(value), x, y + 41); ctx.font = "12px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = MUTED; ctx.fillText(sub, x, y + 64); ctx.textAlign = 'left';
}
function summary(ctx, app, buttons) {
  const s = app.summary || app.run, stars = s.stars ?? 3; modalBase(ctx, 260, 71, 760, 578); tracked(ctx, 'ANOTHER LIGHT IN THE DEEP', 640, 116, MINT, 12, 2, true);
  for (let i = 0; i < 3; i++) star(ctx, 582 + i * 58, 172, 22, i < stars);
  ctx.textAlign = 'center'; ctx.fillStyle = CREAM; ctx.font = '39px Georgia, serif'; ctx.fillText('Depth illuminated', 640, 248); ctx.font = '20px Georgia, serif'; ctx.fillStyle = GOLD; ctx.fillText(app.run.config.name, 640, 281); ctx.textAlign = 'left'; rule(ctx, 305, 310, 670);
  metric(ctx, 418, 345, 'RUN TIME', formatTime(s.time), `Par ${formatTime(app.run.config.par)}`); metric(ctx, 640, 345, 'FOOTSTEPS', s.steps, 'Every turn remembered'); metric(ctx, 862, 345, 'EMBER SHARDS', `${s.shards}/${s.shardTotal ?? app.run.shardTotal}`, 'Detours made worthwhile');
  tracked(ctx, `${String(s.score).padStart(4, '0')} POINTS · ${s.dodged || 0} WISPS EVADED`, 640, 469, GOLD, 12, 1.3, true); button(ctx, buttons, 'next', 'DESCEND TO THE NEXT DEPTH', 423, 511, 434, 49, true); button(ctx, buttons, 'menu', 'RETURN TO THE SURFACE', 480, 578, 320, 37);
}
function victory(ctx, app, phase, buttons) {
  const t = app.totals, x = 776, right = 1232;
  rounded(ctx, 752, 24, 504, 672, 16); ctx.fillStyle = '#101C19'; ctx.fill(); ctx.strokeStyle = '#2A4038'; ctx.lineWidth = 1; ctx.stroke();
  tracked(ctx, 'THE FLAME ENDURES', x, 98, CREAM, 40, 1.3, false, 456, true);
  ctx.font = "15px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = MUTED; ctx.fillText('All five depths cleared', x, 133); rule(ctx, x, 162, 456);
  const bests = app.progress?.bests || [], storedBest = bests.length === 5 && bests.every(Boolean) ? bests.reduce((sum, best) => sum + best.time, 0) : t.time;
  const best = t.bestTime ?? storedBest, newBest = t.time <= best;
  const rows = [['TOTAL TIME', formatTime(t.time, true), CREAM], ['EMBERS', `${t.shards} / ${t.shardTotal}`, '#FFB84D'], ['STEPS', Number(t.steps).toLocaleString('en-US'), CREAM], ['TIME STOLEN', `−${t.timeStolen ?? t.stolenTime ?? app.run.timeStolen ?? app.run.stolenTime ?? app.run.hitCount * 10}s`, '#FF7A5C'], ['BEST TIME', formatTime(best, true), CREAM]];
  rows.forEach(([name, value, color], i) => { const y = 210 + i * 44; tracked(ctx, name, x, y, MUTED, 13, 1.1); ctx.textAlign = 'right'; ctx.font = "28px 'SF Mono', Consolas, monospace"; ctx.fillStyle = color; ctx.fillText(value, right, y + 3); ctx.textAlign = 'left'; });
  if (newBest) { rounded(ctx, 905, 190, 82, 22, 4); ctx.fillStyle = '#E8A33D'; ctx.fill(); tracked(ctx, 'NEW BEST', 912, 205, '#101C19', 11, .6); }
  rule(ctx, x, 418, 456); ctx.font = 'bold 72px Georgia, serif'; ctx.fillStyle = '#E8A33D'; ctx.fillText(t.rank || (t.stars >= 12 ? 'A' : t.stars >= 8 ? 'B' : 'C'), x, 512);
  tracked(ctx, 'RANK', x + 78, 470, MUTED, 12, 2); ctx.font = "14px -apple-system, 'Segoe UI', sans-serif"; ctx.fillStyle = CREAM; ctx.fillText('Keeper of the Flame', x + 78, 496);
  ctx.fillStyle = MUTED; ctx.font = "14px -apple-system, 'Segoe UI', sans-serif"; ctx.fillText('A thread through the dark. A way home.', x, 553);
  button(ctx, buttons, 'replay', 'DESCEND AGAIN', 776, 600, 216, 52, true); button(ctx, buttons, 'menu', 'MENU', 1016, 600, 216, 52);
}
export function renderScreen(ctx, app, phase) {
  const buttons = []; ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowBlur = 0;
  if (app.screen === 'menu') menu(ctx, app, phase, buttons); if (app.screen === 'pause') pause(ctx, app, buttons); if (app.screen === 'help') help(ctx, buttons); if (app.screen === 'summary') summary(ctx, app, buttons); if (app.screen === 'victory') victory(ctx, app, phase, buttons);
  ctx.restore(); return buttons;
}
