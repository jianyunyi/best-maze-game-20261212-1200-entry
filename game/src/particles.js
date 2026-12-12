// Seeded bursts, ember motes and floating pickup lettering shared by every depth.
import { mulberry32 } from './rng.js';

export function createEffects(seed = 1) {
  const random = mulberry32(seed);
  return function burst(run, type, x, y, text) {
    const color = ({ shard:'#FFB84D',key:'#E8C84D',oil:'#8FB3A4',gate:'#E8C84D',chalk:'#EDE6D6',flare:'#FFF3D6',hit:'#FF7A5C',victory:'#FFD98A' })[type] ?? '#FFB84D';
    const count = type === 'step' ? 0 : type === 'victory' ? 100 : type === 'flare' ? 38 : 17;
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2, speed = .2 + random() * (type === 'flare' ? 3 : 1.5);
      run.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .3, life: .6 + random(), maxLife: 1.6, color, size: 1.3 + random() * 2.5 });
    }
    if (text) run.texts.push({ x, y: y - .4, text, color, life: 1.8, maxLife: 1.8 });
  };
}

export function updateParticles(run, dt) {
  for (const p of run.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= dt * .12; p.life -= dt; }
  for (const t of run.texts) { t.y -= dt * .35; t.life -= dt; }
  run.particles = run.particles.filter(p => p.life > 0);
  run.texts = run.texts.filter(t => t.life > 0);
}
