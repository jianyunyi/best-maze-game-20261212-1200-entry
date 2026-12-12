// The keeper's instruments: readable run statistics and an exploration-first minimap.
import { DEPTHS } from './config.js';
import { objective, formatTime } from './state.js';

const INK = '#f1e7cf', MUTED = '#8da9ac', GOLD = '#ebc77f', MINT = '#6be2be';

function label(ctx, text, x, y, color = MUTED, size = 10, spacing = 1.6) {
  ctx.font = `${size}px ui-monospace, monospace`;
  ctx.fillStyle = color;
  let at = x;
  for (const char of text) { ctx.fillText(char, at, y); at += ctx.measureText(char).width + spacing; }
}

function line(ctx, y) {
  ctx.strokeStyle = '#2b454b'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(920, y + 0.5); ctx.lineTo(1256, y + 0.5); ctx.stroke();
}

function diamond(ctx, x, y, size, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x, y - size); ctx.lineTo(x + size * .65, y);
  ctx.lineTo(x, y + size); ctx.lineTo(x - size * .65, y); ctx.closePath(); ctx.fill();
}

function keyIcon(ctx, x, y, color, scale = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.arc(x - 4 * scale, y, 3 * scale, 0, Math.PI * 2);
  ctx.moveTo(x - scale, y); ctx.lineTo(x + 7 * scale, y);
  ctx.lineTo(x + 7 * scale, y + 3 * scale); ctx.moveTo(x + 4 * scale, y); ctx.lineTo(x + 4 * scale, y + 2 * scale); ctx.stroke();
}

export function renderMinimap(ctx, run, phase, box = { x: 920, y: 182, w: 336, h: 242 }) {
  const { maze } = run;
  ctx.fillStyle = '#091820'; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeStyle = '#375157'; ctx.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
  const floorCount = maze.grid.reduce((n, cell) => n + (cell ? 1 : 0), 0);
  const seenCount = maze.grid.reduce((n, cell, i) => n + (cell && run.explored[i] ? 1 : 0), 0);
  label(ctx, 'THE UNFOLDING MAP', box.x + 13, box.y + 20, '#a4bbb7', 9, 1.4);
  ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'right'; ctx.fillStyle = GOLD;
  ctx.fillText(`${Math.round(100 * seenCount / Math.max(1, floorCount))}% CHARTED`, box.x + box.w - 13, box.y + 20); ctx.textAlign = 'left';
  const s = Math.min((box.w - 26) / maze.width, (box.h - 46) / maze.height);
  const ox = box.x + (box.w - maze.width * s) / 2;
  const oy = box.y + 33 + (box.h - 43 - maze.height * s) / 2;
  const at = (x, y) => [ox + (x + .5) * s, oy + (y + .5) * s];
  ctx.fillStyle = '#132a32'; ctx.fillRect(ox, oy, maze.width * s, maze.height * s);
  for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
    const i = y * maze.width + x;
    if (!maze.grid[i]) continue;
    ctx.fillStyle = run.explored[i] ? (run.visible?.[i] ? '#bb9a64' : '#8b7752') : '#243e45';
    ctx.fillRect(ox + x * s + .55, oy + y * s + .55, s - 1.1, s - 1.1);
    if (run.explored[i]) { ctx.fillStyle = '#dfc48b22'; ctx.fillRect(ox + x * s + 1, oy + y * s + 1, s - 2, 1); }
  }
  if (run.showThread && run.thread.length > 1) {
    ctx.strokeStyle = '#f2cf7666'; ctx.lineWidth = 1; ctx.beginPath();
    run.thread.forEach((p, i) => { const x = ox + p.x * s, y = oy + p.y * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  }
  for (const item of maze.items) {
    if (item.collected || !run.explored[item.y * maze.width + item.x]) continue;
    const [x, y] = at(item.x, item.y);
    if (item.type === 'shard') diamond(ctx, x, y, Math.max(2, s * .22), '#ffc16f');
    if (item.type === 'key') keyIcon(ctx, x, y, '#ffe09a', .52);
    if (item.type === 'oil') { ctx.fillStyle = '#9fdbb1'; ctx.fillRect(x - 2, y - 2, 4, 5); }
  }
  for (const gate of maze.gates) {
    if (gate.open || !run.explored[gate.y * maze.width + gate.x]) continue;
    const [x, y] = at(gate.x, gate.y);
    ctx.fillStyle = '#e8ba68'; ctx.fillRect(x - s * .36, y - 1, s * .72, 2.5);
  }
  ctx.strokeStyle = '#e1e9d5'; ctx.lineWidth = 1.1;
  for (const mark of run.marks) {
    const x = ox + (mark.x + .5) * s, y = oy + (mark.y + .5) * s;
    ctx.beginPath(); ctx.moveTo(x - 2, y + 2); ctx.lineTo(x, y - 2); ctx.lineTo(x + 2, y + 2); ctx.stroke();
  }
  for (const wisp of maze.wisps) {
    if (run.flareTime <= 0 && Math.hypot(wisp.x - run.player.x, wisp.y - run.player.y) > 3) continue;
    ctx.fillStyle = '#acd7ff'; ctx.shadowColor = '#abcaff'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(ox + wisp.x * s, oy + wisp.y * s, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  const [ex, ey] = at(maze.exit.x, maze.exit.y);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(ex, ey, 5.5 + Math.sin(phase * 2) * .7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = MINT; diamond(ctx, ex, ey, 3, MINT);
  const px = ox + run.player.x * s, py = oy + run.player.y * s;
  ctx.shadowBlur = 9; ctx.shadowColor = '#ffce79'; ctx.fillStyle = '#fff3cc';
  ctx.beginPath(); ctx.arc(px, py, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (run.player.facing || 1) * 7, py); ctx.stroke();
}

function tool(ctx, x, y, key, name, count, accent) {
  ctx.fillStyle = '#173039'; ctx.fillRect(x, y, 104, 45); ctx.strokeStyle = '#2b4a51'; ctx.strokeRect(x + .5, y + .5, 103, 44);
  ctx.fillStyle = accent; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.fillText(key, x + 10, y + 17);
  ctx.fillStyle = INK; ctx.font = '14px ui-monospace, monospace'; ctx.textAlign = 'right'; ctx.fillText(String(count), x + 93, y + 17); ctx.textAlign = 'left';
  label(ctx, name, x + 10, y + 34, MUTED, 9, .6);
}

export function renderHUD(ctx, run, phase) {
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowBlur = 0;
  const panel = ctx.createLinearGradient(896, 0, 1280, 720); panel.addColorStop(0, '#102932'); panel.addColorStop(1, '#0b1b24');
  ctx.fillStyle = panel; ctx.fillRect(896, 0, 384, 720);
  ctx.fillStyle = '#d5ad5d'; ctx.fillRect(896, 0, 2, 720); ctx.fillStyle = '#07131a'; ctx.fillRect(899, 0, 2, 720);
  for (let y = 0; y < 720; y += 4) { ctx.fillStyle = '#ffffff02'; ctx.fillRect(902, y, 378, 1); }
  label(ctx, 'LANTERNFALL', 920, 39, INK, 24, 2.1);
  label(ctx, `DEPTH ${run.depthIndex + 1} OF 5  /  KEEPER'S JOURNAL`, 921, 64, GOLD, 9, 1.15);
  ctx.fillStyle = INK; ctx.font = '24px Georgia, serif'; ctx.fillText(run.config?.name || DEPTHS[run.depthIndex].name, 920, 98);
  line(ctx, 112);
  diamond(ctx, 926, 134, 5, MINT);
  label(ctx, objective(run).toUpperCase(), 941, 138, MINT, 11, .7);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = MUTED;
  const goal = objective(run).toLowerCase();
  ctx.fillText(goal.includes('portal') ? 'The beacon is calling. Bring your light home.' : 'A brass seal keeps the way. Explore the branches.', 920, 161);
  renderMinimap(ctx, run, phase);
  label(ctx, 'RUN TIME', 920, 449, MUTED, 9, 1.3);
  label(ctx, 'FOOTSTEPS', 1148, 449, MUTED, 9, 1.1);
  ctx.font = '33px ui-monospace, monospace'; ctx.fillStyle = INK; ctx.fillText(formatTime(run.time, true), 918, 480);
  ctx.font = '27px ui-monospace, monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#c3d4cc'; ctx.fillText(String(run.steps).padStart(3, '0'), 1254, 479); ctx.textAlign = 'left';
  line(ctx, 492);
  diamond(ctx, 926, 516, 6, '#ffbc69'); label(ctx, 'SHARDS', 940, 512, MUTED, 8, .9);
  ctx.font = '16px ui-monospace, monospace'; ctx.fillStyle = GOLD; ctx.fillText(`${run.shards}/${run.shardTotal}`, 940, 530);
  keyIcon(ctx, 1044, 518, GOLD, .8); label(ctx, 'KEYS', 1058, 512, MUTED, 8, .9);
  ctx.font = '16px ui-monospace, monospace'; ctx.fillStyle = GOLD; ctx.fillText(`${run.keysFound || 0}/${run.config?.keys ?? 1}`, 1058, 530);
  label(ctx, 'SCORE', 1150, 512, MUTED, 8, .9); ctx.font = '16px ui-monospace, monospace'; ctx.fillStyle = INK; ctx.fillText(String(run.score).padStart(4, '0'), 1150, 530);
  label(ctx, 'LANTERN OIL', 920, 554, run.oil < 25 ? '#e99b7c' : MUTED, 9, 1.1);
  ctx.textAlign = 'right'; ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = run.oil < 25 ? '#ff9d76' : GOLD; ctx.fillText(`${Math.round(run.oil)}%`, 1255, 554); ctx.textAlign = 'left';
  ctx.fillStyle = '#07151b'; ctx.fillRect(920, 565, 336, 9);
  const oil = ctx.createLinearGradient(920, 0, 1256, 0); oil.addColorStop(0, run.oil < 25 ? '#bd6247' : '#a8703d'); oil.addColorStop(1, '#f2cc7f');
  ctx.fillStyle = oil; ctx.fillRect(921, 566, 334 * Math.max(0, Math.min(1, run.oil / 100)), 7);
  for (let i = 1; i < 10; i++) { ctx.fillStyle = '#0b1b2466'; ctx.fillRect(920 + i * 33.6, 566, 1, 7); }
  tool(ctx, 920, 591, 'Q', 'FLARE', run.flares, '#efc878');
  tool(ctx, 1036, 591, 'E', 'CHALK', run.chalk, '#c3ded6');
  tool(ctx, 1152, 591, 'T', 'THREAD', run.showThread ? 'ON' : 'OFF', '#a5d1c8');
  label(ctx, 'DASH', 920, 645, MUTED, 8, .6);
  ctx.fillStyle = '#07151b'; ctx.fillRect(962, 640, 92, 3);
  ctx.fillStyle = run.player.stamina < 20 ? '#d19369' : '#77b8ab';
  ctx.fillRect(962, 640, 92 * run.player.stamina / 100, 3);
  label(ctx, `PAR ${formatTime(run.config?.par || 180).split('.')[0]}`, 920, 657, GOLD, 9, .7);
  ctx.textAlign = 'right'; ctx.font = '9px ui-monospace, monospace'; ctx.fillStyle = MUTED; ctx.fillText('NO KEEPER IS EVER LOST', 1255, 657); ctx.textAlign = 'left';
  line(ctx, 670);
  ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#a4b8b9'; ctx.fillText('WASD / ARROWS  move    SHIFT  dash', 920, 689);
  ctx.fillStyle = '#718d94'; ctx.fillText('CLICK  walk    P  pause    H  help    M  sound', 920, 708);
  ctx.restore();
}
