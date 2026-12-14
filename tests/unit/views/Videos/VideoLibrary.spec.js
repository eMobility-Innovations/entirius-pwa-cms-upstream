import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import DataTable from "@/boots/DataTable/index.vue";

// The video library: search and status go to the API, a converting video is polled until it is ready, upload and
// replace open the upload dialog, preview only for a video with a published file.
const api = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("@/api/video/api", () => ({ GET_Videos: (...a) => api.list(...a) }));
vi.mock("@/stores/notify", () => ({ useNotifyStore: () => ({ spawnNotification: vi.fn() }) }));

import VideoLibrary from "@/views/Videos/VideoLibrary.vue";

const video = (key, status = "ready") => ({
  key,
  title: key,
  status,
  error: "",
  width: 1920,
  height: 1080,
  duration_seconds: 4,
  modified_at: "2026-12-11T10:00:00Z",
  poster_url: status === "ready" ? `/media/video/${key}/v1/poster.jpg` : null,
  desktop_url: status === "ready" ? `/media/video/${key}/v1/desktop.mp4` : null,
  mobile_url: null,
});
const page = (...rows) => ({ data: { count: rows.length, results: rows } });

const SelectProbe = { name: "BasicSelect", props: ["options", "modelValue"], emits: ["update:modelValue"], template: "<div />" };
const ActionBarProbe = { name: "ActionBar", props: ["actions"], template: "<div />" };
const UploadProbe = { name: "VideoUploadDialog", props: ["open", "videoKey"], emits: ["uploaded", "close"], template: "<div />" };

function mountLibrary() {
  return mount(VideoLibrary, {
    global: {
      components: { DataTable },
      stubs: {
        BasicSelect: SelectProbe,
        ActionBar: ActionBarProbe,
        PageHeader: { template: "<div><slot name='actions' /></div>" },
        BasicButton: { template: "<button @click=\"$emit('click')\"><slot /></button>" },
        VideoUploadDialog: UploadProbe,
        VideoPreviewDialog: true,
        ProductThumb: true,
        Pagination: true,
      },
    },
  });
}

describe("VideoLibrary", () => {
  beforeEach(() => {
    api.list.mockReset().mockResolvedValue(page(video("intro")));
  });
  afterEach(() => vi.useRealTimers());

  it("loads the first page and filters by status", async () => {
    const wrapper = mountLibrary();
    await flushPromises();
    expect(api.list).toHaveBeenLastCalledWith({ page: 1, page_size: 20 });

    wrapper.findComponent(SelectProbe).vm.$emit("update:modelValue", "failed");
    await flushPromises();
    expect(api.list).toHaveBeenLastCalledWith({ page: 1, page_size: 20, status: "failed" });
  });

  it("polls while a video converts and stops once it is ready", async () => {
    vi.useFakeTimers();
    api.list.mockResolvedValueOnce(page(video("intro", "processing"))).mockResolvedValue(page(video("intro")));
    mountLibrary();
    await flushPromises();
    expect(api.list).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(5000);
    expect(api.list).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(20000);
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("an older answer arriving last does not overwrite the rows of a newer request", async () => {
    let answerPoll;
    api.list.mockReset()
      .mockResolvedValueOnce(page(video("intro", "processing")))
      .mockReturnValueOnce(new Promise((r) => (answerPoll = r)))
      .mockResolvedValueOnce(page(video("failed-one", "failed")));
    vi.useFakeTimers();
    const wrapper = mountLibrary();
    await flushPromises();
    await vi.advanceTimersByTimeAsync(5000);
    wrapper.findComponent(SelectProbe).vm.$emit("update:modelValue", "failed");
    await flushPromises();
    answerPoll(page(video("intro", "ready")));
    await flushPromises();
    expect(wrapper.text()).toContain("failed-one");
    expect(wrapper.text()).not.toContain("intro");
  });

  it("opens the upload dialog for a new video and for a replaced file", async () => {
    const wrapper = mountLibrary();
    await flushPromises();
    const upload = wrapper.findComponent(ActionBarProbe).props("actions").find((a) => a.key === "upload");
    upload.onClick();
    await flushPromises();
    expect(wrapper.findComponent(UploadProbe).props()).toMatchObject({ open: true, videoKey: "" });

    await wrapper.find("[data-testid='video-replace-intro']").trigger("click");
    expect(wrapper.findComponent(UploadProbe).props()).toMatchObject({ open: true, videoKey: "intro" });
  });

  it("offers a preview only for a video with a published file", async () => {
    api.list.mockResolvedValue(page(video("intro"), video("new", "pending")));
    const wrapper = mountLibrary();
    await flushPromises();
    expect(wrapper.find("[data-testid='video-preview-intro']").exists()).toBe(true);
    expect(wrapper.find("[data-testid='video-preview-new']").exists()).toBe(false);
  });
});
