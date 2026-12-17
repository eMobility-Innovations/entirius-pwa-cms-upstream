import { describe, it, expect, vi, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import EnvBanner from "@/components/Shell/EnvBanner.vue";
import { envBanner } from "@/utils/envBanner";

afterEach(() => vi.unstubAllEnvs());

describe("environment banner (VUE_APP_ENV_BANNER)", () => {
  it("renders nothing when the variable is unset: other installs look as before", () => {
    vi.stubEnv("VUE_APP_ENV_BANNER", undefined);
    expect(envBanner()).toBe("");
    expect(mount(EnvBanner).find('[data-fid="env-banner"]').exists()).toBe(false);
  });

  it("renders nothing for a blank value", () => {
    vi.stubEnv("VUE_APP_ENV_BANNER", "   ");
    expect(mount(EnvBanner).find('[data-fid="env-banner"]').exists()).toBe(false);
  });

  it("shows the configured text as a note", () => {
    vi.stubEnv("VUE_APP_ENV_BANNER", " TEST — changes never reach the shop ");
    const banner = mount(EnvBanner).get('[data-fid="env-banner"]');
    expect(banner.text()).toBe("TEST — changes never reach the shop");
    expect(banner.attributes("role")).toBe("note");
  });
});
