import { describe, it, expect } from "vitest";
import {
  exclusiveFieldsApplied,
  fieldShown,
  groupItemTitle,
  withoutHiddenEmpty,
} from "@/configs/builder/components/GroupFieldsController/groupFields";

const FIELDS = {
  question: { type: "text" },
  type: { type: "dropdown" },
  answers: { type: "group-fields", show_if: { type: ["choice", null] } },
  note: { type: "wysiwyg", show_if: { type: ["open"] } },
};

describe("group field rules", () => {
  it("shows a show_if field only for the listed values, null matching an item without the field", () => {
    expect(fieldShown(FIELDS.answers, { type: "choice" })).toBe(true);
    expect(fieldShown(FIELDS.answers, {})).toBe(true);
    expect(fieldShown(FIELDS.answers, { type: "open" })).toBe(false);
    expect(fieldShown(FIELDS.note, { type: "open" })).toBe(true);
    expect(fieldShown(FIELDS.question, {})).toBe(true);
    expect(fieldShown({ show_if: { type: "choice" } }, { type: "choice" })).toBe(true);
    expect(fieldShown({ show_if: { type: "choice" } }, { type: "open" })).toBe(false);
  });

  it("names an item after its first filled text field, cut when long", () => {
    expect(groupItemTitle(FIELDS, { question: "  Why?  " })).toBe("Why?");
    expect(groupItemTitle(FIELDS, { question: "x".repeat(50) })).toBe(`${"x".repeat(40)}…`);
    expect(groupItemTitle(FIELDS, { question: "" })).toBe("");
    expect(groupItemTitle(undefined, { question: "Why?" })).toBe("");
  });

  it("drops only the empty fields hidden by show_if; unknown keys and filled hidden fields stay", () => {
    const open = { uid: "q1", question: "Q", type: "open", answers: null, note: "<p>n</p>" };
    expect(withoutHiddenEmpty(FIELDS, open)).toEqual({ uid: "q1", question: "Q", type: "open", note: "<p>n</p>" });
    const choice = { question: "Q", type: "choice", answers: [{ label: "A" }], note: "kept" };
    expect(withoutHiddenEmpty(FIELDS, choice)).toEqual(choice);
  });

  it("turns an exclusive field off in the other items when the saved one has it on", () => {
    const fields = { label: { type: "text" }, is_correct: { type: "switcher", exclusive: true } };
    const list = [{ label: "A", is_correct: true }, { label: "B", is_correct: true }, { label: "C", is_correct: false }];
    expect(exclusiveFieldsApplied(fields, list, 1)).toEqual([
      { label: "A", is_correct: false },
      { label: "B", is_correct: true },
      { label: "C", is_correct: false },
    ]);
    const off = [{ label: "A", is_correct: true }, { label: "B", is_correct: false }];
    expect(exclusiveFieldsApplied(fields, off, 1)).toBe(off);
  });
});
