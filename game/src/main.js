// Boots Saltcoil, ticks the flat, and keeps the coil staff audible.

import { bootSaltcoil, tickSaltcoil } from "./sim.js";
import { bindSaltInput, takeSaltInput } from "./input.js";
import { paintSaltcoil } from "./draw.js";
import { readShotQuery } from "./shots.js";
import { armSaltTones, playSaltTone } from "./tone.js";

export function startSaltcoil() {
  const canvas = document.getElementById("view");
  const ctx = canvas.getContext("2d");
  const query = readShotQuery(window.location.search);
  let seed = query.seed;
  let state = bootSaltcoil(seed, query.name);
  bindSaltInput(canvas);
  let last = performance.now();
  let started = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = takeSaltInput();
    if (!started && (input.dismiss || input.swing)) {
      started = true;
      armSaltTones();
    }
    if (state.wader.dead && input.restart) {
      state = bootSaltcoil(seed, "");
      state.title = false;
    } else if (state.wader.dead && input.fresh) {
      seed += 1;
      state = bootSaltcoil(seed, "");
      state.title = false;
    } else {
      state.pointer = input.pointer ? { x: input.aimX, y: input.aimY } : null;
      tickSaltcoil(state, input, dt);
      if (state.tone) {
        playSaltTone(state.tone);
        state.tone = "";
      }
    }
    paintSaltcoil(ctx, state);
    canvas.dataset.ready = "1";
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
}

startSaltcoil();
