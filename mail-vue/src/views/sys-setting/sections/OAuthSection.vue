<template>
  <div class="sec-stack">
    <div class="callback-banner">
      <div class="cb-title">{{ $t('oauthCallbackLabel') }}</div>
      <div class="cb-url-row">
        <code class="cb-url cm-mono">{{ callbackUrl }}</code>
        <a-button size="small" @click="copyCallback">
          <span class="btn-ic-wrap">
            <Copy :size="13" />
            {{ $t('copy') }}
          </span>
        </a-button>
      </div>
    </div>

    <div v-for="p in platforms" :key="p.key" class="sec-card">
      <div class="sec-card-head oauth-head">
        <div class="oauth-title-wrap">
          <img v-if="p.key === 'linuxdo'" src="/image/linuxdo.webp" class="oauth-icon-img" alt="" />
          <svg v-else-if="p.key === 'google'" class="oauth-svg" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"/>
            <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"/>
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"/>
          </svg>
          <svg v-else-if="p.key === 'github'" class="oauth-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.1c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.79 1.07.79 2.15v3.19c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
          </svg>
          <h3>{{ p.label }}</h3>
        </div>
        <a-switch v-model:checked="forms[p.key].switch" :checked-value="0" :un-checked-value="1" />
      </div>

      <div class="sec-card-body">
        <div class="oauth-grid">
          <div class="field">
            <label>Client ID</label>
            <a-input v-model:value="forms[p.key].clientId" placeholder="Client ID" />
          </div>
          <div class="field">
            <label>Client Secret</label>
            <a-input-password v-model:value="forms[p.key].clientSecret" placeholder="Client Secret" />
          </div>
        </div>
      </div>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="savePlatform(p.key)">{{ $t('save') }}</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue'
import { message } from 'ant-design-vue'
import { Copy } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const callbackUrl = `${window.location.origin}/login`

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true },
})

const platforms = [
  { key: 'github', label: 'GitHub' },
  { key: 'google', label: 'Google' },
  { key: 'linuxdo', label: 'Linux.do' },
]

const forms = reactive({
  github: { clientId: '', clientSecret: '', switch: 1 },
  google: { clientId: '', clientSecret: '', switch: 1 },
  linuxdo: { clientId: '', clientSecret: '', switch: 1 },
})

watch(
  () => props.setting,
  (s) => {
    platforms.forEach((p) => {
      forms[p.key].clientId = s[p.key + 'ClientId'] || ''
      forms[p.key].clientSecret = s[p.key + 'ClientSecret'] || ''
      forms[p.key].switch = s[p.key + 'Switch'] ?? 1
    })
  },
  { immediate: true, deep: true }
)

function savePlatform(key) {
  props.editSetting(
    {
      [key + 'ClientId']: forms[key].clientId.trim(),
      [key + 'ClientSecret']: forms[key].clientSecret.trim(),
      [key + 'Switch']: forms[key].switch,
    },
    true
  )
}

async function copyCallback() {
  await navigator.clipboard?.writeText(callbackUrl)
  message.success(t('copySuccessMsg'))
}
</script>

<style scoped lang="scss">
.sec-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.callback-banner {
  padding: 13px 16px;
  border-radius: var(--cm-radius-lg);
  background: var(--cm-accent-soft);
  border: 1px solid var(--cm-accent-border);

  .cb-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--cm-accent);
  }

  .cb-url-row {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .cb-url {
    padding: 4px 10px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-bg-surface);
    border: 1px solid var(--cm-border);
    font-size: 12.5px;
    color: var(--cm-text-primary);
    word-break: break-all;
  }
}

.btn-ic-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.sec-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;
}

.oauth-head {
  padding: 12px 18px;
  border-bottom: 1px solid var(--cm-border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .oauth-title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--cm-text-primary);
  }

  .oauth-icon-img,
  .oauth-svg {
    display: block;
    width: 18px;
    height: 18px;
    object-fit: cover;
    flex-shrink: 0;
  }

  .oauth-icon-img {
    border-radius: 50%;
  }

  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--cm-text-primary);
  }
}

.sec-card-body {
  padding: 14px 18px;
}

.oauth-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 14px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;

    label {
      font-size: 12px;
      font-weight: 500;
      color: var(--cm-text-secondary);
    }
  }
}

.sec-card-footer {
  padding: 10px 18px;
  border-top: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-list);
  display: flex;
  justify-content: flex-end;
}
</style>
