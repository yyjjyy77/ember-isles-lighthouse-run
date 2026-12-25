// Screenshot scenes behind ?shot=start|play|drive|end (with &seed=N).
// Each stages a real state of the real rules and paints it twice, setting
// window.__shotReady — so the shots are renders of the game's own code.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    // Mid-run: one crystal banked, Mara met, walking the road to the stones.
    s.crystals[0].collected = true;
    s.talked.add('mara');
    s.player.x = 1050; s.player.y = 1050; s.player.angle = -Math.PI / 2;
    s.elapsed = 183;
    s.toast = 'Sun-crystal 1/3 — 2 to go.'; s.toastUntil = 9999;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'drive') {
    // In the buggy on the south road, one crystal banked, dust behind.
    s.crystals[0].collected = true;
    s.player.vehicle = true;
    s.player.x = 1250; s.player.y = 1750; s.player.angle = 0;
    s.elapsed = 246;
    s.toast = 'Buggy! Much faster — Space to boost.'; s.toastUntil = 9999;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // The finish: all crystals, lighthouse lit, beam turning.
    for (const c of s.crystals) c.collected = true;
    s.talked.add('mara'); s.talked.add('bo'); s.talked.add('sage');
    s.player.x = 1600; s.player.y = 430; s.player.angle = -Math.PI / 2;
    s.elapsed = 512;
    s.won = { time: 512, score: 1240 };
    return { screen: SCREEN_OVER, best: 1240 };
  }
  // start (default): title over the village at dawn.
  s.player.x = 650; s.player.y = 1830;
  s.elapsed = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
