<template>
  <aside class="cm-sidebar">
    <!-- 顶部品牌 + Fastmail 风格工作区切换器 -->
    <div class="cm-sidebar-top">
      <el-dropdown trigger="click" placement="bottom-start" popper-class="cm-workspace-popper" @command="switchWorkspace">
        <button type="button" class="cm-workspace-btn">
          <img class="brand-logo" :src="logoUrl" alt="" />
          <div class="brand-meta">
            <span class="brand-name">{{ settingStore.settings.title || 'FousMail' }}</span>
            <span class="brand-mode">
              {{ currentWorkspaceLabel }}
            </span>
          </div>
          <Icon icon="lucide:chevrons-up-down" width="14" height="14" class="brand-chevron" />
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="mail">
              <div class="ws-item" :class="{ 'is-current': activeWorkspace === 'mail' }">
                <Icon icon="lucide:inbox" width="15" height="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceMail') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceMailDesc') }}</div>
                </div>
                <Icon v-if="activeWorkspace === 'mail'" icon="lucide:check" width="14" height="14" class="ws-check" />
              </div>
            </el-dropdown-item>
            <el-dropdown-item v-if="hasAdminAccess" command="admin">
              <div class="ws-item" :class="{ 'is-current': activeWorkspace === 'admin' }">
                <Icon icon="lucide:sliders-horizontal" width="15" height="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceAdmin') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceAdminDesc') }}</div>
                </div>
                <Icon v-if="activeWorkspace === 'admin'" icon="lucide:check" width="14" height="14" class="ws-check" />
              </div>
            </el-dropdown-item>
            <el-dropdown-item divided command="guide">
              <div class="ws-item" :class="{ 'is-current': activeWorkspace === 'guide' }">
                <Icon icon="lucide:book-open" width="15" height="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceGuide') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceGuideDesc') }}</div>
                </div>
                <Icon v-if="activeWorkspace === 'guide'" icon="lucide:check" width="14" height="14" class="ws-check" />
              </div>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <!-- 模式一：邮箱工作区 -->
    <template v-if="activeWorkspace === 'mail'">
      <div class="cm-compose-wrap" v-perm="'email:send'">
        <button type="button" class="cm-compose-btn" @click="openCompose">
          <Icon icon="lucide:pen-line" width="15" height="15" />
          <span>{{ $t('compose') }}</span>
        </button>
      </div>

      <nav class="cm-nav-group">
        <button
          type="button"
          class="cm-nav-item"
          :class="{ 'is-active': isNavActive('email', 'inbox') }"
          @click="go('email')"
        >
          <Icon icon="lucide:inbox" width="16" height="16" class="nav-icon" />
          <span class="nav-label">{{ $t('inbox') }}</span>
          <span v-if="uiStore.asideCount.email > 0" class="nav-badge cm-tabular">{{ uiStore.asideCount.email }}</span>
        </button>

        <button
          type="button"
          class="cm-nav-item"
          :class="{ 'is-active': isNavActive('star', 'starred') }"
          @click="go('star')"
        >
          <Icon icon="lucide:star" width="16" height="16" class="nav-icon" />
          <span class="nav-label">{{ $t('starred') }}</span>
        </button>

        <button
          v-perm="'email:send'"
          type="button"
          class="cm-nav-item"
          :class="{ 'is-active': isNavActive('send', 'sent') }"
          @click="go('send')"
        >
          <Icon icon="lucide:send" width="16" height="16" class="nav-icon" />
          <span class="nav-label">{{ $t('sent') }}</span>
        </button>

        <button
          v-perm="'email:send'"
          type="button"
          class="cm-nav-item"
          :class="{ 'is-active': route.meta.name === 'draft' }"
          @click="go('draft')"
        >
          <Icon icon="lucide:file-edit" width="16" height="16" class="nav-icon" />
          <span class="nav-label">{{ $t('drafts') }}</span>
        </button>
      </nav>

      <!-- 内嵌多邮箱账号区（仅在有 account:query 权限且开启多邮箱时展示） -->
      <AccountPanel v-if="showAccountSection" />
      <div v-else class="cm-flex-spacer" />
    </template>

    <!-- 模式二：管理控制台 -->
    <template v-else-if="activeWorkspace === 'admin'">
      <div class="cm-back-mail-wrap">
        <button type="button" class="cm-back-mail-btn" @click="switchWorkspace('mail')">
          <Icon icon="lucide:arrow-left" width="14" height="14" />
          <span>{{ $t('backToMailbox') }}</span>
        </button>
      </div>

      <el-scrollbar class="cm-admin-scroll">
        <div class="cm-nav-section-label">{{ $t('adminOverviewGroup') }}</div>
        <nav class="cm-nav-group">
          <button
            v-perm="'analysis:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': route.meta.name === 'analysis' }"
            @click="go('analysis')"
          >
            <Icon icon="lucide:bar-chart-3" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('analytics') }}</span>
          </button>

          <button
            v-perm="'all-email:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': isNavActive('all-email', 'all-mail') }"
            @click="go('all-email')"
          >
            <Icon icon="lucide:mails" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('allMail') }}</span>
          </button>
        </nav>

        <div class="cm-nav-section-label">{{ $t('adminAccessGroup') }}</div>
        <nav class="cm-nav-group">
          <button
            v-perm="'user:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': route.meta.name === 'user' }"
            @click="go('user')"
          >
            <Icon icon="lucide:users" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('allUsers') }}</span>
          </button>

          <button
            v-perm="'role:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': route.meta.name === 'role' }"
            @click="go('role')"
          >
            <Icon icon="lucide:shield-check" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('permissions') }}</span>
          </button>

          <button
            v-perm="'reg-key:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': route.meta.name === 'reg-key' }"
            @click="go('reg-key')"
          >
            <Icon icon="lucide:key-round" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('inviteCode') }}</span>
          </button>
        </nav>

        <div class="cm-nav-section-label">{{ $t('adminPlatformGroup') }}</div>
        <nav class="cm-nav-group">
          <button
            v-perm="'setting:query'"
            type="button"
            class="cm-nav-item"
            :class="{ 'is-active': route.meta.name === 'sys-setting' }"
            @click="go('sys-setting')"
          >
            <Icon icon="lucide:settings" width="16" height="16" class="nav-icon" />
            <span class="nav-label">{{ $t('SystemSettings') }}</span>
          </button>
        </nav>
      </el-scrollbar>
    </template>

    <!-- 模式三：使用指南 -->
    <template v-else>
      <div class="cm-back-mail-wrap">
        <button type="button" class="cm-back-mail-btn" @click="switchWorkspace('mail')">
          <Icon icon="lucide:arrow-left" width="14" height="14" />
          <span>{{ $t('backToMailbox') }}</span>
        </button>
      </div>
      <div class="cm-flex-spacer" />
    </template>

    <!-- 底部常驻实用栏：管理入口(快捷) / 指南 / 个人设置 / 暗亮切换 -->
    <div class="cm-sidebar-footer">
      <div class="footer-links">
        <button
          v-if="hasAdminAccess && activeWorkspace !== 'admin'"
          type="button"
          class="footer-btn"
          @click="switchWorkspace('admin')"
        >
          <Icon icon="lucide:sliders-horizontal" width="15" height="15" />
          <span>{{ $t('workspaceAdmin') }}</span>
        </button>

        <button
          type="button"
          class="footer-btn"
          :class="{ 'is-active': route.meta.name === 'guide' }"
          @click="go('guide')"
        >
          <Icon icon="lucide:book-open" width="15" height="15" />
          <span>{{ $t('guideNav') }}</span>
        </button>

        <button
          type="button"
          class="footer-btn"
          :class="{ 'is-active': route.meta.name === 'setting' }"
          @click="go('setting')"
        >
          <Icon icon="lucide:user-cog" width="15" height="15" />
          <span>{{ $t('settings') }}</span>
        </button>
      </div>

      <div class="footer-status-bar">
        <div class="ws-indicator" :title="wsTooltip">
          <span class="ws-dot" :class="wsDotClass" />
          <span class="ws-text">{{ wsLabel }}</span>
        </div>
        <el-tooltip :content="uiStore.dark ? $t('lightTheme') : $t('darkTheme')" placement="top">
          <button type="button" class="theme-toggle-btn" @click="uiStore.toggleDark()">
            <Icon :icon="uiStore.dark ? 'lucide:sun' : 'lucide:moon'" width="14" height="14" />
          </button>
        </el-tooltip>
      </div>
    </div>
  </aside>
</template>

<script setup>
import router from "@/router/index.js";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Icon } from "@iconify/vue";
import { useSettingStore } from "@/store/setting.js";
import { useUiStore } from "@/store/ui.js";
import { hasPerm } from "@/perm/perm.js";
import { isAutoRefreshEnabled } from "@/websocket/client.js";
import { useI18n } from "vue-i18n";
import AccountPanel from "@/layout/account/index.vue";

const { t } = useI18n();
const settingStore = useSettingStore();
const uiStore = useUiStore();
const route = useRoute();

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`;

const ADMIN_ROUTES = ['analysis', 'user', 'all-email', 'role', 'reg-key', 'sys-setting'];

const hasAdminAccess = computed(() =>
  ['all-email:query', 'user:query', 'role:query', 'setting:query', 'analysis:query', 'reg-key:query'].some(k => hasPerm(k))
);

const activeWorkspace = computed(() => {
  if (route.meta.name === 'guide') return 'guide';
  if (ADMIN_ROUTES.includes(route.meta.name) || (route.meta.name === 'content' && route.params.mailbox === 'all-mail')) {
    return 'admin';
  }
  return 'mail';
});

const currentWorkspaceLabel = computed(() => {
  if (activeWorkspace.value === 'admin') return t('workspaceAdmin');
  if (activeWorkspace.value === 'guide') return t('workspaceGuide');
  return t('workspaceMail');
});

const showAccountSection = computed(() => {
  return hasPerm('account:query') && settingStore.settings.manyEmail === 0;
});

const autoRefreshOn = computed(() => isAutoRefreshEnabled(settingStore.settings.autoRefresh));

const wsDotClass = computed(() => {
  if (!autoRefreshOn.value) return 'is-off';
  return uiStore.wsConnected ? 'is-online' : 'is-connecting';
});

const wsLabel = computed(() => {
  if (!autoRefreshOn.value) return t('realtimeOff');
  return uiStore.wsConnected ? t('realtimeOn') : t('realtimeConnecting');
});

const wsTooltip = computed(() => {
  if (!autoRefreshOn.value) return t('realtimeOffTip');
  return uiStore.wsConnected ? t('realtimeOnTip') : t('realtimeConnectingTip');
});

function isNavActive(routeName, mailboxParam) {
  if (route.meta.name === routeName) return true;
  if (route.meta.name === 'content' && mailboxParam && route.params.mailbox === mailboxParam) return true;
  return false;
}

function go(name) {
  router.push({ name });
}

function openCompose() {
  uiStore.writerRef?.open();
}

function switchWorkspace(target) {
  if (target === 'mail') {
    router.push({ name: 'email' });
    return;
  }
  if (target === 'guide') {
    router.push({ name: 'guide' });
    return;
  }
  if (target === 'admin') {
    const firstAdminRoute = [
      { perm: 'analysis:query', name: 'analysis' },
      { perm: 'setting:query', name: 'sys-setting' },
      { perm: 'all-email:query', name: 'all-email' },
      { perm: 'user:query', name: 'user' },
      { perm: 'role:query', name: 'role' },
      { perm: 'reg-key:query', name: 'reg-key' }
    ].find(item => hasPerm(item.perm));
    if (firstAdminRoute) {
      router.push({ name: firstAdminRoute.name });
    }
  }
}
</script>

<style lang="scss" scoped>
.cm-sidebar {
  width: var(--cm-sidebar-w);
  height: 100%;
  background: var(--cm-bg-sidebar);
  border-right: 1px solid var(--cm-border);
  display: flex;
  flex-direction: column;
  user-select: none;
  overflow: hidden;
}

.cm-sidebar-top {
  padding: 10px 10px 8px;
  flex-shrink: 0;

  :deep(.el-dropdown) {
    width: 100%;
  }
}

.cm-workspace-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: var(--cm-radius-md);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
  }
}

.brand-logo {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.brand-name {
  font-size: 14px;
  font-weight: 650;
  color: var(--cm-text-primary);
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-mode {
  font-size: 11px;
  color: var(--cm-text-muted);
  line-height: 1.3;
  margin-top: 1px;
}

.brand-chevron {
  color: var(--cm-text-muted);
  flex-shrink: 0;
}

.cm-compose-wrap {
  padding: 2px 10px 10px;
  flex-shrink: 0;
}

.cm-compose-btn {
  width: 100%;
  height: 36px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-accent);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: var(--cm-shadow-xs);
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-accent-hover);
  }

  &:active {
    background: var(--cm-accent-active);
  }
}

.cm-back-mail-wrap {
  padding: 2px 10px 10px;
  flex-shrink: 0;
}

.cm-back-mail-btn {
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  color: var(--cm-text-primary);
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), border-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    border-color: var(--cm-border-strong);
  }
}

.cm-nav-section-label {
  padding: 10px 16px 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--cm-text-muted);
}

.cm-nav-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 8px;
  flex-shrink: 0;
}

.cm-nav-item {
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: var(--cm-text-secondary);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &.is-active {
    background: var(--cm-bg-active);
    color: var(--cm-text-primary);
    font-weight: 600;

    .nav-icon {
      color: var(--cm-accent);
    }
  }

  .nav-icon {
    flex-shrink: 0;
    color: var(--cm-text-muted);
  }

  .nav-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nav-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 0 6px;
    height: 18px;
    line-height: 18px;
    border-radius: 999px;
    background: var(--cm-stamp-soft);
    color: var(--cm-stamp);
  }
}

.cm-admin-scroll {
  flex: 1;
  min-height: 0;
}

.cm-guide-side-tip {
  padding: 8px 14px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--cm-text-secondary);
}

.cm-flex-spacer {
  flex: 1;
}

.cm-sidebar-footer {
  flex-shrink: 0;
  border-top: 1px solid var(--cm-border);
  padding: 8px 8px 6px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.footer-links {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.footer-btn {
  width: 100%;
  height: 31px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  color: var(--cm-text-secondary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &.is-active {
    background: var(--cm-bg-active);
    color: var(--cm-text-primary);
    font-weight: 600;
  }
}

.footer-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 10px 2px;
}

.ws-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--cm-text-muted);
}

.ws-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;

  &.is-online {
    background: var(--cm-success);
  }

  &.is-connecting {
    background: var(--cm-warning);
  }

  &.is-off {
    background: var(--cm-border-strong);
  }
}

.theme-toggle-btn {
  width: 26px;
  height: 26px;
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
}
</style>

<style lang="scss">
.cm-workspace-popper {
  min-width: 236px;

  .ws-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 3px 2px;
    min-width: 210px;
    color: var(--cm-text-secondary);

    &.is-current {
      color: var(--cm-text-primary);
    }
  }

  .ws-item-text {
    flex: 1;
    min-width: 0;
  }

  .ws-item-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--cm-text-primary);
    line-height: 1.3;
  }

  .ws-item-desc {
    font-size: 11.5px;
    color: var(--cm-text-muted);
    line-height: 1.3;
    margin-top: 1px;
  }

  .ws-check {
    color: var(--cm-accent);
    flex-shrink: 0;
  }
}
</style>
