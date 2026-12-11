// The editor's name of a builder config option (`config_option.*` in the locales): `<prop>_<value>` first, for values
// that only mean something with their prop (margin "true" / "false"), then the value alone ("full_width",
// "section-text"). "" when neither is translated: the caller falls back to the config's own label or the raw value.
// `t` is the app's $t, which returns the key itself for a missing translation.
export function configOptionLabel(t, value, prop = null) {
  const keys = prop ? [`config_option.${prop}_${value}`, `config_option.${value}`] : [`config_option.${value}`];
  for (const key of keys) {
    const label = t(key);
    if (label !== key) return label;
  }
  return "";
}

// The locale entry `key`, else `fallback` (a client config's own label), else the key: a client prop or config that
// the locales do not know reads with its config label instead of "prop.<name>".
export function translatedLabel(t, key, fallback = null) {
  const translated = t(key);
  return translated !== key ? translated : fallback || key;
}

// One item of a section's settings summary: "Wyrównanie kafelka: Lewo", but an option that already names its prop
// stands alone ("Szerokość treści", not "Szerokość: Szerokość treści"; "Z marginesem").
export function configSummaryItem(propLabel, valueLabel) {
  if (!propLabel) return valueLabel;
  return valueLabel.toLocaleLowerCase().includes(propLabel.toLocaleLowerCase()) ? valueLabel : `${propLabel}: ${valueLabel}`;
}

// prop -> value -> the client config's own label of that option, from the `_for` option lists of the core and optional
// configs: a section or tile type (`core_type`) or a list value the locales do not know reads with its config label
// ("Slider", "yes") instead of the value read out. The first label of a value wins: options repeat per variant.
export function clientOptionLabels(configs = []) {
  const labels = {};
  for (const { prop, _for } of configs) {
    const lists = Object.values(_for || {}).filter(Array.isArray);
    for (const { value, label } of lists.flat()) {
      if (!label || value === undefined) continue;
      labels[prop] ??= {};
      labels[prop][String(value)] ??= label;
    }
  }
  return labels;
}
