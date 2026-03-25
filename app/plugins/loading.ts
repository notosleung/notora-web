import { createApp } from 'vue'
import CommonLoading from '~/components/CommonLoading.vue'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('loading', {
    mounted(el, binding) {
      // 1. 确保父元素有定位，否则 Loading 遮罩会跑出来
      const style = window.getComputedStyle(el)
      if (style.position === 'static') {
        el.style.position = 'relative'
      }

      // 2. 创建 Loading 实例
      const app = createApp(CommonLoading)
      const instance = app.mount(document.createElement('div'))
      el.instance = instance
      el.loadingElement = instance.$el

      // 3. 根据初始值决定是否显示
      if (binding.value) {
        appendLoading(el)
      }
    },
    updated(el, binding) {
      if (binding.value !== binding.oldValue) {
        binding.value ? appendLoading(el) : removeLoading(el)
      }
    },
    unmounted(el) {
      removeLoading(el)
    },
  })
})

function appendLoading(el: any) {
  el.appendChild(el.loadingElement)
}

function removeLoading(el: any) {
  if (el.contains(el.loadingElement)) {
    el.removeChild(el.loadingElement)
  }
}
