<script setup lang="ts">
import type { User } from '~/types'

defineProps<{
  user: User
}>()

const { logout } = useAuth()
// const toast = useToast()

const isOpen = ref(false)
const dropdownRef = ref(null)

// 点击外部自动关闭
onClickOutside(dropdownRef, () => {
  isOpen.value = false
})

async function handleChangePwd() {
  isOpen.value = false
  await navigateTo('/change-password')
}
</script>

<template>
  <div ref="dropdownRef" class="relative inline-block">
    <span class="cursor-pointer" @click="isOpen = !isOpen">
      <span class="text-link text-black">{{ user.username }}</span>
      <div
        i-ri-arrow-down-s-line
        class="transition-transform duration-100 w-[1em] h-[1em]"
        :class="{ 'rotate-180': isOpen }"
      />
    </span>

    <Transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-75 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <div
        v-if="isOpen"
        class="username-dropdown absolute w-20 left-0 mt-0 origin-top-left z-10000 overflow-hidden"
      >
        <div class="mbs-1.5">
          <ul role="menu" class="username-dropdown-menu">
            <li role="menuitem" tabindex="0" class="username-dropdown-menu-item" @click="logout">
              退出登录
            </li>
            <li role="menuitem" tabindex="0" class="username-dropdown-menu-item" @click="handleChangePwd">
              修改密码
            </li>
          </ul>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.username-dropdown {
  background-color: var(--bg-color);
}
html.dark .username-dropdown {
  background-color: var(--bg-color-dark);
}
</style>
