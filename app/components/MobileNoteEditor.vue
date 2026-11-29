<script setup lang="ts">
import type { EditorState } from '@milkdown/kit/prose/state'
import { listItemBlockComponent } from '@milkdown/kit/component/list-item-block'
import { defaultValueCtx, Editor, editorViewCtx, editorViewOptionsCtx, remarkCtx, rootCtx, serializerCtx } from '@milkdown/kit/core'
import { clipboard } from '@milkdown/kit/plugin/clipboard'
import { history, redoCommand, undoCommand } from '@milkdown/kit/plugin/history'
import {
  commonmark,
  liftListItemCommand,
  toggleEmphasisCommand,
  toggleStrongCommand,
  turnIntoTextCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
} from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import { splitListItem } from '@milkdown/kit/prose/schema-list'
import { Plugin } from '@milkdown/kit/prose/state'
import { $prose, callCommand } from '@milkdown/kit/utils'
import { configureNoteMarkdown, noteLineBreaks, noteMarkdownStructure, serializeNoteMarkdown } from '~/utils/noteMarkdown'
import '@milkdown/kit/prose/view/style/prosemirror.css'

const emit = defineEmits<{ source: [] }>()
const markdown = defineModel<string>({ required: true })
const title = defineModel<string>('title', { required: true })
const target = useTemplateRef<HTMLDivElement>('target')
const scrollArea = useTemplateRef<HTMLDivElement>('scrollArea')
const editor = shallowRef<Editor>()
const selectionState = shallowRef<EditorState>()
const problem = ref('')
let disposed = false

function currentListItem(state: EditorState) {
  const { $from } = state.selection
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth)
    if (node.type.name === 'list_item')
      return { node, pos: $from.before(depth) }
  }
}

const activeFormats = computed(() => {
  const state = selectionState.value
  if (!state)
    return {}
  const { empty, from, to, $from } = state.selection
  const hasMark = (name: string) => {
    const mark = state.schema.marks[name]
    return empty ? Boolean(mark.isInSet(state.storedMarks ?? $from.marks())) : state.doc.rangeHasMark(from, to, mark)
  }
  const item = currentListItem(state)
  return {
    heading: $from.parent.type.name === 'heading',
    bold: hasMark('strong'),
    italic: hasMark('emphasis'),
    list: item?.node.attrs.listType === 'bullet' && item.node.attrs.checked == null,
    task: item?.node.attrs.checked != null,
  }
})

const tools = [
  { id: 'heading', label: '小标题', icon: 'i-ri-heading' },
  { id: 'bold', label: '加粗', icon: 'i-ri-bold' },
  { id: 'italic', label: '斜体', icon: 'i-ri-italic' },
  { id: 'list', label: '项目符号', icon: 'i-ri-list-unordered' },
  { id: 'task', label: '待办清单', icon: 'i-ri-list-check-2' },
  { id: 'undo', label: '撤销', icon: 'i-ri-arrow-go-back-line' },
  { id: 'redo', label: '重做', icon: 'i-ri-arrow-go-forward-line' },
] as const

function toggleList(instance: Editor, task: boolean) {
  const view = instance.action(ctx => ctx.get(editorViewCtx))
  const item = currentListItem(view.state)
  if (!task && activeFormats.value.list) {
    instance.action(callCommand(liftListItemCommand.key))
    return
  }
  if (!item)
    instance.action(callCommand(wrapInBulletListCommand.key))
  const { state } = view
  const selection = state.selection
  const transaction = state.tr
  state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
    if (node.type.name === 'list_item') {
      const checked = task && !activeFormats.value.task ? (node.attrs.checked ?? false) : null
      if (node.attrs.checked !== checked)
        transaction.setNodeAttribute(pos, 'checked', checked)
    }
  })
  if (transaction.docChanged)
    view.dispatch(transaction.scrollIntoView())
}

function applyFormat(format: (typeof tools)[number]['id']) {
  const instance = editor.value
  if (!instance)
    return
  const commands = {
    heading: activeFormats.value.heading ? callCommand(turnIntoTextCommand.key) : callCommand(wrapInHeadingCommand.key, 2),
    bold: callCommand(toggleStrongCommand.key),
    italic: callCommand(toggleEmphasisCommand.key),
    undo: callCommand(undoCommand.key),
    redo: callCommand(redoCommand.key),
  }
  if (format === 'list' || format === 'task')
    toggleList(instance, format === 'task')
  else
    instance.action(commands[format])
  instance.action(ctx => ctx.get(editorViewCtx).focus())
}

function revealCaret() {
  const scroll = scrollArea.value
  if (!scroll)
    return
  const view = editor.value?.action(ctx => ctx.get(editorViewCtx))
  const active = document.activeElement
  const caret = view?.hasFocus()
    ? view.coordsAtPos(view.state.selection.head)
    : (active instanceof HTMLInputElement && scroll.contains(active) ? active.getBoundingClientRect() : undefined)
  if (!caret)
    return
  const { top, bottom } = scroll.getBoundingClientRect()
  if (caret.bottom > bottom)
    scroll.scrollTop += Math.ceil(caret.bottom - bottom)
  else if (caret.top < top)
    scroll.scrollTop -= Math.ceil(top - caret.top)
}

defineExpose({ revealCaret })

onMounted(async () => {
  const original = markdown.value
  let initialState: EditorState | undefined
  const instance = Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, target.value)
      ctx.set(defaultValueCtx, original)
      configureNoteMarkdown(ctx)
      ctx.set(editorViewOptionsCtx, {
        attributes: {
          'id': 'notora-note-body',
          'role': 'textbox',
          'aria-label': '文章正文',
          'aria-multiline': 'true',
          'spellcheck': 'true',
        },
        clipboardTextSerializer({ content }) {
          return content.textBetween(0, content.size, '\n', (node) => {
            if (node.type.name === 'hardbreak')
              return '\n'
            return node.type.spec.leafText?.(node) ?? ''
          })
        },
        handleKeyDown(view, event) {
          if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey || view.composing)
            return false
          const item = currentListItem(view.state)
          if (item?.node.attrs.checked !== true || !view.state.selection.$from.parent.content.size)
            return false
          return splitListItem(item.node.type, { ...item.node.attrs, checked: false })(view.state, view.dispatch)
        },
      })
    })
    .use(commonmark)
    .use(gfm)
    .use(noteLineBreaks)
    .use(clipboard)
    .use(history)
    .use(listItemBlockComponent)
    .use($prose(ctx => new Plugin({
      view: () => ({
        update: (view, previous) => {
          if (!editor.value || !initialState)
            return
          selectionState.value = view.state
          if (!view.state.doc.eq(previous.doc)) {
            markdown.value = view.state.doc.eq(initialState.doc)
              ? original
              : serializeNoteMarkdown(ctx.get(serializerCtx), view.state.doc)
          }
        },
      }),
    })))

  try {
    await instance.create()
    if (disposed)
      return
    const compatible = instance.action((ctx) => {
      const remark = ctx.get(remarkCtx)
      const saved = serializeNoteMarkdown(ctx.get(serializerCtx), ctx.get(editorViewCtx).state.doc)
      return noteMarkdownStructure(remark.parse(original), original) === noteMarkdownStructure(remark.parse(saved), saved)
    })
    if (compatible) {
      initialState = instance.action(ctx => ctx.get(editorViewCtx).state)
      selectionState.value = initialState
      editor.value = instance
    }
    else {
      problem.value = '这篇文章包含需要在 Markdown 中编辑的格式。'
    }
  }
  catch {
    if (!disposed)
      problem.value = '写作视图加载失败。'
  }
  finally {
    if (!editor.value)
      await instance.destroy()
  }
})

onBeforeUnmount(() => {
  disposed = true
  const instance = editor.value
  editor.value = undefined
  if (instance)
    void instance.destroy()
})
</script>

<template>
  <section class="mobile-note" aria-label="写作区">
    <div ref="scrollArea" class="mobile-note__scroll">
      <input
        v-model="title"
        class="mobile-note__title writing-title"
        name="title"
        aria-label="文章标题"
        placeholder="输入标题…"
      >
      <div v-if="problem" class="mobile-note__message" role="status">
        <p>{{ problem }}</p>
        <button type="button" @click="emit('source')">
          打开 Markdown
        </button>
      </div>
      <div v-show="editor" class="mobile-note__body">
        <div ref="target" class="mobile-note__surface" :class="{ 'mobile-note__surface--empty': !selectionState?.doc.firstChild?.content.size && selectionState?.doc.childCount === 1 }" />
      </div>
      <p v-if="!editor && !problem" class="mobile-note__message" role="status">
        正在加载正文…
      </p>
    </div>

    <div v-if="editor" class="mobile-note__toolbar" role="toolbar" aria-label="正文格式">
      <button
        v-for="tool in tools"
        :key="tool.id"
        type="button"
        :title="tool.label"
        :aria-label="tool.label"
        :aria-pressed="tool.id === 'undo' || tool.id === 'redo' ? undefined : Boolean(activeFormats[tool.id])"
        @pointerdown.prevent
        @click="applyFormat(tool.id)"
      >
        <span :class="tool.icon" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.mobile-note {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.mobile-note__scroll {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  padding: 22px max(18px, env(safe-area-inset-right)) 24px max(18px, env(safe-area-inset-left));
  scrollbar-width: thin;
}

.mobile-note .mobile-note__title {
  display: block;
  width: 100%;
  min-height: 44px;
  margin: 0 0 14px;
  padding: 0;
  background: transparent;
  color: inherit;
  font: 700 clamp(25px, 6vw, 34px)/1.2 system-ui, sans-serif;
}

.mobile-note__title::placeholder,
.mobile-note__message {
  color: var(--writing-muted);
}

.mobile-note__body,
.mobile-note__surface,
.mobile-note__surface :deep(.milkdown) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.mobile-note__surface :deep(.ProseMirror) {
  flex: 1;
  min-width: 0;
  outline: none;
  font-size: 16px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.mobile-note__surface--empty :deep(.ProseMirror p:first-child)::before {
  position: absolute;
  color: var(--writing-muted);
  content: '开始写正文…';
  pointer-events: none;
}

.mobile-note__surface :deep(.ProseMirror > * + *) {
  margin-block-start: 0.55em;
}

.mobile-note__surface :deep(.ProseMirror > p + p) {
  margin-block-start: 0;
}

.mobile-note__surface :deep(:is(h1, h2, h3, h4, h5, h6)) {
  line-height: 1.25;
  font-weight: 700;
}

.mobile-note__surface :deep(h1) {
  font-size: 1.65em;
}

.mobile-note__surface :deep(h2) {
  font-size: 1.35em;
}

.mobile-note__surface :deep(h3) {
  font-size: 1.15em;
}

.mobile-note__surface :deep(:is(ul, ol)) {
  padding-inline-start: 8px;
}

.mobile-note__surface :deep(.list-item) {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  align-items: start;
  list-style: none;
}

.mobile-note__surface :deep(.label-wrapper) {
  color: var(--writing-accent);
  text-align: center;
}

.mobile-note__surface :deep(.label-wrapper:has(.checked)),
.mobile-note__surface :deep(.label-wrapper:has(.unchecked)) {
  font-size: 20px;
  cursor: pointer;
}

.mobile-note__surface :deep(code),
.mobile-note__surface :deep(pre),
.mobile-note__surface :deep(blockquote) {
  border-radius: 5px;
  background: var(--writing-chrome);
}

.mobile-note__surface :deep(code) {
  padding: 2px 4px;
}

.mobile-note__surface :deep(pre),
.mobile-note__surface :deep(blockquote) {
  padding: 8px 12px;
}

.mobile-note__surface :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
}

.mobile-note__surface :deep(blockquote) {
  border-inline-start: 3px solid var(--writing-border);
}

.mobile-note__surface :deep(a) {
  color: var(--writing-accent);
  text-decoration: underline;
}

.mobile-note__surface :deep(img) {
  max-width: 100%;
}

.mobile-note__surface :deep(.tableWrapper) {
  overflow-x: auto;
}

.mobile-note__surface :deep(table) {
  display: block;
  width: max-content;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
}

.mobile-note__surface :deep(:is(th, td)) {
  min-width: 72px;
  padding: 4px 8px;
  border: 1px solid var(--writing-border);
}

.mobile-note__toolbar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  overflow-x: auto;
  padding: 3px max(6px, env(safe-area-inset-right)) var(--mobile-note-bottom, max(3px, env(safe-area-inset-bottom)))
    max(6px, env(safe-area-inset-left));
  border-top: 1px solid var(--writing-border);
  background: var(--writing-chrome);
  scrollbar-width: thin;
}

.mobile-note__toolbar button,
.mobile-note__message button {
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--writing-accent);
  font: inherit;
  cursor: pointer;
}

.mobile-note__toolbar button {
  flex: 0 0 44px;
  font-size: 16px;
}

.mobile-note__toolbar button[aria-pressed='true'],
.mobile-note__message button {
  background: var(--writing-active);
}

.mobile-note__message button {
  margin-top: 12px;
  padding-inline: 12px;
}

.mobile-note__toolbar button:focus-visible,
.mobile-note__title:focus-visible,
.mobile-note__message button:focus-visible {
  outline: 2px solid var(--writing-accent);
  outline-offset: -2px;
}
</style>
