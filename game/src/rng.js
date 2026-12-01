// A tiny salt-flat hash. Same seed, same flats, same eel paths.

export function hashSeed(text) {
  let hash = 2166136261;
  const source = String(text);
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeFlatRng(seed) {
  let state = hashSeed(seed) || 1;
  return function flatRng() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function unitHash(x, y, salt) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + salt * 0.17) * 43758.5453;
  return n - Math.floor(n);
}
