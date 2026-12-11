// Traces the product silhouette from a photo on a uniform backdrop. The result is saved next to the photo and drawn by
// the storefront on a size x size artboard, so the coordinates are artboard coordinates.
import { loadImage, drawCover } from "./load-pixels";
import { productMask } from "./product-mask";
import { traceContours } from "./contours";
import { polygonArea, smoothLoop, toPath, verticalBounds } from "./path";

export const DEFAULT_TRACE_SIZE = 800;
export const DEFAULT_TOLERANCE = 32;

// Loops smaller than this (artboard px²) are dust or JPEG noise.
const MIN_LOOP_AREA = 300;

export async function traceImage(url, { tolerance = DEFAULT_TOLERANCE, size = DEFAULT_TRACE_SIZE } = {}) {
  const image = drawCover(await loadImage(url), size);
  return traceMask(productMask(image, tolerance), { tolerance, size });
}

export function traceMask(mask, { tolerance = DEFAULT_TOLERANCE, size = DEFAULT_TRACE_SIZE } = {}) {
  const loops = traceContours(mask, size)
    .filter((loop) => polygonArea(loop) >= MIN_LOOP_AREA)
    .map(smoothLoop);
  if (!loops.length) throw new Error("EMPTY");
  return {
    size,
    tolerance,
    silhouette: toPath(loops),
    ...verticalBounds(loops),
  };
}
