// A group field inside a group field (categories > questions > answers) and the item edit working on a copy.
import { describe, it, expect, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

vi.mock("@/stores/notify", () => ({ useNotifyStore: () => ({ spawnNotification: vi.fn() }) }));
vi.mock("@/../__client/props/__props_options", () => ({
  default: {
    answers: { fields: { label: { type: "text", label: "Answer" }, is_correct: { type: "switcher", exclusive: true } } },
  },
}));

import GroupFieldsController from "@/configs/builder/components/GroupFieldsController/index.vue";

const CONFIG = {
  fields: {
    question: { type: "text", label: "Question" },
    type: { type: "dropdown", label: "Kind", options: [{ label: "Choice", value: "choice" }, { label: "Open", value: "open" }] },
    answers: { type: "group-fields", label: "Answers", related_options: "answers", show_if: { type: ["choice", null] } },
  },
};
const value = () => [
  { uid: "q1", question: "Q1", type: "choice", answers: [{ label: "A", is_correct: true }] },
  { uid: "q2", question: "Q2", type: "open" },
];
const stubs = {
  BasicMenu: true,
  BasicTooltip: true,
  BasicInput: true,
  BasicSelect: true,
  BasicSwitch: true,
  BasicWysiwyg: true,
  VideoController: true,
  draggable: true,
  FormField: { props: ["label"], template: "<div><slot /></div>" },
  BasicButton: { props: ["disabled"], emits: ["click"], template: "<button :disabled='disabled' @click=\"$emit('click')\"><slot /></button>" },
  ConfirmDialog: { name: "ConfirmDialog", props: ["open"], emits: ["confirm", "cancel"], template: "<div v-if='open'><slot /></div>" },
};
const mountWith = (props) => mount(GroupFieldsController, { props: { config: CONFIG, ...props }, global: { stubs } });
const nested = (wrapper) => wrapper.findAllComponents({ name: "GroupFieldsController" }).filter((c) => c.vm !== wrapper.vm);

describe("GroupFieldsController — nested groups", () => {
  it("edits an item on a copy: the list changes only when the item is saved", async () => {
    const list = value();
    const wrapper = mountWith({ value: list });
    wrapper.vm.on_edit(0);
    wrapper.vm.group.question = "Changed";
    expect(list[0].question).toBe("Q1");

    wrapper.vm.set_group({ ...wrapper.vm.group });
    const saved = wrapper.emitted("onChange").at(-1)[0];
    expect(saved).not.toBe(list);
    expect(saved[0]).toEqual({ ...list[0], question: "Changed" });
    expect(list[0].question).toBe("Q1");
  });

  it("renders the inner list with its own options and writes its change into the item", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(0);
    await wrapper.vm.$nextTick();
    const [inner] = nested(wrapper);
    expect(inner.props("config").fields.label.label).toBe("Answer");
    expect(inner.props("value")).toEqual([{ label: "A", is_correct: true }]);

    inner.vm.$emit("onChange", [{ label: "A", is_correct: false }, { label: "B", is_correct: true }]);
    wrapper.vm.set_group({ ...wrapper.vm.group });
    expect(wrapper.emitted("onChange").at(-1)[0][0].answers).toHaveLength(2);
  });

  it("hides the inner list of an open question and saves the item without it", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(1);
    await wrapper.vm.$nextTick();
    expect(Object.keys(wrapper.vm.visibleFields)).toEqual(["question", "type"]);
    expect(nested(wrapper)).toHaveLength(0);
    wrapper.vm.set_group({ ...wrapper.vm.group });
    expect(wrapper.emitted("onChange").at(-1)[0][1]).toEqual({ uid: "q2", question: "Q2", type: "open" });
  });

  it("names the items by their first text field and deletes by index", () => {
    const wrapper = mountWith({ value: value() });
    expect(wrapper.vm.itemLabel(value()[0], 0)).toBe("controllers.position: 1 · Q1");
    wrapper.vm.on_delete(0);
    expect(wrapper.emitted("onChange").at(-1)[0].map(({ uid }) => uid)).toEqual(["q2"]);
  });

  it("a new item starts empty, not with keys of the item edited before", () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(0);
    wrapper.vm.on_clear();
    expect(wrapper.vm.group).toEqual({ question: null, type: null, answers: null });
  });

  it("Close drops the edited copy, so the next new item starts empty", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(0);
    await flushPromises();
    await wrapper.find("[data-testid='group-item-toggle']").trigger("click");
    expect(wrapper.vm.mode).toBe(null);
    expect(wrapper.vm.group).toEqual({ question: null, type: null, answers: null });
  });

  it("an open inner item blocks the outer Save until it is saved or closed", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(0);
    await flushPromises();
    const save = () => wrapper.findAll("[data-testid='group-item-save']").at(-1);
    nested(wrapper)[0].vm.mode = "edit";
    await flushPromises();
    expect(nested(wrapper)[0].emitted("editing").at(-1)).toEqual([true]);
    expect(save().attributes("disabled")).toBeDefined();
    expect(wrapper.find("[data-testid='group-inner-open']").exists()).toBe(true);

    nested(wrapper)[0].vm.on_clear();
    await flushPromises();
    expect(save().attributes("disabled")).toBeUndefined();
    expect(wrapper.find("[data-testid='group-inner-open']").exists()).toBe(false);
  });

  it("a change of the outer item that rebuilds an open inner list does not keep the outer Save blocked", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.on_edit(0);
    await flushPromises();
    const save = () => wrapper.findAll("[data-testid='group-item-save']").at(-1);
    nested(wrapper)[0].vm.mode = "edit";
    await flushPromises();
    expect(save().attributes("disabled")).toBeDefined();

    const outerSelect = wrapper.findAllComponents({ name: "BasicSelect" }).at(0);
    outerSelect.vm.$emit("update:modelValue", "choice");
    await flushPromises();
    expect(nested(wrapper)[0].vm.mode).toBe(null);
    expect(save().attributes("disabled")).toBeUndefined();
    expect(wrapper.find("[data-testid='group-inner-open']").exists()).toBe(false);
  });

  it("deletes an item only after the confirmation", async () => {
    const wrapper = mountWith({ value: value() });
    wrapper.vm.delete_index = 1;
    await flushPromises();
    const dialog = wrapper.findComponent({ name: "ConfirmDialog" });
    dialog.vm.$emit("cancel");
    await flushPromises();
    expect(wrapper.emitted("onChange")).toBeUndefined();

    wrapper.vm.delete_index = 1;
    await flushPromises();
    wrapper.findComponent({ name: "ConfirmDialog" }).vm.$emit("confirm");
    expect(wrapper.emitted("onChange").at(-1)[0].map(({ uid }) => uid)).toEqual(["q1"]);
    expect(wrapper.vm.delete_index).toBe(null);
  });
});
