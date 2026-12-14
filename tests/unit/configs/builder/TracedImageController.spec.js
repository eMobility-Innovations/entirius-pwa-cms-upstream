// The traced-image field: the photo and the outline traced from it are written together.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

const traceImage = vi.hoisted(() => vi.fn());
vi.mock("@/configs/builder/components/TracedImageController/trace", async (importOriginal) => ({
  ...(await importOriginal()),
  traceImage,
}));

import { t } from "@/i18n";
import TracedImageController from "@/configs/builder/components/TracedImageController/index.vue";
import { traceMask } from "@/configs/builder/components/TracedImageController/trace";
import { clampTolerance, storedImage, traceSource } from "@/configs/builder/components/TracedImageController/traceSource";

const IMAGE = {
  uid: "img-1",
  image: "https://media.test/a.jpg",
  set: [
    { source: "https://media.test/a-1600.jpg", width: 1600 },
    { source: "https://media.test/a-400.jpg", width: 400 },
    { source: "https://media.test/a-800.jpg", width: 800 },
  ],
  _thumbSrc: "x",
  _thumbFailed: false,
};
const TRACE = { size: 800, tolerance: 32, silhouette: "M1 1Z", top: 1, bottom: 2 };

describe("trace", () => {
  it("outlines a filled square on the artboard, with its top and bottom", () => {
    const size = 100;
    const mask = new Uint8Array(size * size);
    for (let y = 20; y < 80; y++) for (let x = 30; x < 70; x++) mask[y * size + x] = 1;
    const trace = traceMask(mask, { tolerance: 40, size });
    expect(trace).toMatchObject({ size, tolerance: 40 });
    expect(trace.silhouette).toMatch(/^M[\d. ]+L[\d. ]+Z$/);
    expect(trace.top).toBeGreaterThanOrEqual(19);
    expect(trace.top).toBeLessThan(21);
    expect(trace.bottom).toBeGreaterThan(79);
    expect(trace.bottom).toBeLessThanOrEqual(81);
  });

  it("finds nothing in an empty mask", () => {
    expect(() => traceMask(new Uint8Array(100 * 100), { size: 100 })).toThrow("EMPTY");
  });

  it("traces the smallest source covering the artboard and stores the image without display keys", () => {
    expect(traceSource(IMAGE, 800)).toBe("https://media.test/a-800.jpg");
    expect(traceSource(IMAGE, 2000)).toBe("https://media.test/a-1600.jpg");
    expect(traceSource(null, 800)).toBe(null);
    expect(storedImage(IMAGE)).not.toHaveProperty("_thumbSrc");
    expect(storedImage(IMAGE).set).toHaveLength(3);
    expect(clampTolerance(500, 32)).toBe(100);
    expect(clampTolerance("x", 32)).toBe(32);
  });
});

describe("TracedImageController", () => {
  const stubs = { ImagesController: true, NumberInput: true, FormField: { template: "<div><slot /></div>" } };
  const mountWith = (props = {}) => mount(TracedImageController, { props: { config: { size: 800 }, ...props }, global: { stubs } });

  beforeEach(() => {
    traceImage.mockReset();
  });

  it("a picked photo is written to the photo field and its outline traced from it", async () => {
    traceImage.mockResolvedValue(TRACE);
    const wrapper = mountWith();
    wrapper.findComponent({ name: "ImagesController" }).vm.$emit("onChange", { desktop: IMAGE, mobile: IMAGE });
    await flushPromises();
    expect(wrapper.emitted("onImageChange")[0][0]).toEqual(storedImage(IMAGE));
    expect(wrapper.emitted("onChange")[0][0]).toBe(null);
    expect(traceImage).toHaveBeenCalledWith("https://media.test/a-800.jpg", { tolerance: 32, size: 800 });
    expect(wrapper.emitted("onChange")[1][0]).toEqual(TRACE);
  });

  it("a removed photo clears the outline", async () => {
    const wrapper = mountWith({ image: IMAGE, value: TRACE });
    wrapper.findComponent({ name: "ImagesController" }).vm.$emit("onChange", null);
    await flushPromises();
    expect(wrapper.emitted("onImageChange")[0][0]).toBe(null);
    expect(wrapper.emitted("onChange")[0][0]).toBe(null);
    expect(traceImage).not.toHaveBeenCalled();
  });

  it("recomputes with the stored tolerance and shows why a trace failed", async () => {
    traceImage.mockRejectedValue(new Error("EMPTY"));
    const wrapper = mountWith({ image: IMAGE, value: { ...TRACE, tolerance: 50 } });
    expect(wrapper.find("[data-testid='traced-image-preview']").exists()).toBe(true);
    await wrapper.vm.retrace();
    await flushPromises();
    expect(traceImage).toHaveBeenCalledWith("https://media.test/a-800.jpg", { tolerance: 50, size: 800 });
    expect(wrapper.find("[data-testid='traced-image-error']").text()).toBe(t("controllers.trace_error_empty"));
    expect(wrapper.emitted("onChange")).toBeUndefined();
  });

  it("the recompute button retraces the shown photo with the current tolerance", async () => {
    traceImage.mockResolvedValue(TRACE);
    const wrapper = mountWith({ image: IMAGE, value: { ...TRACE, tolerance: 40 } });
    await wrapper.find("[data-testid='traced-image-retrace']").trigger("click");
    await flushPromises();
    expect(traceImage).toHaveBeenCalledWith("https://media.test/a-800.jpg", { tolerance: 40, size: 800 });
    expect(wrapper.emitted("onChange")[0][0]).toEqual(TRACE);
    expect(wrapper.find("[data-testid='traced-image-error']").exists()).toBe(false);
  });

  it("a photo removed while its outline is traced drops that outline", async () => {
    let resolve;
    traceImage.mockReturnValue(new Promise((r) => (resolve = r)));
    const wrapper = mountWith({ image: IMAGE, value: TRACE });
    wrapper.vm.retrace();
    wrapper.findComponent({ name: "ImagesController" }).vm.$emit("onChange", null);
    resolve(TRACE);
    await flushPromises();
    expect(wrapper.emitted("onChange")).toEqual([[null]]);
    expect(wrapper.text()).not.toContain(t("controllers.trace_running"));
  });
});
