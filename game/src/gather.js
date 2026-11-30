// Emberfall Vale — gather.js
// One job: resource nodes — where they spawn, what they give, and the
// pickup itself (the +1 float, the blip, the respawn each new day).
'use strict';

const NODE_DEFS = {
  tree:   { res: 'wood',    amount: 3, color: '#8a5a2b', label: 'Pine' },
  rock:   { res: 'stone',   amount: 3, color: '#8d929c', label: 'Rock' },
  bush:   { res: 'berries', amount: 3, color: '#c73e63', label: 'Berry Bush' },
  herb:   { res: 'herbs',   amount: 2, color: '#6fb35a', label: 'Herbs' },
  grass:  { res: 'fiber',   amount: 3, color: '#d9c06a', label: 'Fiber Grass' },
};

const Gather = {
  // Fresh seeded layout for the day: nodes scattered away from the river
  // band and away from the spawn clearing.
  spawnDay(rng) {
    G.nodes = [];
    const counts = { tree: 26, rock: 14, bush: 12, herb: 12, grass: 16 };
    for (const type of Object.keys(counts)) {
      for (let i = 0; i < counts[type]; i++) {
        let x, y, tries = 0;
        do {
          x = rngRange(rng, 80, CFG.WORLD_W - 80);
          y = rngRange(rng, 80, CFG.WORLD_H - 80);
          tries++;
        } while (tries < 20 && (this.inRiver(x, y) || dist(x, y, 1200, 800) < 160));
        G.nodes.push({ type, x, y, amount: NODE_DEFS[type].amount, max: NODE_DEFS[type].amount });
      }
    }
  },

  // The river winds across the north of the vale; nodes and buildings avoid it.
  riverY(x) { return 250 + 90 * Math.sin(x * 0.0016); },
  inRiver(x, y) {
    return Math.abs(y - this.riverY(x)) < 48;
  },

  nearestNode(range) {
    let best = null, bd = range;
    for (const n of G.nodes) {
      if (n.amount <= 0) continue;
      const d = dist(G.px, G.py, n.x, n.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  },

  gather(node) {
    const def = NODE_DEFS[node.type];
    const take = Math.min(node.amount, rngInt(G.rng, 1, 2));
    node.amount -= take;
    G.inv[def.res] += take;
    G.gathered += take;
    AudioSys.pickup();
    Game.floatText(node.x, node.y - 26, '+' + take + ' ' + RESOURCE_INFO[def.res].label, RESOURCE_INFO[def.res].color);
    Game.burst(node.x, node.y, def.color, 8);
    if (node.amount <= 0) Game.say(def.label + ' used up — it regrows at dawn.');
  },

  // Clicking a node gathers it (when close enough); clicking open ground
  // sets a walk target instead.
  handleClick(sx, sy) {
    const wx = sx + G.camX, wy = sy + G.camY;
    let best = null, bd = 46;
    for (const n of G.nodes) {
      if (n.amount <= 0) continue;
      const d = dist(wx, wy, n.x, n.y);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) {
      if (dist(G.px, G.py, best.x, best.y) < CFG.GATHER_RANGE + 30) this.gather(best);
      else { Input.moveTx = best.x; Input.moveTy = best.y; Game.say('Walking to the ' + NODE_DEFS[best.type].label + '…'); }
      return true;
    }
    Input.moveTx = clamp(wx, 40, CFG.WORLD_W - 40);
    Input.moveTy = clamp(wy, 40, CFG.WORLD_H - 40);
    return true;
  },
};
