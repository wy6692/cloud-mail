<template>
  <div class="cm-auth-page" :class="{ 'has-bg': Boolean(settingStore.settings.background) }" :style="background">
    <div v-if="oauthLoading" class="oauth-mask">
      <loading />
    </div>

    <div class="cm-auth-topbar">
      <div class="topbar-actions">
        <button type="button" class="top-chip" @click="toggleLang">
          <Icon icon="lucide:languages" width="14" height="14" />
          <span>{{ settingStore.lang === 'zh' ? 'EN' : '中文' }}</span>
        </button>
        <button type="button" class="top-chip" @click="uiStore.toggleDark()" :aria-label="uiStore.dark ? $t('lightTheme') : $t('darkTheme')">
          <Icon :icon="uiStore.dark ? 'lucide:sun' : 'lucide:moon'" width="14" height="14" />
        </button>
      </div>
    </div>

    <main class="cm-auth-center">
      <div class="cm-auth-card" :style="cardBgStyle">
        <div class="card-brand">
          <img class="brand-img" :src="logoUrl" alt="" />
          <div class="brand-text">
            <h1 class="brand-title">{{ settingStore.settings.title || 'FousMail' }}</h1>
            <p class="brand-sub">{{ show === 'login' ? $t('loginTitle') : $t('regTitle') }}</p>
          </div>
        </div>

        <!-- 开放注册时展示简洁分段切换 -->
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
            <el-input
              v-model="form.email"
              :class="{ 'email-input': !hideLoginDomain }"
              type="text"
              size="large"
              :placeholder="hideLoginDomain ? 'name@example.com' : $t('emailAccount')"
              autocomplete="username"
              @keyup.enter="submit"
            >
              <template #append v-if="!hideLoginDomain">
                <div class="domain-select-trigger" @click.stop="openSelect">
                  <el-select v-if="show === 'login'" ref="mySelect" v-model="suffix" :placeholder="$t('select')" class="hidden-select">
                    <el-option v-for="item in domainList" :key="item" :label="item" :value="item" />
                  </el-select>
                  <span class="cm-mono">{{ suffix }}</span>
                  <Icon icon="lucide:chevron-down" width="14" height="14" />
                </div>
              </template>
            </el-input>
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('password') }}</label>
            <el-input
              v-model="form.password"
              size="large"
              :placeholder="$t('password')"
              type="password"
              show-password
              autocomplete="current-password"
              @keyup.enter="submit"
            />
          </div>

          <div id="login-turnstile" v-if="show === 'login' && verifyShow" class="auth-turnstile">
            <div ref="loginTurnstileContainer" :key="turnstileContainerKey"></div>
            <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', { action: $t('loginBtn') }) }}</span>
          </div>

          <el-button class="submit-btn" size="large" type="primary" @click="submit" :loading="loginLoading">
            {{ $t('loginBtn') }}
          </el-button>
        </div>

        <!-- 注册表单 -->
        <div v-show="show !== 'login'" class="auth-form">
          <div class="field-group">
            <label class="field-label">{{ $t('emailAccount') }}</label>
            <el-input
              v-model="registerForm.email"
              :class="{ 'email-input': !hideLoginDomain }"
              type="text"
              size="large"
              :placeholder="hideLoginDomain ? 'name@example.com' : $t('emailAccount')"
              autocomplete="off"
              @keyup.enter="submitRegister"
            >
              <template #append v-if="!hideLoginDomain">
                <div class="domain-select-trigger" @click.stop="openSelect">
                  <el-select v-if="show !== 'login'" ref="mySelect" v-model="suffix" :placeholder="$t('select')" class="hidden-select">
                    <el-option v-for="item in domainList" :key="item" :label="item" :value="item" />
                  </el-select>
                  <span class="cm-mono">{{ suffix }}</span>
                  <Icon icon="lucide:chevron-down" width="14" height="14" />
                </div>
              </template>
            </el-input>
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('password') }}</label>
            <el-input
              v-model="registerForm.password"
              size="large"
              :placeholder="$t('password')"
              type="password"
              show-password
              autocomplete="new-password"
              @keyup.enter="submitRegister"
            />
          </div>

          <div class="field-group">
            <label class="field-label">{{ $t('confirmPwd') }}</label>
            <el-input
              v-model="registerForm.confirmPassword"
              size="large"
              :placeholder="$t('confirmPwd')"
              type="password"
              show-password
              autocomplete="new-password"
              @keyup.enter="submitRegister"
            />
          </div>

          <div class="field-group" v-if="settingStore.settings.regKey === 0 || settingStore.settings.regKey === 2">
            <label class="field-label">{{ settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional') }}</label>
            <el-input
              v-model="registerForm.code"
              size="large"
              :placeholder="settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional')"
              type="text"
              autocomplete="off"
              @keyup.enter="submitRegister"
            />
          </div>

          <div id="register-turnstile" v-if="show === 'register' && verifyShow" class="auth-turnstile">
            <div ref="registerTurnstileContainer" :key="turnstileContainerKey"></div>
            <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', { action: $t('regBtn') }) }}</span>
          </div>

          <el-button class="submit-btn" size="large" type="primary" @click="submitRegister" :loading="registerLoading">
            {{ $t('regBtn') }}
          </el-button>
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
              <img v-if="p.iconType === 'image'" :src="p.icon" class="oauth-img" alt="" />
              <Icon v-else :icon="p.icon" width="17" height="17" />
              <span>{{ p.label }}</span>
            </button>
          </div>
        </template>
      </div>
    </main>

    <!-- OAuth 首次登录绑定邮箱弹窗 -->
    <el-dialog class="bind-dialog" v-model="showBindForm" :title="$t('bindEmailTitle')" width="400px">
      <div class="bind-container">
        <p class="bind-hint">{{ $t('bindEmailHint') }}</p>
        <el-input
          :class="{ 'email-input': !hideLoginDomain }"
          v-model="bindForm.email"
          size="large"
          type="text"
          :placeholder="$t('emailAccount')"
          autocomplete="off"
          @keyup.enter="bind"
        >
          <template #append v-if="!hideLoginDomain">
            <div class="domain-select-trigger" @click.stop="openSelect">
              <el-select ref="mySelect" v-model="suffix" :placeholder="$t('select')" class="hidden-select">
                <el-option v-for="item in domainList" :key="item" :label="item" :value="item" />
              </el-select>
              <span class="cm-mono">{{ suffix }}</span>
              <Icon icon="lucide:chevron-down" width="14" height="14" />
            </div>
          </template>
        </el-input>
        <el-input
          v-if="settingStore.settings.regKey === 0 || settingStore.settings.regKey === 2"
          v-model="bindForm.code"
          size="large"
          :placeholder="settingStore.settings.regKey === 0 ? $t('regKey') : $t('regKeyOptional')"
          type="text"
          autocomplete="off"
          @keyup.enter="bind"
        />
        <el-button class="submit-btn" size="large" type="primary" @click="bind" :loading="bindLoading">
          {{ $t('bindBtn') }}
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import router from "@/router";
import { useRoute } from "vue-router";
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { login, register } from "@/request/login.js";
import { websiteConfig } from "@/request/setting.js";
import { isEmail } from "@/utils/verify-utils.js";
import { useSettingStore } from "@/store/setting.js";
import { useAccountStore } from "@/store/account.js";
import { useUserStore } from "@/store/user.js";
import { useUiStore } from "@/store/ui.js";
import { Icon } from "@iconify/vue";
import { cvtR2Url } from "@/utils/convert.js";
import { loginUserInfo } from "@/request/my.js";
import { permsToRouter } from "@/perm/perm.js";
import { useI18n } from "vue-i18n";
import { oauthBindUser, oauthLinuxDoLogin, oauthGithubLogin, oauthGoogleLogin } from "@/request/ouath.js";
import { reloadTurnstileScript } from "@/utils/turnstile-script.js";
import loading from "@/components/loading/index.vue";

const { t } = useI18n();
const accountStore = useAccountStore();
const userStore = useUserStore();
const uiStore = useUiStore();
const settingStore = useSettingStore();
const route = useRoute();

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`;
const loginLoading = ref(false);
const bindLoading = ref(false);
const oauthLoading = ref(false);
const showBindForm = ref(false);
const show = ref('login');

const oauthKeys = ['linuxdo', 'github', 'google'];

const oauthProvider = computed(() => {
  const fromState = route.query.state;
  if (oauthKeys.includes(fromState)) return fromState;
  const fromStore = sessionStorage.getItem('oauthProvider');
  return oauthKeys.includes(fromStore) ? fromStore : null;
});

const oauthProviders = computed(() => {
  const allProviders = [
    { key: 'google', label: 'Google', icon: 'devicon:google', iconType: 'iconify' },
    { key: 'github', label: 'GitHub', icon: 'codicon:github-inverted', iconType: 'iconify' },
    { key: 'linuxdo', label: 'LinuxDo', icon: '/image/linuxdo.webp', iconType: 'image' },
  ];
  return allProviders.filter(p => settingStore.settings[p.key + 'Switch'] === 0);
});

const bindForm = reactive({ email: '', oauthUserId: '', code: '' });
const form = reactive({ email: '', password: '' });
const registerForm = reactive({ email: '', password: '', confirmPassword: '', code: null });

const mySelect = ref(null);
const suffix = ref(settingStore.domainList[0] || '');
const domainList = computed(() => settingStore.domainList);
const registerLoading = ref(false);
const verifyShow = ref(false);
let verifyToken = '';
let turnstileId = null;
const botJsError = ref(false);
let turnstileLoading = false;
const loginTurnstileContainer = ref(null);
const registerTurnstileContainer = ref(null);
const turnstileContainer = computed(() => show.value === 'login' ? loginTurnstileContainer.value : registerTurnstileContainer.value);
const turnstileContainerKey = ref(0);

function toggleLang() {
  settingStore.lang = settingStore.lang === 'zh' ? 'en' : 'zh';
}

function clearTurnstile() {
  if (turnstileId !== null) window.turnstile?.remove(turnstileId);
  turnstileId = null;
  verifyShow.value = false;
  botJsError.value = false;
  verifyToken = '';
}

watch(show, clearTurnstile);
onBeforeUnmount(clearTurnstile);

function renderTurnstile(api, container) {
  turnstileId = api.render(container, {
    sitekey: settingStore.settings.siteKey,
    size: 'flexible',
    callback: (token) => {
      if (turnstileContainer.value !== container) return;
      verifyToken = token;
      botJsError.value = false;
    },
    'expired-callback': () => {
      if (turnstileContainer.value === container) verifyToken = '';
    },
    'error-callback': () => {
      if (turnstileContainer.value !== container) return true;
      verifyToken = '';
      botJsError.value = true;
      return true;
    }
  });
}

async function showTurnstile() {
  if (turnstileLoading) return;
  verifyToken = '';
  botJsError.value = false;
  verifyShow.value = true;
  turnstileLoading = true;
  await nextTick();
  let container = turnstileContainer.value;
  try {
    if (!container) return;
    if (turnstileId !== null) {
      window.turnstile.reset(turnstileId);
    } else {
      renderTurnstile(window.turnstile, container);
    }
  } catch {
    if (turnstileContainer.value !== container) return;
    turnstileId = null;
    turnstileContainerKey.value++;
    await nextTick();
    container = turnstileContainer.value;
    try {
      if (!container) return;
      const api = await reloadTurnstileScript();
      if (turnstileContainer.value === container) renderTurnstile(api, container);
    } catch (error) {
      if (turnstileContainer.value === container) botJsError.value = true;
      console.warn('Turnstile recovery failed', error);
    }
  } finally {
    turnstileLoading = false;
  }
}

function needsTurnstile(mode, open) {
  if (verifyToken || (mode !== 0 && !(mode === 2 && open))) return false;
  if (!verifyShow.value || botJsError.value) showTurnstile();
  else if (!turnstileLoading) ElMessage({ message: t('botVerifyMsg'), type: 'error', plain: true });
  return true;
}

const cardBgStyle = computed(() => {
  if (!settingStore.settings.background) return {};
  const opacity = settingStore.settings.loginOpacity ?? 0.92;
  return {
    background: uiStore.dark ? `rgba(33, 33, 30, ${opacity})` : `rgba(255, 255, 255, ${opacity})`,
    backdropFilter: opacity < 0.98 ? 'blur(12px)' : 'none'
  };
});

const hideLoginDomain = computed(() => settingStore.settings.loginDomain === 1);

const background = computed(() => {
  return settingStore.settings.background ? {
    backgroundImage: `url(${cvtR2Url(settingStore.settings.background)})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  } : {};
});

const openSelect = () => {
  mySelect.value?.toggleMenu();
};

const getFullEmail = (email) => (hideLoginDomain.value ? email : email + suffix.value);
const getEmailName = (email) => email.split('@')[0];

function oauthLogin(provider) {
  const clientId = settingStore.settings[provider + 'ClientId'];
  const redirectUri = encodeURIComponent(window.location.origin + '/login');
  sessionStorage.setItem('oauthProvider', provider);
  const authorizeUrls = {
    linuxdo: `https://connect.linux.do/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${provider}`,
    github: `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email&state=${provider}`,
    google: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${provider}`,
  };
  window.location.href = authorizeUrls[provider];
}

const loginFns = {
  linuxdo: oauthLinuxDoLogin,
  github: oauthGithubLogin,
  google: oauthGoogleLogin,
};

oauthGetUser();

async function oauthGetUser() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code || !oauthProvider.value) return;

  const provider = oauthProvider.value;
  oauthLoading.value = true;
  sessionStorage.removeItem('oauthProvider');
  window.history.replaceState({}, '', window.location.origin + window.location.pathname);

  loginFns[provider](code, window.location.origin + '/login').then(data => {
    bindForm.oauthUserId = data.userInfo.oauthUserId;
    if (!data.token) {
      showBindForm.value = true;
      oauthLoading.value = false;
      ElMessage({ message: t('bindEmailHint'), type: 'warning', duration: 4000, plain: true });
      return;
    }
    saveToken(data.token);
  }).catch(() => {
    oauthLoading.value = false;
  });
}

function bind() {
  if (bindLoading.value) return;
  if (!bindForm.email) {
    ElMessage({ message: t('emptyEmailMsg'), type: 'error', plain: true });
    return;
  }
  if (getEmailName(bindForm.email).length < settingStore.settings.minEmailPrefix) {
    ElMessage({ message: t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }), type: 'error', plain: true });
    return;
  }
  const email = getFullEmail(bindForm.email);
  if (!isEmail(email)) {
    ElMessage({ message: t('notEmailMsg'), type: 'error', plain: true });
    return;
  }
  if (settingStore.settings.regKey === 0 && !bindForm.code) {
    ElMessage({ message: t('emptyRegKeyMsg'), type: 'error', plain: true });
    return;
  }

  bindLoading.value = true;
  oauthBindUser({ email, oauthUserId: bindForm.oauthUserId, code: bindForm.code }).then(data => {
    saveToken(data.token);
  }).catch(() => {
    bindLoading.value = false;
  });
}

function submit() {
  if (loginLoading.value) return;
  if (!form.email) {
    ElMessage({ message: t('emptyEmailMsg'), type: 'error', plain: true });
    return;
  }
  const email = getFullEmail(form.email);
  if (!isEmail(email)) {
    ElMessage({ message: t('notEmailMsg'), type: 'error', plain: true });
    return;
  }
  if (!form.password) {
    ElMessage({ message: t('emptyPwdMsg'), type: 'error', plain: true });
    return;
  }

  const { loginVerify, loginVerifyOpen } = settingStore.settings;
  if (needsTurnstile(loginVerify, loginVerifyOpen)) return;

  const token = verifyToken;
  loginLoading.value = true;
  login(email, form.password, token).then(data => saveToken(data.token)).catch(res => {
    if (res?.code === 400) settingStore.settings.loginVerifyOpen = true;
    if (show.value === 'login' && (token || res?.code === 400)) showTurnstile();
  }).finally(() => {
    loginLoading.value = false;
  });
}

async function saveToken(token) {
  localStorage.setItem('token', token);
  refreshWebsiteConfig();
  const user = await loginUserInfo();
  accountStore.currentAccountId = user.account.accountId;
  accountStore.currentAccount = user.account;
  userStore.user = user;
  const routers = permsToRouter(user.permKeys);
  routers.forEach(routerData => {
    router.addRoute('layout', routerData);
  });
  await router.replace({ name: 'layout' });
  uiStore.showNotice();
  oauthLoading.value = false;
  bindLoading.value = false;
}

function refreshWebsiteConfig() {
  websiteConfig().then(setting => {
    settingStore.settings = setting;
    settingStore.domainList = setting.domainList;
    if (!suffix.value && setting.domainList.length > 0) {
      suffix.value = setting.domainList[0];
    }
    document.title = setting.title;
  }).catch(e => console.error(e));
}

function submitRegister() {
  if (registerLoading.value) return;
  if (!registerForm.email) {
    ElMessage({ message: t('emptyEmailMsg'), type: 'error', plain: true });
    return;
  }
  if (getEmailName(registerForm.email).length < settingStore.settings.minEmailPrefix) {
    ElMessage({ message: t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }), type: 'error', plain: true });
    return;
  }
  const email = getFullEmail(registerForm.email);
  if (!isEmail(email)) {
    ElMessage({ message: t('notEmailMsg'), type: 'error', plain: true });
    return;
  }
  if (!registerForm.password) {
    ElMessage({ message: t('emptyPwdMsg'), type: 'error', plain: true });
    return;
  }
  if (registerForm.password.length < 6) {
    ElMessage({ message: t('pwdLengthMsg'), type: 'error', plain: true });
    return;
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    ElMessage({ message: t('confirmPwdFailMsg'), type: 'error', plain: true });
    return;
  }
  if (settingStore.settings.regKey === 0 && !registerForm.code) {
    ElMessage({ message: t('emptyRegKeyMsg'), type: 'error', plain: true });
    return;
  }

  const { registerVerify, regVerifyOpen } = settingStore.settings;
  if (needsTurnstile(registerVerify, regVerifyOpen)) return;

  registerLoading.value = true;
  register({
    email,
    password: registerForm.password,
    token: verifyToken,
    code: registerForm.code
  }).then(({ regVerifyOpen: nextOpen }) => {
    show.value = 'login';
    registerForm.email = '';
    registerForm.password = '';
    registerForm.confirmPassword = '';
    registerForm.code = '';
    registerLoading.value = false;
    settingStore.settings.regVerifyOpen = nextOpen;
    ElMessage({ message: t('regSuccessMsg'), type: 'success', plain: true });
  }).catch(res => {
    if (res?.code === 400) {
      settingStore.settings.regVerifyOpen = true;
      showTurnstile();
    }
    registerLoading.value = false;
  });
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
  max-width: 410px;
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
  gap: 5px;

  .field-label {
    font-size: 12.5px;
    font-weight: 500;
    color: var(--cm-text-secondary);
  }
}

.domain-select-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-size: 13px;

  .hidden-select {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
  }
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
  width: 100%;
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
  width: 100%;
  height: 38px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  color: var(--cm-text-primary);
  font-size: 13.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), border-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    border-color: var(--cm-border-strong);
  }

  .oauth-img {
    width: 17px;
    height: 17px;
    border-radius: 50%;
    object-fit: cover;
  }
}

.cm-auth-footer {
  margin-top: 20px;

  .footer-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--cm-text-muted);
    text-decoration: none;

    &:hover {
      color: var(--cm-text-primary);
    }
  }
}

.bind-container {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .bind-hint {
    font-size: 13px;
    color: var(--cm-text-secondary);
    line-height: 1.5;
  }
}
</style>
