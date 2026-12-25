// Boot and the one loop: input every frame, world in fixed 1/60 s steps,
// renderer paints what is there. Screens: title, play, paused, over (win).
//
// ?seed=N fixes the island. ?shot=start|play|drive|end stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP, VIEW, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRYSTAL, EVENT_HIT, EVENT_TALK, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_INTERACT, ACTION_MOUNT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261226;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Tiny WebAudio blips, no files. M toggles mute.
let audio = null; let muted = false;
function beep(freq, dur = 0.12, type = 'sine', vol = 0.08) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(); const g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, world, scene.screen, scene.best, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  // Test hook only: lets a local play-test read state; the game never uses it.
  window.__ember = { world, screen: () => screen };
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(m) { status.textContent = m; }
  function startGame() {
    world.reset(); accumulator = 0; screen = SCREEN_PLAY;
    announce('Playing. Find the 3 sun-crystals.');
  }
  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.won && world.state.won.score > best) { best = world.state.won.score; saveBest(best); }
    announce(`The lighthouse burns again. Score ${world.state.won ? world.state.won.score : 0}. Best ${best}.`);
  }
  function react(events) {
    if (events & EVENT_CRYSTAL) { beep(880, 0.18, 'sine', 0.1); beep(1320, 0.22, 'sine', 0.07); }
    if (events & EVENT_TALK) beep(520, 0.1, 'triangle', 0.06);
    if (events & EVENT_HIT) beep(140, 0.25, 'sawtooth', 0.08);
    if (events & EVENT_WIN) { beep(660, 0.2); setTimeout(() => beep(880, 0.25), 180); setTimeout(() => beep(1100, 0.4), 380); endGame(); }
  }

  // Click (CSS pixels) -> world coordinates, through the renderer's camera.
  function clickToWorld(c) {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    const ox = (window.innerWidth - VIEW.width * scale) / 2;
    const oy = (window.innerHeight - VIEW.height * scale) / 2;
    const vx = (c.x - ox) / scale, vy = (c.y - oy) / scale;
    const p = world.state.player;
    const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
    const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
    return { x: camX + vx, y: camY + vy };
  }

  // One fixed step. Input is taken here, once per step.
  function stepOnce() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) { screen = SCREEN_PAUSED; announce('Paused.'); return; }
    const click = input.takeClick();
    const events = world.step(STEP, {
      move: input.direction(),
      interact: !!(actions & ACTION_INTERACT),
      mount: !!(actions & ACTION_MOUNT),
      dash: !!(actions & ACTION_DASH),
      click: click ? clickToWorld(click) : null,
    });
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      const actions = input.takeActions();
      const click = input.takeClick();
      if ((actions & ACTION_CONFIRM) || click) startGame();
      renderer.draw(world.state, world, screen, best, world.state.elapsed);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      const actions = input.takeActions();
      input.takeClick();
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) { screen = SCREEN_PLAY; announce('Playing.'); }
      renderer.draw(world.state, world, screen, best, world.state.elapsed);
      return;
    }
    while (accumulator >= STEP && screen === SCREEN_PLAY) { stepOnce(); accumulator -= STEP; }
    if (screen !== SCREEN_PLAY) accumulator = 0;
    renderer.draw(world.state, world, screen, best, world.state.elapsed);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') muted = !muted; });

  announce('Ember Isles. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
