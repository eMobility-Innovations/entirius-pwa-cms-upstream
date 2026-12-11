// Product mask (1 = product, 0 = background) for a photo on a uniform backdrop.
//
// Backdrop-like pixels (close to the border colour, or transparent) are only
// candidates: a candidate region is background when it touches the image
// border or is large enough to be a real gap (e.g. between sleeve and body).
// Small enclosed regions are highlights on the product and stay product.

// Minimum enclosed backdrop region cut out as a hole, as a share of the image.
const MIN_HOLE_RATIO = 0.003;

export function productMask(image, tolerance) {
  const like = backdropLike(image, borderColor(image), tolerance);
  const mask = new Uint8Array(like.length).fill(1);
  const visited = new Uint8Array(like.length);
  const minHole = like.length * MIN_HOLE_RATIO;
  for (let i = 0; i < like.length; i++) {
    if (!like[i] || visited[i]) continue;
    const region = floodRegion(like, visited, i, image.width);
    if (region.length < minHole && !touchesBorder(region, image)) continue;
    region.forEach((j) => (mask[j] = 0));
  }
  return mask;
}

// Median colour of the border pixels: the backdrop.
function borderColor({ data, width, height }) {
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, (y + 1) * width - 1);
  return [0, 1, 2].map((c) => median(border.map((i) => data[i * 4 + c])));
}

function median(values) {
  const sorted = values.sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

function backdropLike({ data }, bg, tolerance) {
  const like = new Uint8Array(data.length / 4);
  const maxDist = tolerance * tolerance;
  for (let i = 0; i < like.length; i++) {
    const o = i * 4;
    const dr = data[o] - bg[0];
    const dg = data[o + 1] - bg[1];
    const db = data[o + 2] - bg[2];
    const transparent = data[o + 3] < 128;
    like[i] = transparent || dr * dr + dg * dg + db * db <= maxDist ? 1 : 0;
  }
  return like;
}

// 4-connected flood fill over unvisited candidates; returns pixel indices.
function floodRegion(like, visited, start, width) {
  const stack = [start];
  const region = [];
  visited[start] = 1;
  while (stack.length) {
    const i = stack.pop();
    region.push(i);
    forEachNeighbour(i, width, like.length, (j) => {
      if (!like[j] || visited[j]) return;
      visited[j] = 1;
      stack.push(j);
    });
  }
  return region;
}

function forEachNeighbour(i, width, length, fn) {
  const x = i % width;
  if (x > 0) fn(i - 1);
  if (x < width - 1) fn(i + 1);
  if (i >= width) fn(i - width);
  if (i + width < length) fn(i + width);
}

function touchesBorder(region, { width, height }) {
  return region.some((i) => {
    const x = i % width;
    const y = (i - x) / width;
    return x === 0 || y === 0 || x === width - 1 || y === height - 1;
  });
}
