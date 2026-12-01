// Staged views for the four renders. They use the same world, pack, and eels as play.

import { BRINE, CRUST, MAP_W, TILE } from "./config.js";
import { makeGlassEel } from "./eels.js";

export function readShotQuery(search) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const name = params.get("shot");
  const raw = Number(params.get("seed") ?? "7");
  const seed = Number.isFinite(raw) ? raw : 7;
  return { name: name || "", seed };
}

export function stageScreenshot(state, shot) {
  state.posed = true;
  state.title = false;
  state.wader.dead = false;
  openPlaza(state, 22);
  parkNodes(state);
  state.eels = [];
  state.buildings = [];
  state.notes = [];
  const pack = state.wader.inv;
  pack.kelp = 6;
  pack.salt = 8;
  pack.grit = 3;
  pack.fiber = 2;
  pack.cake = 1;
  state.wader.health = 84;
  state.wader.hunger = 68;

  if (shot === "night") stageNight(state);
  else if (shot === "gather") stageGather(state);
  else if (shot === "threat") stageThreat(state);
  else stageDay(state);
}

function stageDay(state) {
  state.time = 18;
  layPool(state, -200, 90);
  dropNode(state, "kelp", -150, -36, 3);
  dropNode(state, "salt", -110, 70, 4);
  addBuilding(state, "wall", 78, -18);
  addBuilding(state, "wall", 78, 18);
  addBuilding(state, "wall", 78, 54);
  addBuilding(state, "hearth", -36, 128);
  const hearth = state.buildings.find((building) => building.kind === "hearth");
  if (hearth) hearth.cook = 1.4;
  const eel = makeGlassEel(state.wader.x + 250, state.wader.y + 120, -0.85, -0.4);
  state.eels = [eel];
  state.wader.aim = -0.35;
  state.notes = [{ text: "Salt-wall and kiln-hearth hold the flat", life: 8, max: 8 }];
}

function stageNight(state) {
  state.time = 70;
  state.wader.health = 76;
  state.wader.hunger = 54;
  addBuilding(state, "wick", -70, -20);
  addBuilding(state, "wick", 96, 36);
  addBuilding(state, "wall", -20, 78);
  addBuilding(state, "wall", 16, 78);
  dropNode(state, "kelp", -160, 40, 2);
  const eel = makeGlassEel(state.wader.x + 188, state.wader.y - 24, -1, 0.15);
  eel.windup = 0.2;
  state.eels = [eel];
  state.wader.aim = 0.1;
  state.notes = [{ text: "Wick-light keeps the glass-eel off the crust", life: 8, max: 8 }];
}

function stageGather(state) {
  state.time = 22;
  dropNode(state, "kelp", 40, 6, 3);
  dropNode(state, "kelp", -130, -50, 2);
  dropNode(state, "salt", 120, 80, 4);
  addBuilding(state, "hearth", -24, 92);
  addBuilding(state, "wall", 150, -10);
  state.wader.inv.kelp = 8;
  state.wader.aim = 0.12;
  state.prompt = "E  gather brine-kelp";
  state.notes = [{ text: "Gathered brine-kelp", life: 8, max: 8 }];
}

function stageThreat(state) {
  state.time = 74;
  state.wader.health = 44;
  state.wader.hunger = 31;
  state.wader.hurt = 0.25;
  addBuilding(state, "wick", -120, 30);
  addBuilding(state, "wall", 150, -40);
  addBuilding(state, "wall", 150, -4);
  addBuilding(state, "wall", 150, 32);
  const near = makeGlassEel(state.wader.x + 86, state.wader.y - 34, -1, 0.35);
  near.windup = 0.36;
  const far = makeGlassEel(state.wader.x + 300, state.wader.y - 160, -0.55, 0.45);
  state.eels = [near, far];
  state.wader.aim = -0.38;
  state.wader.swing = 0.2;
  state.wader.swingAim = -0.38;
  state.prompt = "click  strike the coil";
  state.notes = [{ text: "A glass-eel is inside the wick-light", life: 8, max: 8 }];
}

function openPlaza(state, radius) {
  const cx = Math.floor(state.wader.x / TILE);
  const cy = Math.floor(state.wader.y / TILE);
  for (let ty = cy - radius; ty <= cy + radius; ty++) {
    for (let tx = cx - radius; tx <= cx + radius; tx++) {
      if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= 63) continue;
      if (Math.hypot(tx - cx, ty - cy) <= radius) state.tiles[ty * MAP_W + tx] = CRUST;
    }
  }
}

function layPool(state, dx, dy) {
  const cx = Math.floor((state.wader.x + dx) / TILE);
  const cy = Math.floor((state.wader.y + dy) / TILE);
  for (let y = -2; y <= 2; y++) {
    for (let x = -3; x <= 2; x++) {
      if (x * x + y * y > 7) continue;
      const tx = cx + x;
      const ty = cy + y;
      if (tx > 1 && ty > 1 && tx < 62 && ty < 62) state.tiles[ty * MAP_W + tx] = BRINE;
    }
  }
}

function parkNodes(state) {
  state.nodes.forEach((node, index) => {
    node.tx = 2 + (index % 8);
    node.ty = 2 + Math.floor(index / 8);
    node.charges = 0;
    node.grow = 99;
  });
}

function dropNode(state, kind, dx, dy, charges) {
  const tx = Math.floor((state.wader.x + dx) / TILE);
  const ty = Math.floor((state.wader.y + dy) / TILE);
  state.tiles[ty * MAP_W + tx] = kind === "kelp" ? BRINE : CRUST;
  state.nodes.push({ kind, tx, ty, charges, max: charges, grow: 0 });
}

function addBuilding(state, kind, dx, dy) {
  const tx = Math.floor((state.wader.x + dx) / TILE);
  const ty = Math.floor((state.wader.y + dy) / TILE);
  state.tiles[ty * MAP_W + tx] = CRUST;
  const hp = kind === "hearth" ? 8 : kind === "wick" ? 5 : 4;
  state.buildings.push({ kind, tx, ty, hp, max: hp, cook: 0 });
}
