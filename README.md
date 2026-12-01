# Saltcoil

[![best survival game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/AIxianyun/saltcoil/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/AIxianyun/saltcoil/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

Saltcoil is a survival game on a salt flat. You play a coil-wader. Gather brine-kelp, salt crust, and glass grit. Raise salt-walls, fire a kiln-hearth, and set wick-posts before night, when coiled glass-eels hunt across the crust.

The flat is offline. `game/index.html` is static files only: open it from any static server and it asks the network for nothing.

## Play

```bash
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

- WASD or arrow keys move. The mouse aims the coil staff.
- Click or Space strikes. E gathers. F eats. G spins two brine-kelp into wick-fiber.
- 1, 2, and 3 choose salt-wall, kiln-hearth, or wick-post. B or right-click places it.
- C, standing at a kiln-hearth, cooks two brine-kelp into a brine-cake.
- R retries the same flat after a fall. N starts a new one.

Raw kelp takes the edge off hunger. A brine-cake feeds you better and mends a wound, but it spends kelp you might have spun into wick-fiber. Walls keep eels off you until they gnaw through. Wick-light turns a glass-eel around. Hunger falls faster at night, and an empty stomach starts to spend health.

Hold the flat through the third dawn. The world is seeded, so the same link is the same flat. Add `?seed=7` to pick one. `?shot=day`, `?shot=night`, `?shot=gather`, and `?shot=threat` stage the views used for the screenshots.

## Hand in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
