// Reads the CMS photo into pixels. Cross-origin load: the media server must
// send CORS headers, otherwise the browser refuses to read the canvas.
export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_LOAD"));
    img.src = url;
  });
}

// Draws the photo into a size x size canvas with the fit the trace is drawn with
// (<image preserveAspectRatio="xMidYMid slice">), so pixel coordinates are
// artboard coordinates.
export function drawCover(img, size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  return ctx.getImageData(0, 0, size, size);
}
