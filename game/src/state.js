// Run creation, objective text, medals, and safely persisted campaign records.
import { DEPTHS } from './config.js';
import { generateMaze } from './maze-gen.js';

export function createRun(depthIndex = 0, seed = 1200) {
  const config = DEPTHS[depthIndex], maze = generateMaze(depthIndex, seed);
  const player = { x: maze.entrance.x + 0.5, y: maze.entrance.y + 0.5, vx: 0, vy: 0, facing: 1, moving: false, stamina: 100, invulnerable: 0 };
  return {
    depthIndex, config, maze, seed, player, oil: 100, flareTime: 0, flares: 3, chalk: 16,
    marks: [], thread: [{ x: player.x, y: player.y }], showThread: true,
    explored: new Uint8Array(maze.width * maze.height), visible: new Uint8Array(maze.width * maze.height),
    time: 0, steps: 0, score: 0, shards: 0, shardTotal: config.shards,
    keys: new Set(), keysFound: 0, dodged: 0, particles: [], texts: [], autoPath: [], distanceWalked: 0,
    camera: { x: 0, y: 0 }, flarePosition: null, timeStolen: 0,
    shake: 0, completed: false, flash: 0, flareUsed: 0, hitCount: 0,
  };
}
export function objective(run) {
  const count = run.keysFound ?? run.keys.size;
  if (count >= run.config.keys) return 'Reach the portal';
  if (run.config.keys === 1) return 'Find the brass key';
  return `Find the ${['first', 'second', 'third'][count]} key`;
}
export function formatTime(seconds, tenths = false) {
  const ticks = Math.floor(Math.max(0, seconds) * 10 + 1e-7);
  const safe = tenths ? ticks / 10 : Math.max(0, seconds);
  const text = `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
  return tenths ? `${text}.${ticks % 10}` : text;
}
export function calculateStars(run) {
  let stars = 1;
  if (run.time <= run.config.par * 1.5 || run.shards >= run.shardTotal * 0.6) stars++;
  if (run.time <= run.config.par && run.shards >= run.shardTotal * 0.75) stars++;
  return Math.min(3, stars);
}
export function finishDepth(run) {
  const stars = calculateStars(run);
  const timeBonus = Math.max(0, Math.round((run.config.par * 1.5 - run.time) * 8));
  return { depthIndex: run.depthIndex, name: run.config.name, time: run.time, par: run.config.par, steps: run.steps, shards: run.shards, shardTotal: run.shardTotal, dodged: run.dodged, timeStolen: run.timeStolen ?? 0, stars, score: run.score + timeBonus + stars * 300, timeBonus };
}
export function createCampaignTotals() { return { time: 0, steps: 0, shards: 0, shardTotal: 0, stars: 0, score: 0, dodged: 0, timeStolen: 0, depths: [] }; }
export function addDepthResult(totals, result) {
  for (const field of ['time', 'steps', 'shards', 'shardTotal', 'stars', 'score', 'dodged', 'timeStolen']) totals[field] = (totals[field] ?? 0) + (result[field] ?? 0);
  totals.depths.push(result);
  return totals;
}
export function loadProgress() {
  try {
    const data = JSON.parse(localStorage.getItem('lanternfall-progress-v1') || 'null');
    if (data && Number.isInteger(data.unlocked) && data.unlocked >= 0 && Array.isArray(data.bests)) return { unlocked: Math.min(4, data.unlocked), bests: data.bests, seed: data.seed ?? 1200 };
  } catch { /* Private browsing and corrupt saves still allow a fresh descent. */ }
  return { unlocked: 0, bests: [], seed: 1200 };
}
export function saveProgress(progress) {
  try { localStorage.setItem('lanternfall-progress-v1', JSON.stringify(progress)); } catch { /* Storage is optional. */ }
}
export function recordBest(progress, result) {
  progress.unlocked = Math.max(progress.unlocked, Math.min(4, result.depthIndex + 1));
  const old = progress.bests[result.depthIndex];
  if (!old || result.time < old.time) progress.bests[result.depthIndex] = { time: result.time, stars: result.stars, score: result.score };
  else old.stars = Math.max(old.stars, result.stars);
  saveProgress(progress);
  return progress;
}
