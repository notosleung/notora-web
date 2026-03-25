<template>
  <div class="header">
    <!-- <NuxtLink to="/" class="logo" /> -->
    <div inline-block flex>
      <span v-if="user"><Greeting /><span>，</span><UserName :user="user" /></span>
      <span v-else>
        <span>未登录，请先</span>
        <NuxtLink to="/login" text-link>登录</NuxtLink>
        <span>/</span>
        <NuxtLink to="/register" text-link>注册</NuxtLink>
      </span>
    </div>
    <nav class="menu">
      <NuxtLink to="/" title="回首页">
        <div i-ri-home-smile-line />
      </NuxtLink>
      <!-- <a v-if="isLoggedIn" title="登出" @click="logout">
        <div i-ri-logout-box-line />
      </a> -->
      <a title="切换主题" @click="toggleDark">
        <div i-ri-sun-line dark:i-ri-moon-line />
      </a>
    </nav>
  </div>
</template>

<script setup lang="ts">
const { user } = useAuth()
</script>

<style scoped>

</style>
