<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('forwardRules') }}</h3>
      </div>

      <SettingRow :title="$t('ruleModeLabel')">
        <el-radio-group v-model="ruleType">
          <el-radio :value="0">{{ $t('allEmailForward') }}</el-radio>
          <el-radio :value="1">{{ $t('ruleEmailForward') }}</el-radio>
        </el-radio-group>
      </SettingRow>

      <SettingRow v-if="ruleType === 1" :title="$t('ruleEmailListLabel')" stacked>
        <el-input-tag v-model="ruleEmail" placeholder="user@example.com" @add-tag="ruleEmailAddTag" />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveRules">{{ $t('save') }}</el-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Telegram Bot</h3>
      </div>

      <SettingRow :title="$t('enableTgPush')">
        <el-switch v-model="tgBotStatus" :active-value="0" :inactive-value="1" />
      </SettingRow>

      <div class="sec-card-body">
        <div class="form-grid">
          <div class="field field-full">
            <label>Bot Token</label>
            <el-input v-model="tgBotToken" type="password" show-password :placeholder="$t('keepBlankHint')" />
          </div>
          <div class="field field-full">
            <label>Chat ID</label>
            <el-input-tag v-model="tgChatId" placeholder="123456789" @add-tag="addChatTag" />
          </div>
          <div class="field field-full">
            <label>{{ $t('customDomainLabel') }}</label>
            <el-input v-model="customDomain" :placeholder="originExample" />
          </div>
          <div class="field">
            <label>{{ $t('tgMsgFromLabel') }}</label>
            <el-select v-model="tgMsgFrom">
              <el-option :label="$t('show')" value="show" />
              <el-option :label="$t('onlyName')" value="only-name" />
              <el-option :label="$t('hide')" value="hide" />
            </el-select>
          </div>
          <div class="field">
            <label>{{ $t('tgMsgToLabel') }}</label>
            <el-select v-model="tgMsgTo">
              <el-option :label="$t('show')" value="show" />
              <el-option :label="$t('hide')" value="hide" />
            </el-select>
          </div>
          <div class="field">
            <label>{{ $t('tgMsgTextLabel') }}</label>
            <el-select v-model="tgMsgText">
              <el-option :label="$t('show')" value="show" />
              <el-option :label="$t('hide')" value="hide" />
            </el-select>
          </div>
        </div>

        <GuideBox :title="$t('tgGuideTitle')">
          <ol>
            <li>{{ $t('tgGuideStep1') }}</li>
            <li>{{ $t('tgGuideStep2') }}</li>
            <li>{{ $t('tgGuideStep3') }}</li>
          </ol>
        </GuideBox>
      </div>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveTg">{{ $t('save') }}</el-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Webhook</h3>
      </div>

      <SettingRow :title="$t('enableWebhook')">
        <el-switch v-model="webhookStatus" :active-value="0" :inactive-value="1" />
      </SettingRow>

      <div class="sec-card-body">
        <div class="form-grid">
          <div class="field field-full">
            <label>Webhook URL</label>
            <el-input v-model="webhookUrl" placeholder="https://your-server.com/webhook/mail" />
          </div>
          <div class="field">
            <label>{{ $t('webhookSecretLabel') }}</label>
            <el-input v-model="webhookSecret" placeholder="Secret" />
          </div>
          <div class="field">
            <label>{{ $t('webhookRetryLabel') }}</label>
            <el-input-number v-model="webhookRetry" :min="0" :max="5" style="width: 100%" />
          </div>
        </div>

        <GuideBox :title="$t('webhookGuideTitle')">
          <div class="payload-head">
            <span>POST <code>application/json</code></span>
            <button type="button" class="copy-mini-btn" @click="copyPayload">
              <Icon icon="lucide:copy" width="12" height="12" />
              <span>{{ $t('copy') }}</span>
            </button>
          </div>
          <pre>{{ webhookPayloadExample }}</pre>
        </GuideBox>
      </div>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveWebhook">{{ $t('save') }}</el-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('forwardThirdEmail') }}</h3>
      </div>

      <SettingRow :title="$t('enableThirdForward')">
        <el-switch v-model="forwardStatus" :active-value="0" :inactive-value="1" />
      </SettingRow>

      <SettingRow :title="$t('targetForwardEmails')" :desc="$t('targetForwardDesc')" stacked>
        <el-input-tag v-model="forwardEmail" placeholder="yourname@gmail.com" @add-tag="emailAddTag" />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveForward">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { isEmail, isIpUrl } from '@/utils/verify-utils.js';
import { toOssDomain } from '@/utils/convert.js';
import SettingRow from '../components/SettingRow.vue';
import GuideBox from '../components/GuideBox.vue';

const { t } = useI18n();
const originExample = window.location.origin;

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true }
});

const ruleType = ref(0);
const ruleEmail = ref([]);
const tgBotStatus = ref(1);
const tgBotToken = ref('');
const tgChatId = ref([]);
const customDomain = ref('');
const tgMsgFrom = ref('only-name');
const tgMsgTo = ref('show');
const tgMsgText = ref('hide');
const webhookStatus = ref(1);
const webhookUrl = ref('');
const webhookRetry = ref(0);
const webhookSecret = ref('');
const forwardStatus = ref(1);
const forwardEmail = ref([]);

const webhookPayloadExample = `{
  "emailId": 1,
  "sendEmail": "hello@example.com",
  "sendName": "hello",
  "toEmail": "admin@example.com",
  "toName": "admin",
  "subject": "Verification Code",
  "text": "Your code is 123456",
  "content": "<div>Your code is 123456</div>",
  "code": "123456",
  "createTime": "2026-12-17 13:30:00"
}`;

watch(
  () => props.setting,
  (s) => {
    ruleType.value = s.ruleType ?? 0;
    ruleEmail.value = s.ruleEmail ? s.ruleEmail.split(',').filter(Boolean) : [];
    tgBotStatus.value = s.tgBotStatus ?? 1;
    tgBotToken.value = '';
    tgChatId.value = s.tgChatId ? s.tgChatId.split(',').filter(Boolean) : [];
    customDomain.value = s.customDomain || '';
    tgMsgFrom.value = s.tgMsgFrom || 'only-name';
    tgMsgTo.value = s.tgMsgTo || 'show';
    tgMsgText.value = s.tgMsgText || 'hide';
    webhookStatus.value = s.webhookStatus ?? 1;
    webhookUrl.value = s.webhookUrl || '';
    webhookRetry.value = s.webhookRetry ?? 0;
    webhookSecret.value = s.webhookSecret || '';
    forwardStatus.value = s.forwardStatus ?? 1;
    forwardEmail.value = s.forwardEmail ? s.forwardEmail.split(',').filter(Boolean) : [];
  },
  { immediate: true, deep: true }
);

function ruleEmailAddTag(val) {
  const list = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  ruleEmail.value.pop();
  list.forEach(e => { if (isEmail(e) && !ruleEmail.value.includes(e)) ruleEmail.value.push(e); });
}

function addChatTag(val) {
  const list = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  tgChatId.value.pop();
  list.forEach(id => { if (!isNaN(Number(id)) && !tgChatId.value.includes(id)) tgChatId.value.push(id); });
}

function emailAddTag(val) {
  const list = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  forwardEmail.value.pop();
  list.forEach(e => { if (isEmail(e) && !forwardEmail.value.includes(e)) forwardEmail.value.push(e); });
}

function saveRules() {
  props.editSetting({ ruleType: ruleType.value, ruleEmail: ruleEmail.value.join(',') }, true);
}

function saveTg() {
  const form = {
    customDomain: customDomain.value,
    tgBotStatus: tgBotStatus.value,
    tgChatId: tgChatId.value.join(','),
    tgMsgFrom: tgMsgFrom.value,
    tgMsgText: tgMsgText.value,
    tgMsgTo: tgMsgTo.value
  };
  if (tgBotToken.value) form.tgBotToken = tgBotToken.value;
  props.editSetting(form, true);
}

function saveWebhook() {
  let retry = Number(webhookRetry.value);
  if (isNaN(retry) || retry < 0) retry = 0;
  const url = toOssDomain(webhookUrl.value.trim());
  if (isIpUrl(url)) {
    ElMessage({ message: t('webhookIpNotSupported'), type: 'warning', plain: true });
    return;
  }
  props.editSetting({
    webhookStatus: webhookStatus.value,
    webhookUrl: url,
    webhookRetry: retry,
    webhookSecret: webhookSecret.value.trim()
  }, true);
}

function saveForward() {
  props.editSetting({
    forwardStatus: forwardStatus.value,
    forwardEmail: forwardEmail.value.join(',')
  }, true);
}

async function copyPayload() {
  await navigator.clipboard?.writeText(webhookPayloadExample);
  ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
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

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

  .field-full {
    grid-column: 1 / -1;
  }
}

.payload-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.copy-mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  color: var(--cm-text-secondary);
  font-size: 11.5px;
  cursor: pointer;

  &:hover {
    color: var(--cm-accent);
    border-color: var(--cm-accent-border);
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
