// Emberfall Vale — config.js
// One job: every tunable number for the game lives here. Nothing else
// reads magic numbers; every other file asks CFG or RECIPES.
'use strict';

const CFG = {
  WORLD_W: 2400,
  WORLD_H: 1600,
  VIEW_W: 1280,
  VIEW_H: 720,
  DAYS_TO_SURVIVE: 5,
  DAY_LEN: 90,            // seconds per full day cycle
  DAY_END: 55,           // t < 55  -> daylight
  DUSK_END: 70,          // t < 70  -> dusk, then night
  PLAYER_SPEED: 175,
  SPRINT_SPEED: 265,
  PLAYER_RADIUS: 16,
  GATHER_RANGE: 78,
  INTERACT_RANGE: 90,
  MAX_HP: 100,
  MAX_HUNGER: 100,
  HUNGER_DRAIN: 0.24,    // per second, walking
  SPRINT_HUNGER_MULT: 2.4,
  STARVE_DRAIN: 3,       // hp per second while hunger is 0
  COLD_DRAIN: 2.2,       // hp per second at night, away from fire
  COLD_SAFE_RADIUS: 270, // distance to a campfire that keeps you warm
  WOLF_SPEED: 128,
  WOLF_HP: 2,
  WOLF_DAMAGE: 9,
  WOLF_ATTACK_CD: 1.0,
  WOLF_SPAWN_MIN: 2,
  WOLF_SPAWN_LATE: 4,
  SPEAR_RANGE: 78,
  SPEAR_ARC: 1.9,        // radians of swing arc
  SPEAR_CD: 0.45,
  CAMPFIRE_LIGHT: 300,
  TORCH_LIGHT: 190,
  PLAYER_LIGHT: 120,
  HEAL_BANDAGE: 30,
  MEAL_HUNGER: 45,
  BERRY_HUNGER: 22,
  SLEEP_HEAL: 30,
  SLEEP_HUNGER_COST: 15,
  SCORE_PER_DAY: 100,
  SCORE_PER_CRAFT: 25,
  SCORE_PER_WOLF: 50,
  HIGH_KEY: 'emberfall-vale-highscore',
};

// Crafting recipes. cost: resource -> amount. kind: 'build' places a
// building, 'item' applies an instant effect. needFire: recipe only works
// while a campfire is already built.
const RECIPES = [
  { id: 'campfire', name: 'Campfire', key: '1',
    cost: { wood: 5, stone: 3 }, kind: 'build',
    blurb: 'Light + warmth. Beats the night cold. Cook here.' },
  { id: 'shelter', name: 'Shelter', key: '2',
    cost: { wood: 8, fiber: 4 }, kind: 'build',
    blurb: 'Sleep (F) to skip the night and heal.' },
  { id: 'spear', name: 'Spear', key: '3',
    cost: { wood: 3, stone: 2 }, kind: 'item',
    blurb: 'Swing with Space. Two hits drop an Ashwolf.' },
  { id: 'torch', name: 'Torch', key: '4',
    cost: { wood: 2, fiber: 1 }, kind: 'item',
    blurb: 'Carried light. Keeps the cold off at night.' },
  { id: 'bandage', name: 'Bandage', key: '5',
    cost: { herbs: 2, fiber: 1 }, kind: 'item',
    blurb: 'Heal 30 HP right away.' },
  { id: 'meal', name: 'Cooked Meal', key: '6',
    cost: { berries: 2 }, kind: 'item', needFire: true,
    blurb: 'Needs a campfire. Restores 45 hunger.' },
  { id: 'beacon', name: 'Beacon of Embers', key: '7',
    cost: { wood: 10, stone: 5 }, kind: 'build', needFire: true,
    blurb: 'Build on day 5 to call rescue and win.' },
];

const RESOURCE_INFO = {
  wood:    { label: 'Wood',    color: '#b07a3f', icon: 'log' },
  stone:   { label: 'Stone',   color: '#9aa0a8', icon: 'rock' },
  berries: { label: 'Berries', color: '#d84a6a', icon: 'berry' },
  herbs:   { label: 'Herbs',   color: '#7fc76a', icon: 'herb' },
  fiber:   { label: 'Fiber',   color: '#e0c878', icon: 'fiber' },
};
const RESOURCE_KEYS = ['wood', 'stone', 'berries', 'herbs', 'fiber'];

// The whole mutable game state. main.js owns the loop; every other file
// reads or mutates fields of G, never its own copy of the truth.
const G = {
  screen: 'menu',   // menu | play | win | lose
  day: 1,
  time: 20,         // seconds into the current day (0..DAY_LEN)
  px: 1200, py: 800,
  fx: 1, fy: 0,     // facing direction (unit-ish)
  moving: false,
  sprinting: false,
  hp: CFG.MAX_HP,
  hunger: CFG.MAX_HUNGER,
  inv: { wood: 0, stone: 0, berries: 0, herbs: 0, fiber: 0 },
  crafted: 0,
  wolvesKilled: 0,
  gathered: 0,
  buildings: [],    // { type: 'campfire'|'shelter'|'beacon', x, y }
  nodes: [],        // { type, x, y, amount }
  wolves: [],       // { x, y, hp, cd, state }
  deer: [],         // { x, y, tx, ty, wait }
  wisps: [],        // { x, y, ph }
  floats: [],       // { x, y, text, color, life }
  parts: [],        // { x, y, vx, vy, life, color, size }
  rain: [],         // { x, y, sp }
  raining: false,
  fog: 0,           // 0..1 morning fog strength
  hasSpear: false,
  hasTorch: false,
  swingT: 0,        // spear swing animation timer
  swingCd: 0,
  hurtT: 0,         // red flash timer after taking damage
  cold: false,      // currently freezing?
  nearFire: false,
  nearShelter: false,
  nearCampfire: false,
  craftOpen: false,
  paused: false,
  muted: false,
  helpOpen: false,
  message: '',
  messageT: 0,
  score: 0,
  high: 0,
  camX: 0, camY: 0,
  shake: 0,
  seed: 1,
  rng: null,
  nightSpawned: false,
  won: false,
  startedAt: 0,
};
