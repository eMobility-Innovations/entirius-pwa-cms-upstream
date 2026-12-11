// The photo a trace is computed from: the smallest source of the image set that covers the artboard, else the largest.
export function traceSource(image, size) {
  const sorted = [...(image?.set || [])].filter(({ source }) => source).sort((a, b) => a.width - b.width);
  const pick = sorted.find(({ width }) => width >= size) || sorted.at(-1);
  const source = pick?.source || image?.image || null;
  if (!source || /^https?:\/\//.test(source)) return source;
  return `${process.env.VUE_APP_API_URL || window.location.origin}${source}`;
}

// A library image as the element stores it: the gallery's own display keys (`_thumbSrc`) stay out.
export function storedImage(image) {
  if (!image) return null;
  return Object.fromEntries(Object.entries(image).filter(([key]) => !key.startsWith("_")));
}

// Tolerance of the backdrop colour, kept in the range the tracer handles.
export const TOLERANCE_RANGE = { min: 5, max: 100 };
export function clampTolerance(value, fallback) {
  const number = Number(value) || fallback;
  return Math.min(TOLERANCE_RANGE.max, Math.max(TOLERANCE_RANGE.min, number));
}
