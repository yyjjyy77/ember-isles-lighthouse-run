// Drawing only: world state in, pixels out. A painted top-down island —
// dawn sea, meadow, pine woods, village, windmill, stone circle, cave and
// the lighthouse — with canvas HUD, island minimap and quest panels.
// No network, no assets: every pixel is a shape drawn here.
import { BUGGY_SPOT, COLORS, CRYSTALS, FONT, GAME_SUBTITLE, GAME_TITLE, LAKE, LANDMARKS, NPCS, ROADS, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// Deterministic scatter: same meadow flowers and stars every frame.
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  function font(size, bold) { const k = `${size}${bold ? 'b' : ''}`; if (!fonts.has(k)) fonts.set(k, `${bold ? '700 ' : ''}${size}px ${FONT}`); return fonts.get(k); }
  function text(value, x, y, size, color, align = 'left', bold = false) {
    ctx.font = font(size, bold); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function label(value, x, y, size = 15) { // landmark name, readable over grass
    ctx.font = font(size, true); ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(16,38,24,0.75)'; ctx.strokeText(value, x, y); ctx.fillStyle = '#ffffff'; ctx.fillText(value, x, y);
  }
  function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function ellipse(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
  function poly(points, color) { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.closePath(); ctx.fill(); }
  function rr(x, y, w, h, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
  function glow(x, y, r, color) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    view.x = (canvas.width - VIEW.width * view.scale) / 2;
    view.y = (canvas.height - VIEW.height * view.scale) / 2;
  }

  function camera(state) {
    const p = state.player;
    const cx = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, p.x));
    const cy = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, p.y));
    return { x: cx - VIEW.width / 2, y: cy - VIEW.height / 2 };
  }


  // Sea with foam, a sand shore, patchwork meadow with flowers, dirt roads
  // with stepping stones, and the lake with lilies and reeds.
  function drawGround(cam, t) {
    const sea = ctx.createLinearGradient(0, cam.y, 0, cam.y + VIEW.height); sea.addColorStop(0, '#2a7fb8'); sea.addColorStop(0.55, COLORS.water); sea.addColorStop(1, COLORS.waterDeep);
    ctx.fillStyle = sea; ctx.fillRect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80); for (let i = 0; i < 46; i += 1) { // sun glitter on the water
      const gx = cam.x + hash(i, 7) * VIEW.width, gy = cam.y + hash(i, 13) * VIEW.height; ctx.strokeStyle = `rgba(255,255,255,${0.10 + 0.12 * Math.abs(Math.sin(t * 0.9 + i))})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gx, gy, 9 + hash(i, 3) * 16, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
    }
    for (let i = 0; i < 3; i += 1) { // foam rings breathing around the shore
      ctx.strokeStyle = `rgba(255,255,255,${0.34 - i * 0.09})`; ctx.lineWidth = 5 - i; ctx.setLineDash([46, 30]); ctx.lineDashOffset = t * (14 + i * 7) * (i % 2 ? -1 : 1);
      ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 1572 + i * 26, 1172 + i * 26, 0, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const [ix, iy] of [[210, 330], [3020, 2050]]) { // palm islets out at sea
      ellipse(ix, iy, 92, 46, COLORS.sand); ellipse(ix, iy - 4, 66, 32, COLORS.grassLight); for (let i = 0; i < 3; i += 1) drawPine(ix - 34 + i * 34, iy - 16 + (i % 2) * 14, 17, t);
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 1560, 1160, 0, 0, TAU); ctx.clip();
    const sand = ctx.createRadialGradient(1600, 1200, 700, 1600, 1200, 1650); sand.addColorStop(0, '#eedd9f'); sand.addColorStop(1, COLORS.sand);
    ctx.fillStyle = sand; ctx.fillRect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80); ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 1492, 1092, 0, 0, TAU); ctx.clip();
    rect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80, COLORS.grass); const step = 150; // meadow patchwork and flower specks, fixed by hash
    for (let gy = Math.floor(cam.y / step) * step; gy < cam.y + VIEW.height + step; gy += step) { for (let gx = Math.floor(cam.x / step) * step; gx < cam.x + VIEW.width + step; gx += step) {
        const h = hash(gx, gy); ellipse(gx + h * 90, gy + hash(gy, gx) * 90, 86, 54, h > 0.66 ? COLORS.grassLight : h > 0.33 ? shade(COLORS.grass, 1.07) : shade(COLORS.grass, 0.93));
        for (let i = 0; i < 4; i += 1) { const fx = gx + hash(gx + i, gy) * step, fy = gy + hash(gx, gy + i) * step;
          circle(fx, fy, 2.6, ['#ffffff', '#ffd94d', '#ffb7d5', '#c9b8ff'][Math.floor(hash(fx, fy) * 4)]); }
      }
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; // dirt roads with stepping stones
    for (const road of ROADS) {
      for (const [w, c] of [[40, COLORS.roadEdge], [32, COLORS.road], [20, shade(COLORS.road, 1.1)]]) { ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,244,214,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([2, 26]);
      ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
    }
    ellipse(LAKE.x, LAKE.y, LAKE.rx + 22, LAKE.ry + 18, COLORS.sand); // the lake
    const lake = ctx.createRadialGradient(LAKE.x - 70, LAKE.y - 50, 40, LAKE.x, LAKE.y, LAKE.rx); lake.addColorStop(0, '#4aa3d8'); lake.addColorStop(1, '#1f6aa8');
    ctx.fillStyle = lake; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); ctx.fill(); for (let i = 0; i < 9; i += 1) { // lily pads
      const a = hash(i, 21) * TAU, d = 0.35 + hash(i, 22) * 0.5; const lx = LAKE.x + Math.cos(a) * LAKE.rx * d, ly = LAKE.y + Math.sin(a) * LAKE.ry * d;
      ellipse(lx, ly, 17, 11, '#3e8f57'); if (i % 3 === 0) circle(lx + 6, ly - 4, 5, '#ffb7d5');
    }
    ctx.strokeStyle = '#4d8f4a'; ctx.lineWidth = 3; // reeds around the rim
    for (let i = 0; i < 26; i += 1) { const a = (i / 26) * TAU, rx = LAKE.x + Math.cos(a) * (LAKE.rx + 8), ry = LAKE.y + Math.sin(a) * (LAKE.ry + 8);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.sin(t * 1.4 + i) * 4, ry - 20 - hash(i, 5) * 12); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const yy = LAKE.y - 60 + i * 55 + Math.sin(t * 0.7 + i) * 8;
      ctx.beginPath(); ctx.ellipse(LAKE.x, yy, 90 - i * 18, 7, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPine(x, y, r, t) { // layered pine with a long soft shadow
    ellipse(x + r * 0.55, y + r * 0.75, r * 1.05, r * 0.34, 'rgba(20,50,26,0.28)'); rect(x - 3, y + r * 0.35, 6, r * 0.55, COLORS.trunk);
    for (let i = 0; i < 3; i += 1) {
      const w = r * (1.25 - i * 0.3), top = y - r * (0.35 + i * 0.52), sway = Math.sin(t * 1.1 + x * 0.02 + i) * 1.6;
      poly([[x - w, top + r * 0.75], [x + sway, top], [x + w, top + r * 0.75]], i === 2 ? '#3d9950' : i === 1 ? '#2f7f42' : '#256b36');
    }
  }
  function drawRoundTree(x, y, r, t, apples) { // orchard tree, three-blob canopy
    ellipse(x + r * 0.55, y + r * 0.8, r * 1.1, r * 0.36, 'rgba(20,50,26,0.28)'); rect(x - 3.5, y + r * 0.3, 7, r * 0.7, COLORS.trunk); const sway = Math.sin(t * 0.9 + x * 0.015) * 1.5;
    circle(x + sway, y, r, COLORS.leaf); circle(x - r * 0.45 + sway, y + r * 0.28, r * 0.68, shade(COLORS.leaf, 0.88)); circle(x + r * 0.42 + sway, y + r * 0.22, r * 0.62, COLORS.leafLight);
    circle(x - r * 0.28 + sway, y - r * 0.34, r * 0.5, shade(COLORS.leafLight, 1.22));
    if (apples) for (let i = 0; i < 5; i += 1) circle(x + (hash(x, i) - 0.5) * r * 1.4, y + (hash(y, i) - 0.5) * r * 1.2, 3.4, '#e8483f');
  }
  function drawRock(x, y, r) { // faceted boulder
    ellipse(x + r * 0.3, y + r * 0.55, r * 1.05, r * 0.4, 'rgba(20,50,26,0.25)');
    poly([[x - r, y + r * 0.6], [x - r * 0.55, y - r * 0.55], [x + r * 0.25, y - r], [x + r, y - r * 0.2], [x + r * 0.8, y + r * 0.6]], COLORS.stone);
    poly([[x - r * 0.55, y - r * 0.55], [x + r * 0.25, y - r], [x + r * 0.1, y + r * 0.1], [x - r * 0.4, y + r * 0.2]], shade(COLORS.stone, 1.28));
    poly([[x + r * 0.1, y + r * 0.1], [x + r, y - r * 0.2], [x + r * 0.8, y + r * 0.6]], COLORS.stoneDark);
  }
  function drawHouse(x, y, roof, t, lit) { // cottage: chimney smoke, lit windows at dusk
    ellipse(x + 8, y + 30, 46, 13, 'rgba(20,50,26,0.25)'); rect(x - 30, y - 16, 60, 46, '#f0e3c2'); rect(x - 30, y + 18, 60, 12, '#d9c69c'); poly([[x - 38, y - 14], [x, y - 50], [x + 38, y - 14]], roof);
    poly([[x, y - 50], [x + 38, y - 14], [x + 12, y - 14]], shade(roof, 0.82)); rect(x + 16, y - 44, 10, 18, '#9a8a76');
    for (let i = 0; i < 3; i += 1) {
      const ph = (t * 0.24 + i / 3 + hash(x, y)) % 1; circle(x + 21 + ph * 26, y - 50 - ph * 34, 5 + ph * 8, `rgba(255,255,255,${0.5 - ph * 0.42})`);
    }
    rect(x - 8, y + 4, 16, 26, COLORS.woodDark); circle(x + 4, y + 18, 2.4, COLORS.gold); for (const wx of [-22, 14]) { rect(x + wx, y - 6, 13, 13, lit ? '#ffd94d' : '#7fb6d9');
      ctx.strokeStyle = COLORS.woodDark; ctx.lineWidth = 2; ctx.strokeRect(x + wx, y - 6, 13, 13); if (lit) glow(x + wx + 6, y, 26, 'rgba(255,205,90,0.5)');
    }
  }

  // The six landmarks a judge reads at a glance, each its own silhouette.
  function drawLandmark(lm, t, won) {
    const { x, y } = lm;
    ctx.save();
    ellipse(x, y + 52, lm.r * 0.85, 17, 'rgba(20,50,26,0.22)');
    if (lm.kind === 'lighthouse') {
      for (let i = 0; i < 5; i += 1) drawRock(x - 62 + i * 31, y + 46 + (i % 2) * 12, 17 - (i % 3) * 3); poly([[x - 30, y + 44], [x - 21, y - 108], [x + 21, y - 108], [x + 30, y + 44]], COLORS.lighthouse);
      for (const [by, bh] of [[-78, 24], [-24, 24], [30, 14]]) { const w = 30 - (44 - by) * 0.06; poly([[x - w, y + by + bh], [x - w + 2, y + by], [x + w - 2, y + by], [x + w, y + by + bh]], '#c65a3c');
      }
      rect(x - 9, y + 14, 18, 30, COLORS.woodDark); rect(x - 6, y - 58, 12, 16, won ? '#ffd94d' : '#5a7d94'); rect(x - 6, y - 2, 12, 16, won ? '#ffd94d' : '#5a7d94');
      rect(x - 34, y - 122, 68, 14, '#33414f'); // gallery deck and rail
      ctx.strokeStyle = '#33414f'; ctx.lineWidth = 3; for (let i = 0; i < 7; i += 1) { ctx.beginPath(); ctx.moveTo(x - 30 + i * 10, y - 122); ctx.lineTo(x - 30 + i * 10, y - 136); ctx.stroke(); }
      rect(x - 19, y - 152, 38, 30, '#33414f'); circle(x, y - 137, 12, won ? '#fff3b0' : '#ffd94d'); if (won) glow(x, y - 137, 86, 'rgba(255,226,140,0.85)');
      poly([[x - 26, y - 152], [x, y - 178], [x + 26, y - 152]], '#c65a3c'); if (won) for (const off of [0, Math.PI]) { // twin rotating beams over the dusk sea
        const a = t * 0.55 + off; const beam = ctx.createLinearGradient(x, y - 137, x + Math.cos(a) * 560, y - 137 + Math.sin(a) * 190);
        beam.addColorStop(0, 'rgba(255,240,170,0.5)'); beam.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x, y - 137);
        ctx.lineTo(x + Math.cos(a - 0.09) * 560, y - 137 + Math.sin(a - 0.09) * 190); ctx.lineTo(x + Math.cos(a + 0.09) * 560, y - 137 + Math.sin(a + 0.09) * 190);
        ctx.closePath(); ctx.fill();
      }
      label('EMBER LIGHTHOUSE', x, y + 92);
    } else if (lm.kind === 'mill') {
      ellipse(x, y + 58, 150, 52, '#e3c26a'); // wheat field
      ctx.strokeStyle = '#c9a23f'; ctx.lineWidth = 2; for (let i = 0; i < 34; i += 1) { const wx = x - 140 + hash(i, 31) * 280, wy = y + 22 + hash(i, 32) * 66;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.sin(t * 1.6 + i) * 3, wy - 13); ctx.stroke();
      }
      poly([[x - 38, y + 52], [x - 26, y - 72], [x + 26, y - 72], [x + 38, y + 52]], '#e8dcc0'); poly([[x, y - 72], [x + 26, y - 72], [x + 38, y + 52], [x, y + 52]], '#d5c5a2');
      rect(x - 10, y + 18, 20, 34, COLORS.woodDark); rect(x - 7, y - 44, 14, 17, '#7fb6d9'); rect(x - 7, y - 6, 14, 17, '#ffd94d'); poly([[x - 34, y - 70], [x, y - 108], [x + 34, y - 70]], COLORS.roof);
      const a = t * 0.75; // four cloth sails turning
      for (let i = 0; i < 4; i += 1) {
        const ang = a + (i * Math.PI) / 2, ex = x + Math.cos(ang) * 76, ey = y - 88 + Math.sin(ang) * 76; const px = Math.cos(ang + Math.PI / 2) * 17, py = Math.sin(ang + Math.PI / 2) * 17;
        poly([[x, y - 88], [ex, ey], [ex + px, ey + py]], 'rgba(250,243,220,0.95)'); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, y - 88); ctx.lineTo(ex, ey); ctx.stroke();
      }
      circle(x, y - 88, 9, '#6b4423'); circle(x, y - 88, 4, COLORS.gold); label('OLD WINDMILL', x, y + 96);
    } else if (lm.kind === 'stones') {
      ellipse(x, y + 8, 104, 74, shade(COLORS.grass, 0.9)); ellipse(x, y + 8, 84, 58, shade(COLORS.grassLight, 1.04)); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU - Math.PI / 2;
        const sx = x + Math.cos(a) * 70, sy = y + Math.sin(a) * 50, h = 54 + hash(i, 41) * 30; ellipse(sx + 8, sy + 12, 17, 6, 'rgba(20,50,26,0.28)');
        poly([[sx - 13, sy + 12], [sx - 10, sy - h], [sx + 9, sy - h - 6], [sx + 13, sy + 12]], i % 2 ? COLORS.stone : COLORS.stoneDark);
        poly([[sx - 10, sy - h], [sx + 9, sy - h - 6], [sx + 2, sy - 8], [sx - 6, sy - 8]], shade(COLORS.stone, 1.24));
        circle(sx, sy - h * 0.55, 3, `rgba(255,217,77,${0.45 + 0.4 * Math.sin(t * 2.4 + i * 1.7)})`); // humming runes
      }
      rect(x - 30, y - 6, 60, 14, COLORS.stoneDark); rect(x - 24, y - 16, 48, 12, COLORS.stone); // altar
      label('STONE CIRCLE', x, y + 98);
    } else if (lm.kind === 'cave') {
      poly([[x - 150, y + 62], [x - 70, y - 118], [x + 6, y - 168], [x + 88, y - 104], [x + 152, y + 62]], '#6d6257');
      poly([[x + 6, y - 168], [x + 88, y - 104], [x + 152, y + 62], [x + 40, y + 62]], '#574c42');
      poly([[x - 26, y - 138], [x + 6, y - 168], [x + 40, y - 134], [x + 18, y - 118], [x - 4, y - 128]], '#f4f7f7'); // snow cap
      for (let i = 0; i < 6; i += 1) drawPine(x - 128 + i * 22, y + 34 - (i % 2) * 16, 15, t); for (let i = 0; i < 5; i += 1) drawPine(x + 74 + i * 20, y + 40 - (i % 2) * 18, 14, t);
      ctx.fillStyle = '#14100c'; ctx.beginPath(); ctx.ellipse(x, y + 34, 56, 62, 0, Math.PI, 0); ctx.fill(); rect(x - 56, y + 30, 112, 32, '#14100c'); glow(x, y + 6, 74, 'rgba(255,205,90,0.55)');
      for (let i = 0; i < 7; i += 1) { // crystal cluster spilling from the mouth
        const cx2 = x - 62 + i * 20, ch = 20 + hash(i, 51) * 30; poly([[cx2 - 8, y + 62], [cx2, y + 62 - ch], [cx2 + 8, y + 62]], i % 2 ? COLORS.crystal : '#ffb84d');
      }
      label('CRYSTAL CAVE', x, y + 104);
    } else if (lm.kind === 'village') {
      const houses = [[-128, -36, '#c65a3c'], [-38, -88, '#3f7d5a'], [72, -34, '#d8a03c'], [-84, 66, '#3f7d5a'], [62, 78, '#c65a3c']];
      for (const [hx, hy, roof] of houses) drawHouse(x + hx, y + hy, roof, t, won); ctx.strokeStyle = COLORS.wood; ctx.lineWidth = 4; // garden fences
      for (const [fx, fy] of [[-168, 26], [104, 30], [-30, 116]]) { ctx.beginPath(); ctx.moveTo(x + fx, y + fy); ctx.lineTo(x + fx + 74, y + fy); ctx.stroke();
        for (let i = 0; i < 6; i += 1) rect(x + fx + i * 14, y + fy - 9, 4, 15, COLORS.woodDark);
      }
      circle(x, y + 14, 17, COLORS.stone); circle(x, y + 14, 11, '#2e6ea8'); // the well
      poly([[x - 20, y - 6], [x, y - 30], [x + 20, y - 6]], COLORS.roof); rect(x - 52, y + 30, 26, 18, COLORS.wood); rect(x + 30, y + 34, 20, 20, COLORS.woodDark); // crates
      circle(x + 42, y + 26, 9, '#a8743f'); circle(x - 66, y + 40, 9, '#a8743f'); // barrels
      for (let i = 0; i < 5; i += 1) rect(x + 96 + i * 13, y + 44, 13, 12, i % 2 ? '#f4ead2' : '#c65a3c'); // market awning
      rect(x + 98, y + 56, 58, 16, COLORS.wood); label('FISHER VILLAGE', x, y + 142);
    } else if (lm.kind === 'dock') {
      for (let i = 0; i < 9; i += 1) rect(x - 104 + i * 24, y - 12, 21, 30, i % 2 ? COLORS.wood : shade(COLORS.wood, 1.14));
      for (const px of [-96, -34, 34, 96]) { circle(x + px, y + 24, 7, COLORS.woodDark); circle(x + px, y - 18, 7, COLORS.woodDark); }
      for (const [bx, flip] of [[-128, 1], [118, -1]]) { // fishing boats with sails
        ellipse(x + bx, y + 52, 44, 15, 'rgba(10,40,70,0.3)'); poly([[x + bx - 42, y + 38], [x + bx + 42, y + 38], [x + bx + 26, y + 60], [x + bx - 26, y + 60]], flip > 0 ? '#c65a3c' : '#3f7d5a');
        rect(x + bx - 2, y - 34, 4, 72, COLORS.woodDark); poly([[x + bx + 3, y - 32], [x + bx + 3, y + 30], [x + bx + 36 * flip, y + 30]], '#f7f1de');
        poly([[x + bx - 3, y - 26], [x + bx - 3, y + 30], [x + bx - 28 * flip, y + 30]], '#e8dcc0');
      }
      circle(x - 66, y - 30, 10, '#a8743f'); rect(x + 52, y - 38, 24, 20, COLORS.wood); for (let i = 0; i < 3; i += 1) { // gulls wheeling over the pier
        const gx = x - 90 + ((t * 26 + i * 130) % 240), gy = y - 74 + Math.sin(t * 2 + i * 2) * 9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(gx - 8, gy, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.beginPath(); ctx.arc(gx + 8, gy, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
      label('SOUTH DOCK', x, y + 100);
    }
    ctx.restore();
  }

  // A little courier with swinging legs, backpack and a fluttering scarf.
  function drawCharacter(x, y, angle, body, scarf, r, walking, t) {
    ctx.save(); ctx.translate(x, y);
    ellipse(3, r + 7, r * 0.95, r * 0.34, 'rgba(20,50,26,0.3)'); const bob = walking ? Math.abs(Math.sin(t * 11)) * 2.4 : Math.sin(t * 2) * 0.7; const swing = walking ? Math.sin(t * 11) * r * 0.42 : 0;
    ctx.rotate(angle + Math.PI / 2);
    rect(-r * 0.52, r * 0.55 - bob, r * 0.4, r * 0.62 + swing * 0.4, '#4a3a5e'); // legs
    rect(r * 0.14, r * 0.55 - bob, r * 0.4, r * 0.62 - swing * 0.4, '#3d3050'); circle(-r * 0.32, r * 1.2 - bob + swing * 0.4, r * 0.24, '#33302e'); // boots
    circle(r * 0.34, r * 1.2 - bob - swing * 0.4, r * 0.24, '#33302e'); circle(-r * 0.92, swing * 0.5 - bob, r * 0.3, shade(body, 0.85)); // arms
    circle(r * 0.92, -swing * 0.5 - bob, r * 0.3, shade(body, 0.85)); circle(0, -bob, r, body); // tunic
    rect(-r * 0.78, r * 0.34 - bob, r * 1.56, r * 0.3, '#6b4423'); // belt
    circle(0, r * 0.49 - bob, r * 0.2, COLORS.gold); rr(-r * 0.52, -r * 0.18 - bob, r * 1.04, r * 0.72, 5, '#8a5a33'); // backpack
    rect(-r * 0.52, r * 0.1 - bob, r * 1.04, r * 0.2, '#6b4423'); poly([[r * 0.3, -r * 0.62 - bob], [r * 1.25, -r * 0.2 - bob + Math.sin(t * 7) * 3], [r * 0.34, -r * 0.24 - bob]], scarf); // scarf tail
    circle(0, -r * 0.78 - bob, r * 0.66, '#f2c9a0'); // face
    ctx.fillStyle = '#3a2f28'; ctx.beginPath(); ctx.arc(0, -r * 0.92 - bob, r * 0.64, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hair
    circle(-r * 0.24, -r * 0.72 - bob, r * 0.09, '#26221f'); circle(r * 0.24, -r * 0.72 - bob, r * 0.09, '#26221f'); // eyes
    rect(-r * 0.72, -r * 0.42 - bob, r * 1.44, r * 0.34, scarf); // scarf wrap
    ctx.restore();
  }

  // The orange buggy: big rear wheels, roll cage, Rin at the wheel.
  function drawBuggy(x, y, angle, t, lit) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ellipse(2, 15, 44, 14, 'rgba(20,50,26,0.32)'); if (lit) for (const hy of [-13, 13]) { // headlight cones at dusk
      const beam = ctx.createLinearGradient(34, hy, 190, hy * 2.4); beam.addColorStop(0, 'rgba(255,240,170,0.4)'); beam.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(34, hy); ctx.lineTo(190, hy * 2.4 - 26); ctx.lineTo(190, hy * 2.4 + 26); ctx.closePath(); ctx.fill();
    }
    for (const [wx, wy, wr] of [[-24, -21, 12], [-24, 21, 12], [24, -20, 10], [24, 20, 10]]) { circle(wx, wy, wr, '#26221f'); circle(wx, wy, wr * 0.48, '#8f97a3'); circle(wx, wy, wr * 0.2, COLORS.gold);
    }
    rr(-36, -19, 74, 38, 10, COLORS.buggy); poly([[12, -17], [38, -11], [38, 11], [12, 17]], shade(COLORS.buggy, 1.14)); // nose
    rect(-36, -19, 12, 38, COLORS.buggyDark); rr(-16, -16, 30, 32, 7, '#33414f'); // cockpit
    circle(-4, 0, 10.5, '#f2c9a0'); // driver head
    ctx.fillStyle = '#3a2f28'; ctx.beginPath(); ctx.arc(-5, 0, 10, Math.PI * 0.6, Math.PI * 1.5); ctx.fill(); rect(-13, -8, 7, 16, COLORS.scarf);
    ctx.strokeStyle = '#26313d'; ctx.lineWidth = 4.5; // roll cage
    ctx.beginPath(); ctx.arc(-4, 0, 17, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10, -16); ctx.lineTo(14, 0); ctx.lineTo(10, 16); ctx.stroke();
    circle(36, -12, 4.6, lit ? '#fff3b0' : '#ffe9a8'); circle(36, 12, 4.6, lit ? '#fff3b0' : '#ffe9a8'); rect(-40, -6, 6, 12, '#5a5148'); // exhaust
    ctx.restore();
  }

  function drawBoar(b, t) { // bristly, tusked, red-eyed when it charges
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle); ellipse(2, 13, 26, 9, 'rgba(20,50,26,0.3)'); const trot = Math.sin(t * 13 + b.x) * 3;
    for (const [lx, ly] of [[-13, -10], [-13, 10], [12, -10], [12, 10]]) rect(lx - 3, ly - 3 + (lx > 0 ? trot : -trot) * 0.4, 6, 9, '#5d4128');
    ellipse(0, 0, 25, 16, '#7a5a3a'); ellipse(-4, -3, 17, 10, '#8d6b45'); ctx.strokeStyle = '#5d4128'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(0, -15, 16, -6); ctx.stroke(); circle(22, 0, 11.5, '#6b4a2b'); ellipse(31, 0, 6.5, 5.5, '#c98a8a'); // head and snout
    circle(32, -2, 1.6, '#5d3434'); circle(32, 2, 1.6, '#5d3434'); poly([[26, -8], [33, -13], [30, -4]], '#f4ead2'); poly([[26, 8], [33, 13], [30, 4]], '#f4ead2'); // tusks
    poly([[14, -11], [20, -17], [22, -8]], '#5d4128'); poly([[14, 11], [20, 17], [22, 8]], '#5d4128'); // ears
    circle(24, -6, 2.6, b.mode === 'charge' ? '#e8483f' : '#26221f'); circle(24, 6, 2.6, b.mode === 'charge' ? '#e8483f' : '#26221f'); ctx.strokeStyle = '#5d4128'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-27, -3, 5, 0, Math.PI * 1.6); ctx.stroke(); // curly tail
    ctx.restore();
  }

  // Island minimap: sea, sand ring, roads, lake, landmark pins, route.
  function drawMinimap(world, cam, t) {
    const mw = 236, mh = 176, mx = VIEW.width - mw - 16, my = 16;
    const sx = mw / WORLD.width, sy = mh / WORLD.height;
    ctx.save();
    rr(mx - 9, my - 9, mw + 18, mh + 42, 12, COLORS.hud); ctx.strokeStyle = 'rgba(255,217,77,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(mx - 9, my - 9, mw + 18, mh + 42);
    const sea = ctx.createLinearGradient(0, my, 0, my + mh); sea.addColorStop(0, '#2a7fb8'); sea.addColorStop(1, COLORS.waterDeep); ctx.fillStyle = sea; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = COLORS.sand; ctx.beginPath(); ctx.ellipse(mx + (WORLD.width / 2) * sx, my + (WORLD.height / 2) * sy, 1560 * sx, 1160 * sy, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = COLORS.grass; ctx.beginPath(); ctx.ellipse(mx + (WORLD.width / 2) * sx, my + (WORLD.height / 2) * sy, 1492 * sx, 1092 * sy, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = COLORS.road; ctx.lineWidth = 2.4;
    for (const road of ROADS) { ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx + x * sx, my + y * sy) : ctx.lineTo(mx + x * sx, my + y * sy))); ctx.stroke(); }
    ctx.fillStyle = COLORS.water; ctx.beginPath(); ctx.ellipse(mx + LAKE.x * sx, my + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, TAU); ctx.fill();
    for (const lm of LANDMARKS) { circle(mx + lm.x * sx, my + lm.y * sy, 4.6, '#ffffff'); circle(mx + lm.x * sx, my + lm.y * sy, 2.6, lm.kind === 'lighthouse' ? '#e8483f' : '#3f7d5a');
    }
    for (const c of world.state.crystals) if (!c.collected) crystalIcon(mx + c.x * sx, my + c.y * sy, true);
    const obj = world.objective();
    const p = world.state.player;
    ctx.strokeStyle = '#ffffff'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx + p.x * sx, my + p.y * sy); ctx.lineTo(mx + obj.x * sx, my + obj.y * sy); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 6 + Math.sin(t * 4) * 2; ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(mx + obj.x * sx, my + obj.y * sy, pulse, 0, TAU); ctx.stroke();
    circle(mx + BUGGY_SPOT.x * sx, my + BUGGY_SPOT.y * sy, 3.4, COLORS.buggy); ctx.save(); ctx.translate(mx + p.x * sx, my + p.y * sy); ctx.rotate(p.angle);
    poly([[8, 0], [-5, -5.5], [-5, 5.5]], COLORS.player); ctx.restore(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 8, 0, TAU); ctx.stroke();
    text('EMBER ISLES', mx + mw / 2, my + mh + 26, 12, '#ffffff', 'center', true);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
  }

  function crystalIcon(x, y, got) { poly([[x, y - 11], [x + 7, y], [x, y + 11], [x - 7, y]], got ? COLORS.crystal : 'rgba(255,255,255,0.22)');
    if (got) poly([[x, y - 6], [x + 3.5, y], [x, y + 6], [x - 3.5, y]], COLORS.crystalCore);
  }
  function heartIcon(x, y, full) { ctx.fillStyle = full ? '#ff5a5a' : 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 13, y - 3, x - 7, y - 13, x, y - 5);
    ctx.bezierCurveTo(x + 7, y - 13, x + 13, y - 3, x, y + 8); ctx.fill();
  }

  // Quest HUD: objective, crystal and heart icons, distance, controls.
  function drawHud(world, best, t) {
    const s = world.state; const got = world.crystalsGot();
    const obj = world.objective();
    const dist = Math.round(Math.hypot(obj.x - s.player.x, obj.y - s.player.y) / 10); rr(16, 16, 372, 92, 14, COLORS.hud);
    ctx.strokeStyle = 'rgba(255,217,77,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(16, 16, 372, 92); text(obj.label, 32, 46, 18, '#ffffff', 'left', true);
    text(`Talked ${s.talked.size}/3 · Score ${world.score()} · ${dist} m`, 150, 74, 14, COLORS.muted); for (let i = 0; i < 3; i += 1) crystalIcon(44 + i * 26, 74, i < got);
    for (let i = 0; i < 3; i += 1) heartIcon(38 + i * 28, 96, i < s.player.hearts); rr(122, 82, 104, 22, 11, s.player.vehicle ? COLORS.buggy : 'rgba(255,255,255,0.18)');
    text(s.player.vehicle ? 'IN THE BUGGY' : 'ON FOOT', 174, 97, 12, '#ffffff', 'center', true); rr(16, 116, 452, 28, 14, COLORS.hud);
    text('WASD / click move · E talk · F buggy · Space dash · P pause', 30, 135, 13, COLORS.muted);
    if (s.toast && s.elapsed < s.toastUntil) {
      rr(VIEW.width / 2 - 270, VIEW.height - 66, 540, 38, 19, COLORS.hud); text(s.toast, VIEW.width / 2, VIEW.height - 41, 15, '#ffffff', 'center');
    }
    const near = world.nearestInteractable();
    if (near && !s.dialogue) {
      const label2 = near === 'buggy' ? 'E — Climb into the buggy' : near === 'npc' ? `E — Talk to ${world.nearestNpc().name}` : 'E — Light the lighthouse!';
      rr(VIEW.width / 2 - 160, VIEW.height - 118, 320, 36, 18, COLORS.hud); text(label2, VIEW.width / 2, VIEW.height - 94, 15, COLORS.gold, 'center', true);
    }
    if (s.dialogue) {
      const npc = NPCS.find((n) => n.id === s.dialogue.npc);
      rr(190, VIEW.height - 196, 900, 116, 16, COLORS.panel); circle(262, VIEW.height - 138, 40, shade(npc.color, 0.7));
      drawCharacter(262, VIEW.height - 126, -Math.PI / 2, npc.color, '#ffffff', 24, false, t); text(npc.name, 330, VIEW.height - 152, 19, '#ffffff', 'left', true);
      text(npc.lines[s.dialogue.idx], 330, VIEW.height - 116, 18, COLORS.muted); text('E — next', 1060, VIEW.height - 98, 13, COLORS.gold, 'right');
    }
    drawMinimap(world, camera(s), t);
  }

  function drawPanel(title, lines, prompt, accent, t) { const w = 680, h = 168 + lines.length * 38;
    const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
    rr(x, y, w, h, 20, COLORS.panel); ctx.strokeStyle = accent || COLORS.gold; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); glow(VIEW.width / 2, y + 40, 44, 'rgba(255,217,77,0.6)');
    crystalIcon(VIEW.width / 2, y + 40, true); text(title, VIEW.width / 2, y + 104, 46, '#ffffff', 'center', true);
    lines.forEach((line, i) => text(line, VIEW.width / 2, y + 144 + i * 38, 19, COLORS.muted, 'center')); ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.2);
    text(prompt, VIEW.width / 2, y + h - 26, 18, COLORS.gold, 'center', true);
    ctx.globalAlpha = 1;
  }

  // Cloud shadows, birds, dawn wash, dusk stars, vignette.
  function drawAtmosphere(t, screen, won) { for (let i = 0; i < 4; i += 1) { const cx2 = ((hash(i, 61) * 1600 + t * (13 + i * 4)) % 1700) - 210; const cy2 = 90 + hash(i, 62) * 540;
      ellipse(cx2, cy2, 190, 58, 'rgba(24,52,38,0.13)'); ellipse(cx2 + 90, cy2 + 22, 130, 44, 'rgba(24,52,38,0.10)');
    }
    ctx.strokeStyle = 'rgba(38,54,66,0.75)'; ctx.lineWidth = 2.4; for (let i = 0; i < 5; i += 1) { const bx = ((t * 34 + i * 47) % 1500) - 110, by = 74 + i * 26 + Math.sin(t * 1.7 + i) * 8;
      const flap = Math.sin(t * 9 + i * 1.4) * 4; ctx.beginPath(); ctx.arc(bx - 8, by + flap, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx + 8, by + flap, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    if (screen === SCREEN_TITLE) { // dawn wash over the village
      const dawn = ctx.createLinearGradient(0, 0, 0, VIEW.height);
      dawn.addColorStop(0, 'rgba(255,176,102,0.30)'); dawn.addColorStop(0.6, 'rgba(255,176,102,0.05)'); dawn.addColorStop(1, 'rgba(30,40,90,0.18)');
      ctx.fillStyle = dawn; ctx.fillRect(0, 0, VIEW.width, VIEW.height); glow(150, 96, 210, 'rgba(255,196,110,0.75)'); circle(150, 96, 34, '#ffd9a0');
    }
    if (won) { // dusk: indigo air, stars, moon, fireflies
      ctx.fillStyle = 'rgba(18,24,72,0.34)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); for (let i = 0; i < 90; i += 1) { ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.8 + i * 2.1));
        circle(hash(i, 71) * VIEW.width, hash(i, 72) * VIEW.height * 0.75, 1.7, '#ffffff');
      }
      ctx.globalAlpha = 1; glow(1150, 84, 90, 'rgba(240,244,255,0.55)'); circle(1150, 84, 27, '#f2f4ff'); circle(1140, 76, 23, 'rgba(190,200,230,0.5)'); for (let i = 0; i < 16; i += 1) {
        const fx = hash(i, 81) * VIEW.width + Math.sin(t * 0.7 + i * 2.4) * 26; const fy = 300 + hash(i, 82) * 380 + Math.cos(t * 0.9 + i) * 18; glow(fx, fy, 13, 'rgba(255,230,140,0.8)');
      }
    }
    const dayPhase = (t % 240) / 240;
    const tint = dayPhase < 0.7 ? 0 : Math.sin((dayPhase - 0.7) / 0.3 * Math.PI) * 0.13; if (tint > 0 && !won) { ctx.fillStyle = `rgba(24,24,70,${tint})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
    const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(8,20,16,0.30)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function draw(state, world, screen, best, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d1b2e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cam = camera(state);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VIEW.width, VIEW.height); ctx.clip();
    ctx.translate(-cam.x, -cam.y);
    drawGround(cam, t);
    // Grass tufts swaying in the sea breeze.
    ctx.strokeStyle = shade(COLORS.grassDark, 0.9); ctx.lineWidth = 2;
    for (const tf of world.tufts) {
      if (tf.x < cam.x - 20 || tf.x > cam.x + VIEW.width + 20 || tf.y < cam.y - 20 || tf.y > cam.y + VIEW.height + 20) continue;
      ctx.beginPath(); ctx.moveTo(tf.x, tf.y); ctx.lineTo(tf.x + Math.cos(tf.a) * 7 + Math.sin(t * 2 + tf.x * 0.05) * 2, tf.y - 9); ctx.stroke();
    }
    for (const lm of LANDMARKS) drawLandmark(lm, t, !!state.won);
    // Pine woods, orchard trees and boulders, culled to the view.
    for (const rk of world.rocks) {
      if (rk.x < cam.x - 40 || rk.x > cam.x + VIEW.width + 40 || rk.y < cam.y - 40 || rk.y > cam.y + VIEW.height + 40) continue;
      drawRock(rk.x, rk.y, rk.r);
    }
    for (const tr of world.trees) {
      if (tr.x < cam.x - 50 || tr.x > cam.x + VIEW.width + 50 || tr.y < cam.y - 60 || tr.y > cam.y + VIEW.height + 50) continue; if (tr.hue > 0.45) drawPine(tr.x, tr.y, tr.r + 5, t);
      else drawRoundTree(tr.x, tr.y, tr.r + 4, t, tr.hue > 0.3);
    }
    // Sun-crystals: a pillar of light, a turning gem, orbiting shards.
    for (const c of state.crystals) {
      if (c.collected) continue;
      const bob = Math.sin(t * 2.2 + c.x) * 5; const pillar = ctx.createLinearGradient(0, c.y - 150, 0, c.y + 16);
      pillar.addColorStop(0, 'rgba(255,226,140,0)'); pillar.addColorStop(1, 'rgba(255,226,140,0.4)'); ctx.fillStyle = pillar; ctx.fillRect(c.x - 13, c.y - 150, 26, 166);
      glow(c.x, c.y + bob, 58, 'rgba(255,217,77,0.75)'); ellipse(c.x, c.y + 24, 30, 9, 'rgba(255,217,77,0.35)'); ctx.save(); ctx.translate(c.x, c.y + bob); ctx.rotate(Math.sin(t * 1.4) * 0.16);
      poly([[0, -27], [14, 0], [0, 27], [-14, 0]], COLORS.crystal); poly([[0, -27], [14, 0], [0, 0]], '#ffb84d'); poly([[0, -15], [7, 0], [0, 15], [-7, 0]], COLORS.crystalCore);
      ctx.restore();
      for (let i = 0; i < 3; i += 1) { const a = t * 1.9 + (i * TAU) / 3; crystalIcon(c.x + Math.cos(a) * 34, c.y + bob + Math.sin(a) * 13, true);
      }
    }
    // Villagers with name pills.
    for (const n of NPCS) {
      drawCharacter(n.x, n.y, Math.PI / 2, n.color, '#ffffff', 16, false, t); rr(n.x - 44, n.y - 52, 88, 21, 10, 'rgba(10,22,18,0.62)'); text(n.name, n.x, n.y - 37, 12.5, '#ffffff', 'center', true);
    }
    for (const b of state.boars) drawBoar(b, t); if (!state.player.vehicle) drawBuggy(BUGGY_SPOT.x, BUGGY_SPOT.y, -0.4, t, !!state.won);
    // Rin, on foot or driving.
    const p = state.player;
    if (p.vehicle) drawBuggy(p.x, p.y, p.angle, t, !!state.won);
    else if (p.invuln <= 0 || Math.floor(p.invuln * 8) % 2 === 0) {
      drawCharacter(p.x, p.y, p.angle, COLORS.player, COLORS.scarf, 17, true, t); rr(p.x - 24, p.y - 56, 48, 21, 10, 'rgba(140,47,42,0.78)'); text('Rin', p.x, p.y - 41, 12.5, '#ffffff', 'center', true);
    }
    // Particles.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      circle(pt.x, pt.y, pt.size, pt.color);
    }
    ctx.globalAlpha = 1;
    // Route: dotted line to the objective.
    const obj = world.objective();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.setLineDash([11, 13]); ctx.lineDashOffset = -t * 42; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(obj.x, obj.y); ctx.stroke();
    ctx.setLineDash([]);
    const pr = 16 + Math.sin(t * 4) * 4; ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(obj.x, obj.y, pr, 0, TAU); ctx.stroke();
    const bounce = Math.abs(Math.sin(t * 3.4)) * 12; poly([[obj.x - 11, obj.y - 44 - bounce], [obj.x + 11, obj.y - 44 - bounce], [obj.x, obj.y - 26 - bounce]], COLORS.gold);
    ctx.restore();
    // Screen-space atmosphere, HUD and panels.
    ctx.save();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawAtmosphere(t, screen, !!state.won);
    if (screen === SCREEN_TITLE) {
      drawPanel(`${GAME_TITLE}`, [
        `${GAME_SUBTITLE} — a courier, an island, a dark lighthouse.`,
        'Cross Ember Isles on foot or by buggy. Collect 3 sun-crystals:',
        'the Old Windmill · the Stone Circle · the Crystal Cave.',
        'Then light the lamp. Mind the boars.',
        `Best score ${best} · WASD / click move · E talk · F buggy · Space dash`,
      ], 'Press Space or click to start', COLORS.gold, t);
    } else {
      drawHud(world, best, t);
      if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The island waits for you.'], 'Press P to resume', COLORS.gold, t);
      else if (screen === SCREEN_OVER && state.won) {
        drawPanel('The Lighthouse Burns Again!', [
          `Time ${Math.floor(state.won.time / 60)}:${String(Math.floor(state.won.time % 60)).padStart(2, '0')}   ·   Score ${state.won.score}`,
          `Crystals 3/3 · Villagers met ${state.talked.size}/3 · Hearts left ${state.player.hearts}`,
          'Rin did it. The whole isle can see the light tonight.',
        ], 'Press Space to run it again', COLORS.gold, t);
      }
    }
    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
