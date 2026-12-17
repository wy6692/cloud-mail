<template>
  <div class="cm-accounts">
    <div class="cm-accounts-head">
      <div class="cm-accounts-title">
        <span>{{ $t('myMailboxes') }}</span>
        <span class="cm-accounts-count cm-tabular" v-if="accounts.length">{{ accounts.length }}</span>
      </div>
      <div class="cm-accounts-actions">
        <a-tooltip :title="$t('refresh')">
          <button type="button" class="acc-icon-btn" :disabled="loading" @click="refresh">
            <RefreshCw :size="13" :class="{ 'is-spin': loading }" />
          </button>
        </a-tooltip>
        <a-tooltip v-if="canAddAccount" :title="$t('addAccount')">
          <button type="button" class="acc-icon-btn acc-icon-btn--accent" @click="add">
            <Plus :size="14" />
          </button>
        </a-tooltip>
      </div>
    </div>

    <div class="cm-accounts-filter" v-if="accounts.length > 5">
      <a-input v-model:value="filterText" size="small" allow-clear :placeholder="$t('filterMailboxes')">
        <template #prefix><Search :size="12" style="color: var(--cm-text-muted)" /></template>
      </a-input>
    </div>

    <div class="cm-accounts-scroll" ref="scrollEl" @scroll="onScroll">
      <div class="cm-accounts-list">
        <div
          v-for="(item, index) in filteredAccounts"
          :key="item.accountId"
          class="cm-account-row"
          :class="{ 'is-active': accountStore.currentAccountId === item.accountId }"
          @click="changeAccount(item)"
        >
          <a-tooltip :title="item.allReceive ? $t('allReceiveTip') : $t('singleReceiveTip')" placement="right">
            <button
              type="button"
              class="row-mode-btn"
              :class="{ 'is-all': item.allReceive }"
              @click.stop="setAllReceive(item)"
            >
              <Layers v-if="item.allReceive" :size="14" />
              <Mail v-else :size="14" />
            </button>
          </a-tooltip>

          <div class="row-main">
            <div class="row-email cm-mono" :title="item.email">{{ item.email }}</div>
            <div v-if="item.allReceive" class="row-badge">{{ $t('allMailboxesBadge') }}</div>
          </div>

          <div class="row-ops" @click.stop>
            <a-tooltip :title="$t('copy')">
              <button type="button" class="row-op-btn" @click.stop="copyAccount(item.email)">
                <Copy :size="13" />
              </button>
            </a-tooltip>
            <a-dropdown v-if="!showNullSetting(item)" :trigger="['click']" placement="bottomRight">
              <button type="button" class="row-op-btn">
                <MoreHorizontal :size="13" />
              </button>
              <template #overlay>
                <a-menu>
                  <a-menu-item v-if="hasPerm('email:send')" @click="openSetName(item)">
                    {{ $t('rename') }}
                  </a-menu-item>
                  <a-menu-item v-if="item.accountId !== userStore.user.account.accountId" @click="setAsTop(item, index)">
                    {{ $t('pin') }}
                  </a-menu-item>
                  <a-menu-item
                    v-if="item.accountId !== userStore.user.account.accountId && hasPerm('account:delete')"
                    danger
                    @click="remove(item)"
                  >
                    {{ $t('delete') }}
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </div>
        </div>

        <div v-if="loading" class="cm-accounts-loading">
          <a-spin size="small" />
        </div>

        <div class="cm-accounts-empty" v-if="noLoading && filteredAccounts.length === 0">
          {{ filterText ? $t('noMatchedMailbox') : $t('noMessagesFound') }}
        </div>
      </div>
    </div>

    <!-- 新建邮箱弹窗 -->
    <a-modal
      v-model:open="showAdd"
      :title="$t('addAccount')"
      :confirm-loading="addLoading"
      :ok-text="$t('add')"
      :cancel-text="$t('cancel')"
      width="420px"
      @ok="submit"
    >
      <div class="add-modal-body">
        <a-input-group compact class="email-compact-group">
          <a-input
            ref="addRef"
            v-model:value="addForm.email"
            :placeholder="$t('emailAccount')"
            style="flex: 1"
            @pressEnter="submit"
          />
          <a-select v-model:value="addForm.suffix" style="min-width: 126px">
            <a-select-option v-for="item in domainList" :key="item" :value="item">
              <span class="cm-mono">{{ item }}</span>
            </a-select-option>
          </a-select>
        </a-input-group>

        <div class="add-quick-bar">
          <a-button type="link" size="small" style="padding: 0" @click="generateRandomPrefix">
            <template #icon><Dices :size="13" /></template>
            {{ $t('randomPrefix') }}
          </a-button>
          <span class="preview-addr cm-mono" v-if="addForm.email">{{ addForm.email }}{{ addForm.suffix }}</span>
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
      </div>
    </a-modal>

    <!-- 改名弹窗 -->
    <a-modal
      v-model:open="setNameShow"
      :title="$t('changeUserName')"
      :confirm-loading="setNameLoading"
      :ok-text="$t('save')"
      :cancel-text="$t('cancel')"
      width="380px"
      @ok="setName"
    >
      <a-input v-model:value="accountName" :placeholder="$t('username')" @pressEnter="setName" />
    </a-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { RefreshCw, Plus, Search, Layers, Mail, Copy, MoreHorizontal, Dices } from "lucide-vue-next";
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
const accountName = ref('');
const addRef = ref(null);
const scrollEl = ref(null);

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

const queryParams = { size: 30 };

const canAddAccount = computed(() =>
  hasPerm('account:add') && settingStore.settings.addEmail === 0 && settingStore.settings.manyEmail === 0
);

const filteredAccounts = computed(() => {
  if (!filterText.value) return accounts;
  const kw = filterText.value.toLowerCase();
  return accounts.filter(item => item.email?.toLowerCase().includes(kw) || item.name?.toLowerCase().includes(kw));
});

if (hasPerm('account:query')) {
  getAccountList();
}

watch(() => accountStore.changeUserAccountName, () => {
  if (accounts[0]) accounts[0].name = accountStore.changeUserAccountName;
});

watch(() => settingStore.domainList, (list) => {
  if (!addForm.suffix && list.length > 0) addForm.suffix = list[0];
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

function onScroll(e) {
  const el = e.target;
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 180) {
    getAccountList();
  }
}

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
  } catch {
    botJsError.value = true;
  } finally {
    turnstileRecoveryAttempted = false;
  }
}

window.onTurnstileError = () => {
  if (verifyErrorCount >= 4) return;
  verifyErrorCount++;
  setTimeout(() => {
    nextTick(() => {
      if (!turnstileId) turnstileId = window.turnstile.render('.add-email-turnstile');
      else window.turnstile.reset(turnstileId);
    });
  }, 1500);
};

window.onTurnstileSuccess = (token) => {
  verifyToken = token;
};

function setName() {
  if (setNameLoading.value) return;
  const name = accountName.value;
  if (name === account.name) {
    setNameShow.value = false;
    return;
  }
  if (!name) {
    message.error(t('emptyUserNameMsg'));
    return;
  }
  setNameLoading.value = true;
  accountSetName(account.accountId, name).then(() => {
    account.name = name;
    setNameShow.value = false;
    if (account.accountId === userStore.user.account.accountId) {
      userStore.user.name = name;
    }
    message.success(t('saveSuccessMsg'));
  }).finally(() => {
    setNameLoading.value = false;
  });
}

function openSetName(accountItem) {
  accountName.value = accountItem.name || '';
  account = accountItem;
  setNameShow.value = true;
}

function setAllReceive(item) {
  const prevAll = accounts.find(acc => acc.allReceive === AccountAllReceiveEnum.ENABLED);
  if (prevAll && prevAll.accountId !== item.accountId) prevAll.allReceive = AccountAllReceiveEnum.DISABLED;
  item.allReceive = item.allReceive === AccountAllReceiveEnum.DISABLED
    ? AccountAllReceiveEnum.ENABLED
    : AccountAllReceiveEnum.DISABLED;
  accountSetAllReceive(item.accountId).catch(() => {
    item.allReceive = item.allReceive === AccountAllReceiveEnum.DISABLED
      ? AccountAllReceiveEnum.ENABLED
      : AccountAllReceiveEnum.DISABLED;
    if (prevAll) prevAll.allReceive = AccountAllReceiveEnum.ENABLED;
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
  Modal.confirm({
    title: t('delConfirm', { msg: item.email }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okButtonProps: { danger: true },
    onOk: () => accountDelete(item.accountId).then(() => {
      const idx = accounts.findIndex(acc => acc.accountId === item.accountId);
      if (idx > -1) accounts.splice(idx, 1);
      if (accountStore.currentAccountId === item.accountId && accounts[0]) {
        changeAccount(accounts[0]);
      }
      if (accounts.length < queryParams.size) getAccountList();
      message.success(t('delSuccessMsg'));
    })
  });
}

function refresh() {
  if (loading.value) return;
  loading.value = false;
  followLoading.value = false;
  noLoading.value = false;
  if (scrollEl.value) scrollEl.value.scrollTop = 0;
  accounts.splice(0, accounts.length);
  getAccountList();
}

function changeAccount(item) {
  accountStore.currentAccountId = item.accountId;
  accountStore.currentAccount = item;
  if (!['email', 'send', 'content'].includes(route.meta.name)) {
    router.push({ name: 'email' });
  }
  if (window.innerWidth < 1025) uiStore.asideShow = false;
}

function add() {
  addForm.suffix = addForm.suffix || settingStore.domainList[0] || '';
  showAdd.value = true;
  nextTick(() => addRef.value?.focus());
}

function setAsTop(item) {
  accountSetAsTop(item.accountId).then(() => {
    message.success(t('setSuccess'));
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
    message.success(t('copySuccessMsg'));
  } catch {
    message.error(t('copyFailMsg'));
  }
}

function getAccountList() {
  if (loading.value || followLoading.value || noLoading.value) return;
  if (accounts.length === 0) loading.value = true;
  else followLoading.value = true;

  const start = Date.now();
  const accountId = accounts.length > 0 ? accounts.at(-1).accountId : 0;
  const lastSort = accounts.length > 0 ? accounts.at(-1).sort : null;

  accountList(accountId, queryParams.size, lastSort).then(async list => {
    const duration = Date.now() - start;
    if (duration < 180) await sleep(180 - duration);
    if (list.length < queryParams.size) noLoading.value = true;
    if (accounts.length === 0 && list[0]) accountStore.currentAccount = list[0];
    accounts.push(...list);
  }).finally(() => {
    loading.value = false;
    followLoading.value = false;
  });
}

function submit() {
  if (addLoading.value) return;
  if (!addForm.email) return message.error(t('emptyEmailMsg'));
  if (addForm.email.length < settingStore.settings.minEmailPrefix) {
    return message.error(t('minEmailPrefix', { msg: settingStore.settings.minEmailPrefix }));
  }
  const fullEmail = addForm.email + addForm.suffix;
  if (!isEmail(fullEmail)) return message.error(t('notEmailMsg'));

  if (!verifyToken && (settingStore.settings.addEmailVerify === 0 || (settingStore.settings.addEmailVerify === 2 && settingStore.settings.addVerifyOpen))) {
    if (turnstileRecoveryAttempted) return;
    if (!verifyShow.value) {
      verifyShow.value = true;
      nextTick(() => {
        if (!turnstileId) {
          try {
            turnstileId = window.turnstile.render('.add-email-turnstile');
          } catch {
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
      message.error(t('botVerifyMsg'));
    }
    return;
  }

  addLoading.value = true;
  accountAdd(fullEmail, verifyToken).then(newAccount => {
    addForm.email = '';
    accounts.push(newAccount);
    verifyToken = '';
    settingStore.settings.addVerifyOpen = newAccount.addVerifyOpen;
    navigator.clipboard?.writeText(newAccount.email).catch(() => {});
    message.success(`${t('addSuccessMsg')} · ${newAccount.email}`);
    verifyShow.value = false;
    showAdd.value = false;
    userStore.refreshUserInfo();
  }).catch(res => {
    if (res?.code === 400) {
      verifyToken = '';
      if (turnstileId) window.turnstile.reset(turnstileId);
      else nextTick(() => { turnstileId = window.turnstile.render('.add-email-turnstile'); });
      verifyShow.value = true;
    }
  }).finally(() => {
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
  padding: 0 10px 6px 14px;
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

.acc-icon-btn {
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
  }
}

.is-spin {
  animation: acc-spin 0.8s linear infinite;
}

@keyframes acc-spin {
  to {
    transform: rotate(360deg);
  }
}

.cm-accounts-filter {
  padding: 0 10px 8px;
}

.cm-accounts-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.cm-accounts-list {
  padding: 0 8px 10px;
}

.cm-account-row {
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
    .row-ops { opacity: 1; }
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
  border: 0;
  background: transparent;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--cm-text-muted);
  cursor: pointer;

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
  border: 0;
  background: transparent;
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

.cm-accounts-loading,
.cm-accounts-empty {
  padding: 16px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--cm-text-muted);
}

.add-modal-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 6px;
}

.email-compact-group {
  display: flex !important;
  width: 100%;
}

.add-quick-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.preview-addr {
  font-size: 12px;
  color: var(--cm-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.add-email-turnstile {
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
