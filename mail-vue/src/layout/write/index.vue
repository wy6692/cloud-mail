<template>
  <div class="send" :class="{ 'is-maximized': isMaximized, 'is-minimized': isMinimized }" v-show="show">
    <div ref="writeBoxRef" class="write-box" :class="{ 'is-maximized': isMaximized, 'is-minimized': isMinimized }">
      <div class="title" @click="isMinimized && (isMinimized = false)">
        <div class="title-left">
          <PenLine :size="15" class="title-icon" />
          <span class="sender-label">{{ $t('sender') }}:</span>
          <span class="sender-name">{{ form.name }}</span>
          <span class="send-email cm-mono">&lt;{{ form.sendEmail }}&gt;</span>
        </div>
        <div class="title-actions" @click.stop>
          <button
            type="button"
            class="win-btn cm-desktop-win"
            :title="isMinimized ? $t('restoreWindow') : $t('minimizeWindow')"
            @click="toggleMinimize"
          >
            <ChevronUp v-if="isMinimized" :size="15" />
            <Minus v-else :size="15" />
          </button>
          <button
            type="button"
            class="win-btn cm-desktop-win"
            :title="isMaximized ? $t('restoreWindow') : $t('maximizeWindow')"
            @click="toggleMaximize"
          >
            <Minimize2 v-if="isMaximized" :size="14" />
            <Maximize2 v-else :size="14" />
          </button>
          <button type="button" class="win-btn" :title="$t('close')" @click="close">
            <X :size="15" />
          </button>
        </div>
      </div>

      <div class="container" v-show="!isMinimized">
        <div class="compose-fields">
          <!-- 收件人 -->
          <div class="field-row">
            <span class="field-label">{{ $t('recipient') }}</span>
            <a-select
              v-model:value="form.receiveEmail"
              mode="tags"
              :bordered="false"
              :token-separators="[',', '，', ';', ' ']"
              :options="contactOptions"
              :not-found-content="null"
              class="field-select"
              @change="(val) => sanitizeAddressList('receiveEmail', val)"
            />
            <div class="field-actions">
              <button
                v-if="form.manyType !== 'divide' && !showCc"
                type="button"
                class="cc-toggle"
                @click="openCc"
              >
                CC
              </button>
              <button
                v-if="form.manyType !== 'divide' && !showBcc"
                type="button"
                class="cc-toggle"
                @click="openBcc"
              >
                BCC
              </button>
              <a-tooltip :title="$t('recentContacts')" placement="top">
                <button type="button" class="field-icon-btn" @click="openContacts('receive')">
                  <UserPlus :size="15" />
                </button>
              </a-tooltip>
            </div>
          </div>

          <!-- 抄送 -->
          <div v-if="form.manyType !== 'divide' && showCc" class="field-row">
            <span class="field-label">{{ $t('cc') }}</span>
            <a-select
              ref="ccInputRef"
              v-model:value="form.ccEmail"
              mode="tags"
              :bordered="false"
              :token-separators="[',', '，', ';', ' ']"
              :options="contactOptions"
              :not-found-content="null"
              class="field-select"
              @change="(val) => sanitizeAddressList('ccEmail', val)"
            />
            <div class="field-actions">
              <a-tooltip :title="$t('recentContacts')" placement="top">
                <button type="button" class="field-icon-btn" @click="openContacts('cc')">
                  <UserPlus :size="15" />
                </button>
              </a-tooltip>
            </div>
          </div>

          <!-- 密送 -->
          <div v-if="form.manyType !== 'divide' && showBcc" class="field-row">
            <span class="field-label">{{ $t('bcc') }}</span>
            <a-select
              ref="bccInputRef"
              v-model:value="form.bccEmail"
              mode="tags"
              :bordered="false"
              :token-separators="[',', '，', ';', ' ']"
              :options="contactOptions"
              :not-found-content="null"
              class="field-select"
              @change="(val) => sanitizeAddressList('bccEmail', val)"
            />
            <div class="field-actions">
              <a-tooltip :title="$t('recentContacts')" placement="top">
                <button type="button" class="field-icon-btn" @click="openContacts('bcc')">
                  <UserPlus :size="15" />
                </button>
              </a-tooltip>
            </div>
          </div>

          <!-- 主题 -->
          <div class="field-row">
            <span class="field-label">{{ $t('subject') }}</span>
            <a-input
              v-model:value="form.subject"
              :bordered="false"
              class="field-input"
              @focus="hideEmptyCcBcc"
            />
          </div>
        </div>

        <tinyEditor :def-value="defValue" ref="editor" @change="change" @focus="hideEmptyCcBcc" />

        <!-- 附件条 -->
        <div v-if="form.attachments.length > 0" class="att-strip">
          <div class="att-chip" v-for="(item, index) in form.attachments" :key="index">
            <component
              :is="getIconByName(item.filename).component"
              :size="14"
              :style="{ color: getIconByName(item.filename).color }"
            />
            <span class="att-filename" :title="item.filename">{{ item.filename }}</span>
            <span class="att-size cm-tabular">{{ formatBytes(item.size) }}</span>
            <button type="button" class="att-del-btn" @click="delAtt(index)">
              <X :size="13" />
            </button>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="compose-footer">
          <div class="footer-left-tools">
            <a-tooltip :title="$t('attachments')" placement="top">
              <button type="button" class="compose-tool-btn" @click="chooseFile">
                <Paperclip :size="16" />
              </button>
            </a-tooltip>
            <a-tooltip :title="$t('clear')" placement="top">
              <button type="button" class="compose-tool-btn" @click="clearContent">
                <Eraser :size="16" />
              </button>
            </a-tooltip>
          </div>

          <div class="send-action">
            <a-dropdown-button type="primary" :trigger="['click']" @click="sendEmail">
              {{ sendButtonLabel }}
              <template #overlay>
                <a-menu @click="({ key }) => selectSendMode(key)">
                  <a-menu-item key="together">{{ togetherSendLabel }}</a-menu-item>
                  <a-menu-item key="divide">{{ separateSendLabel }}</a-menu-item>
                </a-menu>
              </template>
            </a-dropdown-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 最近联系人弹窗 -->
    <a-modal
      v-model:open="showContacts"
      :title="t('recentContacts')"
      :width="460"
      :footer="null"
      centered
      @cancel="selectedContactKeys = []"
    >
      <a-table
        row-key="email"
        size="small"
        :data-source="contacts"
        :columns="contactColumns"
        :pagination="false"
        :scroll="{ y: 340 }"
        :row-selection="{
          selectedRowKeys: selectedContactKeys,
          onChange: (keys) => (selectedContactKeys = keys),
        }"
        :custom-row="customContactRow"
      />
      <div class="contacts-footer">
        <a-button @click="deleteContact" :disabled="!selectedContactKeys.length">{{ t('clear') }}</a-button>
        <a-button type="primary" @click="chooseContact">{{ t('selectContacts') }}</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import tinyEditor from '@/components/tiny-editor/index.vue'
import { h, nextTick, onMounted, onUnmounted, reactive, ref, toRaw, computed } from 'vue'
import { message, Modal, notification } from 'ant-design-vue'
import {
  PenLine,
  Minus,
  ChevronUp,
  Minimize2,
  Maximize2,
  X,
  UserPlus,
  Paperclip,
  Eraser,
} from 'lucide-vue-next'
import { useUserStore } from '@/store/user.js'
import { emailSend } from '@/request/email.js'
import { isEmail } from '@/utils/verify-utils.js'
import { useAccountStore } from '@/store/account.js'
import { useEmailStore } from '@/store/email.js'
import { fileToBase64, formatBytes } from '@/utils/file-utils.js'
import { getIconByName } from '@/utils/icon-utils.js'
import sendPercent from '@/components/send-percent/index.vue'
import { toOssDomain } from '@/utils/convert.js'
import { formatDetailDate } from '@/utils/day.js'
import { useSettingStore } from '@/store/setting.js'
import { userDraftStore } from '@/store/draft.js'
import { useWriterStore } from '@/store/writer.js'
import db from '@/db/db.js'
import dayjs from 'dayjs'
import { useI18n } from 'vue-i18n'
import router from '@/router/index.js'
import { animatePanelIn } from '@/utils/motion.js'

defineExpose({
  open,
  openReply,
  openForward,
  openDraft,
})

const { t } = useI18n()
const writerStore = useWriterStore()
const draftStore = userDraftStore()
const settingStore = useSettingStore()
const emailStore = useEmailStore()
const accountStore = useAccountStore()
const userStore = useUserStore()

const editor = ref(null)
const writeBoxRef = ref(null)
const ccInputRef = ref(null)
const bccInputRef = ref(null)
const show = ref(false)
const isMinimized = ref(false)
const isMaximized = ref(false)
const percent = ref(0)
let sending = false
const defValue = ref('')
const showContacts = ref(false)
const contactTarget = ref('receive')
const selectedContactKeys = ref([])
const showCc = ref(false)
const showBcc = ref(false)

const backReply = reactive({
  receiveEmail: [],
  subject: '',
  content: '',
  sendType: '',
})

const form = reactive({
  sendEmail: '',
  receiveEmail: [],
  ccEmail: [],
  bccEmail: [],
  accountId: -1,
  name: '',
  subject: '',
  content: '',
  sendType: '',
  manyType: 'together',
  text: '',
  emailId: 0,
  attachments: [],
  draftId: null,
})

const contactOptions = computed(() =>
  writerStore.sendRecipientRecord.map((email) => ({ label: email, value: email }))
)

const contacts = computed(() => writerStore.sendRecipientRecord.map((email) => ({ email })))

const contactColumns = computed(() => [
  { title: t('emailAccount'), dataIndex: 'email', key: 'email' },
])

const togetherSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('reply')
  if (form.sendType === 'forward') return t('forward')
  return t('send')
})

const separateSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('separateReply')
  if (form.sendType === 'forward') return t('separateForward')
  return t('separateSend')
})

const sendButtonLabel = computed(() => {
  if (form.manyType === 'divide') return separateSendLabel.value
  return togetherSendLabel.value
})

function toggleMinimize() {
  isMinimized.value = !isMinimized.value
  if (isMinimized.value) isMaximized.value = false
}

function toggleMaximize() {
  isMaximized.value = !isMaximized.value
  if (isMaximized.value) isMinimized.value = false
}

function sanitizeAddressList(field, rawList) {
  const valid = []
  const seen = new Set()
  for (const item of rawList || []) {
    const parts = String(item)
      .split(/[,，;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    for (const email of parts) {
      const lower = email.toLowerCase()
      if (isEmail(email) && !seen.has(lower)) {
        seen.add(lower)
        valid.push(email)
      }
    }
  }
  form[field] = valid
}

function clearCcBcc() {
  form.ccEmail = []
  form.bccEmail = []
  showCc.value = false
  showBcc.value = false
}

function selectSendMode(mode) {
  form.manyType = mode
  if (mode === 'divide') {
    clearCcBcc()
  }
}

function targetAddressKey() {
  if (contactTarget.value === 'cc') return 'ccEmail'
  if (contactTarget.value === 'bcc') return 'bccEmail'
  return 'receiveEmail'
}

function openContacts(target = 'receive') {
  contactTarget.value = target
  const key = targetAddressKey()
  selectedContactKeys.value = form[key].filter((item) => writerStore.sendRecipientRecord.includes(item))
  showContacts.value = true
}

function customContactRow(record) {
  return {
    onClick: () => {
      const idx = selectedContactKeys.value.indexOf(record.email)
      if (idx > -1) {
        selectedContactKeys.value.splice(idx, 1)
      } else {
        selectedContactKeys.value.push(record.email)
      }
    },
  }
}

function deleteContact() {
  Modal.confirm({
    title: t('confirmDeletionOfContacts'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      const toRemove = new Set(selectedContactKeys.value)
      const key = targetAddressKey()
      form[key] = form[key].filter((item) => !toRemove.has(item))
      writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter((item) => !toRemove.has(item))
      selectedContactKeys.value = []
    },
  })
}

function chooseContact() {
  const contactList = [...selectedContactKeys.value]
  const key = targetAddressKey()
  contactList.forEach((item) => {
    if (!form[key].includes(item)) {
      form[key].push(item)
    }
  })
  form[key] = form[key].filter(
    (item) => contactList.includes(item) || !writerStore.sendRecipientRecord.includes(item)
  )
  showContacts.value = false
}

function openCc() {
  showCc.value = true
  nextTick(() => ccInputRef.value?.focus?.())
}

function openBcc() {
  showBcc.value = true
  nextTick(() => bccInputRef.value?.focus?.())
}

function hideEmptyCcBcc() {
  if (showCc.value && form.ccEmail.length === 0) showCc.value = false
  if (showBcc.value && form.bccEmail.length === 0) showBcc.value = false
}

function clearContent() {
  hideEmptyCcBcc()
  Modal.confirm({
    title: t('clearContentConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      resetForm()
    },
  })
}

function delAtt(index) {
  form.attachments.splice(index, 1)
}

function chooseFile() {
  hideEmptyCcBcc()
  const doc = document.createElement('input')
  doc.setAttribute('type', 'file')
  doc.multiple = true
  doc.click()
  doc.onchange = async (e) => {
    const fileList = e.target.files
    for (const file of fileList) {
      const content = await fileToBase64(file)
      form.attachments.push({
        content,
        filename: file.name,
        size: file.size,
        contentType: file.type,
      })
    }
  }
}

async function sendEmail() {
  hideEmptyCcBcc()

  if (form.receiveEmail.length === 0) {
    message.error(t('emptyRecipientMsg'))
    return
  }

  if (!form.subject) {
    message.error(t('emptySubjectMsg'))
    return
  }

  form.content = editor.value?.getContent() || ''

  if (!form.content) {
    message.error(t('emptyContentMsg'))
    return
  }

  if (sending) {
    message.error(t('sendingErrorMsg'))
    return
  }

  const progressKey = 'send-email-progress'
  message.loading({
    key: progressKey,
    content: () => h(sendPercent, { value: percent.value, desc: t('sending') }),
    duration: 0,
  })

  sending = true
  show.value = false

  emailSend(form, (e) => {
    if (e.total) {
      percent.value = Math.round((e.loaded * 98) / e.total)
    }
  })
    .then((result) => {
      const emailList = Array.isArray(result) ? result : result.emails
      const email = emailList[0]
      emailList.forEach((item) => {
        emailStore.sendScroll?.addItem(item)
      })

      userStore.refreshUserInfo()
      addRecipientRecord()

      if (result.failedRecipients?.length) {
        form.receiveEmail = result.failedRecipients
        show.value = true
        notification.warning({
          message: t('partialSendMsg', { count: emailList.length, failed: result.failedRecipients.length }),
          description: result.error,
          placement: 'bottomRight',
        })
        return
      }

      notification.success({
        message: t('sendSuccessMsg'),
        description: email.subject,
        placement: 'bottomRight',
      })

      if (form.draftId) {
        form.subject = ''
        form.content = ''
        form.receiveEmail = []
        draftStore.setDraft = { ...toRaw(form) }
      }

      show.value = false
      resetForm()
    })
    .catch((e) => {
      notification[e.code === 403 ? 'warning' : 'error']({
        message: t('sendFailMsg'),
        description: e.message,
        placement: 'bottomRight',
      })
      if (e.code === 401) {
        localStorage.removeItem('token')
        router.replace('/login')
      }
      show.value = true
      addRecipientRecord()
    })
    .finally(() => {
      message.destroy(progressKey)
      percent.value = 0
      sending = false
    })
}

function addRecipientRecord() {
  const seen = new Set()
  const addresses = []
  for (const email of [...form.receiveEmail, ...form.ccEmail, ...form.bccEmail]) {
    const key = String(email).trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    addresses.push(email)
  }

  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter(
    (email) => !seen.has(String(email).trim().toLowerCase())
  )
  writerStore.sendRecipientRecord.unshift(...addresses)
  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.slice(0, 500)
}

function resetForm() {
  form.receiveEmail = []
  form.ccEmail = []
  form.bccEmail = []
  showCc.value = false
  showBcc.value = false
  form.subject = ''
  form.content = ''
  form.manyType = 'together'
  form.attachments = []
  form.sendType = ''
  form.emailId = 0
  form.draftId = null
  backReply.content = ''
  backReply.subject = ''
  backReply.receiveEmail = []
  backReply.sendType = ''
  defValue.value = ''
  editor.value?.clearEditor()
}

function change(content, text) {
  form.content = content
  form.text = text
}

function escapePlain(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
}

function openForward(email) {
  resetForm()
  email.subject = email.subject || ''
  form.subject = email.subject
  form.sendType = 'forward'
  defValue.value = ''

  setTimeout(() => {
    const body = formatImage(email.content) || `<p>${escapePlain(email.text)}</p>`
    defValue.value = `<p></p><blockquote>${body}</blockquote>`
    open()
    nextTick(() => {
      backReply.content = editor.value?.getContent() || ''
      backReply.subject = form.subject
      backReply.receiveEmail = [...form.receiveEmail]
      backReply.sendType = form.sendType
    })
  })
}

function openReply(email) {
  resetForm()
  email.subject = email.subject || ''
  form.receiveEmail.push(email.sendEmail)
  form.subject =
    email.subject.startsWith('Re:') ||
    email.subject.startsWith('Re：') ||
    email.subject.startsWith('回复：') ||
    email.subject.startsWith('回复:')
      ? email.subject
      : 'Re: ' + email.subject
  form.sendType = 'reply'
  form.emailId = email.emailId
  defValue.value = ''

  setTimeout(() => {
    const header = `${formatDetailDate(email.createTime)} ${email.name || email.sendEmail} &lt;${email.sendEmail}&gt; ${t('wrote')}:`
    const body = formatImage(email.content) || `<p>${escapePlain(email.text)}</p>`
    defValue.value = `<p></p><p>${header}</p><blockquote>${body}</blockquote>`
    open()
    nextTick(() => {
      backReply.content = editor.value?.getContent() || ''
      backReply.subject = form.subject
      backReply.receiveEmail = [...form.receiveEmail]
      backReply.sendType = form.sendType
    })
  })
}

function formatImage(content) {
  content = content || ''
  const domain = settingStore.settings.r2Domain
  return content.replace(/{{domain}}/g, toOssDomain(domain) + '/')
}

function open() {
  if (!accountStore.currentAccount.email) {
    form.sendEmail = userStore.user.email
    form.accountId = userStore.user.account.accountId
    form.name = userStore.user.name
  } else {
    form.sendEmail = accountStore.currentAccount.email
    form.accountId = accountStore.currentAccount.accountId
    form.name = accountStore.currentAccount.name
  }
  isMinimized.value = false
  show.value = true
  nextTick(() => {
    animatePanelIn(writeBoxRef.value, { y: 18, scale: 0.985, duration: 0.22 })
  })
  editor.value?.focus()
}

function openDraft(draft) {
  Object.assign(form, { ...draft, manyType: draft.manyType || 'together' })
  form.ccEmail = draft.ccEmail || []
  form.bccEmail = draft.bccEmail || []
  if (form.manyType === 'divide') clearCcBcc()
  showCc.value = form.ccEmail.length > 0
  showBcc.value = form.bccEmail.length > 0
  defValue.value = ''
  setTimeout(() => (defValue.value = form.content))
  isMinimized.value = false
  show.value = true
  nextTick(() => {
    animatePanelIn(writeBoxRef.value, { y: 18, scale: 0.985, duration: 0.22 })
  })
  editor.value?.focus()
}

function handleKeyDown(event) {
  if (event.key === 'Escape' && show.value && !showContacts.value && !document.querySelector('.ant-modal-wrap')) {
    close()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

function close() {
  if (!form.content) {
    form.content = editor.value?.getContent() || ''
  }

  if (form.draftId) {
    draftStore.setDraft = { ...toRaw(form) }
    show.value = false
    resetForm()
    return
  }

  if (
    !(
      form.content ||
      form.subject ||
      form.receiveEmail.length > 0 ||
      form.ccEmail.length > 0 ||
      form.bccEmail.length > 0
    )
  ) {
    show.value = false
    resetForm()
    return
  }

  if (backReply.sendType === 'reply' || backReply.sendType === 'forward') {
    const subjectFlag = form.subject === backReply.subject
    const contentFlag = (editor.value?.getContent() || '') === backReply.content
    let receiveFlag = form.receiveEmail.length === 1 && form.receiveEmail[0] === backReply.receiveEmail[0]
    if (backReply.sendType === 'forward' && form.receiveEmail.length === 0) {
      receiveFlag = true
    }
    if (subjectFlag && contentFlag && receiveFlag) {
      show.value = false
      resetForm()
      return
    }
  }

  Modal.confirm({
    title: t('saveDraftConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    async onOk() {
      const formData = { ...toRaw(form) }
      delete formData.draftId
      delete formData.attachments
      formData.createTime = dayjs().utc().format('YYYY-MM-DD HH:mm:ss')
      const draftId = await db.value.draft.add({ ...formData })
      db.value.att.add({ draftId, attachments: toRaw(form.attachments) })
      draftStore.refreshList++
      show.value = false
      await nextTick(() => resetForm())
    },
    onCancel() {
      show.value = false
      resetForm()
    },
  })
}
</script>

<style scoped lang="scss">
.send {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 900;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 0 24px;

  &.is-maximized {
    pointer-events: auto;
    background: rgba(20, 19, 17, 0.38);
    align-items: center;
    justify-content: center;
    padding: 24px;
  }

  @media (max-width: 1024px) {
    pointer-events: auto;
    padding: 0;
    align-items: stretch;
    justify-content: stretch;
  }
}

.write-box {
  pointer-events: auto;
  background: var(--cm-bg-surface);
  width: min(680px, calc(100vw - 48px));
  height: min(600px, calc(100vh - 68px));
  box-shadow: var(--cm-shadow-lg);
  border: 1px solid var(--cm-border-strong);
  border-bottom: 0;
  border-radius: var(--cm-radius-lg) var(--cm-radius-lg) 0 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &.is-maximized {
    width: min(960px, calc(100vw - 48px));
    height: min(84vh, 800px);
    border-bottom: 1px solid var(--cm-border-strong);
    border-radius: var(--cm-radius-lg);
  }

  &.is-minimized {
    width: 340px;
    height: auto;
  }

  @media (max-width: 1024px) {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
  }
}

.title {
  height: 44px;
  padding: 0 14px 0 16px;
  background: var(--cm-bg-subtle);
  border-bottom: 1px solid var(--cm-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
  user-select: none;
}

.title-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  line-height: 1;
}

.title-icon {
  color: var(--cm-accent);
  flex-shrink: 0;
}

.sender-label {
  color: var(--cm-text-muted);
  flex-shrink: 0;
}

.sender-name {
  font-weight: 600;
  color: var(--cm-text-primary);
  white-space: nowrap;
}

.send-email {
  font-size: 12px;
  color: var(--cm-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.title-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.win-btn {
  width: 28px;
  height: 28px;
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
}

.cm-desktop-win {
  @media (max-width: 1024px) {
    display: none;
  }
}

.container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.compose-fields {
  flex-shrink: 0;
}

.field-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 2px 14px 2px 16px;
  border-bottom: 1px solid var(--cm-border-subtle);
}

.field-label {
  width: 52px;
  flex-shrink: 0;
  font-size: 12.5px;
  color: var(--cm-text-muted);
}

.field-select {
  flex: 1;
  min-width: 0;

  :deep(.ant-select-selector) {
    padding-left: 0 !important;
    background: transparent !important;
  }
}

.field-input {
  flex: 1;
  min-width: 0;
  padding-left: 0;
}

.field-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.cc-toggle {
  padding: 2px 6px;
  border-radius: var(--cm-radius-xs);
  font-size: 12px;
  font-weight: 500;
  color: var(--cm-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }
}

.field-icon-btn {
  width: 28px;
  height: 28px;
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
}

.att-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 16px;
  border-top: 1px solid var(--cm-border-subtle);
  background: var(--cm-bg-list);
  max-height: 92px;
  overflow-y: auto;
  flex-shrink: 0;
}

.att-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  font-size: 12px;
  line-height: 1.2;
  max-width: 220px;
}

.att-filename {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--cm-text-primary);
}

.att-size {
  color: var(--cm-text-muted);
  font-size: 11px;
  flex-shrink: 0;
}

.att-del-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-muted);
  cursor: pointer;

  &:hover {
    color: var(--cm-danger);
  }
}

.compose-footer {
  height: 52px;
  padding: 0 16px;
  border-top: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.footer-left-tools {
  display: flex;
  align-items: center;
  gap: 4px;
}

.compose-tool-btn {
  width: 32px;
  height: 32px;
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

.contacts-footer {
  margin-top: 14px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
