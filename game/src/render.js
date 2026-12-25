// Drawing only: world state in, pixels out. Top-down island, camera on the
// player, canvas HUD + minimap + panels. No network, no assets — all shapes.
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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  function font(size, bold) { const k = `${size}${bold ? 'b' : ''}`; if (!fonts.has(k)) fonts.set(k, `${bold ? '700 ' : ''}${size}px ${FONT}`); return fonts.get(k); }
  function text(value, x, y, size, color, align = 'left', bold = false) {
    ctx.font = font(size, bold); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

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

  function drawGround(cam, t) {
    // Sea, then the island ellipse with a sand ring.
    ctx.fillStyle = COLORS.waterDeep; ctx.fillRect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 1560, 1160, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = COLORS.sand; ctx.fillRect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80);
    ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 1500, 1100, 0, 0, TAU); ctx.clip();
    // Grass with a soft checker of two greens.
    const step = 120;
    for (let gy = Math.floor((cam.y - 40) / step) * step; gy < cam.y + VIEW.height + 40; gy += step) {
      for (let gx = Math.floor((cam.x - 40) / step) * step; gx < cam.x + VIEW.width + 40; gx += step) {
        ctx.fillStyle = ((gx / step + gy / step) % 2 === 0) ? COLORS.grass : COLORS.grassLight;
        ctx.fillRect(gx, gy, step, step);
      }
    }
    // Roads.
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const road of ROADS) {
      ctx.strokeStyle = COLORS.roadEdge; ctx.lineWidth = 34;
      ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
      ctx.strokeStyle = COLORS.road; ctx.lineWidth = 26;
      ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
    }
    // Lake with moving glints.
    ctx.fillStyle = COLORS.water;
    ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const yy = LAKE.y - 60 + i * 55 + Math.sin(t * 0.7 + i) * 8;
      ctx.beginPath(); ctx.ellipse(LAKE.x, yy, 90 - i * 18, 7, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // Sea waves outside the island.
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const wx = cam.x + ((i * 317 + t * 12) % (VIEW.width + 200)) - 100;
      ctx.beginPath(); ctx.arc(wx, cam.y + 60 + i * 110, 26, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  }

  function drawLandmark(lm, t, won) {
    const { x, y } = lm;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y + 46, lm.r * 0.8, 16, 0, 0, TAU); ctx.fill();
    if (lm.kind === 'lighthouse') {
      rect(x - 26, y - 110, 52, 150, COLORS.lighthouse);
      rect(x - 26, y - 70, 52, 22, '#c65a3c'); rect(x - 26, y - 10, 52, 22, '#c65a3c');
      rect(x - 32, y - 132, 64, 26, '#33414f');
      circle(x, y - 119, 10, won ? '#fff3b0' : '#ffd94d');
      if (won) {
        const a = t * 0.6;
        ctx.fillStyle = COLORS.beam;
        ctx.beginPath(); ctx.moveTo(x, y - 119);
        ctx.lineTo(x + Math.cos(a) * 420, y - 119 + Math.sin(a) * 120);
        ctx.lineTo(x + Math.cos(a + 0.35) * 420, y - 119 + Math.sin(a + 0.35) * 120);
        ctx.closePath(); ctx.fill();
      }
      text('EMBER LIGHTHOUSE', x, y + 78, 15, '#ffffff', 'center', true);
    } else if (lm.kind === 'mill') {
      rect(x - 30, y - 60, 60, 110, '#e8dcc0');
      ctx.fillStyle = COLORS.roof; ctx.beginPath(); ctx.moveTo(x - 36, y - 60); ctx.lineTo(x, y - 100); ctx.lineTo(x + 36, y - 60); ctx.closePath(); ctx.fill();
      const a = t * 0.8;
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 7;
      for (let i = 0; i < 4; i += 1) {
        const ang = a + (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.lineTo(x + Math.cos(ang) * 62, y - 78 + Math.sin(ang) * 62); ctx.stroke();
      }
      circle(x, y - 78, 8, '#6b4423');
      text('OLD WINDMILL', x, y + 78, 15, '#ffffff', 'center', true);
    } else if (lm.kind === 'stones') {
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * TAU - Math.PI / 2;
        const sx = x + Math.cos(a) * 58, sy = y + Math.sin(a) * 42;
        rect(sx - 11, sy - 42, 22, 52, i % 2 ? COLORS.stone : COLORS.stoneDark);
      }
      circle(x, y, 16, 'rgba(255,217,77,0.25)');
      text('STONE CIRCLE', x, y + 82, 15, '#ffffff', 'center', true);
    } else if (lm.kind === 'cave') {
      ctx.fillStyle = '#5a5148';
      ctx.beginPath(); ctx.ellipse(x, y + 10, 95, 70, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#17120e';
      ctx.beginPath(); ctx.ellipse(x, y + 18, 58, 44, 0, Math.PI, 0); ctx.fill();
      circle(x, y + 6, 12 + Math.sin(t * 2) * 3, 'rgba(255,217,77,0.8)');
      text('CRYSTAL CAVE', x, y + 96, 15, '#ffffff', 'center', true);
    } else if (lm.kind === 'village') {
      const houses = [[-110, -30, '#c65a3c'], [-30, -70, '#3f7d5a'], [60, -20, '#c65a3c'], [-70, 60, '#d8a03c'], [50, 70, '#3f7d5a']];
      for (const [hx, hy, roof] of houses) {
        rect(x + hx - 26, y + hy - 18, 52, 40, '#e8dcc0');
        ctx.fillStyle = roof; ctx.beginPath();
        ctx.moveTo(x + hx - 30, y + hy - 18); ctx.lineTo(x + hx, y + hy - 44); ctx.lineTo(x + hx + 30, y + hy - 18); ctx.closePath(); ctx.fill();
      }
      circle(x, y + 10, 14, COLORS.stone); circle(x, y + 10, 9, '#3a2f28');
      text('FISHER VILLAGE', x, y + 118, 15, '#ffffff', 'center', true);
    } else if (lm.kind === 'dock') {
      rect(x - 90, y - 8, 180, 16, COLORS.wood);
      rect(x - 60, y + 8, 120, 10, COLORS.woodDark);
      ctx.fillStyle = '#e8e2d0';
      ctx.beginPath(); ctx.moveTo(x - 110, y + 30); ctx.lineTo(x - 70, y + 30); ctx.lineTo(x - 90, y + 62); ctx.closePath(); ctx.fill();
      rect(x - 92, y + 28, 6, 34, COLORS.woodDark);
      text('SOUTH DOCK', x, y + 92, 15, '#ffffff', 'center', true);
    }
    ctx.restore();
  }

  function drawCharacter(x, y, angle, body, scarf, r, walking) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, r + 4, r * 0.9, r * 0.32, 0, 0, TAU); ctx.fill();
    const bob = walking ? Math.sin(performance.now() / 90) * 2 : 0;
    ctx.rotate(angle + Math.PI / 2);
    circle(0, bob, r, body);
    circle(0, bob - r * 0.55, r * 0.62, '#f2c9a0'); // face
    rect(-r * 0.7, bob - r * 0.25, r * 1.4, r * 0.42, scarf); // scarf
    ctx.fillStyle = '#3a2f28'; ctx.beginPath(); ctx.arc(0, bob - r * 0.7, r * 0.6, Math.PI, 0); ctx.fill(); // hair
    ctx.restore();
  }

  function drawBuggy(x, y, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 12, 34, 12, 0, 0, TAU); ctx.fill();
    rect(-30, -16, 60, 32, COLORS.buggy);
    rect(-8, -20, 26, 40, '#ffd23c');
    circle(-20, -18, 7, '#222'); circle(-20, 18, 7, '#222'); circle(18, -18, 7, '#222'); circle(18, 18, 7, '#222');
    ctx.restore();
  }

  function drawMinimap(world, cam, t) {
    const mw = 236, mh = 176, mx = VIEW.width - mw - 16, my = 16;
    const sx = mw / WORLD.width, sy = mh / WORLD.height;
    ctx.save();
    ctx.fillStyle = COLORS.hud; ctx.fillRect(mx - 8, my - 8, mw + 16, mh + 16);
    ctx.fillStyle = '#1c5c90'; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = COLORS.grass; ctx.beginPath(); ctx.ellipse(mx + (WORLD.width / 2) * sx, my + (WORLD.height / 2) * sy, 1560 * sx, 1160 * sy, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = COLORS.road; ctx.lineWidth = 2;
    for (const road of ROADS) { ctx.beginPath(); road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx + x * sx, my + y * sy) : ctx.lineTo(mx + x * sx, my + y * sy))); ctx.stroke(); }
    ctx.fillStyle = COLORS.water; ctx.beginPath(); ctx.ellipse(mx + LAKE.x * sx, my + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, TAU); ctx.fill();
    for (const lm of LANDMARKS) { circle(mx + lm.x * sx, my + lm.y * sy, 4, '#ffffff'); }
    for (const c of world.state.crystals) if (!c.collected) circle(mx + c.x * sx, my + c.y * sy, 3.5, COLORS.gold);
    // Route to the objective, dotted.
    const obj = world.objective();
    const p = world.state.player;
    ctx.strokeStyle = '#ffffff'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(mx + p.x * sx, my + p.y * sy); ctx.lineTo(mx + obj.x * sx, my + obj.y * sy); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 5 + Math.sin(t * 4) * 2;
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx + obj.x * sx, my + obj.y * sy, pulse, 0, TAU); ctx.stroke();
    circle(mx + BUGGY_SPOT.x * sx, my + BUGGY_SPOT.y * sy, 3, COLORS.buggy);
    circle(mx + p.x * sx, my + p.y * sy, 5, COLORS.player);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 7, 0, TAU); ctx.stroke();
    text('EMBER ISLES', mx + mw / 2, my + mh + 26, 12, '#ffffff', 'center', true);
    ctx.restore();
    // Viewport rectangle on the minimap.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
  }

  function drawHud(world, best, t) {
    const s = world.state; const got = world.crystalsGot();
    ctx.fillStyle = COLORS.hud;
    ctx.fillRect(16, 16, 340, 86);
    text(world.objective().label, 30, 44, 17, '#ffffff', 'left', true);
    text(`Sun-crystals  ${got}/3    Talked  ${s.talked.size}/3    Score ${world.score()}`, 30, 70, 14, COLORS.muted);
    // Hearts.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < s.player.hearts ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(36 + i * 28, 88, 9, 0, TAU); ctx.fill();
    }
    text(s.player.vehicle ? 'BUGGY' : 'ON FOOT', 120, 92, 13, s.player.vehicle ? COLORS.buggy : '#ffffff', 'left', true);
    // Controls hint, just under the quest panel, clear of the toast.
    ctx.fillStyle = COLORS.hud; ctx.fillRect(16, 108, 430, 26);
    text('WASD / click move · E talk · F buggy · Space dash · P pause', 28, 126, 13, COLORS.muted);
    // Toast.
    if (s.toast && s.elapsed < s.toastUntil) {
      ctx.fillStyle = COLORS.hud;
      ctx.fillRect(VIEW.width / 2 - 260, VIEW.height - 64, 520, 36);
      text(s.toast, VIEW.width / 2, VIEW.height - 40, 15, '#ffffff', 'center');
    }
    // Interact prompt.
    const near = world.nearestInteractable();
    if (near && !s.dialogue) {
      const label = near === 'buggy' ? 'E — Climb into the buggy' : near === 'npc' ? `E — Talk to ${world.nearestNpc().name}` : 'E — Light the lighthouse!';
      ctx.fillStyle = COLORS.hud; ctx.fillRect(VIEW.width / 2 - 150, VIEW.height - 116, 300, 34);
      text(label, VIEW.width / 2, VIEW.height - 93, 15, COLORS.gold, 'center', true);
    }
    // Dialogue.
    if (s.dialogue) {
      const npc = NPCS.find((n) => n.id === s.dialogue.npc);
      ctx.fillStyle = COLORS.panel; ctx.fillRect(190, VIEW.height - 190, 900, 110);
      ctx.fillStyle = npc.color; ctx.fillRect(190, VIEW.height - 190, 8, 110);
      text(npc.name, 220, VIEW.height - 152, 18, '#ffffff', 'left', true);
      text(npc.lines[s.dialogue.idx], 220, VIEW.height - 118, 17, COLORS.muted);
      text('E — next', 1060, VIEW.height - 96, 13, COLORS.gold, 'right');
    }
    drawMinimap(world, camera(s), t);
  }

  function drawPanel(title, lines, prompt, accent) {
    const w = 640, h = 150 + lines.length * 36;
    const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
    ctx.fillStyle = COLORS.panel; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = accent || COLORS.gold; ctx.fillRect(x, y, w, 6);
    text(title, VIEW.width / 2, y + 72, 42, '#ffffff', 'center', true);
    lines.forEach((line, i) => text(line, VIEW.width / 2, y + 118 + i * 36, 19, COLORS.muted, 'center'));
    text(prompt, VIEW.width / 2, y + h - 28, 17, COLORS.gold, 'center', true);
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
    // Grass tufts.
    ctx.strokeStyle = shade(COLORS.grassDark, 0.9); ctx.lineWidth = 2;
    for (const tf of world.tufts) {
      if (tf.x < cam.x - 20 || tf.x > cam.x + VIEW.width + 20 || tf.y < cam.y - 20 || tf.y > cam.y + VIEW.height + 20) continue;
      ctx.beginPath(); ctx.moveTo(tf.x, tf.y); ctx.lineTo(tf.x + Math.cos(tf.a) * 7, tf.y - 8); ctx.stroke();
    }
    for (const lm of LANDMARKS) drawLandmark(lm, t, !!state.won);
    // Trees and rocks, culled to the view.
    for (const rk of world.rocks) {
      if (rk.x < cam.x - 40 || rk.x > cam.x + VIEW.width + 40 || rk.y < cam.y - 40 || rk.y > cam.y + VIEW.height + 40) continue;
      circle(rk.x, rk.y, rk.r, COLORS.stone); circle(rk.x - rk.r * 0.25, rk.y - rk.r * 0.25, rk.r * 0.5, shade(COLORS.stone, 1.25));
    }
    for (const tr of world.trees) {
      if (tr.x < cam.x - 40 || tr.x > cam.x + VIEW.width + 40 || tr.y < cam.y - 40 || tr.y > cam.y + VIEW.height + 40) continue;
      circle(tr.x, tr.y + 6, tr.r, '#3a2a18');
      circle(tr.x, tr.y, tr.r, tr.hue > 0.5 ? COLORS.leaf : COLORS.leafLight);
      circle(tr.x - tr.r * 0.3, tr.y - tr.r * 0.3, tr.r * 0.45, shade(COLORS.leafLight, 1.2));
    }
    // Crystals, glowing.
    for (const c of state.crystals) {
      if (c.collected) continue;
      const pulse = 1 + Math.sin(t * 3 + c.x) * 0.15;
      circle(c.x, c.y, 26 * pulse, 'rgba(255,217,77,0.25)');
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.sin(t) * 0.2);
      ctx.fillStyle = COLORS.crystal;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(12, 0); ctx.lineTo(0, 22); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COLORS.crystalCore;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(6, 0); ctx.lineTo(0, 12); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // NPCs.
    for (const n of NPCS) {
      const walking = false;
      drawCharacter(n.x, n.y, Math.PI / 2, n.color, '#ffffff', 15, walking);
      text(n.name, n.x, n.y - 26, 13, '#ffffff', 'center', true);
    }
    // Boars.
    for (const b of state.boars) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
      ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 14, 0, 0, TAU); ctx.fill();
      circle(20, 0, 10, '#6b4a2b'); circle(24, -5, 3, '#ffffff'); circle(24, 5, 3, '#ffffff');
      ctx.restore();
    }
    // Buggy, parked or driven.
    if (!state.player.vehicle) drawBuggy(BUGGY_SPOT.x, BUGGY_SPOT.y, -0.4);
    // Player.
    const p = state.player;
    if (p.vehicle) drawBuggy(p.x, p.y, p.angle);
    else if (p.invuln <= 0 || Math.floor(p.invuln * 8) % 2 === 0) {
      drawCharacter(p.x, p.y, p.angle, COLORS.player, COLORS.scarf, 16, true);
      text('Rin', p.x, p.y - 28, 13, '#ffffff', 'center', true);
    }
    // Particles.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      circle(pt.x, pt.y, pt.size, pt.color);
    }
    ctx.globalAlpha = 1;
    // Route: dotted line to the objective.
    const obj = world.objective();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.setLineDash([10, 12]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(obj.x, obj.y); ctx.stroke();
    ctx.setLineDash([]);
    const pr = 14 + Math.sin(t * 4) * 4;
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(obj.x, obj.y, pr, 0, TAU); ctx.stroke();
    ctx.restore();
    // Day tint: a slow 4-minute cycle, never dark enough to hide the game.
    const dayPhase = (t % 240) / 240;
    const tint = dayPhase < 0.7 ? 0 : Math.sin((dayPhase - 0.7) / 0.3 * Math.PI) * 0.16;
    if (tint > 0) { ctx.fillStyle = `rgba(20,20,60,${tint})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
    // Screen-space HUD / panels (drawn in view coordinates, not world).
    ctx.save();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawPanel(`${GAME_TITLE}`, [`${GAME_SUBTITLE} — a courier, an island, a dark lighthouse.`, 'Collect 3 sun-crystals. Light the lamp. Mind the boars.', `Best score ${best} · WASD / click to move · E talk · F buggy · Space dash`], 'Press Space or click to start', COLORS.gold);
    } else {
      drawHud(world, best, t);
      if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The island waits for you.'], 'Press P to resume');
      else if (screen === SCREEN_OVER && state.won) {
        drawPanel('The Lighthouse Burns Again!', [
          `Time ${Math.floor(state.won.time / 60)}:${String(Math.floor(state.won.time % 60)).padStart(2, '0')}   ·   Score ${state.won.score}`,
          `Crystals 3/3 · Villagers met ${state.talked.size}/3 · Hearts left ${state.player.hearts}`,
          'Rin did it. The whole isle can see the light tonight.',
        ], 'Press Space to run it again');
      }
    }
    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
