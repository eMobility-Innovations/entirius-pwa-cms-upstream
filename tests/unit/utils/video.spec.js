import { describe, it, expect } from "vitest";
import {
  VIDEO_SOURCES,
  formatDuration,
  isConverting,
  normalizeVideoValue,
  parseExternalId,
  uploadPercent,
  videoLabel,
} from "@/utils/video";

const { LIBRARY, VIMEO, YOUTUBE } = VIDEO_SOURCES;

describe("parseExternalId", () => {
  it.each([
    ["123456789", "123456789"],
    ["https://vimeo.com/123456789", "123456789"],
    ["vimeo.com/123456789", "123456789"],
    ["https://player.vimeo.com/video/123456789?h=abc", "123456789"],
    ["https://vimeo.com/channels/staffpicks/123456789", "123456789"],
    [" 123456789 ", "123456789"],
  ])("reads a Vimeo id from %s", (input, id) => {
    expect(parseExternalId(VIMEO, input)).toBe(id);
  });

  it.each([
    ["aBcDeFgHi_1", "aBcDeFgHi_1"],
    ["https://www.youtube.com/watch?v=aBcDeFgHi_1&t=10s", "aBcDeFgHi_1"],
    ["https://youtu.be/aBcDeFgHi_1?si=x", "aBcDeFgHi_1"],
    ["https://www.youtube.com/embed/aBcDeFgHi_1", "aBcDeFgHi_1"],
    ["https://www.youtube-nocookie.com/embed/aBcDeFgHi_1", "aBcDeFgHi_1"],
    ["https://youtube.com/shorts/aBcDeFgHi_1", "aBcDeFgHi_1"],
    ["m.youtube.com/watch?v=aBcDeFgHi_1", "aBcDeFgHi_1"],
  ])("reads a YouTube id from %s", (input, id) => {
    expect(parseExternalId(YOUTUBE, input)).toBe(id);
  });

  it.each([
    [VIMEO, ""],
    [VIMEO, "not a video"],
    [VIMEO, "https://example.com/123456789"],
    [VIMEO, "https://youtu.be/aBcDeFgHi_1"],
    [VIMEO, "https://evilvimeo.com/123456789"],
    [YOUTUBE, "abc123"],
    [YOUTUBE, "https://www.youtube.com/watch?v=short"],
    [YOUTUBE, "https://www.youtube.com/channel/UCabcdefghijk"],
    [YOUTUBE, "https://vimeo.com/123456789"],
    [YOUTUBE, null],
  ])("refuses %s %s", (source, input) => {
    expect(parseExternalId(source, input)).toBeNull();
  });
});

describe("normalizeVideoValue", () => {
  it("keeps a valid value and drops extra keys", () => {
    expect(normalizeVideoValue({ source: LIBRARY, id: "intro", extra: 1 })).toEqual({ source: LIBRARY, id: "intro" });
  });

  it.each([null, "", "intro", { source: "other", id: "x" }, { source: VIMEO, id: "" }, { source: YOUTUBE }])(
    "reads %j as no video",
    (value) => {
      expect(normalizeVideoValue(value)).toBeNull();
    }
  );
});

describe("formatDuration", () => {
  it.each([
    [0, "0:00"],
    [4.2, "0:04"],
    [65, "1:05"],
    [3725, "1:02:05"],
    [null, ""],
    [undefined, ""],
  ])("formats %s as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe("isConverting and uploadPercent", () => {
  it("treats pending and processing as converting", () => {
    expect(["pending", "processing", "ready", "failed"].map(isConverting)).toEqual([true, true, false, false]);
  });

  it("rounds the progress down and caps it", () => {
    expect(uploadPercent({ loaded: 1, total: 3 })).toBe(33);
    expect(uploadPercent({ loaded: 5, total: 4 })).toBe(100);
    expect(uploadPercent({ loaded: 5 })).toBe(0);
    expect(uploadPercent()).toBe(0);
  });
});

describe("videoLabel", () => {
  const translate = (key) => ({ "videos.source_library": "Library", "videos.source_vimeo": "Vimeo" })[key] ?? key;

  it("names the source and the id of a stored value", () => {
    expect(videoLabel({ source: "library", id: "intro" }, translate)).toBe("Library: intro");
    expect(videoLabel({ source: "vimeo", id: "123456789" }, translate)).toBe("Vimeo: 123456789");
  });

  it("is empty for no or a broken value", () => {
    expect(videoLabel(null, translate)).toBe("");
    expect(videoLabel({ source: "other", id: "x" }, translate)).toBe("");
  });
});
