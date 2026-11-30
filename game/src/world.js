// Emberfall Vale — world.js
// One job: drawing the vale — ground, river, trees, buildings, creatures,
// Wren, and the day/night light (darkness with warm firelight cut out of
// it), plus rain and morning fog. No game rules here, only pixels.
'use strict';

const World = {
  ctx: null,
  // Pre-scattered decoration, seeded once per game so the vale is stable.
  decor: [],

  seedDecor(rng) {
    this.decor = [];
    for (let i = 0; i < 260; i++) {
      const x = rngRange(rng, 40, CFG.WORLD_W - 40);
      const y = rngRange(rng, 40, CFG.WORLD_H - 40);
      if (Gather.inRiver(x, y)) continue;
      this.decor.push({ x, y, k: rngPick(rng, ['tuft', 'tuft', 'flower', 'pebble', 'mushroom']), s: rngRange(rng, 0.7, 1.4) });
    }
  },

  // 0 = full day, 1 = dusk, 2 = night.
  phase() {
    if (G.time < CFG.DAY_END) return 0;
    if (G.time < CFG.DUSK_END) return 1;
    return 2;
  },

  // How dark the world is, 0 (bright noon) .. 0.82 (deep night).
  darkness() {
    if (G.time < CFG.DAY_END) return 0.04;
    if (G.time < CFG.DUSK_END) return 0.04 + ((G.time - CFG.DAY_END) / (CFG.DUSK_END - CFG.DAY_END)) * 0.45;
    return 0.82;
  },

  updateCamera(dt) {
    const look = 46;
    const tx = clamp(G.px + G.fx * look - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W);
    const ty = clamp(G.py + G.fy * look - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H);
    G.camX += (tx - G.camX) * Math.min(1, dt * 5);
    G.camY += (ty - G.camY) * Math.min(1, dt * 5);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 22);
  },

  draw() {
    const c = this.ctx;
    const shX = G.shake ? (Math.random() - 0.5) * G.shake : 0;
    const shY = G.shake ? (Math.random() - 0.5) * G.shake : 0;
    c.save();
    c.translate(-Math.round(G.camX) + shX, -Math.round(G.camY) + shY);
    this.drawGround(c);
    this.drawRiver(c);
    for (const d of this.decor) this.drawDecor(c, d);
    for (const n of G.nodes) this.drawNode(c, n);
    for (const b of G.buildings) this.drawBuilding(c, b);
    for (const d of G.deer) this.drawDeer(c, d);
    for (const w of G.wolves) this.drawWolf(c, w);
    this.drawPlayer(c);
    for (const w of G.wisps) this.drawWisp(c, w);
    this.drawParticles(c);
    this.drawFloats(c);
    this.drawWeather(c);
    c.restore();
    // Screen-space passes: night light, then rain streaks on top.
    this.drawLight(c);
    this.drawRain(c);
  },

  drawGround(c) {
    const ph = this.phase();
    const base = ph === 0 ? '#7da65c' : (ph === 1 ? '#8a6a52' : '#2c3a55');
    const alt = ph === 0 ? '#779e58' : (ph === 1 ? '#84664f' : '#293649');
    c.fillStyle = base;
    c.fillRect(G.camX - 20, G.camY - 20, CFG.VIEW_W + 40, CFG.VIEW_H + 40);
    // Patchwork meadow, deterministic by grid cell so it never shimmers.
    for (let gx = 0; gx < 24; gx++) {
      for (let gy = 0; gy < 16; gy++) {
        const h = ((gx * 73856093) ^ (gy * 19349663)) % 5;
        if (h === 0) {
          c.fillStyle = alt;
          c.fillRect(gx * 100, gy * 100, 100, 100);
        }
      }
    }
    // Spawn clearing: a subtle ring of pale grass where Wren woke up.
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = '#c8d89a';
    c.beginPath(); c.arc(1200, 800, 130, 0, Math.PI * 2); c.fill();
    c.restore();
  },

  drawRiver(c) {
    const ph = this.phase();
    c.strokeStyle = ph === 2 ? '#1d3350' : '#5fa8c9';
    c.lineWidth = 88; c.lineCap = 'round';
    c.beginPath();
    for (let x = -100; x <= CFG.WORLD_W + 100; x += 60) {
      const y = Gather.riverY(x);
      if (x === -100) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = ph === 2 ? '#2c4a6e' : '#8fd0e8';
    c.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const x = 150 + i * 280;
      const y = Gather.riverY(x) + Math.sin(G.time * 2 + i * 2) * 6;
      c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y - 6); c.stroke();
    }
  },

  drawDecor(c, d) {
    c.save(); c.translate(d.x, d.y); c.scale(d.s, d.s);
    if (d.k === 'tuft') {
      c.strokeStyle = '#5d8148'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-5, 0); c.lineTo(-7, -9); c.moveTo(0, 0); c.lineTo(0, -11); c.moveTo(5, 0); c.lineTo(7, -9); c.stroke();
    } else if (d.k === 'flower') {
      c.fillStyle = '#e8a2c0'; c.beginPath(); c.arc(0, -4, 3.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f4d35e'; c.beginPath(); c.arc(0, -4, 1.5, 0, Math.PI * 2); c.fill();
    } else if (d.k === 'pebble') {
      c.fillStyle = '#7c828c'; c.beginPath(); c.ellipse(0, 0, 5, 3.5, 0.4, 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = '#d96a4a'; c.beginPath(); c.arc(0, -4, 4, Math.PI, 0); c.fill();
      c.fillStyle = '#f2ead8'; c.fillRect(-1, -4, 2, 5);
    }
    c.restore();
  },

  drawNode(c, n) {
    if (n.amount <= 0) return;
    const bob = Math.sin(G.time * 2 + n.x * 0.01) * 1.5;
    c.save(); c.translate(n.x, n.y + bob * 0.3);
    if (n.type === 'tree') {
      c.fillStyle = '#6b4423'; c.fillRect(-5, -6, 10, 22);
      c.fillStyle = '#2f6b2f'; c.beginPath(); c.moveTo(0, -52); c.lineTo(-24, -8); c.lineTo(24, -8); c.closePath(); c.fill();
      c.fillStyle = '#3a7d3a'; c.beginPath(); c.moveTo(0, -64); c.lineTo(-18, -26); c.lineTo(18, -26); c.closePath(); c.fill();
      c.fillStyle = '#ffb347'; c.beginPath(); c.arc(14, -30, 3, 0, Math.PI * 2); c.fill();
    } else if (n.type === 'rock') {
      c.fillStyle = '#878d96'; c.beginPath(); c.moveTo(-20, 8); c.lineTo(-14, -16); c.lineTo(6, -20); c.lineTo(20, 2); c.lineTo(12, 10); c.closePath(); c.fill();
      c.fillStyle = '#a9adb6'; c.beginPath(); c.moveTo(-12, -12); c.lineTo(-4, -18); c.lineTo(4, -10); c.closePath(); c.fill();
    } else if (n.type === 'bush') {
      c.fillStyle = '#3f7d33'; c.beginPath(); c.arc(-10, -4, 13, 0, Math.PI * 2); c.arc(10, -4, 13, 0, Math.PI * 2); c.arc(0, -12, 14, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#d84a6a';
      for (let i = 0; i < 5; i++) { const a = i * 1.3; c.beginPath(); c.arc(Math.cos(a) * 11, -8 + Math.sin(a) * 7, 3.4, 0, Math.PI * 2); c.fill(); }
    } else if (n.type === 'herb') {
      c.strokeStyle = '#7fc76a'; c.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5, 4); c.quadraticCurveTo(i * 7, -8, i * 9, -14); c.stroke(); }
      c.fillStyle = '#b8e986'; c.beginPath(); c.arc(0, -14, 3, 0, Math.PI * 2); c.fill();
    } else {
      c.strokeStyle = '#e0c878'; c.lineWidth = 2;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 4, 6); c.quadraticCurveTo(i * 5, -10, i * 8, -18); c.stroke(); }
    }
    // Depleted nodes show a faint ring so the player sees what is left.
    if (n.amount < n.max) {
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 6, 22, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    // Nearest-node hint: a soft pulse so E never feels like a guess.
    if (Gather.nearestNode(CFG.GATHER_RANGE) === n) {
      c.strokeStyle = 'rgba(255,210,122,0.9)'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(n.x, n.y + 4, 30 + Math.sin(G.time * 5) * 3, 0, Math.PI * 2); c.stroke();
    }
  },

  drawBuilding(c, b) {
    c.save(); c.translate(b.x, b.y);
    if (b.type === 'campfire') {
      c.fillStyle = '#6f6a63';
      c.beginPath(); c.arc(-14, 6, 9, 0, Math.PI * 2); c.arc(14, 6, 9, 0, Math.PI * 2); c.arc(0, 12, 9, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-16, 10); c.lineTo(16, -4); c.moveTo(16, 10); c.lineTo(-16, -4); c.stroke();
      const fl = 1 + Math.sin(G.time * 11 + b.x) * 0.18;
      c.fillStyle = '#ff7a1a';
      c.beginPath(); c.moveTo(0, -34 * fl); c.quadraticCurveTo(13, -12, 8, 2); c.quadraticCurveTo(0, -4, -8, 2); c.quadraticCurveTo(-13, -12, 0, -34 * fl); c.fill();
      c.fillStyle = '#ffd23e';
      c.beginPath(); c.moveTo(0, -20 * fl); c.quadraticCurveTo(8, -6, 5, 2); c.quadraticCurveTo(0, -2, -5, 2); c.quadraticCurveTo(-8, -6, 0, -20 * fl); c.fill();
    } else if (b.type === 'shelter') {
      c.fillStyle = '#8a5a2b';
      c.beginPath(); c.moveTo(-34, 14); c.lineTo(0, -30); c.lineTo(34, 14); c.closePath(); c.fill();
      c.fillStyle = '#a9743c';
      c.beginPath(); c.moveTo(-34, 14); c.lineTo(0, -30); c.lineTo(0, 14); c.closePath(); c.fill();
      c.fillStyle = '#5d3a1a'; c.beginPath(); c.arc(0, 14, 9, Math.PI, 0); c.fill();
      c.fillStyle = '#e8d8a8'; c.fillRect(-30, 12, 60, 4);
    } else { // beacon
      c.fillStyle = '#5d5a55';
      c.beginPath(); c.moveTo(-22, 16); c.lineTo(-12, -26); c.lineTo(12, -26); c.lineTo(22, 16); c.closePath(); c.fill();
      c.fillStyle = '#7a4a26'; c.fillRect(-16, -34, 32, 10);
      const fl = 1 + Math.sin(G.time * 9) * 0.22;
      c.fillStyle = '#ff8c1a';
      c.beginPath(); c.moveTo(0, -72 * fl); c.quadraticCurveTo(20, -44, 12, -28); c.quadraticCurveTo(0, -36, -12, -28); c.quadraticCurveTo(-20, -44, 0, -72 * fl); c.fill();
      c.fillStyle = '#ffe27a';
      c.beginPath(); c.moveTo(0, -52 * fl); c.quadraticCurveTo(11, -36, 6, -28); c.quadraticCurveTo(0, -32, -6, -28); c.quadraticCurveTo(-11, -36, 0, -52 * fl); c.fill();
    }
    c.restore();
  },

  drawDeer(c, d) {
    c.save(); c.translate(d.x, d.y);
    c.fillStyle = '#8a6a42';
    c.beginPath(); c.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(20, -12, 8, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#8a6a42'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-14, 8); c.lineTo(-16, 22); c.moveTo(-6, 9); c.lineTo(-6, 22); c.moveTo(8, 9); c.lineTo(8, 22); c.moveTo(14, 8); c.lineTo(16, 22); c.stroke();
    c.strokeStyle = '#d9c08a'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(18, -18); c.lineTo(12, -28); c.moveTo(18, -18); c.lineTo(24, -29); c.stroke();
    c.fillStyle = '#2b2118'; c.beginPath(); c.arc(23, -13, 1.6, 0, Math.PI * 2); c.fill();
    c.restore();
  },

  drawWolf(c, w) {
    const ph = this.phase();
    c.save(); c.translate(w.x, w.y);
    const dir = G.px >= w.x ? 1 : -1;
    c.scale(dir, 1);
    c.fillStyle = ph === 2 ? '#3a3f47' : '#565b64';
    c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(20, -10, 9, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(14, -17); c.lineTo(16, -27); c.lineTo(21, -18); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(22, -18); c.lineTo(25, -27); c.lineTo(28, -17); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(12, -8); c.lineTo(30, -6); c.lineTo(12, -2); c.closePath(); c.fill();
    c.strokeStyle = '#565b64'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-20, -2); c.quadraticCurveTo(-34, -10, -30, -20); c.stroke();
    c.strokeStyle = ph === 2 ? '#3a3f47' : '#565b64'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-14, 9); c.lineTo(-16, 24); c.moveTo(-4, 10); c.lineTo(-4, 24); c.moveTo(8, 10); c.lineTo(8, 24); c.moveTo(16, 9); c.lineTo(18, 24); c.stroke();
    // Glowing red eyes — the threat reads even in the dark.
    c.fillStyle = '#ff2e1f';
    c.beginPath(); c.arc(22, -12, 2.6, 0, Math.PI * 2); c.fill();
    c.restore();
  },

  drawPlayer(c) {
    const bob = G.moving ? Math.sin(G.time * 12) * 2 : 0;
    c.save(); c.translate(G.px, G.py + bob * 0.3);
    // Soft shadow.
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2); c.fill();
    // Wren: green forager's cloak, russet hood, satchel.
    c.fillStyle = '#3f6b34';
    c.beginPath(); c.arc(0, 0, CFG.PLAYER_RADIUS, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#a85a2e';
    c.beginPath(); c.arc(0, -4, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f2c89b';
    c.beginPath(); c.arc(G.fx * 4, G.fy * 4 - 4, 6.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7a4a26';
    c.beginPath(); c.arc(-G.fy * 12, G.fx * 12 + 2, 5, 0, Math.PI * 2); c.fill();
    // Torch flame in hand when carried.
    if (G.hasTorch) {
      c.strokeStyle = '#7a4a26'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(G.fx * 18, G.fy * 18); c.lineTo(G.fx * 26, G.fy * 26); c.stroke();
      c.fillStyle = '#ffb347';
      c.beginPath(); c.arc(G.fx * 28, G.fy * 28, 6 + Math.sin(G.time * 10) * 1.5, 0, Math.PI * 2); c.fill();
    }
    // Spear swing arc.
    if (G.swingT > 0) {
      const fa = Math.atan2(G.fy, G.fx);
      c.strokeStyle = 'rgba(230,230,240,0.9)'; c.lineWidth = 4;
      c.beginPath(); c.arc(0, 0, CFG.SPEAR_RANGE, fa - CFG.SPEAR_ARC / 2, fa + CFG.SPEAR_ARC / 2); c.stroke();
    }
    c.restore();
  },

  drawWisp(c, w) {
    const a = 0.5 + Math.sin(w.ph * 2) * 0.3;
    c.fillStyle = 'rgba(255,150,50,' + a.toFixed(2) + ')';
    c.beginPath(); c.arc(w.x, w.y, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,200,90,' + (a * 0.5).toFixed(2) + ')';
    c.beginPath(); c.arc(w.x, w.y, 9, 0, Math.PI * 2); c.fill();
  },

  drawParticles(c) {
    for (const p of G.parts) {
      c.globalAlpha = Math.max(0, p.life / 0.7);
      c.fillStyle = p.color;
      c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    c.globalAlpha = 1;
  },

  drawFloats(c) {
    c.textAlign = 'center';
    c.font = 'bold 15px Georgia, serif';
    for (const f of G.floats) {
      c.globalAlpha = Math.max(0, Math.min(1, f.life));
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
  },

  // Night darkness with warm holes cut around every light source.
  // Drawn on a separate offscreen canvas so the holes punch through the
  // darkness only — never through the world underneath.
  lightCv: null,

  drawLight(c) {
    const dark = this.darkness();
    if (dark <= 0.05) return;
    const lc = this.lightCv || (this.lightCv = document.createElement('canvas'));
    lc.width = CFG.VIEW_W; lc.height = CFG.VIEW_H;
    const l = lc.getContext('2d');
    l.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    l.fillStyle = 'rgba(8,12,30,' + dark.toFixed(2) + ')';
    l.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    l.globalCompositeOperation = 'destination-out';
    const holes = [];
    holes.push({ x: G.px - G.camX, y: G.py - G.camY, r: G.hasTorch ? CFG.TORCH_LIGHT : CFG.PLAYER_LIGHT });
    for (const b of G.buildings) {
      if (b.type === 'campfire') holes.push({ x: b.x - G.camX, y: b.y - G.camY, r: CFG.CAMPFIRE_LIGHT });
      if (b.type === 'beacon') holes.push({ x: b.x - G.camX, y: b.y - G.camY, r: CFG.CAMPFIRE_LIGHT + 60 });
    }
    for (const h of holes) {
      const g = l.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = g;
      l.beginPath(); l.arc(h.x, h.y, h.r, 0, Math.PI * 2); l.fill();
    }
    l.globalCompositeOperation = 'source-over';
    c.drawImage(lc, 0, 0);
    // Warm tint over the firelight holes, drawn additively.
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const h of holes) {
      const g = c.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(255,150,40,0.10)');
      g.addColorStop(1, 'rgba(255,150,40,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  },

  // Rain streaks, in screen space (called after the camera restore).
  drawRain(c) {
    if (!G.raining) return;
    c.strokeStyle = 'rgba(180,200,230,0.5)'; c.lineWidth = 1.5;
    c.beginPath();
    for (const r of G.rain) {
      c.moveTo(r.x, r.y);
      c.lineTo(r.x - 6, r.y + 16);
    }
    c.stroke();
  },

  drawWeather(c) {
    // Morning fog: a soft white veil that burns off.
    if (G.fog > 0.01) {
      c.fillStyle = 'rgba(220,228,238,' + (G.fog * 0.35).toFixed(2) + ')';
      c.fillRect(G.camX - 20, G.camY - 20, CFG.VIEW_W + 40, CFG.VIEW_H + 40);
    }
    // Cold vignette: the screen edges freeze blue when you are freezing.
    if (G.cold) {
      const g = c.createRadialGradient(G.px, G.py, 180, G.px, G.py, 620);
      g.addColorStop(0, 'rgba(80,160,255,0)');
      g.addColorStop(1, 'rgba(80,160,255,0.30)');
      c.fillStyle = g;
      c.fillRect(G.camX - 20, G.camY - 20, CFG.VIEW_W + 40, CFG.VIEW_H + 40);
    }
    // Hurt flash.
    if (G.hurtT > 0) {
      c.fillStyle = 'rgba(200,30,20,' + (G.hurtT * 0.5).toFixed(2) + ')';
      c.fillRect(G.camX - 20, G.camY - 20, CFG.VIEW_W + 40, CFG.VIEW_H + 40);
    }
  },
};
