export class RNG {
  constructor(seed = 12345) {
    this.seed = seed;
  }

  // Mulberry32 PRNG
  next() {
    let t = this.seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  choice(arr) {
    return arr[this.int(0, arr.length - 1)];
  }
}

// Global default RNG instance for deterministic game logic
let defaultRng = new RNG(1337);

export function setSeed(seed) {
  defaultRng = new RNG(seed);
}

export function random() {
  return defaultRng.next();
}

export function randomRange(min, max) {
  return defaultRng.range(min, max);
}

export function randomInt(min, max) {
  return defaultRng.int(min, max);
}

export function randomChoice(arr) {
  return defaultRng.choice(arr);
}
