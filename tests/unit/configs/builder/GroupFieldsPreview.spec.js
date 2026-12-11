import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import GroupFieldsPreview from "@/configs/builder/components/GroupFieldsController/_preview.vue";
import ImagesPreview from "@/configs/builder/components/ImagesController/_preview.vue";

describe("builder previews", () => {
  it("a group preview counts a nested list instead of cutting it as text", () => {
    const wrapper = mount(GroupFieldsPreview, {
      props: { value: [{ title: "A long category title", questions: Array.from({ length: 12 }, () => ({})) }] },
      global: { stubs: { BasicSelect: { props: ["options"], template: "<div />" } } },
    });
    expect(wrapper.vm.summary(wrapper.props("value")[0])).toBe("title: A long cat | questions: (12) | ");
  });

  it("an images preview shows a single library image as one", () => {
    const single = mount(ImagesPreview, { props: { value: { uid: "i", image: "/a.jpg", set: [] } } });
    expect(Object.keys(single.vm.slots)).toEqual(["image"]);
    const pair = mount(ImagesPreview, { props: { value: { desktop: { image: "/a.jpg" }, mobile: { image: "/b.jpg" } } } });
    expect(Object.keys(pair.vm.slots)).toEqual(["desktop", "mobile"]);
  });
});
