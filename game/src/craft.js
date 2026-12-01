// Salt-walls, the kiln-hearth, and wick-posts. Each one spends the pack.

import { RECIPES, TILE } from "./config.js";
import { buildingAt, inside, tileAt } from "./world.js";
import { CRUST } from "./config.js";

export function targetTile(wader) {
  const x = wader.x + Math.cos(wader.aim) * 46;
  const y = wader.y + Math.sin(wader.aim) * 46;
  return { tx: Math.floor(x / TILE), ty: Math.floor(y / TILE) };
}

export function tileFromAim(wader, aimX, aimY, cam, usePointer) {
  if (!usePointer) return targetTile(wader);
  const x = aimX + cam.x;
  const y = aimY + cam.y;
  return { tx: Math.floor(x / TILE), ty: Math.floor(y / TILE) };
}

export function canRaise(state, tx, ty) {
  if (!inside(tx, ty)) return "too far";
  if (tileAt(state.tiles, tx, ty) !== CRUST) return "need open crust";
  if (buildingAt(state, tx, ty)) return "already built";
  if (state.nodes.some((node) => node.tx === tx && node.ty === ty && node.charges > 0)) return "clear the node";
  const cx = (tx + 0.5) * TILE;
  const cy = (ty + 0.5) * TILE;
  if (Math.hypot(cx - state.wader.x, cy - state.wader.y) > 118) return "step closer";
  return "";
}

export function placeSaltWall(state, tx, ty) {
  return raise(state, "wall", tx, ty);
}

export function placeKilnHearth(state, tx, ty) {
  return raise(state, "hearth", tx, ty);
}

export function placeWickPost(state, tx, ty) {
  return raise(state, "wick", tx, ty);
}

function raise(state, kind, tx, ty) {
  const reason = canRaise(state, tx, ty);
  if (reason) return reason;
  const cost = RECIPES[kind];
  const pack = state.wader.inv;
  for (const key of Object.keys(cost)) {
    if (key === "label") continue;
    if ((pack[key] ?? 0) < cost[key]) return `need ${cost[key]} ${key}`;
  }
  for (const key of Object.keys(cost)) {
    if (key === "label") continue;
    pack[key] -= cost[key];
  }
  const hp = kind === "hearth" ? 8 : kind === "wick" ? 5 : 4;
  state.buildings.push({ kind, tx, ty, hp, max: hp, cook: 0 });
  return "";
}

export function placeSelectedBuild(state, tx, ty) {
  const kind = state.wader.build;
  if (kind === "hearth") return placeKilnHearth(state, tx, ty);
  if (kind === "wick") return placeWickPost(state, tx, ty);
  return placeSaltWall(state, tx, ty);
}

export function spinWickFiber(wader) {
  if (wader.inv.kelp < 2) return false;
  wader.inv.kelp -= 2;
  wader.inv.fiber += 1;
  return true;
}

export function nearestHearth(state) {
  let best = null;
  let bestDist = 78;
  for (const building of state.buildings) {
    if (building.kind !== "hearth" || building.hp <= 0) continue;
    const x = (building.tx + 0.5) * TILE;
    const y = (building.ty + 0.5) * TILE;
    const dist = Math.hypot(x - state.wader.x, y - state.wader.y);
    if (dist < bestDist) {
      best = building;
      bestDist = dist;
    }
  }
  return best;
}

export function cookBrineCake(state, hearth) {
  if (!hearth) return "stand by a kiln-hearth";
  if (hearth.cook > 0) return "the kiln is already lit";
  if (state.wader.inv.kelp < 2) return "need 2 brine-kelp";
  state.wader.inv.kelp -= 2;
  hearth.cook = 2.6;
  return "";
}

export function tickKilns(state, dt) {
  const finished = [];
  for (const building of state.buildings) {
    if (building.kind !== "hearth" || building.cook <= 0) continue;
    building.cook -= dt;
    if (building.cook <= 0) {
      building.cook = 0;
      state.wader.inv.cake += 1;
      finished.push(building);
    }
  }
  return finished;
}
