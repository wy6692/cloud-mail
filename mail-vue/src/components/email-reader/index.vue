<template>
  <div class="cm-reader">
    <!-- 空状态（分屏模式下尚未选择邮件） -->
    <div v-if="!hasEmail" class="cm-reader-empty">
      <div class="empty-inner">
        <div class="empty-icon-wrap">
          <MailOpen :size="26" />
        </div>
        <div class="empty-title">{{ $t('selectEmailToRead') }}</div>
        <p class="empty-sub" v-if="accountStore.currentAccount?.email">
          <button type="button" class="empty-addr cm-mono" @click="copyText(accountStore.currentAccount.email)">
            {{ accountStore.currentAccount.email }}
            <Copy :size="12" />
          </button>
        </p>

        <div class="shortcut-grid">
          <div class="shortcut-item"><kbd>J</kbd>/<kbd>K</kbd><span>{{ $t('shortcutSwitch') }}</span></div>
          <div class="shortcut-item"><kbd>R</kbd><span>{{ $t('reply') }}</span></div>
          <div class="shortcut-item"><kbd>F</kbd><span>{{ $t('forward') }}</span></div>
          <div class="shortcut-item"><kbd>S</kbd><span>{{ $t('star') }}</span></div>
          <div class="shortcut-item"><kbd>C</kbd><span>{{ $t('compose') }}</span></div>
        </div>
      </div>
    </div>

    <!-- 正文阅读态 -->
    <template v-else>
      <div class="cm-reader-toolbar">
        <div class="toolbar-left">
          <a-tooltip v-if="mode === 'page'" :title="$t('back')" placement="bottom">
            <button type="button" class="reader-btn" @click="handleBack">
              <ArrowLeft :size="16" />
            </button>
          </a-tooltip>

          <button
            v-if="showReply"
            v-perm="'email:send'"
            type="button"
            class="reader-btn reader-btn--text"
            @click="openReply"
          >
            <Reply :size="15" />
            <span>{{ $t('reply') }}</span>
          </button>

          <button
            v-if="showReply"
            v-perm="'email:send'"
            type="button"
            class="reader-btn reader-btn--text"
            @click="openForward"
          >
            <Forward :size="15" />
            <span>{{ $t('forward') }}</span>
          </button>

          <div class="toolbar-sep" v-if="showReply" />

          <a-tooltip v-if="showStar" :title="email.isStar ? $t('unstar') : $t('star')" placement="bottom">
            <button type="button" class="reader-btn" :class="{ 'is-starred': email.isStar }" @click="changeStar($event)">
              <Star :size="15" :fill="email.isStar ? 'currentColor' : 'none'" />
            </button>
          </a-tooltip>

          <a-tooltip :title="$t('delete')" placement="bottom">
            <button v-perm="deletePerm" type="button" class="reader-btn reader-btn--danger" @click="handleDelete">
              <Trash2 :size="15" />
            </button>
          </a-tooltip>
        </div>

        <div class="toolbar-right">
          <a-tooltip
            v-if="uiStore.dark && email.content"
            :title="forceLightEmail ? $t('readerDarkMode') : $t('readerLightPaper')"
            placement="bottom"
          >
            <button
              type="button"
              class="reader-btn"
              :class="{ 'is-active': forceLightEmail }"
              @click="togglePaperLight($event)"
            >
              <Moon v-if="forceLightEmail" :size="15" />
              <Sun v-else :size="15" />
            </button>
          </a-tooltip>

          <a-tooltip
            v-if="mode === 'pane'"
            :title="uiStore.readingExpanded ? $t('exitExpandRead') : $t('expandRead')"
            placement="bottom"
          >
            <button type="button" class="reader-btn" @click="uiStore.readingExpanded = !uiStore.readingExpanded">
              <Minimize2 v-if="uiStore.readingExpanded" :size="15" />
              <Maximize2 v-else :size="15" />
            </button>
          </a-tooltip>
        </div>
      </div>

      <div class="cm-reader-scroll">
        <article ref="readerBodyRef" class="cm-reader-body">
          <!-- AI 提取验证码快捷条 -->
          <div v-if="email.code" class="cm-code-banner">
            <div class="code-banner-left">
              <ShieldCheck :size="16" class="code-icon" />
              <span class="code-label">{{ $t('aiCodeDetected') }}</span>
              <span class="code-value cm-mono">{{ email.code }}</span>
            </div>
            <button type="button" class="code-copy-btn" @click="copyText(email.code, $event)">
              <Copy :size="13" />
              <span>{{ $t('copyCode') }}</span>
            </button>
          </div>

          <!-- 主题 -->
          <h1 class="cm-reader-subject">{{ email.subject || '(' + $t('noSubject') + ')' }}</h1>

          <!-- 信头元信息 -->
          <div class="cm-meta-card">
            <div class="meta-avatar">{{ senderInitial }}</div>
            <div class="meta-content">
              <div class="meta-top-row">
                <div class="meta-sender">
                  <span class="sender-name">{{ email.name || email.sendEmail }}</span>
                  <span class="sender-addr cm-mono">&lt;{{ email.sendEmail }}&gt;</span>
                  <a-tooltip v-if="sentViaEmail" :title="$t('sentVia', { email: sentViaEmail })">
                    <span class="via-pill">{{ $t('sentViaTag') }}</span>
                  </a-tooltip>
                </div>
                <time class="meta-date cm-tabular">{{ formatDetailDate(email.createTime) }}</time>
              </div>

              <div class="meta-sub-row">
                <span class="meta-label">{{ $t('recipient') }}:</span>
                <span class="meta-val cm-mono">{{ formateReceive(email.recipient) || email.toEmail }}</span>
              </div>
              <div class="meta-sub-row" v-if="ccText">
                <span class="meta-label">{{ $t('cc') }}:</span>
                <span class="meta-val cm-mono">{{ ccText }}</span>
              </div>
            </div>
          </div>

          <!-- 发信异常状态提醒 -->
          <a-alert
            v-if="email.status === EmailStatusEnum.BOUNCED"
            :message="deliveryMeta.reason || $t('bounced')"
            class="status-alert"
            type="error"
            show-icon
          />
          <a-alert
            v-if="email.status === EmailStatusEnum.FAILED"
            :message="deliveryMeta.reason || $t('sendFailedStatus')"
            class="status-alert"
            type="error"
            show-icon
          />
          <a-alert
            v-if="email.status === EmailStatusEnum.SUPPRESSED"
            :message="deliveryMeta.reason || $t('suppressedDesc')"
            class="status-alert"
            type="error"
            show-icon
          />
          <a-alert v-if="email.status === EmailStatusEnum.COMPLAINED" :message="$t('complained')" class="status-alert" type="warning" show-icon />
          <a-alert v-if="email.status === EmailStatusEnum.DELAYED" :message="$t('delayed')" class="status-alert" type="warning" show-icon />

          <!-- 发信互动追踪（Open / Click Tracking） -->
          <div v-if="deliveryMeta.tracking" class="cm-tracking-card">
            <div class="tracking-summary">
              <div class="tracking-item" v-if="deliveryMeta.tracking.openCount > 0">
                <Eye :size="14" class="tracking-icon" />
                <span class="tracking-label">{{ $t('trackingOpened', { count: deliveryMeta.tracking.openCount }) }}</span>
                <span v-if="deliveryMeta.tracking.lastOpenedAt" class="tracking-time cm-tabular">
                  {{ formatDetailDate(deliveryMeta.tracking.lastOpenedAt) }}
                </span>
              </div>
              <div class="tracking-item" v-if="deliveryMeta.tracking.clickCount > 0">
                <MousePointerClick :size="14" class="tracking-icon" />
                <span class="tracking-label">{{ $t('trackingClicked', { count: deliveryMeta.tracking.clickCount }) }}</span>
                <span v-if="deliveryMeta.tracking.lastClickedAt" class="tracking-time cm-tabular">
                  {{ formatDetailDate(deliveryMeta.tracking.lastClickedAt) }}
                </span>
              </div>
            </div>

            <div v-if="deliveryMeta.tracking.clicks?.length" class="tracking-clicks">
              <div
                v-for="item in deliveryMeta.tracking.clicks"
                :key="item.link"
                class="tracking-click-row"
              >
                <a
                  v-if="resolveEmailLink(item.link).type === 'external'"
                  :href="resolveEmailLink(item.link).href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="click-link cm-mono"
                  @click.prevent="openLinkConfirm(item.link)"
                  @auxclick="handlePlainAuxClick($event, item.link)"
                >{{ item.link }}</a>
                <span v-else class="click-link click-link--plain cm-mono">{{ item.link }}</span>
                <span class="click-meta cm-tabular">
                  <span class="click-count">×{{ item.count }}</span>
                  <span v-if="item.lastAt" class="click-time">{{ formatDetailDate(item.lastAt) }}</span>
                </span>
              </div>
            </div>
          </div>

          <!-- 正文区域 -->
          <div class="cm-content-frame" v-if="detailLoading">
            <a-skeleton active :paragraph="{ rows: 6 }" />
          </div>
          <div class="cm-content-frame" v-else>
            <ShadowHtml
              v-if="email.content"
              class="shadow-html"
              :html="formatImage(email.content)"
              :force-light="forceLightEmail"
              @open-link="openLinkConfirm"
            />
            <pre v-else class="plain-text"><template v-for="(token, idx) in plainTextTokens" :key="idx"><a
              v-if="token.type === 'link'"
              :href="token.href"
              target="_blank"
              rel="noopener noreferrer"
              class="plain-link"
              @click.prevent="openLinkConfirm(token.href)"
              @auxclick="handlePlainAuxClick($event, token.href)"
            >{{ token.text }}</a><template v-else>{{ token.value }}</template></template></pre>
          </div>

          <!-- 附件区域 -->
          <section class="cm-att-section" v-if="email.attList?.length > 0">
            <div class="att-header">
              <Paperclip :size="14" />
              <span>{{ $t('attachments') }}</span>
              <span class="att-count cm-tabular">{{ $t('attCount', { total: email.attList.length }) }}</span>
            </div>
            <div class="att-grid">
              <div class="att-card" v-for="att in email.attList" :key="att.attId">
                <div class="att-icon" @click="showImage(att.key)">
                  <component :is="getIconByName(att.filename).component" :size="18" :style="{ color: getIconByName(att.filename).color }" />
                </div>
                <div class="att-meta" @click="showImage(att.key)">
                  <div class="att-name" :title="att.filename">{{ att.filename }}</div>
                  <div class="att-size cm-tabular">{{ formatBytes(att.size) }}</div>
                </div>
                <div class="att-actions">
                  <button
                    v-if="isImage(att.filename)"
                    type="button"
                    class="att-btn"
                    :title="$t('preview')"
                    @click="showImage(att.key)"
                  >
                    <Eye :size="15" />
                  </button>
                  <a class="att-btn" :href="cvtR2Url(att.key)" download :title="$t('download')">
                    <Download :size="15" />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </article>
      </div>
    </template>

    <a-modal
      v-model:open="showPreview"
      :footer="null"
      centered
      width="auto"
      :body-style="{ padding: '12px', textAlign: 'center' }"
    >
      <img v-if="previewUrl" :src="previewUrl" class="preview-image" alt="attachment" />
    </a-modal>

    <LinkConfirmModal v-model:open="showLinkConfirm" :href="pendingLinkHref" />
  </div>
</template>

<script setup>
import ShadowHtml from '@/components/shadow-html/index.vue'
import LinkConfirmModal from '@/components/link-confirm-modal/index.vue'
import { parsePlainTextWithLinks, resolveEmailLink } from '@/utils/email-html.js'
import { computed, nextTick, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  MailOpen,
  Copy,
  ArrowLeft,
  Reply,
  Forward,
  Star,
  Trash2,
  Moon,
  Sun,
  Minimize2,
  Maximize2,
  ShieldCheck,
  Paperclip,
  Eye,
  Download,
  MousePointerClick,
} from 'lucide-vue-next'
import { emailDelete, emailRead } from '@/request/email.js'
import { allEmailDelete } from '@/request/all-email.js'
import { starAdd, starCancel } from '@/request/star.js'
import { useEmailStore } from '@/store/email.js'
import { useAccountStore } from '@/store/account.js'
import { useSettingStore } from '@/store/setting.js'
import { useUiStore } from '@/store/ui.js'
import { formatDetailDate } from '@/utils/day.js'
import { getExtName, formatBytes } from '@/utils/file-utils.js'
import { cvtR2Url, toOssDomain } from '@/utils/convert.js'
import { getIconByName } from '@/utils/icon-utils.js'
import { useI18n } from 'vue-i18n'
import { EmailUnreadEnum, EmailStatusEnum, parseEmailDeliveryMeta } from '@/enums/email-enum.js'
import { animateEnter, animatePop } from '@/utils/motion.js'

const props = defineProps({
  mode: {
    type: String,
    default: 'pane',
  },
  emailData: {
    type: Object,
    default: null,
  },
  delType: {
    type: String,
    default: 'logic',
  },
  showStar: {
    type: Boolean,
    default: true,
  },
  showReply: {
    type: Boolean,
    default: true,
  },
  showUnread: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['deleted', 'back'])

const { t } = useI18n()
const uiStore = useUiStore()
const settingStore = useSettingStore()
const accountStore = useAccountStore()
const emailStore = useEmailStore()
const router = useRouter()

const showPreview = ref(false)
const previewUrl = ref('')
const showLinkConfirm = ref(false)
const pendingLinkHref = ref('')
const forceLightEmail = ref(false)
const readerBodyRef = ref(null)
let readRequesting = false

const rawEmail = computed(() => {
  if (props.mode === 'page') return emailStore.contentData.email
  return props.emailData
})

const email = computed(() => {
  const cur = rawEmail.value
  if (!cur?.emailId) return null
  return emailStore.detailMap[cur.emailId] || cur
})

const hasEmail = computed(() => Boolean(email.value?.emailId))

const detailLoading = computed(() => {
  if (!email.value?.emailId) return false
  return !emailStore.detailMap[email.value.emailId] && !email.value.content && !email.value.text
})

const deletePerm = computed(() => (props.delType === 'physics' ? 'all-email:delete' : 'email:delete'))

const senderInitial = computed(() => {
  const label = email.value?.name || email.value?.sendEmail || '?'
  return label.trim()[0]?.toUpperCase() || '?'
})

const ccText = computed(() => formateReceive(email.value?.cc))

const plainTextTokens = computed(() => parsePlainTextWithLinks(email.value?.text || ''))

const deliveryMeta = computed(() => parseEmailDeliveryMeta(email.value?.message))

const sentViaEmail = computed(() => {
  const raw = String(email.value?.senderEmail || '').trim()
  if (!raw) return ''
  const matched = raw.match(/<([^>]+)>/)
  const address = (matched ? matched[1] : raw).trim()
  if (!address || address.toLowerCase() === String(email.value?.sendEmail || '').trim().toLowerCase()) return ''
  return address
})

function tryMarkRead() {
  const shouldMark = props.mode === 'page' ? emailStore.contentData.showUnread : props.showUnread
  if (!shouldMark || readRequesting) return
  const current = email.value
  if (!current?.emailId || current.unread !== EmailUnreadEnum.UNREAD) return

  const full = emailStore.detailMap[current.emailId]
  const detailReady = !!full || !!(current.content || current.text)
  if (!detailReady) return

  readRequesting = true
  const emailId = current.emailId
  current.unread = EmailUnreadEnum.READ
  if (rawEmail.value) rawEmail.value.unread = EmailUnreadEnum.READ
  if (emailStore.detailMap[emailId]) {
    emailStore.detailMap[emailId].unread = EmailUnreadEnum.READ
  }
  emailStore.markListRead(emailId)
  emailRead([emailId]).finally(() => {
    readRequesting = false
  })
}

watch(
  () => [
    email.value?.emailId,
    email.value?.content,
    email.value?.text,
    emailStore.detailMap[email.value?.emailId],
  ],
  () => tryMarkRead(),
  { flush: 'post' }
)

watch(
  () => email.value?.emailId,
  (id) => {
    if (!id) return
    nextTick(() => {
      animateEnter(readerBodyRef.value, { y: 8, duration: 0.2 })
    })
  }
)

watch(() => accountStore.currentAccountId, () => {
  if (props.mode === 'page') {
    handleBack()
  }
})

onMounted(() => {
  tryMarkRead()
  if (props.mode === 'page') {
    window.addEventListener('keydown', handleKeyDown)
  }
})

onUnmounted(() => {
  if (props.mode === 'page') {
    emailStore.contentData.showUnread = false
    window.removeEventListener('keydown', handleKeyDown)
  }
  readRequesting = false
})

function handleKeyDown(event) {
  if (event.key !== 'Escape') return
  if (showPreview.value) return
  if (document.querySelector('.ant-modal-wrap')) return
  const writeBox = document.querySelector('.write-box')
  if (writeBox && writeBox.offsetParent !== null) return
  handleBack()
}

function openReply() {
  if (!email.value) return
  uiStore.writerRef?.openReply(email.value)
}

function openForward() {
  if (!email.value) return
  uiStore.writerRef?.openForward(email.value)
}

function formatImage(content) {
  content = content || ''
  const domain = settingStore.settings.r2Domain
  return content.replace(/{{domain}}/g, toOssDomain(domain) + '/')
}

function showImage(key) {
  if (!isImage(key)) return
  previewUrl.value = cvtR2Url(key)
  showPreview.value = true
}

function isImage(filename) {
  return ['png', 'jpg', 'jpeg', 'bmp', 'gif', 'jfif', 'webp'].includes(getExtName(filename))
}

function formateReceive(recipient) {
  if (!recipient) return ''
  try {
    const parsed = typeof recipient === 'string' ? JSON.parse(recipient) : recipient
    return Array.isArray(parsed) ? parsed.map((item) => item.address).join(', ') : ''
  } catch {
    return ''
  }
}

async function copyText(text, e) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    animatePop(e?.currentTarget)
    message.success(t('copySuccessMsg'))
  } catch {
    message.error(t('copyFailMsg'))
  }
}

function togglePaperLight(e) {
  animatePop(e?.currentTarget?.querySelector('svg'))
  forceLightEmail.value = !forceLightEmail.value
}

function openLinkConfirm(href) {
  const resolved = resolveEmailLink(href)
  if (resolved.type !== 'external') return
  pendingLinkHref.value = resolved.href
  showLinkConfirm.value = true
}

function handlePlainAuxClick(event, href) {
  if (event.button !== 1) return
  event.preventDefault()
  event.stopPropagation()
  openLinkConfirm(href)
}

function changeStar(e) {
  if (!email.value) return
  animatePop(e?.currentTarget?.querySelector('svg'))
  const target = email.value
  if (target.isStar) {
    target.isStar = 0
    if (rawEmail.value) rawEmail.value.isStar = 0
    starCancel(target.emailId)
      .then(() => {
        emailStore.cancelStarEmailId = target.emailId
        setTimeout(() => (emailStore.cancelStarEmailId = 0))
        emailStore.starScroll?.deleteEmail([target.emailId])
      })
      .catch(() => {
        target.isStar = 1
        if (rawEmail.value) rawEmail.value.isStar = 1
      })
  } else {
    target.isStar = 1
    if (rawEmail.value) rawEmail.value.isStar = 1
    starAdd(target.emailId)
      .then(() => {
        emailStore.addStarEmailId = target.emailId
        setTimeout(() => (emailStore.addStarEmailId = 0))
        emailStore.starScroll?.addItem(target)
      })
      .catch(() => {
        target.isStar = 0
        if (rawEmail.value) rawEmail.value.isStar = 0
      })
  }
}

function handleBack() {
  if (props.mode === 'page') {
    router.back()
  } else {
    emit('back')
  }
}

function handleDelete() {
  if (!email.value) return
  const emailId = email.value.emailId
  Modal.confirm({
    title: t('delEmailConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      const req = props.delType === 'physics' ? allEmailDelete(emailId) : emailDelete(emailId)
      return req.then(() => {
        message.success(t('delSuccessMsg'))
        emailStore.deleteIds = [emailId]
        emit('deleted', emailId)
        if (props.mode === 'page') {
          router.back()
        }
      })
    },
  })
}
</script>

<style scoped lang="scss">
.cm-reader {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--cm-bg-surface);
  overflow: hidden;
}

.cm-reader-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: var(--cm-bg-surface);

  .empty-inner {
    max-width: 380px;
    text-align: center;
  }

  .empty-icon-wrap {
    width: 52px;
    height: 52px;
    margin: 0 auto 14px;
    border-radius: 14px;
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-text-muted);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .empty-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }

  .empty-sub {
    margin-top: 8px;
    font-size: 12.5px;
    color: var(--cm-text-secondary);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 4px;
  }

  .empty-addr {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-accent);
    font-size: 12px;
    cursor: pointer;

    &:hover {
      background: var(--cm-accent-soft);
      border-color: var(--cm-accent-border);
    }
  }

  .shortcut-grid {
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid var(--cm-border-subtle);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px 16px;
  }

  .shortcut-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--cm-text-muted);

    kbd {
      display: inline-block;
      min-width: 20px;
      padding: 1px 5px;
      font-family: var(--cm-font-mono);
      font-size: 11px;
      line-height: 1.4;
      text-align: center;
      color: var(--cm-text-secondary);
      background: var(--cm-bg-subtle);
      border: 1px solid var(--cm-border);
      border-radius: 4px;
    }
  }
}

.cm-reader-toolbar {
  height: 44px;
  padding: 0 14px;
  border-bottom: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.toolbar-sep {
  width: 1px;
  height: 16px;
  background: var(--cm-border);
  margin: 0 4px;
}

.reader-btn {
  height: 30px;
  min-width: 30px;
  padding: 0 7px;
  border-radius: var(--cm-radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  color: var(--cm-text-secondary);
  cursor: pointer;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &--text {
    padding: 0 10px;
  }

  &--danger:hover {
    background: var(--cm-danger-soft);
    color: var(--cm-danger);
  }

  &.is-starred {
    color: var(--cm-stamp);
    background: var(--cm-stamp-soft);
  }

  &.is-active {
    color: var(--cm-accent);
    background: var(--cm-accent-soft);
  }
}

.cm-reader-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}

.cm-reader-body {
  max-width: 960px;
  padding: 24px 32px 44px;

  @media (max-width: 767px) {
    padding: 16px 16px 28px;
  }
}

.cm-code-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-stamp-soft);
  border: 1px solid var(--cm-stamp-border);

  .code-banner-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .code-icon {
    color: var(--cm-stamp);
  }

  .code-label {
    font-size: 12.5px;
    font-weight: 500;
    color: var(--cm-text-secondary);
  }

  .code-value {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--cm-stamp);
  }

  .code-copy-btn {
    height: 28px;
    padding: 0 10px;
    border-radius: var(--cm-radius-xs);
    background: var(--cm-stamp);
    color: #ffffff;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    flex-shrink: 0;

    &:hover {
      background: var(--cm-stamp-hover);
    }
  }
}

.cm-reader-subject {
  font-size: 20px;
  font-weight: 650;
  line-height: 1.38;
  color: var(--cm-text-primary);
  letter-spacing: -0.015em;
  word-break: break-word;
  margin-bottom: 16px;

  @media (max-width: 767px) {
    font-size: 17.5px;
  }
}

.cm-meta-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--cm-border);
  margin-bottom: 20px;
}

.meta-avatar {
  width: 36px;
  height: 36px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  color: var(--cm-accent);
  font-size: 15px;
  font-weight: 650;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.meta-content {
  flex: 1;
  min-width: 0;
}

.meta-top-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.meta-sender {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;

  .sender-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }

  .sender-addr {
    font-size: 12px;
    color: var(--cm-text-secondary);
    word-break: break-all;
  }

  .via-pill {
    font-size: 11px;
    padding: 0 6px;
    line-height: 18px;
    border-radius: 4px;
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-text-secondary);
  }
}

.meta-date {
  font-size: 12.5px;
  color: var(--cm-text-secondary);
  white-space: nowrap;
}

.meta-sub-row {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--cm-text-secondary);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;

  .meta-label {
    color: var(--cm-text-muted);
    flex-shrink: 0;
  }

  .meta-val {
    word-break: break-all;
  }
}

.status-alert {
  margin-bottom: 16px;
}

.cm-tracking-card {
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);

  .tracking-summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 18px;
  }

  .tracking-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--cm-text-primary);
  }

  .tracking-icon {
    color: var(--cm-accent);
    flex-shrink: 0;
  }

  .tracking-label {
    font-weight: 500;
  }

  .tracking-time {
    font-size: 12px;
    color: var(--cm-text-muted);
  }

  .tracking-clicks {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--cm-border-subtle);
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .tracking-click-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;

    .click-link {
      color: var(--cm-accent);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
      flex: 1;

      &:hover {
        text-decoration: underline;
      }
    }

    .click-meta {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      color: var(--cm-text-muted);
    }

    .click-count {
      padding: 0 6px;
      line-height: 18px;
      border-radius: var(--cm-radius-xs);
      background: var(--cm-accent-soft);
      color: var(--cm-accent);
      font-weight: 600;
      font-size: 11px;
    }

    .click-time {
      font-size: 11.5px;
    }
  }
}

.cm-content-frame {
  min-height: 120px;
  overflow-x: auto;

  .plain-text {
    font-family: var(--cm-font-sans);
    font-size: 14px;
    line-height: 1.7;
    color: var(--cm-text-primary);
    white-space: pre-wrap;
    word-break: break-word;

    .plain-link {
      color: var(--cm-accent);
      text-decoration: none;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}

.cm-att-section {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--cm-border);

  .att-header {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--cm-text-primary);
    margin-bottom: 10px;

    .att-count {
      font-weight: 400;
      color: var(--cm-text-muted);
    }
  }

  .att-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
  }

  .att-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: var(--cm-radius-md);
    border: 1px solid var(--cm-border);
    background: var(--cm-bg-list);
    transition: border-color var(--cm-duration) var(--cm-ease);

    &:hover {
      border-color: var(--cm-border-strong);
    }
  }

  .att-icon {
    flex-shrink: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
  }

  .att-meta {
    flex: 1;
    min-width: 0;
    cursor: pointer;

    .att-name {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--cm-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .att-size {
      font-size: 11px;
      color: var(--cm-text-muted);
    }
  }

  .att-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .att-btn {
    width: 28px;
    height: 28px;
    border-radius: var(--cm-radius-xs);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--cm-text-secondary);
    cursor: pointer;
    text-decoration: none;

    &:hover {
      background: var(--cm-bg-hover);
      color: var(--cm-accent);
    }
  }
}

.preview-image {
  max-width: min(86vw, 1000px);
  max-height: 82vh;
  object-fit: contain;
  border-radius: var(--cm-radius-sm);
}
</style>
