// The coil-wader: hunger, health, and the pack on their hip.

import { EAT } from "./config.js";

export function createWader(x, y) {
  return {
    x,
    y,
    aim: 0,
    health: 100,
    hunger: 86,
    swing: 0,
    swingAim: 0,
    hurt: 0,
    walk: 0,
    inv: { kelp: 0, salt: 0, grit: 0, fiber: 0, cake: 0 },
    build: "wall",
    dead: false,
  };
}

export function drainHunger(wader, dt, night) {
  const rate = night > 0.55 ? 1.35 : 0.72;
  wader.hunger = Math.max(0, wader.hunger - rate * dt);
  if (wader.hunger <= 0) wader.health -= 5 * dt;
  if (wader.hurt > 0) wader.hurt -= dt;
  if (wader.swing > 0) wader.swing -= dt;
}

export function faceAim(wader, worldX, worldY) {
  wader.aim = Math.atan2(worldY - wader.y, worldX - wader.x);
}

export function eatFromPack(wader) {
  if (wader.inv.cake > 0 && (wader.hunger < 92 || wader.health < 100)) {
    wader.inv.cake -= 1;
    wader.hunger = Math.min(100, wader.hunger + EAT.cake.hunger);
    wader.health = Math.min(100, wader.health + EAT.cake.health);
    return "brine-cake";
  }
  if (wader.inv.kelp > 0 && wader.hunger < 98) {
    wader.inv.kelp -= 1;
    wader.hunger = Math.min(100, wader.hunger + EAT.kelp.hunger);
    return "brine-kelp";
  }
  return "";
}

export function woundWader(wader, amount, fromX, fromY) {
  wader.health -= amount;
  wader.hurt = 0.35;
  const angle = Math.atan2(wader.y - fromY, wader.x - fromX);
  wader.x += Math.cos(angle) * 10;
  wader.y += Math.sin(angle) * 10;
}
