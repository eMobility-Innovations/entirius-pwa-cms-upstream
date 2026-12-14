# Configuration System -- CMS Blueprint

JSON configs in `__client/` drive the builder UI dynamically. `__client/` is gitignored -- each deployment has its own.

## Auto-init

`__client_default/` (committed) contains skeleton configs. On `npm run serve` or `npm run build`, `scripts/init-client.js` copies missing files. Run `npm run init:client` manually to repair.

## Core Files

| File | Purpose |
|---|---|
| `__client/configs/__core_config.json` | Section/tile types (core_type, variant) |
| `__client/configs/__hidden_config.json` | Internal configs (doc_type, section_core_type) |
| `__client/configs/__optional_config.json` | Optional configs (grid layout, etc.) |
| `__client/configs/__config_options.json` | Config field definitions (max_tiles) |
| `__client/props/__props.json` | Property definitions |
| `__client/props/__props_handlers.json` | Maps prop types to components |
| `__client/props/__props_options.json` | Field config for complex props |
| `__client/configs/__enrichment_config.json` | Enrichment review: `enrichment.featureUnits` (`{ "<feature idx>": "<unit>" }`, units a number shows when the proposal states none, default `{}`) and `enrichment.sourceFeature` (`{ "idx": "...", "language": "en" }`, the feature the "Shop data" toggle reads, default `null` = toggle not rendered) |

## Key Concepts

**Configs:** Structural properties with `_for` targeting (`section_configs` or `tile_configs`).

**Props:** Content properties with controller types: `text`->BasicInput, `wysiwyg`->BasicWysiwyg, `dropdown`->Dropdown, `buttons`->ButtonsController, `images`->ImagesController, `group-fields`->GroupFieldsController, `date-picker`->BasicDatePicker, `video`->VideoController, `traced-image`->TracedImageController.

**Document Types:** `static-page`, `blog-post`, `product-rich-content`, `category-rich-content`, `header`.

## Variant System

Conditional visibility based on config values. Format: `"prop:value"` strings.

```json
// AND: all conditions in one array
"variants": [["doc_type:static-page", "core_type:section-hero"]]

// OR: multiple arrays
"variants": [["doc_type:static-page"], ["doc_type:blog-post"]]
```

Variant strings must EXACTLY match `prop:value` format. Typos cause silent failures.

## Adding New Section Type

1. Add option to `__core_config.json` `_for.section_configs` with `variants`
2. Add new type to existing props' `variants_group` in `__props.json`
3. Add optional configs in `__optional_config.json` if needed
4. Set `max_tiles` in `__config_options.json`
5. If tiles supported: add tile type to `__core_config.json` `_for.tile_configs`

## Adding New Prop

**Simple:**
```json
{ "prop": "subtitle", "type": "text", "label": "Subtitle", "__value": "",
  "_for": { "section_configs": [{ "variants_group": [["doc_type:static-page", "core_type:section-hero"]], "related_options": null }] } }
```

**Complex:** Same but with `"type": "group-fields"`, `"__value": []`, and `"related_options": "config-key"` pointing to `__props_options.json`.

A field of a group (`__props_options.json` `fields`) takes the same types, plus:

| Key | Effect |
|---|---|
| `"type": "group-fields"` + `"related_options": "<key>"` | a list inside each item (categories > questions > answers), edited in the item and saved with it |
| `"show_if": {"<field>": ["<value>", null]}` | the field shows while the item's `<field>` holds a listed value (`null` = the item has no such field); hidden and empty, it is not saved |
| `"exclusive": true` (switcher) | one item of the list at most has it on: saving an item with it on turns it off in the others |

The list names each item after its first filled `text` field. An item is edited on a copy, so a dropped edit leaves
the list as it was.

**Section name in the builder:** `"header_label": true` on a text prop shows its value next to the section type in the
section header (an editor-only name).

**Keys outside the config:** saving a section or tile from the drawer replaces the stored element; keys no config prop
knows (data of another editor, an older config) are kept unchanged.

## Traced Image Prop

`"type": "traced-image"` (handler `"traced-image": "TracedImageController"` in `__props_handlers.json`; a `__client/`
made before the handler existed needs that line added) stores the outline of a product traced in
the browser from a photo: `{ size, tolerance, silhouette, top, bottom }` (an SVG path, evenodd, on a `size` x `size`
artboard, and its top and bottom). The photo is another prop of the element, one library image: `related_options`
points to `{"image_prop": "image", "size": 800}` in `__props_options.json` (both optional, these are the defaults).
Picking the photo writes both props; a new photo clears and recomputes the outline, and the tolerance of the backdrop
colour (5-100) recomputes it on demand. The photo is read into a canvas, so the media host must send CORS headers.

## Video Prop

A prop of `"type": "video"` (handler `"video": "VideoController"` in `__props_handlers.json`; a `__client/` made before
the handler existed needs that line added) stores one video, also inside `group-fields`:

```json
{ "source": "library", "id": "intro-autumn" }
{ "source": "vimeo", "id": "123456789" }
{ "source": "youtube", "id": "aBcDeFgHi_1" }
```

`library` is a key of the video library (`/pages/videos`), offered only while the `video` module is on (Munin, or
`VUE_APP_MODULES=video` without Munin); without it the field offers Vimeo and YouTube and keeps a stored library value
read-only. A pasted Vimeo or YouTube link is saved as its id. The storefront resolves a library key through the public
video API (`GET /api/video/v2/videos/<key>/`: desktop, mobile and poster URLs); content never holds a file URL, so the
delivery host is a backend setting only. A second prop (for example `video_mobile`) gives a section its own mobile
video from Vimeo or YouTube; a library video has its mobile file already.

## Environment Validation

**Build-time:** `EnvCheckPlugin` in `vue.config.js` prints warnings for missing vars. A production build fails when
`VUE_APP_USERNAME` or `VUE_APP_PASSWORD` is set (`scripts/build-env.js`): every `VUE_APP_*` value is compiled into the
bundle, and the pair is for the dev server only (`.env.development.local`). It ships no source maps
(`productionSourceMap: false`).

**Runtime:** `src/utils/env-check.js` validates at import. Exports `envStatus = { valid, errors[], warnings[] }`.

**Fallback screen:** `src/components/EnvMissing.vue` renders when `envStatus.valid === false`.

**Adding new required env var:**
1. Add to `ENV_VARS` in `src/utils/env-check.js`
2. Add to `REQUIRED_ENV` in `vue.config.js`
3. Add to `.env.example`

## Builder Controllers

Vue components that handle configuration UI:

- **InputFieldController** - Text inputs
- **GroupFieldsController** - Repeatable field groups
- **ButtonsController** - Button configuration
- **ImagesController** - Image selection/upload
- **VideoController** - Video from the library, Vimeo or YouTube
- **TracedImageController** - A photo and the product outline traced from it

Located in: `src/configs/builder/components/`

## In-app Documentation

Additional documentation available in the app:

- Navigate to the `/pages/doc` route after login (`/doc` and `/docs` redirect there)
- Config system: `src/views/Docs/config_docs.md`
- Props system: `src/views/Docs/props_docs.md`
