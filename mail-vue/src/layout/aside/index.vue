<template>
  <aside class="cm-sidebar">
    <!-- 顶部品牌 + 工作区切换 -->
    <div class="cm-sidebar-top">
      <a-dropdown :trigger="['click']" placement="bottomLeft">
        <button type="button" class="cm-workspace-btn">
          <img class="brand-logo" :src="logoUrl" alt="FousMail" />
          <div class="brand-meta">
            <span class="brand-name">{{ settingStore.settings.title || 'FousMail' }}</span>
            <span class="brand-mode">{{ currentWorkspaceLabel }}</span>
          </div>
          <ChevronsUpDown :size="14" class="brand-chevron" />
        </button>
        <template #overlay>
          <a-menu class="cm-ws-menu" @click="({ key }) => switchWorkspace(key)">
            <a-menu-item key="mail">
              <div class="ws-item">
                <Inbox :size="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceMail') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceMailDesc') }}</div>
                </div>
                <Check v-if="activeWorkspace === 'mail'" :size="14" class="ws-check" />
              </div>
            </a-menu-item>
            <a-menu-item v-if="hasAdminAccess" key="admin">
              <div class="ws-item">
                <SlidersHorizontal :size="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceAdmin') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceAdminDesc') }}</div>
                </div>
                <Check v-if="activeWorkspace === 'admin'" :size="14" class="ws-check" />
              </div>
            </a-menu-item>
            <a-menu-divider />
            <a-menu-item key="guide">
              <div class="ws-item">
                <BookOpen :size="15" />
                <div class="ws-item-text">
                  <div class="ws-item-title">{{ $t('workspaceGuide') }}</div>
                  <div class="ws-item-desc">{{ $t('workspaceGuideDesc') }}</div>
                </div>
                <Check v-if="activeWorkspace === 'guide'" :size="14" class="ws-check" />
              </div>
            </a-menu-item>
          </a-menu>
        </template>
      </a-dropdown>
    </div>

    <!-- 邮箱工作区 -->
    <template v-if="activeWorkspace === 'mail'">
      <div class="cm-compose-wrap" v-perm="'email:send'">
        <a-button type="primary" block class="cm-compose-btn" @click="openCompose">
          <template #icon><PenLine :size="15" /></template>
          {{ $t('compose') }}
        </a-button>
      </div>

      <nav class="cm-nav-group">
        <button type="button" class="cm-nav-item" :class="{ 'is-active': isNavActive('email', 'inbox') }" @click="go('email')">
          <Inbox :size="16" class="nav-icon" />
          <span class="nav-label">{{ $t('inbox') }}</span>
          <span v-if="uiStore.asideCount.email > 0" class="nav-badge cm-tabular">{{ uiStore.asideCount.email }}</span>
        </button>

        <button type="button" class="cm-nav-item" :class="{ 'is-active': isNavActive('star', 'starred') }" @click="go('star')">
          <Star :size="16" class="nav-icon" />
          <span class="nav-label">{{ $t('starred') }}</span>
        </button>

        <button v-perm="'email:send'" type="button" class="cm-nav-item" :class="{ 'is-active': isNavActive('send', 'sent') }" @click="go('send')">
          <Send :size="16" class="nav-icon" />
          <span class="nav-label">{{ $t('sent') }}</span>
        </button>

        <button v-perm="'email:send'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'draft' }" @click="go('draft')">
          <FileEdit :size="16" class="nav-icon" />
          <span class="nav-label">{{ $t('drafts') }}</span>
        </button>
      </nav>

      <AccountPanel v-if="showAccountSection" />
      <div v-else class="cm-flex-spacer" />
    </template>

    <!-- 管理控制台 -->
    <template v-else-if="activeWorkspace === 'admin'">
      <div class="cm-back-mail-wrap">
        <a-button block class="cm-back-mail-btn" @click="switchWorkspace('mail')">
          <template #icon><ArrowLeft :size="14" /></template>
          {{ $t('backToMailbox') }}
        </a-button>
      </div>

      <div class="cm-admin-scroll">
        <div class="cm-nav-section-label">{{ $t('adminOverviewGroup') }}</div>
        <nav class="cm-nav-group">
          <button v-perm="'analysis:query'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'analysis' }" @click="go('analysis')">
            <BarChart3 :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('analytics') }}</span>
          </button>
          <button v-perm="'all-email:query'" type="button" class="cm-nav-item" :class="{ 'is-active': isNavActive('all-email', 'all-mail') }" @click="go('all-email')">
            <Mails :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('allMail') }}</span>
          </button>
        </nav>

        <div class="cm-nav-section-label">{{ $t('adminAccessGroup') }}</div>
        <nav class="cm-nav-group">
          <button v-perm="'user:query'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'user' }" @click="go('user')">
            <Users :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('allUsers') }}</span>
          </button>
          <button v-perm="'role:query'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'role' }" @click="go('role')">
            <ShieldCheck :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('permissions') }}</span>
          </button>
          <button v-perm="'reg-key:query'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'reg-key' }" @click="go('reg-key')">
            <KeyRound :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('inviteCode') }}</span>
          </button>
        </nav>

        <div class="cm-nav-section-label">{{ $t('adminPlatformGroup') }}</div>
        <nav class="cm-nav-group">
          <button v-perm="'setting:query'" type="button" class="cm-nav-item" :class="{ 'is-active': route.meta.name === 'sys-setting' }" @click="go('sys-setting')">
            <Settings :size="16" class="nav-icon" />
            <span class="nav-label">{{ $t('SystemSettings') }}</span>
          </button>
        </nav>
      </div>
    </template>

    <!-- 使用指南 -->
    <template v-else>
      <div class="cm-back-mail-wrap">
        <a-button block class="cm-back-mail-btn" @click="switchWorkspace('mail')">
          <template #icon><ArrowLeft :size="14" /></template>
          {{ $t('backToMailbox') }}
        </a-button>
      </div>
      <nav class="cm-nav-group">
        <button type="button" class="cm-nav-item" @click="scrollToGuide('guide-alias')">
          <Layers :size="15" class="nav-icon" />
          <span class="nav-label">{{ $t('guideAliasTitle') }}</span>
        </button>
        <button type="button" class="cm-nav-item" @click="scrollToGuide('guide-shortcuts')">
          <Keyboard :size="15" class="nav-icon" />
          <span class="nav-label">{{ $t('guideShortcutTitle') }}</span>
        </button>
        <button v-if="hasAdminAccess" type="button" class="cm-nav-item" @click="scrollToGuide('guide-roles')">
          <ShieldCheck :size="15" class="nav-icon" />
          <span class="nav-label">{{ $t('guideRoleTitle') }}</span>
        </button>
        <button v-if="hasAdminAccess" type="button" class="cm-nav-item" @click="scrollToGuide('guide-cloudflare')">
          <CloudCog :size="15" class="nav-icon" />
          <span class="nav-label">{{ $t('guideCfTitle') }}</span>
        </button>
      </nav>
      <div class="cm-flex-spacer" />
    </template>

    <!-- 底部栏 -->
    <div class="cm-sidebar-footer">
      <div class="footer-links">
        <button v-if="hasAdminAccess && activeWorkspace !== 'admin'" type="button" class="footer-btn" @click="switchWorkspace('admin')">
          <SlidersHorizontal :size="15" />
          <span>{{ $t('workspaceAdmin') }}</span>
        </button>

        <button type="button" class="footer-btn" :class="{ 'is-active': route.meta.name === 'guide' }" @click="go('guide')">
          <BookOpen :size="15" />
          <span>{{ $t('guideNav') }}</span>
        </button>

        <div class="footer-bottom-row">
          <button type="button" class="footer-btn footer-btn--grow" :class="{ 'is-active': route.meta.name === 'setting' }" @click="go('setting')">
            <Settings :size="15" />
            <span>{{ $t('settings') }}</span>
          </button>

          <a-tooltip :title="uiStore.dark ? $t('lightTheme') : $t('darkTheme')" placement="top">
            <button type="button" class="theme-toggle-btn" @click="toggleDarkTheme($event)">
              <Sun v-if="uiStore.dark" :size="15" />
              <Moon v-else :size="15" />
            </button>
          </a-tooltip>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import router from "@/router/index.js";
import { computed } from "vue";
import { useRoute } from "vue-router";
import {
  ChevronsUpDown, Inbox, SlidersHorizontal, BookOpen, Check, PenLine,
  Star, Send, FileEdit, ArrowLeft, BarChart3, Mails, Users, ShieldCheck,
  KeyRound, Settings, Sun, Moon, Layers, Keyboard, CloudCog
} from "lucide-vue-next";
import { useSettingStore } from "@/store/setting.js";
import { useUiStore } from "@/store/ui.js";
import { hasPerm } from "@/perm/perm.js";
import { useI18n } from "vue-i18n";
import AccountPanel from "@/layout/account/index.vue";
import { animatePop } from "@/utils/motion.js";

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

const showAccountSection = computed(() =>
  hasPerm('account:query') && settingStore.settings.manyEmail === 0
);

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

function scrollToGuide(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function toggleDarkTheme(e) {
  animatePop(e?.currentTarget?.querySelector('svg'));
  uiStore.toggleDark();
}

function switchWorkspace(target) {
  if (target === 'mail') return router.push({ name: 'email' });
  if (target === 'guide') return router.push({ name: 'guide' });
  if (target === 'admin') {
    const first = [
      { perm: 'analysis:query', name: 'analysis' },
      { perm: 'setting:query', name: 'sys-setting' },
      { perm: 'all-email:query', name: 'all-email' },
      { perm: 'user:query', name: 'user' },
      { perm: 'role:query', name: 'role' },
      { perm: 'reg-key:query', name: 'reg-key' }
    ].find(item => hasPerm(item.perm));
    if (first) router.push({ name: first.name });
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
}

.cm-workspace-btn {
  width: 100%;
  border: 0;
  background: transparent;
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

.cm-compose-wrap,
.cm-back-mail-wrap {
  padding: 2px 10px 10px;
  flex-shrink: 0;
}

.cm-compose-btn,
.cm-back-mail-btn {
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  font-weight: 500;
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
  border: 0;
  background: transparent;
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
    line-height: 1.2;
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
  overflow-y: auto;
}

.cm-flex-spacer {
  flex: 1;
}

.cm-sidebar-footer {
  flex-shrink: 0;
  border-top: 1px solid var(--cm-border);
  padding: 8px;
}

.footer-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.footer-bottom-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.footer-btn {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  border-radius: var(--cm-radius-sm);
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  line-height: 1.2;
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

  &--grow {
    flex: 1;
  }
}

.theme-toggle-btn {
  width: 32px;
  height: 32px;
  border: 0;
  background: transparent;
  flex-shrink: 0;
  border-radius: var(--cm-radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }
}
</style>

<style lang="scss">
.cm-ws-menu {
  min-width: 240px;

  .ws-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 3px 2px;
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
  }

  .ws-check {
    color: var(--cm-accent);
  }
}
</style>
