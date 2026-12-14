// The document's storefront state in the editor and the list, "Unpublish", and client config names in the preview.
import { describe, it, expect, vi } from "vitest";
import Builder from "@/views/Builder/Builder.vue";
import { publicationState } from "@/views/Builder/publicationState";
import { _METHOD_content } from "@/api/contentDB/api";

vi.mock("@/api/contentDB/api", async (importOriginal) => ({ ...(await importOriginal()), _METHOD_content: vi.fn() }));

const t = (key) => key;
const editor = (overrides = {}) => ({
  $t: t,
  uid: "doc-1",
  content_type: "content",
  type: "page",
  advanced_options: false,
  has_options: () => false,
  saveDraft: vi.fn(),
  saveAndPublish: vi.fn(),
  canPublish: true,
  is_published: true,
  is_up_to_date: true,
  $refs: {},
  ...overrides,
});
const actionKeys = (vm) => Builder.computed.editorActions.call(vm).map(({ key }) => key);

describe("publicationState", () => {
  it("reads draft, published and published with later changes", () => {
    expect(publicationState({ is_published: false })).toMatchObject({ label: "builder.draft", tone: "info" });
    expect(publicationState({ is_published: true, is_up_to_date: true }).label).toBe("builder.published");
    expect(publicationState({ is_published: true, is_up_to_date: false })).toMatchObject({
      label: "builder.unpublished_changes",
      tone: "warning",
    });
    // A backend without `is_up_to_date` never claims unpublished changes.
    expect(publicationState({ is_published: true }).label).toBe("builder.published");
  });
});

describe("Builder — publication", () => {
  it("shows the state once the document exists and its flags are loaded", () => {
    const state = (o) => Builder.computed.publication.call(editor(o));
    expect(state({ uid: null })).toBe(null);
    expect(state({ is_published: null })).toBe(null);
    expect(state({ is_up_to_date: false }).label).toBe("builder.unpublished_changes");
  });

  it("offers Unpublish only on a published document to a role that publishes", () => {
    expect(actionKeys(editor())).toEqual(["copy", "advanced", "unpublish", "draft", "publish"]);
    expect(actionKeys(editor({ is_published: false }))).not.toContain("unpublish");
    expect(actionKeys(editor({ canPublish: false }))).not.toContain("unpublish");
    const unpublish = Builder.computed.editorActions.call(editor()).find(({ key }) => key === "unpublish");
    expect(unpublish.mutates).toBe(true);
  });

  it("withdraws the latest publication after the confirmation, then re-reads the flags", async () => {
    _METHOD_content.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce({
      data: { data: { is_published: false, is_up_to_date: false } },
    });
    const spawnNotification = vi.fn();
    const vm = editor({ unpublish_modal: true, notify: { spawnNotification } });
    vm.refreshPublication = Builder.methods.refreshPublication.bind(vm);
    await Builder.methods.unpublish.call(vm);

    expect(vm.unpublish_modal).toBe(false);
    expect(_METHOD_content.mock.calls[0][0]).toEqual({ method: "delete", url: "/content/page/doc-1/published/" });
    expect(_METHOD_content.mock.calls[1][0]).toEqual({ method: "get", url: "/content/page/doc-1/" });
    expect(vm.is_published).toBe(false);
    expect(spawnNotification).toHaveBeenCalledWith(expect.objectContaining({ type: "informative" }));
  });

  it("a second confirmation while the withdrawal runs sends no second DELETE", async () => {
    let resolveDelete;
    _METHOD_content.mockReset()
      .mockReturnValueOnce(new Promise((r) => (resolveDelete = r)))
      .mockResolvedValueOnce({ data: { data: { is_published: true, is_up_to_date: true } } });
    const vm = editor({ unpublish_modal: true, unpublishing: false, notify: { spawnNotification: vi.fn() } });
    vm.refreshPublication = Builder.methods.refreshPublication.bind(vm);
    const first = Builder.methods.unpublish.call(vm);
    expect(vm.unpublishing).toBe(true);
    expect(vm.unpublish_modal).toBe(true);
    const unpublishAction = Builder.computed.editorActions.call(vm).find(({ key }) => key === "unpublish");
    expect(unpublishAction.disabled).toBe(true);
    await Builder.methods.unpublish.call(vm);
    resolveDelete({});
    await first;
    expect(_METHOD_content.mock.calls.filter(([req]) => req.method === "delete")).toHaveLength(1);
    expect(vm.unpublishing).toBe(false);
    expect(vm.unpublish_modal).toBe(false);
  });

  it("a failed withdrawal says so and still re-reads the flags", async () => {
    _METHOD_content.mockReset().mockRejectedValueOnce(new Error("500")).mockResolvedValueOnce({
      data: { data: { is_published: true, is_up_to_date: true } },
    });
    const spawnNotification = vi.fn();
    const vm = editor({ notify: { spawnNotification } });
    vm.refreshPublication = Builder.methods.refreshPublication.bind(vm);
    await Builder.methods.unpublish.call(vm);
    expect(spawnNotification).toHaveBeenCalledWith(expect.objectContaining({ type: "negative" }));
    expect(_METHOD_content).toHaveBeenCalledTimes(2);
  });
});

describe("Builder — client config names in the preview", () => {
  const vm = {
    $t: t,
    client_option_labels: { core_type: { "section-type-g": "Slider" }, full_width: { true: "yes" } },
    core_properties: [{ prop: "name" }, { prop: "section_name", header_label: true }],
    sections: { s1: { section_name: "  Hero  " }, s2: {} },
    formatCoreType: Builder.methods.formatCoreType,
  };
  vm.optionLabel = Builder.methods.optionLabel.bind(vm);

  it("names a section type and a list value with the client config label", () => {
    expect(Builder.methods.typeLabel.call(vm, "section-type-g")).toBe("Slider");
    expect(Builder.methods.typeLabel.call(vm, "section-type-x")).toBe("Type X");
    expect(vm.optionLabel(true, "full_width")).toBe("yes");
    expect(vm.optionLabel("other", "full_width")).toBe("");
  });

  it("shows the value of the header_label field next to the section type", () => {
    expect(Builder.methods.sectionHeaderName.call(vm, "s1")).toBe("Hero");
    expect(Builder.methods.sectionHeaderName.call(vm, "s2")).toBe("");
    expect(Builder.methods.sectionHeaderName.call({ ...vm, core_properties: [] }, "s1")).toBe("");
  });
});
