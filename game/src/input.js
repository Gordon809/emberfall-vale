// Emberfall Vale — input.js
// One job: keyboard + mouse input. Tracks held keys, translates canvas
// clicks into gather / craft-panel / move-target actions, and exposes the
// current move vector. No game logic lives here beyond dispatching.
'use strict';

const Input = {
  keys: {},
  clickX: -1, clickY: -1,   // last click, canvas coords (consumed by main)
  moveTx: null, moveTy: null, // click-to-move target, world coords
  clicked: false,

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys[e.key.toLowerCase()] = true;
      Input.handleKey(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = (e.clientX - r.left) * (canvas.width / r.width);
      const sy = (e.clientY - r.top) * (canvas.height / r.height);
      this.clickX = sx; this.clickY = sy; this.clicked = true;
      AudioSys.resume();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // One-shot key actions (menu toggles, interact, craft shortcuts).
  handleKey(k) {
    if (G.screen === 'menu') {
      if (k === 'enter' || k === ' ') Game.start();
      return;
    }
    if (G.screen === 'win' || G.screen === 'lose') {
      if (k === 'r' || k === 'enter') Game.restart();
      return;
    }
    if (k === 'p') { G.paused = !G.paused; return; }
    if (G.paused) return;
    if (k === 'm') { G.muted = !G.muted; return; }
    if (k === 'h') { G.helpOpen = !G.helpOpen; return; }
    if (k === 'c') { G.craftOpen = !G.craftOpen; return; }
    if (k === 'e') { Player.tryInteract(); return; }
    if (k === 'f') { Player.tryUseNearby(); return; }
    if (k === 'q') { Player.eatBerries(); return; }
    if (k === ' ') { Player.swingSpear(); return; }
    if (G.craftOpen) {
      const recipe = RECIPES.find((r) => r.key === k);
      if (recipe) Craft.tryCraft(recipe.id);
    }
  },

  // Held-key movement vector, normalized. Returns {x, y} in world space.
  moveVector() {
    let x = 0, y = 0;
    if (this.keys['w'] || this.keys['arrowup']) y -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) y += 1;
    if (this.keys['a'] || this.keys['arrowleft']) x -= 1;
    if (this.keys['d'] || this.keys['arrowright']) x += 1;
    if (x === 0 && y === 0 && this.moveTx !== null) {
      const dx = this.moveTx - G.px, dy = this.moveTy - G.py;
      const d = Math.hypot(dx, dy);
      if (d > 12) { x = dx / d; y = dy / d; }
      else { this.moveTx = null; this.moveTy = null; }
      return { x, y };
    }
    if (x !== 0 || y !== 0) { this.moveTx = null; this.moveTy = null; }
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  },

  sprinting() { return !!(this.keys['shift']); },
};
