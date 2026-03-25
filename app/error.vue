<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps({
  error: Object as () => NuxtError,
})
</script>

<template>
  <div class="app-container">
    <Header />
    <main class="body-content" mx-auto max-w-170 pt-20 text-center>
      <h1>{{ props.error?.status }}</h1>
      <h2>{{ props.error?.statusText }}</h2>
      <NuxtLink to="/" text-link w-fit mx-auto mt-4>
        返回首页
      </NuxtLink>
    </main>
    <Footer />
  </div>
</template>
