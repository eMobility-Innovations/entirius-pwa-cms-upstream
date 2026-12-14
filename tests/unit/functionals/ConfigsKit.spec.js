// Redmine #34300: the config part of the section / tile drawer must render its type selects (the retired Dropdown
// boot left them as empty, unresolved elements) and a pick must set the config value.
import { describe, it, expect, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

const handy = {
  handyType: { label: "New section" },
  defaults: { doc_type: "static-page" },
  options: { config_type: "section_configs" },
  open_Handykit: vi.fn(),
  pass_Asset: vi.fn(),
};

vi.mock("@/stores/notify", () => ({ useNotifyStore: () => ({ spawnNotification: vi.fn() }) }));
vi.mock("@/stores/handy", () => ({ useHandyStore: () => handy }));

import ConfigsKit from "@/functionals/Handy-kit/kits/configs-kit/index.vue";
import hidden_config from "@/../__client/configs/__hidden_config.json";
import core_config from "@/../__client/configs/__core_config.json";
import optional_config from "@/../__client/configs/__optional_config.json";
import core_properties from "@/../__client/props/__props.json";
import props_options from "@/../__client/props/__props_options.json";
import props_handlers from "@/../__client/props/__props_handlers.json";

const BasicSelect = {
  name: "BasicSelect",
  props: ["modelValue", "options", "floatingLabel"],
  emits: ["update:modelValue"],
  template: "<div />",
};

// Vitest cannot resolve load_configs' `${client}` imports, so the kit gets the same JSON configs from the test.
vi.spyOn(ConfigsKit.methods, "load_configs").mockResolvedValue();

const mountKit = async () => {
  const wrapper = mount(ConfigsKit, {
    global: { stubs: { BasicSelect } },
  });
  Object.assign(wrapper.vm, { hidden_config, core_config, optional_config, core_properties, props_options, props_handlers });
  await wrapper.vm.set_configs({});
  await flushPromises();
  return wrapper;
};

describe("configs-kit", () => {
  it("renders the element type as a select with the section types", async () => {
    const wrapper = await mountKit();
    const typeSelect = wrapper.findAllComponents(BasicSelect)[0];

    // No `config.core_type` locale entry: the label comes from the client config entry.
    const coreType = core_config.find(({ prop }) => prop === "core_type");
    expect(typeSelect.props("floatingLabel")).toBe(coreType.label);
    expect(typeSelect.props("options").map(({ value }) => value)).toContain("section-hero-slider");
  });

  it("stores the picked type in the core config", async () => {
    const wrapper = await mountKit();
    wrapper.findAllComponents(BasicSelect)[0].vm.$emit("update:modelValue", "section-hero-slider");

    const coreType = wrapper.vm.core_config.find(({ prop }) => prop === "core_type");
    expect(coreType.__value).toBe("section-hero-slider");
  });
});

// A section saved from the drawer replaces the stored one: keys no config field knows (another editor's data) ride along.
describe("configs-kit — keys outside the config", () => {
  const withDefaults = async (defaults) => {
    handy.defaults = defaults;
    const wrapper = await mountKit();
    handy.pass_Asset.mockClear();
    return wrapper;
  };

  it("keeps the edited element's unknown keys and drops the drawer's own", async () => {
    const wrapper = await withDefaults({
      doc_type: "static-page",
      core_type: "section-hero-slider",
      legacy_list: [{ a: 1 }],
      __channels: ["default"],
    });
    wrapper.vm.pass_asset({});
    const saved = handy.pass_Asset.mock.calls[0][0];
    expect(saved).toMatchObject({ core_type: "section-hero-slider", legacy_list: [{ a: 1 }], reset: false });
    expect(saved).not.toHaveProperty("__channels");
    expect(saved).not.toHaveProperty("doc_type");
    handy.defaults = { doc_type: "static-page" };
  });

  it("drops the builder's context keys also when the client's hidden config does not list them", async () => {
    const wrapper = await withDefaults({
      doc_type: "static-page",
      section_core_type: "section-hero-slider",
      core_type: "tile-a",
      legacy_list: [1],
    });
    Object.assign(wrapper.vm, { hidden_config: [] });
    await wrapper.vm.set_configs({});
    wrapper.vm.pass_asset({});
    const saved = handy.pass_Asset.mock.calls[0][0];
    expect(saved).toMatchObject({ core_type: "tile-a", legacy_list: [1] });
    expect(saved).not.toHaveProperty("doc_type");
    expect(saved).not.toHaveProperty("section_core_type");
    handy.defaults = { doc_type: "static-page" };
  });

  it("reads and writes a field by name, in the config or among the kept keys", async () => {
    const wrapper = await withDefaults({ doc_type: "static-page", core_type: "section-hero-slider", outline: { size: 1 } });
    const configProp = core_properties[0].prop;
    wrapper.vm.setProp(configProp, "value");
    expect(wrapper.vm.propValue(configProp)).toBe("value");
    expect(wrapper.vm.propValue("outline")).toEqual({ size: 1 });

    wrapper.vm.setProp("outline", { size: 2 });
    wrapper.vm.pass_asset({});
    expect(handy.pass_Asset.mock.calls[0][0].outline).toEqual({ size: 2 });

    wrapper.vm.setProp("outline", null);
    wrapper.vm.pass_asset({});
    expect(handy.pass_Asset.mock.calls[1][0]).not.toHaveProperty("outline");
    handy.defaults = { doc_type: "static-page" };
  });
});

describe("configs-kit — yes / no values", () => {
  it("loads and saves a stored false or 0, drops empty text and lists", async () => {
    const [first, second, third] = core_properties.map(({ prop }) => prop);
    handy.defaults = { doc_type: "static-page", core_type: "section-hero-slider", [first]: false, [second]: "" };
    const wrapper = await mountKit();
    expect(wrapper.vm.propValue(first)).toBe(false);

    wrapper.vm.setProp(second, 0);
    wrapper.vm.setProp(third, []);
    handy.pass_Asset.mockClear();
    wrapper.vm.pass_asset({});
    const saved = handy.pass_Asset.mock.calls[0][0];
    expect(saved[first]).toBe(false);
    expect(saved[second]).toBe(0);
    expect(saved).not.toHaveProperty(third);
    handy.defaults = { doc_type: "static-page" };
  });
});
