<template>
  <div class="cm-tiptap-editor">
    <div v-if="editor" class="tiptap-toolbar" @mousedown.prevent>
      <div class="tb-group">
        <a-tooltip :title="$t('editorBold')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('bold') }"
            @click="editor.chain().focus().toggleBold().run()"
          >
            <Bold :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorItalic')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('italic') }"
            @click="editor.chain().focus().toggleItalic().run()"
          >
            <Italic :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorUnderline')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('underline') }"
            @click="editor.chain().focus().toggleUnderline().run()"
          >
            <UnderlineIcon :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorStrike')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('strike') }"
            @click="editor.chain().focus().toggleStrike().run()"
          >
            <Strikethrough :size="15" />
          </button>
        </a-tooltip>
      </div>

      <span class="tb-sep" />

      <div class="tb-group">
        <a-tooltip :title="$t('editorBulletList')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('bulletList') }"
            @click="editor.chain().focus().toggleBulletList().run()"
          >
            <List :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorOrderedList')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('orderedList') }"
            @click="editor.chain().focus().toggleOrderedList().run()"
          >
            <ListOrdered :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorQuote')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive('blockquote') }"
            @click="editor.chain().focus().toggleBlockquote().run()"
          >
            <Quote :size="15" />
          </button>
        </a-tooltip>
      </div>

      <span class="tb-sep" />

      <div class="tb-group">
        <a-tooltip :title="$t('editorAlignLeft')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive({ textAlign: 'left' }) }"
            @click="editor.chain().focus().setTextAlign('left').run()"
          >
            <AlignLeft :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorAlignCenter')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive({ textAlign: 'center' }) }"
            @click="editor.chain().focus().setTextAlign('center').run()"
          >
            <AlignCenter :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorAlignRight')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :class="{ active: editor.isActive({ textAlign: 'right' }) }"
            @click="editor.chain().focus().setTextAlign('right').run()"
          >
            <AlignRight :size="15" />
          </button>
        </a-tooltip>
      </div>

      <span class="tb-sep" />

      <div class="tb-group">
        <a-popover v-model:open="linkOpen" trigger="click" placement="bottom">
          <template #content>
            <div class="link-popover" @mousedown.stop>
              <a-input
                v-model:value="linkUrl"
                size="small"
                placeholder="https://"
                style="width: 220px"
                @press-enter="applyLink"
              />
              <a-button size="small" type="primary" @click="applyLink">{{ $t('confirm') }}</a-button>
              <a-button v-if="editor.isActive('link')" size="small" @click="removeLink">{{ $t('clear') }}</a-button>
            </div>
          </template>
          <a-tooltip :title="$t('editorLink')" placement="top">
            <button
              type="button"
              class="tb-btn"
              :class="{ active: editor.isActive('link') }"
              @click="openLinkPopover"
            >
              <Link2 :size="15" />
            </button>
          </a-tooltip>
        </a-popover>

        <a-tooltip :title="$t('editorImage')" placement="top">
          <button type="button" class="tb-btn" @click="pickImage">
            <ImagePlus :size="15" />
          </button>
        </a-tooltip>
      </div>

      <span class="tb-sep" />

      <div class="tb-group">
        <a-tooltip :title="$t('editorUndo')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :disabled="!editor.can().undo()"
            @click="editor.chain().focus().undo().run()"
          >
            <Undo2 :size="15" />
          </button>
        </a-tooltip>
        <a-tooltip :title="$t('editorRedo')" placement="top">
          <button
            type="button"
            class="tb-btn"
            :disabled="!editor.can().redo()"
            @click="editor.chain().focus().redo().run()"
          >
            <Redo2 :size="15" />
          </button>
        </a-tooltip>
      </div>
    </div>

    <div class="tiptap-body" @click="focusAtEnd">
      <EditorContent :editor="editor" class="tiptap-content" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onBeforeUnmount, nextTick } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import { useI18n } from 'vue-i18n'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link2,
  ImagePlus,
  Undo2,
  Redo2,
} from 'lucide-vue-next'

const { t } = useI18n()

const props = defineProps({
  defValue: {
    type: String,
    default: '',
  },
  editorId: {
    type: String,
    default: () => `editor-${Date.now()}`,
  },
})

const emit = defineEmits(['change', 'focus'])

const linkOpen = ref(false)
const linkUrl = ref('')

const editor = useEditor({
  content: props.defValue || '',
  extensions: [
    StarterKit.configure({
      link: false,
      underline: false,
    }),
    Underline,
    Link.configure({
      openOnClick: false,
      autolink: true,
    }),
    Image.configure({
      allowBase64: true,
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    Placeholder.configure({
      placeholder: () => t('editorPlaceholder'),
    }),
  ],
  onUpdate({ editor: ed }) {
    const html = ed.isEmpty ? '' : ed.getHTML()
    const text = ed.getText()
    emit('change', html, text)
  },
  onFocus() {
    emit('focus')
  },
})

watch(
  () => props.defValue,
  (newValue) => {
    if (!editor.value) return
    const current = editor.value.isEmpty ? '' : editor.value.getHTML()
    if (current !== (newValue || '')) {
      editor.value.commands.setContent(newValue || '', false)
    }
  }
)

onBeforeUnmount(() => {
  editor.value?.destroy()
})

function openLinkPopover() {
  linkUrl.value = editor.value?.getAttributes('link')?.href || ''
  linkOpen.value = true
}

function applyLink() {
  const url = linkUrl.value.trim()
  if (!url) {
    removeLink()
    return
  }
  const normalized = /^https?:\/\/|^mailto:/i.test(url) ? url : `https://${url}`
  editor.value?.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
  linkOpen.value = false
}

function removeLink() {
  editor.value?.chain().focus().unsetLink().run()
  linkUrl.value = ''
  linkOpen.value = false
}

function pickImage() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor.value?.chain().focus().setImage({ src: reader.result, alt: file.name }).run()
      }
    }
    reader.readAsDataURL(file)
  }
  input.click()
}

function focusAtEnd(e) {
  if (e.target.classList.contains('tiptap-body')) {
    editor.value?.commands.focus('end')
  }
}

function clearEditor() {
  editor.value?.commands.clearContent(true)
}

function focus() {
  nextTick(() => {
    editor.value?.commands.focus('start')
  })
}

function getContent() {
  if (!editor.value || editor.value.isEmpty) return ''
  return editor.value.getHTML()
}

defineExpose({
  clearEditor,
  focus,
  getContent,
})
</script>

<style lang="scss" scoped>
.cm-tiptap-editor {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--cm-bg-surface);
  overflow: hidden;
}

.tiptap-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-surface);
  flex-shrink: 0;
}

.tb-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.tb-sep {
  width: 1px;
  height: 16px;
  background: var(--cm-border);
  margin: 0 5px;
}

.tb-btn {
  width: 28px;
  height: 28px;
  border: 0;
  background: transparent;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-secondary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover:not(:disabled) {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &.active {
    background: var(--cm-accent-soft);
    color: var(--cm-accent);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.link-popover {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tiptap-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 20px;
  cursor: text;
}

.tiptap-content {
  min-height: 100%;

  :deep(.ProseMirror) {
    outline: none;
    min-height: 180px;
    font-family: var(--cm-font-sans);
    font-size: 14px;
    line-height: 1.65;
    color: var(--cm-text-primary);
    word-break: break-word;

    p {
      margin: 0 0 0.55em;

      &:last-child {
        margin-bottom: 0;
      }
    }

    p.is-editor-empty:first-child::before {
      content: attr(data-placeholder);
      float: left;
      color: var(--cm-text-muted);
      pointer-events: none;
      height: 0;
    }

    a {
      color: var(--cm-accent);
      text-decoration: underline;
    }

    ul,
    ol {
      padding-left: 1.4em;
      margin: 0.4em 0 0.7em;
    }

    ul {
      list-style-type: disc;
    }

    ol {
      list-style-type: decimal;
    }

    blockquote {
      margin: 10px 0 6px 2px;
      padding: 2px 0 2px 12px;
      border-left: 2px solid var(--cm-border-strong);
      color: var(--cm-text-secondary);
      background: transparent;
    }

    pre {
      padding: 10px 12px;
      border-radius: var(--cm-radius-sm);
      background: var(--cm-bg-subtle);
      border: 1px solid var(--cm-border);
      font-family: var(--cm-font-mono);
      font-size: 13px;
      overflow-x: auto;
    }

    code {
      padding: 1px 4px;
      border-radius: 3px;
      background: var(--cm-bg-subtle);
      font-family: var(--cm-font-mono);
      font-size: 0.92em;
    }

    img {
      max-width: 100%;
      height: auto;
      border-radius: var(--cm-radius-xs);
    }
  }
}
</style>
