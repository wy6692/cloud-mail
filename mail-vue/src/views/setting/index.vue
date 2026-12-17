<template>
  <div class="cm-pref-page">
    <el-scrollbar height="100%">
      <div class="cm-pref-wrap">
        <section class="pref-card">
          <div class="pref-card-head">
            <h2>{{ $t('profile') }}</h2>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('username') }}</div>
            <div class="row-control">
              <template v-if="setNameShow">
                <el-input v-model="accountName" size="default" style="width: 180px" @keyup.enter="setName" />
                <el-button type="primary" @click="setName">{{ $t('save') }}</el-button>
                <el-button @click="setNameShow = false">{{ $t('cancel') }}</el-button>
              </template>
              <template v-else>
                <span class="row-value">{{ userStore.user.name || '-' }}</span>
                <el-button size="small" @click="showSetName">{{ $t('change') }}</el-button>
              </template>
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('emailAccount') }}</div>
            <div class="row-control">
              <span class="row-value cm-mono">{{ userStore.user.email }}</span>
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('password') }}</div>
            <div class="row-control">
              <el-button @click="pwdShow = true">{{ $t('changePwdBtn') }}</el-button>
            </div>
          </div>
        </section>

        <section class="pref-card">
          <div class="pref-card-head">
            <h2>{{ $t('readingDisplay') }}</h2>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('splitViewSetting') }}</div>
            <div class="row-control">
              <el-switch v-model="uiStore.splitView" />
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('listDensity') }}</div>
            <div class="row-control">
              <el-radio-group v-model="uiStore.density" size="small">
                <el-radio-button value="comfortable">{{ $t('densityComfortable') }}</el-radio-button>
                <el-radio-button value="compact">{{ $t('densityCompact') }}</el-radio-button>
              </el-radio-group>
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('preferredLanguage') }}</div>
            <div class="row-control">
              <el-select :model-value="langSelect" style="width: 130px" @change="changeLang">
                <el-option label="简体中文" value="zh" @pointerdown.prevent.stop="changeLang('zh')" />
                <el-option label="English" value="en" @pointerdown.prevent.stop="changeLang('en')" />
              </el-select>
            </div>
          </div>

          <div class="pref-row pref-row--block">
            <div class="row-label" id="theme-label">{{ $t('themeStyle') }}</div>
            <ThemeSelector />
          </div>
        </section>

        <section class="pref-card">
          <div class="pref-card-head">
            <h2>{{ $t('noticeTitle') }}</h2>
          </div>
          <div class="pref-row">
            <div class="row-label">{{ $t('noticeInfo') }}</div>
            <div class="row-control">
              <el-button @click="uiStore.showNotice()">{{ $t('viewNotice') }}</el-button>
            </div>
          </div>
        </section>

        <section class="pref-card pref-card--danger" v-perm="'my:delete'">
          <div class="pref-card-head">
            <h2>{{ $t('deleteUser') }}</h2>
          </div>
          <div class="pref-row">
            <div class="row-desc">{{ $t('delAccountMsg') }}</div>
            <div class="row-control">
              <el-button type="danger" plain @click="deleteConfirm">{{ $t('deleteUserBtn') }}</el-button>
            </div>
          </div>
        </section>
      </div>
    </el-scrollbar>

    <el-dialog v-model="pwdShow" :title="$t('changePassword')" width="380px">
      <div class="update-pwd">
        <el-input type="password" show-password :placeholder="$t('newPassword')" v-model="form.password" autocomplete="new-password" @keyup.enter="submitPwd" />
        <el-input type="password" show-password :placeholder="$t('confirmPassword')" v-model="form.newPwd" autocomplete="new-password" @keyup.enter="submitPwd" />
      </div>
      <template #footer>
        <el-button @click="pwdShow = false">{{ $t('cancel') }}</el-button>
        <el-button type="primary" :loading="setPwdLoading" @click="submitPwd">{{ $t('save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, defineOptions } from 'vue';
import { resetPassword, userDelete } from "@/request/my.js";
import { useUserStore } from "@/store/user.js";
import router from "@/router/index.js";
import { accountSetName } from "@/request/account.js";
import { useAccountStore } from "@/store/account.js";
import { useI18n } from "vue-i18n";
import { useSettingStore } from "@/store/setting.js";
import { useUiStore } from "@/store/ui.js";
import ThemeSelector from "@/components/theme-selector/index.vue";

defineOptions({ name: 'setting' });

const { t } = useI18n();
const accountStore = useAccountStore();
const settingStore = useSettingStore();
const uiStore = useUiStore();
const userStore = useUserStore();

const setPwdLoading = ref(false);
const setNameShow = ref(false);
const accountName = ref(null);
const langSelect = ref(settingStore.lang);
const pwdShow = ref(false);
const form = reactive({ password: '', newPwd: '' });

function showSetName() {
  accountName.value = userStore.user.name;
  setNameShow.value = true;
}

function setName() {
  if (!accountName.value) {
    ElMessage({ message: t('emptyUserNameMsg'), type: 'error', plain: true });
    return;
  }
  setNameShow.value = false;
  const name = accountName.value;
  if (name === userStore.user.name) return;

  const prev = userStore.user.name;
  userStore.user.name = name;
  accountSetName(userStore.user.account.accountId, name).then(() => {
    ElMessage({ message: t('saveSuccessMsg'), type: 'success', plain: true });
    accountStore.changeUserAccountName = name;
  }).catch(() => {
    userStore.user.name = prev;
  });
}

function changeLang(lang) {
  let setting = {};
  try {
    setting = JSON.parse(localStorage.getItem('setting') || '{}');
  } catch {
    setting = {};
  }
  localStorage.setItem('setting', JSON.stringify({ ...setting, lang }));
  window.location.reload();
}

function deleteConfirm() {
  ElMessageBox.confirm(t('delAccountConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    userDelete().then(() => {
      localStorage.removeItem('token');
      router.replace('/login');
      ElMessage({ message: t('delSuccessMsg'), type: 'success', plain: true });
    });
  }).catch(() => {});
}

function submitPwd() {
  if (setPwdLoading.value) return;
  if (!form.password) {
    ElMessage({ message: t('emptyPwdMsg'), type: 'error', plain: true });
    return;
  }
  if (form.password.length < 6) {
    ElMessage({ message: t('pwdLengthMsg'), type: 'error', plain: true });
    return;
  }
  if (form.password !== form.newPwd) {
    ElMessage({ message: t('confirmPwdFailMsg'), type: 'error', plain: true });
    return;
  }

  setPwdLoading.value = true;
  resetPassword(form.password).then(() => {
    ElMessage({ message: t('saveSuccessMsg'), type: 'success', plain: true });
    pwdShow.value = false;
    form.password = '';
    form.newPwd = '';
  }).finally(() => {
    setPwdLoading.value = false;
  });
}
</script>

<style scoped lang="scss">
.cm-pref-page {
  height: 100%;
  background: var(--cm-bg-list);
  overflow: hidden;
}

.cm-pref-wrap {
  max-width: 740px;
  margin: 0 auto;
  padding: 24px 24px 48px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 767px) {
    padding: 16px 14px 36px;
  }
}

.pref-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;

  &--danger {
    border-color: rgba(199, 58, 58, 0.35);

    .pref-card-head h2 {
      color: var(--cm-danger);
    }
  }
}

.pref-card-head {
  padding: 13px 18px 11px;
  border-bottom: 1px solid var(--cm-border-subtle);

  h2 {
    font-size: 14px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }
}

.pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 18px;
  border-bottom: 1px solid var(--cm-border-subtle);

  &:last-child {
    border-bottom: 0;
  }

  @media (max-width: 640px) {
    flex-direction: column;
    align-items: flex-start;
  }

  &--block {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}

.row-label {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--cm-text-primary);
}

.row-desc {
  font-size: 13px;
  color: var(--cm-text-secondary);
}

.row-control {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  flex-wrap: wrap;

  .row-value {
    font-size: 13.5px;
    color: var(--cm-text-primary);
  }
}

.update-pwd {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
