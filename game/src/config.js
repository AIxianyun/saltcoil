// Saltcoil's numbers: the salt grid, the day clock, and what each craft costs.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 36;
export const MAP_W = 64;
export const MAP_H = 64;

// One full sun-to-sun. Dawn of a new day lands when the clock wraps.
export const CYCLE = 96;

export const CRUST = 0;
export const BRINE = 1;
export const RIDGE = 2;

export const PALETTE = {
  crust: "#f4e7d6",
  crustDeep: "#e3cdb4",
  crack: "#c9b39a",
  brine: "#146e78",
  brineDeep: "#0c3e48",
  brineHi: "#d8fff6",
  ridge: "#d7ebe7",
  ridgeShade: "#7f9ea8",
  kelp: "#1e8f62",
  kelpDark: "#0c4634",
  salt: "#fffaf3",
  grit: "#b7ebe4",
  cloak: "#243044",
  cloakHem: "#f6f1e6",
  skin: "#e6b089",
  staff: "#c56b32",
  eel: "#e7fffb",
  eelDeep: "#7ed0c8",
  eelLine: "#0f4f4c",
  eye: "#ffb03a",
  wall: "#f7f3ea",
  wallLine: "#8a7360",
  hearth: "#c44822",
  wick: "#ffe1a3",
  ink: "#24170f",
  paper: "#f6efe4",
  health: "#e23b3b",
  hunger: "#f0a202",
  night: "#070b18",
};

// Gathering spends the flat. Building spends the pack. Cooking spends kelp to save the night.
export const RECIPES = {
  wall: { salt: 3, label: "Salt-wall" },
  hearth: { salt: 4, grit: 2, label: "Kiln-hearth" },
  wick: { fiber: 1, grit: 1, label: "Wick-post" },
};

export const EAT = {
  kelp: { hunger: 22, health: 0 },
  cake: { hunger: 48, health: 12 },
};

export function clockPhase(time) {
  const span = CYCLE;
  const wrapped = ((time % span) + span) % span;
  return wrapped / span;
}

export function dayNumber(time) {
  return Math.floor(Math.max(0, time) / CYCLE) + 1;
}

export function phaseName(time) {
  const phase = clockPhase(time);
  if (phase < 0.5) return "DAY";
  if (phase < 0.58) return "DUSK";
  if (phase < 0.88) return "NIGHT";
  return "DAWN";
}

// 0 in full sun, 1 in the deep of the salt night.
export function nightAmount(time) {
  const phase = clockPhase(time);
  if (phase < 0.46) return 0;
  if (phase < 0.58) return (phase - 0.46) / 0.12;
  if (phase < 0.84) return 1;
  if (phase < 0.96) return 1 - (phase - 0.84) / 0.12;
  return 0;
}

export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
