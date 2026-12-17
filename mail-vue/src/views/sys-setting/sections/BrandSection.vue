<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('customization') }}</h3>
      </div>

      <SettingRow :title="$t('websiteTitle')">
        <el-input v-model="titleInput" style="width: 200px" @keyup.enter="saveTitle" />
        <el-button type="primary" :loading="saving" @click="saveTitle">{{ $t('save') }}</el-button>
      </SettingRow>

      <SettingRow :title="$t('loginBoxOpacity')">
        <el-slider v-model="loginOpacity" :min="0.3" :max="1" :step="0.02" style="width: 160px; margin-right: 8px" @change="saveOpacity" />
        <span class="cm-mono opacity-val">{{ loginOpacity.toFixed(2) }}</span>
      </SettingRow>

      <SettingRow :title="$t('loginBackground')" stacked>
        <div class="bg-editor">
          <div class="bg-preview" :style="previewStyle">
            <div class="bg-preview-card" :style="{ opacity: loginOpacity }">
              <span>{{ titleInput || 'FousMail' }}</span>
            </div>
          </div>
          <div class="bg-controls">
            <div class="bg-url-row">
              <el-input v-model="bgUrl" placeholder="https://example.com/bg.jpg" style="flex: 1" />
              <el-button type="primary" :loading="bgSaving" @click="saveBgUrl">{{ $t('save') }}</el-button>
            </div>
            <div class="bg-btn-row">
              <el-button size="small" @click="pickLocalImage">
                <Icon icon="lucide:upload" width="13" height="13" style="margin-right: 4px" />
                {{ $t('uploadLocalBg') }}
              </el-button>
              <el-button v-if="setting.background" size="small" type="danger" plain @click="removeBg">
                {{ $t('clearBg') }}
              </el-button>
            </div>
          </div>
        </div>
      </SettingRow>
    </div>

    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('noticeTitle') }}</h3>
      </div>

      <SettingRow :title="$t('enableNotice')">
        <el-switch v-model="notice.notice" :active-value="0" :inactive-value="1" />
      </SettingRow>

      <div class="sec-card-body">
        <div class="notice-grid">
          <div class="field field-full">
            <label>{{ $t('noticePopupTitle') }}</label>
            <el-input v-model="notice.noticeTitle" />
          </div>
          <div class="field field-full">
            <label>{{ $t('noticePopupContent') }}</label>
            <el-input v-model="notice.noticeContent" type="textarea" :rows="4" />
          </div>
          <div class="field">
            <label>{{ $t('noticeType') }}</label>
            <el-select v-model="notice.noticeType">
              <el-option label="none" value="none" />
              <el-option label="info" value="info" />
              <el-option label="success" value="success" />
              <el-option label="warning" value="warning" />
              <el-option label="error" value="error" />
            </el-select>
          </div>
          <div class="field">
            <label>{{ $t('noticePosition') }}</label>
            <el-select v-model="notice.noticePosition">
              <el-option label="top-right" value="top-right" />
              <el-option label="top-left" value="top-left" />
              <el-option label="bottom-right" value="bottom-right" />
              <el-option label="bottom-left" value="bottom-left" />
            </el-select>
          </div>
          <div class="field">
            <label>{{ $t('noticeWidth') }}</label>
            <el-input-number v-model="notice.noticeWidth" :min="240" :max="800" style="width: 100%" />
          </div>
          <div class="field">
            <label>{{ $t('noticeDuration') }}</label>
            <el-input-number v-model="notice.noticeDuration" :min="0" :step="1000" style="width: 100%" />
          </div>
        </div>
      </div>

      <div class="sec-card-footer">
        <el-button @click="previewNotice">{{ $t('preview') }}</el-button>
        <el-button type="primary" :loading="saving" @click="saveNotice">{{ $t('save') }}</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { useUiStore } from '@/store/ui.js';
import { deleteBackground, setBackground } from '@/request/setting.js';
import { cvtR2Url } from '@/utils/convert.js';
import { fileToBase64 } from '@/utils/file-utils.js';
import SettingRow from '../components/SettingRow.vue';

const { t } = useI18n();
const uiStore = useUiStore();

const props = defineProps({
  setting: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editSetting: { type: Function, required: true },
  reloadSettings: { type: Function, required: true }
});

const titleInput = ref('');
const loginOpacity = ref(0.9);
const bgUrl = ref('');
const bgSaving = ref(false);

const notice = reactive({
  notice: 1,
  noticeTitle: '',
  noticeContent: '',
  noticeType: 'info',
  noticePosition: 'top-right',
  noticeWidth: 380,
  noticeDuration: 0,
  noticeOffset: 16
});

watch(
  () => props.setting,
  (s) => {
    titleInput.value = s.title || '';
    loginOpacity.value = Number(s.loginOpacity ?? 0.9);
    bgUrl.value = s.background?.startsWith('http') ? s.background : '';
    notice.notice = s.notice ?? 1;
    notice.noticeTitle = s.noticeTitle || '';
    notice.noticeContent = s.noticeContent || '';
    notice.noticeType = s.noticeType || 'none';
    notice.noticePosition = s.noticePosition || 'top-right';
    notice.noticeWidth = s.noticeWidth || 380;
    notice.noticeDuration = s.noticeDuration ?? 0;
    notice.noticeOffset = s.noticeOffset ?? 16;
  },
  { immediate: true, deep: true }
);

const previewStyle = computed(() => {
  const src = props.setting.background ? cvtR2Url(props.setting.background) : '';
  return src
    ? { backgroundImage: `url(${src})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : {};
});

function saveTitle() {
  props.editSetting({ title: titleInput.value.trim() }, true);
  document.title = titleInput.value.trim() || 'FousMail';
}

function saveOpacity() {
  props.editSetting({ loginOpacity: loginOpacity.value }, false);
}

function saveBgUrl() {
  if (bgUrl.value && !bgUrl.value.startsWith('http')) {
    ElMessage({ message: t('imageLinkErrorMsg'), type: 'error', plain: true });
    return;
  }
  bgSaving.value = true;
  setBackground(bgUrl.value.trim()).then(() => {
    ElMessage({ message: t('saveSuccessMsg'), type: 'success', plain: true });
    props.reloadSettings();
  }).finally(() => {
    bgSaving.value = false;
  });
}

function pickLocalImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    bgSaving.value = true;
    try {
      const base64 = await fileToBase64(file, true);
      await setBackground(base64);
      ElMessage({ message: t('saveSuccessMsg'), type: 'success', plain: true });
      props.reloadSettings();
    } finally {
      bgSaving.value = false;
    }
  };
  input.click();
}

function removeBg() {
  ElMessageBox.confirm(t('delBackgroundConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    deleteBackground().then(() => {
      ElMessage({ message: t('delSuccessMsg'), type: 'success', plain: true });
      props.reloadSettings();
    });
  }).catch(() => {});
}

function previewNotice() {
  uiStore.previewNotice({ ...notice, notice: 0 });
}

function saveNotice() {
  props.editSetting({ ...notice }, true);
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

.opacity-val {
  font-size: 12.5px;
  color: var(--cm-text-secondary);
  min-width: 34px;
}

.bg-editor {
  display: flex;
  gap: 16px;
  width: 100%;
  flex-wrap: wrap;
}

.bg-preview {
  width: 210px;
  height: 118px;
  border-radius: var(--cm-radius-md);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-sidebar);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  .bg-preview-card {
    padding: 8px 16px;
    border-radius: 6px;
    background: var(--cm-bg-surface);
    border: 1px solid var(--cm-border);
    font-size: 12px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }
}

.bg-controls {
  flex: 1;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;

  .bg-url-row,
  .bg-btn-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
}

.notice-grid {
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
