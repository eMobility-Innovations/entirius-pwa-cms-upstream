import { createRouter, createWebHistory } from "vue-router";

import { useUserStore } from "@/stores/user";
import { useMuninStore } from "@/stores/munin";
import { useAccessStore } from "@/stores/access";
import { panels } from "@/configs/access";
import { AREAS } from "@/configs/areas";
import { ENRICHMENT_SETTINGS_TABS, buildNavRoutes, filterNavRoutes } from "@/components/Navigation/nav-routes";
import { OUTBOUND_VERSION as OUTBOUND } from "@/utils/leadsOutbound";
import { VIDEO_MODULE } from "@/utils/video";

import Home from "../views/Home/index.vue";
import rv_builds from "../views/Builder/index.vue";
import Builds from "../views/Builder/Builds.vue";
import Builder from "../views/Builder/Builder.vue";

// A redirect of an address that moved: `from` (a path prefix) becomes `to`, the rest of the path, query and hash kept.
const movedTo = (from, to) => (route) => ({ path: to + route.path.slice(from.length), query: route.query, hash: route.hash });

// Addresses that moved, `[from, to, tail]`: `tail` is the route pattern after `from` (none = that address alone).
// The panel was /leads/… before it was called CRM; the communicator screens were /crm/… (and /communicator/… before
// that) until Outreach became a panel.
const REST = "/:rest(.*)?";
const OUTREACH_SETTINGS = "mailboxes|sending|sending-health|do-not-contact|reply-classification|automatic-moves";
const MOVED_PATHS = [
  ["/leads", "/crm", REST],
  ["/crm/inbox", "/outreach/inbox", REST],
  ["/crm/conversations", "/outreach/conversations", REST],
  ["/crm/approvals", "/outreach/approvals"],
  ["/crm/settings/sequences", "/outreach/sequences"],
  ["/crm/settings/templates", "/outreach/sequences/templates", REST],
  ["/crm/settings", "/outreach/settings", `/:section(${OUTREACH_SETTINGS})${REST}`],
  ["/communicator", "/outreach"],
  ["/communicator/templates", "/outreach/sequences/templates", REST],
  ["/communicator/sequences", "/outreach/sequences"],
  ["/communicator/settings", "/outreach/settings/sending"],
];

const routes = [
  {
    path: "/",
    name: "Home",
    component: Home,
    meta: {
      requiresAuth: true,
      titleKey: "nav.home",
    },
  },
  {
    // Component catalogue (plan 10): any logged-in operator, no panel, in no nav, in every build.
    path: "/ui",
    name: "UiCatalogue",
    component: () =>
      import(/* webpackChunkName: "ui-catalogue" */ "../views/UiCatalogue/index.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "nav.ui_catalogue",
    },
  },
  {
    path: "/pages/gallery",
    name: "Gallery",
    component: () =>
      import(/* webpackChunkName: "about" */ "../views/Gallery.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "nav.gallery",
      panel: "pages",
      area: AREAS.CONTENT_MEDIA,
    },
  },
  {
    path: "/pages/videos",
    name: "VideoLibrary",
    component: () => import("../views/Videos/VideoLibrary.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "nav.videos",
      panel: "pages",
      module: VIDEO_MODULE,
      area: AREAS.CONTENT_MEDIA,
    },
  },
  {
    path: "/pages/content-sets",
    name: "ContentSets",
    component: () =>
      import(/* webpackChunkName: "about" */ "../views/ContentSets/index.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "nav.content_sets",
      panel: "pages",
      area: AREAS.CONTENT_SCHEMA,
    },
  },
  {
    path: "/pages/doc",
    name: "Doc",
    component: () =>
      import(/* webpackChunkName: "about" */ "../views/Docs/index.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "nav.docs",
      panel: "pages",
    },
  },
  // Authors (must be before /pages/:content_type wildcard)
  {
    path: "/pages/authors",
    component: () => import("../views/Authors/index.vue"),
    meta: { requiresAuth: true, panel: "pages" },
    children: [
      {
        path: "",
        name: "AuthorList",
        component: () => import("../views/Authors/AuthorList.vue"),
        meta: { requiresAuth: true, titleKey: "authors.title", panel: "pages", area: AREAS.CONTENT_PAGES },
      },
      {
        path: "create",
        name: "AuthorCreate",
        component: () => import("../views/Authors/AuthorEdit.vue"),
        meta: { requiresAuth: true, titleKey: "authors.create", panel: "pages", area: AREAS.CONTENT_PAGES },
      },
      {
        path: ":uid",
        name: "AuthorDetail",
        component: () => import("../views/Authors/AuthorEdit.vue"),
        meta: { requiresAuth: true, titleKey: "authors.edit", panel: "pages", area: AREAS.CONTENT_PAGES },
      },
    ],
  },

  // Layout Extenders (must be before /pages/:content_type wildcard)
  {
    path: "/pages/layout-extender",
    component: () => import("../views/LayoutExtenders/index.vue"),
    meta: { requiresAuth: true, panel: "pages" },
    children: [
      {
        path: "",
        name: "LayoutExtenders",
        component: () => import("../views/LayoutExtenders/LayoutExtenderList.vue"),
        meta: { requiresAuth: true, titleKey: "layout_extender.list_title", panel: "pages", area: AREAS.CONTENT_PAGES },
      },
      {
        path: ":type/:uid?",
        name: "NavigationEditor",
        component: () => import("../views/LayoutExtenders/NavigationEditor.vue"),
        meta: { requiresAuth: true, titleKey: "layout_extender.title", panel: "pages", area: AREAS.CONTENT_PAGES },
      },
    ],
  },

  {
    path: "/pages/:content_type",
    component: rv_builds,
    meta: {
      panel: "pages",
    },
    children: [
      {
        path: "",
        name: "Builds",
        component: Builds,
        params: true,
        meta: {
          requiresAuth: true,
          titleKey: "nav.content_list",
          panel: "pages",
          area: AREAS.CONTENT_PAGES,
        },
      },
      {
        path: ":type/:uid?",
        name: "Builder",
        component: Builder,
        params: true,
        meta: {
          requiresAuth: true,
          titleKey: "nav.content_list",
          panel: "pages",
          area: AREAS.CONTENT_PAGES,
        },
      },
    ],
  },

  // PIM panel
  {
    path: "/pim",
    component: () =>
      import(/* webpackChunkName: "pim" */ "../views/Pim/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "pim",
    },
    children: [
      {
        path: "",
        redirect: "/pim/products",
      },
      {
        path: "products",
        name: "PimProducts",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/ProductList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.products",
          panel: "pim",
          area: AREAS.PIM_PRODUCTS,
        },
      },
      {
        path: "products/create",
        name: "PimProductCreate",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/ProductCreate.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.create_product",
          panel: "pim",
          area: AREAS.PIM_PRODUCTS,
        },
      },
      {
        path: "products/:sku(.*)",
        name: "PimProductDetail",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/ProductDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.product_detail",
          panel: "pim",
          area: AREAS.PIM_PRODUCTS,
        },
      },
      {
        path: "categories",
        name: "PimCategories",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/CategoryList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.categories",
          panel: "pim",
          area: AREAS.PIM_CATEGORIES,
        },
      },
      {
        path: "categories/create",
        name: "PimCategoryCreate",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/CategoryCreate.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.create_category",
          panel: "pim",
          area: AREAS.PIM_CATEGORIES,
        },
      },
      {
        path: "categories/:idx",
        name: "PimCategoryDetail",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/CategoryDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.category_detail",
          panel: "pim",
          area: AREAS.PIM_CATEGORIES,
        },
      },
      {
        path: "feature-sets",
        name: "PimFeatureSets",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/FeatureSetList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.feature_sets",
          panel: "pim",
          area: AREAS.PIM_SCHEMA,
        },
      },
      {
        path: "feature-sets/:idx",
        name: "PimFeatureSetDetail",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/FeatureSetEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.feature_set_detail",
          panel: "pim",
          area: AREAS.PIM_SCHEMA,
        },
      },
      {
        path: "features",
        name: "PimFeatures",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/FeatureList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.features",
          panel: "pim",
          area: AREAS.PIM_SCHEMA,
        },
      },
      // Quality rules (etap-06) — soft-compat: the views self-guard when the backend
      // lacks the gaps API (404 → redirect to products).
      {
        path: "gap-definitions",
        name: "PimGapDefinitions",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/GapDefinitionList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.gap_definitions",
          panel: "pim",
          area: AREAS.PIM_QUALITY,
        },
      },
      {
        path: "gap-definitions/create",
        name: "PimGapDefinitionCreate",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/GapDefinitionEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.create_gap_definition",
          panel: "pim",
          area: AREAS.PIM_QUALITY,
        },
      },
      {
        path: "gap-definitions/:key",
        name: "PimGapDefinitionDetail",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/GapDefinitionEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.gap_definition_detail",
          panel: "pim",
          area: AREAS.PIM_QUALITY,
        },
      },
      {
        path: "features/:idx",
        name: "PimFeatureDetail",
        component: () =>
          import(/* webpackChunkName: "pim" */ "../views/Pim/FeatureEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "pim.feature_detail",
          panel: "pim",
          area: AREAS.PIM_SCHEMA,
        },
      },
    ],
  },

  // Points panel
  {
    path: "/points",
    component: () =>
      import(/* webpackChunkName: "points" */ "../views/Points/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "points",
    },
    children: [
      {
        path: "",
        redirect: "/points/list",
      },
      {
        path: "list",
        name: "PointsList",
        component: () =>
          import(/* webpackChunkName: "points" */ "../views/Points/PointList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "dp.points",
          panel: "points",
          area: AREAS.DELIVERYPOINTS_POINTS,
        },
      },
      {
        path: "create",
        name: "PointCreate",
        component: () =>
          import(/* webpackChunkName: "points" */ "../views/Points/PointEdit.vue"),
        meta: {
          navParent: "/points/list",
          requiresAuth: true,
          titleKey: "dp.create_point",
          panel: "points",
          area: AREAS.DELIVERYPOINTS_POINTS,
        },
      },
      {
        path: "types",
        name: "PointTypes",
        component: () =>
          import(/* webpackChunkName: "points" */ "../views/Points/TypeList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "dp.types",
          panel: "points",
          area: AREAS.DELIVERYPOINTS_POINTS,
        },
      },
      // Import disabled — use manage.py import_deliverypoints instead
      // {
      //   path: "import",
      //   name: "PointImport",
      //   component: () =>
      //     import(/* webpackChunkName: "points" */ "../views/Points/ImportDialog.vue"),
      //   meta: {
      //     requiresAuth: true,
      //     titleKey: "dp.import",
      //     panel: "points",
      //   },
      // },
      {
        path: ":id",
        name: "PointDetail",
        component: () =>
          import(/* webpackChunkName: "points" */ "../views/Points/PointEdit.vue"),
        meta: {
          navParent: "/points/list",
          requiresAuth: true,
          titleKey: "dp.point_detail",
          panel: "points",
          area: AREAS.DELIVERYPOINTS_POINTS,
        },
      },
    ],
  },

  // Contact Forms panel
  {
    path: "/forms",
    component: () =>
      import(/* webpackChunkName: "forms" */ "../views/ContactForms/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "forms",
    },
    children: [
      {
        path: "",
        redirect: "/forms/list",
      },
      {
        path: "list",
        name: "ContactFormList",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/ContactFormList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "cf.submissions",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_SUBMISSIONS,
        },
      },
      {
        path: "bookings",
        name: "BookingList",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/BookingList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "cf.bookings",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_SUBMISSIONS,
        },
      },
      {
        path: "bookings/:id",
        name: "BookingDetail",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/BookingDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "cf.booking_detail",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_SUBMISSIONS,
        },
      },
      {
        path: "leads",
        name: "LeadList",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/LeadList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "cf.leads",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_LEADS,
        },
      },
      {
        path: "leads/:id",
        name: "LeadDetail",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/LeadDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "cf.lead_detail",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_LEADS,
        },
      },
      {
        path: ":id",
        name: "ContactFormDetail",
        component: () =>
          import(/* webpackChunkName: "forms" */ "../views/ContactForms/ContactFormDetail.vue"),
        meta: {
          navParent: "/forms/list",
          requiresAuth: true,
          titleKey: "cf.submission_detail",
          panel: "forms",
          area: AREAS.CONTACT_FORMS_SUBMISSIONS,
        },
      },
    ],
  },

  // Agreements panel
  {
    path: "/agreements",
    component: () =>
      import(/* webpackChunkName: "agreements" */ "../views/Agreements/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "agreements",
    },
    children: [
      {
        path: "",
        redirect: "/agreements/list",
      },
      {
        path: "list",
        name: "AgreementList",
        component: () =>
          import(/* webpackChunkName: "agreements" */ "../views/Agreements/AgreementList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "agm.definitions",
          panel: "agreements",
          area: AREAS.AGREEMENTS_DEFINITIONS,
        },
      },
      {
        path: "create",
        name: "AgreementCreate",
        component: () =>
          import(/* webpackChunkName: "agreements" */ "../views/Agreements/AgreementEdit.vue"),
        meta: {
          navParent: "/agreements/list",
          requiresAuth: true,
          titleKey: "agm.create_definition",
          panel: "agreements",
          area: AREAS.AGREEMENTS_DEFINITIONS,
        },
      },
      {
        path: "consents",
        name: "ConsentPeople",
        component: () =>
          import(/* webpackChunkName: "agreements" */ "../views/Agreements/ConsentPeople.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "agm.people_list",
          panel: "agreements",
          area: AREAS.AGREEMENTS_CONSENTS,
        },
      },
      {
        path: "consents/:email",
        name: "ConsentPersonDetail",
        component: () =>
          import(/* webpackChunkName: "agreements" */ "../views/Agreements/ConsentPersonDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "agm.person_detail",
          panel: "agreements",
          area: AREAS.AGREEMENTS_CONSENTS,
        },
      },
      {
        path: ":slug",
        name: "AgreementDetail",
        component: () =>
          import(/* webpackChunkName: "agreements" */ "../views/Agreements/AgreementEdit.vue"),
        meta: {
          navParent: "/agreements/list",
          requiresAuth: true,
          titleKey: "agm.definition_detail",
          panel: "agreements",
          area: AREAS.AGREEMENTS_DEFINITIONS,
        },
      },
    ],
  },

  // Accounts panel
  {
    path: "/accounts",
    component: () =>
      import(/* webpackChunkName: "accounts" */ "../views/Accounts/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "accounts",
    },
    children: [
      {
        path: "",
        redirect: "/accounts/customers",
      },
      {
        path: "customers",
        name: "CustomerList",
        component: () =>
          import(/* webpackChunkName: "accounts" */ "../views/Accounts/CustomerList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "accounts.customers",
          panel: "accounts",
          area: AREAS.ACCOUNTS_CUSTOMERS,
        },
      },
      {
        path: "customers/:uid",
        name: "CustomerDetail",
        component: () =>
          import(/* webpackChunkName: "accounts" */ "../views/Accounts/CustomerDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "accounts.customer_detail",
          panel: "accounts",
          area: AREAS.ACCOUNTS_CUSTOMERS,
        },
      },
    ],
  },

  // Checkout Orders panel
  {
    path: "/checkout-orders",
    component: () =>
      import(/* webpackChunkName: "checkout-orders" */ "../views/CheckoutOrders/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "checkout",
    },
    children: [
      {
        path: "",
        redirect: "/checkout-orders/orders",
      },
      {
        path: "orders",
        name: "OrderList",
        component: () =>
          import(/* webpackChunkName: "checkout-orders" */ "../views/CheckoutOrders/OrderList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "checkout_orders.orders",
          panel: "checkout",
          area: AREAS.CHECKOUT_ORDERS,
        },
      },
      {
        path: "orders/:uid",
        name: "OrderDetail",
        component: () =>
          import(/* webpackChunkName: "checkout-orders" */ "../views/CheckoutOrders/OrderDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "checkout_orders.order_detail",
          panel: "checkout",
          area: AREAS.CHECKOUT_ORDERS,
        },
      },
    ],
  },

  // Stock alerts panel (django-stock-alerts): demand per variant, the requests
  {
    path: "/stock-alerts",
    component: () => import(/* webpackChunkName: "stock-alerts" */ "../views/StockAlerts/index.vue"),
    meta: { requiresAuth: true, panel: "stockAlerts" },
    children: [
      {
        path: "",
        name: "StockAlertsDemand",
        component: () => import(/* webpackChunkName: "stock-alerts" */ "../views/StockAlerts/StockAlertsDemand.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "stock_alerts.demand",
          panel: "stockAlerts",
          area: AREAS.STOCK_ALERTS_SUBSCRIPTIONS,
        },
      },
      {
        path: "subscriptions",
        name: "StockAlertsSubscriptions",
        component: () =>
          import(/* webpackChunkName: "stock-alerts" */ "../views/StockAlerts/StockAlertsSubscriptions.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "stock_alerts.subscriptions",
          panel: "stockAlerts",
          area: AREAS.STOCK_ALERTS_SUBSCRIPTIONS,
        },
      },
    ],
  },

  // Emails panel
  {
    path: "/emails",
    component: () =>
      import(/* webpackChunkName: "emails" */ "../views/Emails/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "emails",
    },
    children: [
      {
        path: "",
        name: "EmailsDashboard",
        component: () =>
          import(/* webpackChunkName: "emails" */ "../views/Emails/EmailsDashboard.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "emails.dashboard",
          panel: "emails",
          area: AREAS.EMAIL_TEMPLATES,
        },
      },
      {
        path: "channels/:channelPk",
        name: "EmailChannelEdit",
        component: () =>
          import(/* webpackChunkName: "emails" */ "../views/Emails/EmailChannelEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "emails.channel",
          panel: "emails",
          area: AREAS.EMAIL_TEMPLATES,
        },
      },
      {
        path: "lang-configs/:pk",
        name: "EmailLangConfigEdit",
        component: () =>
          import(/* webpackChunkName: "emails" */ "../views/Emails/EmailLangConfigEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "emails.lang_config",
          panel: "emails",
          area: AREAS.EMAIL_TEMPLATES,
        },
      },
      {
        path: "templates/:emailType",
        name: "EmailTemplateList",
        component: () =>
          import(/* webpackChunkName: "emails" */ "../views/Emails/EmailTemplateList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "emails.template_types",
          panel: "emails",
          area: AREAS.EMAIL_TEMPLATES,
        },
      },
      {
        path: "templates/:emailType/:pk",
        name: "EmailTemplateEdit",
        component: () =>
          import(/* webpackChunkName: "emails" */ "../views/Emails/EmailTemplateEdit.vue"),
        meta: {
          crumbParent: "EmailTemplateList",
          requiresAuth: true,
          titleKey: "emails.edit_template",
          panel: "emails",
          area: AREAS.EMAIL_TEMPLATES,
        },
      },
    ],
  },

  // FAQ panel
  {
    path: "/faq",
    component: () =>
      import(/* webpackChunkName: "faq" */ "../views/Faq/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "faq",
    },
    children: [
      {
        path: "",
        redirect: "/faq/groups",
      },
      {
        path: "groups",
        name: "FaqGroups",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/GroupList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.groups",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "groups/create",
        name: "FaqGroupCreate",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/GroupEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.create_group",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "groups/:id",
        name: "FaqGroupDetail",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/GroupEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.group_detail",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "items",
        name: "FaqItems",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/ItemList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.items",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "items/create",
        name: "FaqItemCreate",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/ItemEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.create_item",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "items/:id",
        name: "FaqItemDetail",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/ItemEdit.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.item_detail",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
      {
        path: "duplicates",
        name: "FaqDuplicates",
        component: () =>
          import(/* webpackChunkName: "faq" */ "../views/Faq/DuplicateReport.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "faq.duplicates",
          panel: "faq",
          area: AREAS.FAQ_FAQ,
        },
      },
    ],
  },

  // Pricing panel
  {
    path: "/pricing",
    component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/index.vue"),
    meta: { requiresAuth: true, panel: "pricing" },
    children: [
      { path: "", redirect: "/pricing/prices" },
      {
        path: "prices",
        name: "PmPriceList",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/PriceList.vue"),
        meta: { requiresAuth: true, titleKey: "pm.prices", panel: "pricing", area: AREAS.PRICEMANAGER_PRICES },
      },
      {
        path: "prices/:sku",
        name: "PmPriceDetail",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/PriceDetail.vue"),
        meta: { requiresAuth: true, titleKey: "pm.price_detail", panel: "pricing", area: AREAS.PRICEMANAGER_PRICES },
      },
      {
        path: "tax-classes",
        name: "PmTaxClassList",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/TaxClassList.vue"),
        meta: { requiresAuth: true, titleKey: "pm.tax_classes", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
      {
        path: "tax-classes/create",
        name: "PmTaxClassCreate",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/TaxClassDetail.vue"),
        meta: { requiresAuth: true, titleKey: "pm.create_tax_class", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
      {
        path: "tax-classes/:idx",
        name: "PmTaxClassDetail",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/TaxClassDetail.vue"),
        meta: { requiresAuth: true, titleKey: "pm.tax_class_detail", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
      {
        path: "channels",
        name: "PmChannelList",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/ChannelList.vue"),
        meta: { requiresAuth: true, titleKey: "pm.channels", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
      {
        path: "channels/create",
        name: "PmChannelCreate",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/ChannelDetail.vue"),
        meta: { requiresAuth: true, titleKey: "pm.create_channel", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
      {
        path: "channels/:idx",
        name: "PmChannelDetail",
        component: () => import(/* webpackChunkName: "pricing" */ "../views/PriceManager/ChannelDetail.vue"),
        meta: { requiresAuth: true, titleKey: "pm.channel_detail", panel: "pricing", area: AREAS.PRICEMANAGER_SETTINGS },
      },
    ],
  },

  // PriceFighter panel
  {
    path: "/pricefighter",
    component: () => import(/* webpackChunkName: "pricefighter" */ "../views/PriceFighter/index.vue"),
    meta: { requiresAuth: true, panel: "pricefighter" },
    children: [
      { path: "", redirect: "/pricefighter/gap" },
      {
        path: "gap",
        name: "PfGapTable",
        component: () => import(/* webpackChunkName: "pricefighter" */ "../views/PriceFighter/GapTable.vue"),
        meta: { requiresAuth: true, titleKey: "pricefighter.gap_table", panel: "pricefighter", area: AREAS.PRICEFIGHTER_DECISIONS },
      },
      {
        path: "strategies",
        name: "PfStrategies",
        component: () => import(/* webpackChunkName: "pricefighter" */ "../views/PriceFighter/Strategies.vue"),
        meta: { requiresAuth: true, titleKey: "pricefighter.strategies", panel: "pricefighter", area: AREAS.PRICEFIGHTER_RULES },
      },
      {
        path: "history",
        name: "PfDecisionHistory",
        component: () => import(/* webpackChunkName: "pricefighter" */ "../views/PriceFighter/DecisionHistory.vue"),
        meta: { requiresAuth: true, titleKey: "pricefighter.history", panel: "pricefighter", area: AREAS.PRICEFIGHTER_DECISIONS },
      },
    ],
  },

  // Atlas panel (formerly Suppliers — django-atlas replaces django-suppliers)
  {
    path: "/atlas",
    component: () =>
      import(/* webpackChunkName: "atlas" */ "../views/Atlas/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "atlas",
    },
    children: [
      {
        path: "",
        redirect: "/atlas/list",
      },
      {
        path: "list",
        name: "SourceList",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/SourceList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "atlas.list_title",
          panel: "atlas",
          area: AREAS.ATLAS_SOURCES,
        },
      },
      {
        // Cross-source dashboard (RealProducts with auto-EAN link history)
        path: "auto-matched",
        name: "SuppliersAutoMatched",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/AutoMatched.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "atlas.auto_matched.title",
          panel: "atlas",
          area: AREAS.ATLAS_PRODUCTS,
        },
      },
      {
        // Operator triage UI for find_duplicates_by_ean groups
        path: "duplicates",
        name: "SuppliersDuplicates",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/Duplicates.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "atlas.duplicates.title",
          panel: "atlas",
          area: AREAS.ATLAS_PRODUCTS,
        },
      },
      {
        // Cross-source review queue — folded in from the former standalone Supplier Review panel
        path: "review",
        name: "SupplierReview",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/Review/SupplierReview.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "atlas.review.title",
          panel: "atlas",
          area: AREAS.ATLAS_PRODUCTS,
        },
      },
      {
        // Single-box text/image search across PIM + atlas fingerprints
        path: "find",
        name: "AtlasFind",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/Find.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "lookup.find.title",
          panel: "atlas",
          area: AREAS.LOOKUP_SEARCH,
          // Optional django-lookup backend module — the view calls its
          // search/check API and must stay dormant without it.
          module: "lookup",
        },
      },
      {
        path: ":idx",
        name: "SourceDetail",
        component: () =>
          import(/* webpackChunkName: "atlas" */ "../views/Atlas/SourceDetail.vue"),
        meta: {
          navParent: "/atlas/list",
          requiresAuth: true,
          titleKey: "atlas.detail_title",
          panel: "atlas",
          area: AREAS.ATLAS_SOURCES,
        },
      },
    ],
  },

  // Legacy redirect: Supplier Review was folded into the Suppliers/Atlas panel.
  // Function form preserves query params (e.g. ?mode=, ?sp_id=) across the redirect.
  {
    path: "/supplier-review",
    redirect: (to) => ({ path: "/atlas/review", query: to.query }),
  },

  // Legacy redirect: Suppliers panel was renamed to Atlas (django-suppliers -> django-atlas).
  // Function form preserves the sub-path and query params (e.g. /suppliers/list -> /atlas/list).
  {
    path: "/suppliers/:pathMatch(.*)*",
    redirect: (to) => ({
      path: `/atlas/${to.params.pathMatch.join("/")}`,
      query: to.query,
    }),
  },

  // CRM (django-leads + todo): the pipeline opens the panel; a company card shows the company list beside it at a desk
  {
    path: "/crm",
    component: () =>
      import(/* webpackChunkName: "leads" */ "../views/Leads/index.vue"),
    meta: { requiresAuth: true, panel: "leads" },
    children: [
      // the panel root; the guard sends an older leads (or none) to its fallback, Tasks
      { path: "", redirect: "/crm/deals/board" },
      {
        path: "today",
        name: "LeadsToday",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Today.vue"),
        meta: { requiresAuth: true, titleKey: "leads.today.title", panel: "leads", page: true },
      },
      {
        path: "reports",
        name: "LeadsReports",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Reports.vue"),
        meta: { requiresAuth: true, titleKey: "leads.reports.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", moduleVersion: OUTBOUND, page: true, desktop: true, desktopBack: { name: "LeadsDealsBoard", labelKey: "leads.desktop_only.back_pipeline" } },
      },
      {
        path: "history",
        name: "LeadsHistory",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/History.vue"),
        meta: { requiresAuth: true, titleKey: "leads.journal.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", moduleVersion: OUTBOUND, page: true, desktop: true, desktopBack: { name: "LeadsDealsBoard", labelKey: "leads.desktop_only.back_pipeline" } },
      },
      // Sales funnel F13: the team's activity per person and day (a phone gets one card per person)
      {
        path: "reports/team",
        name: "LeadsTeamActivity",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/TeamActivity.vue"),
        meta: { requiresAuth: true, titleKey: "leads.team.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true },
      },
      {
        path: "companies",
        name: "LeadsCompanies",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/CompanyList.vue"),
        meta: { requiresAuth: true, titleKey: "leads.companies.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", page: true },
      },
      {
        path: "companies/new",
        name: "LeadsCompanyNew",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/CompanyNew.vue"),
        meta: { requiresAuth: true, titleKey: "leads.add.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads" },
      },
      {
        path: "companies/:id",
        name: "LeadsThread",
        component: () =>
          import(/* webpackChunkName: "leads" */ "../views/Leads/Company.vue"),
        meta: { requiresAuth: true, titleKey: "leads.company.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", crumbParent: "LeadsCompanies" },
      },
      {
        path: "deals",
        name: "LeadsDeals",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Deals.vue"),
        meta: { requiresAuth: true, titleKey: "leads.pipeline.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", moduleVersion: OUTBOUND, page: true },
      },
      {
        path: "deals/board",
        name: "LeadsDealsBoard",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/DealsBoard.vue"),
        meta: { requiresAuth: true, titleKey: "leads.pipeline.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", moduleVersion: OUTBOUND, page: true },
      },
      {
        path: "deals/:id(\\d+)",
        name: "LeadsDeal",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Deal.vue"),
        meta: { requiresAuth: true, titleKey: "leads.deal.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsDealsBoard" },
      },
      {
        path: "board",
        name: "LeadsBoard",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Board.vue"),
        meta: { requiresAuth: true, titleKey: "leads.board.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", desktop: true },
      },
      {
        path: "import",
        name: "LeadsImport",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Import.vue"),
        meta: { requiresAuth: true, titleKey: "leads.import.title", panel: "leads", area: AREAS.LEADS_COMPANIES, module: "leads", desktop: true, desktopBack: { name: "LeadsCompanies", labelKey: "leads.desktop_only.back_companies" }, crumbParent: "LeadsCompanies" },
      },
      // Settings: the sales sections (SETTINGS_HUBS.leads), each its own route, shown only when its backend is on
      { path: "stages", redirect: "/crm/settings/stages" },
      {
        path: "settings",
        name: "LeadsSettings",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Settings.vue"),
        meta: { requiresAuth: true, titleKey: "nav.leads_settings", panel: "leads", page: true },
      },
      {
        path: "settings/stages",
        name: "LeadsStages",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Stages.vue"),
        meta: { requiresAuth: true, titleKey: "leads.stages.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", page: true },
      },
      {
        path: "settings/deal-stages",
        name: "LeadsDealStages",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/DealStages.vue"),
        meta: { requiresAuth: true, titleKey: "leads.deal_stages.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsSettings" },
      },
      { path: "settings/lead-types", redirect: "/crm/settings/company-types" },
      {
        path: "settings/company-types",
        name: "LeadsLeadTypes",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/LeadTypes.vue"),
        meta: { requiresAuth: true, titleKey: "leads.lead_types.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", page: true },
      },
      {
        path: "settings/custom-fields",
        name: "LeadsCustomFields",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/CustomFieldsSettings.vue"),
        meta: { requiresAuth: true, titleKey: "leads.fields.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsSettings" },
      },
      {
        path: "settings/scoring",
        name: "LeadsScoring",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Scoring.vue"),
        meta: { requiresAuth: true, titleKey: "leads.scoring.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsSettings" },
      },
      {
        path: "settings/rules",
        name: "LeadsRules",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Rules.vue"),
        meta: { requiresAuth: true, titleKey: "leads.rules.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsSettings" },
      },
      // The intel analysis profile; sales funnel F8: the company attributes its findings fill
      {
        path: "settings/analysis",
        name: "LeadsAnalysisProfile",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/AnalysisProfile.vue"),
        meta: { requiresAuth: true, titleKey: "leads.analysis.title", panel: "leads", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsSettings" },
      },
    ],
  },

  // Outreach (django-communicator): Inbox as the left column, Review/Thread on the right at >= 1024 px; the route names
  // are the ones of the CRM screens they were (LeadsInbox, CommunicatorTemplates …), so every push by name holds
  {
    path: "/outreach",
    component: () =>
      import(/* webpackChunkName: "leads" */ "../views/Leads/index.vue"),
    meta: { requiresAuth: true, panel: "outreach" },
    children: [
      { path: "", redirect: "/outreach/inbox" },
      {
        path: "inbox",
        name: "LeadsInbox",
        component: () =>
          import(/* webpackChunkName: "leads" */ "../views/Leads/Inbox.vue"),
        meta: { requiresAuth: true, titleKey: "leads.inbox.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONVERSATIONS, module: "communicator" },
      },
      {
        path: "inbox/:id",
        name: "LeadsReview",
        component: () =>
          import(/* webpackChunkName: "leads" */ "../views/Leads/Review.vue"),
        meta: { requiresAuth: true, titleKey: "leads.review.title", panel: "outreach", area: AREAS.COMMUNICATOR_REVIEW, module: "communicator", noBottomBar: true },
      },
      // A thread by id — the screen of a conversation that belongs to no company, reached from the Inbox and the bell
      { path: "conversations", redirect: "/outreach/inbox" },
      {
        path: "conversations/:id",
        name: "LeadsConversation",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Conversation.vue"),
        meta: { requiresAuth: true, titleKey: "leads.inbox.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONVERSATIONS, module: "communicator" },
      },
      {
        path: "approvals",
        name: "LeadsApprovals",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Approvals.vue"),
        meta: { requiresAuth: true, titleKey: "leads.approvals.title", panel: "outreach", area: AREAS.COMMUNICATOR_REVIEW, module: "communicator", moduleVersion: OUTBOUND, page: true },
      },
      // Sequences | Templates | Texts: one entry, three route tabs (OUTREACH_SEQUENCES_TABS)
      {
        path: "sequences",
        name: "CommunicatorSequences",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/SequenceList.vue"),
        meta: { requiresAuth: true, titleKey: "communicator.sequences.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", page: true },
      },
      {
        path: "sequences/templates",
        name: "CommunicatorTemplates",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/TemplateList.vue"),
        meta: { requiresAuth: true, titleKey: "communicator.templates.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", page: true },
      },
      {
        path: "sequences/templates/:id",
        name: "CommunicatorTemplateEdit",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/TemplateEdit.vue"),
        meta: { requiresAuth: true, titleKey: "communicator.template.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", page: true, crumbParent: "CommunicatorTemplates" },
      },
      {
        path: "sequences/texts",
        name: "CommunicatorTexts",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/SequenceTexts.vue"),
        meta: { requiresAuth: true, titleKey: "outreach.sequences.tabs.texts", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", page: true },
      },
      // Sales funnel F5: results of every template version (a backend without `results/` shows an empty state)
      {
        path: "sequences/results",
        name: "CommunicatorResults",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/Results.vue"),
        meta: { requiresAuth: true, titleKey: "outreach.sequences.tabs.results", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", page: true },
      },
      // Settings: the sending sections (SETTINGS_HUBS.outreach); also the panel's access fallback. Without communicator
      // it is the fallback refused by the module gate: Home, never an empty hub.
      {
        path: "settings",
        name: "OutreachSettings",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Settings.vue"),
        meta: { requiresAuth: true, titleKey: "nav.leads_settings", panel: "outreach", module: "communicator", page: true },
      },
      {
        path: "settings/mailboxes",
        name: "LeadsMailboxes",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/Mailboxes.vue"),
        meta: { requiresAuth: true, titleKey: "leads.mailboxes.title", panel: "outreach", area: AREAS.COMMUNICATOR_SETTINGS, module: "communicator", moduleVersion: OUTBOUND, page: true, crumbParent: "OutreachSettings" },
      },
      {
        path: "settings/mailboxes/:id",
        name: "LeadsMailboxEdit",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/MailboxEdit.vue"),
        meta: { requiresAuth: true, titleKey: "leads.mailbox.title", panel: "outreach", area: AREAS.COMMUNICATOR_SETTINGS, module: "communicator", moduleVersion: OUTBOUND, page: true, crumbParent: "LeadsMailboxes" },
      },
      {
        path: "settings/sending",
        name: "CommunicatorSettings",
        component: () => import(/* webpackChunkName: "communicator" */ "../views/Communicator/Settings.vue"),
        meta: { requiresAuth: true, titleKey: "communicator.settings.title", panel: "outreach", area: AREAS.COMMUNICATOR_SETTINGS, module: "communicator", page: true, crumbParent: "OutreachSettings" },
      },
      {
        path: "settings/sending-health",
        name: "LeadsSendingHealth",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/SendingHealth.vue"),
        meta: { requiresAuth: true, titleKey: "leads.health.title", panel: "outreach", area: AREAS.COMMUNICATOR_SETTINGS, module: "communicator", moduleVersion: OUTBOUND, page: true, crumbParent: "OutreachSettings" },
      },
      {
        path: "settings/do-not-contact",
        name: "LeadsDoNotContact",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/DoNotContact.vue"),
        meta: { requiresAuth: true, titleKey: "leads.dnc.title", panel: "outreach", area: AREAS.COMMUNICATOR_SETTINGS, module: "communicator", moduleVersion: OUTBOUND, page: true, crumbParent: "OutreachSettings" },
      },
      {
        path: "settings/reply-classification",
        name: "LeadsReplyClassification",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/ReplyClassification.vue"),
        meta: { requiresAuth: true, titleKey: "leads.classify.title", panel: "outreach", area: AREAS.COMMUNICATOR_CONTENT, module: "communicator", moduleVersion: OUTBOUND, page: true, crumbParent: "OutreachSettings" },
      },
      {
        path: "settings/automatic-moves",
        name: "LeadsAutomaticMoves",
        component: () => import(/* webpackChunkName: "leads" */ "../views/Leads/AutomaticMoves.vue"),
        meta: { requiresAuth: true, titleKey: "leads.moves.title", panel: "outreach", area: AREAS.LEADS_SETTINGS, module: "leads", moduleVersion: OUTBOUND, page: true, crumbParent: "OutreachSettings" },
      },
    ],
  },

  // Old addresses keep working: path rest, query and hash carry over (MOVED_PATHS).
  ...MOVED_PATHS.map(([from, to, tail = ""]) => ({ path: from + tail, redirect: movedTo(from, to) })),

  // Enrichment review panel (etap-06 / etap-06b): Proposals | Runs, two tabs of one screen
  {
    path: "/enrichment",
    name: "EnrichmentReview",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentReview/index.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.review.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },
  {
    path: "/enrichment/runs",
    name: "EnrichmentRuns",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentReview/RunsPage.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.review.tabs.runs",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },

  // Picture checks: the verdicts of the comfy workers (enrichment >= 2.5.0), a third Review tab
  {
    path: "/enrichment/checks",
    name: "EnrichmentChecks",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentReview/ComfyResults.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.checks.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
      module: "enrichment",
      moduleVersion: "2.5.0",
    },
  },

  // Full-screen editor of one long text proposal (contract A3 § 1)
  {
    path: "/enrichment/edit/:proposalId",
    name: "EnrichmentProposalEditor",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentReview/ProposalEditor.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.editor.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },

  // AI Studio: workflow runs step by step (contract A4 § 6)
  {
    path: "/enrichment/studio",
    name: "EnrichmentStudio",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentStudio/RunList.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.studio.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },
  {
    path: "/enrichment/studio/:uid",
    name: "EnrichmentStudioRun",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentStudio/RunView.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.studio.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },

  // Enricher → Settings: the company profile and memory (contract A4 § 2–§ 3), AI templates (contract A3 § 4) and
  // spawn rules (etap-13), each a tab of one screen
  // `/enrichment/settings` (the menu entry) opens the first tab the user can read: Profile needs the profile area,
  // narrower than the proposals one. Never rendered: beforeEnter always moves on.
  {
    path: "/enrichment/settings",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentProfile/ProfilePage.vue"),
    meta: { requiresAuth: true, panel: "enricher" },
    beforeEnter: firstSettingsTab,
  },
  {
    path: "/enrichment/settings/profile",
    name: "EnrichmentProfile",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentProfile/ProfilePage.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.profile.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROFILE,
    },
  },
  {
    path: "/enrichment/settings/memory",
    name: "EnrichmentMemory",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentMemory/MemoryList.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.memory.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROFILE,
    },
  },
  {
    path: "/enrichment/settings/templates",
    name: "EnrichmentTemplates",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentTemplates/TemplateList.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.templates.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
    },
  },
  {
    path: "/enrichment/settings/templates/new",
    name: "EnrichmentTemplateCreate",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentTemplates/TemplateEdit.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.templates.create",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
      crumbParent: "EnrichmentTemplates",
    },
  },
  {
    path: "/enrichment/settings/templates/:key",
    name: "EnrichmentTemplateEdit",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentTemplates/TemplateEdit.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.templates.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_PROPOSALS,
      crumbParent: "EnrichmentTemplates",
    },
  },
  {
    path: "/enrichment/settings/spawn-rules",
    name: "EnrichmentSpawnRules",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentSpawnRules/SpawnRuleList.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.spawn_rules.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_RULES,
    },
  },
  {
    path: "/enrichment/settings/spawn-rules/new",
    name: "EnrichmentSpawnRuleCreate",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentSpawnRules/SpawnRuleEdit.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.spawn_rules.create",
      panel: "enricher",
      area: AREAS.ENRICHMENT_RULES,
      crumbParent: "EnrichmentSpawnRules",
    },
  },
  {
    path: "/enrichment/settings/spawn-rules/:key",
    name: "EnrichmentSpawnRuleEdit",
    component: () =>
      import(/* webpackChunkName: "enrichment" */ "../views/EnrichmentSpawnRules/SpawnRuleEdit.vue"),
    meta: {
      requiresAuth: true,
      titleKey: "enrichment.spawn_rules.title",
      panel: "enricher",
      area: AREAS.ENRICHMENT_RULES,
      crumbParent: "EnrichmentSpawnRules",
    },
  },

  // The old Enricher menu (one entry per screen) became Review | Studio | Settings: old deep links land on the same
  // screens, their query kept (`?task=` of a run, `?channel=` of a profile)
  { path: "/enrichment/tasks", redirect: (to) => ({ name: "EnrichmentRuns", query: to.query }) },
  { path: "/enrichment/profile", redirect: (to) => ({ name: "EnrichmentProfile", query: to.query }) },
  { path: "/enrichment/memory", redirect: (to) => ({ name: "EnrichmentMemory", query: to.query }) },
  { path: "/enrichment/templates", redirect: (to) => ({ name: "EnrichmentTemplates", query: to.query }) },
  { path: "/enrichment/templates/new", redirect: (to) => ({ name: "EnrichmentTemplateCreate", query: to.query }) },
  { path: "/enrichment/templates/:key", redirect: (to) => ({ name: "EnrichmentTemplateEdit", params: to.params, query: to.query }) },
  { path: "/enrichment/spawn-rules", redirect: (to) => ({ name: "EnrichmentSpawnRules", query: to.query }) },
  { path: "/enrichment/spawn-rules/new", redirect: (to) => ({ name: "EnrichmentSpawnRuleCreate", query: to.query }) },
  { path: "/enrichment/spawn-rules/:key", redirect: (to) => ({ name: "EnrichmentSpawnRuleEdit", params: to.params, query: to.query }) },

  // Translation Jobs
  {
    path: "/translation-jobs",
    component: () =>
      import(/* webpackChunkName: "translation" */ "../views/TranslationDashboard/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "translation",
    },
    children: [
      {
        path: "",
        name: "TranslationDashboard",
        component: () =>
          import(/* webpackChunkName: "translation" */ "../views/TranslationDashboard/Dashboard.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "translation.jobs",
          panel: "translation",
        },
      },
    ],
  },

  // Promo panel
  {
    path: "/promo",
    component: () =>
      import(/* webpackChunkName: "promo" */ "../views/Promo/index.vue"),
    meta: {
      requiresAuth: true,
      panel: "promo",
    },
    children: [
      {
        path: "",
        redirect: "/promo/list",
      },
      {
        path: "list",
        name: "PromoList",
        component: () =>
          import(/* webpackChunkName: "promo" */ "../views/Promo/PromoList.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "nav.promo_list",
          panel: "promo",
          area: AREAS.CHECKOUT_DISCOUNTS,
        },
      },
      {
        path: "create",
        name: "PromoCreate",
        component: () =>
          import(/* webpackChunkName: "promo" */ "../views/Promo/PromoEdit.vue"),
        meta: {
          navParent: "/promo/list",
          requiresAuth: true,
          titleKey: "promo.create_rule",
          panel: "promo",
          area: AREAS.CHECKOUT_DISCOUNTS,
        },
      },
      {
        path: "voucher/:pk",
        name: "VoucherDetail",
        component: () =>
          import(/* webpackChunkName: "promo" */ "../views/Promo/VoucherDetail.vue"),
        meta: {
          navParent: "/promo/list",
          requiresAuth: true,
          titleKey: "promo.voucher_title",
          panel: "promo",
          area: AREAS.CHECKOUT_DISCOUNTS,
          // The view fetches /api/checkout-voucher/* on mount — without the
          // module the route must not resolve even when the panel is enabled.
          module: "checkout_voucher",
        },
      },
      {
        path: ":id",
        name: "PromoDetail",
        component: () =>
          import(/* webpackChunkName: "promo" */ "../views/Promo/PromoEdit.vue"),
        meta: {
          navParent: "/promo/list",
          requiresAuth: true,
          titleKey: "promo.edit_rule",
          panel: "promo",
          area: AREAS.CHECKOUT_DISCOUNTS,
        },
      },
    ],
  },

  // Stock Management
  {
    path: "/stock",
    component: () => import(/* webpackChunkName: "stock" */ "../views/Stock/index.vue"),
    meta: { requiresAuth: true, panel: "stock" },
    children: [
      { path: "", redirect: "/stock/manage" },
      {
        path: "manage",
        name: "StockManage",
        component: () => import(/* webpackChunkName: "stock" */ "../views/Stock/WarehouseStockTable.vue"),
        meta: { requiresAuth: true, titleKey: "stock.manage", panel: "stock", area: AREAS.QMS_STOCK },
      },
    ],
  },

  // Access panel (django-access): roles, staff, groups, applications and their tokens, audit
  {
    path: "/access",
    component: () => import(/* webpackChunkName: "access" */ "../views/Access/index.vue"),
    meta: { requiresAuth: true, panel: "access" },
    children: [
      { path: "", redirect: "/access/roles" },
      {
        path: "roles",
        name: "AccessRoles",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/RoleList.vue"),
        meta: { requiresAuth: true, titleKey: "access.roles.title", panel: "access", area: AREAS.ACCESS_MANAGE },
      },
      {
        path: "roles/new",
        name: "AccessRoleCreate",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/RoleDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "access.roles.create",
          panel: "access",
          area: AREAS.ACCESS_MANAGE,
          navParent: "/access/roles",
        },
      },
      {
        path: "roles/:key",
        name: "AccessRoleDetail",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/RoleDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "access.roles.detail",
          panel: "access",
          area: AREAS.ACCESS_MANAGE,
          navParent: "/access/roles",
        },
      },
      {
        path: "staff",
        name: "AccessStaff",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/StaffList.vue"),
        meta: { requiresAuth: true, titleKey: "access.staff.title", panel: "access", area: AREAS.ACCESS_MANAGE },
      },
      {
        path: "staff/:id(\\d+)",
        name: "AccessStaffDetail",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/StaffDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "access.staff.detail",
          panel: "access",
          area: AREAS.ACCESS_MANAGE,
          navParent: "/access/staff",
        },
      },
      {
        path: "groups",
        name: "AccessGroups",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/GroupList.vue"),
        meta: { requiresAuth: true, titleKey: "access.groups.title", panel: "access", area: AREAS.ACCESS_MANAGE },
      },
      {
        path: "applications",
        name: "AccessApplications",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/ApplicationList.vue"),
        meta: { requiresAuth: true, titleKey: "access.applications.title", panel: "access", area: AREAS.ACCESS_MANAGE },
      },
      {
        path: "applications/new",
        name: "AccessApplicationCreate",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/ApplicationDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "access.applications.create",
          panel: "access",
          area: AREAS.ACCESS_MANAGE,
          navParent: "/access/applications",
        },
      },
      {
        path: "applications/:id(\\d+)",
        name: "AccessApplicationDetail",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/ApplicationDetail.vue"),
        meta: {
          requiresAuth: true,
          titleKey: "access.applications.detail",
          panel: "access",
          area: AREAS.ACCESS_MANAGE,
          navParent: "/access/applications",
        },
      },
      {
        path: "audit",
        name: "AccessAudit",
        component: () => import(/* webpackChunkName: "access" */ "../views/Access/AuditList.vue"),
        meta: { requiresAuth: true, titleKey: "access.audit.title", panel: "access", area: AREAS.ACCESS_MANAGE },
      },
    ],
  },

  // Change password (authenticated)
  {
    path: "/change-password",
    name: "ChangePassword",
    component: () =>
      import(/* webpackChunkName: "auth" */ "../views/ChangePassword/ChangePassword.vue"),
    meta: {
      requiresAuth: true,
      fullscreen: true,
    },
  },

  // Password reset (from email link — no auth required)
  {
    path: "/sso/callback",
    name: "SsoCallback",
    component: () =>
      import(/* webpackChunkName: "auth" */ "../views/SsoCallback/SsoCallback.vue"),
    meta: {
      requiresAuth: false,
    },
  },
  {
    path: "/password-reset",
    name: "PasswordReset",
    component: () =>
      import(/* webpackChunkName: "auth" */ "../views/PasswordReset/PasswordReset.vue"),
    meta: {
      requiresAuth: false,
    },
  },

  // Redirects for old paths
  { path: "/gallery", redirect: "/pages/gallery" },
  { path: "/content-sets", redirect: "/pages/content-sets" },
  { path: "/doc", redirect: "/pages/doc" },
  { path: "/docs", redirect: "/pages/doc" },
  { path: "/content", redirect: "/pages/content" },
  { path: "/layout-extender", redirect: "/pages/layout-extender" },

  // Any unknown address: the not-found page inside the shell, with the side menu of the panel its first segment names.
  {
    path: "/:pathMatch(.*)*",
    name: "NotFound",
    component: () => import(/* webpackChunkName: "not-found" */ "../views/NotFound/NotFound.vue"),
    meta: { requiresAuth: true, titleKey: "not_found.page_title" },
  },
];

// The panel whose root starts with the same first segment as `path` ("/crm/x" → leads), null outside every panel.
function panelOfPath(path) {
  const segment = (value) => value.split("/")[1];
  return panels.find((panel) => segment(panel.root) === segment(path))?.idx ?? null;
}

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

// A route whose module is absent goes to its panel root; the root itself goes to the panel
// fallback (CRM: Tasks), and the fallback home — never a loop.
function moduleFallback(panel, path) {
  if (path === panel?.root) return panel.fallback || "/";
  if (path === panel?.fallback) return "/";
  return panel?.root || "/";
}

router.beforeEach(async (to) => {
  // the not-found page takes the panel of its address (set on every navigation: the record is the same for all)
  if (to.name === "NotFound") to.meta.panel = panelOfPath(to.path);
  // Allow unauthenticated routes (password reset)
  if (to.meta?.requiresAuth === false) return true;

  const panel = to.meta?.panel;
  if (panel) {
    const munin = useMuninStore();
    const userStore = useUserStore();
    // The token is there from the first step of a login: the login re-runs this guard before it leaves the wall.
    const signedIn = userStore.isAuth || Boolean(userStore.token);

    // Wait for Munin data if user is authenticated but modules not yet loaded
    if (signedIn && !munin.loaded) {
      await munin.ensureLoaded();
    }

    if (!munin.isPanelEnabled(panel)) {
      return "/";
    }
    // Routes tied to an optional backend module (meta.module) stay dormant
    // when the module is absent, even if their panel is enabled.
    const module = to.meta?.module;
    const version = to.meta?.moduleVersion;
    if (module && (!munin.isModuleEnabled(module) || (version && !munin.isModuleAtLeast(module, version)))) {
      return moduleFallback(panels.find((p) => p.idx === panel), to.path);
    }
    if (signedIn && !(await canReadRoute(to, panel))) {
      return accessFallback(to, panel);
    }
  }
  return true;
});

// A refused panel root (the Home card, the sidebar leaf) opens the panel's first readable page, else the panel's
// fallback (CRM: Tasks, readable with any CRM area; Outreach: the settings hub, which lists only readable sections);
// anything else goes Home, which names the panel — unless the permissions failed to load (Home says that instead).
function accessFallback(to, panel) {
  const access = useAccessStore();
  const root = panels.find((p) => p.idx === panel);
  const landing = [root?.root, root?.fallback].includes(to.path) && firstReadableEntry(panel);
  if (landing) return { path: landing.route, query: landing.query };
  if (root?.fallback && to.path === root.root) return root.fallback;
  if (access.status !== "error") access.deniedPanel = panel;
  return "/";
}

// The panel's first nav entry whose page the user can read, judged by the sidebar's own filter (module, version,
// area), so the landing is never a page the module gate sends back to the root. The PIM quality probe is not asked
// here (`qualityAvailable: true`): its screen redirects itself on an old backend.
function firstReadableEntry(panel) {
  const munin = useMuninStore();
  const access = useAccessStore();
  const entries = buildNavRoutes().map((entry) => ({ ...entry, area: router.resolve(entry.route).meta?.area }));
  const ctx = { panel, qualityAvailable: true, isDesktop: true, canRead: access.can };
  return filterNavRoutes(entries, { ...ctx, isModuleEnabled: munin.isModuleEnabled, isModuleAtLeast: munin.isModuleAtLeast }).find(
    (entry) => entry.area
  );
}

// The Enricher Settings tab to open: the first one the user can read (the first one when none, the guard refuses it).
async function firstSettingsTab() {
  const access = useAccessStore();
  await access.ensureLoaded();
  const tabs = ENRICHMENT_SETTINGS_TABS.sections.map(({ route }) => ({ name: route }));
  return tabs.find((tab) => access.can(router.resolve(tab).meta.area)) || tabs[0];
}

// django-access: read on the route's area, or on any area of its panel when the route carries none.
async function canReadRoute(to, panel) {
  const access = useAccessStore();
  await access.ensureLoaded();
  const area = to.meta?.area;
  return area ? access.can(area) : access.canAny(panels.find((p) => p.idx === panel)?.areas);
}

export default router;
