import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

// Upload of a library video: the file with the optional title and key, its progress, the server's field errors and
// a cancel that aborts the request; a replace sends only the file under the video's key.
const api = vi.hoisted(() => ({ create: vi.fn(), replace: vi.fn() }));
const notify = vi.hoisted(() => ({ spawnNotification: vi.fn() }));
vi.mock("@/api/video/api", () => ({
  POST_Video: (...a) => api.create(...a),
  POST_VideoFile: (...a) => api.replace(...a),
}));
vi.mock("@/stores/notify", () => ({ useNotifyStore: () => notify }));

import { t } from "@/i18n";
import VideoUploadDialog from "@/views/Videos/VideoUploadDialog.vue";

const ModalProbe = { name: "BasicModal", props: ["open", "title", "actions", "persistent"], template: "<div><slot /></div>" };
const FieldProbe = { name: "FormField", props: ["label", "error"], template: "<div><slot /></div>" };
const InputProbe = {
  name: "BasicInput",
  props: ["modelValue", "format"],
  emits: ["update:modelValue"],
  template: "<input />",
};
const FileProbe = { name: "ImportChooseFile", props: ["fileName", "accept"], emits: ["select"], template: "<div />" };

const FILE = new File(["x"], "clip.mp4", { type: "video/mp4" });

function mountDialog(props = {}) {
  return mount(VideoUploadDialog, {
    props: { open: true, ...props },
    global: {
      stubs: { BasicModal: ModalProbe, FormField: FieldProbe, BasicInput: InputProbe, ImportChooseFile: FileProbe },
    },
  });
}

const action = (wrapper, key) => wrapper.findComponent(ModalProbe).props("actions").find((a) => a.key === key);
const fieldError = (wrapper, label) =>
  wrapper.findAllComponents(FieldProbe).find((f) => f.props("label") === label)?.props("error");

async function pickAndFill(wrapper, { title = "", key = "" } = {}) {
  wrapper.findComponent(FileProbe).vm.$emit("select", FILE);
  const [titleInput, keyInput] = wrapper.findAllComponents(InputProbe);
  if (title) titleInput.vm.$emit("update:modelValue", title);
  if (key) keyInput.vm.$emit("update:modelValue", key);
  await flushPromises();
}

describe("VideoUploadDialog", () => {
  beforeEach(() => {
    api.create.mockReset();
    api.replace.mockReset();
    notify.spawnNotification.mockReset();
  });

  it("uploads the file with title and key, shows the progress and closes on the answer", async () => {
    let finish;
    api.create.mockImplementation((form, { onUploadProgress }) => {
      onUploadProgress({ loaded: 40, total: 100 });
      return new Promise((resolve) => (finish = resolve));
    });
    const wrapper = mountDialog();
    expect(action(wrapper, "upload").disabled).toBe(true);
    await pickAndFill(wrapper, { title: " Intro ", key: "intro" });

    action(wrapper, "upload").onClick();
    await flushPromises();
    const form = api.create.mock.calls[0][0];
    expect([form.get("file").name, form.get("title"), form.get("key")]).toEqual(["clip.mp4", "Intro", "intro"]);
    expect(wrapper.find("progress").attributes("value")).toBe("40");
    expect(wrapper.findComponent(ModalProbe).props("persistent")).toBe(true);

    finish({ data: { key: "intro", status: "pending" } });
    await flushPromises();
    expect(wrapper.emitted("uploaded")[0][0]).toMatchObject({ key: "intro" });
    expect(wrapper.emitted("close")).toBeTruthy();
  });

  it("replaces only the file under the video's key", async () => {
    api.replace.mockResolvedValue({ data: { key: "intro", status: "pending" } });
    const wrapper = mountDialog({ videoKey: "intro" });
    expect(wrapper.findAllComponents(InputProbe)).toHaveLength(0);
    await pickAndFill(wrapper);

    await action(wrapper, "upload").onClick();
    await flushPromises();
    const [key, form] = api.replace.mock.calls[0];
    expect(key).toBe("intro");
    expect([...form.keys()]).toEqual(["file"]);
    expect(api.create).not.toHaveBeenCalled();
  });

  it("puts the server's refusal on its field and stays open", async () => {
    api.create.mockRejectedValue({ key: ["Video key 'intro' is already taken"] });
    const wrapper = mountDialog();
    await pickAndFill(wrapper, { key: "intro" });

    await action(wrapper, "upload").onClick();
    await flushPromises();
    expect(fieldError(wrapper, "videos.key")).toBe(t("videos.key_refused"));
    expect(wrapper.emitted("close")).toBeUndefined();
  });

  it("refuses a typed key without a letter before sending the file", async () => {
    const wrapper = mountDialog();
    await pickAndFill(wrapper, { key: "2024" });

    await action(wrapper, "upload").onClick();
    await flushPromises();
    expect(api.create).not.toHaveBeenCalled();
    expect(fieldError(wrapper, "videos.key")).toBe(t("videos.key_no_letter"));
  });

  it("reads a 413 from the proxy as a file that is too large", async () => {
    api.create.mockRejectedValue({ response: { status: 413, data: "<html>" } });
    const wrapper = mountDialog();
    await pickAndFill(wrapper);

    await action(wrapper, "upload").onClick();
    await flushPromises();
    expect(fieldError(wrapper, "videos.file")).toBeTruthy();
    expect(notify.spawnNotification).not.toHaveBeenCalled();
  });

  it("aborts the request when cancelled during the upload", async () => {
    let signal;
    api.create.mockImplementation((form, options) => {
      signal = options.signal;
      return new Promise((resolve, reject) =>
        signal.addEventListener("abort", () => reject(Object.assign(new Error("canceled"), { code: "ERR_CANCELED" })))
      );
    });
    const wrapper = mountDialog();
    await pickAndFill(wrapper);

    action(wrapper, "upload").onClick();
    await flushPromises();
    action(wrapper, "cancel").onClick();
    await flushPromises();
    expect(signal.aborted).toBe(true);
    expect(wrapper.emitted("close")).toBeTruthy();
    expect(notify.spawnNotification).not.toHaveBeenCalled();
  });

  it("puts a connection that broke off on the file field", async () => {
    api.create.mockRejectedValue(Object.assign(new Error("Network Error"), { code: "ERR_NETWORK" }));
    const wrapper = mountDialog();
    await pickAndFill(wrapper);

    await action(wrapper, "upload").onClick();
    await flushPromises();
    expect(fieldError(wrapper, "videos.file")).toBe(t("videos.upload_broken"));
    expect(notify.spawnNotification).not.toHaveBeenCalled();
  });

  it("aborts the request when the dialog leaves the page during the upload", async () => {
    let signal;
    api.create.mockImplementation((form, options) => {
      signal = options.signal;
      return new Promise(() => {});
    });
    const wrapper = mountDialog();
    await pickAndFill(wrapper);

    action(wrapper, "upload").onClick();
    await flushPromises();
    wrapper.unmount();
    expect(signal.aborted).toBe(true);
  });
});
