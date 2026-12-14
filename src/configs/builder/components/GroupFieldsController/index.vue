<template>
  <div>
    <div class="">
      <div class="flex jc-sb ai-ct mb-2">
        <p v-if="label">{{ label }}</p>
        <BasicTooltip
          v-if="value"
          class="t-accent fs-200"
          :text="$t('controllers.tooltip_select_group')"
          variant="help"
        >
        </BasicTooltip>
        <!-- Why the items menu is disabled: content, visible with hints off too. -->
        <p v-else class="t-muted fs-200 m-0">{{ $t('controllers.tooltip_add_group') }}</p>
      </div>
      <div class="flex gap-2">
        <BasicButton
          :variant="mode ? 'primary' : 'secondary'"
          class="rounded fs-200"
          data-testid="group-item-toggle"
          @click="mode ? on_clear() : (mode = 'add')"
        >
          {{ !mode ? $t('routes.set_new') : $t('common.close') }}
        </BasicButton>

        <BasicMenu class="fg-1" :label="$t('controllers.set_items')">
          <template #trigger>
            <BasicButton variant="secondary" class="w-100 fs-200" :disabled="!Boolean(value)">
              {{
                `${$t('controllers.set_items')} (${!value ? [].length : value.length}${
                  group_rules && group_rules.max ? `/${group_rules.max}` : `/${$t('controllers.unlimited')}`
                })`
              }}
            </BasicButton>
          </template>
          <template #panel>
            <div v-if="value && value.length">
              <draggable
                v-model="value_cp"
                ghost-class="bg-accent-fill"
                handle=".dropdown-leaf-group-fields-controller"
                :item-key="(_, idx) => `custom-dropdown-leaf-${idx}`"
              >
                <template #item="{ element, index: idx }">
                  <div
                    class="ph-2 flex jc-sb"
                    @click="
                      () => {
                        on_edit(idx);
                        force_refresh += force_refresh;
                      }
                    "
                  >
                    <p class="lc-1">{{ itemLabel(element, idx) }}</p>
                    <div class="grid grid-col-2 gap-1">
                      <IconButton
                        variant="danger"
                        size="sm"
                        icon="delete"
                        :label="$t('common.delete')"
                        data-testid="group-item-delete"
                        @click="delete_index = idx"
                      />
                      <p
                        class="t-muted dropdown-leaf-group-fields-controller"
                      >
                        {{ $t("controllers.drag") }}
                      </p>
                    </div>
                  </div>
                </template>
              </draggable>
            </div>
          </template>
        </BasicMenu>
      </div>
    </div>
    <div v-if="group && Object.keys(group).length && mode" class="mt-5">
      <div
        class="grid gap-2 ai-fe"
        :class="{
          'grid-col-1': Object.keys(group).length === 1,
          'grid-col-2': Object.keys(group).length === 2,
          'grid-col-3': Object.keys(group).length >= 3,
        }"
      >
        <div
          v-for="(field, key, index) in visibleFields"
          :class="{
            'gc-s-1 gc-e-4': ['BasicWysiwyg', 'VideoController', 'GroupFieldsController'].includes(
              props_handlers[field.type]
            ),
          }"
        >
          <FormField v-if="props_handlers[field.type] === 'BasicInput'" :label="tFieldLabel(key, field.label)" :key="`${force_refresh}-${index}`">
            <BasicInput
              v-model="group[key]"
              class="rounded bg-base mt-8 lh-base-elem"
            />
          </FormField>
          <div
            v-if="props_handlers[field.type] === 'BasicWysiwyg'"
            class="gc-1 gc-4"
          >
            <p class="mb-1">{{ tFieldLabel(key, field.label) }}</p>
            <BasicWysiwyg v-model="group[key]" :key="`wysiwyg-${key}`" />
          </div>
          <FormField v-if="props_handlers[field.type] === 'Dropdown'" :label="tFieldLabel(key, field.label)">
            <BasicSelect
              :model-value="group[key]"
              :options="field.options"
              @update:model-value="
                ($event) => {
                  group[key] = $event;
                  force_refresh += force_refresh;
                }
              "
              :key="`${force_refresh}-${index}`"
            />
          </FormField>
          <div v-if="props_handlers[field.type] === 'Switcher'">
            <p class="mb-1">{{ tFieldLabel(key, field.label) }}</p>
            <BasicSwitch
              class="mv-2"
              :model-value="group[key]"
              @update:model-value="
                (on) => {
                  group[key] = on;
                  force_refresh += force_refresh;
                }
              "
              :key="`${force_refresh}-${index}`"
            />
          </div>
          <!-- A group field of its own (a list in each item): it edits the item's list, the item's Save keeps it. -->
          <GroupFieldsController
            v-if="props_handlers[field.type] === 'GroupFieldsController'"
            class="b-default rounded p-2"
            :key="`nested-${key}-${editing}-${force_refresh}`"
            :config="props_options[field.related_options] || {}"
            :config-name="field.related_options"
            :value="group[key] || []"
            :label="tFieldLabel(key, field.label)"
            @onChange="group[key] = $event"
            @editing="nested_editing = { ...nested_editing, [key]: $event }"
          />
          <VideoController
            v-if="props_handlers[field.type] === 'VideoController'"
            :value="group[key]"
            :label="tFieldLabel(key, field.label)"
            @onChange="group[key] = $event"
          />
        </div>
      </div>
      <p v-if="innerEditing" class="t-muted fs-200 mt-5 mb-0" data-testid="group-inner-open">
        {{ $t("controllers.save_inner_first") }}
      </p>
      <BasicButton
        variant="secondary"
        class="rounded mt-5"
        :disabled="innerEditing"
        data-testid="group-item-save"
        @click="set_group({ ...group })"
      >
        {{ mode === 'add' ? $t('controllers.add_group') : $t('common.save') }}
      </BasicButton>
    </div>
    <ConfirmDialog
      tone="danger"
      :open="delete_index !== null"
      :title="$t('controllers.remove_group')"
      :confirm-label="$t('common.delete')"
      @confirm="on_delete(delete_index)"
      @cancel="delete_index = null"
    >
      <p>{{ $t("controllers.remove_group_msg") }}</p>
    </ConfirmDialog>
  </div>
</template>

<script>
import props_handlers from "@/../__client/props/__props_handlers";
import props_options from "@/../__client/props/__props_options";
import { useNotifyStore } from "@/stores/notify";
import draggable from "vuedraggable";
import { cloneDeep } from "lodash";
import { exclusiveFieldsApplied, fieldShown, groupItemTitle, withoutHiddenEmpty } from "./groupFields";
export default {
  name: "GroupFieldsController",
  emits: ["onChange", "editing"],
  setup() {
    const notify = useNotifyStore();
    return { notify };
  },
  props: {
    config: {
      type: [Object],
      required: true,
    },
    configName: {
      type: String,
      default: null,
    },
    value: {
      type: [Array, Object],
      default: () => [],
    },
    label: {
      type: [String],
      required: false,
    },
  },
  data() {
    return {
      props_handlers,
      props_options,
      mode: null,
      editing: null,
      group: null,
      group_rules: null,
      force_refresh: 1,
      delete_index: null,
      // Inner group fields with an item open: their edit is not in `group` until that item is saved.
      nested_editing: {},
    };
  },
  methods: {
    tFieldLabel(key, fallback) {
      if (!this.configName) return fallback;
      const i18nKey = `prop_option.${this.configName}.${key}`;
      const translated = this.$t(i18nKey);
      return translated !== i18nKey ? translated : fallback;
    },
    itemLabel(item, idx) {
      const title = groupItemTitle(this.config?.fields, item);
      const position = `${this.$t("controllers.position")}: ${idx + 1}`;
      return title ? `${position} · ${title}` : position;
    },
    on_clear() {
      const { fields = {}, group_rules = null } = this.config || {};
      this.group = Object.fromEntries(Object.keys(fields).map((key) => [key, null]));
      this.group_rules = group_rules;
      this.editing = null;
      this.nested_editing = {};
      this.force_refresh += this.force_refresh;
      this.mode = null;
    },
    // A new list every time: the edited value is the document's own data until the drawer applies it.
    set_group(group) {
      const _value = [...(this.value ?? [])];
      const { max = null } = this.group_rules || {};
      if (this.mode === "add" && max && _value.length >= max) {
        this.notify.spawnNotification({
          title: this.$t("controllers.max_group_size"),
          type: "negative",
        });
        return;
      }
      const item = withoutHiddenEmpty(this.config?.fields, group);
      const index = this.mode === "add" ? _value.push(item) - 1 : this.editing;
      _value[index] = item;

      this.$emit("onChange", exclusiveFieldsApplied(this.config?.fields, _value, index));
      this.on_clear();
    },
    // The item is edited on a copy: a dropped edit leaves the list as it was.
    on_edit(index) {
      const _group = this.value?.[index];
      if (!_group) {
        this.notify.spawnNotification({
          title: this.$t("notifications.error"),
          msg: this.$t("notifications.unexpected_error"),
          type: "negative",
        });
        return;
      }
      this.editing = index;
      this.nested_editing = {};
      this.group = cloneDeep(_group);
      this.mode = "edit";
    },
    on_delete(index) {
      this.delete_index = null;
      if (!this.value?.[index]) return;
      this.$emit("onChange", this.value.filter((_, idx) => idx !== index));
      this.on_clear();
    },
  },
  created() {
    this.on_clear();
  },
  // A rebuild by the outer item drops an open item without the `mode` watcher, so the outer Save must hear it here.
  beforeUnmount() {
    if (this.mode) this.$emit("editing", false);
  },
  watch: {
    mode(value) {
      this.$emit("editing", Boolean(value));
    },
  },
  computed: {
    innerEditing() {
      return Object.values(this.nested_editing).some(Boolean);
    },
    // A field with `show_if` shows only while the item's other field holds one of the listed values.
    visibleFields() {
      const fields = this.config?.fields || {};
      return Object.fromEntries(Object.entries(fields).filter(([, field]) => fieldShown(field, this.group)));
    },
    value_cp: {
      get: function () {
        return this.value;
      },
      set: function (changed_order) {
        this.$emit("onChange", changed_order);
      },
    },
  },
  components: {
    draggable,
  },
};
</script>
