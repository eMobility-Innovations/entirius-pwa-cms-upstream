// The video library (munin module `video`) and the builder's `video` prop. A prop value is `{ source, id }`:
// `library` + the library key, `vimeo` + the numeric Vimeo id, `youtube` + the 11-character YouTube id. The storefront
// resolves a library key through the public video API, so content never holds a file URL or a delivery host.

export const VIDEO_MODULE = "video";

export const VIDEO_SOURCES = Object.freeze({ LIBRARY: "library", VIMEO: "vimeo", YOUTUBE: "youtube" });

export const VIDEO_STATUSES = Object.freeze(["pending", "processing", "ready", "failed"]);

export const VIDEO_STATUS_TONES = Object.freeze({
  pending: "neutral",
  processing: "info",
  ready: "positive",
  failed: "negative",
});

export const isConverting = (status) => status === "pending" || status === "processing";

// The backend's limits on an upload's optional fields; the key's format is BasicInput `format="slug"`.
export const VIDEO_KEY_MAX = 100;
export const VIDEO_TITLE_MAX = 255;
const VIMEO_ID = /^\d{1,12}$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_HOSTS = ["vimeo.com"];
const YOUTUBE_HOSTS = ["youtube.com", "youtube-nocookie.com", "youtu.be"];
const YOUTUBE_PATH_PREFIXES = ["embed", "shorts", "live", "v"];

function toUrl(text) {
  try {
    return new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
}

const onHost = (url, hosts) => hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));

function vimeoIdFromUrl(url) {
  if (!onHost(url, VIMEO_HOSTS)) return null;
  return url.pathname.split("/").find((part) => VIMEO_ID.test(part)) || null;
}

function youtubeIdFromUrl(url) {
  if (!onHost(url, YOUTUBE_HOSTS)) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.hostname.endsWith("youtu.be")) return parts[0] || null;
  if (parts[0] === "watch") return url.searchParams.get("v");
  return YOUTUBE_PATH_PREFIXES.includes(parts[0]) ? parts[1] || null : null;
}

/** The provider's video id from an id or a link the editor pasted; null when it is neither. */
export function parseExternalId(source, input) {
  const text = String(input ?? "").trim();
  if (!text) return null;
  const pattern = source === VIDEO_SOURCES.VIMEO ? VIMEO_ID : YOUTUBE_ID;
  if (pattern.test(text)) return text;
  const url = toUrl(text);
  if (!url) return null;
  const id = source === VIDEO_SOURCES.VIMEO ? vimeoIdFromUrl(url) : youtubeIdFromUrl(url);
  return id && pattern.test(id) ? id : null;
}

/** A stored prop value as `{ source, id }`, or null when it holds no usable video. */
export function normalizeVideoValue(value) {
  if (!value || typeof value !== "object") return null;
  const { source, id } = value;
  if (!Object.values(VIDEO_SOURCES).includes(source) || typeof id !== "string" || !id) return null;
  return { source, id };
}

/** "Library: intro" / "Vimeo: 123456789" for a builder preview; "" for no or a broken value. */
export function videoLabel(value, translate) {
  const video = normalizeVideoValue(value);
  return video ? `${translate(`videos.source_${video.source}`)}: ${video.id}` : "";
}

/** "1:05" / "1:02:05" from seconds; "" when unknown. */
export function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(Number(seconds))) return "";
  const total = Math.round(Number(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** Whole percent of an axios upload progress event (0 while the size is unknown). */
export function uploadPercent({ loaded = 0, total = 0 } = {}) {
  if (!total) return 0;
  return Math.min(100, Math.floor((loaded / total) * 100));
}
