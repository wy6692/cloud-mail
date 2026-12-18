<template>
  <div class="content-box" :class="{ 'is-light-paper': forceLight }" ref="contentBox">
    <div ref="container" class="content-html"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { sanitizeEmailHtml, resolveEmailLink } from '@/utils/email-html.js'
import { applyDarkModeToEmailDom, normalizeEmbeddedStyles } from '@/utils/email-dark-mode.js'
import { useUiStore } from '@/store/ui.js'

const BLOCKED_TAGS = new Set(['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'FRAME'])

const props = defineProps({
  html: {
    type: String,
    required: true,
  },
  forceLight: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['open-link'])

const uiStore = useUiStore()
const container = ref(null)
const contentBox = ref(null)
let shadowRoot = null
let resizeObserver = null

function buildHostCss(isDark) {
  if (isDark) {
    return `
      :host {
        all: initial;
        display: block;
        width: 100%;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif;
        font-size: 14px;
        line-height: 1.7;
        color: #EAE7E0;
        word-break: break-word;
        color-scheme: dark;
      }

      h1, h2, h3, h4, h5, h6 {
        font-weight: 600;
        color: #F3F1EB;
      }

      p {
        margin: 0 0 8px;
      }

      a {
        text-decoration: none;
        color: #E58E63;
        cursor: pointer;
      }

      a:hover {
        text-decoration: underline;
      }

      blockquote {
        margin: 10px 0;
        padding: 4px 0 4px 12px;
        border-left: 2px solid #45443D !important;
        color: #B2AEA4;
      }

      hr {
        border: 0;
        border-top: 1px solid #383731;
        margin: 14px 0;
      }

      pre, code {
        background-color: #1A1A17;
        color: #EAE7E0;
        border-radius: 4px;
      }

      pre {
        padding: 10px 12px;
        overflow-x: auto;
        border: 1px solid #34332E;
      }

      table {
        border-color: #383731;
      }

      .shadow-content {
        background: transparent !important;
        color: #EAE7E0;
        width: fit-content;
        height: fit-content;
        min-width: 100%;
      }

      img:not(table img) {
        max-width: 100%;
        height: auto !important;
      }
    `
  }

  return `
    :host {
      all: initial;
      display: block;
      width: 100%;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif;
      font-size: 14px;
      line-height: 1.7;
      color: #1C1B18;
      word-break: break-word;
      color-scheme: light;
    }

    h1, h2, h3, h4, h5, h6 {
      font-weight: 600;
      color: #1C1B18;
    }

    p {
      margin: 0 0 8px;
    }

    a {
      text-decoration: none;
      color: #B54F24;
      cursor: pointer;
    }

    a:hover {
      text-decoration: underline;
    }

    blockquote {
      margin: 10px 0;
      padding: 4px 0 4px 12px;
      border-left: 2px solid #DCD9D0;
      color: #5C5A54;
    }

    .shadow-content {
      background: #FFFFFF;
      color: #1C1B18;
      width: fit-content;
      height: fit-content;
      min-width: 100%;
    }

    img:not(table img) {
      max-width: 100%;
      height: auto !important;
    }
  `
}

function hardenLinks(rootEl) {
  rootEl.querySelectorAll('a[href], area[href]').forEach((anchor) => {
    const rawHref = (anchor.getAttribute('href') || '').trim()
    const resolved = resolveEmailLink(rawHref)
    if (resolved.type === 'external') {
      anchor.setAttribute('target', '_blank')
      anchor.setAttribute('rel', 'noopener noreferrer')
    } else if (resolved.type === 'hash') {
      anchor.removeAttribute('target')
    } else {
      anchor.removeAttribute('target')
    }
  })
}

function findAnchorFromEvent(event) {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : []
  for (const node of path) {
    if (node === shadowRoot || node === window || node === document) break
    if (node?.nodeType === Node.ELEMENT_NODE && (node.tagName === 'A' || node.tagName === 'AREA') && node.hasAttribute('href')) {
      return node
    }
  }
  const target = event.target
  if (target?.closest) {
    return target.closest('a[href], area[href]')
  }
  return null
}

function scrollToInternalAnchor(hash) {
  if (!shadowRoot || !hash || hash === '#') return
  const rawId = hash.slice(1)
  let decodedId = rawId
  try {
    decodedId = decodeURIComponent(rawId)
  } catch {
    // 保留原始片段名
  }
  const target =
    shadowRoot.getElementById(decodedId) ||
    shadowRoot.querySelector(`[name="${CSS.escape(decodedId)}"]`)
  if (target?.scrollIntoView) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function interceptLinkEvent(event) {
  // 忽略右键菜单
  if (event.type === 'auxclick' && event.button !== 1) return

  const anchor = findAnchorFromEvent(event)
  if (!anchor) return

  // 彻底禁止邮件链接直接在当前窗口或未经确认直接跳转
  event.preventDefault()
  event.stopPropagation()

  const rawHref = anchor.getAttribute('href') || ''
  const resolved = resolveEmailLink(rawHref)

  if (resolved.type === 'hash') {
    scrollToInternalAnchor(resolved.hash)
    return
  }

  if (resolved.type === 'external') {
    emit('open-link', resolved.href)
  }
}

function updateContent() {
  if (!shadowRoot) return
  const effectiveDark = uiStore.dark && !props.forceLight

  const style = document.createElement('style')
  style.textContent = buildHostCss(effectiveDark)

  const content = document.createElement('div')
  content.className = 'shadow-content'

  const doc = new DOMParser().parseFromString(sanitizeEmailHtml(props.html) || '', 'text/html')
  if (doc.body?.style?.cssText && !effectiveDark) {
    content.style.cssText = doc.body.style.cssText
  }

  for (const node of doc.head.querySelectorAll('style')) {
    const clonedStyle = document.createElement('style')
    clonedStyle.textContent = normalizeEmbeddedStyles(node.textContent || '', effectiveDark)
    content.appendChild(clonedStyle)
  }

  for (const node of [...doc.body.childNodes]) {
    if (node.nodeType === Node.ELEMENT_NODE && BLOCKED_TAGS.has(node.tagName)) continue
    const imported = document.importNode(node, true)
    if (imported.nodeType === Node.ELEMENT_NODE && imported.tagName === 'STYLE') {
      imported.textContent = normalizeEmbeddedStyles(imported.textContent || '', effectiveDark)
    } else if (imported.nodeType === Node.ELEMENT_NODE) {
      imported.querySelectorAll?.('style').forEach((styleNode) => {
        styleNode.textContent = normalizeEmbeddedStyles(styleNode.textContent || '', effectiveDark)
      })
    }
    content.appendChild(imported)
  }

  content.querySelectorAll('script,iframe,object,embed,link,meta,base,frame').forEach((node) => node.remove())
  hardenLinks(content)

  shadowRoot.replaceChildren(style, content)

  if (effectiveDark) {
    applyDarkModeToEmailDom(content)
  }
}

function autoScale() {
  if (!shadowRoot || !contentBox.value) return
  const parent = contentBox.value
  const shadowContent = shadowRoot.querySelector('.shadow-content')
  if (!shadowContent) return

  // 先重置 zoom 再测量真实内容宽度
  shadowRoot.host.style.zoom = 1
  const parentWidth = parent.clientWidth
  const childWidth = shadowContent.scrollWidth
  if (parentWidth <= 0 || childWidth === 0 || childWidth <= parentWidth) {
    shadowRoot.host.style.zoom = 1
    return
  }
  shadowRoot.host.style.zoom = Math.max(0.5, parentWidth / childWidth)
}

onMounted(() => {
  shadowRoot = container.value.attachShadow({ mode: 'open' })
  shadowRoot.addEventListener('click', interceptLinkEvent, true)
  shadowRoot.addEventListener('auxclick', interceptLinkEvent, true)

  updateContent()
  autoScale()

  if (typeof ResizeObserver !== 'undefined' && contentBox.value) {
    resizeObserver = new ResizeObserver(() => {
      autoScale()
    })
    resizeObserver.observe(contentBox.value)
  }
})

onUnmounted(() => {
  if (shadowRoot) {
    shadowRoot.removeEventListener('click', interceptLinkEvent, true)
    shadowRoot.removeEventListener('auxclick', interceptLinkEvent, true)
  }
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => [props.html, uiStore.dark, props.forceLight],
  async () => {
    updateContent()
    await nextTick()
    autoScale()
  }
)
</script>

<style scoped lang="scss">
.content-box {
  width: 100%;
  height: 100%;
  overflow-x: auto;

  &.is-light-paper {
    background: #ffffff;
    border-radius: var(--cm-radius-md);
    padding: 16px 20px;
    border: 1px solid var(--cm-border);
    box-shadow: var(--cm-shadow-xs);
  }
}

.content-html {
  width: 100%;
  height: 100%;
}
</style>
