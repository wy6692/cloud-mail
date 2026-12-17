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
            <el-input v-model="turnstile.siteKey" :placeholder="setting.siteKey ? `${maskKey(setting.siteKey)} · ${$t('keepBlankHint')}` : '0x4AAAAAAA...'" />
          </div>
          <div class="field">
            <label>Secret Key</label>
            <el-input v-model="turnstile.secretKey" type="password" show-password :placeholder="setting.siteKey ? $t('keepBlankHint') : '0x4AAAAAAA...'" />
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
        <el-button type="primary" :loading="saving" @click="saveTurnstile">{{ $t('save') }}</el-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('verifyTriggerTitle') }}</h3>
      </div>

      <SettingRow :title="$t('loginVerifyLabel')" :desc="$t('verifyRuleHint')">
        <el-select v-model="setting.loginVerify" style="width: 112px" @change="change">
          <el-option :label="$t('enable')" :value="0" />
          <el-option :label="$t('disable')" :value="1" />
          <el-option :label="$t('rulesVerify')" :value="2" />
        </el-select>
        <template v-if="setting.loginVerify === 2">
          <el-input-number v-model="loginVerifyCount" :min="1" :max="100" size="small" style="width: 96px" />
          <el-button size="small" @click="saveCount('loginVerifyCount', loginVerifyCount)">{{ $t('save') }}</el-button>
        </template>
      </SettingRow>

      <SettingRow :title="$t('regVerifyLabel')">
        <el-select v-model="setting.registerVerify" style="width: 112px" @change="change">
          <el-option :label="$t('enable')" :value="0" />
          <el-option :label="$t('disable')" :value="1" />
          <el-option :label="$t('rulesVerify')" :value="2" />
        </el-select>
        <template v-if="setting.registerVerify === 2">
          <el-input-number v-model="regVerifyCount" :min="1" :max="100" size="small" style="width: 96px" />
          <el-button size="small" @click="saveCount('regVerifyCount', regVerifyCount)">{{ $t('save') }}</el-button>
        </template>
      </SettingRow>

      <SettingRow :title="$t('addEmailVerifyLabel')">
        <el-select v-model="setting.addEmailVerify" style="width: 112px" @change="change">
          <el-option :label="$t('enable')" :value="0" />
          <el-option :label="$t('disable')" :value="1" />
          <el-option :label="$t('rulesVerify')" :value="2" />
        </el-select>
        <template v-if="setting.addEmailVerify === 2">
          <el-input-number v-model="addVerifyCount" :min="1" :max="100" size="small" style="width: 96px" />
          <el-button size="small" @click="saveCount('addVerifyCount', addVerifyCount)">{{ $t('save') }}</el-button>
        </template>
      </SettingRow>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import SettingRow from '../components/SettingRow.vue';
import GuideBox from '../components/GuideBox.vue';

const hostExample = window.location.host;

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true }
});

const turnstile = reactive({ siteKey: '', secretKey: '' });
const loginVerifyCount = ref(1);
const regVerifyCount = ref(1);
const addVerifyCount = ref(1);

watch(
  () => props.setting,
  (s) => {
    loginVerifyCount.value = s.loginVerifyCount || 1;
    regVerifyCount.value = s.regVerifyCount || 1;
    addVerifyCount.value = s.addVerifyCount || 1;
  },
  { immediate: true, deep: true }
);

function maskKey(val) {
  return val ? `${String(val).slice(0, 8)}******` : '';
}

function saveTurnstile() {
  const payload = {};
  if (turnstile.siteKey.trim()) payload.siteKey = turnstile.siteKey.trim();
  if (turnstile.secretKey.trim()) payload.secretKey = turnstile.secretKey.trim();
  if (!Object.keys(payload).length) return;
  props.editSetting(payload, true);
  turnstile.siteKey = '';
  turnstile.secretKey = '';
}

function saveCount(key, value) {
  props.editSetting({ [key]: value || 1 }, true);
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
