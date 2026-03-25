<template>
  <div title="ToggleTheme" @click="toggleDark">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { toggleDark } from '@/utils'

// const isDarkStore = useIsDarkStore()
</script>
