<script setup lang="ts">
import '~/assets/css/prose.css'

defineProps<{
  html: string
  id?: string
  className?: string
}>()
</script>

<template>
  <div class="prose" v-html="html" />
</template>
