<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('oss') }}</h3>
      </div>

      <SettingRow :title="$t('r2DomainLabel')" :desc="$t('r2DomainDesc')" stacked>
        <div class="inline-row">
          <a-input v-model:value="r2DomainInput" placeholder="https://oss.example.com" style="flex: 1" />
          <a-button type="primary" :loading="saving" @click="saveR2Domain">{{ $t('save') }}</a-button>
        </div>
      </SettingRow>

      <div class="sec-card-body">
        <GuideBox :title="$t('r2GuideTitle')">
          <ol>
            <li>{{ $t('r2GuideStep1') }}</li>
            <li>{{ $t('r2GuideStep2') }}</li>
            <li>{{ $t('r2GuideStep3') }}</li>
          </ol>
        </GuideBox>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('s3Configuration') }}</h3>
      </div>

      <div class="sec-card-body">
        <div class="s3-grid">
          <div class="field">
            <label>Bucket</label>
            <a-input v-model:value="s3.bucket" placeholder="my-mail-bucket" />
          </div>
          <div class="field">
            <label>Region</label>
            <a-input v-model:value="s3.region" placeholder="auto" />
          </div>
          <div class="field field-full">
            <label>Endpoint</label>
            <a-input v-model:value="s3.endpoint" placeholder="https://<account-id>.r2.cloudflarestorage.com" />
          </div>
          <div class="field">
            <label>Access Key ID</label>
            <a-input-password
              v-model:value="s3.s3AccessKey"
              :placeholder="setting.hasS3 ? $t('keepBlankHint') : 'Access Key'"
            />
          </div>
          <div class="field">
            <label>Secret Access Key</label>
            <a-input-password
              v-model:value="s3.s3SecretKey"
              :placeholder="setting.hasS3 ? $t('keepBlankHint') : 'Secret Key'"
            />
          </div>
          <div class="field field-full path-style-row">
            <div class="path-label">Force Path Style</div>
            <a-switch v-model:checked="s3.forcePathStyle" :checked-value="0" :un-checked-value="1" />
          </div>
        </div>
      </div>

      <div class="sec-card-footer">
        <a-button v-if="setting.bucket || setting.endpoint" danger :loading="saving" @click="clearS3">
          {{ $t('clear') }}
        </a-button>
        <a-button type="primary" :loading="saving" @click="saveS3">{{ $t('save') }}</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import SettingRow from '../components/SettingRow.vue'
import GuideBox from '../components/GuideBox.vue'

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true },
})

const r2DomainInput = ref('')
const s3 = reactive({
  bucket: '',
  endpoint: '',
  region: '',
  s3AccessKey: '',
  s3SecretKey: '',
  forcePathStyle: 1,
})

watch(
  () => props.setting,
  (val) => {
    r2DomainInput.value = val.r2Domain || ''
    s3.bucket = val.bucket || ''
    s3.endpoint = val.endpoint || ''
    s3.region = val.region || ''
    s3.forcePathStyle = val.forcePathStyle ?? 1
    s3.s3AccessKey = ''
    s3.s3SecretKey = ''
  },
  { immediate: true, deep: true }
)

function saveR2Domain() {
  props.editSetting({ r2Domain: r2DomainInput.value.trim() }, true)
}

function saveS3() {
  const payload = {
    bucket: s3.bucket,
    endpoint: s3.endpoint,
    region: s3.region,
    forcePathStyle: s3.forcePathStyle,
  }
  if (s3.s3AccessKey) payload.s3AccessKey = s3.s3AccessKey
  if (s3.s3SecretKey) payload.s3SecretKey = s3.s3SecretKey
  props.editSetting(payload, true)
}

function clearS3() {
  props.editSetting(
    {
      bucket: '',
      endpoint: '',
      region: '',
      s3AccessKey: '',
      s3SecretKey: '',
      forcePathStyle: 1,
    },
    true
  )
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

.inline-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.s3-grid {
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

  .field-full {
    grid-column: 1 / -1;
  }

  .path-style-row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding-top: 4px;

    .path-label {
      font-size: 13px;
      font-weight: 500;
      color: var(--cm-text-primary);
    }
  }
}

.sec-card-footer {
  padding: 11px 18px;
  border-top: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-list);
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
