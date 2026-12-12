// Shared palette, five handcrafted difficulty profiles, and movement tuning.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const VIEW_W = 896;
export const TILE = 64;
export const DEPTHS = [
  { name: 'The Sunken Steps', width: 15, height: 11, wisps: 0, keys: 1, shards: 8, braid: 0.03, drain: 0.72, par: 150, subtitle: 'Learn the language of light.', description: 'A brass key. A way below.' },
  { name: 'Mossmarket', width: 19, height: 13, wisps: 1, keys: 1, shards: 12, braid: 0.15, drain: 0.84, par: 210, subtitle: 'Old streets remember your footsteps.', description: 'Looping lanes · one restless spirit' },
  { name: 'The Drowned Archive', width: 23, height: 15, wisps: 2, keys: 2, shards: 15, braid: 0.13, drain: 1.02, par: 285, subtitle: 'Some stories should stay asleep.', description: 'Two seals · a thirstier lantern' },
  { name: 'Bellfoundry Deep', width: 27, height: 17, wisps: 3, keys: 2, shards: 18, braid: 0.12, drain: 1.20, par: 365, subtitle: 'The bells ring for the living.', description: 'Long passages · three hunters' },
  { name: 'Heart of the Dark', width: 31, height: 21, wisps: 4, keys: 3, shards: 22, braid: 0.10, drain: 1.38, par: 480, subtitle: 'Carry one small flame to the end.', description: 'Three seals · the Heart Lantern' },
];
export const PALETTE = {
  background: '#0b1626', wall: '#223f48', wallTop: '#34515a', wallFront: '#142c36',
  floor: '#132931', teal: '#69b7af', amber: '#ffb347', gold: '#ffd27a',
  exit: '#34d399', wisp: '#aeeafa', red: '#cb6048', parchment: '#d8d1b2', muted: '#7e9b9d',
};
export const COLORS = PALETTE;
export const TUNING = { speed: 3.25, darkSpeed: 2.0, dashSpeed: 6.9, radius: 0.18, staminaDrain: 38, staminaRegen: 24, flareDuration: 5, flareRadius: 7.5 };
