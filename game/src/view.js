// A single square-cell transform for painting, hovering, clicks and diagnostics.
export const MAZE_AREA = { x: 32, y: 48, w: 864, h: 648 };
export const MAZE_PANEL = { x: 24, y: 24, w: 880, h: 672 };
export function getMazeTransform(runOrMaze, area = MAZE_AREA) {
  const maze = runOrMaze.maze ?? runOrMaze;
  const cell = Math.min(area.w / maze.width, area.h / maze.height);
  const width = maze.width * cell, height = maze.height * cell;
  return { x: area.x + (area.w - width) / 2, y: area.y + (area.h - height) / 2, cell, width, height };
}
export function worldToScreen(t, p) { return { x: t.x + p.x * t.cell, y: t.y + p.y * t.cell }; }
export function screenToCell(t, p) { return { x: Math.floor((p.x - t.x) / t.cell), y: Math.floor((p.y - t.y) / t.cell) }; }
export function insideMaze(t, p) { return p.x >= t.x && p.y >= t.y && p.x < t.x + t.width && p.y < t.y + t.height; }
