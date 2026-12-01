// The salt flat: crust, brine, ridges, and the nodes a wader can gather.

import { BRINE, CRUST, MAP_H, MAP_W, RIDGE, TILE } from "./config.js";
import { unitHash } from "./rng.js";

export function carveSaltflat(rng, seed) {
  const tiles = new Uint8Array(MAP_W * MAP_H);
  const salt = typeof seed === "number" ? seed : 7;
  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      const edge = tx < 1 || ty < 1 || tx > MAP_W - 2 || ty > MAP_H - 2;
      const lift = unitHash(tx, ty, salt);
      const broad = unitHash(tx >> 1, ty >> 1, salt + 3);
      let tile = CRUST;
      if (edge || lift > 0.9 || (broad > 0.78 && lift > 0.7)) tile = RIDGE;
      else if (lift < 0.06 && broad < 0.42) tile = BRINE;
      tiles[ty * MAP_W + tx] = tile;
    }
  }

  const cx = (MAP_W / 2) | 0;
  const cy = (MAP_H / 2) | 0;
  clearDisc(tiles, cx, cy, 6);
  const nodes = [];
  plantGuaranteed(nodes, tiles, cx, cy);
  scatterNodes(nodes, tiles, rng, cx, cy);
  const spawnX = (cx + 0.5) * TILE;
  const spawnY = (cy + 0.5) * TILE;
  return { tiles, nodes, spawnX, spawnY };
}

function clearDisc(tiles, cx, cy, radius) {
  for (let ty = cy - radius; ty <= cy + radius; ty++) {
    for (let tx = cx - radius; tx <= cx + radius; tx++) {
      if (!inside(tx, ty)) continue;
      if (Math.hypot(tx - cx, ty - cy) <= radius) tiles[ty * MAP_W + tx] = CRUST;
    }
  }
}

function plantGuaranteed(nodes, tiles, cx, cy) {
  const spots = [
    [2, 1, "kelp", 4],
    [3, -1, "kelp", 4],
    [-2, 2, "kelp", 3],
    [-3, -1, "salt", 5],
    [1, 3, "salt", 5],
    [4, 2, "grit", 3],
    [-4, 1, "grit", 3],
  ];
  for (const [dx, dy, kind, charges] of spots) {
    const tx = cx + dx;
    const ty = cy + dy;
    tiles[ty * MAP_W + tx] = kind === "kelp" ? BRINE : CRUST;
    if (kind === "kelp") {
      // Kelp roots in a wet tile, but the wader stands on the crust beside it.
      tiles[ty * MAP_W + (tx + Math.sign(dx || 1))] = CRUST;
    }
    nodes.push(makeNode(kind, tx, ty, charges));
  }
}

function scatterNodes(nodes, tiles, rng, cx, cy) {
  const kinds = ["kelp", "salt", "grit", "kelp", "salt"];
  let placed = 0;
  let guard = 0;
  while (placed < 42 && guard < 800) {
    guard++;
    const tx = 2 + Math.floor(rng() * (MAP_W - 4));
    const ty = 2 + Math.floor(rng() * (MAP_H - 4));
    if (Math.hypot(tx - cx, ty - cy) < 7) continue;
    if (tiles[ty * MAP_W + tx] === RIDGE) continue;
    if (nodes.some((node) => Math.abs(node.tx - tx) + Math.abs(node.ty - ty) < 3)) continue;
    const kind = kinds[placed % kinds.length];
    if (kind === "kelp") tiles[ty * MAP_W + tx] = BRINE;
    nodes.push(makeNode(kind, tx, ty, kind === "salt" ? 5 : 3));
    placed++;
  }
}

function makeNode(kind, tx, ty, charges) {
  return { kind, tx, ty, charges, max: charges, grow: 0 };
}

export function inside(tx, ty) {
  return tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H;
}

export function tileAt(tiles, tx, ty) {
  if (!inside(tx, ty)) return RIDGE;
  return tiles[ty * MAP_W + tx];
}

export function buildingAt(state, tx, ty) {
  return state.buildings.find((building) => building.tx === tx && building.ty === ty && building.hp > 0) ?? null;
}

export function blockedCircle(state, x, y, radius) {
  for (let step = 0; step < 8; step++) {
    const angle = (step / 8) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (tileAt(state.tiles, tx, ty) === RIDGE) return true;
    if (buildingAt(state, tx, ty)) return true;
  }
  return false;
}

export function brineUnder(state, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  return tileAt(state.tiles, tx, ty) === BRINE;
}

export function nearestResource(state, x, y, reach) {
  let best = null;
  let bestDist = reach;
  for (const node of state.nodes) {
    if (node.charges <= 0) continue;
    const nx = (node.tx + 0.5) * TILE;
    const ny = (node.ty + 0.5) * TILE;
    const dist = Math.hypot(nx - x, ny - y);
    if (dist < bestDist) {
      best = node;
      bestDist = dist;
    }
  }
  return best;
}

export function resourceName(kind) {
  if (kind === "kelp") return "brine-kelp";
  if (kind === "salt") return "salt crust";
  if (kind === "grit") return "glass grit";
  return kind;
}

export function takeResource(node) {
  if (!node || node.charges <= 0) return false;
  node.charges -= 1;
  if (node.charges <= 0) node.grow = node.kind === "kelp" ? 18 : 26;
  return true;
}

export function regrowResources(state, dt) {
  for (const node of state.nodes) {
    if (node.charges > 0) continue;
    node.grow -= dt;
    if (node.grow <= 0) node.charges = 1;
  }
}
