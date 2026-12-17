<template>
  <div class="sec-stack">
    <div class="callback-banner">
      <div class="cb-title">{{ $t('oauthCallbackLabel') }}</div>
      <div class="cb-url-row">
        <code class="cb-url cm-mono">{{ callbackUrl }}</code>
        <el-button size="small" @click="copyCallback">
          <Icon icon="lucide:copy" width="13" height="13" style="margin-right: 4px" />
          {{ $t('copy') }}
        </el-button>
      </div>
    </div>

    <div v-for="p in platforms" :key="p.key" class="sec-card">
      <div class="sec-card-head oauth-head">
        <div class="oauth-title-wrap">
          <img v-if="p.iconType === 'image'" :src="p.icon" class="oauth-icon-img" alt="" />
          <Icon v-else :icon="p.icon" width="19" height="19" />
          <h3>{{ p.label }}</h3>
        </div>
        <el-switch
          v-model="forms[p.key].switch"
          :active-value="0"
          :inactive-value="1"
        />
      </div>

      <div class="sec-card-body">
        <div class="oauth-grid">
          <div class="field">
            <label>Client ID</label>
            <el-input v-model="forms[p.key].clientId" placeholder="Client ID" />
          </div>
          <div class="field">
            <label>Client Secret</label>
            <el-input v-model="forms[p.key].clientSecret" type="password" show-password placeholder="Client Secret" />
          </div>
        </div>
      </div>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="savePlatform(p.key)">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const callbackUrl = `${window.location.origin}/login`;

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true }
});

const platforms = [
  { key: 'github', label: 'GitHub', icon: 'codicon:github-inverted', iconType: 'iconify' },
  { key: 'google', label: 'Google', icon: 'devicon:google', iconType: 'iconify' },
  { key: 'linuxdo', label: 'Linux.do', icon: '/image/linuxdo.webp', iconType: 'image' }
];

const forms = reactive({
  github: { clientId: '', clientSecret: '', switch: 1 },
  google: { clientId: '', clientSecret: '', switch: 1 },
  linuxdo: { clientId: '', clientSecret: '', switch: 1 }
});

watch(
  () => props.setting,
  (s) => {
    platforms.forEach(p => {
      forms[p.key].clientId = s[p.key + 'ClientId'] || '';
      forms[p.key].clientSecret = s[p.key + 'ClientSecret'] || '';
      forms[p.key].switch = s[p.key + 'Switch'] ?? 1;
    });
  },
  { immediate: true, deep: true }
);

function savePlatform(key) {
  props.editSetting({
    [key + 'ClientId']: forms[key].clientId.trim(),
    [key + 'ClientSecret']: forms[key].clientSecret.trim(),
    [key + 'Switch']: forms[key].switch
  }, true);
}

async function copyCallback() {
  await navigator.clipboard?.writeText(callbackUrl);
  ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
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
  }

  .oauth-icon-img {
    width: 19px;
    height: 19px;
    border-radius: 50%;
    object-fit: cover;
  }

  h3 {
    font-size: 14px;
    font-weight: 600;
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
