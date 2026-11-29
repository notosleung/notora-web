<script setup lang="ts">
import type { ExposeParam, Footers, ToolbarNames } from 'md-editor-v3'
import { useEventListener, useMediaQuery, useMounted } from '@vueuse/core'
import { debounce } from 'lodash-es'
import { MdEditor } from 'md-editor-v3'
import MdEditorPreview from '~/components/MdEditorPreview.vue'
import { toggleDark } from '~/utils'

import 'md-editor-v3/lib/style.css'
import '~/assets/css/prose.css'

/* 数据、逻辑部分 */
const route = useRoute()
const postId = ref(route.params.id)
const isNew = ref(postId.value === 'new')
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
post.title = data.value?.title ?? ''
post.content = data.value?.content ?? ''
lastUpdatedAt.value = data.value?.updatedAt ?? ''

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
const editor = useTemplateRef<ExposeParam>('editor')
const isMounted = useMounted()
const isWide = useMediaQuery('(min-width: 960px)')
const canSplit = computed(() => isMounted.value && isWide.value)
const isMobile = computed(() => isMounted.value && !isWide.value)
const mobileSource = ref(false)
const showMobileNote = computed(() => isMobile.value && !mobileSource.value)
const MobileNoteEditor = defineAsyncComponent(() => import('~/components/MobileNoteEditor.vue'))
const mobileNotePanel = useTemplateRef<HTMLDivElement>('mobileNotePanel')
const mobileNoteEditor = useTemplateRef<{ revealCaret: () => void }>('mobileNoteEditor')
const modes = [
  { value: 'edit', label: '编辑', icon: 'i-ri-edit-line' },
  { value: 'split', label: '分屏', icon: 'i-ri-layout-column-line' },
  { value: 'preview', label: '预览', icon: 'i-ri-eye-line' },
] as const
const selectedMode = ref<(typeof modes)[number]['value']>()
const mode = computed(() => {
  if (!canSplit.value && selectedMode.value === 'split')
    return 'edit'
  return selectedMode.value ?? (canSplit.value ? 'split' : 'edit')
})
const toolbars: ToolbarNames[] = ['title', 'bold', 'italic', 'strikeThrough', '-', 'unorderedList', 'orderedList', 'quote', '-', 'link', 'image', 'codeRow', 'code', 'table', '-', 'revoke', 'next', '=', 'catalog']
const footers = computed<Footers[]>(() => mode.value === 'split'
  ? [0, '=', 'markdownTotal', 'scrollSwitch']
  : [0, '=', 'markdownTotal'])

watch([editor, mode], ([instance, view]) => {
  instance?.togglePreview(view === 'split')
  if (view === 'preview')
    instance?.togglePreviewOnly(true)
  if (view === 'preview' || !canSplit.value)
    instance?.toggleCatalog(false)
}, { flush: 'post' })

const writingPage = useTemplateRef<HTMLElement>('writingPage')
const hasTouchInput = useMediaQuery('(any-pointer: coarse)')
const visualViewport = import.meta.client ? window.visualViewport : null
const keyboardViewport = shallowRef<{ height: number, top: number }>()
const keyboardScrollHeight = ref<number>()
const keyboardNoteHeight = ref<number>()
let keyboardOpen = false
let restingHeight = 0
let viewportWidth = 0
let keyboardFrame = 0

function keepCaretInEditor() {
  if (!keyboardOpen)
    return
  if (showMobileNote.value) {
    mobileNoteEditor.value?.revealCaret()
    return
  }
  const view = editor.value?.getEditorView()
  if (!view?.hasFocus)
    return

  const scroller = view.scrollDOM
  const caret = view.coordsAtPos(view.state.selection.main.head)
  const { top, bottom } = scroller.getBoundingClientRect()
  if (caret && caret.bottom > bottom)
    scroller.scrollTop += Math.ceil(caret.bottom - bottom)
  else if (caret && caret.top < top)
    scroller.scrollTop -= Math.ceil(top - caret.top)
}

function updateKeyboardViewport() {
  if (!hasTouchInput.value || !visualViewport || visualViewport.scale !== 1) {
    keyboardOpen = false
    keyboardViewport.value = undefined
    keyboardScrollHeight.value = undefined
    keyboardNoteHeight.value = undefined
    return
  }

  const { height, width, pageTop } = visualViewport
  if (width !== viewportWidth) {
    viewportWidth = width
    restingHeight = 0
  }

  const active = document.activeElement
  const editing = active?.matches('.writing-title, #notora-note-body, .cm-content[contenteditable="true"]')
    && writingPage.value?.contains(active)
    ? active
    : null
  const heightLoss = Math.max(window.innerHeight, restingHeight) - height

  // 焦点与明显的高度变化一起用于识别软键盘，工具栏短暂接管焦点时继续跟踪视口。
  keyboardOpen = heightLoss >= 100 && Boolean(editing || keyboardOpen)
  if (keyboardOpen) {
    // iOS 可能平移可视视口，此时 offsetTop 仍可能返回 0。
    const top = Math.max(0, pageTop - window.scrollY)
    const bottom = top + height
    if (mobileNotePanel.value) {
      keyboardViewport.value = undefined
      keyboardScrollHeight.value = undefined
      keyboardNoteHeight.value = Math.max(0, Math.floor(bottom - mobileNotePanel.value.getBoundingClientRect().top))
      return
    }

    keyboardNoteHeight.value = undefined
    const view = editor.value?.getEditorView()
    const scrollerTop = view?.scrollDOM.getBoundingClientRect().top
    const titleCovered = editing instanceof HTMLInputElement && editing.getBoundingClientRect().bottom > bottom
    const noRoomForLine = view && scrollerTop !== undefined && bottom - Math.max(top, scrollerTop) < view.defaultLineHeight

    // 键盘遮住编辑器下半部分时，只限制正文滚动区的可见高度。
    if (!keyboardViewport.value && !titleCovered && !noRoomForLine) {
      keyboardScrollHeight.value = scrollerTop === undefined ? undefined : Math.floor(bottom - scrollerTop)
      return
    }

    keyboardScrollHeight.value = undefined
    if (height !== keyboardViewport.value?.height || top !== keyboardViewport.value?.top)
      keyboardViewport.value = { height, top }
    return
  }

  keyboardViewport.value = undefined
  keyboardScrollHeight.value = undefined
  keyboardNoteHeight.value = undefined
  restingHeight = editing ? Math.max(restingHeight, height) : height
}

function scheduleKeyboardCheck() {
  if (!keyboardFrame) {
    keyboardFrame = requestAnimationFrame(() => {
      keyboardFrame = 0
      updateKeyboardViewport()
    })
  }
}

onMounted(updateKeyboardViewport)
onBeforeUnmount(() => cancelAnimationFrame(keyboardFrame))
useEventListener(visualViewport, ['resize', 'scroll'], scheduleKeyboardCheck, { passive: true })
useEventListener(['resize', 'scroll'], scheduleKeyboardCheck, { passive: true })
watch(showMobileNote, scheduleKeyboardCheck, { flush: 'post' })
watch([() => post.content, keyboardNoteHeight, keyboardScrollHeight, () => keyboardViewport.value?.height], keepCaretInEditor, { flush: 'post' })

const backLink = computed(() => isLoggedIn.value ? '/' : '/login?redirect=/posts/new')
const statusText = computed(() => isLoggedIn.value ? saveStatus.value : '草稿未保存')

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
  <div
    ref="writingPage"
    class="writing-page"
    :class="{
      'writing-page--keyboard': keyboardViewport,
      'writing-page--note': showMobileNote,
      'writing-page--note-keyboard': keyboardNoteHeight !== undefined,
    }"
    :style="{
      '--writing-keyboard-height': keyboardViewport && `${keyboardViewport.height}px`,
      '--writing-keyboard-top': keyboardViewport && `${keyboardViewport.top}px`,
      '--writing-scroll-height': keyboardScrollHeight === undefined ? undefined : `${keyboardScrollHeight}px`,
      '--writing-note-height': keyboardNoteHeight === undefined ? undefined : `${keyboardNoteHeight}px`,
    }"
    @focusin="scheduleKeyboardCheck"
  >
    <header class="writing-header">
      <NuxtLink :to="backLink" class="writing-back">
        <span class="i-ri-arrow-left-line" aria-hidden="true" />
        {{ isLoggedIn ? '返回列表' : '返回登录' }}
      </NuxtLink>
      <span v-if="showMobileNote && !pending && !error" class="writing-note-status" :class="{ 'writing-save-state--error': isLoggedIn && saveStatus === '保存失败' }" role="status">
        {{ statusText }}
      </span>
      <div class="writing-header-actions">
        <button
          v-if="isMobile && !pending && !error"
          type="button"
          class="writing-mobile-switch"
          :aria-label="mobileSource ? '切换到可视化写作' : '编辑 Markdown 原文'"
          @click="mobileSource = !mobileSource"
        >
          {{ mobileSource ? '返回写作' : 'Markdown' }}
        </button>
        <button
          type="button"
          class="writing-theme"
          :aria-label="theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
          @click="toggleDark"
        >
          <span class="i-ri-sun-line dark:i-ri-moon-line" aria-hidden="true" />
        </button>
      </div>
    </header>

    <div v-if="pending && !isNew" class="writing-placeholder" role="status">
      正在加载笔记…
    </div>
    <div v-else-if="error" class="writing-placeholder">
      <h1>这篇笔记不见了</h1>
      <p>可能已被删除，或者你没有查看权限。</p>
    </div>
    <div v-else-if="showMobileNote" ref="mobileNotePanel" class="writing-note-panel">
      <ClientOnly>
        <MobileNoteEditor
          ref="mobileNoteEditor"
          v-model="post.content"
          v-model:title="post.title"
          @source="mobileSource = true"
        />
      </ClientOnly>
    </div>
    <template v-else>
      <div class="writing-heading">
        <input
          v-model="post.title"
          name="title"
          class="writing-title"
          aria-label="文章标题"
          placeholder="输入标题…"
        >
        <div class="writing-modes" role="group" aria-label="编辑器视图">
          <button
            v-for="option in modes"
            :key="option.value"
            type="button"
            :class="{ 'writing-mode-split': option.value === 'split' }"
            :aria-pressed="mode === option.value"
            aria-controls="notora-editor"
            @click="selectedMode = option.value"
          >
            <span :class="option.icon" aria-hidden="true" />
            {{ option.label }}
          </button>
        </div>
      </div>

      <ClientOnly>
        <MdEditor
          id="notora-editor"
          ref="editor"
          v-model="post.content"
          :footers="footers"
          :theme="theme"
          :preview="mode === 'split'"
          :preview-component="MdEditorPreview"
          :toolbars="toolbars"
          language="zh-CN"
          placeholder="在这里写下正文…"
          preview-theme="none"
          class="writing-editor page-prose"
          :class="`writing-editor--${mode}`"
        >
          <template #defFooters>
            <div class="writing-status">
              <span class="writing-save-state" :class="{ 'writing-save-state--error': isLoggedIn && saveStatus === '保存失败' }" role="status">
                {{ statusText }}
              </span>
              <time v-if="isLoggedIn && lastUpdatedAt" class="writing-save-time" :datetime="lastUpdatedAt" title="最后保存时间">
                {{ formatDate(lastUpdatedAt, false) }} {{ formatTime(lastUpdatedAt) }}
              </time>
            </div>
          </template>
        </MdEditor>
        <template #fallback>
          <div class="writing-editor-placeholder" role="status">
            正在加载编辑器…
          </div>
        </template>
      </ClientOnly>
    </template>
  </div>
</template>

<style scoped>
.writing-page {
  --writing-surface: #fff;
  --writing-chrome: #f6f8fa;
  --writing-border: #dfe4e9;
  --writing-ink: #202a36;
  --writing-muted: #596677;
  --writing-accent: #315b96;
  --writing-active: #e7eef8;
  --writing-error: #a62c36;
  --writing-gutter: clamp(12px, 3vw, 40px);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 1440px;
  height: 100vh;
  height: 100dvh;
  min-height: 18rem;
  margin-inline: auto;
  padding: 0 max(var(--writing-gutter), env(safe-area-inset-right))
    max(var(--writing-gutter), env(safe-area-inset-bottom)) max(var(--writing-gutter), env(safe-area-inset-left));
  color: var(--writing-ink);
  font-family: system-ui, 'Microsoft YaHei', sans-serif;
}

html.dark .writing-page {
  --writing-surface: #151b24;
  --writing-chrome: #111720;
  --writing-border: #303a47;
  --writing-ink: #e4eaf1;
  --writing-muted: #a4afbe;
  --writing-accent: #a9c9ff;
  --writing-active: #253650;
  --writing-error: #ffa5aa;
}

.writing-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  min-height: 56px;
  padding-top: env(safe-area-inset-top);
  border-bottom: 1px solid var(--writing-border);
}

.writing-page--note {
  padding: 0;
  background: var(--writing-surface);
}

.writing-page--note .writing-header {
  padding-inline: max(12px, env(safe-area-inset-left)) max(6px, env(safe-area-inset-right));
}

.writing-page--note-keyboard {
  --mobile-note-bottom: 3px;
}

/* 避免本地开发工具的浮标遮住手机写作工具栏。 */
:global(body:has(.writing-page--note) #nuxt-devtools-container) {
  display: none;
}

.writing-note-panel {
  display: flex;
  flex: 1;
  min-height: 0;
  max-height: var(--writing-note-height, none);
}

.writing-header-actions {
  display: flex;
  align-items: center;
}

.writing-note-status {
  overflow: hidden;
  padding-inline: 4px;
  color: var(--writing-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.writing-back,
.writing-theme,
.writing-mobile-switch,
.writing-modes button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  gap: 7px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--writing-muted);
  font: 500 14px/1.2 system-ui, 'Microsoft YaHei', sans-serif;
  white-space: nowrap;
  cursor: pointer;
}

.writing-back {
  margin-inline-start: -8px;
  padding-inline: 8px;
}

.writing-theme {
  width: 44px;
  padding: 0;
}

.writing-mobile-switch {
  padding-inline: 8px;
  color: var(--writing-accent);
  font-size: 13px;
}

.writing-back:hover,
.writing-theme:hover,
.writing-mobile-switch:hover,
.writing-modes button:hover {
  background: var(--writing-chrome);
  color: var(--writing-ink);
}

.writing-heading {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-block: 12px;
}

.writing-title {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 48px;
  padding: 4px 8px;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: 700 clamp(24px, 3.5vw, 40px)/1.25 system-ui, 'Microsoft YaHei', sans-serif;
}

.writing-title::placeholder {
  color: var(--writing-muted);
  opacity: 1;
}

.writing-modes {
  display: flex;
  flex: none;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--writing-border);
  border-radius: 11px;
  background: var(--writing-chrome);
}

.writing-modes button {
  flex: 1;
}

.writing-modes button[aria-pressed='true'] {
  background: var(--writing-active);
  color: var(--writing-accent);
}

.writing-modes .writing-mode-split {
  display: none;
}

.writing-back:focus-visible,
.writing-theme:focus-visible,
.writing-mobile-switch:focus-visible,
.writing-title:focus-visible,
.writing-modes button:focus-visible,
.writing-editor :deep(.md-editor-toolbar-item:focus-visible) {
  outline: 2px solid var(--writing-accent);
  outline-offset: -2px;
}

.writing-editor,
.writing-editor-placeholder {
  flex: 1;
  box-sizing: border-box;
  width: 100%;
  height: auto;
  min-height: 0;
  min-width: 0;
  border: 1px solid var(--writing-border);
  border-radius: 12px;
  background: var(--writing-surface);
}

.writing-placeholder,
.writing-editor-placeholder {
  display: grid;
  align-content: center;
  justify-items: center;
  flex: 1;
  gap: 12px;
  padding: 16px;
  color: var(--writing-muted);
  text-align: center;
}

.writing-editor {
  --md-color: var(--writing-ink);
  --md-hover-color: var(--writing-accent);
  --md-bk-color: var(--writing-surface);
  --md-bk-color-outstand: var(--writing-active);
  --md-border-color: var(--writing-border);
  --md-scrollbar-bg-color: transparent;
  font-family: inherit;
}

.writing-editor :deep(.md-editor-toolbar-wrapper) {
  padding: 3px 7px;
  border-radius: 11px 11px 0 0;
  background: var(--writing-chrome);
  scrollbar-width: thin;
  scrollbar-color: var(--writing-muted) transparent;
}

.writing-editor :deep(.md-editor-toolbar-item) {
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: 0;
  border-radius: 7px;
  color: var(--writing-muted);
}

.writing-editor :deep(.md-editor-divider) {
  flex: none;
  margin-inline: 4px;
}

.writing-editor--preview :deep(.md-editor-toolbar-wrapper) {
  display: none;
}

.writing-editor :deep(.md-editor-resize-operate) {
  background: var(--writing-border);
}

.writing-editor :deep(.cm-editor) {
  font-size: 16px;
}

.writing-editor :deep(.cm-editor .cm-scroller) {
  line-height: 1.75;
  max-height: var(--writing-scroll-height, none);
  overscroll-behavior-y: contain;
}

.writing-editor :deep(.cm-editor .cm-content[contenteditable='true']) {
  margin: 0;
  padding: 14px 16px;
  min-height: 100%;
}

.writing-editor :deep(.md-editor-preview) {
  padding: 14px 16px;
  overflow-wrap: anywhere;
  word-break: normal;
  word-spacing: normal;
}

.writing-editor :deep(.prose) {
  max-width: 70ch;
  margin-inline: auto;
}

.writing-editor :deep(.prose > :first-child) {
  margin-top: 0;
}

.writing-editor :deep(.prose p) {
  margin-block: 0.65em;
}

.writing-editor :deep(.prose table) {
  display: block;
  width: max-content;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  border: 0;
}

.writing-editor :deep(.prose th),
.writing-editor :deep(.prose td) {
  min-width: 5rem;
}

.writing-editor :deep(.prose a) {
  color: var(--writing-accent);
  border-color: currentColor;
}

.writing-editor :deep(.prose strong),
.writing-editor :deep(.prose b) {
  color: inherit;
}

.writing-editor :deep(.prose blockquote) {
  border-color: var(--writing-border);
  background: var(--writing-chrome);
}

.writing-editor :deep(.prose tr),
.writing-editor :deep(.prose table td),
.writing-editor :deep(.prose table th) {
  border-color: var(--writing-border);
}

.writing-editor :deep(.prose table tr:nth-child(even)) {
  background: var(--writing-chrome);
}

.writing-editor :deep(.md-editor-footer) {
  min-height: 36px;
  height: auto;
  min-width: 0;
  align-items: stretch;
  gap: 6px;
  border-radius: 0 0 11px 11px;
  background: var(--writing-chrome);
  color: var(--writing-muted);
}

.writing-editor :deep(.md-editor-footer-item) {
  color: inherit;
  white-space: nowrap;
}

.writing-status {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 100%;
  padding-inline: 12px 0;
}

.writing-save-state--error {
  color: var(--writing-error);
}

.writing-save-time {
  display: none;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

@media (pointer: coarse) {
  .writing-editor :deep(.md-editor-custom-scrollbar__track) {
    visibility: hidden;
  }

  .writing-editor :deep(.cm-editor .cm-scroller) {
    scrollbar-width: thin;
    scrollbar-color: var(--writing-muted) transparent;
    scrollbar-gutter: stable;
  }

  .writing-editor :deep(.cm-scroller::-webkit-scrollbar) {
    display: block;
    width: 4px;
  }
}

@media (width < 960px) {
  :global(body:has(.writing-layout) .md-editor-modal) {
    max-width: calc(100% - 24px);
    max-height: calc(100dvh - 24px);
  }

  :global(body:has(.writing-layout) .md-editor-modal-body) {
    overflow: auto;
  }

  :global(body:has(.writing-layout) .md-editor-modal input) {
    font-size: 16px;
  }
}

@media (min-width: 600px) {
  .writing-save-time {
    display: inline;
  }
}

@media (min-width: 960px) {
  .writing-header {
    min-height: 64px;
  }

  .writing-heading {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    margin-block: 20px;
  }

  .writing-modes button {
    padding-inline: 14px;
  }

  .writing-modes .writing-mode-split {
    display: inline-flex;
  }

  .writing-editor :deep(.cm-editor .cm-content[contenteditable='true']),
  .writing-editor :deep(.md-editor-preview) {
    padding: 22px 24px;
  }
}

.writing-page--keyboard {
  position: fixed;
  inset-block-start: var(--writing-keyboard-top);
  inset-inline: 0;
  height: var(--writing-keyboard-height);
  min-height: 0;
  padding-block: env(safe-area-inset-top) 0;
}

.writing-page--keyboard .writing-header,
.writing-page--keyboard .writing-modes,
.writing-page--keyboard .writing-heading:not(:focus-within) {
  display: none;
}

.writing-page--keyboard .writing-heading {
  margin-block: 4px;
}
</style>
