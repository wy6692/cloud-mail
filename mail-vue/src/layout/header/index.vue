<template>
  <header class="cm-header">
    <div class="cm-header-left">
      <button type="button" class="cm-nav-toggle" @click="changeAside" :aria-label="$t('toggleSidebar')">
        <Icon icon="lucide:panel-left" width="18" height="18" />
      </button>
      <div class="cm-header-title">
        <span class="title-text">{{ $t(route.meta.title) }}</span>
        <span
          v-if="showCurrentMailboxBadge"
          class="mailbox-pill cm-mono"
          :title="accountStore.currentAccount.email"
          @click="copyEmail(accountStore.currentAccount.email)"
        >
          {{ accountStore.currentAccount.allReceive ? $t('allMailboxesBadge') : accountStore.currentAccount.email }}
        </span>
      </div>
    </div>

    <div class="cm-header-center">
      <email-search
        v-if="showInboxSearch"
        :store="emailStore"
        :search-options="inboxSearchOptions"
        @search="returnToList('email')"
        @reset="returnToList('email')"
      />
      <email-search
        v-else-if="showSentSearch"
        :store="sendStore"
        :search-options="sentSearchOptions"
        @search="returnToList('send')"
        @reset="returnToList('send')"
      />
      <all-email-search
        v-else-if="showAllMailSearch"
        @search="returnToList('all-email')"
        @reset="returnToList('all-email')"
      />
    </div>

    <div class="cm-header-right">
      <!-- 桌面端分屏/单栏切换按钮（仅邮件列表类视图可见） -->
      <el-tooltip
        v-if="isMailboxListRoute"
        :content="uiStore.splitView ? $t('switchSingleView') : $t('switchSplitView')"
        placement="bottom"
      >
        <button
          type="button"
          class="cm-tool-btn cm-desktop-only"
          :class="{ 'is-active': uiStore.splitView }"
          @click="toggleSplitView"
        >
          <Icon :icon="uiStore.splitView ? 'lucide:columns-2' : 'lucide:rows-3'" width="16" height="16" />
        </button>
      </el-tooltip>

      <!-- 移动端快捷写信按钮 -->
      <button
        v-perm="'email:send'"
        type="button"
        class="cm-tool-btn cm-mobile-only"
        :aria-label="$t('compose')"
        @click="openSend"
      >
        <Icon icon="lucide:pen-line" width="17" height="17" />
      </button>

      <!-- 用户头像卡片下拉 -->
      <el-dropdown
        ref="userDropdownRef"
        trigger="click"
        :teleported="false"
        popper-class="detail-dropdown"
        @visible-change="userCardVisible = $event"
      >
        <button type="button" class="cm-avatar-trigger">
          <span class="avatar-badge">{{ formatName(userStore.user.email) }}</span>
          <Icon icon="lucide:chevron-down" width="13" height="13" class="avatar-caret" />
        </button>
        <template #dropdown>
          <div class="user-card">
            <div class="user-card-head">
              <div class="details-avatar">{{ formatName(userStore.user.email) }}</div>
              <div class="user-card-meta">
                <div class="user-name">{{ userStore.user.name || userStore.user.email }}</div>
                <button type="button" class="detail-email cm-mono" @click="copyEmail(userStore.user.email)">
                  <span>{{ userStore.user.email }}</span>
                  <Icon icon="lucide:copy" width="11" height="11" />
                </button>
              </div>
            </div>

            <div class="user-card-role">
              <span class="role-chip">{{ userStore.user.role?.name }}</span>
            </div>

            <div class="quota-list">
              <div class="quota-row">
                <span class="quota-label">{{ $t('sendCount') }}</span>
                <span class="quota-val cm-tabular">
                  <template v-if="sendCount">{{ sendCount }} · </template>
                  {{ sendType }}
                </span>
              </div>
              <div class="quota-row">
                <span class="quota-label">{{ $t('accountCount') }}</span>
                <span class="quota-val cm-tabular">
                  <template v-if="settingStore.settings.manyEmail || settingStore.settings.addEmail">
                    {{ $t('disabled') }}
                  </template>
                  <template v-else-if="accountCount && hasPerm('account:add')">
                    {{ $t('totalUserAccount', { msg: accountCount }) }}
                  </template>
                  <template v-else-if="!accountCount && hasPerm('account:add')">
                    {{ $t('unlimited') }}
                  </template>
                  <template v-else>
                    {{ $t('unauthorized') }}
                  </template>
                </span>
              </div>
            </div>

            <div class="user-card-actions">
              <button type="button" class="card-action-btn" @click="goSettings">
                <Icon icon="lucide:settings" width="14" height="14" />
                <span>{{ $t('settings') }}</span>
              </button>
              <button type="button" class="card-action-btn card-action-btn--danger" :disabled="logoutLoading" @click="clickLogout">
                <Icon icon="lucide:log-out" width="14" height="14" />
                <span>{{ $t('logOut') }}</span>
              </button>
            </div>
          </div>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup>
import router from "@/router";
import { logout } from "@/request/login.js";
import { Icon } from "@iconify/vue";
import { useUiStore } from "@/store/ui.js";
import { useUserStore } from "@/store/user.js";
import { useAccountStore } from "@/store/account.js";
import { useRoute } from "vue-router";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useSettingStore } from "@/store/setting.js";
import { hasPerm } from "@/perm/perm.js";
import { useI18n } from "vue-i18n";
import emailSearch from '@/components/email-search/index.vue';
import allEmailSearch from '@/components/all-email-search/index.vue';
import { useEmailStore } from '@/store/email.js';
import { useSendStore } from '@/store/send.js';

const { t } = useI18n();
const route = useRoute();
const settingStore = useSettingStore();
const userStore = useUserStore();
const accountStore = useAccountStore();
const uiStore = useUiStore();
const emailStore = useEmailStore();
const sendStore = useSendStore();

const logoutLoading = ref(false);
const userDropdownRef = ref(null);
const userCardVisible = ref(false);
const outsidePointerEvents = ['mousedown', 'pointerup', 'mouseup', 'click', 'pointercancel'];
let blockOutsideClick = false;

const inboxSearchOptions = computed(() => [
  { label: t('subject'), type: 'subject' },
  { label: t('searchSummaryContent'), type: 'content' },
  { label: t('sender'), type: 'sender' },
  { label: t('searchSenderAddress'), type: 'senderAddress' },
]);

const sentSearchOptions = computed(() => [
  { label: t('subject'), type: 'subject' },
  { label: t('searchSummaryContent'), type: 'content' },
  { label: t('searchRecipientAddress'), type: 'recipientAddress' },
]);

const showInboxSearch = computed(() => route.meta.name === 'email' || isMailboxDetail('inbox'));
const showSentSearch = computed(() => route.meta.name === 'send' || isMailboxDetail('sent'));
const showAllMailSearch = computed(() => route.meta.name === 'all-email' || isMailboxDetail('all-mail'));

const isMailboxListRoute = computed(() =>
  ['email', 'star', 'send', 'all-email'].includes(route.meta.name)
);

const showCurrentMailboxBadge = computed(() =>
  ['email', 'send'].includes(route.meta.name) && Boolean(accountStore.currentAccount?.email)
);

function isMailboxDetail(mailbox) {
  return route.meta.name === 'content' && route.params.mailbox === mailbox;
}

function returnToList(listName) {
  if (route.meta.name !== 'content') return;
  router.push({ name: listName });
}

function toggleSplitView() {
  uiStore.splitView = !uiStore.splitView;
  uiStore.readingExpanded = false;
}

const accountCount = computed(() => userStore.user.role?.accountCount);

const sendType = computed(() => {
  if (settingStore.settings.send === 1) return t('disabled');
  if (!hasPerm('email:send')) return t('unauthorized');
  if (userStore.user.role?.sendType === 'ban') return t('sendBanned');
  if (userStore.user.role?.sendType === 'internal') return t('sendInternal');
  if (!userStore.user.role?.sendCount) return t('unlimited');
  if (userStore.user.role?.sendType === 'day') return t('daily');
  if (userStore.user.role?.sendType === 'count') return t('total');
  return '';
});

const sendCount = computed(() => {
  if (!hasPerm('email:send')) return null;
  if (['ban', 'internal'].includes(userStore.user.role?.sendType)) return null;
  if (!userStore.user.role?.sendCount) return null;
  if (settingStore.settings.send === 1) return null;
  return userStore.user.sendCount + '/' + userStore.user.role.sendCount;
});

async function copyEmail(email) {
  if (!email) return;
  try {
    await navigator.clipboard.writeText(email);
    ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
  } catch (err) {
    ElMessage({ message: t('copyFailMsg'), type: 'error', plain: true });
  }
}

function openSend() {
  uiStore.writerRef?.open();
}

function changeAside() {
  uiStore.asideShow = !uiStore.asideShow;
}

function goSettings() {
  userDropdownRef.value?.handleClose();
  router.push({ name: 'setting' });
}

function clickLogout() {
  logoutLoading.value = true;
  logout().then(() => {
    localStorage.removeItem("token");
    router.replace('/login');
  }).finally(() => {
    logoutLoading.value = false;
  });
}

function formatName(email) {
  return (email || '?')[0]?.toUpperCase() || '?';
}

function isInsideUserCard(target) {
  const element = target instanceof Element ? target : target?.parentElement;
  if (!(element instanceof Element)) return false;
  if (userDropdownRef.value?.$el?.contains(element)) return true;
  return !!element.closest('.detail-dropdown');
}

function handleUserCardPointerDown(event) {
  blockOutsideClick = userCardVisible.value && !isInsideUserCard(event.target);
  if (!blockOutsideClick) return;
  event.preventDefault();
  event.stopPropagation();
  userDropdownRef.value?.handleClose();
}

function handleUserCardPointerEvent(event) {
  if (!blockOutsideClick) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.type === 'pointerup' || event.type === 'pointercancel') {
    setTimeout(() => {
      blockOutsideClick = false;
    });
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleUserCardPointerDown, true);
  outsidePointerEvents.forEach(type => {
    document.addEventListener(type, handleUserCardPointerEvent, true);
  });
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleUserCardPointerDown, true);
  outsidePointerEvents.forEach(type => {
    document.removeEventListener(type, handleUserCardPointerEvent, true);
  });
});
</script>

<style>
.detail-dropdown {
  color: var(--cm-text-primary) !important;
}
</style>

<style lang="scss" scoped>
.cm-header {
  height: var(--cm-header-h);
  padding: 0 14px 0 10px;
  background: var(--cm-bg-surface);
  border-bottom: 1px solid var(--cm-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: relative;
  flex-shrink: 0;
}

.cm-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-shrink: 0;
}

.cm-nav-toggle {
  width: 32px;
  height: 32px;
  border-radius: var(--cm-radius-sm);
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
}

.cm-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  .title-text {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--cm-text-primary);
    white-space: nowrap;
  }

  .mailbox-pill {
    font-size: 12px;
    color: var(--cm-text-secondary);
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    padding: 1px 8px;
    border-radius: 999px;
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    transition: border-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

    &:hover {
      border-color: var(--cm-accent-border);
      color: var(--cm-accent);
    }

    @media (max-width: 900px) {
      display: none;
    }
  }
}

.cm-header-center {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;

  :deep(.email-search),
  :deep(.all-email-search) {
    position: static !important;
    transform: none !important;
    left: auto !important;
    max-width: 480px;
    width: 100%;
  }
}

.cm-header-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.cm-tool-btn {
  width: 32px;
  height: 32px;
  border-radius: var(--cm-radius-sm);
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

  &.is-active {
    background: var(--cm-accent-soft);
    color: var(--cm-accent);
  }
}

.cm-desktop-only {
  @media (max-width: 1024px) {
    display: none;
  }
}

.cm-mobile-only {
  display: none;
  @media (max-width: 767px) {
    display: inline-flex;
  }
}

.cm-avatar-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px 2px 2px;
  border-radius: var(--cm-radius-sm);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
  }

  .avatar-badge {
    width: 28px;
    height: 28px;
    border-radius: var(--cm-radius-sm);
    background: var(--cm-accent-soft);
    color: var(--cm-accent);
    border: 1px solid var(--cm-accent-border);
    font-size: 13px;
    font-weight: 650;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .avatar-caret {
    color: var(--cm-text-muted);
  }
}

.user-card {
  width: 268px;
  padding: 14px;
}

.user-card-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.details-avatar {
  width: 38px;
  height: 38px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-accent-soft);
  color: var(--cm-accent);
  border: 1px solid var(--cm-accent-border);
  font-size: 16px;
  font-weight: 650;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-card-meta {
  flex: 1;
  min-width: 0;

  .user-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--cm-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .detail-email {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    font-size: 12px;
    color: var(--cm-text-secondary);
    cursor: pointer;
    margin-top: 2px;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover {
      color: var(--cm-accent);
    }
  }
}

.user-card-role {
  margin-top: 10px;
  .role-chip {
    display: inline-block;
    font-size: 11.5px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-bg-subtle);
    color: var(--cm-text-secondary);
    border: 1px solid var(--cm-border);
  }
}

.quota-list {
  margin-top: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--cm-border);
  border-bottom: 1px solid var(--cm-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.quota-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;

  .quota-label {
    color: var(--cm-text-muted);
  }

  .quota-val {
    color: var(--cm-text-primary);
    font-weight: 500;
  }
}

.user-card-actions {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.card-action-btn {
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border-radius: var(--cm-radius-xs);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--cm-text-primary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
  }

  &--danger {
    color: var(--cm-danger);
    &:hover {
      background: var(--cm-danger-soft);
    }
  }
}
</style>
