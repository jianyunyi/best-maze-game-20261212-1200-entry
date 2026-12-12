// Drawn title art, depth selection, and the quiet celebrations between descents.
import { DEPTHS } from './config.js';
import { formatTime } from './state.js';

const CREAM = '#f1e7d0', GOLD = '#e4c17b', MUTED = '#92aaa9', MINT = '#83dfc2';

function tracked(ctx, text, x, y, color = GOLD, size = 10, gap = 2, center = false) {
  ctx.font = `${size}px ui-monospace, monospace`; ctx.fillStyle = color;
  const width = [...text].reduce((sum, char) => sum + ctx.measureText(char).width + gap, -gap);
  let at = center ? x - width / 2 : x;
  for (const char of text) { ctx.fillText(char, at, y); at += ctx.measureText(char).width + gap; }
}

function rule(ctx, x, y, w, color = '#395256') {
  ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + .5); ctx.lineTo(x + w, y + .5); ctx.stroke();
}

function star(ctx, x, y, radius, filled = true) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? radius * .43 : radius;
    const px = x + Math.cos(angle) * r, py = y + Math.sin(angle) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = filled ? GOLD : '#294248'; ctx.fill();
  ctx.strokeStyle = filled ? '#ffe8a8' : '#466066'; ctx.lineWidth = 1; ctx.stroke();
}

function button(ctx, buttons, id, text, x, y, w, h = 44, primary = false, extra = {}) {
  ctx.fillStyle = primary ? '#d6b574' : '#142e35'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = primary ? '#f0d99f' : '#4c6869'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  if (primary) { ctx.fillStyle = '#ffffff25'; ctx.fillRect(x + 1, y + 1, w - 2, 2); }
  tracked(ctx, text, x + w / 2, y + h / 2 + 4, primary ? '#162b2d' : CREAM, 11, 1.4, true);
  buttons.push({ id, x, y, w, h, ...extra });
}

function lock(ctx, x, y, color = '#6e898a') {
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 4, 5, Math.PI, 0); ctx.lineTo(x + 5, y + 2); ctx.moveTo(x - 5, y - 4); ctx.lineTo(x - 5, y + 2); ctx.stroke();
  ctx.fillStyle = color; ctx.fillRect(x - 7, y, 14, 11); ctx.fillStyle = '#122a32'; ctx.fillRect(x - 1, y + 3, 2, 5);
}

export function drawTitleLantern(ctx, x, y, scale = 1, phase = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(Math.sin(phase * .5) * .025);
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 190); glow.addColorStop(0, '#ffc46466'); glow.addColorStop(.4, '#d7973420'); glow.addColorStop(1, '#e7a34000'); ctx.fillStyle = glow; ctx.fillRect(-200, -200, 400, 400);
  ctx.strokeStyle = '#c8a568'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -89, 23, Math.PI, 0); ctx.lineTo(23, -65); ctx.moveTo(-23, -89); ctx.lineTo(-23, -65); ctx.stroke();
  ctx.strokeStyle = '#688183'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -89, 30, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.fillStyle = '#163038'; ctx.beginPath(); ctx.moveTo(-45, -53); ctx.lineTo(-26, -77); ctx.lineTo(26, -77); ctx.lineTo(45, -53); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d5b46c'; ctx.lineWidth = 3; ctx.stroke();
  const glass = ctx.createLinearGradient(-36, 0, 36, 0); glass.addColorStop(0, '#735932'); glass.addColorStop(.35, '#f4c76e'); glass.addColorStop(.5, '#fff0b1'); glass.addColorStop(1, '#8e6533'); ctx.fillStyle = glass;
  ctx.beginPath(); ctx.moveTo(-35, -51); ctx.lineTo(35, -51); ctx.lineTo(31, 53); ctx.lineTo(-31, 53); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fbe5a155'; ctx.beginPath(); ctx.moveTo(-23, -43); ctx.lineTo(-10, -43); ctx.lineTo(-16, 42); ctx.lineTo(-28, 42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff1b8'; ctx.beginPath(); ctx.moveTo(0, 27); ctx.bezierCurveTo(-22, 11, 7, -8, 2, -31); ctx.bezierCurveTo(35, 5, 12, 14, 0, 27); ctx.fill();
  ctx.strokeStyle = '#2c3a32'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-38, -53); ctx.lineTo(-31, 55); ctx.moveTo(38, -53); ctx.lineTo(31, 55); ctx.moveTo(0, -52); ctx.lineTo(0, 54); ctx.stroke();
  ctx.strokeStyle = '#deb879'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-39, -53); ctx.lineTo(-32, 55); ctx.moveTo(39, -53); ctx.lineTo(32, 55); ctx.moveTo(0, -52); ctx.lineTo(0, 54); ctx.stroke();
  ctx.fillStyle = '#29413e'; ctx.fillRect(-41, 53, 82, 15); ctx.strokeStyle = '#d2af6a'; ctx.lineWidth = 3; ctx.strokeRect(-41, 53, 82, 15);
  ctx.fillStyle = '#ddbd7a'; ctx.fillRect(-31, 69, 62, 5); ctx.fillStyle = '#10252b'; ctx.fillRect(-24, 76, 48, 6);
  for (let i = 0; i < 7; i++) { const a = i * 2.399 + .3; const r = 95 + i * 11; ctx.fillStyle = i % 2 ? '#ecb76588' : '#f4d995'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 1.5 : 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function menu(ctx, app, phase, buttons) {
  const shade = ctx.createLinearGradient(0, 0, 1280, 0); shade.addColorStop(0, '#07192360'); shade.addColorStop(.4, '#0a202ba0'); shade.addColorStop(.43, '#0b2029'); shade.addColorStop(1, '#0b2029'); ctx.fillStyle = shade; ctx.fillRect(0, 0, 1280, 720);
  const masthead = ctx.createLinearGradient(0, 0, 0, 228); masthead.addColorStop(0, '#0b2029'); masthead.addColorStop(.64, '#0b2029f8'); masthead.addColorStop(1, '#0b202900'); ctx.fillStyle = masthead; ctx.fillRect(0, 0, 550, 228);
  const kitShade = ctx.createLinearGradient(0, 584, 0, 720); kitShade.addColorStop(0, '#0b202900'); kitShade.addColorStop(.27, '#0b2029d9'); kitShade.addColorStop(1, '#0b2029'); ctx.fillStyle = kitShade; ctx.fillRect(0, 584, 550, 136);
  ctx.fillStyle = '#ffffff02'; for (let i = 0; i < 720; i += 4) ctx.fillRect(0, i, 1280, 1);
  tracked(ctx, 'A MAZE BENEATH THE TIDE', 59, 57, MINT, 10, 3);
  ctx.fillStyle = CREAM; ctx.font = '58px Georgia, serif'; ctx.fillText('LANTERNFALL', 55, 122);
  rule(ctx, 60, 146, 446, '#8a7751');
  ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = '#b7c8c0'; ctx.fillText('A keeper. A lantern. A way home.', 61, 180);
  drawTitleLantern(ctx, 286, 358, 1.35, phase);
  tracked(ctx, 'KEEP THE LIGHT. FIND THE WAY.', 286, 526, GOLD, 10, 1.8, true);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#b2c3be'; ctx.textAlign = 'center';
  ctx.fillText('Five sunken depths lie between Wren', 286, 552); ctx.fillText('and the last light of a drowned city.', 286, 573); ctx.textAlign = 'left';
  rule(ctx, 61, 596, 445);
  tracked(ctx, 'YOUR KEEPER’S KIT', 62, 620, MUTED, 9, 1.6);
  ctx.font = '12px ui-monospace, monospace'; ctx.fillStyle = '#c2d0c6';
  ctx.fillText('WASD / ARROWS  move     CLICK  find a path', 62, 643);
  ctx.fillText('Q  flare   E  chalk   SHIFT  dash   T  thread', 62, 663);
  ctx.fillStyle = '#728e93'; ctx.fillText('P  pause   H  field guide   M  mute', 62, 685);
  ctx.strokeStyle = '#3a5354'; ctx.beginPath(); ctx.moveTo(550.5, 38); ctx.lineTo(550.5, 683); ctx.stroke();
  tracked(ctx, 'THE DESCENT', 594, 60, GOLD, 12, 2.7);
  ctx.fillStyle = CREAM; ctx.font = '28px Georgia, serif'; ctx.fillText('Choose your depth', 594, 99);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = MUTED; ctx.fillText('Your map begins empty. Your courage need not.', 595, 126);
  const unlocked = app.progress?.unlocked ?? 0;
  for (let i = 0; i < DEPTHS.length; i++) {
    const d = DEPTHS[i], x = 594, y = 151 + i * 98, w = 626, h = 85;
    const available = i <= unlocked, best = app.progress?.bests?.[i];
    ctx.fillStyle = available ? (i === unlocked ? '#173b40' : '#122f37') : '#102830'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = i === unlocked ? '#ac9562' : '#304b51'; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
    ctx.fillStyle = i === unlocked ? '#d2b474' : '#3e6265'; ctx.fillRect(x, y, 3, h);
    tracked(ctx, String(i + 1).padStart(2, '0'), x + 17, y + 34, available ? GOLD : '#638186', 18, 1);
    ctx.fillStyle = available ? CREAM : '#7c9698'; ctx.font = '22px Georgia, serif'; ctx.fillText(d.name, x + 66, y + 31);
    tracked(ctx, `${d.width} × ${d.height}  /  ${d.wisps ? `${d.wisps} WISP${d.wisps > 1 ? 'S' : ''}` : 'A QUIET BEGINNING'}  /  ${d.keys} SEAL${d.keys > 1 ? 'S' : ''}`, x + 67, y + 56, available ? MUTED : '#5e7b80', 8, .7);
    if (best) {
      for (let j = 0; j < 3; j++) star(ctx, x + 473 + j * 17, y + 27, 6, j < best.stars);
      ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = GOLD; ctx.fillText(`BEST ${formatTime(best.time)}`, x + 462, y + 56);
    } else if (!available) {
      lock(ctx, x + 567, y + 32); tracked(ctx, 'SEALED', x + 531, y + 65, '#638185', 8, 1);
    } else { tracked(ctx, 'DESCEND', x + 506, y + 43, GOLD, 10, 1); ctx.fillStyle = GOLD; ctx.font = '21px Georgia, serif'; ctx.fillText('›', x + 596, y + 45); }
    if (available) buttons.push({ id: 'depth', depth: i, x, y, w, h });
  }
  rule(ctx, 595, 655, 624);
  tracked(ctx, `WORLD SEED  ${app.seed}`, 595, 681, '#739498', 9, 1.2);
  tracked(ctx, 'A NEW PATH. THE SAME PROMISE.', 1090, 681, '#739498', 8, 1, true);
  ctx.font = '9px ui-monospace, monospace'; ctx.fillStyle = '#739498'; ctx.textAlign = 'right'; ctx.fillText('PROGRESS SAVES ON THIS DEVICE', 1219, 704); ctx.textAlign = 'left';
}

function modalBase(ctx, x, y, w, h) {
  ctx.fillStyle = '#06131bd9'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#102a32f5'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8b7b55'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  ctx.strokeStyle = '#345459'; ctx.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15);
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + dx * 18, cy + dy * 2); ctx.lineTo(cx + dx * 2, cy + dy * 2); ctx.lineTo(cx + dx * 2, cy + dy * 18); ctx.stroke();
  }
}

function help(ctx, buttons) {
  modalBase(ctx, 262, 58, 756, 606);
  tracked(ctx, 'NOTES FROM A LANTERN-KEEPER', 640, 105, GOLD, 11, 2, true);
  ctx.font = '40px Georgia, serif'; ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.fillText('A light in the labyrinth', 640, 154); ctx.textAlign = 'left';
  const rows = [
    ['WASD / ARROWS', 'Move. The golden thread remembers your recent path.'],
    ['CLICK A CORRIDOR', 'Walk the dotted route. Any key takes back control.'],
    ['SHIFT', 'Dash while your stamina lasts. Slip past spirits.'],
    ['Q  FLARE', 'Reveal distant turns and drive the wisps away.'],
    ['E  CHALK', 'Leave a rune at a junction. Find it on your map.'],
    ['T / P / R / M', 'Thread / pause / restart depth / mute.'],
  ];
  rows.forEach(([key, text], i) => { const y = 202 + i * 45; tracked(ctx, key, 304, y, MINT, 10, .5); ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#c3d1c8'; ctx.fillText(text, 489, y); });
  rule(ctx, 304, 473, 672);
  ctx.fillStyle = GOLD; ctx.font = '18px Georgia, serif'; ctx.fillText('The rules of the deep', 304, 505);
  ctx.fillStyle = MUTED; ctx.font = '14px Georgia, serif'; ctx.fillText('Find brass keys in side passages. They open matching gates.', 304, 532);
  ctx.fillText('Embers reward dead ends. Oil keeps you quick. Spirits steal oil and 5 seconds.', 304, 555);
  ctx.fillText('The emerald portal ends each depth. Follow its gold beacon on your map.', 304, 578);
  button(ctx, buttons, 'close-help', 'KEEP THE LIGHT', 505, 601, 270, 40, true);
}

function pause(ctx, app, buttons) {
  modalBase(ctx, 390, 160, 500, 401);
  tracked(ctx, 'THE CITY CAN WAIT', 640, 214, GOLD, 11, 2, true);
  ctx.textAlign = 'center'; ctx.font = '49px Georgia, serif'; ctx.fillStyle = CREAM; ctx.fillText('A moment of light', 640, 278);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = MUTED; ctx.fillText('Your lantern rests. Your time stands still.', 640, 314); ctx.textAlign = 'left';
  button(ctx, buttons, 'resume', 'RETURN TO THE MAZE', 437, 350, 406, 48, true);
  button(ctx, buttons, 'restart', 'RESTART DEPTH', 437, 413, 196, 42);
  button(ctx, buttons, 'menu', 'DEPTH SELECT', 647, 413, 196, 42);
  tracked(ctx, 'P / ESC  TO RESUME', 640, 512, '#789a9c', 10, 1.5, true);
}

function metric(ctx, x, y, label, value, sub = '') {
  tracked(ctx, label, x, y, MUTED, 10, 1.3, true);
  ctx.textAlign = 'center'; ctx.font = '32px ui-monospace, monospace'; ctx.fillStyle = CREAM; ctx.fillText(String(value), x, y + 41);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#799b9a'; ctx.fillText(sub, x, y + 64); ctx.textAlign = 'left';
}

function summary(ctx, app, buttons) {
  const s = app.summary || app.run, stars = s.stars ?? 3;
  modalBase(ctx, 260, 71, 760, 578);
  tracked(ctx, 'ANOTHER LIGHT IN THE DEEP', 640, 116, MINT, 11, 2, true);
  for (let i = 0; i < 3; i++) star(ctx, 582 + i * 58, 172, 22, i < stars);
  ctx.textAlign = 'center'; ctx.fillStyle = CREAM; ctx.font = '39px Georgia, serif'; ctx.fillText('Depth illuminated', 640, 248);
  ctx.font = '20px Georgia, serif'; ctx.fillStyle = GOLD; ctx.fillText(app.run.config.name, 640, 281); ctx.textAlign = 'left';
  rule(ctx, 305, 310, 670);
  metric(ctx, 418, 345, 'RUN TIME', formatTime(s.time), `Par ${formatTime(app.run.config.par)}`);
  metric(ctx, 640, 345, 'FOOTSTEPS', s.steps, 'Every turn remembered');
  metric(ctx, 862, 345, 'EMBER SHARDS', `${s.shards}/${s.shardTotal ?? app.run.shardTotal}`, 'Detours made worthwhile');
  tracked(ctx, `${String(s.score).padStart(4, '0')} POINTS   ·   ${s.dodged || 0} WISPS EVADED`, 640, 469, GOLD, 11, 1.3, true);
  button(ctx, buttons, 'next', 'DESCEND TO THE NEXT DEPTH', 423, 511, 434, 49, true);
  button(ctx, buttons, 'menu', 'RETURN TO THE SURFACE', 480, 578, 320, 37);
}

function victory(ctx, app, phase, buttons) {
  const t = app.totals || { time: 1482, steps: 2407, shards: 58, stars: 14, score: 12650 };
  const veil = ctx.createLinearGradient(0, 0, 1280, 0); veil.addColorStop(0, '#07192480'); veil.addColorStop(.58, '#071924bb'); veil.addColorStop(.7, '#0b2029'); veil.addColorStop(1, '#0b2029'); ctx.fillStyle = veil; ctx.fillRect(0, 0, 1280, 720);
  const topVeil = ctx.createLinearGradient(0, 0, 0, 110); topVeil.addColorStop(0, '#0b2029'); topVeil.addColorStop(.6, '#0b2029f8'); topVeil.addColorStop(1, '#0b202900'); ctx.fillStyle = topVeil; ctx.fillRect(0, 0, 1280, 110);
  ctx.save(); ctx.globalAlpha = .55; drawTitleLantern(ctx, 1134, 267, .84, phase); ctx.restore();
  tracked(ctx, 'THE LAST LIGHT', 1134, 372, '#a5b697', 8, 1.5, true);
  rule(ctx, 1073, 389, 122, '#596d5366');
  const glow = ctx.createRadialGradient(640, 275, 0, 640, 275, 500); glow.addColorStop(0, '#68dbae35'); glow.addColorStop(.5, '#c5ac4420'); glow.addColorStop(1, '#10202b00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 85; i++) {
    const x = (i * 137.508 + 37) % 1280, y = (i * 73.271 + Math.sin(i) * 22 + phase * (i % 3 + 1)) % 720;
    ctx.fillStyle = i % 3 ? '#e9c47977' : '#9ef2c7aa'; ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.7); ctx.fillRect(-1, -3, i % 2 ? 2 : 3, i % 2 ? 4 : 6); ctx.restore();
  }
  ctx.strokeStyle = '#a4ba8f55'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(640, 278, 218, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 278, 228, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  tracked(ctx, 'LANTERNFALL', 640, 31, CREAM, 15, 3.5, true);
  tracked(ctx, 'FIVE DEPTHS. ONE UNBROKEN FLAME.', 640, 71, MINT, 11, 2.5, true);
  for (let i = 0; i < 3; i++) { ctx.shadowBlur = 23; ctx.shadowColor = '#efcb6f77'; star(ctx, 562 + i * 78, i === 1 ? 137 : 151, i === 1 ? 31 : 23, true); ctx.shadowBlur = 0; }
  ctx.fillStyle = CREAM; ctx.font = '51px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('The Heart Lantern', 640, 245);
  ctx.font = 'italic 49px Georgia, serif'; ctx.fillStyle = '#e8cb83'; ctx.fillText('burns again.', 640, 303);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#b9cfc3'; ctx.fillText('Wren’s small light has brought the drowned city home.', 640, 349); ctx.textAlign = 'left';
  rule(ctx, 246, 383, 788, '#8d9b6b66');
  ctx.fillStyle = '#102b32ed'; ctx.fillRect(246, 399, 788, 165);
  ctx.strokeStyle = '#43615c'; ctx.strokeRect(246.5, 399.5, 787, 164);
  for (let i = 1; i < 4; i++) { ctx.strokeStyle = '#36564f'; ctx.beginPath(); ctx.moveTo(246 + i * 197, 418); ctx.lineTo(246 + i * 197, 499); ctx.stroke(); }
  metric(ctx, 337, 419, 'TOTAL TIME', formatTime(t.time), 'From the first sunken step');
  metric(ctx, 539, 419, 'FOOTSTEPS', t.steps, 'A thread through the dark');
  metric(ctx, 741, 419, 'SHARDS', t.shards, 'Small fires, carried home');
  metric(ctx, 943, 419, 'STARS', `${t.stars}/15`, 'A keeper’s constellation');
  tracked(ctx, `CAMPAIGN SCORE  ${Number(t.score).toLocaleString('en-US')}`, 640, 543, GOLD, 13, 2, true);
  button(ctx, buttons, 'replay', 'CARRY THE LIGHT AGAIN', 374, 582, 316, 49, true);
  button(ctx, buttons, 'menu', 'DEPTH SELECT', 710, 582, 196, 49);
  tracked(ctx, 'THE WAY WAS ALWAYS WORTH FINDING.', 640, 678, '#8daca8', 9, 2, true);
}

export function renderScreen(ctx, app, phase) {
  const buttons = [];
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowBlur = 0;
  if (app.screen === 'menu') menu(ctx, app, phase, buttons);
  if (app.screen === 'pause') pause(ctx, app, buttons);
  if (app.screen === 'help') help(ctx, buttons);
  if (app.screen === 'summary') summary(ctx, app, buttons);
  if (app.screen === 'victory') victory(ctx, app, phase, buttons);
  ctx.restore();
  return buttons;
}
