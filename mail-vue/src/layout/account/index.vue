<template>
  <div class="cm-accounts">
    <div class="cm-accounts-head">
      <div class="cm-accounts-title">
        <span>{{ $t('myMailboxes') }}</span>
        <span class="cm-accounts-count cm-tabular" v-if="accounts.length">{{ accounts.length }}</span>
      </div>
      <div class="cm-accounts-actions">
        <el-tooltip :content="$t('refresh')" placement="top" :show-after="400">
          <button type="button" class="cm-icon-btn" @click="refresh" :disabled="loading">
            <Icon icon="lucide:refresh-cw" width="13" height="13" :class="{ 'is-spin': loading }" />
          </button>
        </el-tooltip>
        <el-tooltip v-if="canAddAccount" :content="$t('addAccount')" placement="top" :show-after="400">
          <button type="button" class="cm-icon-btn cm-icon-btn--accent" @click="add">
            <Icon icon="lucide:plus" width="14" height="14" />
          </button>
        </el-tooltip>
      </div>
    </div>

    <div class="cm-accounts-filter" v-if="accounts.length > 5">
      <Icon icon="lucide:search" width="13" height="13" class="filter-icon" />
      <input
        v-model.trim="filterText"
        type="text"
        :placeholder="$t('filterMailboxes')"
        class="filter-input"
      />
      <button v-if="filterText" type="button" class="filter-clear" @click="filterText = ''">
        <Icon icon="lucide:x" width="12" height="12" />
      </button>
    </div>

    <el-scrollbar class="cm-accounts-scroll" ref="scrollbarRef">
      <div
        v-infinite-scroll="getAccountList"
        :infinite-scroll-distance="240"
        :infinite-scroll-immediate="false"
        class="cm-accounts-list"
      >
        <div
          v-for="(item, index) in filteredAccounts"
          :key="item.accountId"
          class="cm-account-row"
          :class="{ 'is-active': accountStore.currentAccountId === item.accountId }"
          @click="changeAccount(item)"
        >
          <el-tooltip
            :content="item.allReceive ? $t('allReceiveTip') : $t('singleReceiveTip')"
            placement="right"
            :show-after="500"
          >
            <button
              type="button"
              class="row-mode-btn"
              :class="{ 'is-all': item.allReceive }"
              @click.stop="setAllReceive(item)"
            >
              <Icon :icon="item.allReceive ? 'lucide:layers' : 'lucide:mail'" width="14" height="14" />
            </button>
          </el-tooltip>

          <div class="row-main">
            <div class="row-email cm-mono" :title="item.email">{{ item.email }}</div>
            <div v-if="item.allReceive" class="row-badge">{{ $t('allMailboxesBadge') }}</div>
          </div>

          <div class="row-ops" @click.stop>
            <el-tooltip :content="$t('copy')" placement="top" :show-after="400">
              <button type="button" class="row-op-btn" @click.stop="copyAccount(item.email)">
                <Icon icon="lucide:copy" width="13" height="13" />
              </button>
            </el-tooltip>
            <el-dropdown v-if="!showNullSetting(item)" trigger="click" placement="bottom-end">
              <button type="button" class="row-op-btn">
                <Icon icon="lucide:more-horizontal" width="13" height="13" />
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="hasPerm('email:send')" @click="openSetName(item)">
                    {{ $t('rename') }}
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="item.accountId !== userStore.user.account.accountId"
                    @click="setAsTop(item, index)"
                  >
                    {{ $t('pin') }}
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="item.accountId !== userStore.user.account.accountId && hasPerm('account:delete')"
                    @click="remove(item)"
                  >
                    <span style="color: var(--cm-danger)">{{ $t('delete') }}</span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>

        <template v-if="loading">
          <div v-for="i in 4" :key="'sk-' + i" class="cm-account-skeleton">
            <span class="sk-dot" />
            <span class="sk-line" />
          </div>
        </template>

        <div class="cm-accounts-empty" v-if="noLoading && filteredAccounts.length === 0">
          {{ filterText ? $t('noMatchedMailbox') : $t('noMessagesFound') }}
        </div>
      </div>
    </el-scrollbar>

    <!-- 新建邮箱弹窗：支持自定义前缀与一键随机生成 -->
    <el-dialog v-model="showAdd" :title="$t('addAccount')" width="420px" append-to-body>
      <div class="add-form-row">
        <el-input
          v-model="addForm.email"
          ref="addRef"
          type="text"
          :placeholder="$t('emailAccount')"
          autocomplete="off"
          @keyup.enter="submit"
        >
          <template #append>
            <div class="domain-picker" @click.stop="openSelect">
              <el-select
                ref="mySelect"
                v-model="addForm.suffix"
                :placeholder="$t('select')"
                class="hidden-select"
              >
                <el-option
                  v-for="item in domainList"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
              <span class="cm-mono">{{ addForm.suffix }}</span>
              <Icon icon="lucide:chevron-down" width="14" height="14" />
            </div>
          </template>
        </el-input>
      </div>

      <div class="add-quick-bar">
        <button type="button" class="random-btn" @click="generateRandomPrefix">
          <Icon icon="lucide:dices" width="14" height="14" />
          <span>{{ $t('randomPrefix') }}</span>
        </button>
        <span class="preview-addr cm-mono" v-if="addForm.email">
          {{ addForm.email }}{{ addForm.suffix }}
        </span>
      </div>

      <div
        ref="turnstileContainer"
        :key="turnstileContainerKey"
        class="add-email-turnstile"
        :class="verifyShow ? 'turnstile-show' : 'turnstile-hide'"
        :data-sitekey="settingStore.settings.siteKey"
        data-callback="onTurnstileSuccess"
        data-error-callback="onTurnstileError"
      >
        <span class="turnstile-err" v-if="botJsError">{{ $t('verifyModuleFailed', { action: $t('add') }) }}</span>
      </div>

      <template #footer>
        <el-button @click="showAdd = false">{{ $t('cancel') }}</el-button>
        <el-button type="primary" @click="submit" :loading="addLoading">{{ $t('add') }}</el-button>
      </template>
    </el-dialog>

    <!-- 改名弹窗 -->
    <el-dialog v-model="setNameShow" :title="$t('changeUserName')" width="380px" append-to-body>
      <el-input
        v-model="accountName"
        type="text"
        :placeholder="$t('username')"
        autocomplete="off"
        @keyup.enter="setName"
      />
      <template #footer>
        <el-button @click="setNameShow = false">{{ $t('cancel') }}</el-button>
        <el-button type="primary" @click="setName" :loading="setNameLoading">{{ $t('save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { Icon } from "@iconify/vue";
import { computed, nextTick, reactive, ref, watch } from "vue";
import {
  accountList,
  accountAdd,
  accountDelete,
  accountSetName,
  accountSetAllReceive,
  accountSetAsTop
} from "@/request/account.js";
import { sleep } from "@/utils/time-utils.js";
import { isEmail } from "@/utils/verify-utils.js";
import { useSettingStore } from "@/store/setting.js";
import { useAccountStore } from "@/store/account.js";
import { useEmailStore } from "@/store/email.js";
import { useUserStore } from "@/store/user.js";
import { useUiStore } from "@/store/ui.js";
import { hasPerm } from "@/perm/perm.js";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import router from "@/router/index.js";
import { AccountAllReceiveEnum } from "@/enums/account-enum.js";
import { reloadTurnstileScript } from "@/utils/turnstile-script.js";

const { t } = useI18n();
const route = useRoute();
const userStore = useUserStore();
const accountStore = useAccountStore();
const settingStore = useSettingStore();
const emailStore = useEmailStore();
const uiStore = useUiStore();

const showAdd = ref(false);
const addLoading = ref(false);
const domainList = computed(() => settingStore.domainList);
const accounts = reactive([]);
const filterText = ref('');
const noLoading = ref(false);
const loading = ref(false);
const followLoading = ref(false);
const verifyShow = ref(false);
const setNameShow = ref(false);
const setNameLoading = ref(false);
const accountName = ref(null);
const addRef = ref(null);
const scrollbarRef = ref(null);
const mySelect = ref(null);

let account = null;
let turnstileId = null;
const botJsError = ref(false);
let verifyToken = '';
let verifyErrorCount = 0;
let turnstileRecoveryAttempted = false;
const turnstileContainer = ref(null);
const turnstileContainerKey = ref(0);

const addForm = reactive({
  email: '',
  suffix: settingStore.domainList[0] || ''
});

const queryParams = {
  size: 30
};

const canAddAccount = computed(() => {
  return hasPerm('account:add') && settingStore.settings.addEmail === 0 && settingStore.settings.manyEmail === 0;
});

const filteredAccounts = computed(() => {
  if (!filterText.value) return accounts;
  const kw = filterText.value.toLowerCase();
  return accounts.filter(item => item.email?.toLowerCase().includes(kw) || item.name?.toLowerCase().includes(kw));
});

if (hasPerm('account:query')) {
  getAccountList();
}

watch(() => accountStore.changeUserAccountName, () => {
  if (accounts[0]) {
    accounts[0].name = accountStore.changeUserAccountName;
  }
});

watch(() => settingStore.domainList, (list) => {
  if (!addForm.suffix && list.length > 0) {
    addForm.suffix = list[0];
  }
}, { immediate: true });

const RANDOM_ADJECTIVES = ['calm', 'swift', 'warm', 'clear', 'mint', 'amber', 'pine', 'cedar', 'slate', 'crisp', 'mild', 'brisk', 'linen', 'stone', 'river'];
const RANDOM_NOUNS = ['post', 'note', 'mail', 'leaf', 'desk', 'quill', 'ink', 'box', 'card', 'stamp', 'cloud', 'reed', 'harbor', 'grove', 'trail'];

function generateRandomPrefix() {
  const adj = RANDOM_ADJECTIVES[Math.floor(Math.random() * RANDOM_ADJECTIVES.length)];
  const noun = RANDOM_NOUNS[Math.floor(Math.random() * RANDOM_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const candidate = `${adj}.${noun}${num}`;
  const minLen = Number(settingStore.settings.minEmailPrefix || 0);
  addForm.email = candidate.length < minLen ? candidate + Math.floor(1000 + Math.random() * 9000) : candidate;
}

const openSelect = () => {
  mySelect.value?.toggleMenu();
};

async function recoverTurnstile() {
  if (turnstileRecoveryAttempted) return;
  turnstileRecoveryAttempted = true;
  botJsError.value = false;
  verifyToken = '';
  turnstileId = null;
  turnstileContainerKey.value++;
  try {
    const api = await reloadTurnstileScript();
    await nextTick();
    if (!showAdd.value || !turnstileContainer.value) return;
    turnstileId = api.render(turnstileContainer.value);
  } catch (error) {
    botJsError.value = true;
    console.warn('Turnstile recovery failed', error);
  } finally {
    turnstileRecoveryAttempted = false;
  }
}

window.onTurnstileError = (e) => {
  if (verifyErrorCount >= 4) return;
  verifyErrorCount++;
  console.warn('人机验证加载失败', e);
  setTimeout(() => {
    nextTick(() => {
      if (!turnstileId) {
        turnstileId = window.turnstile.render('.add-email-turnstile');
      } else {
        window.turnstile.reset(turnstileId);
      }
    });
  }, 1500);
};

window.onTurnstileSuccess = (token) => {
  verifyToken = token;
};

function setName() {
  if (setNameLoading.value) return;
  let name = accountName.value;
  if (name === account.name) {
    setNameShow.value = false;
    return;
  }
  if (!name) {
    ElMessage({ message: t('emptyUserNameMsg'), type: 'error', plain: true });
    return;
  }
  setNameLoading.value = true;
  accountSetName(account.accountId, name).then(() => {
    account.name = name;
    setNameShow.value = false;
    if (account.accountId === userStore.user.account.accountId) {
      userStore.user.name = name;
    }
    ElMessage({ message: t('saveSuccessMsg'), type: "success", plain: true });
  }).finally(() => {
    setNameLoading.value = false;
  });
}

function openSetName(accountItem) {
  accountName.value = accountItem.name;
  account = accountItem;
  setNameShow.value = true;
}

function setAllReceive(item) {
  let allReceiveAccount = accounts.find(acc => acc.allReceive === AccountAllReceiveEnum.ENABLED);
  if (allReceiveAccount && allReceiveAccount.accountId !== item.accountId) {
    allReceiveAccount.allReceive = AccountAllReceiveEnum.DISABLED;
  }
  item.allReceive = item.allReceive === AccountAllReceiveEnum.DISABLED
    ? AccountAllReceiveEnum.ENABLED
    : AccountAllReceiveEnum.DISABLED;
  accountSetAllReceive(item.accountId).catch(() => {
    item.allReceive = item.allReceive === AccountAllReceiveEnum.DISABLED
      ? AccountAllReceiveEnum.ENABLED
      : AccountAllReceiveEnum.DISABLED;
    if (allReceiveAccount) allReceiveAccount.allReceive = AccountAllReceiveEnum.ENABLED;
  }).then(() => {
    changeAccount(item);
    emailStore.emailScroll?.refreshList();
    emailStore.sendScroll?.refreshList();
  });
}

function showNullSetting(item) {
  return !hasPerm('email:send') && !(item.accountId !== userStore.user.account.accountId && hasPerm('account:delete'));
}

function remove(item) {
  ElMessageBox.confirm(t('delConfirm', { msg: item.email }), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    accountDelete(item.accountId).then(() => {
      const idx = accounts.findIndex(acc => acc.accountId === item.accountId);
      if (idx > -1) accounts.splice(idx, 1);
      if (accountStore.currentAccountId === item.accountId && accounts[0]) {
        changeAccount(accounts[0]);
      }
      if (accounts.length < queryParams.size) {
        getAccountList();
      }
      ElMessage({ message: t('delSuccessMsg'), type: 'success', plain: true });
    });
  }).catch(() => {});
}

function refresh() {
  if (loading.value) return;
  loading.value = false;
  followLoading.value = false;
  noLoading.value = false;
  scrollbarRef.value?.setScrollTop(0);
  accounts.splice(0, accounts.length);
  getAccountList();
}

function changeAccount(item) {
  accountStore.currentAccountId = item.accountId;
  accountStore.currentAccount = item;
  if (!['email', 'send', 'content'].includes(route.meta.name)) {
    router.push({ name: 'email' });
  }
  if (window.innerWidth < 1025) {
    uiStore.asideShow = false;
  }
}

function add() {
  addForm.suffix = addForm.suffix || settingStore.domainList[0] || '';
  showAdd.value = true;
  setTimeout(() => {
    addRef.value?.focus();
  }, 100);
}

function setAsTop(item, index) {
  accountSetAsTop(item.accountId).then(() => {
    ElMessage({ message: t('setSuccess'), type: 'success', plain: true });
    const realIndex = accounts.findIndex(a => a.accountId === item.accountId);
    if (realIndex > 0) {
      const [moved] = accounts.splice(realIndex, 1);
      accounts.splice(1, 0, moved);
    }
  });
}

async function copyAccount(emailAddr) {
  try {
    await navigator.clipboard.writeText(emailAddr);
    ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
  } catch (err) {
    console.error(`${t('copyFailMsg')}:`, err);
    ElMessage({ message: t('copyFailMsg'), type: 'error', plain: true });
  }
}

function getAccountList() {
  if (loading.value || followLoading.value || noLoading.value) return;

  if (accounts.length === 0) {
    loading.value = true;
  } else {
    followLoading.value = true;
  }

  let start = Date.now();
  const accountId = accounts.length > 0 ? accounts.at(-1).accountId : 0;
  const lastSort = accounts.length > 0 ? accounts.at(-1).sort : null;

  accountList(accountId, queryParams.size, lastSort).then(async list => {
    let duration = Date.now() - start;
    if (duration < 200) {
      await sleep(200 - duration);
    }
    if (list.length < queryParams.size) {
      noLoading.value = true;
    }
    if (accounts.length === 0 && list[0]) {
      accountStore.currentAccount = list[0];
    }
    accounts.push(...list);
    loading.value = false;
    followLoading.value = false;
  }).catch(() => {
    loading.value = false;
    followLoading.value = false;
  });
}

function submit() {
  if (addLoading.value) return;
  if (!addForm.email) {
    ElMessage({ message: t('emptyEmailMsg'), type: "error", plain: true });
    return;
  }
  if (addForm.email.length < settingStore.settings.minEmailPrefix) {
    ElMessage({ message: t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }), type: 'error', plain: true });
    return;
  }
  const fullEmail = addForm.email + addForm.suffix;
  if (!isEmail(fullEmail)) {
    ElMessage({ message: t('notEmailMsg'), type: "error", plain: true });
    return;
  }

  if (!verifyToken && (settingStore.settings.addEmailVerify === 0 || (settingStore.settings.addEmailVerify === 2 && settingStore.settings.addVerifyOpen))) {
    if (turnstileRecoveryAttempted) return;
    if (!verifyShow.value) {
      verifyShow.value = true;
      nextTick(() => {
        if (!turnstileId) {
          try {
            turnstileId = window.turnstile.render('.add-email-turnstile');
          } catch (e) {
            botJsError.value = true;
            recoverTurnstile();
          }
        } else {
          window.turnstile.reset('.add-email-turnstile');
        }
      });
    } else if (botJsError.value) {
      recoverTurnstile();
    } else {
      ElMessage({ message: t('botVerifyMsg'), type: "error", plain: true });
    }
    return;
  }

  addLoading.value = true;
  accountAdd(fullEmail, verifyToken).then(newAccount => {
    addLoading.value = false;
    addForm.email = '';
    accounts.push(newAccount);
    verifyToken = '';
    settingStore.settings.addVerifyOpen = newAccount.addVerifyOpen;
    navigator.clipboard?.writeText(newAccount.email).catch(() => {});
    ElMessage({
      message: `${t('addSuccessMsg')} · ${newAccount.email}`,
      type: "success",
      plain: true
    });
    verifyShow.value = false;
    showAdd.value = false;
    userStore.refreshUserInfo();
  }).catch(res => {
    if (res?.code === 400) {
      verifyToken = '';
      if (turnstileId) {
        window.turnstile.reset(turnstileId);
      } else {
        nextTick(() => {
          turnstileId = window.turnstile.render('.add-email-turnstile');
        });
      }
      verifyShow.value = true;
    }
    addLoading.value = false;
  });
}
</script>

<style scoped lang="scss">
.cm-accounts {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  border-top: 1px solid var(--cm-border);
  margin-top: 8px;
  padding-top: 10px;
}

.cm-accounts-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 6px 14px;
}

.cm-accounts-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--cm-text-muted);
  user-select: none;
}

.cm-accounts-count {
  padding: 0 5px;
  min-width: 18px;
  height: 16px;
  line-height: 16px;
  text-align: center;
  border-radius: 999px;
  background: var(--cm-bg-hover);
  color: var(--cm-text-secondary);
  font-size: 10px;
  font-weight: 600;
}

.cm-accounts-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.cm-icon-btn {
  width: 24px;
  height: 24px;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-secondary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &--accent {
    color: var(--cm-accent);
    &:hover {
      background: var(--cm-accent-soft);
      color: var(--cm-accent);
    }
  }
}

.is-spin {
  animation: cm-spin 0.8s linear infinite;
}

@keyframes cm-spin {
  to {
    transform: rotate(360deg);
  }
}

.cm-accounts-filter {
  position: relative;
  margin: 0 10px 6px;
  display: flex;
  align-items: center;
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-sm);
  padding: 0 8px;
  height: 28px;

  &:focus-within {
    border-color: var(--cm-accent);
  }

  .filter-icon {
    color: var(--cm-text-muted);
    flex-shrink: 0;
  }

  .filter-input {
    flex: 1;
    min-width: 0;
    padding: 0 6px;
    font-size: 12px;
    color: var(--cm-text-primary);
    &::placeholder {
      color: var(--cm-text-muted);
    }
  }

  .filter-clear {
    display: inline-flex;
    color: var(--cm-text-muted);
    cursor: pointer;
    &:hover {
      color: var(--cm-text-primary);
    }
  }
}

.cm-accounts-scroll {
  flex: 1;
  min-height: 0;
}

.cm-accounts-list {
  padding: 0 8px 10px;
}

.cm-account-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: var(--cm-radius-sm);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease);
  user-select: none;

  &:hover {
    background: var(--cm-bg-hover);

    .row-ops {
      opacity: 1;
    }
  }

  &.is-active {
    background: var(--cm-bg-active);

    .row-email {
      color: var(--cm-text-primary);
      font-weight: 600;
    }

    .row-mode-btn {
      color: var(--cm-accent);
    }
  }
}

.row-mode-btn {
  width: 22px;
  height: 22px;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--cm-text-muted);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-surface);
    color: var(--cm-accent);
  }

  &.is-all {
    color: var(--cm-stamp);
    background: var(--cm-stamp-soft);
  }
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row-email {
  font-size: 12px;
  color: var(--cm-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.35;
}

.row-badge {
  font-size: 10px;
  color: var(--cm-stamp);
  line-height: 1.2;
}

.row-ops {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity var(--cm-duration) var(--cm-ease);
  flex-shrink: 0;

  @media (hover: none) {
    opacity: 1;
  }
}

.row-op-btn {
  width: 22px;
  height: 22px;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-surface);
    color: var(--cm-text-primary);
  }
}

.cm-account-skeleton {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;

  .sk-dot {
    width: 14px;
    height: 14px;
    border-radius: 4px;
    background: var(--cm-bg-hover);
  }

  .sk-line {
    height: 12px;
    flex: 1;
    border-radius: 4px;
    background: var(--cm-bg-hover);
  }
}

.cm-accounts-empty {
  padding: 16px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--cm-text-muted);
}

.dialog-hint {
  font-size: 13px;
  color: var(--cm-text-secondary);
  margin-bottom: 14px;
  line-height: 1.5;
}

.add-form-row {
  position: relative;
}

.domain-picker {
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

.add-quick-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
}

.random-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--cm-accent);
  padding: 4px 8px;
  border-radius: var(--cm-radius-xs);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-accent-soft);
  }
}

.preview-addr {
  font-size: 12px;
  color: var(--cm-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.add-email-turnstile {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.turnstile-hide {
  display: none;
}

.turnstile-err {
  font-size: 12px;
  color: var(--cm-danger);
}
</style>
