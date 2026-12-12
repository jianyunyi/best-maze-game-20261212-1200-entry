// Paints the drowned city, its inhabitants, and the keeper's shifting lantern light.
import { TILE, VIEW_W, HEIGHT } from './config.js';

const TAU = Math.PI * 2;
const stoneNoise = (x, y, salt = 0) => {
  let n = Math.imul(x + 417, 374761393) ^ Math.imul(y + 919, 668265263) ^ Math.imul(salt + 7, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

function disk(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

function glow(ctx, x, y, r, inner, middle = 'rgba(255,180,74,.06)') {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, inner); g.addColorStop(.38, middle); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawFloor(ctx, x, y, seed) {
  const px = x * TILE, py = y * TILE;
  const n = stoneNoise(x, y, seed);
  ctx.fillStyle = n > .55 ? '#203c45' : n > .2 ? '#1b343e' : '#233d42';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = '#2e4850'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
  ctx.strokeStyle = 'rgba(7,17,26,.62)';
  ctx.beginPath(); ctx.moveTo(px + 4, py + TILE - 5); ctx.lineTo(px + TILE - 5, py + TILE - 5); ctx.stroke();
  if (n < .33) {
    ctx.strokeStyle = 'rgba(6,15,24,.62)';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 22); ctx.lineTo(px + 24, py + 29);
    ctx.lineTo(px + 27, py + 43); ctx.moveTo(px + 24, py + 29); ctx.lineTo(px + 37, py + 27); ctx.stroke();
  }
  if (n > .70) {
    ctx.fillStyle = 'rgba(39,83,91,.3)';
    ctx.beginPath(); ctx.ellipse(px + 35, py + 41, 20, 8, -.25, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(105,165,164,.24)';
    ctx.beginPath(); ctx.moveTo(px + 25, py + 39); ctx.lineTo(px + 42, py + 37); ctx.stroke();
    ctx.strokeStyle = 'rgba(105,165,164,.12)';
    ctx.beginPath(); ctx.moveTo(px + 34, py + 44); ctx.lineTo(px + 48, py + 42); ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const u = stoneNoise(x, y, i + 91);
    ctx.fillStyle = i === 0 ? '#31434a' : '#0c202c';
    ctx.fillRect(px + 7 + u * 47, py + 10 + stoneNoise(y, x, i + 23) * 43, 1.5, 1.5);
  }
}

function drawWall(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  const n = stoneNoise(x, y, 7);
  ctx.fillStyle = '#091a26'; ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = n > .5 ? '#3b5d66' : '#33545f';
  ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 19);
  ctx.fillStyle = '#213c49'; ctx.fillRect(px + 1, py + TILE - 19, TILE - 2, 18);
  ctx.fillStyle = '#587b7b'; ctx.fillRect(px + 2, py + 1, TILE - 4, 3);
  ctx.fillStyle = '#456975'; ctx.fillRect(px + 1, py + 4, 2, TILE - 24);
  ctx.fillStyle = '#10232f'; ctx.fillRect(px + TILE - 3, py + 4, 2, TILE - 6);
  ctx.fillStyle = 'rgba(7,18,27,.6)'; ctx.fillRect(px + 2, py + TILE - 20, TILE - 4, 3);
  ctx.strokeStyle = 'rgba(11,29,39,.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px + 2, py + 25); ctx.lineTo(px + TILE - 3, py + 25);
  ctx.moveTo(px + 22 + (x % 2) * 14, py + 4); ctx.lineTo(px + 22 + (x % 2) * 14, py + 25);
  ctx.moveTo(px + 41 - (y % 2) * 17, py + 26); ctx.lineTo(px + 41 - (y % 2) * 17, py + 43); ctx.stroke();
  ctx.strokeStyle = 'rgba(115,149,145,.38)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px + 5, py + 27); ctx.lineTo(px + TILE - 5, py + 27); ctx.stroke();
  if (n > .42) {
    for (let i = 0; i < 6; i++) {
      const tx = stoneNoise(x, y, i + 30), ty = stoneNoise(y, x, i + 40);
      ctx.fillStyle = ['#456f61', '#557c65', '#345f57'][i % 3];
      ctx.fillRect(px + 4 + tx * 48, py + 5 + ty * 32, 2 + tx * 5, 2 + ty * 3);
    }
  }
  if (n > .85) {
    ctx.strokeStyle = '#3b5b54';
    ctx.beginPath(); ctx.moveTo(px + 14, py + 38); ctx.quadraticCurveTo(px + 18, py + 51, px + 11, py + 57); ctx.stroke();
    ctx.fillStyle = '#46634e'; ctx.fillRect(px + 11, py + 45, 5, 3);
  }
}

function drawEntrance(ctx, entrance) {
  const x = (entrance.x + .5) * TILE, y = (entrance.y + .5) * TILE;
  ctx.strokeStyle = 'rgba(150,167,152,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - 19 + i * 3, y - 19 + i * 10);
    ctx.lineTo(x + 19 - i * 3, y - 19 + i * 10); ctx.stroke();
  }
}

function drawPortal(ctx, exit, phase, victory = false) {
  const x = (exit.x + .5) * TILE, y = (exit.y + .5) * TILE;
  glow(ctx, x, y - 12, victory ? 280 : 200, 'rgba(111,255,180,.42)', 'rgba(31,187,145,.16)');
  ctx.save(); ctx.translate(x, y + 25);
  ctx.fillStyle = 'rgba(94,222,167,.1)'; ctx.beginPath(); ctx.ellipse(0, 0, 54, 21, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(242,218,137,.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 43, 16, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,128,.27)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 48, 20, 0, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    ctx.fillStyle = 'rgba(246,226,153,.85)';
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 51, Math.sin(a) * 21);
    ctx.lineTo(Math.cos(a + .045) * 56, Math.sin(a + .045) * 24);
    ctx.lineTo(Math.cos(a - .045) * 56, Math.sin(a - .045) * 24); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const beam = ctx.createLinearGradient(x, y - 230, x, y + 25);
  beam.addColorStop(0, 'rgba(74,239,178,0)'); beam.addColorStop(.75, 'rgba(93,255,187,.16)'); beam.addColorStop(1, 'rgba(150,255,196,.4)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x - 22, y - 210); ctx.lineTo(x + 22, y - 210);
  ctx.lineTo(x + 14, y + 19); ctx.lineTo(x - 14, y + 19); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a1c24'; ctx.beginPath(); ctx.ellipse(x, y + 23, 30, 11, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1b3437'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(x - 23, y + 19); ctx.lineTo(x - 23, y - 16);
  ctx.arc(x, y - 16, 23, Math.PI, TAU); ctx.lineTo(x + 23, y + 19); ctx.stroke();
  ctx.strokeStyle = '#819e86'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = '#d2d6a5'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 27, y + 17); ctx.lineTo(x - 27, y - 16);
  ctx.arc(x, y - 16, 27, Math.PI, TAU); ctx.lineTo(x + 27, y + 17); ctx.stroke();
  const fill = ctx.createRadialGradient(x, y - 12, 2, x, y - 12, 37);
  fill.addColorStop(0, '#efffc8'); fill.addColorStop(.23, '#b6ffd7'); fill.addColorStop(.7, '#34b98e'); fill.addColorStop(1, '#105c57');
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x - 17, y + 19); ctx.lineTo(x - 17, y - 16);
  ctx.arc(x, y - 16, 17, Math.PI, TAU); ctx.lineTo(x + 17, y + 19); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(x - 18, y - 36, 36, 56); ctx.clip();
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(200,255,190,${.13 + i * .035})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x + Math.sin(phase * .7 + i) * 4, y - 9 + Math.cos(phase + i) * 10, 6 + i * 2.2, 9 + i * 4.5, phase * .35 + i * .4, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#d7bf71'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + i * Math.PI / 6;
    const rx = x + Math.cos(a) * 27, ry = y - 16 + Math.sin(a) * 27;
    ctx.beginPath(); ctx.moveTo(rx - 2, ry - 2); ctx.lineTo(rx + 2, ry + 2); ctx.stroke();
  }
  ctx.fillStyle = '#c8c98e'; ctx.fillRect(x - 30, y + 18, 60, 6);
  ctx.fillStyle = '#35584b'; ctx.fillRect(x - 34, y + 24, 68, 5);
  for (let i = 0; i < 15; i++) {
    const q = (phase * .2 + i * .137) % 1;
    const mx = x + Math.sin(i * 6.3 + phase * .35) * (22 + i), my = y + 20 - q * 135;
    disk(ctx, mx, my, i % 4 === 0 ? 2 : 1, `rgba(205,255,169,${(1 - q) * .7})`);
  }
}

function drawItem(ctx, item, phase) {
  const x = (item.x + .5) * TILE, y = (item.y + .5) * TILE + Math.sin(phase * 2 + item.x) * 2;
  ctx.save();
  if (item.type === 'shard') {
    glow(ctx, x, y, 34, 'rgba(255,141,47,.25)', 'rgba(255,152,52,.06)');
    ctx.fillStyle = '#592f26'; ctx.beginPath(); ctx.ellipse(x, y + 13, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e47a37'; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 8, y - 2); ctx.lineTo(x + 4, y + 10); ctx.lineTo(x - 5, y + 8); ctx.lineTo(x - 8, y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe49a'; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 3, y - 1); ctx.lineTo(x - 3, y + 7); ctx.lineTo(x - 5, y - 1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,154,.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 15, y - 10); ctx.lineTo(x - 11, y - 10); ctx.moveTo(x - 13, y - 12); ctx.lineTo(x - 13, y - 8); ctx.stroke();
  } else if (item.type === 'key') {
    glow(ctx, x, y, 46, 'rgba(255,211,102,.24)', 'rgba(246,180,57,.04)');
    ctx.translate(x, y); ctx.rotate(-.45);
    ctx.strokeStyle = '#8b5e35'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-6, -5, 7, 0, TAU); ctx.moveTo(-1, 0); ctx.lineTo(13, 14); ctx.stroke();
    ctx.strokeStyle = '#ffd381'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, -6, 7, 0, TAU); ctx.moveTo(-1, 0); ctx.lineTo(14, 14); ctx.moveTo(9, 9); ctx.lineTo(13, 5); ctx.moveTo(12, 12); ctx.lineTo(16, 8); ctx.stroke();
    disk(ctx, -9, -9, 1.5, '#fff1b5');
  } else {
    glow(ctx, x, y, 30, 'rgba(244,188,79,.14)', 'rgba(235,153,54,.03)');
    ctx.fillStyle = '#161f25'; ctx.beginPath(); ctx.ellipse(x, y + 13, 13, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#48636a'; ctx.beginPath(); ctx.roundRect(x - 9, y - 7, 18, 22, 5); ctx.fill();
    ctx.fillStyle = '#cba454'; ctx.beginPath(); ctx.roundRect(x - 6, y + 1, 12, 11, 3); ctx.fill();
    ctx.fillStyle = '#d6b476'; ctx.fillRect(x - 5, y - 12, 10, 6); ctx.fillStyle = '#6c4b34'; ctx.fillRect(x - 4, y - 15, 8, 4);
    ctx.strokeStyle = '#a5c4bb'; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x - 5, y + 6); ctx.stroke();
    ctx.fillStyle = '#ffdda0'; ctx.fillRect(x - 2, y + 3, 4, 5);
  }
  ctx.restore();
}

function drawGate(ctx, gate, phase) {
  const x = gate.x * TILE, y = gate.y * TILE;
  if (gate.open) {
    ctx.fillStyle = '#6c6342'; ctx.fillRect(x + 3, y + 10, 4, 42); ctx.fillRect(x + TILE - 7, y + 10, 4, 42); return;
  }
  glow(ctx, x + TILE / 2, y + TILE / 2, 48, 'rgba(236,164,72,.09)', 'rgba(236,164,72,.02)');
  ctx.fillStyle = '#12232b'; ctx.fillRect(x + 3, y + 5, TILE - 6, 10);
  ctx.strokeStyle = '#4f5140'; ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const bx = x + 10 + i * 9; ctx.beginPath(); ctx.moveTo(bx, y + 9); ctx.lineTo(bx, y + 54); ctx.stroke();
    ctx.strokeStyle = '#a38b55'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - 1, y + 10); ctx.lineTo(bx - 1, y + 52); ctx.stroke(); ctx.strokeStyle = '#4f5140'; ctx.lineWidth = 5;
  }
  ctx.fillStyle = '#625c3c'; ctx.fillRect(x + 5, y + 21, TILE - 10, 5); ctx.fillRect(x + 5, y + 44, TILE - 10, 5);
  ctx.fillStyle = '#b49050'; ctx.beginPath(); ctx.roundRect(x + 23, y + 25, 18, 19, 3); ctx.fill();
  ctx.strokeStyle = '#f3d28c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 32, y + 27, 6, Math.PI, TAU); ctx.stroke();
  disk(ctx, x + 32, y + 32, 2, '#29332d'); ctx.fillStyle = '#29332d'; ctx.fillRect(x + 31, y + 32, 2, 6);
}

function drawThreadAndChalk(ctx, run) {
  if (run.showThread && run.thread.length > 1) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(210,161,77,.09)'; ctx.lineWidth = 7; ctx.beginPath();
    run.thread.forEach((p, i) => i ? ctx.lineTo(p.x * TILE, p.y * TILE + 7) : ctx.moveTo(p.x * TILE, p.y * TILE + 7)); ctx.stroke();
    ctx.strokeStyle = 'rgba(229,183,91,.49)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  for (const mark of run.marks) {
    const x = (mark.x + (Number.isInteger(mark.x) ? .5 : 0)) * TILE;
    const y = (mark.y + (Number.isInteger(mark.y) ? .5 : 0)) * TILE;
    ctx.save(); ctx.translate(x, y); ctx.rotate(mark.angle || 0);
    ctx.strokeStyle = 'rgba(216,219,183,.8)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.lineTo(4, -7); ctx.moveTo(11, 0); ctx.lineTo(4, 7);
    ctx.moveTo(-12, 7); ctx.lineTo(-8, 11); ctx.stroke(); ctx.restore();
  }
}

function drawWisp(ctx, wisp, player, phase, index) {
  const x = wisp.x * TILE, y = wisp.y * TILE + Math.sin(phase * 2 + index) * 3;
  glow(ctx, x, y, 78, 'rgba(150,209,255,.22)', 'rgba(108,130,218,.07)');
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(148,187,230,${.12 + i * .06})`; ctx.lineWidth = 5 - i;
    ctx.beginPath(); ctx.moveTo(x + (i - 1.5) * 5, y + 5);
    ctx.bezierCurveTo(x - 20 + i * 10, y + 20, x + Math.sin(phase * 2 + i) * 20, y + 23, x - 4 + Math.cos(phase + i) * 14, y + 37 + i * 3); ctx.stroke();
  }
  const core = ctx.createRadialGradient(x - 4, y - 5, 0, x, y, 17);
  core.addColorStop(0, '#e2ffff'); core.addColorStop(.45, '#9ad9e4'); core.addColorStop(1, 'rgba(123,128,215,.18)');
  ctx.fillStyle = core; ctx.beginPath(); ctx.ellipse(x, y, 15, 18, Math.sin(phase) * .12, 0, TAU); ctx.fill();
  const look = Math.max(-2, Math.min(2, (player.x * TILE - x) / 80));
  ctx.fillStyle = '#283853'; ctx.beginPath(); ctx.ellipse(x - 5 + look, y - 1, 2.3, 3.8, 0, 0, TAU); ctx.ellipse(x + 5 + look, y - 1, 2.3, 3.8, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(208,234,255,.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y - 2, 19, 3.8, 5.5); ctx.stroke();
}

function drawPlayer(ctx, player, phase) {
  const moving = player.moving || Math.hypot(player.vx || 0, player.vy || 0) > .1;
  const bob = moving ? Math.sin(phase * 15) * 1.8 : Math.sin(phase * 2) * .6;
  const x = player.x * TILE, y = player.y * TILE + bob;
  const facing = player.facing < 0 ? -1 : 1;
  const swing = Math.sin(phase * (moving ? 12 : 2)) * (moving ? 3 : 1);
  if (player.dashing) {
    const vx = player.vx || facing, vy = player.vy || 0, length = Math.hypot(vx, vy) || 1;
    for (let i = 5; i > 0; i--) {
      const tx = x - vx / length * i * 13, ty = y - vy / length * i * 13;
      ctx.fillStyle = `rgba(247,171,87,${.025 + (5 - i) * .018})`;
      ctx.beginPath(); ctx.ellipse(tx, ty + 1, 10 + i, 20 - i, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,220,137,${.13 - i * .018})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(tx, ty + 8); ctx.lineTo(tx - vx / length * 17, ty + 8 - vy / length * 17); ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(3,9,16,.55)'; ctx.beginPath(); ctx.ellipse(0, 19 - bob, 17, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#17222a'; ctx.fillRect(-9, 11, 6, 12); ctx.fillRect(4, 10, 6, 13);
  ctx.fillStyle = '#9d4a3b'; ctx.beginPath(); ctx.moveTo(-10, -8); ctx.quadraticCurveTo(-10, 4, -16 - swing * .3, 17);
  ctx.quadraticCurveTo(0, 23, 15 + swing * .3, 17); ctx.lineTo(9, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bc6244'; ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-12, 16); ctx.lineTo(-3, 19); ctx.lineTo(-1, -4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d48353'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, 3); ctx.lineTo(-11, 15); ctx.stroke();
  ctx.fillStyle = '#73382e'; ctx.beginPath(); ctx.moveTo(5, -3); ctx.lineTo(10, 17); ctx.lineTo(15, 17); ctx.lineTo(9, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c16544'; ctx.beginPath(); ctx.moveTo(-12, -7); ctx.quadraticCurveTo(-13, -25, 0, -27);
  ctx.quadraticCurveTo(13, -23, 13, -7); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e1905c'; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-7, -24, 0, -24); ctx.quadraticCurveTo(8, -22, 10, -11);
  ctx.quadraticCurveTo(0, -18, -10, -10); ctx.fill();
  ctx.fillStyle = '#2a2830'; ctx.beginPath(); ctx.ellipse(facing * 2, -10, 8, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d49d70'; ctx.fillRect(facing * 3, -10, 4, 6);
  ctx.fillStyle = '#f4d7a1'; ctx.fillRect(facing * 5, -11, 2, 2);
  ctx.fillStyle = '#e2a775'; ctx.beginPath(); ctx.arc(facing * 15, 3, 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#d99560'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(facing * 9, -1); ctx.lineTo(facing * 16, 5); ctx.stroke();
  const lx = facing * 21 + swing * .4, ly = 11 + swing * .3;
  ctx.strokeStyle = '#d7b87a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(lx, ly - 7, 4, Math.PI, TAU); ctx.stroke();
  glow(ctx, lx, ly, 65, 'rgba(255,200,103,.22)', 'rgba(251,178,64,.05)');
  ctx.fillStyle = '#835c36'; ctx.fillRect(lx - 6, ly - 7, 12, 17);
  ctx.fillStyle = '#ffdc89'; ctx.fillRect(lx - 4, ly - 5, 8, 12);
  ctx.fillStyle = '#fff3bf'; ctx.fillRect(lx - 2, ly - 3, 3, 8);
  ctx.fillStyle = '#a9824d'; ctx.fillRect(lx - 7, ly - 8, 14, 3); ctx.fillRect(lx - 7, ly + 8, 14, 3);
  ctx.strokeStyle = '#9c7442'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(lx, ly - 5); ctx.lineTo(lx, ly + 7); ctx.stroke();
  if (player.invulnerable > 0) {
    ctx.strokeStyle = 'rgba(255,214,147,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 23, 29, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

let lightCanvas, lightContext;
function drawDarkness(ctx, run, phase) {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas'); lightCanvas.width = VIEW_W; lightCanvas.height = HEIGHT;
    lightContext = lightCanvas.getContext('2d');
  }
  const lc = lightContext, px = run.player.x * TILE - run.camera.x, py = run.player.y * TILE - run.camera.y;
  lc.clearRect(0, 0, VIEW_W, HEIGHT); lc.fillStyle = 'rgba(2,8,19,.43)'; lc.fillRect(0, 0, VIEW_W, HEIGHT);
  const radius = run.flareTime > 0 ? 420 : 125 + run.oil * 1.8;
  lc.globalCompositeOperation = 'destination-out';
  const g = lc.createRadialGradient(px, py, 20, px, py, radius);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.33, 'rgba(0,0,0,.93)'); g.addColorStop(.72, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  lc.fillStyle = g; lc.fillRect(0, 0, VIEW_W, HEIGHT); lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  glow(ctx, px + 13, py + 4, radius, 'rgba(255,190,91,.27)', 'rgba(255,167,61,.11)');
  glow(ctx, px + (run.player.facing < 0 ? -21 : 21), py + 11, 82, 'rgba(255,220,139,.2)', 'rgba(255,169,67,.06)');
  ctx.restore();
  if (run.flareTime > 0) {
    const age = Math.max(0, 4 - run.flareTime), r = Math.min(330, 75 + age * 90);
    glow(ctx, px, py, 460, 'rgba(255,231,157,.13)', 'rgba(242,159,78,.04)');
    ctx.strokeStyle = 'rgba(255,219,139,.54)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,192,108,.18)'; ctx.lineWidth = 8; ctx.stroke();
    for (let i = 0; i < 32; i++) {
      const a = i * TAU / 32 + phase * .07, rr = r + Math.sin(i * 7) * 9;
      disk(ctx, px + Math.cos(a) * rr, py + Math.sin(a) * rr, i % 4 === 0 ? 2.3 : 1.1, 'rgba(255,222,151,.8)');
    }
  }
  const v = ctx.createRadialGradient(VIEW_W * .48, HEIGHT * .48, HEIGHT * .3, VIEW_W * .5, HEIGHT * .5, HEIGHT * .84);
  v.addColorStop(0, 'rgba(2,8,18,0)'); v.addColorStop(1, 'rgba(2,7,17,.26)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW_W, HEIGHT);
}

function drawParticles(ctx, run, phase) {
  for (const p of run.particles || []) {
    ctx.globalAlpha = p.maxLife ? Math.max(0, Math.min(1, p.life / p.maxLife)) : .8;
    disk(ctx, p.x * TILE, p.y * TILE, p.size || 2, p.color || '#ffd38b');
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 28; i++) {
    const x = stoneNoise(i, 73, run.depthIndex) * VIEW_W + run.camera.x;
    const y = ((stoneNoise(i, 94, 3) * HEIGHT - phase * (2 + i % 3)) % HEIGHT + HEIGHT) % HEIGHT + run.camera.y;
    disk(ctx, x + Math.sin(phase + i) * 5, y, i % 5 ? .8 : 1.3, i % 3 ? 'rgba(161,191,177,.19)' : 'rgba(255,194,107,.48)');
  }
  for (const t of run.texts || []) {
    ctx.globalAlpha = t.maxLife ? Math.max(0, Math.min(1, t.life / t.maxLife)) : 1;
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#0c1520';
    ctx.fillText(t.text, t.x * TILE + 1, t.y * TILE - 24 + 1);
    ctx.fillStyle = t.color || '#ffe2a2'; ctx.fillText(t.text, t.x * TILE, t.y * TILE - 24);
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(ctx, run, phase, options = {}) {
  const { maze, camera } = run;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW_W, HEIGHT); ctx.clip();
  ctx.fillStyle = '#0b1826'; ctx.fillRect(0, 0, VIEW_W, HEIGHT);
  ctx.save(); ctx.translate(-camera.x, -camera.y);
  const minX = Math.max(0, Math.floor(camera.x / TILE)), maxX = Math.min(maze.width - 1, Math.ceil((camera.x + VIEW_W) / TILE));
  const minY = Math.max(0, Math.floor(camera.y / TILE)), maxY = Math.min(maze.height - 1, Math.ceil((camera.y + HEIGHT) / TILE));
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const floor = maze.grid[y * maze.width + x];
    if (floor) drawFloor(ctx, x, y, 0); else drawWall(ctx, x, y);
    if (!run.explored[y * maze.width + x] && !run.visible[y * maze.width + x]) {
      ctx.fillStyle = 'rgba(3,11,24,.18)'; ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  drawEntrance(ctx, maze.entrance); drawThreadAndChalk(ctx, run);
  const preview = run.previewPath || run.hoverPath || [];
  if (preview.length > 1) {
    ctx.strokeStyle = 'rgba(214,214,166,.42)'; ctx.lineWidth = 2; ctx.setLineDash([2, 9]); ctx.beginPath();
    preview.forEach((p, i) => i ? ctx.lineTo((p.x + .5) * TILE, (p.y + .5) * TILE) : ctx.moveTo((p.x + .5) * TILE, (p.y + .5) * TILE)); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const gate of maze.gates) drawGate(ctx, gate, phase);
  for (const item of maze.items) if (!item.collected && (run.explored[item.y * maze.width + item.x] || run.visible[item.y * maze.width + item.x] || options.reveal)) drawItem(ctx, item, phase);
  drawPlayer(ctx, run.player, phase); drawParticles(ctx, run, phase);
  ctx.restore(); drawDarkness(ctx, run, phase);
  // Spirits and the Heart's beacon emit their own light through the surrounding dark.
  ctx.save(); ctx.translate(-camera.x, -camera.y);
  drawPortal(ctx, maze.exit, phase, options.victory);
  for (const [i, wisp] of maze.wisps.entries()) {
    if (run.flareTime > 0 || Math.hypot(wisp.x - run.player.x, wisp.y - run.player.y) < 6 || options.reveal) drawWisp(ctx, wisp, run.player, phase, i);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(7,18,29,.81)'; ctx.beginPath(); ctx.roundRect(25, 24, 228, 51, 4); ctx.fill();
  ctx.fillStyle = '#9cb2b2'; ctx.font = '10px monospace'; ctx.textAlign = 'left'; ctx.fillText('BENEATH THE DROWNED CITY', 40, 44);
  ctx.fillStyle = '#e2d6b4'; ctx.font = '14px Georgia, serif'; ctx.fillText(`DESCENT  ${['I', 'II', 'III', 'IV', 'V'][run.depthIndex]}  /  THE KEEPER’S PATH`, 40, 63);
  if (run.oil < 22) {
    ctx.fillStyle = 'rgba(17,24,33,.88)'; ctx.beginPath(); ctx.roundRect(26, HEIGHT - 66, 307, 40, 4); ctx.fill();
    ctx.fillStyle = '#e4ab76'; ctx.font = '12px monospace'; ctx.fillText('◈  LOW OIL  ·  THE DARK IS LISTENING', 41, HEIGHT - 41);
  }
  ctx.restore();
}
