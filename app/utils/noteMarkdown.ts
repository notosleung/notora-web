import type { Ctx } from '@milkdown/kit/ctx'
import type { Node } from '@milkdown/kit/prose/model'
import type { MarkdownNode, Serializer } from '@milkdown/kit/transformer'
import { remarkStringifyOptionsCtx } from '@milkdown/kit/core'
import { $remark } from '@milkdown/kit/utils'

const lineEnding = /\r\n?|\n/
const emptyLinePlaceholder = /^<br\s*\/?>$/i
const finalLineEnding = /\n$/

function splitInlineLines(children: MarkdownNode[]) {
  let line: MarkdownNode[] = []
  const lines = [line]
  const startLine = () => {
    line = []
    lines.push(line)
  }
  for (const child of children) {
    if (child.type === 'break' && (child.data as { isInline?: boolean } | undefined)?.isInline) {
      startLine()
      continue
    }
    if (child.type === 'text' && typeof child.value === 'string') {
      for (const [index, value] of child.value.split(lineEnding).entries()) {
        if (index)
          startLine()
        if (value)
          line.push({ ...child, value })
      }
      continue
    }
    const nested = child.children ? splitInlineLines(child.children) : undefined
    if (!nested || nested.length === 1) {
      line.push(child)
      continue
    }
    for (const [index, segment] of nested.entries()) {
      if (index)
        startLine()
      if (segment.length)
        line.push({ ...child, children: segment })
    }
  }
  return lines
}

function paragraph(children: MarkdownNode[] = []): MarkdownNode {
  return { type: 'paragraph', children }
}

function isBreakPlaceholder(node: { type: string, value?: unknown } | undefined) {
  return node?.type === 'html' && typeof node.value === 'string' && emptyLinePlaceholder.test(node.value.trim())
}

function setNoteLines(tree: MarkdownNode, source: string) {
  const blocks = tree.children ?? []
  const lines: MarkdownNode[] = []
  let previous: MarkdownNode | undefined
  let previousPlaceholder = false
  let endLine = 0

  for (const block of blocks) {
    const children = block.children ?? []
    const placeholder = isBreakPlaceholder(block)
      || (block.type === 'paragraph' && (children.length === 0 || (children.length === 1 && isBreakPlaceholder(children[0]))))
    if (!placeholder && !previousPlaceholder && block.type === 'paragraph' && (!previous || previous.type === 'paragraph')) {
      const blanks = (block.position?.start.line ?? endLine + 1) - endLine - 1
      for (let i = 0; i < blanks; i++)
        lines.push(paragraph())
    }
    if (placeholder)
      lines.push(paragraph())
    else if (block.type === 'paragraph')
      lines.push(...splitInlineLines(children).map(paragraph))
    else
      lines.push(block)
    previous = block
    previousPlaceholder = placeholder
    endLine = block.position?.end.line ?? endLine
  }

  const totalLines = source.split(lineEnding).length
  for (let i = endLine; i < totalLines; i++)
    lines.push(paragraph())
  tree.children = lines
  return tree
}

export const noteLineBreaks = $remark('note-line-breaks', () => () => (tree, file) => {
  setNoteLines(tree as MarkdownNode, String(file.value))
})

export function noteMarkdownStructure(tree: unknown, source: string) {
  return JSON.stringify(setNoteLines(tree as MarkdownNode, source), (key, value) => key === 'position' || key === 'spread' ? undefined : value)
}

export function configureNoteMarkdown(ctx: Ctx) {
  ctx.update(remarkStringifyOptionsCtx, options => ({
    ...options,
    join: [
      ...(options.join ?? []),
      (left, right, parent) => parent.type === 'root' && left.type === 'paragraph' && right.type === 'paragraph' ? 0 : undefined,
    ],
    handlers: {
      ...options.handlers,
      paragraph(node, parent, state, info) {
        if (parent?.type === 'root' && node.children.length === 1 && isBreakPlaceholder(node.children[0]))
          return ''
        const exitParagraph = state.enter('paragraph')
        const exitPhrasing = state.enter('phrasing')
        const value = state.containerPhrasing(node, info)
        exitPhrasing()
        exitParagraph()
        return value
      },
    },
  }))
}

export function serializeNoteMarkdown(serialize: Serializer, doc: Node) {
  // Milkdown drops the final empty paragraph. Keep exactly the line breaks the user entered.
  let end = doc.content.size
  let trailingLines = 0
  for (let i = doc.childCount - 1; i >= 0; i--) {
    const child = doc.child(i)
    if (child.type.name !== 'paragraph' || child.childCount > 0)
      break
    end -= child.nodeSize
    trailingLines++
  }
  if (!end)
    return '\n'.repeat(Math.max(0, trailingLines - 1))
  return serialize(doc.copy(doc.content.cut(0, end))).replace(finalLineEnding, '') + '\n'.repeat(trailingLines)
}
