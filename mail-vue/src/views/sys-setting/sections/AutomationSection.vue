<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Workers AI</h3>
      </div>

      <SettingRow :title="$t('enableAiCode')" :desc="$t('enableAiCodeDesc')">
        <a-switch
          v-model:checked="setting.aiCode"
          :checked-value="0"
          :un-checked-value="1"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('aiCodeFilterLabel')" stacked>
        <a-select
          v-model:value="aiCodeFilter"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          placeholder="newsletter@example.com"
          style="width: 100%"
          @change="sanitizeAiFilter"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveAiFilter">{{ $t('save') }}</a-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('autoClean') }}</h3>
      </div>

      <SettingRow :title="$t('autoCleanDaysLabel')" :desc="$t('autoCleanDaysDesc')">
        <a-input-number v-model:value="autoCleanDays" :min="0" :max="3650" style="width: 112px" />
      </SettingRow>

      <SettingRow :title="$t('autoCleanExcludeLabel')" stacked>
        <a-select
          v-model:value="autoCleanExclude"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          placeholder="admin@example.com"
          style="width: 100%"
          @change="sanitizeCleanExclude"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="saveAutoClean">{{ $t('save') }}</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { isDomain, isEmail } from '@/utils/verify-utils.js'
import SettingRow from '../components/SettingRow.vue'

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true },
})

const aiCodeFilter = ref([])
const autoCleanDays = ref(0)
const autoCleanExclude = ref([])

watch(
  () => props.setting,
  (s) => {
    aiCodeFilter.value = s.aiCodeFilter ? s.aiCodeFilter.split(',').filter(Boolean) : []
    autoCleanDays.value = s.autoCleanDays ?? 0
    autoCleanExclude.value = s.autoCleanExclude ? s.autoCleanExclude.split(',').filter(Boolean) : []
  },
  { immediate: true, deep: true }
)

function sanitizeAiFilter(list) {
  const valid = []
  for (const raw of list || []) {
    const item = String(raw).trim()
    if ((isEmail(item) || isDomain(item)) && !valid.includes(item)) valid.push(item)
  }
  aiCodeFilter.value = valid
}

function sanitizeCleanExclude(list) {
  const valid = []
  for (const raw of list || []) {
    const item = String(raw).trim()
    if (isEmail(item) && !valid.includes(item)) valid.push(item)
  }
  autoCleanExclude.value = valid
}

function saveAiFilter() {
  props.editSetting({ aiCodeFilter: aiCodeFilter.value.join(',') }, true)
}

function saveAutoClean() {
  props.editSetting(
    {
      autoCleanDays: autoCleanDays.value,
      autoCleanExclude: autoCleanExclude.value.join(','),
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

.sec-card-footer {
  padding: 11px 18px;
  border-top: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-list);
  display: flex;
  justify-content: flex-end;
}
</style>
