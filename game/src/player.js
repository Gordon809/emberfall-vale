// Emberfall Vale — player.js
// One job: Wren herself — movement, sprint cost, health/hunger drain,
// spear swings, eating, and the E/F interactions with the world.
'use strict';

const Player = {
  update(dt) {
    if (G.screen !== 'play' || G.paused) return;
    const mv = Input.moveVector();
    G.moving = (mv.x !== 0 || mv.y !== 0);
    G.sprinting = G.moving && Input.sprinting() && G.hunger > 1;
    const speed = G.sprinting ? CFG.SPRINT_SPEED : CFG.PLAYER_SPEED;
    G.px = clamp(G.px + mv.x * speed * dt, 40, CFG.WORLD_W - 40);
    G.py = clamp(G.py + mv.y * speed * dt, 40, CFG.WORLD_H - 40);
    if (G.moving) { G.fx = mv.x; G.fy = mv.y; const l = Math.hypot(G.fx, G.fy); G.fx /= l; G.fy /= l; }

    // Hunger always drains; sprinting drains it faster (the trade-off).
    G.hunger = Math.max(0, G.hunger - CFG.HUNGER_DRAIN * (G.sprinting ? CFG.SPRINT_HUNGER_MULT : 1) * dt);
    if (G.hunger <= 0) this.damage(CFG.STARVE_DRAIN * dt, true);

    // Night cold, unless a campfire or a torch keeps you warm.
    const night = Game.isNight();
    G.cold = false;
    if (night) {
      G.nearFire = G.buildings.some((b) => b.type === 'campfire' && dist(G.px, G.py, b.x, b.y) < CFG.COLD_SAFE_RADIUS);
      if (!G.nearFire && !G.hasTorch) {
        G.cold = true;
        this.damage(CFG.COLD_DRAIN * dt, true);
      }
    }
    if (G.swingCd > 0) G.swingCd -= dt;
    if (G.swingT > 0) G.swingT -= dt;
    if (G.hurtT > 0) G.hurtT -= dt;
    if (G.hp <= 0) Game.gameOver();
  },

  damage(amount, silent) {
    if (G.screen !== 'play') return;
    G.hp = Math.max(0, G.hp - amount);
    if (!silent) { G.hurtT = 0.35; G.shake = 6; AudioSys.hurt(); }
    if (G.hp <= 0) Game.gameOver();
  },

  heal(amount) { G.hp = Math.min(CFG.MAX_HP, G.hp + amount); },

  swingSpear() {
    if (!G.hasSpear || G.swingCd > 0 || G.screen !== 'play') return;
    G.swingCd = CFG.SPEAR_CD;
    G.swingT = 0.22;
    AudioSys.swing();
    // Arc hit: wolves in range and inside the swing arc take a hit.
    for (const w of G.wolves) {
      const d = dist(G.px, G.py, w.x, w.y);
      if (d > CFG.SPEAR_RANGE + 18) continue;
      const ang = Math.atan2(w.y - G.py, w.x - G.px);
      const fa = Math.atan2(G.fy, G.fx);
      let diff = Math.abs(ang - fa);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff < CFG.SPEAR_ARC / 2 + 0.35) Enemy.hitWolf(w);
    }
  },

  // E: gather the nearest node in range, else nothing.
  tryInteract() {
    const node = Gather.nearestNode(CFG.GATHER_RANGE);
    if (node) { Gather.gather(node); return; }
    const b = Craft.nearestBuilding(CFG.INTERACT_RANGE);
    if (b && b.type === 'shelter') { Game.sleep(); return; }
    if (b && b.type === 'campfire') { Craft.cookMeal(); return; }
  },

  // F: use whatever building is near — sleep at a shelter, cook at a fire.
  tryUseNearby() {
    const b = Craft.nearestBuilding(CFG.INTERACT_RANGE);
    if (!b) { Game.say('Nothing to use here. Build a campfire or shelter first.'); return; }
    if (b.type === 'shelter') Game.sleep();
    else if (b.type === 'campfire') Craft.cookMeal();
    else if (b.type === 'beacon') Game.say('The Beacon of Embers stands ready. Survive to dawn of day 5!');
  },

  // Q: eat a berry straight from the pouch.
  eatBerries() {
    if (G.inv.berries <= 0) { Game.say('No berries to eat. Gather from berry bushes!'); return; }
    if (G.hunger >= CFG.MAX_HUNGER) { Game.say('Already full.'); return; }
    G.inv.berries -= 1;
    G.hunger = Math.min(CFG.MAX_HUNGER, G.hunger + CFG.BERRY_HUNGER);
    AudioSys.eat();
    Game.floatText(G.px, G.py - 30, '+hunger', '#ff9a7a');
  },
};

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
