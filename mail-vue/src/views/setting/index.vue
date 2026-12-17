<template>
  <div ref="pageRef" class="cm-pref-page">
    <div class="cm-pref-scroll">
      <div class="cm-pref-wrap">
        <section class="pref-card">
          <div class="pref-card-head">
            <h2>{{ $t('profile') }}</h2>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('username') }}</div>
            <div class="row-control">
              <template v-if="setNameShow">
                <a-input v-model:value="accountName" style="width: 180px" @press-enter="setName" />
                <a-button type="primary" @click="setName">{{ $t('save') }}</a-button>
                <a-button @click="setNameShow = false">{{ $t('cancel') }}</a-button>
              </template>
              <template v-else>
                <span class="row-value">{{ userStore.user.name || '-' }}</span>
                <a-button size="small" @click="showSetName">{{ $t('change') }}</a-button>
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
              <a-button @click="pwdShow = true">{{ $t('changePwdBtn') }}</a-button>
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
              <a-switch v-model:checked="uiStore.splitView" />
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('listDensity') }}</div>
            <div class="row-control">
              <a-radio-group v-model:value="uiStore.density" button-style="solid" size="small">
                <a-radio-button value="comfortable">{{ $t('densityComfortable') }}</a-radio-button>
                <a-radio-button value="compact">{{ $t('densityCompact') }}</a-radio-button>
              </a-radio-group>
            </div>
          </div>

          <div class="pref-row">
            <div class="row-label">{{ $t('preferredLanguage') }}</div>
            <div class="row-control">
              <a-select
                :value="langSelect"
                style="width: 130px"
                :options="[
                  { label: '简体中文', value: 'zh' },
                  { label: 'English', value: 'en' },
                ]"
                @change="changeLang"
              />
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
              <a-button @click="uiStore.showNotice()">{{ $t('viewNotice') }}</a-button>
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
              <a-button danger @click="deleteConfirm">{{ $t('deleteUserBtn') }}</a-button>
            </div>
          </div>
        </section>
      </div>
    </div>

    <a-modal
      v-model:open="pwdShow"
      :title="$t('changePassword')"
      :width="380"
      :confirm-loading="setPwdLoading"
      :ok-text="$t('save')"
      :cancel-text="$t('cancel')"
      centered
      @ok="submitPwd"
    >
      <div class="update-pwd">
        <a-input-password
          :placeholder="$t('newPassword')"
          v-model:value="form.password"
          autocomplete="new-password"
          @press-enter="submitPwd"
        />
        <a-input-password
          :placeholder="$t('confirmPassword')"
          v-model:value="form.newPwd"
          autocomplete="new-password"
          @press-enter="submitPwd"
        />
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, reactive, ref, defineOptions } from 'vue'
import { gsap } from 'gsap'
import { message, Modal } from 'ant-design-vue'
import { animateStagger } from '@/utils/motion.js'
import { resetPassword, userDelete } from '@/request/my.js'
import { useUserStore } from '@/store/user.js'
import router from '@/router/index.js'
import { accountSetName } from '@/request/account.js'
import { useAccountStore } from '@/store/account.js'
import { useI18n } from 'vue-i18n'
import { useSettingStore } from '@/store/setting.js'
import { useUiStore } from '@/store/ui.js'
import ThemeSelector from '@/components/theme-selector/index.vue'

defineOptions({ name: 'setting' })

const { t } = useI18n()
const accountStore = useAccountStore()
const settingStore = useSettingStore()
const uiStore = useUiStore()
const userStore = useUserStore()

const pageRef = ref(null)
let gsapCtx = null

onMounted(() => {
  if (!pageRef.value) return
  gsapCtx = gsap.context(() => {
    animateStagger('.pref-card', { y: 10, duration: 0.24, stagger: 0.045 })
  }, pageRef.value)
})

onUnmounted(() => {
  gsapCtx?.revert()
})

const setPwdLoading = ref(false)
const setNameShow = ref(false)
const accountName = ref('')
const langSelect = ref(settingStore.lang)
const pwdShow = ref(false)
const form = reactive({ password: '', newPwd: '' })

function showSetName() {
  accountName.value = userStore.user.name
  setNameShow.value = true
}

function setName() {
  if (!accountName.value) {
    message.error(t('emptyUserNameMsg'))
    return
  }
  setNameShow.value = false
  const name = accountName.value
  if (name === userStore.user.name) return

  const prev = userStore.user.name
  userStore.user.name = name
  accountSetName(userStore.user.account.accountId, name)
    .then(() => {
      message.success(t('saveSuccessMsg'))
      accountStore.changeUserAccountName = name
    })
    .catch(() => {
      userStore.user.name = prev
    })
}

function changeLang(lang) {
  let setting = {}
  try {
    setting = JSON.parse(localStorage.getItem('setting') || '{}')
  } catch {
    setting = {}
  }
  localStorage.setItem('setting', JSON.stringify({ ...setting, lang }))
  window.location.reload()
}

function deleteConfirm() {
  Modal.confirm({
    title: t('delAccountConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return userDelete().then(() => {
        localStorage.removeItem('token')
        router.replace('/login')
        message.success(t('delSuccessMsg'))
      })
    },
  })
}

function submitPwd() {
  if (setPwdLoading.value) return
  if (!form.password) {
    message.error(t('emptyPwdMsg'))
    return
  }
  if (form.password.length < 6) {
    message.error(t('pwdLengthMsg'))
    return
  }
  if (form.password !== form.newPwd) {
    message.error(t('confirmPwdFailMsg'))
    return
  }

  setPwdLoading.value = true
  resetPassword(form.password)
    .then(() => {
      message.success(t('saveSuccessMsg'))
      pwdShow.value = false
      form.password = ''
      form.newPwd = ''
    })
    .finally(() => {
      setPwdLoading.value = false
    })
}
</script>

<style scoped lang="scss">
.cm-pref-page {
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
  background: var(--cm-bg-list);
  overflow: hidden;
}

.cm-pref-scroll {
  height: 100%;
  overflow-y: auto;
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
  padding-top: 6px;
}
</style>
