// Emberfall Vale — shots.js
// One job: the screenshot autopilot. ?shot=start|play|night|build&seed=1
// stages a fixed, readable scene for each of the four screenshots, using
// only the game's own state — no fake pixels, no overlay tricks.
'use strict';

const Shots = {
  applyFromUrl() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    if (!shot) return;
    const seed = parseInt(q.get('seed') || '1', 10) || 1;
    Game.newRun(seed);
    G.screen = 'play';
    if (shot === 'start') this.stageStart();
    else if (shot === 'play') this.stagePlay();
    else if (shot === 'night') this.stageNight();
    else if (shot === 'build') this.stageBuild();
    // Settle the camera on the staged scene before the screenshot.
    World.updateCamera(1);
    G.camX = clamp(G.px - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W);
    G.camY = clamp(G.py - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H);
  },

  // Cover: bright day, campfire built, full health/hunger, stocked pouch.
  stageStart() {
    G.day = 1; G.time = 22;
    G.px = 1200; G.py = 800;
    G.hp = CFG.MAX_HP; G.hunger = CFG.MAX_HUNGER;
    G.inv = { wood: 6, stone: 4, berries: 5, herbs: 3, fiber: 4 };
    G.buildings.push({ type: 'campfire', x: 1290, y: 760 });
    G.crafted = 1;
    G.fog = 0;
    Game.say('Day 1 — gather what you can before dark.');
  },

  // Gathering in action: Wren at a berry bush, an Ashwolf at the edge.
  stagePlay() {
    G.day = 1; G.time = 30;
    G.px = 1150; G.py = 760;
    G.hp = 88; G.hunger = 76;
    G.inv = { wood: 3, stone: 2, berries: 2, herbs: 1, fiber: 2 };
    const bush = G.nodes.find((n) => n.type === 'bush' && n.amount > 0);
    if (bush) { bush.x = 1200; bush.y = 730; Gather.gather(bush); }
    G.buildings.push({ type: 'campfire', x: 1330, y: 850 });
    G.crafted = 1;
    G.wolves.push({ x: G.px + 460, y: G.py + 130, hp: 2, cd: 0, seed: 2 });
    G.fog = 0;
    Game.say('Berries gathered! Something moves at the treeline…');
  },

  // Night: torch lit, campfire glow, a wolf closing in, hunger low, cold.
  stageNight() {
    G.day = 3; G.time = 80;
    G.px = 1200; G.py = 800;
    G.hp = 58; G.hunger = 22;
    G.inv = { wood: 4, stone: 3, berries: 1, herbs: 2, fiber: 3 };
    G.hasTorch = true; G.hasSpear = true;
    G.buildings.push({ type: 'campfire', x: 1450, y: 1000 });
    G.buildings.push({ type: 'shelter', x: 1080, y: 880 });
    G.crafted = 3;
    G.wolves.push({ x: G.px + 210, y: G.py - 120, hp: 2, cd: 0, seed: 3 });
    G.wolves.push({ x: G.px - 260, y: G.py + 150, hp: 2, cd: 0, seed: 4 });
    G.nightSpawned = true; // wolves are staged by hand; don't re-announce
    G.fog = 0;
    Game.say('Night 3 — stay by the fire. The wolves are close.');
  },

  // Dusk: shelter and beacon standing together, the vale turning orange.
  stageBuild() {
    G.day = 4; G.time = 62;
    G.px = 1200; G.py = 800;
    G.hp = 92; G.hunger = 64;
    G.inv = { wood: 5, stone: 4, berries: 4, herbs: 2, fiber: 2 };
    G.hasSpear = true; G.hasTorch = true;
    G.buildings.push({ type: 'campfire', x: 1300, y: 740 });
    G.buildings.push({ type: 'shelter', x: 1100, y: 730 });
    G.buildings.push({ type: 'beacon', x: 1200, y: 640 });
    G.crafted = 4;
    G.fog = 0;
    Game.say('Shelter and Beacon stand. One more dawn to survive.');
  },
};
