<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('emailSetting') }}</h3>
      </div>

      <SettingRow :title="$t('receiveEmail')">
        <el-switch
          v-model="setting.receive"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('autoRefresh')" :desc="$t('autoRefreshDesc')">
        <el-switch
          v-model="setting.autoRefresh"
          :active-value="2"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('noRecipientTitle')" :desc="$t('noRecipientDesc')">
        <el-switch
          v-model="setting.noRecipient"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>

      <SettingRow :title="$t('sendEmail')">
        <el-switch
          v-model="setting.send"
          :active-value="0"
          :inactive-value="1"
          :before-change="beforeChange"
          @change="change"
        />
      </SettingRow>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ setting.hasCfEmail ? $t('cloudflareEmailSending') : $t('sendChannelTitle') }}</h3>
      </div>

      <div class="sec-card-body">
        <div v-if="setting.hasCfEmail" class="channel-ok-banner">
          <Icon icon="lucide:check-circle-2" width="16" height="16" />
          <span>{{ $t('cfEmailActiveHint') }}</span>
        </div>

        <template v-else>
          <div class="resend-toolbar">
            <el-select v-model="resendForm.domain" style="width: 180px">
              <el-option v-for="d in setting.domainList" :key="d" :label="d" :value="d" />
            </el-select>
            <el-input
              v-model="resendForm.token"
              type="password"
              show-password
              placeholder="re_..."
              style="flex: 1"
            />
            <el-button type="primary" :loading="saving" @click="saveResend">{{ $t('save') }}</el-button>
          </div>

          <div v-if="resendList.length" class="resend-list">
            <div v-for="item in resendList" :key="item.key" class="resend-item">
              <span class="cm-mono domain-name">{{ item.key }}</span>
              <span class="cm-mono token-mask">{{ item.value }}</span>
            </div>
          </div>
        </template>

        <GuideBox :title="$t('sendChannelGuideTitle')">
          <ol>
            <li>{{ $t('sendChannelStep1') }}</li>
            <li>{{ $t('sendChannelStep2') }}</li>
            <li>{{ $t('sendChannelStep3') }}</li>
          </ol>
        </GuideBox>
      </div>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('blackList') }}</h3>
      </div>

      <SettingRow :title="$t('blackFromDesc')" stacked>
        <el-input-tag v-model="blackForm.blackFrom" :placeholder="$t('senderRules')" @add-tag="banEmailAddTag" />
      </SettingRow>

      <SettingRow :title="$t('blackSubjectDesc')" stacked>
        <el-input-tag v-model="blackForm.blackSubject" :placeholder="$t('enterKeyword')" />
      </SettingRow>

      <SettingRow :title="$t('blackContentDesc')" stacked>
        <el-input-tag v-model="blackForm.blackContent" :placeholder="$t('enterKeyword')" />
      </SettingRow>

      <div class="sec-card-footer">
        <el-button type="primary" :loading="blackSaving" @click="saveBlackList">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { setBlackList } from '@/request/setting.js';
import { isDomain, isEmail } from '@/utils/verify-utils.js';
import SettingRow from '../components/SettingRow.vue';
import GuideBox from '../components/GuideBox.vue';

const { t } = useI18n();

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  beforeChange: { type: Function, required: true },
  change: { type: Function, required: true },
  editSetting: { type: Function, required: true },
  reloadSettings: { type: Function, required: true }
});

const resendForm = reactive({
  domain: props.setting.domainList?.[0] || '',
  token: ''
});

const blackSaving = ref(false);
const blackForm = reactive({
  blackFrom: [],
  blackSubject: [],
  blackContent: []
});

const resendList = computed(() => {
  const map = props.setting.resendTokens || {};
  return Object.keys(map).map(key => ({ key, value: map[key] }));
});

watch(
  () => props.setting,
  (s) => {
    if (!resendForm.domain && s.domainList?.length) {
      resendForm.domain = s.domainList[0];
    }
    blackForm.blackFrom = s.blackFrom ? s.blackFrom.split(',').filter(Boolean) : [];
    blackForm.blackSubject = s.blackSubject ? s.blackSubject.split(',').filter(Boolean) : [];
    blackForm.blackContent = s.blackContent ? s.blackContent.split(',').filter(Boolean) : [];
  },
  { immediate: true, deep: true }
);

function saveResend() {
  if (!resendForm.domain) return;
  const domainKey = resendForm.domain.startsWith('@') ? resendForm.domain.slice(1) : resendForm.domain;
  props.editSetting({ resendTokens: { [domainKey]: resendForm.token } }, true);
  resendForm.token = '';
}

function banEmailAddTag(val) {
  const items = Array.from(new Set(val.split(/[,，]/).map(i => i.trim()).filter(Boolean)));
  blackForm.blackFrom.pop();
  items.forEach(item => {
    if ((isEmail(item) || isDomain(item)) && !blackForm.blackFrom.includes(item)) {
      blackForm.blackFrom.push(item);
    }
  });
}

function saveBlackList() {
  blackSaving.value = true;
  setBlackList({
    blackFrom: blackForm.blackFrom.join(','),
    blackSubject: blackForm.blackSubject.join(','),
    blackContent: blackForm.blackContent.join(',')
  }).then(() => {
    ElMessage({ message: t('setSuccess'), type: 'success', plain: true });
    props.reloadSettings();
  }).finally(() => {
    blackSaving.value = false;
  });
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

.channel-ok-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-success-soft);
  color: var(--cm-success);
  font-size: 13px;
}

.resend-toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.resend-list {
  margin-top: 12px;
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-sm);
  overflow: hidden;

  .resend-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    font-size: 12.5px;
    border-bottom: 1px solid var(--cm-border-subtle);

    &:last-child {
      border-bottom: 0;
    }

    .domain-name {
      font-weight: 600;
      color: var(--cm-text-primary);
    }

    .token-mask {
      color: var(--cm-text-muted);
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
