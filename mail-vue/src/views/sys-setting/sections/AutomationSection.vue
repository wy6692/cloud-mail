<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>Workers AI</h3>
      </div>

      <SettingRow :title="$t('enableAiCode')" :desc="$t('enableAiCodeDesc')">
        <el-switch
          v-model="setting.aiCode"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('aiCodeFilterLabel')" stacked>
        <el-input-tag
          v-model="aiCodeFilter"
          placeholder="newsletter@example.com"
          @add-tag="aiCodeFilterAddTag"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveAiFilter">{{ $t('save') }}</el-button>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('autoClean') }}</h3>
      </div>

      <SettingRow :title="$t('autoCleanDaysLabel')" :desc="$t('autoCleanDaysDesc')">
        <el-input-number v-model="autoCleanDays" :min="0" :max="3650" />
      </SettingRow>

      <SettingRow :title="$t('autoCleanExcludeLabel')" stacked>
        <el-input-tag
          v-model="autoCleanExclude"
          placeholder="admin@example.com"
          @add-tag="autoCleanExcludeAddTag"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="saveAutoClean">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { isDomain, isEmail } from '@/utils/verify-utils.js';
import SettingRow from '../components/SettingRow.vue';

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  beforeChange: { type: Function, required: true },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true }
});

const aiCodeFilter = ref([]);
const autoCleanDays = ref(0);
const autoCleanExclude = ref([]);

watch(
  () => props.setting,
  (s) => {
    aiCodeFilter.value = s.aiCodeFilter ? s.aiCodeFilter.split(',').filter(Boolean) : [];
    autoCleanDays.value = s.autoCleanDays ?? 0;
    autoCleanExclude.value = s.autoCleanExclude ? s.autoCleanExclude.split(',').filter(Boolean) : [];
  },
  { immediate: true, deep: true }
);

function aiCodeFilterAddTag(val) {
  const list = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  aiCodeFilter.value.pop();
  list.forEach(item => {
    if ((isEmail(item) || isDomain(item)) && !aiCodeFilter.value.includes(item)) {
      aiCodeFilter.value.push(item);
    }
  });
}

function autoCleanExcludeAddTag(val) {
  const list = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  autoCleanExclude.value.pop();
  list.forEach(item => {
    if (isEmail(item) && !autoCleanExclude.value.includes(item)) {
      autoCleanExclude.value.push(item);
    }
  });
}

function saveAiFilter() {
  props.editSetting({ aiCodeFilter: aiCodeFilter.value.join(',') }, true);
}

function saveAutoClean() {
  props.editSetting({
    autoCleanDays: autoCleanDays.value,
    autoCleanExclude: autoCleanExclude.value.join(',')
  }, true);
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
