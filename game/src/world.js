// Ember Isles rules and state — no drawing, no browser in here.
// One island, one courier, three crystals, one lighthouse to relight.
import { BUGGY_SPOT, CRYSTALS, LAKE, LANDMARKS, NPCS, PLAYER, START, WORLD } from './config.js';
import { createRandom } from './random.js';

export const EVENT_CRYSTAL = 1;
export const EVENT_WIN = 2;
export const EVENT_HIT = 4;
export const EVENT_TALK = 8;
export const EVENT_MOUNT = 16;

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, ax + t * dx, ay + t * dy);
}

export function createWorld(random) {
  // --- static scenery, grown once from the seed ---
  const trees = []; const rocks = []; const tufts = [];
  const blocked = (x, y, pad) => {
    for (const lm of LANDMARKS) if (dist(x, y, lm.x, lm.y) < lm.r + pad) return true;
    if (dist(x, y, START.x, START.y) < 160) return true;
    if (dist(x, y, BUGGY_SPOT.x, BUGGY_SPOT.y) < 120) return true;
    return false;
  };
  // Trees and rocks keep 64 px between centres: close pairs form pockets
  // a player can walk into but not out of, so the island never grows one.
  let guard = 0;
  while (trees.length < 230 && guard++ < 20000) {
    const x = 120 + random() * (WORLD.width - 240);
    const y = 120 + random() * (WORLD.height - 240);
    if (blocked(x, y, 60)) continue;
    const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
    if (lx * lx + ly * ly < 1.6) continue;
    if (trees.some((t) => dist(x, y, t.x, t.y) < 64)) continue;
    trees.push({ x, y, r: 13 + random() * 7, hue: random() });
  }
  guard = 0;
  while (rocks.length < 90 && guard++ < 20000) {
    const x = 120 + random() * (WORLD.width - 240);
    const y = 120 + random() * (WORLD.height - 240);
    if (blocked(x, y, 50)) continue;
    const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
    if (lx * lx + ly * ly < 1.6) continue;
    if (trees.some((t) => dist(x, y, t.x, t.y) < 64)) continue;
    if (rocks.some((rk) => dist(x, y, rk.x, rk.y) < 64)) continue;
    rocks.push({ x, y, r: 10 + random() * 14 });
  }
  guard = 0;
  while (tufts.length < 320 && guard++ < 4000) {
    const x = 80 + random() * (WORLD.width - 160);
    const y = 80 + random() * (WORLD.height - 160);
    tufts.push({ x, y, a: random() * TAU });
  }

  const state = {
    player: { x: START.x, y: START.y, angle: -Math.PI / 2, hearts: PLAYER.hearts,
      invuln: 0, dashTime: 0, dashCd: 0, boostTime: 0, vehicle: false, waypoint: null },
    crystals: CRYSTALS.map((c) => ({ ...c, collected: false })),
    talked: new Set(), dialogue: null, toast: '', toastUntil: 0,
    boars: [
      { x: 1300, y: 1000, angle: 0, mode: 'wander', t: 0, cool: 0 },
      { x: 2100, y: 1200, angle: 0, mode: 'wander', t: 0, cool: 0 },
      { x: 1100, y: 2000, angle: 0, mode: 'wander', t: 0, cool: 0 },
      { x: 2000, y: 1900, angle: 0, mode: 'wander', t: 0, cool: 0 },
    ],
    particles: [], elapsed: 0, won: null, started: false,
  };

  function reset() {
    state.player.x = START.x; state.player.y = START.y;
    state.player.angle = -Math.PI / 2; state.player.hearts = PLAYER.hearts;
    state.player.invuln = 0; state.player.dashTime = 0; state.player.dashCd = 0;
    state.player.boostTime = 0; state.player.vehicle = false; state.player.waypoint = null;
    for (const c of state.crystals) c.collected = false;
    state.talked = new Set(); state.dialogue = null;
    state.toast = 'Find the 3 sun-crystals — mill, stones, cave.'; state.toastUntil = 6;
    state.elapsed = 0; state.won = null; state.started = true;
    state.particles = [];
  }

  function crystalsGot() { return state.crystals.filter((c) => c.collected).length; }
  function objective() {
    const got = crystalsGot();
    if (state.won) return { x: 1600, y: 300, label: 'Lighthouse lit!' };
    if (got < 3) {
      const next = state.crystals.find((c) => !c.collected);
      const lm = LANDMARKS.find((l) => l.id === next.landmark);
      return { x: next.x, y: next.y, label: `Sun-crystal ${got + 1}/3 — ${lm.name}` };
    }
    return { x: 1600, y: 300, label: 'Return to the Lighthouse — press E' };
  }
  function score() {
    const timeBonus = Math.max(0, Math.round(900 - state.elapsed));
    return crystalsGot() * 100 + state.talked.size * 25 + timeBonus;
  }
  function nearestNpc() {
    let best = null; let bd = 80;
    for (const n of NPCS) { const d = dist(state.player.x, state.player.y, n.x, n.y); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function nearestInteractable() {
    const p = state.player;
    if (!p.vehicle && dist(p.x, p.y, BUGGY_SPOT.x, BUGGY_SPOT.y) < 70) return 'buggy';
    const npc = nearestNpc();
    if (npc && !p.vehicle) return 'npc';
    if (crystalsGot() === 3 && dist(p.x, p.y, 1600, 300) < 120) return 'lighthouse';
    return null;
  }
  function sparkle(x, y, n, color) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({ x, y, vx: (random() - 0.5) * 160, vy: (random() - 0.5) * 160,
        life: 0.7 + random() * 0.6, max: 1.3, color, size: 2 + random() * 3 });
    }
  }

  // Is a circle at (x, y) in the sea or the lake? (The big shapes: slide along them.)
  function hitsWater(x, y, r) {
    const ex = (x - WORLD.width / 2) / 1560, ey = (y - WORLD.height / 2) / 1160;
    if (ex * ex + ey * ey > 1) return true;
    const lx = (x - LAKE.x) / (LAKE.rx + r), ly = (y - LAKE.y) / (LAKE.ry + r);
    return lx * lx + ly * ly < 1;
  }
  // Move from (ox, oy) toward (nx, ny): axis-slide along water, then push
  // out of trees and rocks along the radial — so a rock directly ahead
  // slides you around it instead of wedging you against it.
  function collide(nx, ny, ox, oy, r) {
    let x = ox; let y = oy;
    if (!hitsWater(nx, oy, r)) x = nx;
    if (!hitsWater(x, ny, r)) y = ny;
    if (x === ox && y === oy && (nx !== ox || ny !== oy)) {
      // Wedged on a curve (a lake quadrant): both axis moves go into the
      // water. Try rotated moves and take the first free one, so the
      // player slides around the shore instead of stopping.
      const dx = nx - ox, dy = ny - oy;
      for (const deg of [45, -45, 90, -90, 135, -135, 180]) {
        const a = (deg * Math.PI) / 180;
        const rx = dx * Math.cos(a) - dy * Math.sin(a);
        const ry = dx * Math.sin(a) + dy * Math.cos(a);
        if (!hitsWater(ox + rx, oy + ry, r)) { x = ox + rx; y = oy + ry; break; }
      }
    }
    for (let pass = 0; pass < 2; pass += 1) {
      for (const t of trees) {
        const d = dist(x, y, t.x, t.y), min = r + t.r * 0.55;
        if (d < min && d > 0.01) { x = t.x + ((x - t.x) / d) * min; y = t.y + ((y - t.y) / d) * min; }
      }
      for (const rk of rocks) {
        const d = dist(x, y, rk.x, rk.y), min = r + rk.r * 0.8;
        if (d < min && d > 0.01) { x = rk.x + ((x - rk.x) / d) * min; y = rk.y + ((y - rk.y) / d) * min; }
      }
    }
    return { x, y };
  }
  // Push a point out of whatever it is inside (knockback only).
  function resolvePoint(x, y, r) {
    const ex = (x - WORLD.width / 2) / 1560, ey = (y - WORLD.height / 2) / 1160;
    const e = ex * ex + ey * ey;
    if (e > 1) { const s = 1 / Math.sqrt(e); x = WORLD.width / 2 + (x - WORLD.width / 2) * s; y = WORLD.height / 2 + (y - WORLD.height / 2) * s; }
    for (const t of trees) {
      const d = dist(x, y, t.x, t.y), min = r + t.r * 0.55;
      if (d < min && d > 0.01) { x = t.x + ((x - t.x) / d) * min; y = t.y + ((y - t.y) / d) * min; }
    }
    for (const rk of rocks) {
      const d = dist(x, y, rk.x, rk.y), min = r + rk.r * 0.8;
      if (d < min && d > 0.01) { x = rk.x + ((x - rk.x) / d) * min; y = rk.y + ((y - rk.y) / d) * min; }
    }
    const lx = (x - LAKE.x) / (LAKE.rx + r), ly = (y - LAKE.y) / (LAKE.ry + r);
    const le = lx * lx + ly * ly;
    if (le < 1) { const s = 1 / Math.sqrt(le); x = LAKE.x + (x - LAKE.x) * s; y = LAKE.y + (y - LAKE.y) * s; }
    return { x, y };
  }

  function step(dt, input) {
    let events = 0;
    if (state.won) { state.elapsed += dt; return events; }
    state.elapsed += dt;
    const p = state.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.boostTime > 0) p.boostTime -= dt;
    if (state.dialogue && state.elapsed > state.dialogue.until) state.dialogue = null;

    // Click-to-move: a waypoint the keys override.
    if (input.click) p.waypoint = input.click;
    let move = { x: input.move.x, y: input.move.y };
    if (move.x === 0 && move.y === 0 && p.waypoint) {
      const d = dist(p.x, p.y, p.waypoint.x, p.waypoint.y);
      if (d < 14) p.waypoint = null;
      else move = { x: (p.waypoint.x - p.x) / d, y: (p.waypoint.y - p.y) / d };
    } else if (move.x !== 0 || move.y !== 0) p.waypoint = null;

    if (input.dash && p.dashCd <= 0 && !p.vehicle) { p.dashTime = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown; }
    if (input.dash && p.vehicle) p.boostTime = 1.0;

    let speed = p.vehicle ? PLAYER.driveSpeed : PLAYER.walkSpeed;
    if (p.dashTime > 0) { p.dashTime -= dt; speed = PLAYER.dashSpeed; }
    if (p.boostTime > 0) speed *= 1.4;
    if (move.x !== 0 || move.y !== 0) {
      p.angle = Math.atan2(move.y, move.x);
      const c = collide(p.x + move.x * speed * dt, p.y + move.y * speed * dt, p.x, p.y, PLAYER.radius);
      p.x = c.x; p.y = c.y;
      if (p.vehicle && random() < dt * 20) {
        state.particles.push({ x: p.x - Math.cos(p.angle) * 20, y: p.y - Math.sin(p.angle) * 20,
          vx: -Math.cos(p.angle) * 40, vy: -Math.sin(p.angle) * 40, life: 0.5, max: 0.5, color: '#cbb98f', size: 3 });
      }
    }

    // Mount / dismount the buggy (F, or E beside it on foot).
    if (input.mount && p.vehicle) {
      p.vehicle = false; p.x += 34; events |= EVENT_MOUNT;
      state.toast = 'On foot again.'; state.toastUntil = state.elapsed + 2;
    } else if ((input.mount || input.interact) && !p.vehicle && dist(p.x, p.y, BUGGY_SPOT.x, BUGGY_SPOT.y) < 70) {
      p.vehicle = true; events |= EVENT_MOUNT;
      state.toast = 'Buggy! Much faster — Space to boost.'; state.toastUntil = state.elapsed + 3;
    }

    // Talk to an NPC (E).
    if (input.interact && !p.vehicle) {
      const npc = nearestNpc();
      if (npc) {
        if (state.dialogue && state.dialogue.npc === npc.id) {
          state.dialogue.idx += 1;
          if (state.dialogue.idx >= npc.lines.length) state.dialogue = null;
          else state.dialogue.until = state.elapsed + 6;
        } else {
          state.dialogue = { npc: npc.id, name: npc.name, idx: 0, until: state.elapsed + 6 };
          if (!state.talked.has(npc.id)) { state.talked.add(npc.id); events |= EVENT_TALK; }
        }
      } else if (crystalsGot() === 3 && dist(p.x, p.y, 1600, 300) < 120) {
        state.won = { time: state.elapsed, score: score() + 500 };
        events |= EVENT_WIN;
        sparkle(1600, 240, 60, '#ffd94d');
      }
    }

    // Crystals: walk (or drive) over one to take it.
    for (const c of state.crystals) {
      if (!c.collected && dist(p.x, p.y, c.x, c.y) < 44) {
        c.collected = true; events |= EVENT_CRYSTAL;
        sparkle(c.x, c.y, 36, '#ffd94d');
        const got = crystalsGot();
        state.toast = got === 3 ? 'All 3 crystals! Return to the Lighthouse!' : `Sun-crystal ${got}/3 — ${3 - got} to go.`;
        state.toastUntil = state.elapsed + 4;
      }
    }

    // Boars: wander, charge when close, knock the player down.
    for (const b of state.boars) {
      b.t -= dt; if (b.cool > 0) b.cool -= dt;
      const d = dist(b.x, b.y, p.x, p.y);
      let bdx = 0; let bdy = 0;
      if (b.mode === 'wander') {
        if (b.t <= 0) { b.angle = random() * TAU; b.t = 2 + random() * 2; }
        if (d < 170 && b.cool <= 0) { b.mode = 'charge'; b.t = 0.7; }
        bdx = Math.cos(b.angle) * 55 * dt; bdy = Math.sin(b.angle) * 55 * dt;
      } else {
        b.angle = Math.atan2(p.y - b.y, p.x - b.x);
        bdx = Math.cos(b.angle) * 265 * dt; bdy = Math.sin(b.angle) * 265 * dt;
        if (b.t <= 0) { b.mode = 'wander'; b.t = 2; b.cool = 4; }
      }
      const c = collide(b.x + bdx, b.y + bdy, b.x, b.y, 18); b.x = c.x; b.y = c.y;
      if (d < 36 && p.invuln <= 0 && !p.vehicle) {
        p.hearts -= 1; p.invuln = 2; b.mode = 'wander'; b.t = 3; b.cool = 5; events |= EVENT_HIT;
        const ka = Math.atan2(p.y - b.y, p.x - b.x);
        const kc = resolvePoint(p.x + Math.cos(ka) * 60, p.y + Math.sin(ka) * 60, PLAYER.radius);
        p.x = kc.x; p.y = kc.y;
        state.toast = p.hearts > 0 ? 'A boar charged you! Watch the bushes.' : 'You woke up back in the village.';
        state.toastUntil = state.elapsed + 3;
        if (p.hearts <= 0) { p.hearts = PLAYER.hearts; p.x = START.x; p.y = START.y; p.waypoint = null; }
      }
    }

    // Particles fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    return events;
  }

  reset();
  return { state, trees, rocks, tufts, reset, step, crystalsGot, objective, score, nearestInteractable, nearestNpc };
}

// Re-export the seeded RNG helper for shots.
export { createRandom };
