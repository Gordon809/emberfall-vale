// Emberfall Vale — enemy.js
// One job: the creatures. Ashwolves hunt at night (spawn, chase, attack,
// die to the spear, flee at dawn); Duskdeer and Emberwisps are harmless
// ambient life that makes the vale feel alive.
'use strict';

const Enemy = {
  update(dt) {
    if (G.screen !== 'play' || G.paused) return;
    const night = Game.isNight();
    // Spawn the night's pack once, when darkness falls.
    if (night && !G.nightSpawned) {
      G.nightSpawned = true;
      const count = G.day >= 4 ? CFG.WOLF_SPAWN_LATE : CFG.WOLF_SPAWN_MIN;
      for (let i = 0; i < count; i++) this.spawnWolf();
      Game.say('Night falls — Ashwolves are hunting!');
      AudioSys.growl();
    }
    // Dawn: the pack melts back into the trees — only on the night→day
    // transition, so a wolf staged in daylight stays where it was put.

    for (const w of G.wolves) {
      if (w.cd > 0) w.cd -= dt;
      const d = dist(G.px, G.py, w.x, w.y);
      if (d > 520) { // too far: lope toward the player in big steps
        const a = Math.atan2(G.py - w.y, G.px - w.x);
        w.x += Math.cos(a) * CFG.WOLF_SPEED * 1.35 * dt;
        w.y += Math.sin(a) * CFG.WOLF_SPEED * 1.35 * dt;
      } else if (d > 34) {
        const a = Math.atan2(G.py - w.y, G.px - w.x);
        // Wolves circle a little instead of beelining, so you can juke them.
        const wob = Math.sin(G.time * 1.7 + w.seed) * 0.5;
        w.x += Math.cos(a + wob) * CFG.WOLF_SPEED * dt;
        w.y += Math.sin(a + wob) * CFG.WOLF_SPEED * dt;
      } else if (w.cd <= 0) {
        w.cd = CFG.WOLF_ATTACK_CD;
        Player.damage(CFG.WOLF_DAMAGE);
        Game.say('An Ashwolf bites you!');
      }
      w.x = clamp(w.x, 30, CFG.WORLD_W - 30);
      w.y = clamp(w.y, 30, CFG.WORLD_H - 30);
    }
    // Dawn: the pack melts back into the trees.
    if (!night && G.nightSpawned) {
      for (const w of G.wolves) Game.burst(w.x, w.y, '#8a8f98', 6);
      G.wolves = [];
      G.nightSpawned = false;
    }

    // Duskdeer wander and graze; they never attack.
    for (const d of G.deer) {
      if (d.wait > 0) { d.wait -= dt; continue; }
      const dx = d.tx - d.x, dy = d.ty - d.y;
      const dd = Math.hypot(dx, dy);
      if (dd < 8) {
        d.wait = rngRange(G.rng, 2, 6);
        d.tx = clamp(d.x + rngRange(G.rng, -260, 260), 60, CFG.WORLD_W - 60);
        d.ty = clamp(d.y + rngRange(G.rng, -260, 260), 60, CFG.WORLD_H - 60);
      } else {
        d.x += (dx / dd) * 42 * dt;
        d.y += (dy / dd) * 42 * dt;
      }
    }
    // Emberwisps drift on their own slow circles.
    for (const w of G.wisps) {
      w.ph += dt;
      w.x += Math.cos(w.ph * 0.7) * 12 * dt;
      w.y += Math.sin(w.ph * 0.9) * 10 * dt;
    }
  },

  spawnWolf() {
    const ang = G.rng() * Math.PI * 2;
    const r = rngRange(G.rng, 560, 760);
    const x = clamp(G.px + Math.cos(ang) * r, 60, CFG.WORLD_W - 60);
    const y = clamp(G.py + Math.sin(ang) * r, 60, CFG.WORLD_H - 60);
    G.wolves.push({ x, y, hp: CFG.WOLF_HP, cd: 0, seed: G.rng() * 10 });
  },

  hitWolf(w) {
    w.hp -= 1;
    AudioSys.hit();
    Game.burst(w.x, w.y, '#c0392b', 10);
    Game.floatText(w.x, w.y - 24, 'Hit!', '#ff6a5e');
    if (w.hp <= 0) {
      G.wolves = G.wolves.filter((o) => o !== w);
      G.wolvesKilled += 1;
      Game.burst(w.x, w.y, '#6a6f78', 16);
      Game.say('Ashwolf driven off! +' + CFG.SCORE_PER_WOLF + ' score.');
    }
  },

  // The closest wolf, for the HUD threat arrow.
  nearestWolf() {
    let best = null, bd = Infinity;
    for (const w of G.wolves) {
      const d = dist(G.px, G.py, w.x, w.y);
      if (d < bd) { bd = d; best = w; }
    }
    return best ? { w: best, d: bd } : null;
  },

  spawnAmbient(rng) {
    G.deer = [];
    for (let i = 0; i < 5; i++) {
      const x = rngRange(rng, 120, CFG.WORLD_W - 120);
      const y = rngRange(rng, 120, CFG.WORLD_H - 120);
      G.deer.push({ x, y, tx: x, ty: y, wait: rngRange(rng, 0, 4) });
    }
    G.wisps = [];
    for (let i = 0; i < 10; i++) {
      G.wisps.push({ x: rngRange(rng, 120, CFG.WORLD_W - 120), y: rngRange(rng, 120, CFG.WORLD_H - 120), ph: rngRange(rng, 0, 6) });
    }
  },
};
