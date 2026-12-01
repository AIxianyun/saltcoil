// Coiled glass-eels. They hunt across open salt and shy from wick light.

import { TILE } from "./config.js";
import { blockedCircle, buildingAt, tileAt } from "./world.js";
import { RIDGE } from "./config.js";

export function makeGlassEel(x, y, hx, hy) {
  const len = Math.hypot(hx, hy) || 1;
  return {
    x,
    y,
    hx: hx / len,
    hy: hy / len,
    vx: 0,
    vy: 0,
    hp: 3,
    stun: 0,
    bite: 0,
    windup: 0,
    wander: Math.atan2(hy, hx),
    gnaw: 0,
  };
}

export function spawnGlassEels(state, count) {
  const eels = [];
  const wader = state.wader;
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const dist = 300 + state.rng() * 160;
    const x = wader.x + Math.cos(angle) * dist;
    const y = wader.y + Math.sin(angle) * dist;
    eels.push(makeGlassEel(x, y, Math.cos(angle + Math.PI), Math.sin(angle + Math.PI)));
  }
  return eels;
}

export function steerGlassEel(eel, state, dt, night) {
  if (eel.stun > 0) {
    eel.stun -= dt;
    slideEel(eel, state, eel.vx * dt, eel.vy * dt);
    eel.vx *= 0.86;
    eel.vy *= 0.86;
    return;
  }
  const wader = state.wader;
  let dx = wader.x - eel.x;
  let dy = wader.y - eel.y;
  const dist = Math.hypot(dx, dy) || 1;
  const glow = wickGlow(state, eel.x, eel.y);
  let speed = night > 0.55 ? 92 : 34;
  if (glow > 0.12) {
    dx = -dx;
    dy = -dy;
    speed = 110;
    eel.windup = 0;
  } else if (night < 0.35 && dist > 150) {
    eel.wander += dt * 0.55;
    dx = Math.cos(eel.wander);
    dy = Math.sin(eel.wander);
    speed = 26;
    eel.windup = 0;
  } else if (dist < 56) {
    eel.windup = Math.min(0.45, eel.windup + dt);
    speed = 48;
  } else {
    eel.windup = Math.max(0, eel.windup - dt);
  }
  const len = Math.hypot(dx, dy) || 1;
  const ax = dx / len;
  const ay = dy / len;
  const push = separateEels(eel, state);
  const mx = ax + push.x;
  const my = ay + push.y;
  const mlen = Math.hypot(mx, my) || 1;
  eel.hx = mx / mlen;
  eel.hy = my / mlen;
  slideEel(eel, state, eel.hx * speed * dt, eel.hy * speed * dt);
  if (eel.bite > 0) eel.bite -= dt;
  gnawWall(eel, state, dt, night);
}

function slideEel(eel, state, dx, dy) {
  const nextX = eel.x + dx;
  const nextY = eel.y + dy;
  if (!blockedCircle(state, nextX, eel.y, 12)) eel.x = nextX;
  else eel.gnaw += 0.016;
  if (!blockedCircle(state, eel.x, nextY, 12)) eel.y = nextY;
  keepOnMap(eel);
}

function keepOnMap(eel) {
  const maxX = 64 * TILE - 20;
  const maxY = 64 * TILE - 20;
  eel.x = Math.max(20, Math.min(maxX, eel.x));
  eel.y = Math.max(20, Math.min(maxY, eel.y));
}

function separateEels(eel, state) {
  let x = 0;
  let y = 0;
  for (const other of state.eels) {
    if (other === eel) continue;
    const dx = eel.x - other.x;
    const dy = eel.y - other.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0 && dist < 28) {
      x += dx / dist;
      y += dy / dist;
    }
  }
  return { x, y };
}

function gnawWall(eel, state, dt, night) {
  if (night < 0.4) return;
  const tx = Math.floor(eel.x / TILE);
  const ty = Math.floor(eel.y / TILE);
  for (let y = ty - 1; y <= ty + 1; y++) {
    for (let x = tx - 1; x <= tx + 1; x++) {
      const building = buildingAt(state, x, y);
      if (!building || building.kind !== "wall") continue;
      if (tileAt(state.tiles, x, y) === RIDGE) continue;
      building.hp -= dt * 0.08;
    }
  }
}

export function wickGlow(state, x, y) {
  let best = 0;
  for (const building of state.buildings) {
    if (building.kind !== "wick" || building.hp <= 0) continue;
    const wx = (building.tx + 0.5) * TILE;
    const wy = (building.ty + 0.5) * TILE;
    const dist = Math.hypot(wx - x, wy - y);
    const reach = 168;
    if (dist < reach) best = Math.max(best, 1 - dist / reach);
  }
  return best;
}

export function strikeCoiledEels(state) {
  const wader = state.wader;
  let hits = 0;
  for (const eel of state.eels) {
    const dx = eel.x - wader.x;
    const dy = eel.y - wader.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 58 || dist < 1) continue;
    const angle = Math.atan2(dy, dx);
    let gap = Math.abs(angle - wader.swingAim);
    if (gap > Math.PI) gap = Math.PI * 2 - gap;
    if (gap > 0.95) continue;
    eel.hp -= 1;
    eel.stun = 0.65;
    eel.windup = 0;
    const knock = 70;
    eel.vx = Math.cos(angle) * knock;
    eel.vy = Math.sin(angle) * knock;
    hits += 1;
  }
  return hits;
}

export function shatterDeadEels(state) {
  const kept = [];
  let shattered = 0;
  for (const eel of state.eels) {
    if (eel.hp > 0) {
      kept.push(eel);
      continue;
    }
    shattered += 1;
    state.wader.inv.grit += 1;
    burst(state, eel.x, eel.y, "#d8fff8");
  }
  state.eels = kept;
  return shattered;
}

export function biteIfCoiled(state, night) {
  const wader = state.wader;
  for (const eel of state.eels) {
    if (eel.stun > 0 || eel.bite > 0 || eel.windup < 0.28) continue;
    const dist = Math.hypot(eel.x - wader.x, eel.y - wader.y);
    if (dist > 26) continue;
    eel.bite = 0.9;
    eel.windup = 0;
    const amount = night > 0.55 ? 16 : 10;
    return { eel, amount };
  }
  return null;
}

function burst(state, x, y, color) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    state.motes.push({
      x,
      y,
      vx: Math.cos(angle) * 40,
      vy: Math.sin(angle) * 40,
      life: 0.45,
      max: 0.45,
      color,
      r: 3,
    });
  }
}

export function cullRuins(state) {
  const before = state.buildings.length;
  state.buildings = state.buildings.filter((building) => building.hp > 0);
  return before - state.buildings.length;
}
