<template>
  <div class="cm-auth-page" :class="{ 'has-bg': Boolean(settingStore.settings.background) }" :style="background">
    <div v-if="oauthLoading" class="oauth-mask">
      <loading />
    </div>

    <div class="cm-auth-topbar">
      <div class="topbar-actions">
        <button type="button" class="top-chip" @click="toggleLang">
          <Languages :size="14" />
          <span>{{ settingStore.lang === 'zh' ? 'EN' : '中文' }}</span>
        </button>
        <button
          type="button"
          class="top-chip"
          @click="uiStore.toggleDark()"
          :aria-label="uiStore.dark ? $t('lightTheme') : $t('darkTheme')"
        >
          <Sun v-if="uiStore.dark" :size="14" />
          <Moon v-else :size="14" />
        </button>
      </div>
    </div>

    <main class="cm-auth-center">
      <div ref="authCardRef" class="cm-auth-card" :style="cardBgStyle">
        <div class="card-brand">
          <img class="brand-img" :src="logoUrl" alt="" />
          <div class="brand-text">
            <h1 class="brand-title">{{ settingStore.settings.title || 'FousMail' }}</h1>
            <p class="brand-sub">{{ show === 'login' ? $t('loginTitle') : $t('regTitle') }}</p>
          </div>
        </div>

        <div v-if="settingStore.settings.register === 0" class="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="show === 'login'"
            class="auth-tab"
            :class="{ 'is-active': show === 'login' }"
            @click="show = 'login'"
          >
            {{ $t('loginBtn') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="show === 'register'"
            class="auth-tab"
            :class="{ 'is-active': show === 'register' }"
            @click="show = 'register'"
          >
            {{ $t('regBtn') }}
          </button>
        </div>

        <!-- 登录表单 -->
        <div v-show="show === 'login'" class="auth-form">
          <div class="field-group">
            <label class="field-label">{{ $t('emailAccount') }}</label>
            <a-input
              v-model:value="form.email"
              size="large"
              :placeholder="hideLoginDomain ? 'name@example.com' : $t('emailAccount')"
              autocomplete="username"
              @press-enter="submit"
            >
              <template #addonAfter v-if="!hideLoginDomain">
                <a-select
                  v-model:value="suffix"
                  :options="domainOptions"
                  :dropdown-match-select-width="false"
                  class="domain-addon-select cm-mono"
                />
              </template>
            </a-input>
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('password') }}</label>
            <a-input-password
              v-model:value="form.password"
              size="large"
              :placeholder="$t('password')"
              autocomplete="current-password"
              @press-enter="submit"
            />
          </div>

          <div id="login-turnstile" v-if="show === 'login' && verifyShow" class="auth-turnstile">
            <div ref="loginTurnstileContainer" :key="turnstileContainerKey"></div>
            <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', { action: $t('loginBtn') }) }}</span>
          </div>

          <a-button
            class="submit-btn"
            size="large"
            type="primary"
            block
            @click="submit"
            :loading="loginLoading || pendingAction?.type === 'login'"
          >
            {{ pendingAction?.type === 'login' ? $t('verifying') : $t('loginBtn') }}
          </a-button>
        </div>

        <!-- 注册表单 -->
        <div v-show="show !== 'login'" class="auth-form">
          <div class="field-group">
            <label class="field-label">{{ $t('emailAccount') }}</label>
            <a-input
              v-model:value="registerForm.email"
              size="large"
              :placeholder="hideLoginDomain ? 'name@example.com' : $t('emailAccount')"
              autocomplete="off"
              @press-enter="submitRegister"
            >
              <template #addonAfter v-if="!hideLoginDomain">
                <a-select
                  v-model:value="suffix"
                  :options="domainOptions"
                  :dropdown-match-select-width="false"
                  class="domain-addon-select cm-mono"
                />
              </template>
            </a-input>
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('password') }}</label>
            <a-input-password
              v-model:value="registerForm.password"
              size="large"
              :placeholder="$t('password')"
              autocomplete="new-password"
              @press-enter="submitRegister"
            />
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('confirmPwd') }}</label>
            <a-input-password
              v-model:value="registerForm.confirmPassword"
              size="large"
              :placeholder="$t('confirmPwd')"
              autocomplete="new-password"
              @press-enter="submitRegister"
            />
          </div>

          <div class="field-group" v-if="settingStore.settings.regKey === 0 || settingStore.settings.regKey === 2">
            <label class="field-label">{{ settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional') }}</label>
            <a-input
              v-model:value="registerForm.code"
              size="large"
              :placeholder="settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional')"
              autocomplete="off"
              @press-enter="submitRegister"
            />
          </div>

          <div id="register-turnstile" v-if="show === 'register' && verifyShow" class="auth-turnstile">
            <div ref="registerTurnstileContainer" :key="turnstileContainerKey"></div>
            <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', { action: $t('regBtn') }) }}</span>
          </div>

          <a-button
            class="submit-btn"
            size="large"
            type="primary"
            block
            @click="submitRegister"
            :loading="registerLoading || pendingAction?.type === 'register'"
          >
            {{ pendingAction?.type === 'register' ? $t('verifying') : $t('regBtn') }}
          </a-button>
        </div>

        <!-- OAuth 第三方登录 -->
        <template v-if="oauthProviders.length > 0">
          <div class="oauth-divider">
            <span>{{ $t('orContinueWith') }}</span>
          </div>
          <div class="oauth-list">
            <button
              v-for="p in oauthProviders"
              :key="p.key"
              type="button"
              class="oauth-btn"
              @click="oauthLogin(p.key)"
            >
              <img v-if="p.key === 'linuxdo'" src="/image/linuxdo.webp" class="oauth-img" alt="" />
              <svg v-else-if="p.key === 'google'" class="oauth-svg" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"/>
                <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"/>
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"/>
              </svg>
              <svg v-else-if="p.key === 'github'" class="oauth-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.1c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.79 1.07.79 2.15v3.19c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
              </svg>
              <span>{{ p.label }}</span>
            </button>
          </div>
        </template>
      </div>
    </main>

    <!-- OAuth 首次登录注册并绑定弹窗 -->
    <a-modal
      v-model:open="showBindForm"
      :title="$t('bindEmailTitle')"
      :width="420"
      :footer="null"
      centered
    >
      <div class="bind-container">
        <div v-if="oauthBindProfile.name || oauthBindProfile.username" class="bind-profile">
          <img v-if="oauthBindProfile.avatar" :src="oauthBindProfile.avatar" class="bind-avatar" alt="" />
          <div class="bind-profile-info">
            <div class="bind-profile-name">{{ oauthBindProfile.name || oauthBindProfile.username }}</div>
            <div class="bind-profile-meta">
              <span class="bind-platform-tag">{{ oauthBindProfile.platformLabel }}</span>
              <span v-if="oauthBindProfile.username && oauthBindProfile.name && oauthBindProfile.username !== oauthBindProfile.name">
                {{ oauthBindProfile.username }}
              </span>
            </div>
          </div>
        </div>
        <p class="bind-hint">{{ $t('bindEmailHint') }}</p>

        <div class="field-group">
          <label class="field-label">{{ $t('emailAccount') }}</label>
          <a-input
            v-model:value="bindForm.email"
            size="large"
            :placeholder="hideLoginDomain ? 'name@example.com' : $t('emailAccount')"
            autocomplete="off"
            @press-enter="bind"
          >
            <template #addonAfter v-if="!hideLoginDomain">
              <a-select
                v-model:value="suffix"
                :options="domainOptions"
                :dropdown-match-select-width="false"
                class="domain-addon-select cm-mono"
              />
            </template>
          </a-input>
        </div>

        <div class="field-group">
          <label class="field-label">{{ $t('password') }}</label>
          <a-input-password
            v-model:value="bindForm.password"
            size="large"
            :placeholder="$t('password')"
            autocomplete="new-password"
            @press-enter="bind"
          />
        </div>

        <div class="field-group">
          <label class="field-label">{{ $t('confirmPwd') }}</label>
          <a-input-password
            v-model:value="bindForm.confirmPassword"
            size="large"
            :placeholder="$t('confirmPwd')"
            autocomplete="new-password"
            @press-enter="bind"
          />
        </div>

        <div class="field-group" v-if="settingStore.settings.regKey === 0 || settingStore.settings.regKey === 2">
          <label class="field-label">{{ settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional') }}</label>
          <a-input
            v-model:value="bindForm.code"
            size="large"
            :placeholder="settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional')"
            autocomplete="off"
            @press-enter="bind"
          />
        </div>

        <div id="bind-turnstile" v-if="showBindForm && bindVerifyShow" class="auth-turnstile">
          <div ref="bindTurnstileContainer" :key="bindTurnstileContainerKey"></div>
          <span class="turnstile-error" v-if="bindBotJsError">{{ $t('verifyModuleFailed', { action: $t('bindBtn') }) }}</span>
        </div>

        <a-button
          class="submit-btn"
          size="large"
          type="primary"
          block
          @click="bind"
          :loading="bindLoading || bindPending"
        >
          {{ bindPending ? $t('verifying') : $t('bindBtn') }}
        </a-button>
      </div>
    </a-modal>

    <!-- OAuth 已绑定老用户登录安全验证弹窗 -->
    <a-modal
      v-model:open="showOauthVerifyModal"
      :title="$t('oauthVerifyTitle')"
      :width="400"
      :footer="null"
      centered
    >
      <div class="bind-container">
        <div v-if="oauthBindProfile.name || oauthBindProfile.username" class="bind-profile">
          <img v-if="oauthBindProfile.avatar" :src="oauthBindProfile.avatar" class="bind-avatar" alt="" />
          <div class="bind-profile-info">
            <div class="bind-profile-name">{{ oauthBindProfile.name || oauthBindProfile.username }}</div>
            <div class="bind-profile-meta">
              <span class="bind-platform-tag">{{ oauthBindProfile.platformLabel }}</span>
              <span v-if="oauthBindProfile.username && oauthBindProfile.name && oauthBindProfile.username !== oauthBindProfile.name">
                {{ oauthBindProfile.username }}
              </span>
            </div>
          </div>
        </div>
        <p class="bind-hint">{{ $t('oauthVerifyHint') }}</p>
        <div id="oauth-login-turnstile" v-if="showOauthVerifyModal && oauthVerifyShow" class="auth-turnstile">
          <div ref="oauthVerifyTurnstileContainer" :key="oauthVerifyTurnstileKey"></div>
          <span class="turnstile-error" v-if="oauthVerifyBotJsError">{{ $t('verifyModuleFailed', { action: $t('loginBtn') }) }}</span>
        </div>
        <a-button
          v-if="oauthVerifyLoading || oauthVerifyBotJsError"
          class="submit-btn"
          size="large"
          type="primary"
          block
          :loading="oauthVerifyLoading"
          @click="showOauthLoginTurnstile"
        >
          {{ oauthVerifyLoading ? $t('loginBtn') : $t('retryVerifyBtn') }}
        </a-button>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import router from '@/router'
import { useRoute } from 'vue-router'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { animatePanelIn } from '@/utils/motion.js'
import { message } from 'ant-design-vue'
import { Languages, Sun, Moon } from 'lucide-vue-next'
import { login, register } from '@/request/login.js'
import { websiteConfig } from '@/request/setting.js'
import { isEmail } from '@/utils/verify-utils.js'
import { useSettingStore } from '@/store/setting.js'
import { useAccountStore } from '@/store/account.js'
import { useUserStore } from '@/store/user.js'
import { useUiStore } from '@/store/ui.js'
import { cvtR2Url } from '@/utils/convert.js'
import { loginUserInfo } from '@/request/my.js'
import { permsToRouter } from '@/perm/perm.js'
import { useI18n } from 'vue-i18n'
import { oauthVerifyLogin, oauthBindUser, oauthLinuxDoLogin, oauthGithubLogin, oauthGoogleLogin } from '@/request/ouath.js'
import { reloadTurnstileScript } from '@/utils/turnstile-script.js'
import loading from '@/components/loading/index.vue'

const { t } = useI18n()
const accountStore = useAccountStore()
const userStore = useUserStore()
const uiStore = useUiStore()
const settingStore = useSettingStore()
const route = useRoute()

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`
const authCardRef = ref(null)

onMounted(() => {
  animatePanelIn(authCardRef.value, { y: 12, scale: 0.988, duration: 0.28 })
})
const loginLoading = ref(false)
const bindLoading = ref(false)
const oauthLoading = ref(false)
const showBindForm = ref(false)
const showOauthVerifyModal = ref(false)
const oauthVerifyLoading = ref(false)
const show = ref('login')
const pendingAction = ref(null)
const bindPending = ref(false)
let oauthLoginToken = ''

const oauthKeys = ['linuxdo', 'github', 'google']
const oauthLabels = { google: 'Google', github: 'GitHub', linuxdo: 'Linux.do' }

const oauthProviders = computed(() => {
  const allProviders = [
    { key: 'google', label: 'Google' },
    { key: 'github', label: 'GitHub' },
    { key: 'linuxdo', label: 'LinuxDo' },
  ]
  return allProviders.filter((p) => settingStore.settings[p.key + 'Switch'] === 0)
})

const oauthBindProfile = reactive({ name: '', username: '', avatar: '', platformLabel: '' })
const bindForm = reactive({ email: '', password: '', confirmPassword: '', bindToken: '', code: '' })
const form = reactive({ email: '', password: '' })
const registerForm = reactive({ email: '', password: '', confirmPassword: '', code: '' })

const suffix = ref(settingStore.domainList[0] || '')
const domainOptions = computed(() => settingStore.domainList.map((d) => ({ label: d, value: d })))
const registerLoading = ref(false)
const verifyShow = ref(false)
let verifyToken = ''
let turnstileId = null
const botJsError = ref(false)
let turnstileLoading = false
const loginTurnstileContainer = ref(null)
const registerTurnstileContainer = ref(null)
const turnstileContainer = computed(() =>
  show.value === 'login' ? loginTurnstileContainer.value : registerTurnstileContainer.value
)
const turnstileContainerKey = ref(0)

const bindVerifyShow = ref(false)
let bindVerifyToken = ''
let bindTurnstileId = null
const bindBotJsError = ref(false)
let bindTurnstileLoading = false
const bindTurnstileContainer = ref(null)
const bindTurnstileContainerKey = ref(0)

const oauthVerifyShow = ref(false)
let oauthVerifyTurnstileId = null
const oauthVerifyBotJsError = ref(false)
let oauthVerifyTurnstileLoading = false
const oauthVerifyTurnstileContainer = ref(null)
const oauthVerifyTurnstileKey = ref(0)

function toggleLang() {
  settingStore.lang = settingStore.lang === 'zh' ? 'en' : 'zh'
}

function clearTurnstile() {
  if (turnstileId !== null) window.turnstile?.remove(turnstileId)
  turnstileId = null
  verifyShow.value = false
  botJsError.value = false
  verifyToken = ''
  pendingAction.value = null
}

function clearBindTurnstile() {
  if (bindTurnstileId !== null) window.turnstile?.remove(bindTurnstileId)
  bindTurnstileId = null
  bindVerifyShow.value = false
  bindBotJsError.value = false
  bindVerifyToken = ''
  bindPending.value = false
}

function clearOauthVerifyTurnstile() {
  if (oauthVerifyTurnstileId !== null) window.turnstile?.remove(oauthVerifyTurnstileId)
  oauthVerifyTurnstileId = null
  oauthVerifyShow.value = false
  oauthVerifyBotJsError.value = false
  oauthVerifyLoading.value = false
}

function runPendingAction(action) {
  if (!action) return
  if (action.type === 'login') submit()
  else if (action.type === 'register') submitRegister()
}

watch(show, clearTurnstile)
watch(showBindForm, (open) => {
  if (!open) clearBindTurnstile()
})
watch(showOauthVerifyModal, (open) => {
  if (!open) {
    clearOauthVerifyTurnstile()
    oauthLoginToken = ''
  }
})
onBeforeUnmount(() => {
  clearTurnstile()
  clearBindTurnstile()
  clearOauthVerifyTurnstile()
})

function renderTurnstile(api, container) {
  turnstileId = api.render(container, {
    sitekey: settingStore.settings.siteKey,
    size: 'flexible',
    callback: (token) => {
      if (turnstileContainer.value !== container) return
      verifyToken = token
      botJsError.value = false
      if (pendingAction.value) {
        const action = pendingAction.value
        pendingAction.value = null
        runPendingAction(action)
      }
    },
    'expired-callback': () => {
      if (turnstileContainer.value !== container) return
      clearTurnstile()
    },
    'error-callback': () => {
      if (turnstileContainer.value !== container) return true
      verifyToken = ''
      botJsError.value = true
      pendingAction.value = null
      return true
    },
  })
}

async function showTurnstile() {
  if (turnstileLoading) return
  verifyToken = ''
  botJsError.value = false
  verifyShow.value = true
  turnstileLoading = true
  await nextTick()
  let container = turnstileContainer.value
  try {
    if (!container) return
    if (turnstileId !== null) {
      window.turnstile.reset(turnstileId)
    } else {
      renderTurnstile(window.turnstile, container)
    }
  } catch {
    if (turnstileContainer.value !== container) return
    turnstileId = null
    turnstileContainerKey.value++
    await nextTick()
    container = turnstileContainer.value
    try {
      if (!container) return
      const api = await reloadTurnstileScript()
      if (turnstileContainer.value === container) renderTurnstile(api, container)
    } catch (error) {
      if (turnstileContainer.value === container) {
        botJsError.value = true
        pendingAction.value = null
      }
      console.warn('Turnstile recovery failed', error)
    }
  } finally {
    turnstileLoading = false
  }
}

function needsTurnstile(mode, open, action) {
  if (verifyToken || (mode !== 0 && !(mode === 2 && open))) return false
  pendingAction.value = action
  if (!verifyShow.value || botJsError.value || turnstileId === null) showTurnstile()
  return true
}

function renderBindTurnstile(api, container) {
  bindTurnstileId = api.render(container, {
    sitekey: settingStore.settings.siteKey,
    size: 'flexible',
    callback: (token) => {
      if (bindTurnstileContainer.value !== container) return
      bindVerifyToken = token
      bindBotJsError.value = false
      if (bindPending.value) {
        bindPending.value = false
        bind()
      }
    },
    'expired-callback': () => {
      if (bindTurnstileContainer.value !== container) return
      clearBindTurnstile()
    },
    'error-callback': () => {
      if (bindTurnstileContainer.value !== container) return true
      bindVerifyToken = ''
      bindBotJsError.value = true
      bindPending.value = false
      return true
    },
  })
}

async function waitForRef(targetRef, maxFrames = 6) {
  await nextTick()
  if (targetRef.value) return targetRef.value
  for (let i = 0; i < maxFrames; i++) {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (targetRef.value) return targetRef.value
  }
  return null
}

async function showBindTurnstile() {
  if (bindTurnstileLoading) return
  bindVerifyToken = ''
  bindBotJsError.value = false
  bindVerifyShow.value = true
  bindTurnstileLoading = true
  let container = await waitForRef(bindTurnstileContainer)
  try {
    if (!container) {
      bindBotJsError.value = true
      bindPending.value = false
      return
    }
    if (bindTurnstileId !== null) {
      window.turnstile.reset(bindTurnstileId)
    } else {
      renderBindTurnstile(window.turnstile, container)
    }
  } catch {
    if (bindTurnstileContainer.value !== container) return
    bindTurnstileId = null
    bindTurnstileContainerKey.value++
    container = await waitForRef(bindTurnstileContainer)
    try {
      if (!container) {
        bindBotJsError.value = true
        bindPending.value = false
        return
      }
      const api = await reloadTurnstileScript()
      if (bindTurnstileContainer.value === container) renderBindTurnstile(api, container)
    } catch (error) {
      if (bindTurnstileContainer.value === container) {
        bindBotJsError.value = true
        bindPending.value = false
      }
      console.warn('Turnstile recovery failed', error)
    }
  } finally {
    bindTurnstileLoading = false
  }
}

function needsBindTurnstile(mode, open) {
  if (bindVerifyToken || (mode !== 0 && !(mode === 2 && open))) return false
  bindPending.value = true
  if (!bindVerifyShow.value || bindBotJsError.value || bindTurnstileId === null) showBindTurnstile()
  return true
}

function completeOauthVerifyLogin(token) {
  if (!oauthLoginToken || oauthVerifyLoading.value) return
  oauthVerifyLoading.value = true
  oauthVerifyLogin(oauthLoginToken, token)
    .then((data) => {
      showOauthVerifyModal.value = false
      clearOauthVerifyTurnstile()
      oauthLoginToken = ''
      return saveToken(data.token)
    })
    .catch((res) => {
      oauthVerifyLoading.value = false
      if (res?.code === 400 && showOauthVerifyModal.value) {
        if (oauthVerifyTurnstileId !== null) {
          window.turnstile?.remove(oauthVerifyTurnstileId)
          oauthVerifyTurnstileId = null
        }
        oauthVerifyShow.value = false
        oauthVerifyBotJsError.value = true
      } else {
        showOauthVerifyModal.value = false
      }
    })
}

function renderOauthVerifyTurnstile(api, container) {
  oauthVerifyTurnstileId = api.render(container, {
    sitekey: settingStore.settings.siteKey,
    size: 'flexible',
    callback: (token) => {
      if (oauthVerifyTurnstileContainer.value !== container) return
      oauthVerifyBotJsError.value = false
      completeOauthVerifyLogin(token)
    },
    'expired-callback': () => {
      if (oauthVerifyTurnstileContainer.value !== container) return
      oauthVerifyBotJsError.value = true
    },
    'error-callback': () => {
      if (oauthVerifyTurnstileContainer.value !== container) return true
      oauthVerifyBotJsError.value = true
      return true
    },
  })
}

async function showOauthLoginTurnstile() {
  if (oauthVerifyTurnstileLoading) return
  oauthVerifyBotJsError.value = false
  oauthVerifyShow.value = true
  oauthVerifyTurnstileLoading = true
  let container = await waitForRef(oauthVerifyTurnstileContainer)
  try {
    if (!container) {
      oauthVerifyBotJsError.value = true
      return
    }
    if (oauthVerifyTurnstileId !== null) {
      window.turnstile.reset(oauthVerifyTurnstileId)
    } else {
      renderOauthVerifyTurnstile(window.turnstile, container)
    }
  } catch {
    if (oauthVerifyTurnstileContainer.value !== container) return
    oauthVerifyTurnstileId = null
    oauthVerifyTurnstileKey.value++
    container = await waitForRef(oauthVerifyTurnstileContainer)
    try {
      if (!container) {
        oauthVerifyBotJsError.value = true
        return
      }
      const api = await reloadTurnstileScript()
      if (oauthVerifyTurnstileContainer.value === container) renderOauthVerifyTurnstile(api, container)
    } catch (error) {
      if (oauthVerifyTurnstileContainer.value === container) oauthVerifyBotJsError.value = true
      console.warn('Turnstile recovery failed', error)
    }
  } finally {
    oauthVerifyTurnstileLoading = false
  }
}

const cardBgStyle = computed(() => {
  if (!settingStore.settings.background) return {}
  const opacity = settingStore.settings.loginOpacity ?? 0.92
  return {
    background: uiStore.dark ? `rgba(33, 33, 30, ${opacity})` : `rgba(255, 255, 255, ${opacity})`,
    backdropFilter: opacity < 0.98 ? 'blur(12px)' : 'none',
  }
})

const hideLoginDomain = computed(() => settingStore.settings.loginDomain === 1)

const background = computed(() =>
  settingStore.settings.background
    ? {
        backgroundImage: `url(${cvtR2Url(settingStore.settings.background)})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {}
)

const getFullEmail = (email) => (hideLoginDomain.value ? email : email + suffix.value)
const getEmailName = (email) => email.split('@')[0]

function parseOauthProvider(rawState) {
  if (!rawState || typeof rawState !== 'string') return null
  const sepIndex = rawState.indexOf(':')
  const provider = sepIndex === -1 ? rawState : rawState.slice(0, sepIndex)
  return oauthKeys.includes(provider) ? provider : null
}

function setOauthProfile(userInfo, provider) {
  oauthBindProfile.name = userInfo?.name || ''
  oauthBindProfile.username = userInfo?.username || ''
  oauthBindProfile.avatar = userInfo?.avatar || ''
  oauthBindProfile.platformLabel = oauthLabels[userInfo?.platform || provider] || provider
}

function oauthLogin(provider) {
  const clientId = settingStore.settings[provider + 'ClientId']
  const redirectUri = encodeURIComponent(window.location.origin + '/login')
  const nonce = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
  const rawState = `${provider}:${nonce}`
  const state = encodeURIComponent(rawState)
  sessionStorage.setItem('oauthProvider', provider)
  sessionStorage.setItem('oauthState', rawState)
  const authorizeUrls = {
    linuxdo: `https://connect.linux.do/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${state}`,
    github: `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email&state=${state}`,
    google: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${state}`,
  }
  window.location.href = authorizeUrls[provider]
}

const loginFns = {
  linuxdo: oauthLinuxDoLogin,
  github: oauthGithubLogin,
  google: oauthGoogleLogin,
}

oauthGetUser()

async function oauthGetUser() {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (!code) return

  const rawState = params.get('state') || (typeof route.query.state === 'string' ? route.query.state : '')
  const storedProvider = sessionStorage.getItem('oauthProvider')
  const storedState = sessionStorage.getItem('oauthState')
  sessionStorage.removeItem('oauthProvider')
  sessionStorage.removeItem('oauthState')
  window.history.replaceState({}, '', window.location.origin + window.location.pathname)

  if (storedState && rawState && storedState !== rawState) return

  const provider = parseOauthProvider(rawState) || (oauthKeys.includes(storedProvider) ? storedProvider : null)
  if (!provider) return

  oauthLoading.value = true

  loginFns[provider](code, window.location.origin + '/login')
    .then((data) => {
      if (data.token) {
        saveToken(data.token)
        return
      }
      setOauthProfile(data.userInfo, provider)
      oauthLoading.value = false
      if (data.needVerify && data.loginToken) {
        oauthLoginToken = data.loginToken
        showOauthVerifyModal.value = true
        showOauthLoginTurnstile()
        return
      }
      bindForm.email = ''
      bindForm.password = ''
      bindForm.confirmPassword = ''
      bindForm.code = ''
      bindForm.bindToken = data.bindToken || ''
      showBindForm.value = true
    })
    .catch(() => {
      oauthLoading.value = false
    })
}

function bind() {
  if (bindLoading.value || bindPending.value) return
  if (!bindForm.email) {
    message.error(t('emptyEmailMsg'))
    return
  }
  if (getEmailName(bindForm.email).length < settingStore.settings.minEmailPrefix) {
    message.error(t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }))
    return
  }
  const email = getFullEmail(bindForm.email)
  if (!isEmail(email)) {
    message.error(t('notEmailMsg'))
    return
  }
  if (!bindForm.password) {
    message.error(t('emptyPwdMsg'))
    return
  }
  if (bindForm.password.length < 6) {
    message.error(t('pwdLengthMsg'))
    return
  }
  if (bindForm.password.length > 30) {
    message.error(t('pwdMaxLengthMsg'))
    return
  }
  if (bindForm.password !== bindForm.confirmPassword) {
    message.error(t('confirmPwdFailMsg'))
    return
  }
  if (settingStore.settings.regKey === 0 && !bindForm.code) {
    message.error(t('emptyRegKeyMsg'))
    return
  }

  const { registerVerify, regVerifyOpen } = settingStore.settings
  if (needsBindTurnstile(registerVerify, regVerifyOpen)) return

  const token = bindVerifyToken
  bindLoading.value = true
  oauthBindUser({
    email,
    password: bindForm.password,
    bindToken: bindForm.bindToken,
    code: bindForm.code,
    token,
  })
    .then((data) => {
      if (typeof data.regVerifyOpen === 'boolean') {
        settingStore.settings.regVerifyOpen = data.regVerifyOpen
      }
      clearBindTurnstile()
      return saveToken(data.token)
    })
    .catch((res) => {
      bindLoading.value = false
      if (res?.code === 400) settingStore.settings.regVerifyOpen = true
      if (showBindForm.value && res?.code === 400 && !token) {
        bindPending.value = true
        showBindTurnstile()
      } else {
        clearBindTurnstile()
      }
    })
}

function submit() {
  if (loginLoading.value || pendingAction.value?.type === 'login') return
  if (!form.email) {
    message.error(t('emptyEmailMsg'))
    return
  }
  const email = getFullEmail(form.email)
  if (!isEmail(email)) {
    message.error(t('notEmailMsg'))
    return
  }
  if (!form.password) {
    message.error(t('emptyPwdMsg'))
    return
  }

  const { loginVerify, loginVerifyOpen } = settingStore.settings
  if (needsTurnstile(loginVerify, loginVerifyOpen, { type: 'login' })) return

  const token = verifyToken
  loginLoading.value = true
  login(email, form.password, token)
    .then((data) => saveToken(data.token))
    .catch((res) => {
      if (res?.code === 400) settingStore.settings.loginVerifyOpen = true
      if (show.value === 'login' && res?.code === 400 && !token) {
        pendingAction.value = { type: 'login' }
        showTurnstile()
      } else {
        clearTurnstile()
      }
    })
    .finally(() => {
      loginLoading.value = false
    })
}

async function saveToken(token) {
  localStorage.setItem('token', token)
  refreshWebsiteConfig()
  const user = await loginUserInfo()
  accountStore.currentAccountId = user.account.accountId
  accountStore.currentAccount = user.account
  userStore.user = user
  const routers = permsToRouter(user.permKeys)
  routers.forEach((routerData) => {
    router.addRoute('layout', routerData)
  })
  await router.replace({ name: 'layout' })
  uiStore.showNotice()
  oauthLoading.value = false
  bindLoading.value = false
}

function refreshWebsiteConfig() {
  websiteConfig()
    .then((setting) => {
      settingStore.settings = setting
      settingStore.domainList = setting.domainList
      if (!suffix.value && setting.domainList.length > 0) {
        suffix.value = setting.domainList[0]
      }
      document.title = setting.title
    })
    .catch((e) => console.error(e))
}

function submitRegister() {
  if (registerLoading.value || pendingAction.value?.type === 'register') return
  if (!registerForm.email) {
    message.error(t('emptyEmailMsg'))
    return
  }
  if (getEmailName(registerForm.email).length < settingStore.settings.minEmailPrefix) {
    message.error(t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }))
    return
  }
  const email = getFullEmail(registerForm.email)
  if (!isEmail(email)) {
    message.error(t('notEmailMsg'))
    return
  }
  if (!registerForm.password) {
    message.error(t('emptyPwdMsg'))
    return
  }
  if (registerForm.password.length < 6) {
    message.error(t('pwdLengthMsg'))
    return
  }
  if (registerForm.password.length > 30) {
    message.error(t('pwdMaxLengthMsg'))
    return
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    message.error(t('confirmPwdFailMsg'))
    return
  }
  if (settingStore.settings.regKey === 0 && !registerForm.code) {
    message.error(t('emptyRegKeyMsg'))
    return
  }

  const { registerVerify, regVerifyOpen } = settingStore.settings
  if (needsTurnstile(registerVerify, regVerifyOpen, { type: 'register' })) return

  const token = verifyToken
  registerLoading.value = true
  register({
    email,
    password: registerForm.password,
    token,
    code: registerForm.code,
  })
    .then(({ regVerifyOpen: nextOpen }) => {
      show.value = 'login'
      registerForm.email = ''
      registerForm.password = ''
      registerForm.confirmPassword = ''
      registerForm.code = ''
      registerLoading.value = false
      settingStore.settings.regVerifyOpen = nextOpen
      message.success(t('regSuccessMsg'))
    })
    .catch((res) => {
      registerLoading.value = false
      if (res?.code === 400) settingStore.settings.regVerifyOpen = true
      if (show.value === 'register' && res?.code === 400 && !token) {
        pendingAction.value = { type: 'register' }
        showTurnstile()
      } else {
        clearTurnstile()
      }
    })
}
</script>

<style scoped lang="scss">
.cm-auth-page {
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--cm-bg-sidebar);
  background-image: radial-gradient(var(--cm-border) 1px, transparent 1px);
  background-size: 22px 22px;
  position: relative;

  &.has-bg {
    background-image: none;
  }
}

.oauth-mask {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--loadding-background);
}

.cm-auth-topbar {
  padding: 16px 20px;
  display: flex;
  justify-content: flex-end;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.top-chip {
  height: 32px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  color: var(--cm-text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;

  &:hover {
    color: var(--cm-text-primary);
    border-color: var(--cm-border-strong);
  }
}

.cm-auth-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 16px 40px;
}

.cm-auth-card {
  width: 100%;
  max-width: 416px;
  padding: 28px 28px 26px;
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  box-shadow: var(--cm-shadow-md);

  @media (max-width: 480px) {
    padding: 22px 18px;
  }
}

.card-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;

  .brand-img {
    width: 38px;
    height: 38px;
    border-radius: 9px;
    object-fit: contain;
    flex-shrink: 0;
  }

  .brand-title {
    font-size: 19px;
    font-weight: 700;
    color: var(--cm-text-primary);
    line-height: 1.2;
    letter-spacing: -0.015em;
  }

  .brand-sub {
    margin-top: 2px;
    font-size: 12.5px;
    color: var(--cm-text-secondary);
  }
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  margin-bottom: 18px;
}

.auth-tab {
  height: 32px;
  border-radius: var(--cm-radius-xs);
  font-size: 13px;
  font-weight: 500;
  color: var(--cm-text-secondary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &.is-active {
    background: var(--cm-bg-surface);
    color: var(--cm-text-primary);
    font-weight: 600;
    box-shadow: var(--cm-shadow-xs);
  }
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;

  .field-label {
    font-size: 12.5px;
    font-weight: 500;
    color: var(--cm-text-secondary);
  }
}

.domain-addon-select {
  min-width: 112px;
}

.auth-turnstile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;

  .turnstile-error {
    font-size: 12px;
    color: var(--cm-danger);
  }
}

.submit-btn {
  margin-top: 4px;
  font-weight: 600;
}

.oauth-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 18px 0 12px;
  font-size: 12px;
  color: var(--cm-text-muted);

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--cm-border);
  }
}

.oauth-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.oauth-btn {
  height: 38px;
  padding: 0 14px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-list);
  color: var(--cm-text-primary);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), border-color var(--cm-duration) var(--cm-ease);

  &:hover:not(:disabled) {
    background: var(--cm-bg-hover);
    border-color: var(--cm-border-strong);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.oauth-img,
.oauth-svg {
  display: block;
  width: 17px;
  height: 17px;
  object-fit: contain;
  flex-shrink: 0;
}

.bind-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 4px;
}

.bind-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
}

.bind-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.bind-profile-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bind-profile-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--cm-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bind-profile-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--cm-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bind-platform-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: var(--cm-accent);
  background: var(--cm-accent-soft);
}

.bind-hint {
  font-size: 13px;
  color: var(--cm-text-secondary);
  margin: 0;
}
</style>
