<template>
  <div inline-block>
    {{ greeting }}
  </div>
</template>

<script setup lang="ts">
const greeting = useGreeting()
</script>

<style scoped>

</style>
