<template>
  <a-modal
    :open="open"
    :width="480"
    centered
    :mask-closable="true"
    @cancel="handleClose"
  >
    <template #title>
      <div class="link-modal-title">
        <span class="title-icon">
          <ExternalLink :size="16" />
        </span>
        <span>{{ $t('externalLinkTitle') }}</span>
      </div>
    </template>

    <div class="link-modal-body" v-if="linkInfo">
      <p class="link-desc">{{ $t('externalLinkDesc') }}</p>

      <div class="link-host-row" v-if="linkInfo.hostname">
        <span class="host-label">{{ $t('externalLinkTarget') }}</span>
        <span class="host-value cm-mono">{{ linkInfo.hostname }}</span>
        <span v-if="linkInfo.isInsecureHttp" class="http-warn-tag">
          <AlertTriangle :size="12" />
          <span>{{ $t('externalLinkInsecure') }}</span>
        </span>
      </div>

      <div class="link-url-box cm-mono">{{ linkInfo.href }}</div>
    </div>

    <template #footer>
      <div class="link-modal-footer">
        <a-button @click="handleCopy">
          <template #icon><Copy :size="13" style="margin-right: 4px; vertical-align: -2px" /></template>
          {{ $t('copyLink') }}
        </a-button>
        <div class="footer-right">
          <a-button @click="handleClose">{{ $t('cancel') }}</a-button>
          <a-button type="primary" @click="handleConfirm">
            <template #icon><ExternalLink :size="13" style="margin-right: 4px; vertical-align: -2px" /></template>
            {{ $t('openInNewWindow') }}
          </a-button>
        </div>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { computed } from 'vue'
import { message } from 'ant-design-vue'
import { useI18n } from 'vue-i18n'
import { ExternalLink, AlertTriangle, Copy } from 'lucide-vue-next'
import { openEmailLinkInNewWindow, resolveEmailLink } from '@/utils/email-html.js'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  href: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:open'])
const { t } = useI18n()

const linkInfo = computed(() => {
  const resolved = resolveEmailLink(props.href)
  return resolved.type === 'external' ? resolved : null
})

function handleClose() {
  emit('update:open', false)
}

async function handleCopy() {
  if (!linkInfo.value?.href) return
  try {
    await navigator.clipboard.writeText(linkInfo.value.href)
    message.success(t('copySuccessMsg'))
  } catch {
    message.error(t('copyFailMsg'))
  }
}

function handleConfirm() {
  if (!linkInfo.value?.href) {
    handleClose()
    return
  }
  openEmailLinkInNewWindow(linkInfo.value.href)
  handleClose()
}
</script>

<style scoped lang="scss">
.link-modal-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--cm-text-primary);

  .title-icon {
    width: 28px;
    height: 28px;
    border-radius: var(--cm-radius-sm);
    background: var(--cm-accent-soft);
    border: 1px solid var(--cm-accent-border);
    color: var(--cm-accent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
}

.link-modal-body {
  padding: 4px 0 2px;
}

.link-desc {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--cm-text-secondary);
}

.link-host-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 12.5px;

  .host-label {
    color: var(--cm-text-muted);
  }

  .host-value {
    padding: 2px 8px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-text-primary);
    font-weight: 600;
    word-break: break-all;
  }

  .http-warn-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-warning-soft);
    color: var(--cm-warning);
    font-size: 11.5px;
    font-weight: 500;
  }
}

.link-url-box {
  padding: 10px 12px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  color: var(--cm-text-primary);
  font-size: 12px;
  line-height: 1.55;
  word-break: break-all;
  max-height: 132px;
  overflow-y: auto;
  user-select: all;
}

.link-modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  .footer-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}
</style>
