// Marching squares over a binary mask: every boundary between product and
// background becomes a closed loop of points (outer outline and holes alike).
// A pixel's centre is (x + 0.5, y + 0.5), so points land on the pixel grid
// of the artboard. Loop orientation is arbitrary: render with evenodd.

// Segments per cell case (tl*8 + tr*4 + br*2 + bl), between edge midpoints.
const SEGMENTS = [
  [],
  [["L", "B"]],
  [["B", "R"]],
  [["L", "R"]],
  [["T", "R"]],
  [["T", "R"], ["L", "B"]],
  [["T", "B"]],
  [["T", "L"]],
  [["T", "L"]],
  [["T", "B"]],
  [["T", "L"], ["B", "R"]],
  [["T", "R"]],
  [["L", "R"]],
  [["R", "B"]],
  [["L", "B"]],
  [],
];

// Edge midpoints of the cell whose top-left corner is pixel (x, y).
const EDGES = {
  T: (x, y) => [x + 1, y + 0.5],
  R: (x, y) => [x + 1.5, y + 1],
  B: (x, y) => [x + 1, y + 1.5],
  L: (x, y) => [x + 0.5, y + 1],
};

// Points are half-integers from -0.5: doubled and shifted they pack into ints.
const KEY_STRIDE = 1 << 16;
const encode = ([x, y]) => (x * 2 + 2) * KEY_STRIDE + (y * 2 + 2);
const decode = (key) => [
  (Math.floor(key / KEY_STRIDE) - 2) / 2,
  ((key % KEY_STRIDE) - 2) / 2,
];

export function traceContours(mask, size) {
  const graph = new Map();
  for (let y = -1; y < size; y++) {
    for (let x = -1; x < size; x++) {
      SEGMENTS[cellCase(mask, size, x, y)].forEach(([a, b]) =>
        link(graph, encode(EDGES[a](x, y)), encode(EDGES[b](x, y))),
      );
    }
  }
  return chainLoops(graph);
}

function cellCase(mask, size, x, y) {
  const at = (cx, cy) =>
    cx < 0 || cy < 0 || cx >= size || cy >= size ? 0 : mask[cy * size + cx];
  return at(x, y) * 8 + at(x + 1, y) * 4 + at(x + 1, y + 1) * 2 + at(x, y + 1);
}

function link(graph, a, b) {
  if (!graph.has(a)) graph.set(a, []);
  if (!graph.has(b)) graph.set(b, []);
  graph.get(a).push(b);
  graph.get(b).push(a);
}

// Every point has exactly two neighbours, so walking never branches.
function chainLoops(graph) {
  const seen = new Set();
  const loops = [];
  graph.forEach((_, start) => {
    if (!seen.has(start)) loops.push(walkLoop(graph, start, seen));
  });
  return loops;
}

function walkLoop(graph, start, seen) {
  const loop = [];
  let prev = null;
  let cur = start;
  while (!seen.has(cur)) {
    seen.add(cur);
    loop.push(decode(cur));
    const [a, b] = graph.get(cur);
    const next = a === prev ? b : a;
    prev = cur;
    cur = next;
  }
  return loop;
}
