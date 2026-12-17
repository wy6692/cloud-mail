<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('turnstileSetting') }}</h3>
      </div>

      <div class="sec-card-body">
        <div class="key-grid">
          <div class="field">
            <label>Site Key</label>
            <a-input
              v-model:value="turnstile.siteKey"
              :placeholder="setting.siteKey ? `${maskKey(setting.siteKey)} · ${$t('keepBlankHint')}` : '0x4AAAAAAA...'"
            />
          </div>
          <div class="field">
            <label>Secret Key</label>
            <a-input-password
              v-model:value="turnstile.secretKey"
              :placeholder="setting.siteKey ? $t('keepBlankHint') : '0x4AAAAAAA...'"
            />
          </div>
        </div>

        <GuideBox :title="$t('turnstileGuideTitle')">
          <ol>
            <li>{{ $t('turnstileGuideStep1') }}</li>
            <li>{{ $t('turnstileGuideStep2', { host: hostExample }) }}</li>
            <li>{{ $t('turnstileGuideStep3') }}</li>
          </ol>
        </GuideBox>
      </div>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveTurnstile">{{ $t('save') }}</a-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('verifyTriggerTitle') }}</h3>
      </div>

      <SettingRow :title="$t('loginVerifyLabel')" :desc="$t('verifyRuleHint')">
        <a-select v-model:value="setting.loginVerify" style="width: 116px" :options="verifyOptions" @change="change" />
        <template v-if="setting.loginVerify === 2">
          <a-input-number v-model:value="loginVerifyCount" :min="1" :max="100" size="small" style="width: 82px" />
          <a-button size="small" @click="saveCount('loginVerifyCount', loginVerifyCount)">{{ $t('save') }}</a-button>
        </template>
      </SettingRow>

      <SettingRow :title="$t('regVerifyLabel')">
        <a-select v-model:value="setting.registerVerify" style="width: 116px" :options="verifyOptions" @change="change" />
        <template v-if="setting.registerVerify === 2">
          <a-input-number v-model:value="regVerifyCount" :min="1" :max="100" size="small" style="width: 82px" />
          <a-button size="small" @click="saveCount('regVerifyCount', regVerifyCount)">{{ $t('save') }}</a-button>
        </template>
      </SettingRow>

      <SettingRow :title="$t('addEmailVerifyLabel')">
        <a-select v-model:value="setting.addEmailVerify" style="width: 116px" :options="verifyOptions" @change="change" />
        <template v-if="setting.addEmailVerify === 2">
          <a-input-number v-model:value="addVerifyCount" :min="1" :max="100" size="small" style="width: 82px" />
          <a-button size="small" @click="saveCount('addVerifyCount', addVerifyCount)">{{ $t('save') }}</a-button>
        </template>
      </SettingRow>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '../components/SettingRow.vue'
import GuideBox from '../components/GuideBox.vue'

const { t } = useI18n()
const hostExample = window.location.host

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true },
})

const verifyOptions = computed(() => [
  { label: t('enable'), value: 0 },
  { label: t('disable'), value: 1 },
  { label: t('rulesVerify'), value: 2 },
])

const turnstile = reactive({ siteKey: '', secretKey: '' })
const loginVerifyCount = ref(1)
const regVerifyCount = ref(1)
const addVerifyCount = ref(1)

watch(
  () => props.setting,
  (s) => {
    loginVerifyCount.value = s.loginVerifyCount || 1
    regVerifyCount.value = s.regVerifyCount || 1
    addVerifyCount.value = s.addVerifyCount || 1
  },
  { immediate: true, deep: true }
)

function maskKey(val) {
  return val ? `${String(val).slice(0, 8)}******` : ''
}

function saveTurnstile() {
  const payload = {}
  if (turnstile.siteKey.trim()) payload.siteKey = turnstile.siteKey.trim()
  if (turnstile.secretKey.trim()) payload.secretKey = turnstile.secretKey.trim()
  if (!Object.keys(payload).length) return
  props.editSetting(payload, true)
  turnstile.siteKey = ''
  turnstile.secretKey = ''
}

function saveCount(key, value) {
  props.editSetting({ [key]: value || 1 }, true)
}
</script>

<style scoped lang="scss">
.sec-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sec-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;
}

.sec-card-head {
  padding: 13px 18px 11px;
  border-bottom: 1px solid var(--cm-border-subtle);

  h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }
}

.sec-card-body {
  padding: 16px 18px;
}

.key-grid {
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
  padding: 11px 18px;
  border-top: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-list);
  display: flex;
  justify-content: flex-end;
}
</style>
