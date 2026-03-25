<template>
  <NormalFooterToolbar>
    <span>{{ saveStatus }}</span>
  </NormalFooterToolbar>
</template>

<script setup>
import { NormalFooterToolbar } from 'md-editor-v3'

defineProps({
  saveStatus: String,
})
</script>
