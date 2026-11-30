// Emberfall Vale — random.js
// One job: deterministic seeded random numbers, so every day's resource
// layout is the same for a given seed (screenshots use seed 1).
'use strict';

function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
function rngInt(rng, lo, hi) { return Math.floor(rngRange(rng, lo, hi + 1)); }
function rngPick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
