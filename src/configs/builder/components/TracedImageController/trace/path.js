// Turns raw marching-squares loops (1px staircase) into a compact SVG path.

// Max deviation (artboard px) allowed when dropping points.
const SIMPLIFY_EPSILON = 0.8;

export function polygonArea(points) {
  let sum = 0;
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  });
  return Math.abs(sum) / 2;
}

// Two Chaikin passes round off the staircase, then Douglas-Peucker thins it.
export function smoothLoop(points) {
  const smooth = chaikin(chaikin(points));
  return simplify([...smooth, smooth[0]], SIMPLIFY_EPSILON).slice(0, -1);
}

export function toPath(loops) {
  const fmt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return loops
    .map((loop) => `M${fmt(loop[0])}L${loop.slice(1).map(fmt).join(" ")}Z`)
    .join("");
}

export function verticalBounds(loops) {
  const ys = loops.flat().map(([, y]) => y);
  const round = (v) => Math.round(v * 100) / 100;
  return { top: round(Math.min(...ys)), bottom: round(Math.max(...ys)) };
}

function chaikin(points) {
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    return [lerp(p, q, 0.25), lerp(p, q, 0.75)];
  });
}

const lerp = ([x1, y1], [x2, y2], t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];

function simplify(points, epsilon) {
  if (points.length < 3) return points;
  const first = points[0];
  const last = points[points.length - 1];
  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const dist = segmentDistance(points[i], first, last);
    if (dist > maxDist) [maxDist, index] = [dist, i];
  }
  if (maxDist <= epsilon) return [first, last];
  const left = simplify(points.slice(0, index + 1), epsilon);
  return left.slice(0, -1).concat(simplify(points.slice(index), epsilon));
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (!lengthSq) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
