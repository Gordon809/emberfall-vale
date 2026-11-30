// Emberfall Vale — craft.js
// One job: recipes and buildings — paying costs, placing campfires,
// shelters and the beacon, cooking a meal, and the crafting panel's
// clickable buttons (their rectangles are shared with hud.js).
'use strict';

const Craft = {
  // Panel buttons, computed by hud.js each frame and read back here for
  // clicks. Each entry: { id, x, y, w, h } in canvas pixels.
  buttons: [],

  canAfford(recipe) {
    for (const k of Object.keys(recipe.cost)) {
      if (G.inv[k] < recipe.cost[k]) return false;
    }
    if (recipe.needFire && !G.buildings.some((b) => b.type === 'campfire')) return false;
    return true;
  },

  missingText(recipe) {
    if (recipe.needFire && !G.buildings.some((b) => b.type === 'campfire')) return 'needs a campfire first';
    const miss = [];
    for (const k of Object.keys(recipe.cost)) {
      if (G.inv[k] < recipe.cost[k]) miss.push((recipe.cost[k] - G.inv[k]) + ' more ' + RESOURCE_INFO[k].label);
    }
    return miss.length ? 'need ' + miss.join(', ') : '';
  },

  tryCraft(id) {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe || G.screen !== 'play') return false;
    if (!this.canAfford(recipe)) { Game.say(recipe.name + ': ' + this.missingText(recipe) + '.'); return false; }
    for (const k of Object.keys(recipe.cost)) G.inv[k] -= recipe.cost[k];
    G.crafted += 1;
    AudioSys.craft();
    if (recipe.kind === 'build') {
      const spot = this.freeSpotNear(G.px, G.py);
      G.buildings.push({ type: recipe.id, x: spot.x, y: spot.y });
      Game.burst(spot.x, spot.y, '#ffb347', 14);
      if (recipe.id === 'beacon') {
        Game.say('Beacon of Embers built! Survive to dawn of day 5 to be rescued.');
        if (G.day >= CFG.DAYS_TO_SURVIVE) Game.win();
      } else {
        Game.say(recipe.name + ' built!');
      }
    } else {
      if (recipe.id === 'spear') G.hasSpear = true;
      if (recipe.id === 'torch') G.hasTorch = true;
      if (recipe.id === 'bandage') Player.heal(CFG.HEAL_BANDAGE);
      if (recipe.id === 'meal') G.hunger = Math.min(CFG.MAX_HUNGER, G.hunger + CFG.MEAL_HUNGER);
      Game.say(recipe.name + ' ready!');
    }
    Game.floatText(G.px, G.py - 34, recipe.name + '!', '#ffd27a');
    return true;
  },

  // Find a clear patch near the player for a new building.
  freeSpotNear(x, y) {
    for (let r = 60; r < 320; r += 40) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2 + r;
        const nx = clamp(x + Math.cos(ang) * r, 80, CFG.WORLD_W - 80);
        const ny = clamp(y + Math.sin(ang) * r, 80, CFG.WORLD_H - 80);
        if (Gather.inRiver(nx, ny)) continue;
        if (G.buildings.some((b) => dist(b.x, b.y, nx, ny) < 90)) continue;
        if (G.nodes.some((n) => n.amount > 0 && dist(n.x, n.y, nx, ny) < 46)) continue;
        return { x: nx, y: ny };
      }
    }
    return { x: clamp(x + 70, 80, CFG.WORLD_W - 80), y: clamp(y + 40, 80, CFG.WORLD_H - 80) };
  },

  nearestBuilding(range) {
    let best = null, bd = range;
    for (const b of G.buildings) {
      const d = dist(G.px, G.py, b.x, b.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },

  // F at a campfire with berries: cook them into a full meal.
  cookMeal() {
    if (G.inv.berries < 2) { Game.say('Need 2 berries to cook a meal.'); return; }
    G.inv.berries -= 2;
    G.hunger = Math.min(CFG.MAX_HUNGER, G.hunger + CFG.MEAL_HUNGER);
    G.crafted += 1;
    AudioSys.eat();
    Game.say('Cooked meal! Hunger restored.');
    Game.floatText(G.px, G.py - 30, '+meal', '#ffb347');
  },

  // Craft-panel click: true when a button was hit.
  handleClick(sx, sy) {
    if (!G.craftOpen) return false;
    for (const b of this.buttons) {
      if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
        this.tryCraft(b.id);
        return true;
      }
    }
    return false;
  },
};
