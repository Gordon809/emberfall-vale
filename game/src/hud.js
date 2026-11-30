// Emberfall Vale — hud.js
// One job: everything drawn in screen space — health & hunger bars, the
// day/night dial, the 5-slot inventory, the crafting panel, the cold and
// threat warnings, messages, and the menu / win / lose screens.
'use strict';

const Hud = {
  draw() {
    const c = World.ctx;
    c.save();
    // HUD is screen space: no camera translation.
    if (G.screen === 'menu') { this.drawMenu(c); c.restore(); return; }
    this.drawBars(c);
    this.drawDial(c);
    this.drawInventory(c);
    this.drawThreat(c);
    if (G.cold) this.drawColdWarning(c);
    if (G.craftOpen) this.drawCraftPanel(c);
    this.drawMessage(c);
    if (G.helpOpen) this.drawHelp(c);
    if (G.paused) this.drawPaused(c);
    if (G.screen === 'win') this.drawEnd(c, true);
    if (G.screen === 'lose') this.drawEnd(c, false);
    c.restore();
  },

  panel(c, x, y, w, h) {
    c.fillStyle = 'rgba(30,22,14,0.82)';
    c.strokeStyle = '#c9a86a'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.stroke();
  },

  drawBars(c) {
    this.panel(c, 16, 14, 250, 64);
    // Health.
    c.fillStyle = '#3a2a22'; c.fillRect(28, 26, 180, 16);
    c.fillStyle = '#d8402f'; c.fillRect(28, 26, 180 * (G.hp / CFG.MAX_HP), 16);
    c.strokeStyle = '#e8d8b0'; c.lineWidth = 1.5; c.strokeRect(28, 26, 180, 16);
    c.fillStyle = '#ffd9d0'; c.font = 'bold 12px Georgia, serif'; c.textAlign = 'left';
    c.fillText('♥ ' + Math.ceil(G.hp), 214, 38);
    // Hunger.
    c.fillStyle = '#3a2a22'; c.fillRect(28, 50, 180, 14);
    c.fillStyle = G.hunger < 25 ? '#e87a1a' : '#e8a83a';
    c.fillRect(28, 50, 180 * (G.hunger / CFG.MAX_HUNGER), 14);
    c.strokeStyle = '#e8d8b0'; c.strokeRect(28, 50, 180, 14);
    c.fillStyle = '#ffe8c0'; c.fillText('🍗 ' + Math.ceil(G.hunger), 214, 61);
    c.fillStyle = '#e8d8b0'; c.font = '11px Georgia, serif';
    c.fillText('Wren the Forager', 28, 74);
  },

  // Sun/moon dial with the day count, top centre. The orbit circle sits
  // on the left; the text sits right of it so the sun never covers it.
  drawDial(c) {
    const cx = CFG.VIEW_W / 2, cy = 44, r = 24;
    const ox = cx - 92;
    this.panel(c, cx - 130, 12, 260, 64);
    c.strokeStyle = '#c9a86a'; c.lineWidth = 2;
    c.beginPath(); c.arc(ox, cy, r, 0, Math.PI * 2); c.stroke();
    const frac = G.time / CFG.DAY_LEN;
    const ang = Math.PI + frac * Math.PI; // sun sweeps left to right
    const sx = ox + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r;
    const night = World.phase() === 2;
    c.fillStyle = night ? '#f2ead8' : '#ffcf3f';
    c.beginPath(); c.arc(sx, sy, 9, 0, Math.PI * 2); c.fill();
    if (night) { c.fillStyle = '#c9a86a'; c.beginPath(); c.arc(sx - 3, sy - 2, 7, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#e8d8b0'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'left';
    c.fillText('Day ' + G.day + ' / ' + CFG.DAYS_TO_SURVIVE, cx - 58, 40);
    c.font = '12px Georgia, serif';
    c.fillText(night ? 'Night — Ashwolves hunt' : (World.phase() === 1 ? 'Dusk — get to fire' : 'Daylight — gather!'), cx - 58, 62);
  },

  drawInventory(c) {
    const slot = 62, gap = 8, total = RESOURCE_KEYS.length * slot + (RESOURCE_KEYS.length - 1) * gap;
    const x0 = (CFG.VIEW_W - total) / 2, y0 = CFG.VIEW_H - 74;
    this.panel(c, x0 - 12, y0 - 8, total + 24, 74);
    RESOURCE_KEYS.forEach((key, i) => {
      const x = x0 + i * (slot + gap), y = y0;
      c.fillStyle = 'rgba(60,44,26,0.9)'; c.fillRect(x, y, slot, 52);
      c.strokeStyle = '#c9a86a'; c.lineWidth = 1.5; c.strokeRect(x, y, slot, 52);
      this.drawResourceIcon(c, key, x + slot / 2, y + 20);
      c.fillStyle = '#f2ead8'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center';
      c.fillText(String(G.inv[key]), x + slot / 2, y + 46);
      c.fillStyle = '#c9a86a'; c.font = '10px Georgia, serif';
      c.fillText(RESOURCE_INFO[key].label, x + slot / 2, y + 62);
    });
    c.textAlign = 'left';
    // Spear / torch ownership, right of the slots.
    let ty = y0 + 14;
    c.fillStyle = '#f2ead8'; c.font = '12px Georgia, serif';
    if (G.hasSpear) { c.fillText('⚔ Spear ready (Space)', x0 + total + 26, ty); ty += 18; }
    if (G.hasTorch) { c.fillText('🔥 Torch lit', x0 + total + 26, ty); ty += 18; }
    if (G.crafted > 0) c.fillText('Built: ' + G.crafted, x0 + total + 26, ty);
  },

  drawResourceIcon(c, key, x, y) {
    c.save(); c.translate(x, y);
    c.fillStyle = RESOURCE_INFO[key].color;
    if (key === 'wood') { c.fillRect(-3, -8, 6, 16); c.fillStyle = '#8a5a2b'; c.fillRect(-3, -8, 6, 5); }
    else if (key === 'stone') { c.beginPath(); c.moveTo(-8, 6); c.lineTo(-4, -7); c.lineTo(6, -5); c.lineTo(8, 5); c.closePath(); c.fill(); }
    else if (key === 'berries') { c.beginPath(); c.arc(-4, 0, 4.5, 0, Math.PI * 2); c.arc(5, 2, 4.5, 0, Math.PI * 2); c.fill(); }
    else if (key === 'herbs') { c.strokeStyle = RESOURCE_INFO[key].color; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-4, -6, 0, -8); c.moveTo(0, 6); c.quadraticCurveTo(2, -6, 6, -8); c.stroke(); }
    else { c.strokeStyle = RESOURCE_INFO[key].color; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 8); c.lineTo(-2, -8); c.moveTo(0, 8); c.lineTo(4, -8); c.moveTo(6, 8); c.lineTo(8, -6); c.stroke(); }
    c.restore();
  },

  drawThreat(c) {
    const near = Enemy.nearestWolf();
    if (!near) return;
    // Red edge arrow toward the closest wolf + distance readout.
    const ang = Math.atan2(near.w.y - G.py, near.w.x - G.px);
    const cx = CFG.VIEW_W / 2 + Math.cos(ang) * 300;
    const cy = CFG.VIEW_H / 2 + Math.sin(ang) * 210;
    c.save(); c.translate(clamp(cx, 60, CFG.VIEW_W - 60), clamp(cy, 90, CFG.VIEW_H - 90));
    c.rotate(ang);
    c.fillStyle = '#ff2e1f';
    c.beginPath(); c.moveTo(18, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#ff6a5e'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center';
    c.fillText('🐺 Ashwolf ' + Math.round(near.d) + 'm', clamp(cx, 80, CFG.VIEW_W - 80), clamp(cy, 90, CFG.VIEW_H - 90) + 28);
    c.textAlign = 'left';
  },

  drawColdWarning(c) {
    const pulse = 0.65 + Math.sin(G.time * 6) * 0.35;
    c.fillStyle = 'rgba(120,180,255,' + pulse.toFixed(2) + ')';
    c.font = 'bold 20px Georgia, serif'; c.textAlign = 'center';
    c.fillText('❄ COLD — find fire or light your torch!', CFG.VIEW_W / 2, 108);
    c.textAlign = 'left';
  },

  drawCraftPanel(c) {
    const x = CFG.VIEW_W - 330, y = 92, w = 314, rowH = 62;
    const h = 34 + RECIPES.length * rowH + 10;
    this.panel(c, x, y, w, h);
    c.fillStyle = '#ffd27a'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'left';
    c.fillText('Crafting  (C to close)', x + 14, y + 24);
    Craft.buttons = [];
    RECIPES.forEach((r, i) => {
      const ry = y + 34 + i * rowH;
      const ok = Craft.canAfford(r);
      c.fillStyle = ok ? 'rgba(70,52,30,0.9)' : 'rgba(40,30,20,0.9)';
      c.fillRect(x + 10, ry, w - 20, rowH - 8);
      c.strokeStyle = ok ? '#ffd27a' : '#7a6a52'; c.lineWidth = 1.5;
      c.strokeRect(x + 10, ry, w - 20, rowH - 8);
      c.fillStyle = ok ? '#f2ead8' : '#9a8a70';
      c.font = 'bold 13px Georgia, serif';
      c.fillText('[' + r.key + '] ' + r.name, x + 20, ry + 18);
      c.font = '11px Georgia, serif'; c.fillStyle = '#c9b48a';
      const cost = Object.keys(r.cost).map((k) => r.cost[k] + ' ' + RESOURCE_INFO[k].label).join(' + ');
      c.fillText(cost + (r.needFire ? '  • needs campfire' : ''), x + 20, ry + 36);
      c.fillStyle = ok ? '#ffd27a' : '#8a7a62'; c.font = 'bold 12px Georgia, serif';
      c.fillText(ok ? 'CRAFT' : '—', x + w - 58, ry + 22);
      Craft.buttons.push({ id: r.id, x: x + 10, y: ry, w: w - 20, h: rowH - 8 });
    });
  },

  drawMessage(c) {
    if (G.messageT <= 0 || !G.message) return;
    c.globalAlpha = Math.min(1, G.messageT);
    c.fillStyle = '#f2ead8'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center';
    const tw = c.measureText(G.message).width;
    this.panel(c, CFG.VIEW_W / 2 - tw / 2 - 16, CFG.VIEW_H - 132, tw + 32, 30);
    c.fillStyle = '#ffd27a';
    c.fillText(G.message, CFG.VIEW_W / 2, CFG.VIEW_H - 112);
    c.globalAlpha = 1;
    c.textAlign = 'left';
  },

  drawHelp(c) {
    const x = CFG.VIEW_W / 2 - 250, y = 130, w = 500, h = 330;
    this.panel(c, x, y, w, h);
    c.fillStyle = '#ffd27a'; c.font = 'bold 17px Georgia, serif';
    c.fillText('How to survive Emberfall Vale', x + 20, y + 30);
    const lines = [
      'WASD / arrows — walk    Shift — sprint (drains hunger)',
      'E — gather / interact    Click node — gather, click ground — walk',
      'Space — swing spear    Q — eat berries    F — sleep / cook',
      'C — crafting (keys 1–7)    P — pause    M — mute    H — help',
      '',
      'Day: gather wood, stone, berries, herbs, fiber.',
      'Night: Ashwolves hunt. Cold drains HP away from fire.',
      'Build a campfire, then a shelter, then the Beacon.',
      'Survive 5 nights and raise the Beacon on day 5 to win!',
    ];
    c.fillStyle = '#f2ead8'; c.font = '14px Georgia, serif';
    lines.forEach((l, i) => c.fillText(l, x + 20, y + 62 + i * 24));
  },

  drawPaused(c) {
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    c.fillStyle = '#f2ead8'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center';
    c.fillText('Paused', CFG.VIEW_W / 2, CFG.VIEW_H / 2);
    c.font = '16px Georgia, serif';
    c.fillText('Press P to keep surviving', CFG.VIEW_W / 2, CFG.VIEW_H / 2 + 32);
    c.textAlign = 'left';
  },

  drawMenu(c) {
    c.fillStyle = 'rgba(20,14,8,0.72)';
    c.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    c.fillStyle = '#ffb347'; c.font = 'bold 64px Georgia, serif'; c.textAlign = 'center';
    c.fillText('EMBERFALL VALE', CFG.VIEW_W / 2, 190);
    c.fillStyle = '#f2ead8'; c.font = '22px Georgia, serif';
    c.fillText('Wren the forager. Five days, five nights. One beacon home.', CFG.VIEW_W / 2, 235);
    c.font = '16px Georgia, serif'; c.fillStyle = '#c9b48a';
    const lines = [
      'Gather by day — wood, stone, berries, herbs, fiber.',
      'Craft a campfire, a shelter, a spear — then the Beacon of Embers.',
      'At night the Ashwolves hunt, and the cold bites away from fire.',
      'Survive 5 nights. Raise the beacon on day 5. Get rescued.',
    ];
    lines.forEach((l, i) => c.fillText(l, CFG.VIEW_W / 2, 300 + i * 28));
    c.fillStyle = '#ffd27a'; c.font = 'bold 20px Georgia, serif';
    c.fillText('Press ENTER or click to begin  •  H for help', CFG.VIEW_W / 2, 470);
    if (G.high > 0) {
      c.fillStyle = '#c9b48a'; c.font = '15px Georgia, serif';
      c.fillText('Best score: ' + G.high, CFG.VIEW_W / 2, 505);
    }
    c.textAlign = 'left';
  },

  drawEnd(c, won) {
    c.fillStyle = won ? 'rgba(30,40,16,0.78)' : 'rgba(30,8,8,0.78)';
    c.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    c.fillStyle = won ? '#ffd27a' : '#ff6a5e';
    c.font = 'bold 52px Georgia, serif'; c.textAlign = 'center';
    c.fillText(won ? 'RESCUED AT DAWN' : 'THE VALE CLAIMS YOU', CFG.VIEW_W / 2, 240);
    c.fillStyle = '#f2ead8'; c.font = '19px Georgia, serif';
    c.fillText(won
      ? 'The Beacon of Embers burned bright — a rescue skiff found Wren at first light.'
      : 'Wren’s fire went out on day ' + G.day + '. The vale keeps its secrets… for now.',
      CFG.VIEW_W / 2, 285);
    c.font = '17px Georgia, serif'; c.fillStyle = '#c9b48a';
    c.fillText('Score: ' + G.score + '   •   Days survived: ' + (G.day - (won ? 1 : 0)) + '   •   Crafted: ' + G.crafted + '   •   Wolves driven off: ' + G.wolvesKilled, CFG.VIEW_W / 2, 330);
    c.fillText('Best score: ' + Math.max(G.high, G.score), CFG.VIEW_W / 2, 360);
    c.fillStyle = '#ffd27a'; c.font = 'bold 18px Georgia, serif';
    c.fillText('Press R to play again', CFG.VIEW_W / 2, 420);
    c.textAlign = 'left';
  },
};
