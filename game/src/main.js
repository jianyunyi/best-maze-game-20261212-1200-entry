// Boot, route intents, advance the campaign, and compose the two canvas views.
import { WIDTH, HEIGHT, VIEW_W, TILE } from './config.js';
import { createRun, loadProgress, recordBest, finishDepth, createCampaignTotals, addDepthResult, objective } from './state.js';
import { createInput, clearFrameInput } from './input.js';
import { updatePlayer, revealAroundPlayer } from './player.js';
import { updateWisps } from './wisps.js';
import { bfsPath } from './pathfinding.js';
import { createEffects, updateParticles } from './particles.js';
import { createAudio } from './audio.js';
import { renderWorld } from './render-world.js';
import { renderHUD } from './render-hud.js';
import { renderScreen } from './screens.js';
import { stagePhotograph } from './staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const query = new URLSearchParams(location.search);
const shot = ['cover','depths','dark','victory'].includes(query.get('shot')) ? query.get('shot') : null;
const progress = loadProgress();
const seed = query.get('seed') || progress.seed || 1937;
const app = { screen: 'menu', seed, progress, run: createRun(0, seed), totals: createCampaignTotals(), summary: null, muted: false, buttons: [], helpFrom: 'play', transition: 0 };
const audio = createAudio();
const input = createInput(canvas, () => audio.start());
let effects = createEffects(Number(seed) || 1937);
let previous = 0, phase = 0, lastHover = '';

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(WIDTH * dpr); canvas.height = Math.round(HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize(); window.addEventListener('resize', resize);

function emit(type, x, y, text) { effects(app.run, type, x, y, text); audio.play(type); }
function beginDepth(index, resetTotals = false) {
  if (resetTotals) app.totals = createCampaignTotals();
  app.run = createRun(index, app.seed);
  effects = createEffects((Number(app.seed) || 1937) + index * 91);
  revealAroundPlayer(app.run);
  app.screen = 'play'; app.transition = .3; lastHover = '';
  document.getElementById('access').textContent = `${app.run.config.name}. ${objective(app.run)}.`;
}
function completeDepth() {
  if (app.run.completed) return;
  app.run.completed = true;
  app.summary = finishDepth(app.run);
  addDepthResult(app.totals, app.summary);
  app.progress.seed = app.seed;
  recordBest(app.progress, app.summary);
  app.screen = app.run.depthIndex === 4 ? 'victory' : 'summary';
  app.transition = .5; emit('victory', app.run.player.x, app.run.player.y);
}
function activate(id, depth) {
  audio.play('click');
  if (id === 'start' || id === 'depth') beginDepth(depth ?? 0, true);
  if (id === 'resume') app.screen = 'play';
  if (id === 'restart') beginDepth(app.run.depthIndex);
  if (id === 'menu') app.screen = 'menu';
  if (id === 'next') beginDepth(app.run.depthIndex + 1);
  if (id === 'replay') beginDepth(0, true);
  if (id === 'close-help') app.screen = app.helpFrom;
}
function pointerTile(pointer) {
  return { x: Math.floor((pointer.x + app.run.camera.x) / TILE), y: Math.floor((pointer.y + app.run.camera.y) / TILE) };
}
function routeIntents() {
  const pressed = input.pressed;
  if (pressed.has('m')) app.muted = audio.toggle();
  if (pressed.has('h')) {
    if (app.screen === 'help') app.screen = app.helpFrom;
    else { app.helpFrom = app.screen; app.screen = 'help'; }
  }
  if (pressed.has('p') || pressed.has('escape')) {
    if (app.screen === 'play') app.screen = 'pause';
    else if (app.screen === 'pause') app.screen = 'play';
    else if (app.screen === 'help') app.screen = app.helpFrom;
  }
  if (pressed.has('r') && ['play','pause'].includes(app.screen)) beginDepth(app.run.depthIndex);
  if (pressed.has('enter')) {
    if (app.screen === 'menu') beginDepth(0, true);
    else if (app.screen === 'pause') app.screen = 'play';
    else if (app.screen === 'summary') beginDepth(app.run.depthIndex + 1);
    else if (app.screen === 'victory') app.screen = 'menu';
  }
  if (input.click) {
    const hit = app.buttons.find(button => input.click.x >= button.x && input.click.x <= button.x + button.w && input.click.y >= button.y && input.click.y <= button.y + button.h);
    if (hit) activate(hit.id, hit.depth);
    else if (app.screen === 'play' && input.click.x < VIEW_W) {
      app.run.autoPath = bfsPath(app.run.maze, app.run.player, pointerTile(input.click), { keys: app.run.keys })?.slice(1) ?? [];
    }
  }
  if (app.screen === 'play' && input.mouse.x >= 0 && input.mouse.x < VIEW_W) {
    const tile = pointerTile(input.mouse), hover = `${tile.x},${tile.y},${Math.floor(app.run.player.x)},${Math.floor(app.run.player.y)}`;
    if (hover !== lastHover) {
      app.run.previewPath = bfsPath(app.run.maze, app.run.player, tile, { keys: app.run.keys }) ?? [];
      lastHover = hover;
    }
    canvas.style.cursor = app.run.previewPath?.length ? 'pointer' : 'default';
  } else {
    app.run.previewPath = [];
    canvas.style.cursor = app.buttons.some(button => input.mouse.x >= button.x && input.mouse.x <= button.x + button.w && input.mouse.y >= button.y && input.mouse.y <= button.y + button.h) ? 'pointer' : 'default';
  }
}
function update(dt) {
  routeIntents();
  const run = app.run;
  app.transition = Math.max(0, app.transition - dt);
  if (app.screen === 'play') {
    run.time += dt;
    const finished = updatePlayer(run, input, dt, emit);
    updateWisps(run, dt, emit);
    updateParticles(run, dt);
    run.shake = Math.max(0, run.shake - dt);
    const targetX = Math.max(0, Math.min(run.maze.width * TILE - VIEW_W, run.player.x * TILE - VIEW_W * .47));
    const targetY = Math.max(0, Math.min(run.maze.height * TILE - HEIGHT, run.player.y * TILE - HEIGHT * .52));
    const ease = 1 - Math.exp(-dt * 8);
    run.camera.x += (targetX - run.camera.x) * ease; run.camera.y += (targetY - run.camera.y) * ease;
    audio.update(run.time, Math.hypot(run.player.x - run.maze.exit.x - .5, run.player.y - run.maze.exit.y - .5));
    if (finished) completeDepth();
  } else if (app.screen === 'victory' || app.screen === 'summary') updateParticles(run, dt);
  clearFrameInput(input);
}
function render() {
  ctx.fillStyle = '#0b1626'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  if (app.run.shake > 0) ctx.translate(Math.sin(phase * 113) * app.run.shake * 13, Math.cos(phase * 97) * app.run.shake * 9);
  renderWorld(ctx, app.run, phase, { victory: app.screen === 'victory' }); ctx.restore();
  renderHUD(ctx, app.run, phase);
  app.buttons = renderScreen(ctx, app, phase) || [];
  if (app.transition > 0) { ctx.fillStyle = `rgba(7,17,27,${app.transition * .7})`; ctx.fillRect(0, 0, WIDTH, HEIGHT); }
}
function frame(timestamp) {
  const dt = Math.min(.035, Math.max(0, (timestamp - previous) / 1000)); previous = timestamp;
  if (!shot) { phase += dt; update(dt); }
  render();
  window.__lanternfall.ready = true;
  if (!shot) requestAnimationFrame(frame);
}

// A read-only snapshot keeps smoke tests small and does not change game rules.
window.__lanternfall = {
  ready: false,
  snapshot() {
    const run = app.run;
    return { screen: app.screen, depth: run.depthIndex, player: { x: run.player.x, y: run.player.y }, time: run.time, steps: run.steps, oil: run.oil,
      flares: run.flares, flareTime: run.flareTime, chalk: run.chalk, marks: run.marks.length, keys: run.keysFound, shards: run.shards, score: run.score,
      objective: objective(run), muted: app.muted, explored: run.explored.reduce((sum, value) => sum + value, 0), autoPath: run.autoPath.length,
      camera: { ...run.camera }, maze: { width: run.maze.width, height: run.maze.height, grid: Array.from(run.maze.grid), gates: run.maze.gates.map(g => ({ ...g })),
        items: run.maze.items.map(item => ({ ...item })), entrance: { ...run.maze.entrance }, exit: { ...run.maze.exit } } };
  },
};
if (shot) { stagePhotograph(app, shot, seed); phase = 8.375; }
else { revealAroundPlayer(app.run); }
requestAnimationFrame(frame);
