import process from 'node:process'
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: [
    '@unocss/nuxt',
    '@nuxt/eslint',
    '@vueuse/nuxt',
    '@nuxtjs/color-mode',
  ],
  css: [
    '@/assets/css/common.css',
    '@/assets/css/dark.css',
  ],
  eslint: {
    config: {
      standalone: false,
    },
  },
  colorMode: {
    classSuffix: '', // 配合 UnoCSS，不需要后缀（默认是 -mode）
    preference: 'system',
    fallback: 'light',
  },
  // 开启内置的加载进度条
  spaLoadingTemplate: true, // 可选：提升首屏加载体验
  app: {
    // 配置页面跳转时的顶部进度条
    pageTransition: { name: 'page', mode: 'out-in' },
  },
  // Nuxt 4 / 3.8+ 推荐写法
  router: {
    options: {
      scrollBehaviorType: 'smooth',
    },
  },
  future: { compatibilityVersion: 4 },
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET, // 登记私钥
  },
})
