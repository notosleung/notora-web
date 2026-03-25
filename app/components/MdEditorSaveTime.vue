<template>
  <NormalFooterToolbar>
    最后保存于：
    <span>{{ date }}</span>
    <span>{{ time }}</span>
  </NormalFooterToolbar>
</template>

<script setup>
import { NormalFooterToolbar } from 'md-editor-v3'

defineProps({
  date: String,
  time: String,
})
</script>

<style scoped>
span {
  margin-right: 5px;
}
</style>
