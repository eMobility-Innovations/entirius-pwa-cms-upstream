import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

// The builder's `video` prop: `{ source, id }` from the library (with the video module), a Vimeo or a YouTube link;
// without the module the field offers the two providers only.
const munin = vi.hoisted(() => ({ modules: ["video"] }));
const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/stores/munin", () => ({
  useMuninStore: () => ({ isModuleEnabled: (key) => munin.modules.includes(key) }),
}));
vi.mock("@/api/video/api", () => ({ GET_Video: (...a) => api.get(...a), GET_Videos: vi.fn() }));

import VideoController from "@/configs/builder/components/VideoController/index.vue";

const SegmentedProbe = {
  name: "SegmentedControl",
  props: ["options", "modelValue"],
  emits: ["update:modelValue"],
  template: "<div />",
};
const InputProbe = {
  name: "BasicInput",
  props: ["modelValue"],
  emits: ["update:modelValue", "onFocusout", "onKeyDown"],
  template: "<input />",
};
const FieldProbe = { name: "FormField", props: ["label", "hint", "error"], template: "<div><slot /></div>" };
const PickerProbe = { name: "VideoPickerDialog", props: ["open"], emits: ["select", "close"], template: "<div />" };

const ready = (key) => ({ key, title: "Intro", status: "ready", poster_url: "/media/p.jpg", desktop_url: "/media/d.mp4" });

function mountField(value = null) {
  return mount(VideoController, {
    props: { value, label: "Video" },
    global: {
      stubs: {
        SegmentedControl: SegmentedProbe,
        BasicInput: InputProbe,
        FormField: FieldProbe,
        VideoPickerDialog: PickerProbe,
        VideoPreviewDialog: true,
        ProductThumb: true,
        IconButton: true,
        BasicButton: { template: "<button @click=\"$emit('click')\"><slot /></button>" },
      },
    },
  });
}

const sources = (wrapper) => wrapper.findComponent(SegmentedProbe).props("options").map((o) => o.value);
const lastChange = (wrapper) => wrapper.emitted("onChange")?.at(-1)?.[0];

describe("VideoController", () => {
  beforeEach(() => {
    munin.modules = ["video"];
    api.get.mockReset().mockResolvedValue({ data: ready("intro") });
  });

  it("offers the library with the video module and stores the picked key", async () => {
    const wrapper = mountField();
    expect(sources(wrapper)).toEqual(["library", "vimeo", "youtube"]);
    expect(wrapper.findComponent(SegmentedProbe).props("modelValue")).toBe("library");

    await wrapper.find("[data-testid='video-controller-choose']").trigger("click");
    expect(wrapper.findComponent(PickerProbe).props("open")).toBe(true);
    wrapper.findComponent(PickerProbe).vm.$emit("select", ready("intro"));
    expect(lastChange(wrapper)).toEqual({ source: "library", id: "intro" });
  });

  it("offers only Vimeo and YouTube without the module and calls no video API", () => {
    munin.modules = [];
    const wrapper = mountField();
    expect(sources(wrapper)).toEqual(["vimeo", "youtube"]);
    expect(wrapper.find("[data-testid='video-controller-choose']").exists()).toBe(false);
    expect(api.get).not.toHaveBeenCalled();
  });

  it("keeps a stored library value visible without the module", () => {
    munin.modules = [];
    const wrapper = mountField({ source: "library", id: "intro" });
    expect(sources(wrapper)).toContain("library");
    expect(wrapper.text()).toContain("videos.module_off");
    expect(wrapper.find("[data-testid='video-controller-clear']").exists()).toBe(false);
  });

  it("saves the id of a pasted Vimeo link", async () => {
    munin.modules = [];
    const wrapper = mountField();
    wrapper.findComponent(InputProbe).vm.$emit("onFocusout", "https://vimeo.com/123456789");
    await flushPromises();
    expect(lastChange(wrapper)).toEqual({ source: "vimeo", id: "123456789" });
  });

  it("refuses a link of the other provider and keeps the value", async () => {
    const wrapper = mountField({ source: "youtube", id: "aBcDeFgHi_1" });
    wrapper.findComponent(InputProbe).vm.$emit("onFocusout", "https://vimeo.com/123456789");
    await flushPromises();
    expect(wrapper.emitted("onChange")).toBeUndefined();
    expect(wrapper.findAllComponents(FieldProbe).at(-1).props("error")).toContain("YouTube");
  });

  it("starts a new source empty", async () => {
    const wrapper = mountField({ source: "youtube", id: "aBcDeFgHi_1" });
    wrapper.findComponent(SegmentedProbe).vm.$emit("update:modelValue", "vimeo");
    await flushPromises();
    expect(lastChange(wrapper)).toBeNull();
  });

  it("shows the poster and status of a stored library video", async () => {
    api.get.mockResolvedValue({ data: { ...ready("intro"), status: "processing", desktop_url: null } });
    const wrapper = mountField({ source: "library", id: "intro" });
    await flushPromises();
    expect(api.get).toHaveBeenCalledWith("intro");
    expect(wrapper.text()).toContain("videos.not_ready");
  });

  it("says when a stored key is not in the library", async () => {
    api.get.mockRejectedValue(Object.assign({ detail: "Not found" }, { httpStatus: 404 }));
    const wrapper = mountField({ source: "library", id: "gone" });
    await flushPromises();
    expect(wrapper.text()).toContain("videos.missing");
  });
});
