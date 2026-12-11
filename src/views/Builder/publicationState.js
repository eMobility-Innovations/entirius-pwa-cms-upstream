// A document's state on the storefront, from the draft fields of the content API: `is_published` (a publication
// exists) and `is_up_to_date` (the draft equals the latest publication; a backend without the field reads as equal).
export const PUBLICATION_STATES = {
  published: { label: "builder.published", tone: "positive" },
  changed: { label: "builder.unpublished_changes", tone: "warning" },
  draft: { label: "builder.draft", tone: "info" },
};

export function publicationState({ is_published = false, is_up_to_date } = {}) {
  if (!is_published) return PUBLICATION_STATES.draft;
  return is_up_to_date === false ? PUBLICATION_STATES.changed : PUBLICATION_STATES.published;
}
