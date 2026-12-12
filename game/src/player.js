// Responsive movement, circular wall collision, resource tools, pickups and exploration.
import { lineOfSight } from './pathfinding.js';

export function isBlocked(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height || !maze.grid[y * maze.width + x]) return true;
  return maze.gates.some(gate => !gate.open && gate.x === x && gate.y === y);
}

export function canStand(maze, x, y, radius = .19) {
  for (let ty = Math.floor(y - radius); ty <= Math.floor(y + radius); ty++) {
    for (let tx = Math.floor(x - radius); tx <= Math.floor(x + radius); tx++) {
      if (!isBlocked(maze, tx, ty)) continue;
      const nx = Math.max(tx, Math.min(x, tx + 1));
      const ny = Math.max(ty, Math.min(y, ty + 1));
      if ((x - nx) ** 2 + (y - ny) ** 2 < radius ** 2) return false;
    }
  }
  return true;
}

export function revealAroundPlayer(run) {
  const { maze, player } = run;
  const radius = run.flareTime > 0 ? 7.5 : 2.6 + run.oil / 55;
  run.visible.fill(0);
  for (let y = Math.max(0, Math.floor(player.y - radius)); y < Math.min(maze.height, player.y + radius); y++) {
    for (let x = Math.max(0, Math.floor(player.x - radius)); x < Math.min(maze.width, player.x + radius); x++) {
      const distance = Math.hypot(x + .5 - player.x, y + .5 - player.y);
      if (distance < radius && (run.flareTime > 0 || lineOfSight(maze, player, { x: x + .5, y: y + .5 }))) {
        run.explored[y * maze.width + x] = 1;
        run.visible[y * maze.width + x] = 1;
      }
    }
  }
}

export function updatePlayer(run, input, dt, emit) {
  const { player, maze } = run;
  const keys = input.down;
  if (input.cancelPath) run.autoPath = [];
  let dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  let dy = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  if (!dx && !dy && run.autoPath.length) {
    const next = run.autoPath[0];
    dx = next.x + .5 - player.x; dy = next.y + .5 - player.y;
    if (Math.hypot(dx, dy) < .1) { run.autoPath.shift(); dx = 0; dy = 0; }
  }
  const length = Math.hypot(dx, dy);
  const dash = keys.has('shift') && player.stamina > 5 && length > 0;
  const speed = (run.oil > 0 ? 2.8 : 1.65) * (dash ? 1.85 : 1);
  if (length) { dx /= length; dy /= length; }
  const response = 1 - Math.exp(-dt * (length ? 30 : 40));
  player.vx += (dx * speed - player.vx) * response;
  player.vy += (dy * speed - player.vy) * response;
  if (Math.abs(player.vx) > .1) player.facing = Math.sign(player.vx);
  player.stamina = Math.max(0, Math.min(100, player.stamina + dt * (dash ? -42 : 25)));
  player.dashing = dash;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  run.flareTime = Math.max(0, run.flareTime - dt);
  run.oil = Math.max(0, run.oil - dt * run.config.drain * (dash ? 1.35 : 1));
  for (const gate of maze.gates) {
    if (!gate.open && run.keys.has(gate.keyId) && Math.hypot(player.x - gate.x - .5, player.y - gate.y - .5) < 1.45) {
      gate.open = true;
      emit('gate', gate.x + .5, gate.y + .5, 'UNSEALED');
    }
  }
  const oldX = player.x, oldY = player.y;
  const segments = Math.max(1, Math.ceil(speed * dt / .12));
  for (let i = 0; i < segments; i++) {
    const nx = player.x + player.vx * dt / segments;
    const ny = player.y + player.vy * dt / segments;
    if (canStand(maze, nx, player.y)) player.x = nx;
    if (canStand(maze, player.x, ny)) player.y = ny;
  }
  const moved = Math.hypot(player.x - oldX, player.y - oldY);
  player.moving = moved > .001;
  run.distanceWalked += moved;
  if (run.distanceWalked >= .45) {
    run.steps++; run.distanceWalked -= .45;
    if (run.steps % 2 === 0) emit('step', player.x, player.y);
  }
  const last = run.thread.at(-1);
  if (!last || Math.hypot(last.x - player.x, last.y - player.y) > .2) {
    run.thread.push({ x: player.x, y: player.y });
    if (run.thread.length > 150) run.thread.shift();
  }
  if (input.pressed.has('q') && run.flares > 0) {
    run.flares--; run.flareTime = 5;
    emit('flare', player.x, player.y, 'LIGHT THE WAY');
  }
  if (input.pressed.has('e') && run.chalk > 0) {
    const x = Math.floor(player.x), y = Math.floor(player.y);
    if (!run.marks.some(mark => mark.x === x && mark.y === y)) {
      run.chalk--; run.marks.push({ x, y, facing: player.facing });
      emit('chalk', player.x, player.y);
    }
  }
  if (input.pressed.has('t')) run.showThread = !run.showThread;
  for (const item of maze.items) {
    if (item.collected || Math.hypot(player.x - item.x - .5, player.y - item.y - .5) > .43) continue;
    item.collected = true;
    if (item.type === 'shard') { run.shards++; run.score += 100; emit('shard', player.x, player.y, '+100'); }
    if (item.type === 'oil') { run.oil = Math.min(100, run.oil + 38); emit('oil', player.x, player.y, '+38 OIL'); }
    if (item.type === 'key') { run.keys.add(item.keyId); run.keysFound++; run.score += 250; emit('key', player.x, player.y, 'BRASS KEY'); }
  }
  revealAroundPlayer(run);
  const exit = maze.exit;
  return run.keysFound >= run.config.keys && Math.hypot(player.x - exit.x - .5, player.y - exit.y - .5) < .48;
}
