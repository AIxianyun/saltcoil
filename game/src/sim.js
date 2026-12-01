// One tick of Saltcoil: walk, gather, craft, and survive the coil.

import { CYCLE, TILE, dayNumber, nightAmount, phaseName } from "./config.js";
import { makeFlatRng } from "./rng.js";
import { carveSaltflat, blockedCircle, brineUnder, nearestResource, regrowResources, resourceName, takeResource } from "./world.js";
import { createWader, drainHunger, eatFromPack, faceAim, woundWader } from "./survivor.js";
import { biteIfCoiled, cullRuins, shatterDeadEels, spawnGlassEels, steerGlassEel, strikeCoiledEels } from "./eels.js";
import { cookBrineCake, nearestHearth, placeSelectedBuild, spinWickFiber, tickKilns, tileFromAim } from "./craft.js";
import { stageScreenshot } from "./shots.js";

export function bootSaltcoil(seed, shotName) {
  const rng = makeFlatRng(seed);
  const flat = carveSaltflat(rng, seed);
  const state = {
    seed,
    rng,
    tiles: flat.tiles,
    nodes: flat.nodes,
    buildings: [],
    eels: [],
    motes: [],
    notes: [],
    prompt: "",
    time: 8,
    anim: 0,
    title: true,
    posed: false,
    won: false,
    heardNight: false,
    lastPhase: "DAY",
    veil: null,
    wader: createWader(flat.spawnX, flat.spawnY),
  };
  state.eels = spawnGlassEels(state, 2);
  if (shotName) stageScreenshot(state, shotName);
  else state.notes.push({ text: "Gather brine-kelp, then raise a wick before dark", life: 5, max: 5 });
  return state;
}

export function cameraOf(state) {
  const maxX = 64 * TILE - 1280;
  const maxY = 64 * TILE - 720;
  return {
    x: clampCam(state.wader.x - 640, maxX),
    y: clampCam(state.wader.y - 360, maxY),
  };
}

function clampCam(value, max) {
  return Math.max(0, Math.min(max, value));
}

export function tickSaltcoil(state, input, dt) {
  state.anim += dt;
  if (state.title) {
    if (input.dismiss) state.title = false;
    return;
  }
  if (state.wader.dead) return;
  if (state.posed) {
    driftMotes(state, dt);
    spawnWind(state, dt, 0.2);
    return;
  }
  const wader = state.wader;
  const night = nightAmount(state.time);
  aimWader(state, input);
  if (input.build) wader.build = input.build;
  walkWader(state, input, dt, night);
  drainHunger(wader, dt, night);
  state.time += dt;
  watchClock(state);
  for (const eel of state.eels) steerGlassEel(eel, state, dt, night);
  if (input.swing) beginSwing(state, input);
  if (wader.swing > 0 && !wader.didStrike && wader.swing <= 0.22) {
    wader.didStrike = true;
    const hits = strikeCoiledEels(state);
    if (hits > 0) {
      state.tone = "strike";
      note(state, hits > 1 ? "The coil staff rings" : "Glass cracks");
    }
  }
  if (wader.swing <= 0) wader.didStrike = false;
  const shattered = shatterDeadEels(state);
  if (shattered > 0) note(state, "Glass grit from the eel");
  const bite = biteIfCoiled(state, night);
  if (bite) {
    woundWader(wader, bite.amount, bite.eel.x, bite.eel.y);
    state.tone = "hurt";
    note(state, "A glass-eel coils in");
    if (blockedCircle(state, wader.x, wader.y, 14)) {
      wader.x -= Math.cos(wader.aim) * 8;
      wader.y -= Math.sin(wader.aim) * 8;
    }
  }
  if (cullRuins(state) > 0) note(state, "A salt-wall crumbled");
  if (input.gather) gatherBrineKelp(state);
  if (input.eat) {
    const eaten = eatFromPack(wader);
    if (eaten) {
      state.tone = "eat";
      note(state, eaten === "brine-cake" ? "Ate a brine-cake" : "Ate raw brine-kelp");
    } else note(state, "Nothing worth eating");
  }
  if (input.spin) {
    if (spinWickFiber(wader)) {
      state.tone = "spin";
      note(state, "Spun wick-fiber from kelp");
    } else note(state, "Need 2 brine-kelp to spin fiber");
  }
  if (input.cook) {
    const hearth = nearestHearth(state);
    const reason = cookBrineCake(state, hearth);
    if (reason) note(state, reason === "need 2 brine-kelp" ? "Need 2 brine-kelp for the kiln" : reason);
    else {
      state.tone = "cook";
      note(state, "The kiln-hearth takes the kelp");
    }
  }
  if (input.place) {
    const cam = cameraOf(state);
    const tile = tileFromAim(wader, input.aimX, input.aimY, cam, input.pointer && input.placeButton);
    const reason = placeSelectedBuild(state, tile.tx, tile.ty);
    if (reason) note(state, reason);
    else {
      state.tone = "place";
      note(state, builtLine(wader.build));
    }
  }
  const cakes = tickKilns(state, dt);
  if (cakes.length > 0) {
    state.tone = "cake";
    note(state, "A brine-cake comes off the kiln");
  }
  regrowResources(state, dt);
  maybeCallEel(state, night);
  driftMotes(state, dt);
  spawnWind(state, dt, night);
  fadeNotes(state, dt);
  writePrompt(state);
  if (wader.health <= 0) {
    wader.health = 0;
    wader.dead = true;
    state.tone = "fail";
  }
}

function aimWader(state, input) {
  if (!input.pointer) return;
  const cam = cameraOf(state);
  faceAim(state.wader, input.aimX + cam.x, input.aimY + cam.y);
}

function walkWader(state, input, dt, night) {
  const wader = state.wader;
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  if (len > 0 && !input.pointer) wader.aim = Math.atan2(my, mx);
  const speed = (brineUnder(state, wader.x, wader.y) ? 72 : 148) * (night > 0.7 && wader.hunger < 15 ? 0.85 : 1);
  const dx = mx * speed * dt;
  const dy = my * speed * dt;
  if (dx !== 0 && !blockedCircle(state, wader.x + dx, wader.y, 14)) wader.x += dx;
  if (dy !== 0 && !blockedCircle(state, wader.x, wader.y + dy, 14)) wader.y += dy;
  if (len > 0) wader.walk += dt * 9;
}

function beginSwing(state, input) {
  const wader = state.wader;
  if (wader.swing > 0) return;
  if (input.pointer) {
    const cam = cameraOf(state);
    const wx = input.aimX + cam.x;
    const wy = input.aimY + cam.y;
    const node = nearestResource(state, wx, wy, 22);
    if (node && Math.hypot((node.tx + 0.5) * TILE - wader.x, (node.ty + 0.5) * TILE - wader.y) < 52) {
      gatherNode(state, node);
      return;
    }
  }
  wader.swing = 0.28;
  wader.swingAim = wader.aim;
  state.tone = "swing";
}

export function gatherBrineKelp(state) {
  const node = nearestResource(state, state.wader.x, state.wader.y, 48);
  if (!node) {
    note(state, "Nothing in reach");
    return;
  }
  gatherNode(state, node);
}

function gatherNode(state, node) {
  if (!takeResource(node)) return;
  const key = node.kind === "kelp" ? "kelp" : node.kind === "salt" ? "salt" : "grit";
  state.wader.inv[key] += 1;
  state.tone = "gather";
  note(state, `Gathered ${resourceName(node.kind)}`);
  puff(state, (node.tx + 0.5) * TILE, (node.ty + 0.5) * TILE, key === "kelp" ? "#7ddea8" : "#fff6df");
}

function watchClock(state) {
  const name = phaseName(state.time);
  if (name === "NIGHT" && state.lastPhase !== "NIGHT") {
    state.heardNight = true;
    state.tone = "night";
    note(state, "Night on the flat. Stay in the wick-light.");
  }
  if (name === "DAWN" && state.lastPhase !== "DAWN") note(state, "Dawn salts the sky");
  state.lastPhase = name;
  if (dayNumber(state.time) >= 4 && !state.won) {
    state.won = true;
    note(state, "Third dawn. The coil holds.");
  }
}

function maybeCallEel(state, night) {
  if (night < 0.95) return;
  const stamp = Math.floor(state.time / CYCLE);
  if (state.eelStamp === stamp) return;
  state.eelStamp = stamp;
  if (state.eels.length >= 6) return;
  const born = spawnGlassEels(state, 1);
  state.eels.push(born[0]);
  note(state, "Another glass-eel crosses the crust");
}

function builtLine(kind) {
  if (kind === "hearth") return "Raised a kiln-hearth";
  if (kind === "wick") return "Set a wick-post";
  return "Raised a salt-wall";
}

function writePrompt(state) {
  const node = nearestResource(state, state.wader.x, state.wader.y, 48);
  if (node) {
    state.prompt = `E  gather ${resourceName(node.kind)}`;
    return;
  }
  const hearth = nearestHearth(state);
  if (hearth) {
    state.prompt = hearth.cook > 0 ? "Kiln firing" : "C  cook brine-cake (2 kelp)";
    return;
  }
  state.prompt = "";
}

export function note(state, text) {
  state.notes.unshift({ text, life: 2.6, max: 2.6 });
  if (state.notes.length > 3) state.notes.pop();
}

function fadeNotes(state, dt) {
  for (const item of state.notes) item.life -= dt;
  state.notes = state.notes.filter((item) => item.life > 0);
}

function puff(state, x, y, color) {
  for (let i = 0; i < 6; i++) {
    state.motes.push({
      x,
      y,
      vx: (i - 2.5) * 14,
      vy: -20 - i * 4,
      life: 0.5,
      max: 0.5,
      color,
      r: 2.5,
    });
  }
}

function spawnWind(state, dt, night) {
  state.wind = (state.wind ?? 0) - dt;
  const gap = night > 0.4 ? 0.12 : 0.28;
  if (state.wind > 0) return;
  state.wind = gap;
  state.motes.push({
    x: state.wader.x - 640 + state.rng() * 1280,
    y: state.wader.y - 360 + state.rng() * 720,
    vx: 36 + night * 40,
    vy: 8,
    life: 1.1,
    max: 1.1,
    color: night > 0.5 ? "#d5e4ff" : "#fffaf2",
    r: 1.4,
  });
  if (state.motes.length > 90) state.motes.splice(0, state.motes.length - 90);
}

function driftMotes(state, dt) {
  for (const mote of state.motes) {
    mote.life -= dt;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.vy += 8 * dt;
  }
  state.motes = state.motes.filter((mote) => mote.life > 0);
}
