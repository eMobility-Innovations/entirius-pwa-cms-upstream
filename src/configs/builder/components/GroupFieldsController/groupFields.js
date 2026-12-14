// Rules of a group field's items (`__props_options` entries): field visibility, the item's name in the list,
// the shape an item is saved with and fields only one item of the list may have on.

const TITLE_MAX = 40;

const isEmpty = (value) => value === null || value === undefined || value === "";

// `show_if: { <field>: [<value>, ...] }`: the field shows while the item's other field holds a listed value; null in
// the list matches an item without that field. A single value is read as a list of one.
export function fieldShown({ show_if = null } = {}, item = {}) {
  if (!show_if) return true;
  return Object.entries(show_if).every(([key, values]) => [values].flat().includes(item?.[key] ?? null));
}

// The item's first filled text field: "Position 2 · <title>" reads better than the position alone.
export function groupItemTitle(fields = {}, item = {}) {
  const key = Object.keys(fields).find((k) => fields[k].type === "text" && typeof item?.[k] === "string" && item[k].trim());
  if (!key) return "";
  const title = item[key].trim();
  return title.length > TITLE_MAX ? `${title.slice(0, TITLE_MAX)}…` : title;
}

// A field hidden by `show_if` and left empty is not saved: an item keeps only the fields of its kind.
export function withoutHiddenEmpty(fields = {}, item = {}) {
  return Object.fromEntries(
    Object.entries(item).filter(([key, value]) => !(fields[key] && !fieldShown(fields[key], item) && isEmpty(value)))
  );
}

// `exclusive: true`: one item of the list at most has the field on (the correct answer); turning it on in the item
// at `index` turns it off in the others.
export function exclusiveFieldsApplied(fields = {}, list = [], index = null) {
  const exclusive = Object.keys(fields).filter((key) => fields[key].exclusive && list[index]?.[key]);
  if (!exclusive.length) return list;
  return list.map((item, idx) => {
    if (idx === index || !exclusive.some((key) => item?.[key])) return item;
    return { ...item, ...Object.fromEntries(exclusive.map((key) => [key, false])) };
  });
}
