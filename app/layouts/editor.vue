<template>
  <main class="writing-layout">
    <slot />
  </main>
</template>

<style>
body:has(.writing-layout) {
  min-height: 0;
  padding: 0;
}
</style>
