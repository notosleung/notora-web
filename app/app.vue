<template>
  <!-- <NuxtLoadingIndicator
    color="repeating-linear-gradient(to right,#4ade80 0%,#2dd4bf 50%,#06b6d4 100%)"
    :height="2"
    :throttle="0"
    :duration="2000"
  /> -->
  <NuxtLoadingIndicator
    color="repeating-linear-gradient(to right,#cbd5e1 0%,#d1d5db 50%,#d4d4d8 100%)"
    :height="2"
    :throttle="0"
    :duration="2000"
  />
  <NuxtRouteAnnouncer />
  <Toast />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
