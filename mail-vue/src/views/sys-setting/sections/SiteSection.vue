<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('websiteSetting') }}</h3>
      </div>

      <SettingRow :title="$t('websiteReg')">
        <el-switch
          v-model="setting.register"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('regKey')" :desc="$t('descRegKey')">
        <el-select v-model="setting.regKey" style="width: 112px" @change="change">
          <el-option :label="$t('enable')" :value="0" />
          <el-option :label="$t('disable')" :value="1" />
          <el-option :label="$t('optional')" :value="2" />
        </el-select>
      </SettingRow>

      <SettingRow :title="$t('loginDomain')" :desc="$t('descLoginDomain')">
        <el-switch
          v-model="setting.loginDomain"
          :active-value="1"
          :inactive-value="0"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('multipleEmail')" :desc="$t('multipleEmailDesc')">
        <el-switch
          v-model="setting.manyEmail"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('addAccount')">
        <el-switch
          v-model="setting.addEmail"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('syncDelete')" :desc="$t('syncDeleteDesc')">
        <el-switch
          v-model="setting.syncDelete"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('emailPrefix') }}</h3>
      </div>

      <SettingRow :title="$t('minEmailPrefixLabel')">
        <el-input-number v-model="minEmailPrefix" :min="0" :max="20" />
      </SettingRow>

      <SettingRow :title="$t('prefixFilterLabel')" stacked>
        <el-input-tag v-model="emailPrefixFilter" :placeholder="$t('prefixFilterPlaceholder')" />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="saving" @click="savePrefix">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import SettingRow from '../components/SettingRow.vue';

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  beforeChange: { type: Function, required: true },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true }
});

const minEmailPrefix = ref(props.setting.minEmailPrefix ?? 0);
const emailPrefixFilter = ref([]);

watch(
  () => [props.setting.minEmailPrefix, props.setting.emailPrefixFilter],
  () => {
    minEmailPrefix.value = props.setting.minEmailPrefix ?? 0;
    emailPrefixFilter.value = Array.isArray(props.setting.emailPrefixFilter)
      ? [...props.setting.emailPrefixFilter]
      : (props.setting.emailPrefixFilter ? String(props.setting.emailPrefixFilter).split(',').filter(Boolean) : []);
  },
  { immediate: true }
);

function savePrefix() {
  props.editSetting({
    minEmailPrefix: minEmailPrefix.value,
    emailPrefixFilter: emailPrefixFilter.value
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
