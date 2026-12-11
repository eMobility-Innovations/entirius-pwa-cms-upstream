import { describe, it, expect } from "vitest";
import { configOptionLabel, configSummaryItem, translatedLabel } from "@/utils/configOptionLabel";

const DICT = {
  "config_option.full_width": "Pełna szerokość",
  "config_option.margin_true": "Z marginesem",
  "config_option.section-text": "Tekst",
};
const t = (key) => DICT[key] ?? key;

describe("configOptionLabel", () => {
  it("names a value that only means something with its prop (margin true / false)", () => {
    expect(configOptionLabel(t, "true", "margin")).toBe("Z marginesem");
  });

  it("falls back to the value alone, with or without a prop", () => {
    expect(configOptionLabel(t, "full_width", "width")).toBe("Pełna szerokość");
    expect(configOptionLabel(t, "section-text")).toBe("Tekst");
  });

  it("is empty for an untranslated value: the caller keeps the config's own label", () => {
    expect(configOptionLabel(t, "3", "dye")).toBe("");
  });
});

describe("configSummaryItem", () => {
  it("drops the prop's name when the option already says it", () => {
    expect(configSummaryItem("Szerokość", "Szerokość treści")).toBe("Szerokość treści");
    expect(configSummaryItem("Szerokość", "Pełna szerokość")).toBe("Pełna szerokość");
    expect(configSummaryItem("Margines", "Z marginesem")).toBe("Z marginesem");
    expect(configSummaryItem("Width", "Full width")).toBe("Full width");
  });

  it("keeps the prop's name for an option that needs it", () => {
    expect(configSummaryItem("Wyrównanie kafelka", "Lewo")).toBe("Wyrównanie kafelka: Lewo");
    expect(configSummaryItem(undefined, "Lewo")).toBe("Lewo");
  });
});

describe("translatedLabel", () => {
  it("prefers the locale entry", () => {
    expect(translatedLabel(t, "config_option.full_width", "Width")).toBe("Pełna szerokość");
  });

  it("falls back to the client config label, then to the key", () => {
    expect(translatedLabel(t, "prop.custom_field", "Custom field")).toBe("Custom field");
    expect(translatedLabel(t, "prop.custom_field")).toBe("prop.custom_field");
  });
});
