// Carve seeded labyrinths, preserve gate cut-points, and reward side passages.
import { DEPTHS } from './config.js';
import { createRng, shuffle } from './rng.js';
import { CARDINALS, bfsPath, distanceField, canTraverse } from './pathfinding.js';

function tileId(maze, p) { return p.y * maze.width + p.x; }
function degree(maze, p) {
  return CARDINALS.reduce((n, d) => n + Number(canTraverse(maze, p.x, p.y, p.x + d.x, p.y + d.y, { ignoreGates: true })), 0);
}
function openEdge(maze, x, y, d) {
  maze.walls[y * maze.width + x] &= ~d.wall;
  maze.walls[(y + d.y) * maze.width + x + d.x] &= ~d.opposite;
}
function carveBacktracker(config, random) {
  const length = config.width * config.height;
  const maze = { width: config.width, height: config.height, grid: new Uint8Array(length).fill(1), walls: new Uint8Array(length).fill(15), entrance: { x: 1, y: config.height - 2 }, gates: [], items: [], wisps: [] };
  const visited = new Uint8Array(length);
  const stack = [maze.entrance];
  visited[tileId(maze, maze.entrance)] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const choices = shuffle(CARDINALS, random).filter(d => {
      const x = current.x + d.x, y = current.y + d.y;
      return x >= 0 && y >= 0 && x < maze.width && y < maze.height && !visited[y * maze.width + x];
    });
    if (!choices.length) { stack.pop(); continue; }
    const d = choices[0];
    const next = { x: current.x + d.x, y: current.y + d.y };
    openEdge(maze, current.x, current.y, d);
    visited[tileId(maze, next)] = 1;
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
      if (degree(maze, path[i]) !== 2) continue;
      choices.push(i);
    }
    choices.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    let installed = false;
    for (const index of choices) {
      const gateCell = path[index];
      const horizontal = !(maze.walls[tileId(maze, gateCell)] & 2) && !(maze.walls[tileId(maze, gateCell)] & 8);
      const gate = { ...gateCell, keyId, open: false, orientation: horizontal ? 'vertical' : 'horizontal' };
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
        if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height || !canTraverse(maze, x, y, nx, ny, { ignoreGates: true }) || gateIds.has(next) || regions[next] >= 0) continue;
        regions[next] = region; queue.push(next);
      }
    }
    region++;
  }
  const candidates = [];
  for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) for (const d of CARDINALS.slice(0, 2)) {
    const nx = x + d.x, ny = y + d.y, a = y * maze.width + x, b = ny * maze.width + nx;
    if (nx >= maze.width || ny >= maze.height || !(maze.walls[a] & d.wall) || gateIds.has(a) || gateIds.has(b)) continue;
    if (regions[a] >= 0 && regions[a] === regions[b]) candidates.push({ x, y, d });
  }
  let deadEnds = Array.from(maze.grid, (_, i) => degree(maze, { x: i % maze.width, y: Math.floor(i / maze.width) })).filter(n => n === 1).length;
  const targetLoops = Math.max(6, Math.round(candidates.length * amount));
  let loops = 0;
  for (const { x, y, d } of shuffle(candidates, random)) {
    const lostEnds = Number(degree(maze, { x, y }) === 1) + Number(degree(maze, { x: x + d.x, y: y + d.y }) === 1);
    if (deadEnds - lostEnds < 14) continue;
    openEdge(maze, x, y, d); deadEnds -= lostEnds;
    if (++loops >= targetLoops) break;
  }
  maze.loops = loops; maze.deadEnds = deadEnds;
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
    if (maze.loops >= 6 && maze.deadEnds >= 14 && validateMaze(maze)) return maze;
  }
  throw new Error(`Could not build a valid maze for seed ${seed}`);
}
