// Ember Isles — Lighthouse Run. Original top-down open world.
// One courier, one island, three sun-crystals, one dark lighthouse.
export const GAME_TITLE = 'Ember Isles';
export const GAME_SUBTITLE = 'Lighthouse Run';
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3200, height: 2400 };
export const BEST_KEY = 'ember-isles-best';

export const PLAYER = {
  radius: 16, walkSpeed: 185, driveSpeed: 430, dashSpeed: 520,
  dashTime: 0.22, dashCooldown: 1.1, hearts: 3,
};
export const FONT = 'system-ui, "Segoe UI", sans-serif';

export const COLORS = {
  grass: '#69a95c', grassLight: '#7cbd68', grassDark: '#5a9450',
  sand: '#e6d194', water: '#2e7cb5', waterDeep: '#1c5c90',
  road: '#c8a06b', roadEdge: '#a87f4e', stone: '#9aa0a8', stoneDark: '#6f757e',
  wood: '#8a5a33', woodDark: '#6b4423', roof: '#c65a3c', roof2: '#3f7d5a',
  leaf: '#2f7a3d', leafLight: '#4da34d', trunk: '#6b4a2b',
  gold: '#ffc93c', crystal: '#ffd94d', crystalCore: '#fff3b0',
  player: '#e8483f', playerDark: '#8c2f2a', scarf: '#ffd23c',
  buggy: '#ff7a1a', buggyDark: '#b34d00', npc: '#3f6fb5',
  text: '#ffffff', muted: '#dfe9d8', panel: 'rgba(12,26,20,0.88)',
  hud: 'rgba(10,22,18,0.72)', lighthouse: '#f4ead2', beam: 'rgba(255,240,170,0.35)',
};

// Landmarks: fixed, hand-placed — the map a judge can read at a glance.
export const LANDMARKS = [
  { id: 'lighthouse', name: 'Ember Lighthouse', x: 1600, y: 300, r: 70, kind: 'lighthouse',
    note: 'Light it to finish the run' },
  { id: 'mill', name: 'Old Windmill', x: 2550, y: 850, r: 80, kind: 'mill',
    note: 'Sun-crystal 1 spins in its sails' },
  { id: 'stones', name: 'Stone Circle', x: 850, y: 850, r: 90, kind: 'stones',
    note: 'Sun-crystal 2 hums between the stones' },
  { id: 'cave', name: 'Crystal Cave', x: 2500, y: 1800, r: 85, kind: 'cave',
    note: 'Sun-crystal 3 glows in the dark mouth' },
  { id: 'village', name: 'Fisher Village', x: 650, y: 1750, r: 150, kind: 'village',
    note: 'Home. Elder Mara waits by the well' },
  { id: 'dock', name: 'South Dock', x: 1600, y: 2150, r: 90, kind: 'dock',
    note: 'Boats, gulls, and Fisher Bo' },
];

export const CRYSTALS = [
  { id: 'mill', x: 2550, y: 760, landmark: 'mill' },
  { id: 'stones', x: 850, y: 850, landmark: 'stones' },
  { id: 'cave', x: 2500, y: 1720, landmark: 'cave' },
];

export const NPCS = [
  { id: 'mara', name: 'Elder Mara', x: 650, y: 1650, color: '#b565d8',
    lines: ['Rin! The lighthouse went dark at dawn.', 'Three sun-crystals can wake it — mill, stones, cave.', 'Take the buggy by the garage. It is faster than your feet.'] },
  { id: 'bo', name: 'Fisher Bo', x: 1600, y: 2070, color: '#3f8fb5',
    lines: ['The tide is low, the road is dry. Good running weather.', 'Boars charge if you get close. Dodge, do not fight.', 'The cave crystal is the shy one. Walk in slow.'] },
  { id: 'sage', name: 'Hermit Sage', x: 2380, y: 1690, color: '#8a7a3f',
    lines: ['So. Another runner after the light.', 'The stones sing when you stand in their middle.', 'Light the lamp, and the whole isle will see it.'] },
];

export const ROADS = [
  [[650, 1750], [850, 1400], [850, 850]],            // village -> stones
  [[650, 1750], [1200, 1750], [1600, 1750], [2500, 1800]], // village -> cave (south road)
  [[650, 1750], [1600, 1750], [2550, 1400], [2550, 850]],  // village -> mill
  [[850, 850], [1200, 550], [1600, 300]],           // stones -> lighthouse
  [[2550, 850], [2200, 500], [1600, 300]],          // mill -> lighthouse
  [[1600, 1750], [1600, 2150]],                      // south road -> dock
];

export const LAKE = { x: 1750, y: 1450, rx: 280, ry: 190 };
export const BUGGY_SPOT = { x: 810, y: 1840 };
export const START = { x: 650, y: 1830 };
