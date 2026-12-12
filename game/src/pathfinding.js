// Breadth-first routes and grid visibility share the same gate-aware walkability.
export const CARDINALS = [{ x: 1, y: 0, wall: 2, opposite: 8 }, { x: 0, y: 1, wall: 4, opposite: 1 }, { x: -1, y: 0, wall: 8, opposite: 2 }, { x: 0, y: -1, wall: 1, opposite: 4 }];
export function isWalkable(maze, x, y, options = {}) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height || !maze.grid[y * maze.width + x]) return false;
  if (options.ignoreGates) return true;
  const gate = maze.gates?.find(g => g.x === x && g.y === y && !g.open);
  return !gate || !!options.keys?.has(gate.keyId);
}
// Both sides agree on every shared edge. Legacy tile fixtures remain useful in tests.
export function canTraverse(maze, x, y, nx, ny, options = {}) {
  if (!isWalkable(maze, x, y, options) || !isWalkable(maze, nx, ny, options)) return false;
  const direction = CARDINALS.find(d => x + d.x === nx && y + d.y === ny);
  if (!direction) return false;
  return !maze.walls || (!(maze.walls[y * maze.width + x] & direction.wall) && !(maze.walls[ny * maze.width + nx] & direction.opposite));
}
function search(maze, start, options) {
  const length = maze.width * maze.height;
  const distances = new Int32Array(length).fill(-1);
  const parents = new Int32Array(length).fill(-1);
  const sx = Math.floor(start.x), sy = Math.floor(start.y);
  if (!isWalkable(maze, sx, sy, options)) return { distances, parents };
  const queue = new Int32Array(length);
  let head = 0, tail = 0;
  const first = sy * maze.width + sx;
  queue[tail++] = first;
  distances[first] = 0;
  while (head < tail) {
    const index = queue[head++], x = index % maze.width, y = Math.floor(index / maze.width);
    for (const d of CARDINALS) {
      const nx = x + d.x, ny = y + d.y, next = ny * maze.width + nx;
      if (canTraverse(maze, x, y, nx, ny, options) && distances[next] < 0) {
        distances[next] = distances[index] + 1;
        parents[next] = index;
        queue[tail++] = next;
      }
    }
  }
  return { distances, parents };
}
export function distanceField(maze, start, options = {}) { return search(maze, start, options).distances; }
export function bfsPath(maze, start, end, options = {}) {
  const ex = Math.floor(end.x), ey = Math.floor(end.y);
  if (!isWalkable(maze, ex, ey, options)) return null;
  const { distances, parents } = search(maze, start, options);
  let cursor = ey * maze.width + ex;
  if (distances[cursor] < 0) return null;
  const path = [];
  while (cursor >= 0) {
    path.push({ x: cursor % maze.width, y: Math.floor(cursor / maze.width) });
    cursor = parents[cursor];
  }
  return path.reverse();
}
export function lineOfSight(maze, start, end, radius = Infinity) {
  const dx = end.x - start.x, dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance > radius) return false;
  const samples = Math.max(1, Math.ceil(distance * 24));
  let previousX = Math.floor(start.x), previousY = Math.floor(start.y);
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = Math.floor(start.x + dx * t), y = Math.floor(start.y + dy * t);
    if (!isWalkable(maze, x, y)) return false;
    if (x !== previousX && y !== previousY) {
      if (!canTraverse(maze, previousX, previousY, x, previousY) || !canTraverse(maze, previousX, previousY, previousX, y) || !canTraverse(maze, x, previousY, x, y) || !canTraverse(maze, previousX, y, x, y)) return false;
    } else if ((x !== previousX || y !== previousY) && !canTraverse(maze, previousX, previousY, x, y)) return false;
    previousX = x; previousY = y;
  }
  return true;
}
