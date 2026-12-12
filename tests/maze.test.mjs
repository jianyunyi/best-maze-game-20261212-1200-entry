// Structural checks cover reproducibility, reachability, and seal ordering.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEPTHS } from '../game/src/config.js';
import { generateMaze, validateMaze } from '../game/src/maze-gen.js';
import { bfsPath, distanceField, lineOfSight, canTraverse } from '../game/src/pathfinding.js';
import { canStand, updatePlayer } from '../game/src/player.js';
import { createRun, formatTime, createCampaignTotals } from '../game/src/state.js';
import { MAZE_AREA, getMazeTransform, worldToScreen, screenToCell, insideMaze } from '../game/src/view.js';
import { updateWisps } from '../game/src/wisps.js';

test('depth profiles match the fitted whole-maze difficulty progression', () => {
  assert.deepEqual(DEPTHS.map(d => [d.width, d.height, d.wisps, d.shards, d.keys, d.lightRadius]), [
    [18,14,1,8,1,170], [21,16,1,10,1,160], [24,18,2,12,2,150], [27,20,2,14,2,130], [30,22,3,16,3,110],
  ]);
});

test('whole-maze transform fits square cells and maps every click independently of player position', () => {
  for (let depth = 0; depth < 5; depth++) {
    const run = createRun(depth, 1937), transform = getMazeTransform(run);
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);
    assert.ok(transform.width <= MAZE_AREA.w && transform.height <= MAZE_AREA.h);
    near(transform.x + transform.width / 2, MAZE_AREA.x + MAZE_AREA.w / 2);
    near(transform.y + transform.height / 2, MAZE_AREA.y + MAZE_AREA.h / 2);
    near(transform.width / run.maze.width, transform.height / run.maze.height);
    for (let y = 0; y < run.maze.height; y++) for (let x = 0; x < run.maze.width; x++) {
      const screen = worldToScreen(transform, { x: x + .5, y: y + .5 });
      assert.equal(insideMaze(transform, screen), true);
      assert.deepEqual(screenToCell(transform, screen), { x, y });
    }
    const route = bfsPath(run.maze, run.player, run.maze.items.find(item => item.type === 'key'));
    run.autoPath = route.slice(1, 3);
    const input = { down: new Set(), pressed: new Set() };
    for (let tick = 0; tick < 120; tick++) updatePlayer(run, input, 1 / 60, () => {});
    assert.ok(Math.hypot(run.player.x - run.maze.entrance.x - .5, run.player.y - run.maze.entrance.y - .5) > .5);
    assert.deepEqual(getMazeTransform(run), transform, 'walking never changes the transform');
    for (const pointer of [
      { x: transform.x - .01, y: transform.y + transform.height / 2 },
      { x: transform.x + transform.width, y: transform.y + transform.height / 2 },
      { x: transform.x + transform.width / 2, y: transform.y - .01 },
      { x: transform.x + transform.width / 2, y: transform.y + transform.height },
    ]) assert.equal(insideMaze(transform, pointer), false, 'outside clicks are rejected before route lookup');
    assert.deepEqual(screenToCell(getMazeTransform(run), worldToScreen(transform, { x: run.maze.width - .5, y: run.maze.height - .5 })), { x: run.maze.width - 1, y: run.maze.height - 1 });
  }
});

test('tenths remain exact at staged decimal times and theft totals start at zero', () => {
  for (const [time, expected] of [[107.3, '01:47.3'], [238.6, '03:58.6'], [277.2, '04:37.2'], [59.999, '00:59.9'], [60, '01:00.0'], [-1, '00:00.0']]) assert.equal(formatTime(time, true), expected);
  assert.equal(createCampaignTotals().timeStolen, 0);
});

test('100 seeds across all five depths remain solvable with keys before gates', () => {
  for (let seed = 0; seed < 100; seed++) for (let depth = 0; depth < DEPTHS.length; depth++) {
    const maze = generateMaze(depth, seed);
    const label = `depth ${depth + 1}, seed ${seed}`;
    assert.equal(maze.width, DEPTHS[depth].width, label);
    assert.equal(maze.height, DEPTHS[depth].height, label);
    assert.equal(maze.gates.length, DEPTHS[depth].keys, label);
    assert.equal(maze.wisps.length, DEPTHS[depth].wisps, label);
    assert.equal(validateMaze(maze), true, label);
    const keys = new Set();
    for (const gate of maze.gates) {
      const key = maze.items.find(item => item.type === 'key' && item.keyId === gate.keyId);
      assert.ok(bfsPath(maze, maze.entrance, key, { keys }), `key before gate: ${label}`);
      assert.equal(bfsPath(maze, maze.entrance, maze.exit, { keys }), null, `sealed exit: ${label}`);
      assert.equal(maze.solution.some(p => p.x === key.x && p.y === key.y), false, `key requires a side passage: ${label}`);
      if (gate.keyId > 0) {
        const previousKeys = new Set([...keys].filter(id => id !== gate.keyId - 1));
        assert.equal(bfsPath(maze, maze.entrance, key, { keys: previousKeys }), null, `later keys follow previous seals: ${label}`);
      }
      keys.add(gate.keyId);
    }
    assert.ok(bfsPath(maze, maze.entrance, maze.exit, { keys }), `open exit: ${label}`);
    for (const item of maze.items) assert.equal(maze.grid[item.y * maze.width + item.x], 1, `supplies on floor: ${label}`);
    assert.equal(maze.items.filter(item => item.type === 'shard').length, DEPTHS[depth].shards, label);
    assert.equal(new Set(maze.items.map(item => `${item.x},${item.y}`)).size, maze.items.length, `unique placements: ${label}`);
    assert.ok(maze.grid.every(cell => cell === 1), `every cell is open floor: ${label}`);
    let edges = 0, deadEnds = 0;
    for (let y = 0; y < maze.height; y++) for (let x = 0; x < maze.width; x++) {
      const walls = maze.walls[y * maze.width + x];
      if (x === 0) assert.ok(walls & 8, `west boundary: ${label}`);
      if (y === 0) assert.ok(walls & 1, `north boundary: ${label}`);
      if (x === maze.width - 1) assert.ok(walls & 2, `east boundary: ${label}`);
      if (y === maze.height - 1) assert.ok(walls & 4, `south boundary: ${label}`);
      if (x + 1 < maze.width) { assert.equal(!!(walls & 2), !!(maze.walls[y * maze.width + x + 1] & 8), `shared east wall: ${label}`); edges += Number(!(walls & 2)); }
      if (y + 1 < maze.height) { assert.equal(!!(walls & 4), !!(maze.walls[(y + 1) * maze.width + x] & 1), `shared south wall: ${label}`); edges += Number(!(walls & 4)); }
      const degree = [1,2,4,8].reduce((n, bit) => n + Number(!(walls & bit)), 0);
      if (degree === 1) deadEnds++;
    }
    assert.ok(edges - maze.grid.length + 1 >= 6, `at least six independent loops: ${label}`);
    assert.ok(deadEnds >= 14, `at least fourteen dead ends: ${label}`);
  }
});

test('the same seed produces the same walls, items, and patrol starts', () => {
  for (let depth = 0; depth < 5; depth++) assert.deepEqual(generateMaze(depth, 74219), generateMaze(depth, 74219));
  assert.notDeepEqual(generateMaze(2, 10).walls, generateMaze(2, 11).walls);
});

test('BFS returns shortest corridor paths and rejects blocked destinations', () => {
  const maze = { width: 5, height: 5, gates: [], grid: Uint8Array.from([
    0,0,0,0,0,
    0,1,1,1,0,
    0,1,0,1,0,
    0,1,0,1,0,
    0,0,0,0,0,
  ]) };
  const path = bfsPath(maze, { x: 1, y: 3 }, { x: 3, y: 3 });
  assert.equal(path.length, 7);
  assert.deepEqual(path[0], { x: 1, y: 3 });
  assert.deepEqual(path.at(-1), { x: 3, y: 3 });
  assert.equal(bfsPath(maze, { x: 1, y: 3 }, { x: 2, y: 3 }), null);
  assert.equal(bfsPath(maze, { x: -1, y: 3 }, { x: 3, y: 3 }), null);
  assert.equal(distanceField(maze, { x: 1, y: 3 })[3 * 5 + 3], 6);
  maze.gates.push({ x: 2, y: 1, keyId: 0, open: false });
  assert.equal(bfsPath(maze, { x: 1, y: 3 }, { x: 3, y: 3 }), null);
  assert.ok(bfsPath(maze, { x: 1, y: 3 }, { x: 3, y: 3 }, { keys: new Set([0]) }));
  assert.ok(bfsPath(maze, { x: 1, y: 3 }, { x: 3, y: 3 }, { ignoreGates: true }));
});

test('line of sight stops at walls and respects its radius', () => {
  const maze = { width: 5, height: 3, gates: [], grid: Uint8Array.from([0,0,0,0,0, 0,1,1,1,0, 0,0,0,0,0]) };
  assert.equal(lineOfSight(maze, { x: 1.5, y: 1.5 }, { x: 3.5, y: 1.5 }), true);
  assert.equal(lineOfSight(maze, { x: 1.5, y: 1.5 }, { x: 3.5, y: 1.5 }, 1), false);
  assert.equal(lineOfSight(maze, { x: 1.5, y: 1.5 }, { x: 3.5, y: 0.5 }), false);
});

test('shared wall segments block routes, sight and continuous circle movement consistently', () => {
  const maze = { width: 2, height: 2, gates: [], grid: new Uint8Array(4).fill(1), walls: Uint8Array.from([15,15,15,15]) };
  assert.equal(bfsPath(maze, { x: 0, y: 0 }, { x: 1, y: 0 }), null);
  assert.equal(lineOfSight(maze, { x: .5, y: .5 }, { x: 1.5, y: .5 }), false);
  assert.equal(canStand(maze, .9, .5), false);
  assert.equal(canStand(maze, .5, .5), true);
  maze.walls[0] &= ~2; maze.walls[1] &= ~8;
  assert.equal(canTraverse(maze, 0, 0, 1, 0), true);
  assert.equal(bfsPath(maze, { x: 0, y: 0 }, { x: 1, y: 0 }).length, 2);
  assert.equal(lineOfSight(maze, { x: .5, y: .5 }, { x: 1.5, y: .5 }), true);
  assert.equal(canStand(maze, 1, .5), true);
  assert.equal(canStand(maze, 1, .9), false, 'rounded corner collision remains solid');
  maze.gates.push({ x: 1, y: 0, keyId: 0, open: false });
  assert.equal(canTraverse(maze, 0, 0, 1, 0), false);
  assert.equal(canTraverse(maze, 0, 0, 1, 0, { keys: new Set([0]) }), true);
});

test('wisp contact and knockback respect closed shared walls', () => {
  const run = createRun(0, 1937);
  const maze = { width: 4, height: 3, grid: new Uint8Array(12).fill(1), walls: new Uint8Array(12), gates: [], wisps: [] };
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) maze.walls[y * 4 + x] = (y === 0 ? 1 : 0) | (x === 3 ? 2 : 0) | (y === 2 ? 4 : 0) | (x === 0 ? 8 : 0);
  maze.walls[5] |= 2; maze.walls[6] |= 8;
  run.maze = maze;
  const prepare = wispX => {
    run.player.x = 1.75; run.player.y = 1.5; run.player.invulnerable = 0;
    run.time = 0; run.timeStolen = 0; run.oil = 100;
    maze.wisps = [{ x: wispX, y: 1.5, vx: 0, vy: 0, path: [], rethink: 1 }];
    assert.equal(canStand(maze, run.player.x, run.player.y), true);
    assert.equal(canStand(maze, wispX, 1.5, .15), true);
  };
  prepare(2.2);
  updateWisps(run, 0, () => {});
  assert.equal(run.timeStolen, 0, 'a wisp within contact distance cannot steal through a wall');
  assert.equal(run.oil, 100);

  maze.walls[5] &= ~2; maze.walls[6] &= ~8;
  prepare(2.2);
  updateWisps(run, 0, () => {});
  assert.equal(run.timeStolen, 10, 'opening the edge permits the same valid contact');
  assert.equal(run.time, 10);
  assert.equal(run.oil, 82);
  assert.ok(run.player.x < 1.75, 'unobstructed knockback moves the keeper');

  maze.walls[5] |= 2; maze.walls[6] |= 8;
  prepare(1.3);
  assert.equal(canStand(maze, 2.35, 1.5), true, 'the prospective knockback endpoint itself is valid');
  updateWisps(run, 0, () => {});
  assert.equal(run.timeStolen, 10, 'contact on the same side still steals time');
  assert.equal(run.player.x, 1.75, 'knockback cannot tunnel through a thin wall to a valid endpoint');
});

test('continuous movement follows click routes through every key and gate to each portal', () => {
  const input = { down: new Set(), pressed: new Set() };
  for (let depth = 0; depth < 5; depth++) {
    const run = createRun(depth, 1937);
    let completed = false, ticks = 0;
    for (const destination of [...run.maze.items.filter(item => item.type === 'key'), run.maze.exit]) {
      const route = bfsPath(run.maze, run.player, destination, { keys: run.keys });
      assert.ok(route);
      run.autoPath = route.slice(1);
      while (run.autoPath.length && ticks++ < 24000) completed = updatePlayer(run, input, 1 / 60, () => {}) || completed;
      assert.equal(run.autoPath.length, 0, `depth ${depth + 1} route reaches its target`);
    }
    assert.equal(run.keysFound, DEPTHS[depth].keys);
    assert.ok(run.maze.gates.every(gate => gate.open));
    assert.equal(completed, true);
  }
});
