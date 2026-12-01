// Paints the salt flat, the wader, the glass-eels, and the survival HUD.

import { PALETTE, TILE, VIEW_H, VIEW_W, dayNumber, nightAmount, phaseName } from "./config.js";
import { BRINE, RIDGE } from "./config.js";
import { cameraOf } from "./sim.js";
import { canRaise, targetTile, tileFromAim } from "./craft.js";
import { RECIPES } from "./config.js";
import { tileAt } from "./world.js";

let veil = null;

export function paintSaltcoil(ctx, state) {
  const cam = cameraOf(state);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  paintCrust(ctx, state, cam);
  paintNodes(ctx, state, cam);
  paintBuildings(ctx, state, cam);
  paintGlassEels(ctx, state, cam);
  paintWader(ctx, state, cam);
  paintMotes(ctx, state, cam);
  paintWarmLight(ctx, state, cam);
  paintNightVeil(ctx, state, cam);
  paintCelestial(ctx, state);
  paintHealthHunger(ctx, state);
  paintInventory(ctx, state);
  paintNotes(ctx, state);
  if (state.title) paintTitle(ctx);
  if (state.wader.dead) paintDefeat(ctx);
  else if (state.won && !state.posed) paintVictory(ctx);
}

function paintCrust(ctx, state, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const x1 = Math.min(63, Math.floor((cam.x + VIEW_W) / TILE) + 1);
  const y1 = Math.min(63, Math.floor((cam.y + VIEW_H) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = tileAt(state.tiles, tx, ty);
      const x = tx * TILE - cam.x;
      const y = ty * TILE - cam.y;
      if (tile === RIDGE) paintRidge(ctx, x, y, tx, ty);
      else if (tile === BRINE) paintBrine(ctx, x, y, tx, ty, state.anim);
      else paintSalt(ctx, x, y, tx, ty);
    }
  }
  const night = nightAmount(state.time);
  if (night > 0.02) {
    ctx.fillStyle = `rgba(18, 34, 72, ${0.28 * night})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function paintSalt(ctx, x, y, tx, ty) {
  const n = (tx * 17 + ty * 9) % 18;
  ctx.fillStyle = n > 9 ? PALETTE.crust : PALETTE.crustDeep;
  ctx.fillRect(x, y, TILE + 1, TILE + 1);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  if ((tx * 13 + ty * 7) % 4 === 0) {
    ctx.strokeStyle = PALETTE.crack;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 8);
    ctx.lineTo(x + 16, y + 18);
    ctx.lineTo(x + 28, y + 14);
    ctx.stroke();
  }
}

function paintBrine(ctx, x, y, tx, ty, anim) {
  ctx.fillStyle = "#d7efe8";
  ctx.fillRect(x, y, TILE + 1, TILE + 1);
  ctx.fillStyle = "#7ecfc4";
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + TILE / 2, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9fff8";
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  const ripple = 5 + Math.sin(anim * 3 + tx + ty) * 1.5;
  ctx.ellipse(x + 13, y + 12, ripple, ripple * 0.4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function paintRidge(ctx, x, y, tx, ty) {
  ctx.fillStyle = "#efe2d2";
  ctx.fillRect(x, y, TILE + 1, TILE + 1);
  ctx.fillStyle = PALETTE.ridge;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + TILE - 4);
  ctx.lineTo(x + 12, y + 8 + (ty % 3));
  ctx.lineTo(x + 22, y + 4);
  ctx.lineTo(x + TILE - 4, y + TILE - 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.ridgeShade;
  ctx.fillRect(x + 14, y + 16, 6, 10);
}

function paintNodes(ctx, state, cam) {
  for (const node of state.nodes) {
    const x = (node.tx + 0.5) * TILE - cam.x;
    const y = (node.ty + 0.5) * TILE - cam.y;
    if (x < -30 || y < -30 || x > VIEW_W + 30 || y > VIEW_H + 30) continue;
    if (node.kind === "kelp") paintKelp(ctx, x, y, node, state.anim);
    else if (node.kind === "salt") paintSaltHeap(ctx, x, y, node);
    else paintGrit(ctx, x, y, node, state.anim);
  }
}

function paintKelp(ctx, x, y, node, anim) {
  const fronds = node.charges > 0 ? 4 : 1;
  for (let i = 0; i < fronds; i++) {
    const sway = Math.sin(anim * 2 + i) * 4;
    ctx.strokeStyle = i % 2 ? PALETTE.kelp : PALETTE.kelpDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.quadraticCurveTo(x + sway + i * 3 - 4, y - 6, x + sway + (i - 1.5) * 7, y - 16);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.kelpDark;
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintSaltHeap(ctx, x, y, node) {
  const lumps = node.charges > 0 ? 3 : 1;
  ctx.fillStyle = PALETTE.salt;
  for (let i = 0; i < lumps; i++) {
    ctx.fillRect(x - 8 + i * 6, y - 2 + (i % 2) * 3, 7, 6);
  }
  ctx.strokeStyle = PALETTE.wallLine;
  ctx.strokeRect(x - 8, y + 2, 8, 6);
}

function paintGrit(ctx, x, y, node, anim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(anim * 0.4);
  ctx.fillStyle = PALETTE.grit;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 8);
  ctx.lineTo(-7, 1);
  ctx.fill();
  if (node.charges > 0) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1, -4, 2, 2);
  }
  ctx.restore();
}

function paintBuildings(ctx, state, cam) {
  const labels = [];
  for (const building of state.buildings) {
    const x = (building.tx + 0.5) * TILE - cam.x;
    const y = (building.ty + 0.5) * TILE - cam.y;
    if (building.kind === "wall") paintSaltWall(ctx, x, y, building);
    else if (building.kind === "hearth") paintKilnHearth(ctx, x, y, building, state.anim);
    else paintWickPost(ctx, x, y, building, state.anim);
    if (Math.hypot(x - VIEW_W / 2, y - VIEW_H / 2) > 250) continue;
    if (labels.some((label) => Math.hypot(label.x - x, label.y - y) < 40)) continue;
    labels.push({ x, y });
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "12px Liberation Sans, sans-serif";
    ctx.textAlign = "center";
    const label = building.kind === "wall" ? "salt-wall" : building.kind === "hearth" ? "kiln-hearth" : "wick-post";
    ctx.fillText(label, x, y + 26);
  }
  if (!state.posed && !state.title && !state.wader.dead) paintGhost(ctx, state, cam);
}

function paintSaltWall(ctx, x, y, building) {
  ctx.fillStyle = "rgba(80, 60, 40, 0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const cracked = building.hp < building.max * 0.5;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = PALETTE.wall;
      ctx.fillRect(x - 12 + col * 12 + (row % 2) * 4, y - 12 + row * 7, 11, 6);
      ctx.strokeStyle = PALETTE.wallLine;
      ctx.strokeRect(x - 12 + col * 12 + (row % 2) * 4, y - 12 + row * 7, 11, 6);
    }
  }
  if (cracked) {
    ctx.strokeStyle = "#6d5344";
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 8);
    ctx.lineTo(x + 2, y + 6);
    ctx.stroke();
  }
}

function paintKilnHearth(ctx, x, y, building, anim) {
  ctx.fillStyle = "#6a4634";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wall;
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const hot = building.cook > 0;
  ctx.fillStyle = hot ? PALETTE.hearth : "#7a3424";
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hot ? "#ffd27a" : "#e38a55";
  const flick = hot ? Math.sin(anim * 14) * 2 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 2);
  ctx.quadraticCurveTo(x, y - 10 - flick, x + 4, y + 2);
  ctx.fill();
}

function paintWickPost(ctx, x, y, building, anim) {
  ctx.fillStyle = "rgba(70, 50, 30, 0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c4632";
  ctx.fillRect(x - 3, y - 14, 6, 30);
  ctx.fillStyle = "#e7d3ae";
  ctx.fillRect(x - 6, y - 16, 12, 5);
  const flick = Math.sin(anim * 11 + building.tx) * 2;
  ctx.fillStyle = PALETTE.wick;
  ctx.beginPath();
  ctx.moveTo(x, y - 36 - flick);
  ctx.lineTo(x + 8, y - 14);
  ctx.lineTo(x - 8, y - 14);
  ctx.fill();
  ctx.fillStyle = "#fff6df";
  ctx.beginPath();
  ctx.arc(x, y - 20, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function paintGhost(ctx, state, cam) {
  const tile = state.pointer
    ? tileFromAim(state.wader, state.pointer.x, state.pointer.y, cam, true)
    : targetTile(state.wader);
  const reason = canRaise(state, tile.tx, tile.ty);
  const cost = RECIPES[state.wader.build];
  const pack = state.wader.inv;
  let poor = false;
  for (const key of Object.keys(cost)) {
    if (key === "label") continue;
    if ((pack[key] ?? 0) < cost[key]) poor = true;
  }
  const x = (tile.tx + 0.5) * TILE - cam.x;
  const y = (tile.ty + 0.5) * TILE - cam.y;
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = reason || poor ? "#a12424" : "#2f8f62";
  ctx.fillRect(x - TILE / 2, y - TILE / 2, TILE, TILE);
  ctx.globalAlpha = 1;
}

export function paintGlassEel(ctx, eel, cam, anim) {
  const ang = Math.atan2(eel.hy, eel.hx);
  const rear = eel.windup > 0.15 ? 8 : 0;
  for (let i = 7; i >= 0; i--) {
    const along = -i * 14 - rear * (i === 0 ? 0 : 0.3);
    const side = Math.sin(anim * 4 + i * 0.85) * (8 + i);
    const x = eel.x + Math.cos(ang) * along + Math.cos(ang + Math.PI / 2) * side - cam.x;
    const y = eel.y + Math.sin(ang) * along + Math.sin(ang + Math.PI / 2) * side - cam.y;
    const radius = i === 0 ? 13 : 9 - i * 0.35;
    ctx.fillStyle = PALETTE.eelLine;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eel.stun > 0 ? "#ffffff" : i % 2 ? PALETTE.eel : PALETTE.eelDeep;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (i === 0) {
      ctx.fillStyle = PALETTE.eye;
      const fx = Math.cos(ang);
      const fy = Math.sin(ang);
      ctx.beginPath();
      ctx.arc(x + fx * 4 - fy * 3, y + fy * 4 + fx * 3, 2, 0, Math.PI * 2);
      ctx.arc(x + fx * 4 + fy * 3, y + fy * 4 - fx * 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintGlassEels(ctx, state, cam) {
  for (const eel of state.eels) paintGlassEel(ctx, eel, cam, state.anim);
}

export function paintWader(ctx, state, cam) {
  const wader = state.wader;
  const x = wader.x - cam.x;
  const y = wader.y - cam.y;
  const bob = Math.sin(wader.walk) * 1.5;
  ctx.fillStyle = "rgba(60, 40, 20, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const aim = wader.aim;
  const hx = Math.cos(aim);
  const hy = Math.sin(aim);
  ctx.strokeStyle = PALETTE.staff;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + hx * 8, y + bob + hy * 8);
  ctx.lineTo(x + hx * 34, y + bob + hy * 34);
  ctx.stroke();
  ctx.strokeStyle = "#f0c08a";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + hx * (26 + i * 4), y + bob + hy * (26 + i * 4), 3.5 + i, aim, aim + Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = wader.hurt > 0 ? "#8d2430" : PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 20 + bob);
  ctx.quadraticCurveTo(x + 20, y + bob, x + 13, y + 20 + bob);
  ctx.quadraticCurveTo(x, y + 12 + bob, x - 13, y + 20 + bob);
  ctx.quadraticCurveTo(x - 20, y + bob, x, y - 20 + bob);
  ctx.fill();
  ctx.fillStyle = PALETTE.cloakHem;
  ctx.fillRect(x - 10, y + 15 + bob, 20, 3);
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(x, y - 10 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b2433";
  ctx.fillRect(x - 4, y - 12 + bob, 8, 2);
  if (wader.inv.kelp > 0) {
    ctx.strokeStyle = PALETTE.kelp;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 2);
    ctx.quadraticCurveTo(x - 16, y - 8, x - 12, y - 16);
    ctx.stroke();
  }
  if (wader.swing > 0) {
    ctx.strokeStyle = "rgba(255, 214, 150, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34, wader.swingAim - 0.8, wader.swingAim + 0.8);
    ctx.stroke();
  }
}

function paintMotes(ctx, state, cam) {
  for (const mote of state.motes) {
    ctx.globalAlpha = Math.max(0, mote.life / mote.max);
    ctx.fillStyle = mote.color;
    ctx.fillRect(mote.x - cam.x, mote.y - cam.y, mote.r, mote.r);
  }
  ctx.globalAlpha = 1;
}

function paintWarmLight(ctx, state, cam) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const building of state.buildings) {
    if (building.hp <= 0) continue;
    if (building.kind !== "wick" && !(building.kind === "hearth" && building.cook > 0)) continue;
    const x = (building.tx + 0.5) * TILE - cam.x;
    const y = (building.ty + 0.5) * TILE - cam.y;
    const radius = building.kind === "wick" ? 110 : 48;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, radius);
    glow.addColorStop(0, building.kind === "wick" ? "rgba(255, 196, 110, 0.4)" : "rgba(255, 170, 80, 0.28)");
    glow.addColorStop(1, "rgba(255, 160, 60, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function paintNightVeil(ctx, state, cam) {
  const darkness = nightAmount(state.time);
  if (darkness < 0.04) return;
  if (!veil) {
    veil = document.createElement("canvas");
    veil.width = VIEW_W;
    veil.height = VIEW_H;
  }
  const veilCtx = veil.getContext("2d");
  veilCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  veilCtx.globalCompositeOperation = "source-over";
  veilCtx.fillStyle = `rgba(5, 8, 22, ${0.86 * darkness})`;
  veilCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  veilCtx.globalCompositeOperation = "destination-out";
  const lights = [];
  lights.push({ x: state.wader.x - cam.x, y: state.wader.y - cam.y, r: 78, a: 0.72 });
  for (const building of state.buildings) {
    if (building.hp <= 0) continue;
    if (building.kind === "wick") {
      lights.push({
        x: (building.tx + 0.5) * TILE - cam.x,
        y: (building.ty + 0.5) * TILE - cam.y,
        r: 176,
        a: 1,
      });
    } else if (building.kind === "hearth" && building.cook > 0) {
      lights.push({
        x: (building.tx + 0.5) * TILE - cam.x,
        y: (building.ty + 0.5) * TILE - cam.y,
        r: 100,
        a: 0.85,
      });
    }
  }
  for (const light of lights) {
    const grad = veilCtx.createRadialGradient(light.x, light.y, light.r * 0.15, light.x, light.y, light.r);
    grad.addColorStop(0, `rgba(0,0,0,${light.a})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    veilCtx.fillStyle = grad;
    veilCtx.beginPath();
    veilCtx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    veilCtx.fill();
  }
  veilCtx.globalCompositeOperation = "source-over";
  ctx.drawImage(veil, 0, 0);
}

function paintCelestial(ctx, state) {
  const name = phaseName(state.time);
  const x = 1188;
  const y = 78;
  ctx.fillStyle = "rgba(28, 18, 12, 0.72)";
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
  if (name === "NIGHT") {
    ctx.fillStyle = "#d7e4f5";
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(28, 18, 12, 0.72)";
    ctx.beginPath();
    ctx.arc(x + 7, y - 2, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = name === "DUSK" ? "#e07a3d" : "#ffd36a";
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = name === "DUSK" ? "#e07a3d" : "#ffd36a";
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * 18, y + Math.sin(angle) * 18);
      ctx.lineTo(x + Math.cos(angle) * 26, y + Math.sin(angle) * 26);
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "700 14px Liberation Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, x, y + 36);
}

export function paintHealthHunger(ctx, state) {
  const wader = state.wader;
  roundPanel(ctx, 14, 14, 312, 168);
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "left";
  ctx.font = "700 18px Liberation Sans, sans-serif";
  ctx.fillText("SALTCOIL", 28, 40);
  ctx.font = "700 22px Liberation Sans, sans-serif";
  ctx.fillText(`${phaseName(state.time)}  ${dayNumber(state.time)}`, 168, 40);
  meter(ctx, 28, 64, "HEALTH", wader.health, PALETTE.health);
  meter(ctx, 28, 112, "HUNGER", wader.hunger, PALETTE.hunger);
}

function meter(ctx, x, y, label, value, color) {
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "700 20px Liberation Sans, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y);
  ctx.fillStyle = "#2a211c";
  ctx.fillRect(x + 108, y - 16, 160, 18);
  ctx.fillStyle = color;
  ctx.fillRect(x + 110, y - 14, Math.max(0, Math.min(100, value)) / 100 * 156, 14);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "700 16px Liberation Sans, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(Math.ceil(value)), x + 268, y);
  ctx.textAlign = "left";
}

export function paintInventory(ctx, state) {
  const pack = state.wader.inv;
  const slots = [
    ["KELP", pack.kelp, "#1e8f62"],
    ["SALT", pack.salt, "#fffaf3"],
    ["GRIT", pack.grit, "#9fd8d2"],
    ["FIBER", pack.fiber, "#e6d2a8"],
    ["CAKE", pack.cake, "#e07a3d"],
  ];
  const width = 560;
  const left = (VIEW_W - width) / 2;
  const top = VIEW_H - 132;
  roundPanel(ctx, left, top, width, 118);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "700 16px Liberation Sans, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("INVENTORY", left + 16, top + 24);
  slots.forEach((slot, index) => {
    const x = left + 16 + index * 78;
    const y = top + 36;
    ctx.fillStyle = "#2a211c";
    ctx.fillRect(x, y, 68, 48);
    ctx.fillStyle = slot[2];
    ctx.fillRect(x + 8, y + 8, 16, 16);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = "700 12px Liberation Sans, sans-serif";
    ctx.fillText(slot[0], x + 28, y + 20);
    ctx.font = "700 20px Liberation Sans, sans-serif";
    ctx.fillText(String(slot[1]), x + 28, y + 40);
  });
  const builds = [
    ["1", "wall", "WALL"],
    ["2", "hearth", "HEARTH"],
    ["3", "wick", "WICK"],
  ];
  builds.forEach((item, index) => {
    const x = left + 410;
    const y = top + 16 + index * 32;
    const on = state.wader.build === item[1];
    ctx.fillStyle = on ? "#f0a202" : "#2a211c";
    ctx.fillRect(x, y, 132, 26);
    ctx.fillStyle = on ? PALETTE.ink : PALETTE.paper;
    ctx.font = "700 13px Liberation Sans, sans-serif";
    ctx.fillText(`${item[0]}  ${item[2]}`, x + 8, y + 18);
  });
  if (state.prompt) {
    ctx.font = "700 16px Liberation Sans, sans-serif";
    ctx.textAlign = "center";
    const width = ctx.measureText(state.prompt).width + 28;
    ctx.fillStyle = "rgba(28, 18, 12, 0.92)";
    ctx.fillRect(VIEW_W / 2 - width / 2, top - 32, width, 24);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(state.prompt, VIEW_W / 2, top - 14);
    ctx.textAlign = "left";
  }
}

function paintNotes(ctx, state) {
  ctx.textAlign = "center";
  state.notes.forEach((item, index) => {
    ctx.globalAlpha = Math.min(1, item.life);
    ctx.fillStyle = "rgba(20, 12, 8, 0.72)";
    const width = Math.min(520, 18 + item.text.length * 9);
    ctx.fillRect(VIEW_W / 2 - width / 2, 196 + index * 28, width, 24);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = "700 15px Liberation Sans, sans-serif";
    ctx.fillText(item.text, VIEW_W / 2, 214 + index * 28);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function paintTitle(ctx) {
  ctx.fillStyle = "rgba(12, 8, 6, 0.55)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundPanel(ctx, 300, 150, 680, 400);
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.font = "700 64px Liberation Sans, sans-serif";
  ctx.fillText("SALTCOIL", VIEW_W / 2, 240);
  ctx.font = "20px Liberation Sans, sans-serif";
  ctx.fillText("Walk a salt flat. Eat, build, and outlast the glass-eels.", VIEW_W / 2, 286);
  const lines = [
    "WASD move     mouse aim     click or Space strike",
    "E gather      F eat         G spin kelp into wick-fiber",
    "1 2 3 choose a build        B or right-click places it",
    "C cook two kelp at a kiln-hearth into a brine-cake",
    "Walls slow the eels. Wick-posts hold the night back.",
  ];
  lines.forEach((line, index) => ctx.fillText(line, VIEW_W / 2, 340 + index * 32));
  ctx.font = "700 18px Liberation Sans, sans-serif";
  ctx.fillText("press any key", VIEW_W / 2, 510);
  ctx.textAlign = "left";
}

function paintDefeat(ctx) {
  ctx.fillStyle = "rgba(12, 8, 6, 0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.font = "700 36px Liberation Sans, sans-serif";
  ctx.fillText("The salt took the wader", VIEW_W / 2, 340);
  ctx.font = "18px Liberation Sans, sans-serif";
  ctx.fillText("R  walk the same flat again     N  a new flat", VIEW_W / 2, 384);
  ctx.textAlign = "left";
}

function paintVictory(ctx) {
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.font = "700 18px Liberation Sans, sans-serif";
  ctx.fillText("The coil holds — the flat is still yours", VIEW_W / 2, 188);
  ctx.textAlign = "left";
}

function roundPanel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(28, 18, 12, 0.94)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(246, 239, 228, 0.7)";
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
