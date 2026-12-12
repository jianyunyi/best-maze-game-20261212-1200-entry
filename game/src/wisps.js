// Corridor spirits patrol, pursue in sight, flee flares and steal time on contact.
import { bfsPath, lineOfSight } from './pathfinding.js';
import { canStand } from './player.js';

export function updateWisps(run, dt, emit) {
  const { maze, player } = run;
  for (let i = 0; i < maze.wisps.length; i++) {
    const wisp = maze.wisps[i];
    wisp.rethink = (wisp.rethink ?? 0) - dt;
    const distance = Math.hypot(player.x - wisp.x, player.y - wisp.y);
    const scared = run.flareTime > 0 && distance < 8;
    const hunting = !scared && distance < (run.oil < 20 ? 7 : 5.5) && lineOfSight(maze, wisp, player);
    wisp.mode = scared ? 'flee' : hunting ? 'chase' : 'patrol';
    if (scared && !wisp.wasScared) { run.dodged++; wisp.wasScared = true; }
    if (!scared) wisp.wasScared = false;
    if (wisp.rethink <= 0 || !wisp.path?.length) {
      wisp.rethink = hunting ? .35 : 1.6;
      const start = { x: Math.floor(wisp.x), y: Math.floor(wisp.y) };
      let target = { x: Math.floor(player.x), y: Math.floor(player.y) };
      if (!hunting) {
        const candidates = [];
        for (let y = 1; y < maze.height - 1; y++) for (let x = 1; x < maze.width - 1; x++) {
          if (!maze.grid[y * maze.width + x]) continue;
          const d = Math.hypot(x + .5 - player.x, y + .5 - player.y);
          const local = Math.hypot(x + .5 - wisp.x, y + .5 - wisp.y);
          if (local > 2 && local < 8) candidates.push({ x, y, merit: scared ? d : Math.sin(x * 4.2 + y * 7.1 + i + Math.floor(run.time / 3)) });
        }
        candidates.sort((a, b) => b.merit - a.merit);
        target = candidates[0] ?? start;
      }
      wisp.path = bfsPath(maze, start, target)?.slice(1) ?? [];
    }
    const next = wisp.path?.[0];
    if (next) {
      const dx = next.x + .5 - wisp.x, dy = next.y + .5 - wisp.y;
      const length = Math.hypot(dx, dy);
      const speed = (scared ? 2.5 : hunting ? 2.15 : 1.1) * (run.oil < 20 ? 1.25 : 1);
      if (length < .08) wisp.path.shift();
      else {
        const step = Math.min(length, speed * dt);
        wisp.x += dx / length * step; wisp.y += dy / length * step;
      }
    }
    if (distance < .48 && player.invulnerable <= 0 && !scared) {
      run.time += 5; run.oil = Math.max(0, run.oil - 18);
      player.invulnerable = 2.5; run.shake = .22;
      const dx = (player.x - wisp.x) / Math.max(.01, distance), dy = (player.y - wisp.y) / Math.max(.01, distance);
      const nx = player.x + dx * .6, ny = player.y + dy * .6;
      if (canStand(maze, nx, ny)) { player.x = nx; player.y = ny; }
      emit('hit', player.x, player.y, '+5s · OIL STOLEN');
    }
  }
}
