<template>
  <header class="cm-header">
    <div class="cm-header-left">
      <button
        type="button"
        class="hdr-icon-btn"
        :aria-label="$t('toggleSidebar')"
        @click="changeAside($event)"
      >
        <PanelLeft :size="17" />
      </button>
      <span class="title-text">{{ $t(route.meta.title) }}</span>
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
      <a-tooltip
        v-if="isMailboxListRoute"
        :title="uiStore.splitView ? $t('switchSingleView') : $t('switchSplitView')"
        placement="bottom"
      >
        <button
          type="button"
          class="hdr-icon-btn cm-desktop-only"
          :class="{ 'is-active': uiStore.splitView }"
          @click="toggleSplitView($event)"
        >
          <Columns2 v-if="uiStore.splitView" :size="16" />
          <Rows3 v-else :size="16" />
        </button>
      </a-tooltip>

      <button
        v-perm="'email:send'"
        type="button"
        class="hdr-icon-btn cm-mobile-only"
        :aria-label="$t('compose')"
        @click="openSend"
      >
        <PenLine :size="16" />
      </button>

      <a-popover
        v-model:open="userCardVisible"
        trigger="click"
        placement="bottomRight"
        :arrow="false"
        :overlay-inner-style="{ padding: '0', borderRadius: '12px', overflow: 'hidden' }"
      >
        <button
          type="button"
          class="cm-account-trigger"
          :class="{ 'is-open': userCardVisible }"
        >
          <span class="avatar-circle">{{ formatName(userStore.user.name || userStore.user.email) }}</span>
          <span class="trigger-name">{{ userStore.user.name || userStore.user.email?.split('@')[0] }}</span>
          <ChevronDown :size="13" class="avatar-caret" />
        </button>

        <template #content>
          <div ref="popoverRef" class="account-popover">
            <div class="pop-head pop-anim">
              <div class="pop-avatar">{{ formatName(userStore.user.name || userStore.user.email) }}</div>
              <div class="pop-identity">
                <div class="pop-name-row">
                  <span class="pop-name">{{ userStore.user.name || userStore.user.email }}</span>
                  <span v-if="userStore.user.role?.name" class="pop-role">{{ userStore.user.role.name }}</span>
                </div>
                <button
                  type="button"
                  class="pop-email cm-mono"
                  @click="copyEmail(userStore.user.email, $event)"
                >
                  <span class="pop-email-text">{{ userStore.user.email }}</span>
                  <Check v-if="copied" :size="12" class="ic-copied" />
                  <Copy v-else :size="12" class="ic-copy" />
                </button>
              </div>
            </div>

            <div class="quota-grid pop-anim">
              <div class="quota-tile">
                <span class="tile-label">{{ $t('sendCount') }}</span>
                <span class="tile-val cm-tabular">
                  <template v-if="sendCount">{{ sendCount }} · </template>
                  {{ sendType }}
                </span>
              </div>
              <div class="quota-tile">
                <span class="tile-label">{{ $t('accountCount') }}</span>
                <span class="tile-val cm-tabular">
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

            <div class="pop-menu pop-anim">
              <button type="button" class="pop-menu-item" @click="goPage('setting')">
                <Settings :size="14" />
                <span>{{ $t('settings') }}</span>
              </button>
              <button type="button" class="pop-menu-item" @click="goPage('guide')">
                <BookOpen :size="14" />
                <span>{{ $t('guideNav') }}</span>
              </button>
              <button type="button" class="pop-menu-item" @click="toggleTheme($event)">
                <Sun v-if="uiStore.dark" :size="14" />
                <Moon v-else :size="14" />
                <span>{{ uiStore.dark ? $t('lightTheme') : $t('darkTheme') }}</span>
              </button>
            </div>

            <div class="pop-footer pop-anim">
              <button
                type="button"
                class="pop-menu-item pop-menu-item--danger"
                :disabled="logoutLoading"
                @click="clickLogout"
              >
                <LogOut :size="14" />
                <span>{{ $t('logOut') }}</span>
              </button>
            </div>
          </div>
        </template>
      </a-popover>
    </div>
  </header>
</template>

<script setup>
import router from '@/router'
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  PanelLeft,
  Columns2,
  Rows3,
  PenLine,
  ChevronDown,
  Copy,
  Check,
  Settings,
  BookOpen,
  Sun,
  Moon,
  LogOut,
} from 'lucide-vue-next'
import { logout } from '@/request/login.js'
import { useUiStore } from '@/store/ui.js'
import { useUserStore } from '@/store/user.js'
import { useSettingStore } from '@/store/setting.js'
import { hasPerm } from '@/perm/perm.js'
import { useI18n } from 'vue-i18n'
import emailSearch from '@/components/email-search/index.vue'
import allEmailSearch from '@/components/all-email-search/index.vue'
import { useEmailStore } from '@/store/email.js'
import { useSendStore } from '@/store/send.js'
import { animatePop, animateStagger, animateTap } from '@/utils/motion.js'

const { t } = useI18n()
const route = useRoute()
const settingStore = useSettingStore()
const userStore = useUserStore()
const uiStore = useUiStore()
const emailStore = useEmailStore()
const sendStore = useSendStore()

const logoutLoading = ref(false)
const userCardVisible = ref(false)
const copied = ref(false)
const popoverRef = ref(null)
let copyTimer = null

watch(userCardVisible, async (open) => {
  if (!open) return
  await nextTick()
  const items = popoverRef.value?.querySelectorAll('.pop-anim')
  if (items?.length) {
    animateStagger(items, { y: 6, duration: 0.18, stagger: 0.03 })
  }
})

const inboxSearchOptions = computed(() => [
  { label: t('subject'), type: 'subject' },
  { label: t('searchSummaryContent'), type: 'content' },
  { label: t('sender'), type: 'sender' },
  { label: t('searchSenderAddress'), type: 'senderAddress' },
])

const sentSearchOptions = computed(() => [
  { label: t('subject'), type: 'subject' },
  { label: t('searchSummaryContent'), type: 'content' },
  { label: t('searchRecipientAddress'), type: 'recipientAddress' },
])

const showInboxSearch = computed(() => route.meta.name === 'email' || isMailboxDetail('inbox'))
const showSentSearch = computed(() => route.meta.name === 'send' || isMailboxDetail('sent'))
const showAllMailSearch = computed(() => route.meta.name === 'all-email' || isMailboxDetail('all-mail'))
const isMailboxListRoute = computed(() => ['email', 'star', 'send', 'all-email'].includes(route.meta.name))

function isMailboxDetail(mailbox) {
  return route.meta.name === 'content' && route.params.mailbox === mailbox
}

function returnToList(listName) {
  if (route.meta.name !== 'content') return
  router.push({ name: listName })
}

function toggleSplitView(e) {
  animateTap(e?.currentTarget)
  uiStore.splitView = !uiStore.splitView
  uiStore.readingExpanded = false
}

const accountCount = computed(() => userStore.user.role?.accountCount)

const sendType = computed(() => {
  if (settingStore.settings.send === 1) return t('disabled')
  if (!hasPerm('email:send')) return t('unauthorized')
  if (userStore.user.role?.sendType === 'ban') return t('sendBanned')
  if (userStore.user.role?.sendType === 'internal') return t('sendInternal')
  if (!userStore.user.role?.sendCount) return t('unlimited')
  if (userStore.user.role?.sendType === 'day') return t('daily')
  if (userStore.user.role?.sendType === 'count') return t('total')
  return ''
})

const sendCount = computed(() => {
  if (!hasPerm('email:send')) return null
  if (['ban', 'internal'].includes(userStore.user.role?.sendType)) return null
  if (!userStore.user.role?.sendCount) return null
  if (settingStore.settings.send === 1) return null
  return userStore.user.sendCount + '/' + userStore.user.role.sendCount
})

async function copyEmail(email, e) {
  if (!email) return
  try {
    await navigator.clipboard.writeText(email)
    copied.value = true
    animatePop(e?.currentTarget?.querySelector('svg'))
    message.success(t('copySuccessMsg'))
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    message.error(t('copyFailMsg'))
  }
}

function openSend() {
  uiStore.writerRef?.open()
}

function changeAside(e) {
  animateTap(e?.currentTarget)
  uiStore.asideShow = !uiStore.asideShow
}

function goPage(name) {
  userCardVisible.value = false
  router.push({ name })
}

function toggleTheme(e) {
  animatePop(e?.currentTarget?.querySelector('svg'))
  uiStore.toggleDark()
}

function clickLogout() {
  logoutLoading.value = true
  logout()
    .then(() => {
      localStorage.removeItem('token')
      userCardVisible.value = false
      router.replace('/login')
    })
    .finally(() => {
      logoutLoading.value = false
    })
}

function formatName(text) {
  return (text || '?').trim()[0]?.toUpperCase() || '?'
}
</script>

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
  flex-shrink: 0;
}

.cm-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  .title-text {
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1;
    color: var(--cm-text-primary);
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
}

.hdr-icon-btn {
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
    background: var(--cm-bg-active);
    color: var(--cm-text-primary);
  }
}

.cm-header-center {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.cm-header-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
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

.cm-account-trigger {
  height: 32px;
  padding: 3px 8px 3px 3px;
  border-radius: 999px;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), border-color var(--cm-duration) var(--cm-ease);

  &:hover,
  &.is-open {
    background: var(--cm-bg-subtle);
    border-color: var(--cm-border);
  }

  .avatar-circle {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--cm-ink);
    color: var(--cm-ink-contrast);
    font-size: 12px;
    font-weight: 650;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .trigger-name {
    font-size: 13px;
    font-weight: 500;
    line-height: 1;
    color: var(--cm-text-primary);
    max-width: 112px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    @media (max-width: 767px) {
      display: none;
    }
  }

  .avatar-caret {
    color: var(--cm-text-muted);
    transition: transform 0.2s var(--cm-ease);
  }

  &.is-open .avatar-caret {
    transform: rotate(180deg);
  }
}

.account-popover {
  width: 280px;
  background: var(--cm-bg-elevated);
}

.pop-head {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 14px 14px 12px;
}

.pop-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--cm-ink);
  color: var(--cm-ink-contrast);
  font-size: 15px;
  font-weight: 650;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pop-identity {
  flex: 1;
  min-width: 0;
}

.pop-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.pop-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--cm-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pop-role {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 500;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  color: var(--cm-text-secondary);
}

.pop-email {
  margin-top: 3px;
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--cm-text-muted);
  cursor: pointer;
  transition: color var(--cm-duration) var(--cm-ease);

  .pop-email-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ic-copy {
    flex-shrink: 0;
    opacity: 0.7;
  }

  .ic-copied {
    flex-shrink: 0;
    color: var(--cm-success);
  }

  &:hover {
    color: var(--cm-text-primary);
  }
}

.quota-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 0 14px 12px;
}

.quota-tile {
  padding: 8px 10px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-list);
  border: 1px solid var(--cm-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  .tile-label {
    font-size: 11px;
    color: var(--cm-text-muted);
  }

  .tile-val {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--cm-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.pop-menu {
  padding: 6px;
  border-top: 1px solid var(--cm-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.pop-footer {
  padding: 6px;
  border-top: 1px solid var(--cm-border-subtle);
}

.pop-menu-item {
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  line-height: 1;
  color: var(--cm-text-secondary);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &--danger:hover {
    background: var(--cm-danger-soft);
    color: var(--cm-danger);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>
