import { describe, it, expect } from "vitest";
import { buildNavRoutes, filterNavRoutes, isNavActive } from "@/components/Navigation/nav-routes";

const routes = [
  { app: ["atlas"], route: "/atlas/list", labelKey: "nav.atlas_list" },
  {
    app: ["atlas"],
    route: "/atlas/find",
    labelKey: "nav.atlas_find",
    requiresModule: "lookup",
  },
];

describe("filterNavRoutes — requiresModule gating", () => {
  it("hides a requiresModule entry when the module is disabled", () => {
    const visible = filterNavRoutes(routes, {
      panel: "atlas",
      isModuleEnabled: () => false,
    });
    expect(visible.map((r) => r.route)).toEqual(["/atlas/list"]);
  });

  it("shows a requiresModule entry once the module is enabled", () => {
    const visible = filterNavRoutes(routes, {
      panel: "atlas",
      isModuleEnabled: (key) => key === "lookup",
    });
    expect(visible.map((r) => r.route)).toEqual(["/atlas/list", "/atlas/find"]);
  });

  it("hides a requiresModule entry when no isModuleEnabled callback is provided", () => {
    const visible = filterNavRoutes(routes, { panel: "atlas" });
    expect(visible.map((r) => r.route)).toEqual(["/atlas/list"]);
  });
});

// FIX-17b item 5: a page without an entry of its own lights the entry it belongs to — never nothing selected.
// UX-010: with communicator the Inbox entry owns both lists, so opening a company card never moves the lit entry.
const panelEntries = (modules, panel) =>
  filterNavRoutes(buildNavRoutes(), {
    panel,
    isDesktop: true,
    isModuleEnabled: (key) => modules.includes(key),
    isModuleAtLeast: () => true,
  });
const lit = (modules, path) =>
  panelEntries(modules, path.startsWith("/outreach") ? "outreach" : "leads")
    .filter((route) => isNavActive(route, path))
    .map((route) => route.route);

describe("isNavActive — pages without an entry of their own", () => {
  it.each([
    ["/outreach/conversations/23", "/outreach/inbox"],
    ["/outreach/inbox/51", "/outreach/inbox"],
    ["/outreach/settings/mailboxes/4", "/outreach/settings"],
    ["/crm/deals", "/crm/deals/board"],
    ["/crm/deals/7", "/crm/deals/board"],
    ["/crm/history", "/crm/reports"],
    ["/crm/companies/new", "/crm/companies"],
    ["/crm/companies/100", "/crm/companies"],
    ["/crm/board", "/crm/companies"],
    ["/crm/import", "/crm/companies"],
    ["/crm/settings/scoring", "/crm/settings"],
  ])("leads + communicator: %s lights %s only", (path, entry) => {
    expect(lit(["leads", "communicator"], path)).toEqual([entry]);
  });

  it("leads without communicator: a company card lights the Companies entry", () => {
    expect(lit(["leads"], "/crm/companies/100")).toEqual([
      "/crm/companies",
    ]);
  });
});

// The video library is an entry of Pages only with the `video` module: without it the Pages sidebar is unchanged.
describe("filterNavRoutes — video library", () => {
  const pagesRoutes = (modules) => panelEntries(modules, "pages").map((route) => route.route);

  it("lists the video library with the video module", () => {
    expect(pagesRoutes(["video"])).toContain("/pages/videos");
  });

  it("keeps the Pages entries as they were without it", () => {
    const without = pagesRoutes([]);
    expect(without).not.toContain("/pages/videos");
    expect(pagesRoutes(["video"]).filter((route) => route !== "/pages/videos")).toEqual(without);
  });
});
