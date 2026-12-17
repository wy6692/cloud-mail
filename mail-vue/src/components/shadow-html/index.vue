<template>
  <div class="content-box" :class="{ 'is-light-paper': forceLight }" ref="contentBox">
    <div ref="container" class="content-html"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { sanitizeEmailHtml } from '@/utils/email-html.js';
import { useUiStore } from '@/store/ui.js';

const BLOCKED_TAGS = new Set(['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'FRAME']);

const props = defineProps({
  html: {
    type: String,
    required: true
  },
  forceLight: {
    type: Boolean,
    default: false
  }
});

const uiStore = useUiStore();
const container = ref(null);
const contentBox = ref(null);
let shadowRoot = null;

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
        color: #E6E3DC;
        word-break: break-word;
        color-scheme: dark;
      }

      h1, h2, h3, h4 {
        font-weight: 600;
        color: #F2F0EA;
      }

      p {
        margin: 0 0 8px;
      }

      a {
        text-decoration: none;
        color: #E08458;
      }

      a:hover {
        text-decoration: underline;
      }

      blockquote {
        margin: 10px 0;
        padding: 4px 0 4px 12px;
        border-left: 2px solid #3D3C36 !important;
        color: #A6A298 !important;
      }

      hr {
        border: 0;
        border-top: 1px solid #2F2F2A;
        margin: 14px 0;
      }

      .shadow-content {
        background: transparent !important;
        color: #E6E3DC !important;
        width: 100%;
        min-width: 100%;
      }

      /* 将普通邮件里常见的硬编码白底/黑字自然融入暗色画布 */
      .shadow-content [style*="background-color: #fff"],
      .shadow-content [style*="background-color:#fff"],
      .shadow-content [style*="background-color: #ffffff"],
      .shadow-content [style*="background-color:#ffffff"],
      .shadow-content [style*="background-color: white"],
      .shadow-content [style*="background-color: rgb(255, 255, 255)"],
      .shadow-content [style*="background: #fff"],
      .shadow-content [style*="background:#fff"],
      .shadow-content [style*="background: #ffffff"],
      .shadow-content [style*="background: white"] {
        background: transparent !important;
        background-color: transparent !important;
      }

      .shadow-content [style*="color: #000"],
      .shadow-content [style*="color:#000"],
      .shadow-content [style*="color: #111"],
      .shadow-content [style*="color: #222"],
      .shadow-content [style*="color: #333"],
      .shadow-content [style*="color: rgb(0, 0, 0)"],
      .shadow-content [style*="color: rgb(34, 34, 34)"],
      .shadow-content [style*="color: black"] {
        color: #E6E3DC !important;
      }

      img:not(table img) {
        max-width: 100%;
        height: auto !important;
      }
    `;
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

    h1, h2, h3, h4 {
      font-weight: 600;
      color: #1C1B18;
    }

    p {
      margin: 0 0 8px;
    }

    a {
      text-decoration: none;
      color: #B54F24;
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
  `;
}

function updateContent() {
  if (!shadowRoot) return;
  const effectiveDark = uiStore.dark && !props.forceLight;

  const style = document.createElement('style');
  style.textContent = buildHostCss(effectiveDark);

  const content = document.createElement('div');
  content.className = 'shadow-content';

  const doc = new DOMParser().parseFromString(sanitizeEmailHtml(props.html) || '', 'text/html');
  if (doc.body?.style?.cssText && !effectiveDark) {
    content.style.cssText = doc.body.style.cssText;
  }

  for (const node of doc.head.querySelectorAll('style')) {
    content.appendChild(document.importNode(node, true));
  }
  for (const node of [...doc.body.childNodes]) {
    if (node.nodeType === Node.ELEMENT_NODE && BLOCKED_TAGS.has(node.tagName)) continue;
    content.appendChild(document.importNode(node, true));
  }
  content.querySelectorAll('script,iframe,object,embed,link,meta,base,frame').forEach((node) => node.remove());

  shadowRoot.replaceChildren(style, content);
}

function autoScale() {
  if (!shadowRoot || !contentBox.value) return;
  const parent = contentBox.value;
  const shadowContent = shadowRoot.querySelector('.shadow-content');
  if (!shadowContent) return;

  const parentWidth = parent.offsetWidth;
  const childWidth = shadowContent.scrollWidth;
  if (childWidth === 0 || childWidth <= parentWidth) {
    shadowRoot.host.style.zoom = 1;
    return;
  }
  shadowRoot.host.style.zoom = parentWidth / childWidth;
}

onMounted(() => {
  shadowRoot = container.value.attachShadow({ mode: 'open' });
  updateContent();
  autoScale();
});

watch(
  () => [props.html, uiStore.dark, props.forceLight],
  () => {
    updateContent();
    autoScale();
  }
);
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
  }
}

.content-html {
  width: 100%;
  height: 100%;
}
</style>
