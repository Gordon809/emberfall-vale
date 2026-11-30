// Emberfall Vale — main.js
// One job: the game loop and the state machine — menu / play / win / lose,
// the day cycle, weather, floating text and particles, and the click
// dispatcher. It wires every other file together and nothing else.
'use strict';

const Game = {
  canvas: null,
  last: 0,

  init() {
    this.canvas = document.getElementById('game');
    this.canvas.width = CFG.VIEW_W;
    this.canvas.height = CFG.VIEW_H;
    World.ctx = this.canvas.getContext('2d');
    try { G.high = parseInt(window.localStorage.getItem(CFG.HIGH_KEY) || '0', 10) || 0; } catch (e) { G.high = 0; }
    Input.init(this.canvas);
    this.newRun(1);
    Shots.applyFromUrl();
    window.addEventListener('resize', () => this.fitCanvas());
    this.fitCanvas();
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  fitCanvas() {
    const s = Math.min(window.innerWidth / CFG.VIEW_W, window.innerHeight / CFG.VIEW_H, 1);
    this.canvas.style.width = Math.floor(CFG.VIEW_W * s) + 'px';
    this.canvas.style.height = Math.floor(CFG.VIEW_H * s) + 'px';
  },

  // Fresh run: seeded world, fresh inventory, Wren at the clearing.
  newRun(seed) {
    G.seed = seed;
    G.rng = makeRng(seed * 7919 + 13);
    G.day = 1; G.time = 20;
    G.px = 1200; G.py = 800; G.fx = 1; G.fy = 0;
    G.hp = CFG.MAX_HP; G.hunger = CFG.MAX_HUNGER;
    G.inv = { wood: 0, stone: 0, berries: 0, herbs: 0, fiber: 0 };
    G.crafted = 0; G.wolvesKilled = 0; G.gathered = 0;
    G.buildings = []; G.wolves = []; G.floats = []; G.parts = [];
    G.hasSpear = false; G.hasTorch = false;
    G.craftOpen = false; G.paused = false; G.helpOpen = false;
    G.cold = false; G.message = ''; G.messageT = 0;
    G.score = 0; G.won = false; G.nightSpawned = false;
    G.raining = false; G.fog = 0.7;
    G.camX = clamp(G.px - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W);
    G.camY = clamp(G.py - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H);
    Gather.spawnDay(G.rng);
    Enemy.spawnAmbient(G.rng);
    World.seedDecor(G.rng);
    this.seedRain();
  },

  seedRain() {
    G.rain = [];
    for (let i = 0; i < 90; i++) {
      G.rain.push({ x: Math.random() * CFG.VIEW_W, y: Math.random() * CFG.VIEW_H, sp: 500 + Math.random() * 200 });
    }
  },

  start() {
    if (G.screen !== 'menu') return;
    G.screen = 'play';
    G.startedAt = performance.now();
    AudioSys.resume();
    this.say('Day 1 — gather what you can before dark. Press H for help.');
  },

  restart() {
    this.newRun(G.seed);
    G.screen = 'play';
    this.say('Day 1 — gather what you can before dark.');
  },

  isNight() { return G.time >= CFG.DUSK_END; },
  isDusk() { return G.time >= CFG.DAY_END && G.time < CFG.DUSK_END; },

  say(text) { G.message = text; G.messageT = 5; },

  floatText(x, y, text, color) {
    G.floats.push({ x, y, text, color: color || '#fff', life: 1.2 });
  },

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 90;
      G.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.7, color, size: 3 + Math.random() * 3 });
    }
  },

  score() {
    return (G.day - 1) * CFG.SCORE_PER_DAY + G.crafted * CFG.SCORE_PER_CRAFT + G.wolvesKilled * CFG.SCORE_PER_WOLF;
  },

  win() {
    if (G.screen !== 'play') return;
    G.screen = 'win'; G.won = true;
    G.score = this.score() + CFG.SCORE_PER_DAY;
    this.saveHigh();
    AudioSys.win();
  },

  gameOver() {
    if (G.screen !== 'play') return;
    G.screen = 'lose';
    G.score = this.score();
    this.saveHigh();
    AudioSys.lose();
  },

  saveHigh() {
    if (G.score > G.high) {
      G.high = G.score;
      try { window.localStorage.setItem(CFG.HIGH_KEY, String(G.high)); } catch (e) { /* private mode */ }
    }
  },

  // Sleep at a shelter: skip to the next dawn, healed, a little hungry.
  sleep() {
    if (G.day >= CFG.DAYS_TO_SURVIVE && G.buildings.some((b) => b.type === 'beacon')) { this.win(); return; }
    G.day += 1;
    G.time = 2;
    G.wolves = [];
    Player.heal(CFG.SLEEP_HEAL);
    G.hunger = Math.max(0, G.hunger - CFG.SLEEP_HUNGER_COST);
    G.rng = makeRng(G.seed * 7919 + 13 + G.day * 101);
    Gather.spawnDay(G.rng);
    G.fog = 0.8;
    G.raining = G.rng() < 0.35;
    AudioSys.dawn();
    if (G.day > CFG.DAYS_TO_SURVIVE) {
      this.say('Day ' + G.day + ' — past the fifth dawn. Build the Beacon to be rescued!');
    } else {
      this.say('Dawn of day ' + G.day + '. The vale regrows — gather again!');
    }
  },

  // Advance the clock; at midnight the day rolls over.
  tickClock(dt) {
    if (G.screen !== 'play' || G.paused) return;
    G.time += dt;
    // Morning fog burns off; rain comes and goes with the day.
    if (G.time < 12) G.fog = Math.max(0, 0.7 - G.time * 0.06);
    else G.fog = 0;
    if (G.time >= CFG.DAY_LEN) {
      G.time = 0;
      G.day += 1;
      G.nightSpawned = false;
      G.rng = makeRng(G.seed * 7919 + 13 + G.day * 101);
      Gather.spawnDay(G.rng);
      G.fog = 0.8;
      G.raining = G.rng() < 0.35;
      AudioSys.dawn();
      if (G.day > CFG.DAYS_TO_SURVIVE) {
        this.say('Day ' + G.day + ' — past the fifth dawn. Build the Beacon to be rescued!');
      } else if (G.buildings.some((b) => b.type === 'beacon')) {
        this.say('Dawn of day ' + G.day + '. The Beacon stands — survive to day 5!');
      } else {
        this.say('Dawn of day ' + G.day + '. The vale regrows — gather again!');
      }
    }
    // Win check: beacon up and the fifth dawn has come.
    if (G.day >= CFG.DAYS_TO_SURVIVE && G.time < 4 && G.buildings.some((b) => b.type === 'beacon')) this.win();
  },

  updateFx(dt) {
    for (const f of G.floats) { f.y -= 34 * dt; f.life -= dt; }
    G.floats = G.floats.filter((f) => f.life > 0);
    for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
    G.parts = G.parts.filter((p) => p.life > 0);
    if (G.messageT > 0) G.messageT -= dt;
    if (G.raining) {
      for (const r of G.rain) {
        r.y += r.sp * dt; r.x -= r.sp * 0.12 * dt;
        if (r.y > CFG.VIEW_H) { r.y = -20; r.x = Math.random() * (CFG.VIEW_W + 100); }
      }
    }
  },

  loop(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    if (G.screen === 'play' && !G.paused) {
      this.tickClock(dt);
      Player.update(dt);
      Enemy.update(dt);
      World.updateCamera(dt);
      this.updateFx(dt);
      this.handleClick();
    } else if (G.screen === 'menu') {
      World.updateCamera(dt);
      this.updateFx(dt);
    }
    World.draw();
    Hud.draw();
    requestAnimationFrame((nt) => this.loop(nt));
  },

  // One click per frame, dispatched top-down: menu start, craft panel,
  // then the world (gather / walk).
  handleClick() {
    if (!Input.clicked) return;
    const sx = Input.clickX, sy = Input.clickY;
    Input.clicked = false;
    if (G.screen === 'menu') { this.start(); return; }
    if (G.screen === 'win' || G.screen === 'lose') { this.restart(); return; }
    if (Craft.handleClick(sx, sy)) return;
    Gather.handleClick(sx, sy);
  },
};

// Test hooks for the Playwright play-test (not part of the game UI).
window.__ev = {
  G, CFG, RECIPES,
  start: () => Game.start(),
  newRun: (seed) => { Game.newRun(seed); G.screen = 'play'; },
  setTime: (day, time) => { G.day = day; G.time = time; },
  give: (res, n) => { G.inv[res] = (G.inv[res] || 0) + n; },
  craft: (id) => Craft.tryCraft(id),
  gatherNearest: () => { const n = Gather.nearestNode(4000); if (n) Gather.gather(n); return !!n; },
  spawnWolfNear: (d) => { const a = 0.6; G.wolves.push({ x: G.px + Math.cos(a) * d, y: G.py + Math.sin(a) * d, hp: CFG.WOLF_HP, cd: 0, seed: 1 }); },
  swing: () => Player.swingSpear(),
  damage: (n) => Player.damage(n),
  sleep: () => Game.sleep(),
  state: () => ({
    screen: G.screen, day: G.day, time: +G.time.toFixed(1), hp: +G.hp.toFixed(1),
    hunger: +G.hunger.toFixed(1), inv: { ...G.inv }, crafted: G.crafted,
    wolves: G.wolves.length, wolvesKilled: G.wolvesKilled, buildings: G.buildings.map((b) => b.type),
    hasSpear: G.hasSpear, hasTorch: G.hasTorch, cold: G.cold, score: Game.score(),
  }),
};

document.addEventListener('DOMContentLoaded', () => Game.init());
