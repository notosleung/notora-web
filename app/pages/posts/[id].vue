<script setup lang="ts">
import type { Footers, ToolbarNames } from 'md-editor-v3'
import { debounce } from 'lodash-es'
import { MdEditor } from 'md-editor-v3'
import MdEditorPreview from '~/components/MdEditorPreview.vue'

import 'md-editor-v3/lib/style.css'
import '~/assets/css/prose.css'

/* 数据、逻辑部分 */
const route = useRoute()
const postId = ref(route.params.id)
const isNew = ref(postId.value === 'new')
const lastSaveTime = ref('')
const lastUpdatedAt = ref('')
const isDirty = ref(false)
const isConfirmed = ref(false)
const post = reactive({
  title: '',
  content: '',
})

// 是否登录
const { isLoggedIn } = useAuth()

// 获取数据
const { data, error, pending } = await useFetch(`/api/posts/${route.params.id}`, {
  // 仅当不是新建页面时才激活请求
  immediate: !isNew.value,
})
post.title = data.value?.title as string
post.content = data.value?.content as string
lastUpdatedAt.value = data.value?.updatedAt as string
lastSaveTime.value = `${formatDate(lastUpdatedAt.value, false)} ${formatTime(lastUpdatedAt.value)}`

// 自动保存逻辑
// 状态管理
const saveStatus = ref(isNew.value ? '未保存' : '已保存') // '未保存' | ''已保存' | '同步中...' | '编辑中...' | '保存失败'
const isSaving = ref(false)

// 核心保存函数
async function handleAutoSave() {
  if (!post.title.trim() && !post.content.trim())
    return

  isSaving.value = true
  saveStatus.value = '同步中...'

  try {
    let result

    if (isNew.value) {
      result = await $fetch('/api/posts', {
        method: 'POST',
        body: post,
      })
    }
    else {
      result = await $fetch(`/api/posts/${postId.value}`, {
        method: 'PATCH',
        body: post,
      })
    }

    // 第一次新建成功后的处理
    if (isNew.value && result.id) {
      // 将 URL 从 /posts/new 替换为 /posts/123
      window.history.replaceState({}, '', `/posts/${result.id}`)

      // 更新本地状态，确保后续自动保存走 PATCH 逻辑
      postId.value = String(result.id)
      isNew.value = false
    }
    lastUpdatedAt.value = result.updatedAt as string
    lastSaveTime.value = lastSaveTime.value = `${formatDate(lastUpdatedAt.value, false)} ${formatTime(lastUpdatedAt.value)}`
    saveStatus.value = '已保存'
  }
  catch (error) {
    saveStatus.value = '保存失败'
    console.error('自动保存异常:', error)
  }
  finally {
    isSaving.value = false
  }
}

// 创建防抖函数：用户停止输入 1200ms 后触发
const debouncedSave = debounce(handleAutoSave, 1200)

// 监听数据变化
watch(
  () => [post.title, post.content],
  () => {
    isDirty.value = true
    saveStatus.value = '编辑中...'
    if (isLoggedIn.value) {
      // 已登录的状态下才会自动保存
      debouncedSave()
    }
  },
)

/* 编辑器部分 */
const colorMode = useColorMode()
const theme = computed(() => colorMode.value === 'dark' ? 'dark' : 'light')
const toolbars: ToolbarNames[] = ['bold', 'italic', 'strikeThrough', 'title', '-', 'quote', 'unorderedList', 'orderedList', '-', 'codeRow', 'code', 'link', 'image', 'table', '-', 'revoke', 'next', '=', 'preview', 'catalog']
const footers: Footers[] = ['markdownTotal', 0, 1, '=', 'scrollSwitch']
// function customRender(html: string) {
//   // 给渲染出来的 HTML 外层套上 prose 类
//   return `<div class="post">${html}</div>`
// }

// 组件内路由守卫，离线状态下离开编辑器页面时，给出提醒：您尚未登录，离开此页面将导致编辑内容丢失。确定要离开吗？
onBeforeRouteLeave(() => {
  // 如果用户未登录，且内容已经修改
  if (!isLoggedIn.value && isDirty.value) {
    if (isConfirmed.value)
      return true
    isConfirmed.value = true
    // eslint-disable-next-line no-alert
    const answer = window.confirm('您尚未登录，离开此页面将导致编辑内容丢失。确定要离开吗？')

    if (!answer) {
      isConfirmed.value = false
      // 返回 false 或调用 abortNavigation() 来取消跳转
      return false
    }
  }
})

// 用 editor layout
definePageMeta({ layout: 'editor' })
</script>

<template>
  <div v-if="pending && !isNew" class="animate-pulse space-y-4">
    <div class="h-10 bg-gray-100 dark:bg-gray-800 rounded w-1/2" />
    <div class="h-64 bg-gray-50 dark:bg-gray-900 rounded w-full" />
  </div>

  <div v-else-if="error" class="text-center py-20">
    <div class="i-lucide-file-warning text-4xl mx-auto mb-4 text-gray-300" />
    <h2 class="text-xl font-bold mb-2">
      这篇笔记不见了
    </h2>
    <p class="text-gray-500 mb-6 text-sm">
      可能已被删除，或者你没有查看权限。
    </p>
    <NuxtLink to="/" class="text-link">
      回到首页
    </NuxtLink>
  </div>
  <div v-else class="w-screen-2xl mx-auto px-6 flex flex-col h-[calc(100vh-216px)]">
    <input
      v-model="post.title"
      name="title"
      class="w-full text-2xl font-bold bg-transparent border-none outline-none mb-4"
      placeholder="输入标题..."
    >
    <ClientOnly>
      <MdEditor
        id="notora-editor"
        v-model="post.content"
        :footers="footers"
        :theme="theme"
        :preview-component="MdEditorPreview"
        :toolbars="toolbars"
        preview-theme="none"
        class="notora-md-editor flex-1 min-h-0 page-prose"
      >
        <template #defFooters>
          <MdEditorSaveStatus :save-status="saveStatus" />
          <MdEditorSaveTime v-if="isLoggedIn && saveStatus !== '未保存'" :date="formatDate(lastUpdatedAt, false)" :time="formatTime(lastUpdatedAt)" />
        </template>
      </MdEditor>
    </ClientOnly>
    <NuxtLink :to="isLoggedIn ? '/' : '/login?redirect=/posts/new'" text-link w-fit mt-4>
      {{ isLoggedIn ? '返回列表' : '返回登录' }}
    </NuxtLink>
  </div>
</template>

<style>
/* 调整 md-editor 的高度和边框，让它融入页面 */
.notora-md-editor {
  height: 100% !important;
  /* --md-bk-color: transparent !important;  */
}
</style>
