// Reproducible photographs of real game states, never a separate screenshot renderer.
import { createRun, createCampaignTotals } from './state.js';
import { bfsPath, distanceField } from './pathfinding.js';
import { createRng } from './rng.js';
import { TILE, VIEW_W, HEIGHT } from './config.js';

function revealJourney(run, fraction) {
  const { maze } = run;
  const distances = distanceField(maze, maze.entrance, { ignoreGates: true });
  const floor = Array.from(maze.grid.keys()).filter(i => maze.grid[i]);
  floor.sort((a, b) => distances[a] - distances[b]);
  const known = new Set(floor.slice(0, Math.floor(floor.length * fraction)));
  for (let i = 0; i < maze.grid.length; i++) {
    const x = i % maze.width, y = Math.floor(i / maze.width);
    if (Math.hypot(x + .5 - run.player.x, y + .5 - run.player.y) < 3.4) known.add(i);
  }
  for (const i of known) {
    const x = i % maze.width, y = Math.floor(i / maze.width);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < maze.width && ny < maze.height) run.explored[ny * maze.width + nx] = 1;
    }
  }
}

function stageCamera(run, preferredX = 360, preferredY = 380) {
  run.camera.x = Math.max(0, Math.min(run.maze.width * TILE - VIEW_W, run.player.x * TILE - preferredX));
  run.camera.y = Math.max(0, Math.min(run.maze.height * TILE - HEIGHT, run.player.y * TILE - preferredY));
}

export function stagePhotograph(app, shot, seed) {
  const depth = shot === 'dark' ? 3 : shot === 'victory' ? 4 : 1;
  const run = createRun(depth, seed);
  app.run = run;
  const { maze, player } = run;
  const random = createRng(`photo:${seed}:${shot}`);
  run.time = 107.4; run.steps = 286; run.score = 1450; run.oil = 62;
  run.flares = 2; run.chalk = 11; run.shards = 7;
  run.keys.add(0); run.keysFound = 1;
  const shards = maze.items.filter(item => item.type === 'shard');
  shards.forEach((item, i) => { item.collected = i < run.shards; });
  maze.items.filter(item => item.type === 'key').forEach(item => { item.collected = item.keyId === 0; });
  if (shot === 'cover' || shot === 'depths') {
    // A long market lane, with the exit at its far eastern end.
    const lane = maze.grid[7 * maze.width + 9] ? { x: 9, y: 7 } : maze.solution.at(-13);
    player.x = lane.x + .5; player.y = lane.y + .5; player.moving = true; player.facing = 1;
    const approach = bfsPath(maze, maze.entrance, lane, { ignoreGates: true }) ?? [];
    run.thread = approach.slice(-19).map(p => ({ x: p.x + .5, y: p.y + .5 }));
    run.marks = approach.filter((_, i) => i % 7 === 0).slice(-3).map(p => ({ ...p, angle: 0 }));
    run.marks.push({ x: lane.x - 1, y: lane.y, angle: 0 });
    maze.wisps[0] = { ...maze.wisps[0], x: lane.x + 3.5, y: lane.y + .5, mode: 'chase' };
    stageCamera(run, 310, 385);
    revealJourney(run, .48);
    if (shot === 'depths') {
      app.screen = 'menu';
      app.progress = { unlocked: 2, bests: [{ time: 112.6, stars: 3 }, { time: 178.3, stars: 2 }], seed };
    } else app.screen = 'play';
  } else if (shot === 'dark') {
    const path = maze.solution;
    const start = path[Math.floor(path.length * .61)];
    player.x = start.x + .5; player.y = start.y + .5;
    player.facing = -1; run.oil = 14; run.time = 238.6; run.steps = 613;
    run.shards = 11; run.score = 2570; run.flareTime = 2.45; run.flares = 1; run.chalk = 7;
    shards.forEach((item, i) => { item.collected = i < run.shards; });
    const nearby = bfsPath(maze, start, maze.exit, { ignoreGates: true }) ?? path;
    maze.wisps[0] = { ...maze.wisps[0], x: (nearby[3]?.x ?? start.x) + .5, y: (nearby[3]?.y ?? start.y) + .5, mode: 'flee' };
    const behind = path[Math.max(0, Math.floor(path.length * .61) - 3)];
    maze.wisps[1] = { ...maze.wisps[1], x: behind.x + .5, y: behind.y + .5, mode: 'flee' };
    run.thread = path.slice(Math.floor(path.length * .61) - 18, Math.floor(path.length * .61) + 1).map(p => ({ x: p.x + .5, y: p.y + .5 }));
    run.marks = [{ ...start, angle: Math.PI }];
    stageCamera(run, 400, 350); revealJourney(run, .43);
    for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
      if (Math.hypot(x + .5 - player.x, y + .5 - player.y) < 6) run.visible[y * maze.width + x] = 1;
    }
    app.screen = 'play';
  } else {
    player.x = maze.exit.x - .5; player.y = maze.exit.y + .5;
    const last = maze.solution.at(-2);
    player.x = last.x + .5; player.y = last.y + .5;
    run.oil = 80; run.explored.fill(1); run.keys = new Set([0,1,2]); run.keysFound = 3;
    for (const gate of maze.gates) gate.open = true;
    stageCamera(run, 330, 310);
    app.totals = { ...createCampaignTotals(), time: 1124.7, steps: 2846, shards: 63, shardTotal: 75, stars: 13, score: 18470, dodged: 17 };
    app.screen = 'victory';
  }
  for (let i = 0; i < (shot === 'victory' ? 130 : 35); i++) {
    run.particles.push({ x: (run.camera.x + random() * VIEW_W) / TILE, y: (run.camera.y + random() * HEIGHT) / TILE,
      vx: 0, vy: 0, life: 1.2, maxLife: 1.6, color: i % 3 ? '#ffd27a' : '#9de6ba', size: .8 + random() * 2 });
  }
  return run;
}
