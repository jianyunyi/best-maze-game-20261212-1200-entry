// Carve seeded labyrinths, preserve gate cut-points, and reward side passages.
import { DEPTHS } from './config.js';
import { createRng, shuffle } from './rng.js';
import { CARDINALS, bfsPath, distanceField, isWalkable } from './pathfinding.js';

function tileId(maze, p) { return p.y * maze.width + p.x; }
function degree(maze, p) {
  return CARDINALS.reduce((n, d) => n + Number(isWalkable(maze, p.x + d.x, p.y + d.y, { ignoreGates: true })), 0);
}
function carveBacktracker(config, random) {
  const maze = { width: config.width, height: config.height, grid: new Uint8Array(config.width * config.height), entrance: { x: 1, y: 1 }, gates: [], items: [], wisps: [] };
  const stack = [maze.entrance];
  maze.grid[tileId(maze, maze.entrance)] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const choices = shuffle(CARDINALS, random).filter(d => {
      const x = current.x + d.x * 2, y = current.y + d.y * 2;
      return x > 0 && y > 0 && x < maze.width - 1 && y < maze.height - 1 && !maze.grid[y * maze.width + x];
    });
    if (!choices.length) { stack.pop(); continue; }
    const d = choices[0];
    const next = { x: current.x + d.x * 2, y: current.y + d.y * 2 };
    maze.grid[(current.y + d.y) * maze.width + current.x + d.x] = 1;
    maze.grid[tileId(maze, next)] = 1;
    stack.push(next);
  }
  const distances = distanceField(maze, maze.entrance);
  let farthest = tileId(maze, maze.entrance);
  for (let i = 0; i < distances.length; i++) if (distances[i] > distances[farthest]) farthest = i;
  maze.exit = { x: farthest % maze.width, y: Math.floor(farthest / maze.width) };
  maze.solution = bfsPath(maze, maze.entrance, maze.exit, { ignoreGates: true });
  return maze;
}

function installSeals(maze, count) {
  const path = maze.solution;
  const pathSet = new Set(path.map(p => tileId(maze, p)));
  let previous = 3;
  for (let keyId = 0; keyId < count; keyId++) {
    const fraction = (keyId + 1) / (count + 1);
    const target = Math.floor(path.length * fraction);
    const choices = [];
    for (let i = previous + 2; i < path.length - (count - keyId) * 3; i++) {
      if ((path[i].x + path[i].y) % 2 !== 1) continue;
      choices.push(i);
    }
    choices.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    let installed = false;
    for (const index of choices) {
      const gate = { ...path[index], keyId, open: false };
      maze.gates.push(gate);
      const distances = distanceField(maze, maze.entrance, { keys: new Set(Array.from({ length: keyId }, (_, n) => n)) });
      const previousRegion = keyId > 0
        ? distanceField(maze, maze.entrance, { keys: new Set(Array.from({ length: keyId - 1 }, (_, n) => n)) })
        : null;
      const branches = [];
      for (let i = 0; i < maze.grid.length; i++) {
        if (distances[i] < 0 || (previousRegion && previousRegion[i] >= 0) || pathSet.has(i) || maze.items.some(item => tileId(maze, item) === i)) continue;
        const p = { x: i % maze.width, y: Math.floor(i / maze.width) };
        branches.push({ ...p, priority: distances[i] + (degree(maze, p) === 1 ? 1000 : 0) });
      }
      branches.sort((a, b) => b.priority - a.priority);
      if (branches.length) {
        const p = branches[0];
        maze.items.push({ type: 'key', x: p.x, y: p.y, id: `key-${keyId}`, keyId, collected: false });
        previous = index;
        installed = true;
        break;
      }
      maze.gates.pop();
    }
    if (!installed) return false;
  }
  return true;
}

function braidWithinSeals(maze, amount, random) {
  const regions = new Int32Array(maze.grid.length).fill(-1);
  const gateIds = new Set(maze.gates.map(p => tileId(maze, p)));
  let region = 0;
  for (let i = 0; i < maze.grid.length; i++) {
    if (!maze.grid[i] || gateIds.has(i) || regions[i] >= 0) continue;
    const queue = [i]; regions[i] = region;
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head], x = current % maze.width, y = Math.floor(current / maze.width);
      for (const d of CARDINALS) {
        const nx = x + d.x, ny = y + d.y, next = ny * maze.width + nx;
        if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height || !maze.grid[next] || gateIds.has(next) || regions[next] >= 0) continue;
        regions[next] = region; queue.push(next);
      }
    }
    region++;
  }
  for (let y = 1; y < maze.height - 1; y++) for (let x = 1; x < maze.width - 1; x++) {
    const index = y * maze.width + x;
    if (maze.grid[index] || (x + y) % 2 !== 1 || random() > amount) continue;
    const a = x % 2 === 0 ? index - 1 : index - maze.width;
    const b = x % 2 === 0 ? index + 1 : index + maze.width;
    if (regions[a] >= 0 && regions[a] === regions[b]) { maze.grid[index] = 1; regions[index] = regions[a]; }
  }
}

function placeSupplies(maze, config, random) {
  const reserved = new Set([tileId(maze, maze.entrance), tileId(maze, maze.exit), ...maze.gates.map(p => tileId(maze, p)), ...maze.items.map(p => tileId(maze, p))]);
  const pathSet = new Set(maze.solution.map(p => tileId(maze, p)));
  const floor = [];
  for (let i = 0; i < maze.grid.length; i++) if (maze.grid[i] && !reserved.has(i)) floor.push({ x: i % maze.width, y: Math.floor(i / maze.width) });
  const shardPlaces = shuffle(floor, random).sort((a, b) => {
    const rank = p => (degree(maze, p) === 1 ? 100 : 0) + (!pathSet.has(tileId(maze, p)) ? 20 : 0);
    return rank(b) - rank(a);
  });
  for (let i = 0; i < config.shards; i++) {
    const p = shardPlaces[i];
    maze.items.push({ type: 'shard', ...p, id: `shard-${i}`, collected: false });
    reserved.add(tileId(maze, p));
  }
  const oilCount = 4 + Math.floor(config.width / 5);
  const supplyFloor = floor.filter(p => !reserved.has(tileId(maze, p)));
  const startDistances = distanceField(maze, maze.entrance, { ignoreGates: true });
  supplyFloor.sort((a, b) => startDistances[tileId(maze, a)] - startDistances[tileId(maze, b)]);
  for (let i = 0; i < oilCount; i++) {
    const index = Math.min(supplyFloor.length - 1, Math.floor((i + 0.5) * supplyFloor.length / oilCount));
    const p = supplyFloor[index];
    if (p) maze.items.push({ type: 'oil', ...p, id: `oil-${i}`, collected: false });
  }
  const wispPlaces = shuffle(floor.filter(p => startDistances[tileId(maze, p)] > 9), random);
  for (let i = 0; i < config.wisps; i++) {
    const p = wispPlaces[Math.floor((i + 0.5) * wispPlaces.length / config.wisps)];
    maze.wisps.push({ x: p.x + 0.5, y: p.y + 0.5, vx: 0, vy: 0, id: i, phase: random() * Math.PI * 2, mode: 'patrol', target: null, path: [], decisionTime: 0, cooldown: 0 });
  }
}

export function validateMaze(maze) {
  const keys = new Set();
  for (const gate of maze.gates) {
    const key = maze.items.find(item => item.type === 'key' && item.keyId === gate.keyId);
    if (!key || !bfsPath(maze, maze.entrance, key, { keys })) return false;
    if (bfsPath(maze, maze.entrance, maze.exit, { keys })) return false;
    keys.add(gate.keyId);
  }
  return !!bfsPath(maze, maze.entrance, maze.exit, { keys });
}

export function generateMaze(depthOrConfig = 0, seed = 1200) {
  const config = typeof depthOrConfig === 'number' ? DEPTHS[depthOrConfig] : depthOrConfig;
  if (!config) throw new RangeError('Unknown depth');
  for (let attempt = 0; attempt < 80; attempt++) {
    const random = createRng(`${seed}:${config.width}:${attempt}`);
    const maze = carveBacktracker(config, random);
    maze.seed = seed;
    if (!installSeals(maze, config.keys)) continue;
    braidWithinSeals(maze, config.braid, random);
    placeSupplies(maze, config, random);
    if (validateMaze(maze)) return maze;
  }
  throw new Error(`Could not build a valid maze for seed ${seed}`);
}
