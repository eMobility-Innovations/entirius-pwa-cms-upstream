<template>
  <div class="group-fields-preview">
    <BasicSelect
      :model-value="null"
      :placeholder="`groups (${value.length})`"
      :options="value.map((obj, index) => ({ label: summary(obj), value: index }))"
    />
  </div>
</template>

<script>
// One item read out: "key: value | ". A nested list counts its items; a long text is cut.
const shortValue = (value) => {
  if (Array.isArray(value)) return `(${value.length})`;
  if (typeof value === "string" && value.length > 10) return value.substring(0, 10);
  return value;
};

export default {
  props: {
    value: {
      type: [Array],
      required: true,
    },
  },
  methods: {
    summary(obj) {
      return Object.entries(obj || {}).reduce((str, [key, value]) => `${str}${key}: ${shortValue(value)} | `, "");
    },
  },
};
</script>
