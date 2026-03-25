<script setup lang="ts">
const { toasts } = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="left-1/2 -translate-x-1/2" fixed top-8 z-9999 flex flex-col gap-3 items-center pointer-events-none>
      <TransitionGroup name="toast-fade">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="px-5 py-2.5 rounded-full shadow-lg backdrop-blur-md flex items-center gap-2 border pointer-events-auto"
          :class="[
            toast.type === 'success' ? 'bg-white/80 dark:bg-gray-900/80 border-green-600 text-green-600'
            : toast.type === 'error' ? 'bg-white/80 dark:bg-gray-900/80 border-red-600 text-red-600'
              : toast.type === 'loading' ? 'border-primary/20 text-primary bg-white/80 dark:bg-gray-900/80'
                : 'bg-white/80 dark:bg-gray-900/80 border-primary/20 text-primary',
          ]"
        >
          <div
            class="w-[1em] h-[1em]"
            :class="[
              toast.type === 'success' ? 'i-ri-checkbox-circle-line'
              : toast.type === 'error' ? 'i-ri-close-circle-line'
                : toast.type === 'loading' ? 'i-ri-loader-4-line animate-spin' : '',
            ]"
          />

          <span text-sm font-medium tracking-wide>{{ toast.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-fade-enter-active, .toast-fade-leave-active {
  transition: all 0.4s cubic-bezier(0.18, 0.89, 0.32, 1.28);
}
.toast-fade-enter-from {
  opacity: 0;
  transform: translateY(-20px) scale(0.9);
}
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}
</style>
