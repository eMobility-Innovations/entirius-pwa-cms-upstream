<template>
  <div class="flex-column gap-5 jc-sb">
    <nav
      class="flex ai-ct jc-sb bg-raised pl-10 pr-10 pt-5 pb-5 t-secondary rounded-tl rounded-tr"
    >
      <p class="fw-600 fs-400 uppercase">
        {{ handyType.label ? handyType.label : $t("common.click") }}
      </p>
      <div class="flex ai-ct gap-5">
        <StatusBadge v-if="handy.isDirty" tone="warning" :dot="false" :label="$t('unsaved.changes')" />
        <FontAwesomeIcon :icon="$icons.close" class="pointer t-secondary" @click="requestClose" />
      </div>
    </nav>
    <div class="fg-1 pl-10 pr-10 ovy-auto pb-10">
      <div>
        <p class="fs-300 t-secondary">{{ $t("config.config_part") }}</p>
        <hr class="mv-2" />
        <div class="grid grid-col-4 gap-2 t-body">
          <template
            v-for="(
              {
                prop = null,
                label = null,
                __value = null,
                _for = null,
                hidden = false,
              },
              i
            ) in core_config"
          >
            <BasicSelect
              v-if="
                !hidden &&
                _for[processing_config_type] &&
                !option_visibility(
                  _for[processing_config_type].map(
                    ({ label = null, value = null, variants = null }) => {
                      return cores_dependency_check('options', {
                        label,
                        value,
                        variants,
                      });
                    }
                  )
                )
              "
              :floatingLabel="tConfig(prop, label)"
              :options="
                _for[processing_config_type].map(
                  ({ label = null, value = null, variants = null }) => {
                    const opt = cores_dependency_check('options', {
                      label,
                      value,
                      variants,
                    });
                    return { ...opt, label: tOption(value, prop) || opt.label };
                  }
                )
              "
              :modelValue="__value"
              @update:modelValue="
                set_config('core_config', { key: prop, value: $event });
                reset({ setter: prop, _in: 'core_config' });
                reset({ setter: null, _in: 'optional_config' });
              "
            />
          </template>
        </div>

        <hr class="mv-1" />
        <div class="grid grid-col-4 gap-2">
          <template
            v-for="(
              {
                prop = null,
                label = null,
                __value = null,
                _for = null,
                hidden = false,
              },
              i
            ) in optional_config"
          >
            <BasicSelect
              v-if="
                !hidden &&
                _for[processing_config_type] &&
                !option_visibility(
                  _for[processing_config_type].map(
                    ({ label = null, value = null, variants = null }) => {
                      return cores_dependency_check('options', {
                        label,
                        value,
                        variants,
                      });
                    }
                  )
                )
              "
              :floatingLabel="tConfig(prop, label)"
              :options="
                _for[processing_config_type].map(
                  ({ label = null, value = null, variants = null }) => {
                    const opt = cores_dependency_check('options', {
                      label,
                      value,
                      variants,
                    });
                    return { ...opt, label: tOption(value, prop) || opt.label };
                  }
                )
              "
              :modelValue="__value"
              @update:modelValue="
                set_config('optional_config', { key: prop, value: $event })
              "
              :style="prop === 'dye' ? 'grid-column: span 2' : null"
            />
          </template>
        </div>

        <p class="fs-300 t-secondary mt-5">
          {{ $t("config.props_handlers") }}
        </p>
        <hr class="mv-2" />
        <template
          v-for="(
            {
              prop = null,
              type = null,
              label = null,
              __value = null,
              _for = null,
            },
            i
          ) in core_properties"
        >
          <!-- SKU picker for product_sku and sku props -->
          <div
            v-if="
              props_handlers[type] === 'BasicInput' &&
              (prop === 'product_sku' || prop === 'sku') &&
              props_dependency_check('props', _for[processing_config_type])
            "
            class="mt-10"
          >
            <div class="flex ai-ct jc-sb mb-1">
              <p class="field-label">{{ tProp(prop, label) }}</p>
              <BasicButton
                v-if="skuPickerChannel"
                variant="ghost"
                size="sm"
                @click="skuManualMode = !skuManualMode"
              >
                {{ skuManualMode ? $t('builder.sku_switch_search') : $t('builder.sku_switch_manual') }}
              </BasicButton>
            </div>
            <!-- Search mode -->
            <EntitySearchPicker
              v-if="skuPickerChannel && !skuManualMode"
              :modelValue="__value"
              :displayValue="__value || ''"
              :fetchFn="productFetchFn"
              :placeholder="$t('builder.sku_search_placeholder')"
              @update:modelValue="
                core_properties = core_properties.map((property) => ({
                  ...property,
                  __value: property.prop === prop ? $event : property.__value,
                }))
              "
              @clear="
                core_properties = core_properties.map((property) => ({
                  ...property,
                  __value: property.prop === prop ? null : property.__value,
                }))
              "
            />
            <!-- Manual mode or no channel available -->
            <BasicInput
              v-if="!skuPickerChannel || skuManualMode"
              :modelValue="__value"
              @onFocusout="
                ($event) =>
                  (core_properties = core_properties.map((property) => ({
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  })))
              "
              class="rounded bg-base lh-base-elem fs-200"
            />
            <p v-if="skuPickerDisabledMsg && !skuManualMode" class="fs-200 t-muted mt-1">
              <FontAwesomeIcon :icon="$icons.info" class="mr-1" />
              {{ skuPickerDisabledMsg }}
            </p>
          </div>
          <FormField v-if="
              props_handlers[type] === 'BasicInput' &&
              prop !== 'product_sku' &&
              prop !== 'sku' &&
              props_dependency_check('props', _for[processing_config_type])
            " :label="tProp(prop, label)">
            <BasicInput
              :modelValue="__value"
              @onFocusout="
                ($event) =>
                  (core_properties = core_properties.map((property) => {
                    return {
                      ...property,
                      __value: property.prop === prop ? $event : property.__value,
                    };
                  }))
              "
              class="rounded bg-base mt-10 lh-base-elem fs-200"
            />
          </FormField>
          <div
            v-if="
              props_handlers[type] === 'BasicWysiwyg' &&
              props_dependency_check('props', _for[processing_config_type])
            "
          >
            <p class="mb-1 mt-5 fs-200" v-if="label">{{ tProp(prop, label) }}</p>
            <BasicWysiwyg
              class="b-default rounded p-2 bg-base fs-200"
              @onFocusout="
                ($event) =>
                  (core_properties = core_properties.map((property) => {
                    return {
                      ...property,
                      __value:
                        property.prop === prop ? $event : property.__value,
                    };
                  }))
              "
              :body="__value"
            />
          </div>
          <ImagesController
            class="fs-200 mt-5"
            v-if="
              props_handlers[type] === 'ImagesController' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :value="__value"
            :label="tProp(prop, label)"
            @onChange="
              ($event) =>
                (core_properties = core_properties.map((property) => {
                  return {
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  };
                }))
            "
          />
          <VideoController
            class="fs-200 mt-5"
            v-if="
              props_handlers[type] === 'VideoController' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :value="__value"
            :label="tProp(prop, label)"
            @onChange="
              ($event) =>
                (core_properties = core_properties.map((property) => {
                  return {
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  };
                }))
            "
          />
          <!-- The traced photo is another field of the element (`image_prop` of the options, "image" by default). -->
          <TracedImageController
            class="fs-200 mt-5"
            v-if="
              props_handlers[type] === 'TracedImageController' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :value="__value"
            :label="tProp(prop, label)"
            :config="propOptions(_for[processing_config_type])"
            :image="propValue(tracedImageProp(_for[processing_config_type]))"
            @onChange="setProp(prop, $event)"
            @onImageChange="setProp(tracedImageProp(_for[processing_config_type]), $event)"
          />
          <ButtonsController
            class="fs-200 mt-5"
            v-if="
              props_handlers[type] === 'ButtonsController' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :configName="
              props_dependency_check('options', _for[processing_config_type])
            "
            :key="`${props_dependency_check(
              'options',
              _for[processing_config_type]
            )}`"
            :config="
              props_options[
                props_dependency_check('options', _for[processing_config_type])
              ]
            "
            :value="__value"
            :label="tProp(prop, label)"
            @onChange="
              ($event) =>
                (core_properties = core_properties.map((property) => {
                  return {
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  };
                }))
            "
          />

          <GroupFieldsController
            class="fs-200 mt-5"
            v-if="
              props_handlers[type] === 'GroupFieldsController' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :value="__value"
            :label="tProp(prop, label)"
            :configName="
              props_dependency_check('options', _for[processing_config_type])
            "
            :key="`${props_dependency_check(
              'options',
              _for[processing_config_type]
            )}`"
            :config="
              props_options[
                props_dependency_check('options', _for[processing_config_type])
              ]
            "
            @onChange="
              ($event) =>
                (core_properties = core_properties.map((property) => {
                  return {
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  };
                }))
            "
          />

          <FormField
            v-if="
              props_handlers[type] === 'BasicDatePicker' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :key="`${props_dependency_check(
              'options',
              _for[processing_config_type]
            )}`"
            class="fs-200 mt-5"
            :label="tProp(prop, label)"
          >
            <BasicDatePicker
              :model-value="__value"
              :config="
                props_options[
                  props_dependency_check('options', _for[processing_config_type])
                ]
              "
              @update:model-value="
                ($event) =>
                  (core_properties = core_properties.map((property) => {
                    return {
                      ...property,
                      __value: property.prop === prop ? $event : property.__value,
                    };
                  }))
              "
            />
          </FormField>

          <StanceSwitcher
            v-if="
              props_handlers[type] === 'StanceSwitcher' &&
              props_dependency_check('props', _for[processing_config_type])
            "
            :value="__value"
            :label="tProp(prop, label)"
            :config="
              props_options[
                props_dependency_check('options', _for[processing_config_type])
              ]
            "
            @onChange="
              ($event) =>
                (core_properties = core_properties.map((property) => {
                  return {
                    ...property,
                    __value: property.prop === prop ? $event : property.__value,
                  };
                }))
            "
            :key="`${props_dependency_check(
              'options',
              _for[processing_config_type]
            )}`"
          />
        </template>
      </div>
    </div>
    <div
      class="grid grid-col-3 rtl-direction bg-raised pl-10 pr-10 pt-2 pb-2"
    >
      <BasicButton
        variant="primary"
        class="rounded fs-200 w-100 jc-ct"
        @click="pass_asset({})"
      >
        {{ $t('common.save') }}
      </BasicButton>
    </div>
  </div>
</template>
<script>
import { configOptionLabel, translatedLabel } from "@/utils/configOptionLabel";
import { useNotifyStore } from "@/stores/notify";
import { useHandyStore } from "@/stores/handy";
import {
  buildSettedConfigsValues,
  checkCoresDependency,
  checkPropsDependency,
  isAllOptionsDisabled,
} from "@/composables/useVariantMatching";
import { useProductFetch } from "@/composables/useEntityFetch";

// A field value worth saving: `false` and 0 are choices ("no" of a yes / no list), an empty text or list is not.
const hasValue = (value) =>
  value === false || value === 0 || (Boolean(value) && !(Array.isArray(value) && !value.length));
// Keys the builder adds to the drawer's defaults as context, never part of the edited element.
const CONTEXT_KEYS = new Set(["doc_type", "section_core_type", "reset"]);
export default {
  setup() {
    const notify = useNotifyStore();
    const handy = useHandyStore();
    return { notify, handy };
  },
  data() {
    return {
      type: null,
      props_handlers: null,
      props_options: null,
      core_config: null,
      optional_config: null,
      hidden_config: null,
      core_properties: null,
      processing_config_type: "section_configs",
      skuManualMode: false,
      initialSnapshot: null,
      kept_values: {},
    };
  },

  beforeUnmount() {},
  computed: {
    defaults() {
      return this.handy.defaults;
    },
    options() {
      return this.handy.options;
    },
    handyType() {
      return this.handy.handyType;
    },
    skuPickerChannel() {
      const ch = this.defaults?.__channels || [];
      return ch.length === 1 ? ch[0] : null;
    },
    skuPickerDisabledMsg() {
      const ch = this.defaults?.__channels || [];
      if (ch.length === 0) return this.$t("builder.sku_assign_channel");
      if (ch.length > 1) return this.$t("builder.sku_narrow_channel");
      return null;
    },
    productFetchFn() {
      if (!this.skuPickerChannel) return null;
      return useProductFetch(this.skuPickerChannel);
    },
  },
  watch: {
    defaults() {
      if (this.core_config) {
        this.load_configs();
      }
    },
    core_config: { deep: true, handler() { this.checkDirty(); } },
    optional_config: { deep: true, handler() { this.checkDirty(); } },
    core_properties: { deep: true, handler() { this.checkDirty(); } },
  },
  methods: {
    takeSnapshot() {
      this.initialSnapshot = this.getValuesSnapshot();
    },
    getValuesSnapshot() {
      const extract = (arr) =>
        (arr || []).map(({ prop, __value }) => [prop, JSON.stringify(__value)]);
      return JSON.stringify([
        ...extract(this.core_config),
        ...extract(this.optional_config),
        ...extract(this.core_properties),
        JSON.stringify(this.kept_values),
      ]);
    },
    checkDirty() {
      if (!this.initialSnapshot) return;
      this.handy.isDirty = this.getValuesSnapshot() !== this.initialSnapshot;
    },
    requestClose() {
      if (this.handy.isDirty) {
        this.$parent.showUnsavedConfirm = true;
        return;
      }
      this.pass_asset({ reset: true });
      this.open_Handykit({ typeId: false });
    },
    open_Handykit(params) {
      this.handy.open_Handykit(params);
    },
    pass_Asset(asset) {
      this.handy.pass_Asset(asset);
    },
    // The editor's name of a config or a prop: its locale entry, else the `label` of the client config entry.
    tConfig(prop, label = null) {
      return translatedLabel(this.$t, "config." + prop, label);
    },
    // "" for an untranslated option (numeric dye / variant values): the caller falls back to the config's label.
    tOption(value, prop) {
      return configOptionLabel(this.$t, value, prop);
    },
    tProp(prop, label = null) {
      return translatedLabel(this.$t, "prop." + prop, label);
    },
    async load_configs() {
      try {
        const client = process.env.VUE_APP_CLIENT || "__client";

        // const coreConfig = await import(`@/../${client}/configs/__core_config`);

        const [
          hiddenConfig,
          coreConfig,
          optionalConfig,
          coreProps,
          propsOptions,
          propsHandlers,
        ] = await Promise.all([
          import(`@/../${client}/configs/__hidden_config`),
          import(`@/../${client}/configs/__core_config`),
          import(`@/../${client}/configs/__optional_config`),
          import(`@/../${client}/props/__props`),
          import(`@/../${client}/props/__props_options`),
          import(`@/../${client}/props/__props_handlers`),
        ]);

        // Assign the loaded modules to data properties
        this.hidden_config = hiddenConfig.default || hiddenConfig;
        this.core_config = coreConfig.default || coreConfig;
        this.optional_config = optionalConfig.default || optionalConfig;
        this.core_properties = coreProps.default || coreProps;
        this.props_options = propsOptions.default || propsOptions;
        this.props_handlers = propsHandlers.default || propsHandlers;

        this.set_configs({});
      } catch (error) {
        console.error("Failed to load configs:", error);
        this.notify.spawnNotification({
          title: this.$t("notifications.error"),
          msg: this.$t("notifications.config_load_error"),
          type: "negative",
        });
      }
    },
    reset({ setter = null, _in = "core_config" }) {
      let _cores = [...this[_in]];

      const _index = !setter
        ? 0
        : _cores.map(({ prop = null }) => prop).indexOf(setter) + 1;

      _cores = _cores.map(({ __value, ...config }, index) => {
        return {
          ...config,
          __value: index < _index ? __value : null,
        };
      });

      this[_in] = _cores;
    },
    set_config(config_type = "core_config", { key = null, value = null }) {
      const _config = [...this[config_type]].map(
        ({ prop, __value, ...rest }) => {
          let _c = {
            prop,
            __value,
            ...rest,
          };

          if (key === prop) {
            _c.__value = value;
          }
          return _c;
        }
      );

      this[config_type] = _config;
    },
    option_visibility(options) {
      return isAllOptionsDisabled(options);
    },
    cores_dependency_check(
      check_type = "options",
      { label = null, value = null, variants = null }
    ) {
      const settedValues = buildSettedConfigsValues({
        hidden_config: this.hidden_config,
        core_config: this.core_config,
        optional_config: this.optional_config,
      });

      return checkCoresDependency(settedValues, check_type, {
        label,
        value,
        variants,
      });
    },
    props_dependency_check(check_type = "props", __dependencys = null) {
      const settedValues = buildSettedConfigsValues({
        hidden_config: this.hidden_config,
        core_config: this.core_config,
        optional_config: this.optional_config,
      });

      return checkPropsDependency(settedValues, check_type, __dependencys);
    },
    pass_asset({ reset = false }) {
      const full_config = [
        ...this["core_config"],
        ...this["core_properties"],
        ...this["optional_config"],
      ];

      const _config = full_config.reduce((o, { prop = null, __value }) => {
        if (!hasValue(__value)) return o;
        o[prop] = __value;
        return o;
      }, {});

      this.handy.isDirty = false;
      this.pass_Asset({
        ...this.kept_values,
        ..._config,
        reset,
      });
      if (!reset)
        this.notify.spawnNotification({
          title: this.$t("notifications.success"),
          msg: this.$t("notifications.applied"),
          type: "informative",
        });
      this.open_Handykit({});
    },
    // The edited element's keys that no config field knows (another editor's data, an older config): saving replaces
    // the element, so they ride along unchanged instead of being dropped with it.
    unknownKeys() {
      const configs = [this.hidden_config, this.core_config, this.optional_config, this.core_properties];
      const known = new Set(configs.flatMap((config) => config || []).map(({ prop }) => prop));
      return Object.fromEntries(
        Object.entries(this.defaults || {}).filter(([key]) => !known.has(key) && !key.startsWith("__") && !CONTEXT_KEYS.has(key))
      );
    },
    propOptions(dependencies) {
      return this.props_options?.[this.props_dependency_check("options", dependencies)] || {};
    },
    tracedImageProp(dependencies) {
      return this.propOptions(dependencies).image_prop || "image";
    },
    // A field's value, a config field's or one the element keeps outside the config.
    propValue(prop) {
      const field = (this.core_properties || []).find((property) => property.prop === prop);
      return field ? field.__value : this.kept_values[prop] ?? null;
    },
    setProp(prop, value) {
      if ((this.core_properties || []).some((property) => property.prop === prop)) {
        this.core_properties = this.core_properties.map((property) =>
          property.prop === prop ? { ...property, __value: value } : property
        );
        return;
      }
      const { [prop]: _, ...kept } = this.kept_values;
      this.kept_values = value === null || value === undefined ? kept : { ...kept, [prop]: value };
      this.checkDirty();
    },
    async set_configs({ type = "init" }) {
      const _defaults = this.defaults;
      const _options = this.options;
      const { config_type = null, prevent_configuration = null } = _options || {};

      this.processing_config_type = config_type;
      this.prevent_configuration = prevent_configuration;

      this.kept_values = this.unknownKeys();
      if (!_defaults) return;
      const _configs = [
        "hidden_config",
        "core_config",
        "optional_config",
        "core_properties",
      ];

      _configs.forEach((c_name) => {
        const _config = [...this[c_name]];
        this[c_name] = _config.map(
          ({ prop = null, __value = null, ...rest }) => {
            return {
              prop,
              ...rest,
              __value: hasValue(_defaults?.[prop]) ? _defaults[prop] : __value,
            };
          }
        );
      });
    },
  },
  async created() {
    await this.load_configs();
    this.$nextTick(() => this.takeSnapshot());
  },
};
</script>
