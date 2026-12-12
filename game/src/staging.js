// Seeded, frozen photographs composed through the playable world's own renderer.
import { createRun, createCampaignTotals } from './state.js';
import { bfsPath, canTraverse, CARDINALS } from './pathfinding.js';

const indexOf = (maze, point) => point.y * maze.width + point.x;
const center = point => ({ x: point.x + .5, y: point.y + .5 });

function openEdge(maze, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const bit = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1;
  const opposite = dx === 1 ? 8 : dx === -1 ? 2 : dy === 1 ? 1 : 4;
  maze.walls[indexOf(maze, a)] &= ~bit;
  maze.walls[indexOf(maze, b)] &= ~opposite;
}

function closeEdge(maze, a, b) {
  if (b.x < 0 || b.y < 0 || b.x >= maze.width || b.y >= maze.height) return;
  const dx = b.x - a.x, dy = b.y - a.y;
  const bit = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1;
  const opposite = dx === 1 ? 8 : dx === -1 ? 2 : dy === 1 ? 1 : 4;
  maze.walls[indexOf(maze, a)] |= bit;
  maze.walls[indexOf(maze, b)] |= opposite;
}

// Open only the edges that the keeper's visible breadcrumb journey traversed.
function walkWaypoints(maze, waypoints) {
  const route = [{ ...waypoints[0] }];
  for (const target of waypoints.slice(1)) {
    let cursor = route.at(-1);
    while (cursor.x !== target.x || cursor.y !== target.y) {
      const next = { x: cursor.x + Math.sign(target.x - cursor.x), y: cursor.y };
      if (next.x === cursor.x) next.y += Math.sign(target.y - cursor.y);
      openEdge(maze, cursor, next); route.push(next); cursor = next;
    }
  }
  return route;
}

function stageExit(maze, gate, approach) {
  const chamber = new Set(approach.map(point => indexOf(maze, point)));
  for (const point of approach) for (const d of CARDINALS) {
    const next = { x: point.x + d.x, y: point.y + d.y };
    if (!chamber.has(indexOf(maze, next))) closeEdge(maze, point, next);
  }
  for (let i = 1; i < approach.length; i++) openEdge(maze, approach[i - 1], approach[i]);
  openEdge(maze, gate, { x: gate.x, y: gate.y + 1 });
  maze.exit = { ...approach.at(-1) };
  // Sealing the beacon chamber can cut an old branch; reconnect its outer door
  // with the fewest new openings, while preserving the mandatory final gate.
  if (!bfsPath(maze, maze.entrance, maze.exit, { ignoreGates: true })) {
    const source = indexOf(maze, { x: gate.x, y: gate.y + 1 });
    const target = indexOf(maze, maze.entrance);
    const cost = new Float64Array(maze.grid.length).fill(Infinity), previous = new Int32Array(maze.grid.length).fill(-1);
    cost[source] = 0;
    const remaining = new Set([source]);
    while (remaining.size) {
      let current = -1;
      for (const i of remaining) if (current < 0 || cost[i] < cost[current]) current = i;
      remaining.delete(current);
      if (current === target) break;
      const x = current % maze.width, y = Math.floor(current / maze.width);
      for (const d of CARDINALS) {
        const nx = x + d.x, ny = y + d.y, next = ny * maze.width + nx;
        if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height || chamber.has(next)) continue;
        const nextCost = cost[current] + (canTraverse(maze, x, y, nx, ny, { ignoreGates: true }) ? 1 : 30);
        if (nextCost >= cost[next]) continue;
        cost[next] = nextCost; previous[next] = current; remaining.add(next);
      }
    }
    for (let cursor = target; previous[cursor] >= 0; cursor = previous[cursor]) {
      const parent = previous[cursor];
      openEdge(maze, { x: cursor % maze.width, y: Math.floor(cursor / maze.width) }, { x: parent % maze.width, y: Math.floor(parent / maze.width) });
    }
  }
}

function revealJourney(run, fraction, mustSee = []) {
  const { maze } = run;
  const wanted = Math.round(maze.width * maze.height * fraction);
  const cell = Math.min(864 / maze.width, 648 / maze.height);
  const known = new Set();
  const visit = point => known.add(indexOf(maze, { x: Math.floor(point.x), y: Math.floor(point.y) }));
  run.thread.forEach(visit);
  // Every exposed island has an actual corridor journey linking it to the entrance.
  for (const target of mustSee) {
    const journey = bfsPath(maze, maze.entrance, target, { ignoreGates: true }) || [];
    journey.forEach(visit);
  }
  if (run.flareSource) for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
    if (Math.hypot(x + .5 - run.flareSource.x, y + .5 - run.flareSource.y) * cell < 90) known.add(y * maze.width + x);
  }
  const frontier = new Set();
  const offer = i => {
    const x = i % maze.width, y = Math.floor(i / maze.width);
    for (const d of CARDINALS) {
      const nx = x + d.x, ny = y + d.y, next = ny * maze.width + nx;
      if (!known.has(next) && canTraverse(maze, x, y, nx, ny, { ignoreGates: true })) frontier.add(next);
    }
  };
  known.forEach(offer);
  const priority = i => {
    const x = i % maze.width, y = Math.floor(i / maze.width);
    return x * .92 - y * .8 + Math.sin(x * .83 + y * .41) * 2.3 + Math.cos(y * 1.23) * 1.6;
  };
  while (known.size < wanted && frontier.size) {
    let best = -1, bestScore = Infinity;
    for (const i of frontier) {
      const score = priority(i);
      if (score < bestScore) { best = i; bestScore = score; }
    }
    frontier.delete(best); known.add(best); offer(best);
  }
  run.explored.fill(0); run.visible.fill(0);
  for (const i of known) run.explored[i] = 1;
  // The lantern and planted flare also clear the immediate light sectors.
  const sources = [{ ...run.player, radius: run.config.lightRadius || 150 }];
  if (run.flareSource) sources.push({ ...run.flareSource, radius: 90 });
  for (let i = 0; i < run.visible.length; i++) {
    const p = { x: i % maze.width + .5, y: Math.floor(i / maze.width) + .5 };
    if (sources.some(source => Math.hypot(p.x - source.x, p.y - source.y) * cell < source.radius)) run.visible[i] = 1;
  }
}

function stageWisps(run, points) {
  run.maze.wisps = points.map((point, i) => {
    const x = point.x + .5, y = point.y + .5;
    return { id: i, x, y, vx: -.6, vy: .35, phase: 0, mode: 'chase', target: null, path: [], decisionTime: 0, cooldown: 0,
      trail: [ { x: x - .34, y: y + .26 }, { x: x - .67, y: y + .48 }, { x: x - .96, y: y + .69 } ] };
  });
}

function stageShards(run, count, remaining) {
  const shards = run.maze.items.filter(item => item.type === 'shard');
  shards.forEach((item, i) => {
    item.collected = i < count;
    if (i >= count && remaining[i - count]) Object.assign(item, remaining[i - count]);
  });
  run.shards = count;
}

function cover(run) {
  const { maze, player } = run;
  maze.entrance = { x: 1, y: 16 };
  Object.assign(player, { x: 7.5, y: 11.5, facing: 1, facingX: .7071, facingY: -.7071, moving: true, stamina: 70 });
  const journey = walkWaypoints(maze, [maze.entrance, { x: 1, y: 15 }, { x: 3, y: 15 }, { x: 3, y: 14 }, { x: 5, y: 14 }, { x: 5, y: 12 }, { x: 6, y: 12 }, { x: 6, y: 11 }, { x: 7, y: 11 }]);
  run.thread = journey.map(center);
  run.marks = [{ x: 6, y: 11 }, { x: 5, y: 12 }, { x: 5, y: 13 }].map(point => ({ ...point, angle: 0 }));
  maze.gates[0].open = true;
  Object.assign(maze.gates[1], { x: 19, y: 5, open: false, orientation: 'horizontal' });
  stageExit(maze, maze.gates[1], [{ x: 19, y: 5 }, { x: 19, y: 4 }, { x: 19, y: 3 }, { x: 20, y: 3 }, { x: 21, y: 3 }, { x: 21, y: 2 }]);
  const keys = maze.items.filter(item => item.type === 'key');
  keys[0].collected = true; Object.assign(keys[1], { x: 17, y: 13, collected: false });
  run.keys = new Set([0]); run.keysFound = 1;
  run.time = 107.3; run.steps = 214; run.score = 1450; run.oil = 62; run.flares = 2; run.chalk = 3;
  run.selectedTool = 'chalk';
  stageShards(run, 7, [{ x: 2, y: 15 }, { x: 10, y: 14 }, { x: 15, y: 10 }, { x: 20, y: 16 }, { x: 11, y: 3 }]);
  stageWisps(run, [{ x: 13, y: 7 }, { x: 4, y: 4 }]);
  revealJourney(run, .62, [{ x: 17, y: 13 }, { x: 4, y: 4 }]);
}

function dark(run) {
  const { maze, player } = run;
  maze.entrance = { x: 1, y: 20 };
  Object.assign(player, { x: 9.5, y: 15.5, facing: 1, facingX: .7071, facingY: -.7071, moving: true, stamina: 100 });
  const journey = walkWaypoints(maze, [maze.entrance, { x: 3, y: 20 }, { x: 3, y: 19 }, { x: 6, y: 19 }, { x: 6, y: 17 }, { x: 8, y: 17 }, { x: 8, y: 15 }, { x: 9, y: 15 }]);
  run.thread = journey.map(center);
  run.marks = [{ x: 6, y: 19, angle: 0 }, { x: 8, y: 17, angle: 0 }];
  Object.assign(maze.gates[0], { x: 25, y: 6, open: false, orientation: 'horizontal' });
  stageExit(maze, maze.gates[0], [{ x: 25, y: 6 }, { x: 25, y: 5 }, { x: 25, y: 4 }, { x: 26, y: 4 }, { x: 27, y: 4 }, { x: 27, y: 3 }]);
  const key = maze.items.find(item => item.type === 'key' && item.keyId === 0);
  Object.assign(key, { x: 4, y: 19, collected: false });
  run.keys = new Set(); run.keysFound = 0;
  run.time = 238.6; run.steps = 487; run.score = 2570; run.oil = 13;
  run.flareSource = { x: 20.5, y: 8.5 }; run.flarePosition = { ...run.flareSource }; run.flareTime = 2.45; run.flares = 0; run.flareUsed = 3; run.chalk = 1;
  run.timeStolen = 30; run.hitCount = 3;
  run.texts = [{ x: 16.5, y: 9.45, text: '-10s', color: '#FF7A5C', life: 1.8, maxLife: 1.8 }];
  stageShards(run, 9, [{ x: 20, y: 7 }, { x: 21, y: 9 }, { x: 5, y: 5 }, { x: 25, y: 17 }, { x: 14, y: 14 }, { x: 3, y: 16 }, { x: 23, y: 2 }]);
  stageWisps(run, [{ x: 16, y: 10 }, { x: 21, y: 16 }, { x: 12, y: 5 }]);
  revealJourney(run, .41, [{ x: 4, y: 19 }]);
}

function victory(run, app) {
  const { maze, player } = run;
  run.explored.fill(1); run.visible.fill(1); run.oil = 80;
  run.keys = new Set([0, 1, 2]); run.keysFound = 3;
  for (const gate of maze.gates) gate.open = true;
  const targets = maze.items.filter(item => item.type === 'key').sort((a, b) => a.keyId - b.keyId);
  const route = [{ ...maze.entrance }];
  for (const target of [...targets, maze.exit]) {
    const leg = bfsPath(maze, route.at(-1), target, { ignoreGates: true }) || [];
    route.push(...leg.slice(1));
  }
  run.thread = route.map(center); run.threadSolid = true;
  run.marks = route.filter((_, i) => i % 47 === 24).slice(0, 5).map(point => ({ ...point, angle: 0 }));
  Object.assign(player, { ...center(maze.exit), facing: 1, facingX: 1, facingY: 0 });
  maze.items.filter(item => item.type === 'key').forEach(item => { item.collected = true; });
  stageShards(run, 12, []); maze.wisps = [];
  app.totals = { ...createCampaignTotals(), time: 277.2, steps: 1284, shards: 47, shardTotal: 60, stars: 13, score: 18470, dodged: 17, timeStolen: 40, bestTime: 252.8, rank: 'A' };
  run.timeStolen = 40;
}

export function stagePhotograph(app, shot, seed) {
  const depth = shot === 'dark' || shot === 'victory' ? 4 : shot === 'depths' ? 0 : 2;
  const run = createRun(depth, seed);
  app.run = run; run.photo = true; run.camera = { x: 0, y: 0 };
  run.particles = []; run.texts = []; run.previewPath = [];
  if (shot === 'cover') { cover(run); app.screen = 'play'; }
  else if (shot === 'dark') { dark(run); app.screen = 'play'; }
  else if (shot === 'victory') { victory(run, app); app.screen = 'victory'; }
  else {
    run.explored.fill(1); run.visible.fill(1);
    app.screen = 'menu';
    app.progress = { unlocked: 2, bests: [{ time: 112.6, stars: 3 }, { time: 178.3, stars: 2 }], seed, bestDescent: 252.8 };
  }
  return run;
}
