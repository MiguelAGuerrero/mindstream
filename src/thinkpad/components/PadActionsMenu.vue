<script setup>
// The quick actions on a pad's card (the document list and the Open dialog):
// Rename and Delete. Opened by its ⋯ button, or by a long press on the card,
// which sets `open` from the parent. Delete is undone from the page's notice.
defineProps({
  open: { type: Boolean, default: false },
  /** The pad's name as the card shows it, for the button's label. */
  title: { type: String, default: "" },
});
const emit = defineEmits(["update:open", "rename", "delete"]);

function choose(what) {
  emit("update:open", false);
  emit(what);
}
</script>

<template>
  <v-menu
    :model-value="open"
    location="bottom end"
    @update:model-value="(v) => emit('update:open', v)"
  >
    <template #activator="{ props: menuProps }">
      <v-btn
        v-bind="menuProps"
        class="pad-actions__btn"
        icon="mdi-dots-vertical"
        variant="text"
        size="small"
        density="comfortable"
        :aria-label="`Actions for ${title || 'this pad'}`"
        @click.stop
        @pointerdown.stop
      />
    </template>
    <v-list density="compact" class="pad-actions__list">
      <v-list-item prepend-icon="mdi-pencil-outline" title="Rename" @click="choose('rename')" />
      <v-list-item prepend-icon="mdi-delete-outline" title="Delete" base-color="error" @click="choose('delete')" />
    </v-list>
  </v-menu>
</template>

<style scoped>
.pad-actions__btn {
  width: 36px !important;
  height: 36px !important;
}
</style>
