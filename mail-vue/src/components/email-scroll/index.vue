<template>
  <div class="cm-mail-workspace" :class="{ 'is-split': isSplitActive, 'is-expanded': isSplitActive && uiStore.readingExpanded }">
    <!-- 左/中：邮件列表面板 -->
    <section class="cm-list-pane" v-show="!(isSplitActive && uiStore.readingExpanded)">
      <div class="cm-list-toolbar">
        <div class="toolbar-left">
          <a-checkbox
            :checked="checkAll"
            :indeterminate="isIndeterminate"
            :disabled="!emailList.length || loading"
            @change="(e) => handleCheckAllChange(e.target.checked)"
          />

          <a-tooltip :title="$t('refresh')" placement="bottom">
            <button type="button" class="list-tool-btn" @click="refresh" :disabled="loading">
              <RefreshCw :size="15" :class="{ 'is-spin': loading }" />
            </button>
          </a-tooltip>

          <slot name="first" />

          <template v-if="checkedEmailCount > 0">
            <div class="toolbar-divider" />
            <span class="selected-count cm-tabular">{{ checkedEmailCount }}</span>
            <a-tooltip v-if="showUnread" :title="$t('markAsRead')" placement="bottom">
              <button v-perm="'email:delete'" type="button" class="list-tool-btn" @click="handleRead">
                <MailOpen :size="15" />
              </button>
            </a-tooltip>
            <a-tooltip :title="$t('delete')" placement="bottom">
              <button v-perm="deletePerm" type="button" class="list-tool-btn list-tool-btn--danger" @click="handleDelete">
                <Trash2 :size="15" />
              </button>
            </a-tooltip>
          </template>
        </div>

        <div class="toolbar-right">
          <span class="email-total cm-tabular" v-if="total">{{ $t('emailCount', { total }) }}</span>
        </div>
      </div>

      <div ref="scroll" class="cm-list-scroll">
        <UseVirtualList
          ref="scrollbarRef"
          v-if="!loading && emailList.length > 0"
          :list="list"
          :options="{ itemHeight, overscan: 14 }"
          class="virtual"
          style="height: 100%"
          :key="keyCount"
          @scroll="onScroll"
        >
          <template #default="{ data: item }">
            <div
              v-if="!item.expand"
              :key="item.emailId || item.draftId"
              class="cm-email-row"
              :class="[
                props.type,
                {
                  'is-unread': item.unread === EmailUnreadEnum.UNREAD && showUnread,
                  'is-selected': isSplitActive && selectedEmailId === item.emailId,
                  'is-checked': item.checked,
                  'is-right-checked': item.rightChecked,
                  'is-compact': !isSplitActive && !isNarrowList,
                  'is-density-compact': uiStore.density === 'compact',
                },
              ]"
              @click="jumpDetails(item)"
              @contextmenu="handleContextmenu($event, item)"
            >
              <!-- 未读左侧指示条 -->
              <span class="unread-bar" v-if="item.unread === EmailUnreadEnum.UNREAD && showUnread" />

              <!-- 复选与星标列 -->
              <div class="row-check-col" @click.stop>
                <a-checkbox
                  v-model:checked="item.checked"
                  :disabled="!item.checked && isSelectMax"
                />
                <button
                  v-if="showStar"
                  type="button"
                  class="row-star-btn"
                  :class="{ 'is-starred': item.isStar }"
                  @click.stop="starChange(item, $event)"
                >
                  <Star :size="14" :fill="item.isStar ? 'currentColor' : 'none'" />
                </button>
              </div>

              <!-- 邮件核心信息列 -->
              <div class="row-body">
                <div class="row-line-1">
                  <div class="row-sender-wrap">
                    <span v-if="showStatus && item.statusIcon" class="status-icon-wrap">
                      <a-tooltip :title="item.statusIcon.content">
                        <component :is="item.statusIcon.component" :size="14" :style="{ color: item.statusIcon.color }" />
                      </a-tooltip>
                    </span>
                    <span v-if="showStatus && item.isDel && item.status !== 6" class="status-icon-wrap">
                      <a-tooltip :title="item.isDelContent">
                        <Trash2 :size="14" style="color: var(--cm-danger)" />
                      </a-tooltip>
                    </span>
                    <span class="row-sender">
                      <slot name="name" :email="item">
                        <span v-html="item.nameHtml" />
                      </slot>
                    </span>
                  </div>
                  <span class="row-time cm-tabular">{{ item.formatCreateTime }}</span>
                </div>

                <div class="row-line-2">
                  <span class="row-subject">
                    <slot name="subject" :email="item">
                      <span v-html="item.subjectHtml" />
                    </slot>
                  </span>
                  <span class="row-snippet" v-html="item.listHtml" />
                </div>

                <div class="row-line-3" v-if="item.code || showUserInfo">
                  <button
                    v-if="item.code"
                    type="button"
                    class="cm-code-chip cm-mono"
                    :title="$t('copyCode')"
                    @click.stop="copyCode(item.code, $event)"
                  >
                    <KeyRound :size="11" />
                    <span>{{ item.code }}</span>
                  </button>

                  <template v-if="showUserInfo">
                    <span class="meta-chip cm-mono" :title="item.userEmail">
                      <User :size="11" />
                      <span v-html="item.userEmailHtml" />
                    </span>
                    <span class="meta-chip cm-mono" :title="item.type === 0 ? item.toEmail : item.sendEmail">
                      <Mail :size="11" />
                      <span v-html="item.accountEmailHtml" />
                    </span>
                  </template>
                </div>
              </div>

              <!-- 桌面端悬停快捷操作 -->
              <div class="row-hover-actions" v-if="props.type !== 'draft'" @click.stop>
                <a-tooltip v-if="showStar" :title="item.isStar ? $t('unstar') : $t('star')" placement="top">
                  <button type="button" class="hover-btn" :class="{ 'is-starred': item.isStar }" @click="starChange(item, $event)">
                    <Star :size="14" :fill="item.isStar ? 'currentColor' : 'none'" />
                  </button>
                </a-tooltip>
                <a-tooltip v-if="showUnread && item.unread === EmailUnreadEnum.UNREAD" :title="$t('markAsRead')" placement="top">
                  <button type="button" class="hover-btn" @click="emailRead(item.emailId)">
                    <MailOpen :size="14" />
                  </button>
                </a-tooltip>
                <a-tooltip :title="$t('delete')" placement="top">
                  <button v-perm="deletePerm" type="button" class="hover-btn hover-btn--danger" @click="rightDelete(item.emailId)">
                    <Trash2 :size="14" />
                  </button>
                </a-tooltip>
              </div>
            </div>

            <div v-else-if="item.expand === 'loading'" class="list-footer-state">
              <Loader2 :size="15" class="is-spin" />
              <span>{{ $t('loading') }}</span>
            </div>

            <div v-else-if="item.expand === 'noMoreData'" class="list-footer-state">
              <span>{{ $t('noMoreData') }}</span>
            </div>
          </template>
        </UseVirtualList>

        <!-- 骨架屏 -->
        <div v-if="(firstLoad && showFirstLoading) || loading" class="cm-list-skeletons">
          <div v-for="i in (loading ? Math.min(skeletonRows || 8, 12) : 10)" :key="'sk-' + i" class="sk-row">
            <div class="sk-top">
              <span class="sk-bar sk-w-35" />
              <span class="sk-bar sk-w-12" />
            </div>
            <div class="sk-bar sk-w-75" />
            <div class="sk-bar sk-w-55 sk-light" />
          </div>
        </div>

        <!-- 空列表态 -->
        <div class="cm-list-empty" v-if="noLoading && emailList.length === 0 && !loading">
          <Inbox :size="32" class="empty-ic" />
          <div class="empty-desc">{{ $t('noMessagesFound') }}</div>
        </div>
      </div>
    </section>

    <!-- 右：分屏实时阅读面板 -->
    <section v-if="isSplitActive" class="cm-reader-pane">
      <EmailReader
        mode="pane"
        :email-data="selectedEmail"
        :del-type="readerDelType"
        :show-star="showStar"
        :show-reply="readerShowReply"
        :show-unread="showUnread"
        @deleted="onPaneDeleted"
      />
    </section>

    <!-- 右键上下文菜单 -->
    <Teleport to="body">
      <div
        v-if="contextMenu.open"
        ref="contextMenuRef"
        class="cm-context-menu"
        :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
        @click.stop
      >
        <button
          v-if="rightClickEmail.code"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => copyCode(rightClickEmail.code))"
        >
          <Copy :size="14" />
          <span>{{ t('copyCode') }} ({{ rightClickEmail.code }})</span>
        </button>
        <button
          v-if="['email'].includes(props.type)"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => emailRead(rightClickEmail.emailId))"
        >
          <MailOpen :size="14" />
          <span>{{ t('markAsRead') }}</span>
        </button>
        <button
          v-if="['email', 'star'].includes(props.type)"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => openReply(rightClickEmail))"
        >
          <Reply :size="14" />
          <span>{{ t('reply') }}</span>
        </button>
        <button
          v-if="['email', 'send', 'star'].includes(props.type)"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => openForward(rightClickEmail))"
        >
          <Forward :size="14" />
          <span>{{ t('forward') }}</span>
        </button>
        <button
          v-if="['email', 'send', 'star'].includes(props.type)"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => starChange(rightClickEmail))"
        >
          <Star :size="14" :fill="rightClickEmail.isStar ? 'currentColor' : 'none'" />
          <span>{{ rightClickEmail.isStar ? t('unstar') : t('star') }}</span>
        </button>
        <button
          v-if="props.type === 'all-email'"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => handleSearch('user', rightClickEmail.userEmail))"
        >
          <Search :size="14" />
          <span>{{ t('searchUser') }}</span>
        </button>
        <button
          v-if="props.type === 'all-email'"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => handleSearch('account', rightClickEmail.toEmail))"
        >
          <Search :size="14" />
          <span>{{ t('searchEmail') }}</span>
        </button>
        <button
          v-if="props.type === 'all-email'"
          type="button"
          class="ctx-item"
          @click="runContextAction(() => handleSearch('name', rightClickEmail.name))"
        >
          <Search :size="14" />
          <span>{{ t('searchSender') }}</span>
        </button>
        <div class="ctx-divider" />
        <button
          type="button"
          class="ctx-item ctx-item--danger"
          @click="runContextAction(() => rightDelete(rightClickEmail.emailId))"
        >
          <Trash2 :size="14" />
          <span>{{ t('delete') }}</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import EmailReader from '@/components/email-reader/index.vue'
import { computed, nextTick, onActivated, onDeactivated, reactive, ref, watch, onMounted, onUnmounted } from 'vue'
import { message, Modal } from 'ant-design-vue'
import {
  RefreshCw,
  MailOpen,
  Trash2,
  Star,
  KeyRound,
  User,
  Mail,
  Loader2,
  Inbox,
  Copy,
  Reply,
  Forward,
  Search,
  MailCheck,
  Send,
  CheckCheck,
  MailX,
  AlertTriangle,
  Clock,
  Lock,
  HelpCircle,
  Eye,
  MousePointerClick,
  ShieldBan,
} from 'lucide-vue-next'
import { useEmailStore } from '@/store/email.js'
import { useUiStore } from '@/store/ui.js'
import { sleep } from '@/utils/time-utils.js'
import { fromNow } from '@/utils/day.js'
import { useI18n } from 'vue-i18n'
import { EmailUnreadEnum, EmailStatusEnum, parseEmailDeliveryMeta } from '@/enums/email-enum.js'
import { UseVirtualList } from '@vueuse/components'
import { useScroll } from '@vueuse/core'
import { animatePanelIn, animatePop } from '@/utils/motion.js'

const props = defineProps({
  getEmailList: Function,
  emailDelete: Function,
  emailRead: Function,
  starAdd: Function,
  starCancel: Function,
  cancelSuccess: Function,
  starSuccess: Function,
  actionLeft: { type: String, default: '0' },
  timeSort: { type: Number, default: 0 },
  showStatus: { type: Boolean, default: false },
  showAccountIcon: { type: Boolean, default: true },
  showUserInfo: { type: Boolean, default: false },
  showStar: { type: Boolean, default: true },
  allowStar: { type: Boolean, default: true },
  type: { type: String, default: 'email' },
  showFirstLoading: { type: Boolean, default: true },
  showUnread: { type: Boolean, default: false },
  highlightText: { type: String, default: '' },
})

const emit = defineEmits(['jump', 'refresh-before', 'refresh-success', 'delete-draft', 'right-search'])

const { t } = useI18n()
const uiStore = useUiStore()
const emailStore = useEmailStore()

const loading = ref(false)
const followLoading = ref(false)
const noLoading = ref(false)
const emailList = reactive([])
const expandList = reactive([])
const total = ref(0)
const checkAll = ref(false)
const isIndeterminate = ref(false)
const scroll = ref(null)
const firstLoad = ref(true)
let scrollTop = 0
const latestEmail = ref(null)
const scrollbarRef = ref(null)
let reqLock = false
const viewportWidth = ref(window.innerWidth)
let skeletonRows = 8
const keyCount = ref(0)
const rightClickEmail = ref({})
const contextMenuRef = ref(null)
const contextMenu = reactive({ open: false, x: 0, y: 0 })
const MAX_SELECT_COUNT = 95
const checkedEmailCount = ref(0)
const isSelectMax = computed(() => checkedEmailCount.value >= MAX_SELECT_COUNT)
const selectedEmailId = ref(null)
const isComponentActive = ref(true)
let timer = null

const queryParam = reactive({ size: 50 })

const isSplitActive = computed(() =>
  props.type !== 'draft' && uiStore.splitView && viewportWidth.value >= 1025
)

const isNarrowList = computed(() => viewportWidth.value < 900)
const deletePerm = computed(() => (props.type === 'all-email' ? 'all-email:delete' : 'email:delete'))
const readerDelType = computed(() => (props.type === 'all-email' ? 'physics' : 'logic'))
const readerShowReply = computed(() => ['email', 'send', 'star'].includes(props.type))

const selectedEmail = computed(() => {
  if (!selectedEmailId.value) return null
  const found = emailList.find((e) => e.emailId === selectedEmailId.value)
  if (!found) return null
  return emailStore.toContentEmail(found)
})

defineExpose({
  refreshList,
  deleteEmail,
  addItem,
  handleList,
  emailList,
  firstLoad,
  latestEmail,
  noLoading,
  total,
})

function handleResize() {
  viewportWidth.value = window.innerWidth
  closeContextMenu()
}

function closeContextMenu() {
  if (!contextMenu.open) return
  contextMenu.open = false
  if (rightClickEmail.value?.rightChecked) {
    rightClickEmail.value.rightChecked = false
  }
}

function runContextAction(fn) {
  closeContextMenu()
  fn?.()
}

function isEditableTarget(target) {
  if (!target) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function handleShortcuts(e) {
  if (e.key === 'Escape' && contextMenu.open) {
    closeContextMenu()
    return
  }
  if (!isComponentActive.value || props.type === 'draft') return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (isEditableTarget(e.target)) return
  if (document.querySelector('.ant-modal-wrap')) return
  const writeBox = document.querySelector('.write-box')
  if (writeBox && writeBox.offsetParent !== null) return

  const key = e.key.toLowerCase()
  if (key === 'c') {
    e.preventDefault()
    uiStore.writerRef?.open()
    return
  }

  if (!emailList.length) return

  if (key === 'j' || e.key === 'ArrowDown') {
    e.preventDefault()
    moveSelection(1)
  } else if (key === 'k' || e.key === 'ArrowUp') {
    e.preventDefault()
    moveSelection(-1)
  } else if (selectedEmail.value) {
    if (key === 'r' && readerShowReply.value) {
      e.preventDefault()
      uiStore.writerRef?.openReply(selectedEmail.value)
    } else if (key === 'f' && readerShowReply.value) {
      e.preventDefault()
      uiStore.writerRef?.openForward(selectedEmail.value)
    } else if (key === 's' && props.showStar) {
      e.preventDefault()
      const target = emailList.find((item) => item.emailId === selectedEmailId.value)
      if (target) starChange(target)
    }
  }
}

function moveSelection(delta) {
  if (!isSplitActive.value) return
  const currentIdx = emailList.findIndex((item) => item.emailId === selectedEmailId.value)
  let nextIdx = currentIdx === -1 ? 0 : currentIdx + delta
  nextIdx = Math.max(0, Math.min(emailList.length - 1, nextIdx))
  const nextItem = emailList[nextIdx]
  if (nextItem) {
    selectForPane(nextItem)
  }
}

onActivated(() => {
  isComponentActive.value = true
  requestAnimationFrame(() => {
    const index = scrollTop / itemHeight.value
    scrollbarRef.value?.scrollTo(index)
  })
})

onDeactivated(() => {
  isComponentActive.value = false
  closeContextMenu()
})

onMounted(() => {
  isComponentActive.value = true
  window.addEventListener('resize', handleResize)
  window.addEventListener('wheel', closeContextMenu, { passive: true })
  window.addEventListener('click', closeContextMenu)
  window.addEventListener('keydown', handleShortcuts)
  timer = setInterval(() => {
    emailList.forEach((email) => {
      email.formatCreateTime = fromNow(email.createTime)
    })
  }, 60 * 1000)
})

onUnmounted(() => {
  isComponentActive.value = false
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('wheel', closeContextMenu)
  window.removeEventListener('click', closeContextMenu)
  window.removeEventListener('keydown', handleShortcuts)
  clearInterval(timer)
})

getEmailList()

function onScroll(e) {
  scrollTop = e.target.scrollTop
}

const { arrivedState } = useScroll(scrollbarRef, {
  offset: { bottom: 1400 },
})

const list = computed(() => [...emailList, ...expandList])

const itemHeight = computed(() => {
  const compact = uiStore.density === 'compact'
  if (props.type === 'all-email') {
    if (isSplitActive.value || isNarrowList.value) return compact ? 92 : 104
    return compact ? 66 : 74
  }
  if (isSplitActive.value || isNarrowList.value) {
    return compact ? 74 : 86
  }
  return compact ? 44 : 52
})

watch(itemHeight, () => {
  keyCount.value++
})

watch(
  () => emailList.filter((e) => e.unread === EmailUnreadEnum.UNREAD).length,
  (unreadCount) => {
    if (props.type === 'email') {
      uiStore.asideCount.email = unreadCount
    }
  }
)

watch(followLoading, (isFollowLoading) => {
  if (isFollowLoading) {
    if (!expandList.some((item) => item.expand === 'loading')) {
      expandList.push({ emailId: 0, expand: 'loading' })
    }
  } else {
    const idx = expandList.findIndex((item) => item.expand === 'loading')
    if (idx > -1) expandList.splice(idx, 1)
  }
})

watch(noLoading, (isNoLoading) => {
  if (isNoLoading) {
    if (!expandList.some((item) => item.expand === 'noMoreData')) {
      expandList.push({ emailId: 0, expand: 'noMoreData' })
    }
  } else {
    const idx = expandList.findIndex((item) => item.expand === 'noMoreData')
    if (idx > -1) expandList.splice(idx, 1)
  }
})

watch(() => arrivedState.bottom, (isBottom) => {
  if (isBottom && !loading.value) {
    loadData()
  }
})

watch(
  () => emailList.map((item) => item.checked),
  () => {
    if (emailList.length > 0) {
      updateCheckStatus()
    } else {
      checkedEmailCount.value = 0
      checkAll.value = false
      isIndeterminate.value = false
    }
  },
  { deep: true }
)

watch(() => emailStore.deleteIds, () => {
  if (emailStore.deleteIds) {
    deleteEmail(emailStore.deleteIds)
  }
})

watch(() => emailStore.cancelStarEmailId, () => {
  emailList.forEach((email) => {
    if (email.emailId === emailStore.cancelStarEmailId) email.isStar = 0
  })
})

watch(() => emailStore.addStarEmailId, () => {
  emailList.forEach((email) => {
    if (email.emailId === emailStore.addStarEmailId) email.isStar = 1
  })
})

function selectForPane(email) {
  selectedEmailId.value = email.emailId
  emailStore.contentData.email = emailStore.toContentEmail(email)
  emailStore.contentData.delType = readerDelType.value
  emailStore.contentData.showStar = props.showStar
  emailStore.contentData.showReply = readerShowReply.value
  emailStore.contentData.showUnread = props.showUnread
}

function onPaneDeleted(deletedId) {
  const idx = emailList.findIndex((item) => item.emailId === deletedId)
  if (idx !== -1 && emailList.length > 1) {
    const next = emailList[idx + 1] || emailList[idx - 1]
    if (next) {
      selectForPane(next)
      return
    }
  }
  selectedEmailId.value = null
}

function openReply(email) {
  const fullEmail = emailStore.detailMap[email.emailId] || email
  uiStore.writerRef?.openReply(fullEmail)
}

function openForward(email) {
  const fullEmail = emailStore.detailMap[email.emailId] || email
  uiStore.writerRef?.openForward(fullEmail)
}

function handleContextmenu(event, email) {
  if (props.type === 'draft') return
  event.preventDefault()
  if (rightClickEmail.value?.rightChecked) {
    rightClickEmail.value.rightChecked = false
  }
  rightClickEmail.value = email
  rightClickEmail.value.rightChecked = true

  const menuW = 200
  const menuH = 260
  const x = Math.min(event.clientX, window.innerWidth - menuW - 8)
  const y = Math.min(event.clientY, window.innerHeight - menuH - 8)
  contextMenu.x = Math.max(8, x)
  contextMenu.y = Math.max(8, y)
  contextMenu.open = true
  nextTick(() => {
    animatePanelIn(contextMenuRef.value, { y: -4, scale: 0.96, duration: 0.14 })
  })
}

function getSkeletonRows() {
  if (emailList.length > 12) return (skeletonRows = 12)
  if (emailList.length === 0) return (skeletonRows = 6)
  skeletonRows = emailList.length
}

function starChange(email, e) {
  if (e?.currentTarget) {
    animatePop(e.currentTarget.querySelector('svg') || e.currentTarget)
  }
  if (!email.isStar) {
    if (!props.allowStar) return
    email.isStar = 1
    props
      .starAdd(email.emailId)
      .then(() => {
        email.isStar = 1
        props.starSuccess?.(email)
      })
      .catch(() => {
        email.isStar = 0
      })
  } else {
    email.isStar = 0
    props
      .starCancel(email.emailId)
      .then(() => {
        email.isStar = 0
        props.cancelSuccess?.(email)
      })
      .catch(() => {
        email.isStar = 1
      })
  }
}

const handleRead = () => {
  const emailIds = getSelectedMailsIds()
  if (!emailIds.length) return
  props.emailRead?.(emailIds)
  localRead(emailIds)
}

function emailRead(emailId) {
  props.emailRead?.([emailId])
  localRead([emailId])
}

function localRead(emailIds) {
  emailIds.forEach((emailId) => {
    const idx = emailList.findIndex((email) => email.emailId === emailId)
    if (idx > -1) {
      emailList[idx].unread = EmailUnreadEnum.READ
      emailList[idx].checked = false
    }
  })
}

function rightDelete(emailId) {
  const doDelete = () =>
    props.emailDelete([emailId]).then(() => {
      message.success(t('delSuccessMsg'))
      if (selectedEmailId.value === emailId) {
        onPaneDeleted(emailId)
      }
      emailStore.deleteIds = [emailId]
    })

  if (props.type === 'all-email') {
    Modal.confirm({
      title: t('delOneEmailConfirm'),
      okText: t('confirm'),
      cancelText: t('cancel'),
      okType: 'danger',
      onOk: doDelete,
    })
    return
  }
  doDelete()
}

function handleSearch(type, value) {
  emit('right-search', type, value)
}

async function copyCode(code, e) {
  try {
    await navigator.clipboard.writeText(code)
    if (e?.currentTarget) animatePop(e.currentTarget, { scale: 1.08 })
    message.success(`${t('copySuccessMsg')} · ${code}`)
  } catch {
    message.error(t('copyFailMsg'))
  }
}

function handleDelete() {
  Modal.confirm({
    title: t('delEmailsConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      if (props.type === 'draft') {
        emit('delete-draft', getSelectedDraftsIds())
        return
      }
      const emailIds = getSelectedMailsIds()
      return props.emailDelete(emailIds).then(() => {
        message.success(t('delSuccessMsg'))
        if (emailIds.includes(selectedEmailId.value)) {
          selectedEmailId.value = null
        }
        emailStore.deleteIds = emailIds
      })
    },
  })
}

function deleteEmail(emailIds) {
  const idSet = new Set(Array.isArray(emailIds) ? emailIds : [emailIds])
  for (let i = emailList.length - 1; i >= 0; i--) {
    if (idSet.has(emailList[i].emailId)) {
      emailList.splice(i, 1)
    }
  }
  if (selectedEmailId.value && idSet.has(selectedEmailId.value)) {
    selectedEmailId.value = emailList[0]?.emailId || null
  }
  if (emailList.length < queryParam.size && !noLoading.value) {
    getEmailList()
  }
}

function addItem(email) {
  const existIndex = emailList.findIndex((item) => item.emailId === email.emailId)
  if (existIndex > -1) return false

  email.formatCreateTime = fromNow(email.formatCreateTime || email.createTime)

  if (props.timeSort) {
    if (noLoading.value) {
      handleList([email])
      emailList.push(email)
    }
    if (email.emailId > latestEmail.value?.emailId) {
      latestEmail.value = email
    }
    total.value++
    return true
  }

  const index = emailList.findIndex((item) => item.emailId < email.emailId)
  if (index !== -1) {
    handleList([email])
    emailList.splice(index, 0, email)
  } else if (noLoading.value) {
    handleList([email])
    emailList.push(email)
  }

  if (email.emailId > latestEmail.value?.emailId) {
    latestEmail.value = email
  }
  total.value++
  return true
}

function handleCheckAllChange(val) {
  if (val) {
    let count = 0
    emailList.forEach((item) => {
      item.checked = count < MAX_SELECT_COUNT
      if (item.checked) count++
    })
  } else {
    emailList.forEach((item) => (item.checked = false))
  }
  isIndeterminate.value = false
}

function getSelectedMailsIds() {
  return emailList.filter((item) => item.checked).map((item) => item.emailId)
}

function getSelectedDraftsIds() {
  return emailList.filter((item) => item.checked).map((item) => item.draftId)
}

function updateCheckStatus() {
  const checkedCount = emailList.filter((item) => item.checked).length
  checkedEmailCount.value = checkedCount
  const atMax = checkedCount >= MAX_SELECT_COUNT
  checkAll.value = emailList.length > 0 && (checkedCount === emailList.length || atMax)
  isIndeterminate.value = checkedCount > 0 && !checkAll.value
}

function toggleRowChecked(email) {
  if (!email.checked && isSelectMax.value) return
  email.checked = !email.checked
}

function jumpDetails(email) {
  if (contextMenu.open) {
    closeContextMenu()
    return
  }
  const sel = window.getSelection()
  if (sel?.toString().trim()) return

  if (checkedEmailCount.value > 0) {
    toggleRowChecked(email)
    return
  }
  if (isSplitActive.value) {
    selectForPane(email)
    return
  }
  emit('jump', email)
}

function getEmailList(refresh = false) {
  if (reqLock) return Promise.resolve(false)
  let emailId = emailList.length > 0 ? emailList.at(-1).emailId : 0
  reqLock = true

  if (!refresh) {
    if (loading.value || noLoading.value) {
      reqLock = false
      return Promise.resolve(false)
    }
  } else {
    getSkeletonRows()
    emailId = 0
    loading.value = true
    scrollTop = 0
  }

  if (emailList.length === 0) {
    loading.value = true
  } else {
    followLoading.value = !refresh
  }

  const start = Date.now()
  return props
    .getEmailList(emailId, queryParam.size)
    .then(async (data) => {
      const duration = Date.now() - start
      if (duration < 220 && !emailId) {
        await sleep(220 - duration)
      }
      firstLoad.value = false

      const listData = (data.list || []).map((item) => ({
        ...item,
        checked: false,
      }))

      if (refresh) {
        emailList.length = 0
        selectedEmailId.value = null
      }

      latestEmail.value = data.latestEmail
      handleList(listData)
      emailList.push(...listData)

      if (refresh) {
        scrollbarRef.value?.setScrollTop?.(0)
      }

      noLoading.value = listData.length < queryParam.size
      followLoading.value = listData.length >= queryParam.size
      total.value = data.total ?? emailList.length
      return true
    })
    .finally(() => {
      loading.value = false
      reqLock = false
    })
}

function handleList(items) {
  const statusIconMap = {
    [EmailStatusEnum.RECEIVE]: { component: MailCheck, color: 'var(--cm-success)', content: t('received') },
    [EmailStatusEnum.SENT]: { component: Send, color: 'var(--cm-success)', content: t('sent') },
    [EmailStatusEnum.DELIVERED]: { component: CheckCheck, color: 'var(--cm-success)', content: t('delivered') },
    [EmailStatusEnum.BOUNCED]: { component: MailX, color: 'var(--cm-danger)', content: t('bounced') },
    [EmailStatusEnum.FAILED]: { component: MailX, color: 'var(--cm-danger)', content: t('sendFailedStatus') },
    [EmailStatusEnum.SUPPRESSED]: { component: ShieldBan, color: 'var(--cm-danger)', content: t('suppressed') },
    [EmailStatusEnum.COMPLAINED]: { component: AlertTriangle, color: 'var(--cm-warning)', content: t('complained') },
    [EmailStatusEnum.DELAYED]: { component: Clock, color: 'var(--cm-warning)', content: t('delayed') },
    [EmailStatusEnum.SAVING]: { component: Lock, color: 'var(--cm-text-muted)', content: t('saving') },
    [EmailStatusEnum.NOONE]: { component: HelpCircle, color: 'var(--cm-warning)', content: t('noRecipient') },
    [EmailStatusEnum.OPENED]: { component: Eye, color: 'var(--cm-accent)', content: t('emailOpened') },
    [EmailStatusEnum.CLICKED]: { component: MousePointerClick, color: 'var(--cm-accent)', content: t('emailClicked') },
  }
  items.forEach((email) => {
    email.formatCreateTime = fromNow(email.createTime)
    if (email.isDel) {
      email.isDelContent = t('selectDeleted')
    }
    const baseIcon = statusIconMap[email.status]
    if (baseIcon) {
      const { tracking } = parseEmailDeliveryMeta(email.message)
      let content = baseIcon.content
      if (tracking) {
        const parts = []
        if (tracking.openCount > 0) parts.push(t('openedCountShort', { count: tracking.openCount }))
        if (tracking.clickCount > 0) parts.push(t('clickedCountShort', { count: tracking.clickCount }))
        if (parts.length) {
          content = `${baseIcon.content} · ${parts.join(' / ')}`
        }
      }
      email.statusIcon = { ...baseIcon, content }
    } else {
      email.statusIcon = null
    }
    applyHighlight(email)
  })
}

function applyHighlight(email) {
  email.nameHtml = renderHighlight(email.name)
  email.subjectHtml = renderHighlight(email.subject)
  email.listHtml = renderHighlight(email.listText || email.text)
  email.userEmailHtml = renderHighlight(email.userEmail)
  email.accountEmailHtml = renderHighlight(email.type === 0 ? email.toEmail : email.sendEmail)
}

watch(() => props.highlightText, () => {
  emailList.forEach(applyHighlight)
})

function refresh() {
  emit('refresh-before')
  checkAll.value = false
  isIndeterminate.value = false
  getEmailList(true)
    .then((ok) => {
      if (ok) emit('refresh-success')
    })
    .catch(() => {})
}

function refreshList() {
  checkAll.value = false
  isIndeterminate.value = false
  getEmailList(true)
}

function loadData() {
  getEmailList()
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderHighlight(value) {
  const text = value == null ? '' : String(value)
  if (!text) return '\u200B'
  const keyword = props.highlightText?.trim()
  if (!keyword) return escapeHtml(text)
  const pattern = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
  let html = ''
  let lastIndex = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    html += escapeHtml(text.slice(lastIndex, index))
    html += `<mark class="search-hit">${escapeHtml(match[0])}</mark>`
    lastIndex = index + match[0].length
  }
  html += escapeHtml(text.slice(lastIndex))
  return html
}
</script>

<style lang="scss" scoped>
:deep(.search-hit) {
  background-color: var(--search-hit-background);
  color: inherit;
  padding: 0 2px;
  border-radius: 2px;
}

.cm-mail-workspace {
  display: flex;
  height: 100%;
  width: 100%;
  overflow: hidden;
  background: var(--cm-bg-list);
}

.cm-list-pane {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--cm-bg-list);
  overflow: hidden;

  .cm-mail-workspace.is-split & {
    flex: 0 0 var(--cm-list-w);
    width: var(--cm-list-w);
    border-right: 1px solid var(--cm-border);
  }
}

.cm-reader-pane {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: var(--cm-bg-surface);
}

.cm-list-toolbar {
  height: 44px;
  padding: 0 12px 0 14px;
  border-bottom: 1px solid var(--cm-border);
  background: var(--cm-bg-list);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;

  .toolbar-left,
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .toolbar-divider {
    width: 1px;
    height: 16px;
    background: var(--cm-border);
    margin: 0 2px;
  }

  .selected-count {
    font-size: 12px;
    font-weight: 600;
    color: var(--cm-accent);
    padding: 0 4px;
  }

  .email-total {
    font-size: 12px;
    color: var(--cm-text-muted);
  }
}

.list-tool-btn {
  width: 28px;
  height: 28px;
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

  &--danger:hover {
    background: var(--cm-danger-soft);
    color: var(--cm-danger);
  }
}

.is-spin {
  animation: cm-list-spin 0.8s linear infinite;
}

@keyframes cm-list-spin {
  to {
    transform: rotate(360deg);
  }
}

.cm-list-scroll {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.cm-email-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--cm-border-subtle);
  cursor: pointer;
  background: var(--cm-bg-list);
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);

    .row-hover-actions {
      opacity: 1;
      pointer-events: auto;
    }
  }

  &.is-selected {
    background: var(--cm-bg-active);
    box-shadow: inset 2px 0 0 var(--cm-accent);
  }

  &.is-checked {
    background: var(--cm-accent-soft);
  }

  &.is-right-checked {
    background: var(--cm-stamp-soft);
  }

  &.is-density-compact {
    padding-top: 7px;
    padding-bottom: 7px;
  }

  &.is-compact {
    align-items: center;
    padding: 8px 16px;

    .row-check-col {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      padding-top: 0;
    }

    .row-body {
      display: grid;
      grid-template-columns: 185px minmax(0, 1fr) auto;
      align-items: center;
      gap: 14px;
    }

    .row-line-1 {
      display: contents;
    }

    .row-sender-wrap {
      order: 1;
    }

    .row-line-2 {
      order: 2;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      margin-top: 0;
      min-width: 0;

      .row-subject {
        flex-shrink: 0;
        max-width: 55%;
      }

      .row-snippet {
        flex: 1;
        min-width: 0;
      }
    }

    .row-time {
      order: 3;
    }

    .row-line-3 {
      grid-column: 2 / 4;
      margin-top: 2px;
    }
  }
}

.unread-bar {
  position: absolute;
  left: 0;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--cm-stamp);
}

.row-check-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding-top: 1px;
  flex-shrink: 0;
}

.row-star-btn {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-muted);
  cursor: pointer;

  &:hover {
    color: var(--cm-stamp);
    background: var(--cm-stamp-soft);
  }

  &.is-starred {
    color: var(--cm-stamp);
  }
}

.row-body {
  flex: 1;
  min-width: 0;
}

.row-line-1 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.row-sender-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.status-icon-wrap {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.row-sender {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--cm-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  .cm-email-row.is-unread & {
    font-weight: 700;
  }
}

.row-time {
  font-size: 11.5px;
  color: var(--cm-text-muted);
  white-space: nowrap;
  flex-shrink: 0;

  .cm-email-row.is-unread & {
    color: var(--cm-accent);
    font-weight: 600;
  }
}

.row-line-2 {
  margin-top: 3px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.row-subject {
  font-size: 13px;
  font-weight: 500;
  color: var(--cm-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  .cm-email-row.is-unread & {
    font-weight: 650;
  }
}

.row-snippet {
  font-size: 12px;
  color: var(--cm-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-line-3 {
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.cm-code-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 21px;
  padding: 0 7px;
  border-radius: 4px;
  background: var(--cm-stamp-soft);
  border: 1px solid var(--cm-stamp-border);
  color: var(--cm-stamp);
  font-size: 11.5px;
  font-weight: 650;
  line-height: 1;
  letter-spacing: 0.04em;
  cursor: pointer;

  &:hover {
    background: var(--cm-stamp);
    color: #ffffff;
  }
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  line-height: 1;
  color: var(--cm-text-secondary);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  padding: 0 6px;
  height: 20px;
  border-radius: 4px;
  max-width: 170px;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.row-hover-actions {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-elevated);
  border: 1px solid var(--cm-border);
  box-shadow: var(--cm-shadow-sm);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--cm-duration) var(--cm-ease);

  @media (hover: none) {
    display: none;
  }
}

.hover-btn {
  width: 26px;
  height: 26px;
  border-radius: var(--cm-radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &.is-starred {
    color: var(--cm-stamp);
  }

  &--danger:hover {
    background: var(--cm-danger-soft);
    color: var(--cm-danger);
  }
}

.list-footer-state {
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: var(--cm-text-muted);
}

.cm-list-skeletons {
  padding: 8px 14px;

  .sk-row {
    padding: 12px 0;
    border-bottom: 1px solid var(--cm-border-subtle);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .sk-top {
    display: flex;
    justify-content: space-between;
  }

  .sk-bar {
    height: 11px;
    border-radius: 4px;
    background: var(--cm-bg-hover);
  }

  .sk-light {
    opacity: 0.65;
  }

  .sk-w-35 { width: 35%; }
  .sk-w-12 { width: 12%; }
  .sk-w-75 { width: 75%; }
  .sk-w-55 { width: 55%; }
}

.cm-list-empty {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--cm-text-muted);

  .empty-ic {
    opacity: 0.55;
  }

  .empty-desc {
    font-size: 13px;
  }
}
</style>

<style lang="scss">
.cm-context-menu {
  position: fixed;
  z-index: 2000;
  min-width: 176px;
  padding: 5px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-elevated);
  border: 1px solid var(--cm-border-strong);
  box-shadow: var(--cm-shadow-lg);
  display: flex;
  flex-direction: column;
  gap: 2px;

  .ctx-item {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border-radius: var(--cm-radius-xs);
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    line-height: 1;
    color: var(--cm-text-primary);
    cursor: pointer;
    text-align: left;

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

  .ctx-divider {
    height: 1px;
    background: var(--cm-border-subtle);
    margin: 3px 4px;
  }
}
</style>
