// VUE_APP_ENV_BANNER (optional): a label for a non-production deployment, e.g. "TEST — changes never reach the shop".
// Unset or blank: no banner and no title prefix, the CMS looks as it did before.
export const envBanner = () => (process.env.VUE_APP_ENV_BANNER || "").trim();
