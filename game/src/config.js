// Shared palette, five handcrafted difficulty profiles, and movement tuning.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const VIEW_W = 904;
// TILE is a design reference only; every depth uses the shared fitted transform.
export const TILE = 36;
export const DEPTHS = [
  { name: 'The Sunken Steps', width: 18, height: 14, wisps: 1, keys: 1, shards: 8, braid: 0.04, drain: 0.72, par: 180, lightRadius: 170, wallColor: '#44685A', wispSpeed: 0.55, subtitle: 'Learn the language of light.', description: 'One seal · a slow wandering spirit' },
  { name: 'Mossmarket', width: 21, height: 16, wisps: 1, keys: 1, shards: 10, braid: 0.05, drain: 0.84, par: 240, lightRadius: 160, wallColor: '#3D5C50', wispSpeed: 0.8, subtitle: 'Old streets remember your footsteps.', description: 'Looping lanes · one restless spirit' },
  { name: 'The Drowned Archive', width: 24, height: 18, wisps: 2, keys: 2, shards: 12, braid: 0.05, drain: 1.02, par: 330, lightRadius: 150, wallColor: '#3D5C50', wispSpeed: 1, subtitle: 'Some stories should stay asleep.', description: 'Two seals · a thirstier lantern' },
  { name: 'Bellfoundry Deep', width: 27, height: 20, wisps: 2, keys: 2, shards: 14, braid: 0.04, drain: 1.20, par: 420, lightRadius: 130, wallColor: '#3A5A5E', wispSpeed: 1, subtitle: 'The bells ring for the living.', description: 'Long passages · two hunters' },
  { name: 'Heart of the Dark', width: 30, height: 22, wisps: 3, keys: 3, shards: 16, braid: 0.035, drain: 1.38, par: 540, lightRadius: 110, wallColor: '#35525C', wispSpeed: 1, subtitle: 'Carry one small flame to the end.', description: 'Three seals · the Heart Lantern' },
];
export const PALETTE = {
  background: '#0B1210', panel: '#101C19', border: '#2A4038', wall: '#3D5C50', wallTop: '#5E8574', wallFront: '#22362E',
  floor: '#16241F', floorAlt: '#131F1B', teal: '#8FB3A4', amber: '#FFB84D', gold: '#E8C84D',
  exit: '#4DE8B0', wisp: '#7AD0FF', red: '#FF7A5C', parchment: '#F2E8CF', muted: '#8FB3A4',
};
export const COLORS = PALETTE;
export const TUNING = { speed: 3.25, darkSpeed: 2.0, dashSpeed: 6.9, radius: 0.24, staminaDrain: 38, staminaRegen: 24, flareDuration: 5, flareRadius: 90 };
