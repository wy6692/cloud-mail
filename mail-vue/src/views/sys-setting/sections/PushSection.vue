<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('forwardRules') }}</h3>
      </div>

      <SettingRow :title="$t('ruleModeLabel')">
        <a-radio-group v-model:value="ruleType">
          <a-radio :value="0">{{ $t('allEmailForward') }}</a-radio>
          <a-radio :value="1">{{ $t('ruleEmailForward') }}</a-radio>
        </a-radio-group>
      </SettingRow>

      <SettingRow v-if="ruleType === 1" :title="$t('ruleEmailListLabel')" stacked>
        <a-select
          v-model:value="ruleEmail"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          placeholder="user@example.com"
          style="width: 100%"
          @change="(v) => (ruleEmail = filterEmails(v))"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveRules">{{ $t('save') }}</a-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Telegram Bot</h3>
      </div>

      <SettingRow :title="$t('enableTgPush')">
        <a-switch v-model:checked="tgBotStatus" :checked-value="0" :un-checked-value="1" />
      </SettingRow>

      <div class="sec-card-body">
        <div class="form-grid">
          <div class="field field-full">
            <label>Bot Token</label>
            <a-input-password v-model:value="tgBotToken" :placeholder="$t('keepBlankHint')" />
          </div>
          <div class="field field-full">
            <label>Chat ID</label>
            <a-select
              v-model:value="tgChatId"
              mode="tags"
              :open="false"
              :token-separators="[',', '，']"
              placeholder="123456789"
              style="width: 100%"
              @change="(v) => (tgChatId = filterChatIds(v))"
            />
          </div>
          <div class="field field-full">
            <label>{{ $t('customDomainLabel') }}</label>
            <a-input v-model:value="customDomain" :placeholder="originExample" />
          </div>
          <div class="field">
            <label>{{ $t('tgMsgFromLabel') }}</label>
            <a-select
              v-model:value="tgMsgFrom"
              :options="[
                { label: $t('show'), value: 'show' },
                { label: $t('onlyName'), value: 'only-name' },
                { label: $t('hide'), value: 'hide' },
              ]"
            />
          </div>
          <div class="field">
            <label>{{ $t('tgMsgToLabel') }}</label>
            <a-select
              v-model:value="tgMsgTo"
              :options="[
                { label: $t('show'), value: 'show' },
                { label: $t('hide'), value: 'hide' },
              ]"
            />
          </div>
          <div class="field">
            <label>{{ $t('tgMsgTextLabel') }}</label>
            <a-select
              v-model:value="tgMsgText"
              :options="[
                { label: $t('show'), value: 'show' },
                { label: $t('hide'), value: 'hide' },
              ]"
            />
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
        <a-button type="primary" :loading="saving" @click="saveTg">{{ $t('save') }}</a-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Webhook</h3>
      </div>

      <SettingRow :title="$t('enableWebhook')">
        <a-switch v-model:checked="webhookStatus" :checked-value="0" :un-checked-value="1" />
      </SettingRow>

      <div class="sec-card-body">
        <div class="form-grid">
          <div class="field field-full">
            <label>Webhook URL</label>
            <a-input v-model:value="webhookUrl" placeholder="https://your-server.com/webhook/mail" />
          </div>
          <div class="field">
            <label>{{ $t('webhookSecretLabel') }}</label>
            <a-input v-model:value="webhookSecret" placeholder="Secret" />
          </div>
          <div class="field">
            <label>{{ $t('webhookRetryLabel') }}</label>
            <a-input-number v-model:value="webhookRetry" :min="0" :max="5" style="width: 100%" />
          </div>
        </div>

        <GuideBox :title="$t('webhookGuideTitle')">
          <div class="payload-head">
            <span>POST <code>application/json</code></span>
            <button type="button" class="copy-mini-btn" @click="copyPayload">
              <Copy :size="12" />
              <span>{{ $t('copy') }}</span>
            </button>
          </div>
          <pre>{{ webhookPayloadExample }}</pre>
        </GuideBox>
      </div>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveWebhook">{{ $t('save') }}</a-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('forwardThirdEmail') }}</h3>
      </div>

      <SettingRow :title="$t('enableThirdForward')">
        <a-switch v-model:checked="forwardStatus" :checked-value="0" :un-checked-value="1" />
      </SettingRow>

      <SettingRow :title="$t('targetForwardEmails')" :desc="$t('targetForwardDesc')" stacked>
        <a-select
          v-model:value="forwardEmail"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          placeholder="yourname@gmail.com"
          style="width: 100%"
          @change="(v) => (forwardEmail = filterEmails(v))"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveForward">{{ $t('save') }}</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { Copy } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { isEmail, isIpUrl } from '@/utils/verify-utils.js'
import { toOssDomain } from '@/utils/convert.js'
import SettingRow from '../components/SettingRow.vue'
import GuideBox from '../components/GuideBox.vue'

const { t } = useI18n()
const originExample = window.location.origin

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true },
})

const ruleType = ref(0)
const ruleEmail = ref([])
const tgBotStatus = ref(1)
const tgBotToken = ref('')
const tgChatId = ref([])
const customDomain = ref('')
const tgMsgFrom = ref('only-name')
const tgMsgTo = ref('show')
const tgMsgText = ref('hide')
const webhookStatus = ref(1)
const webhookUrl = ref('')
const webhookRetry = ref(0)
const webhookSecret = ref('')
const forwardStatus = ref(1)
const forwardEmail = ref([])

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
}`

watch(
  () => props.setting,
  (s) => {
    ruleType.value = s.ruleType ?? 0
    ruleEmail.value = s.ruleEmail ? s.ruleEmail.split(',').filter(Boolean) : []
    tgBotStatus.value = s.tgBotStatus ?? 1
    tgBotToken.value = ''
    tgChatId.value = s.tgChatId ? s.tgChatId.split(',').filter(Boolean) : []
    customDomain.value = s.customDomain || ''
    tgMsgFrom.value = s.tgMsgFrom || 'only-name'
    tgMsgTo.value = s.tgMsgTo || 'show'
    tgMsgText.value = s.tgMsgText || 'hide'
    webhookStatus.value = s.webhookStatus ?? 1
    webhookUrl.value = s.webhookUrl || ''
    webhookRetry.value = s.webhookRetry ?? 0
    webhookSecret.value = s.webhookSecret || ''
    forwardStatus.value = s.forwardStatus ?? 1
    forwardEmail.value = s.forwardEmail ? s.forwardEmail.split(',').filter(Boolean) : []
  },
  { immediate: true, deep: true }
)

function filterEmails(list) {
  const valid = []
  for (const raw of list || []) {
    const e = String(raw).trim()
    if (isEmail(e) && !valid.includes(e)) valid.push(e)
  }
  return valid
}

function filterChatIds(list) {
  const valid = []
  for (const raw of list || []) {
    const id = String(raw).trim()
    if (id && !isNaN(Number(id)) && !valid.includes(id)) valid.push(id)
  }
  return valid
}

function saveRules() {
  props.editSetting({ ruleType: ruleType.value, ruleEmail: ruleEmail.value.join(',') }, true)
}

function saveTg() {
  const form = {
    customDomain: customDomain.value,
    tgBotStatus: tgBotStatus.value,
    tgChatId: tgChatId.value.join(','),
    tgMsgFrom: tgMsgFrom.value,
    tgMsgText: tgMsgText.value,
    tgMsgTo: tgMsgTo.value,
  }
  if (tgBotToken.value) form.tgBotToken = tgBotToken.value
  props.editSetting(form, true)
}

function saveWebhook() {
  let retry = Number(webhookRetry.value)
  if (isNaN(retry) || retry < 0) retry = 0
  const url = toOssDomain(webhookUrl.value.trim())
  if (isIpUrl(url)) {
    message.warning(t('webhookIpNotSupported'))
    return
  }
  props.editSetting(
    {
      webhookStatus: webhookStatus.value,
      webhookUrl: url,
      webhookRetry: retry,
      webhookSecret: webhookSecret.value.trim(),
    },
    true
  )
}

function saveForward() {
  props.editSetting(
    {
      forwardStatus: forwardStatus.value,
      forwardEmail: forwardEmail.value.join(','),
    },
    true
  )
}

async function copyPayload() {
  await navigator.clipboard?.writeText(webhookPayloadExample)
  message.success(t('copySuccessMsg'))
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
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  color: var(--cm-text-secondary);
  font-size: 11.5px;
  line-height: 1;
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
