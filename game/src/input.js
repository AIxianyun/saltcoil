// Keyboard and mouse. Keys are edges; holding a move key keeps walking.

const held = new Set();
const edges = new Set();
let aimX = 640;
let aimY = 360;
let pointer = false;
let leftEdge = false;
let rightEdge = false;

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

export function bindSaltInput(canvas) {
  window.addEventListener("keydown", (event) => {
    if (!held.has(event.key)) edges.add(event.key);
    held.add(event.key);
    if (event.key === " " || event.key.startsWith("Arrow")) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => {
    held.delete(event.key);
  });
  window.addEventListener("blur", () => {
    held.clear();
  });
  canvas.addEventListener("mousemove", (event) => {
    const point = canvasPoint(canvas, event);
    aimX = point.x;
    aimY = point.y;
    pointer = true;
  });
  canvas.addEventListener("mousedown", (event) => {
    const point = canvasPoint(canvas, event);
    aimX = point.x;
    aimY = point.y;
    pointer = true;
    if (event.button === 0) leftEdge = true;
    if (event.button === 2) rightEdge = true;
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
}

function axis(negative, positive) {
  return (held.has(positive) ? 1 : 0) - (held.has(negative) ? 1 : 0);
}

export function takeSaltInput() {
  const build = edges.has("1") ? "wall" : edges.has("2") ? "hearth" : edges.has("3") ? "wick" : null;
  const input = {
    moveX: axis("a", "d") + axis("A", "D") + axis("ArrowLeft", "ArrowRight"),
    moveY: axis("w", "s") + axis("W", "S") + axis("ArrowUp", "ArrowDown"),
    aimX,
    aimY,
    pointer,
    gather: edges.has("e") || edges.has("E"),
    eat: edges.has("f") || edges.has("F"),
    spin: edges.has("g") || edges.has("G"),
    cook: edges.has("c") || edges.has("C"),
    place: rightEdge || edges.has("b") || edges.has("B"),
    placeButton: rightEdge,
    swing: leftEdge || edges.has(" "),
    build,
    restart: edges.has("r") || edges.has("R"),
    fresh: edges.has("n") || edges.has("N"),
    dismiss: edges.size > 0 || leftEdge,
  };
  edges.clear();
  leftEdge = false;
  rightEdge = false;
  return input;
}
