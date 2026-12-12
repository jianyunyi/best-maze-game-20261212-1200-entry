// Structural checks cover reproducibility, reachability, and seal ordering.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEPTHS } from '../game/src/config.js';
import { generateMaze, validateMaze } from '../game/src/maze-gen.js';
import { bfsPath, distanceField, lineOfSight } from '../game/src/pathfinding.js';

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
    assert.ok(maze.grid.every((cell, i) => cell === 0 || (i % maze.width > 0 && i % maze.width < maze.width - 1 && i >= maze.width && i < maze.grid.length - maze.width)), `solid boundary: ${label}`);
  }
});

test('the same seed produces the same walls, items, and patrol starts', () => {
  for (let depth = 0; depth < 5; depth++) assert.deepEqual(generateMaze(depth, 74219), generateMaze(depth, 74219));
  assert.notDeepEqual(generateMaze(2, 10).grid, generateMaze(2, 11).grid);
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
