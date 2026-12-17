<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('websiteSetting') }}</h3>
      </div>

      <SettingRow :title="$t('websiteReg')">
        <a-switch
          v-model:checked="setting.register"
          :checked-value="0"
          :un-checked-value="1"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('regKey')" :desc="$t('descRegKey')">
        <a-select
          v-model:value="setting.regKey"
          style="width: 112px"
          :options="[
            { label: $t('enable'), value: 0 },
            { label: $t('disable'), value: 1 },
            { label: $t('optional'), value: 2 },
          ]"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('loginDomain')" :desc="$t('descLoginDomain')">
        <a-switch
          v-model:checked="setting.loginDomain"
          :checked-value="1"
          :un-checked-value="0"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('multipleEmail')" :desc="$t('multipleEmailDesc')">
        <a-switch
          v-model:checked="setting.manyEmail"
          :checked-value="0"
          :un-checked-value="1"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('addAccount')">
        <a-switch
          v-model:checked="setting.addEmail"
          :checked-value="0"
          :un-checked-value="1"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('syncDelete')" :desc="$t('syncDeleteDesc')">
        <a-switch
          v-model:checked="setting.syncDelete"
          :checked-value="0"
          :un-checked-value="1"
          :disabled="saving"
          @change="change"
        />
      </SettingRow>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('emailPrefix') }}</h3>
      </div>

      <SettingRow :title="$t('minEmailPrefixLabel')">
        <a-input-number v-model:value="minEmailPrefix" :min="0" :max="20" style="width: 112px" />
      </SettingRow>

      <SettingRow :title="$t('prefixFilterLabel')" stacked>
        <a-select
          v-model:value="emailPrefixFilter"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          :placeholder="$t('prefixFilterPlaceholder')"
          style="width: 100%"
        />
      </SettingRow>

      <div class="sec-card-footer">
        <a-button type="primary" :loading="saving" @click="savePrefix">{{ $t('save') }}</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import SettingRow from '../components/SettingRow.vue'

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true },
})

const minEmailPrefix = ref(props.setting.minEmailPrefix ?? 0)
const emailPrefixFilter = ref([])

watch(
  () => [props.setting.minEmailPrefix, props.setting.emailPrefixFilter],
  () => {
    minEmailPrefix.value = props.setting.minEmailPrefix ?? 0
    emailPrefixFilter.value = Array.isArray(props.setting.emailPrefixFilter)
      ? [...props.setting.emailPrefixFilter]
      : props.setting.emailPrefixFilter
        ? String(props.setting.emailPrefixFilter).split(',').filter(Boolean)
        : []
  },
  { immediate: true }
)

function savePrefix() {
  props.editSetting(
    {
      minEmailPrefix: minEmailPrefix.value,
      emailPrefixFilter: emailPrefixFilter.value,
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
