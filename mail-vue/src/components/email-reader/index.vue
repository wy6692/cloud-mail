<template>
  <div class="cm-reader">
    <!-- 空状态（分屏模式下尚未选择邮件） -->
    <div v-if="!hasEmail" class="cm-reader-empty">
      <div class="empty-inner">
        <div class="empty-icon-wrap">
          <Icon icon="lucide:mail-open" width="28" height="28" />
        </div>
        <div class="empty-title">{{ $t('selectEmailToRead') }}</div>
        <p class="empty-sub" v-if="accountStore.currentAccount?.email">
          <button type="button" class="empty-addr cm-mono" @click="copyText(accountStore.currentAccount.email)">
            {{ accountStore.currentAccount.email }}
            <Icon icon="lucide:copy" width="12" height="12" />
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
          <el-tooltip v-if="mode === 'page'" :content="$t('back')" placement="bottom">
            <button type="button" class="reader-btn" @click="handleBack">
              <Icon icon="lucide:arrow-left" width="16" height="16" />
            </button>
          </el-tooltip>

          <button
            v-if="showReply"
            v-perm="'email:send'"
            type="button"
            class="reader-btn reader-btn--text"
            @click="openReply"
          >
            <Icon icon="lucide:reply" width="15" height="15" />
            <span>{{ $t('reply') }}</span>
          </button>

          <button
            v-if="showReply"
            v-perm="'email:send'"
            type="button"
            class="reader-btn reader-btn--text"
            @click="openForward"
          >
            <Icon icon="lucide:forward" width="15" height="15" />
            <span>{{ $t('forward') }}</span>
          </button>

          <div class="toolbar-sep" v-if="showReply" />

          <el-tooltip v-if="showStar" :content="email.isStar ? $t('unstar') : $t('star')" placement="bottom">
            <button type="button" class="reader-btn" :class="{ 'is-starred': email.isStar }" @click="changeStar">
              <Icon :icon="email.isStar ? 'lucide:star' : 'lucide:star'" width="15" height="15" />
            </button>
          </el-tooltip>

          <el-tooltip :content="$t('delete')" placement="bottom">
            <button v-perm="deletePerm" type="button" class="reader-btn reader-btn--danger" @click="handleDelete">
              <Icon icon="lucide:trash-2" width="15" height="15" />
            </button>
          </el-tooltip>
        </div>

        <div class="toolbar-right">
          <el-tooltip
            v-if="uiStore.dark && email.content"
            :content="forceLightEmail ? $t('readerDarkMode') : $t('readerLightPaper')"
            placement="bottom"
          >
            <button type="button" class="reader-btn" :class="{ 'is-active': forceLightEmail }" @click="forceLightEmail = !forceLightEmail">
              <Icon :icon="forceLightEmail ? 'lucide:moon' : 'lucide:sun'" width="15" height="15" />
            </button>
          </el-tooltip>

          <el-tooltip
            v-if="mode === 'pane'"
            :content="uiStore.readingExpanded ? $t('exitExpandRead') : $t('expandRead')"
            placement="bottom"
          >
            <button type="button" class="reader-btn" @click="uiStore.readingExpanded = !uiStore.readingExpanded">
              <Icon :icon="uiStore.readingExpanded ? 'lucide:minimize-2' : 'lucide:maximize-2'" width="15" height="15" />
            </button>
          </el-tooltip>
        </div>
      </div>

      <el-scrollbar class="cm-reader-scroll">
        <article class="cm-reader-body">
          <!-- AI 提取验证码快捷条 -->
          <div v-if="email.code" class="cm-code-banner">
            <div class="code-banner-left">
              <Icon icon="lucide:shield-check" width="16" height="16" class="code-icon" />
              <span class="code-label">{{ $t('aiCodeDetected') }}</span>
              <span class="code-value cm-mono">{{ email.code }}</span>
            </div>
            <button type="button" class="code-copy-btn" @click="copyText(email.code)">
              <Icon icon="lucide:copy" width="13" height="13" />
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
                  <el-tooltip v-if="sentViaEmail" effect="dark" :content="$t('sentVia', { email: sentViaEmail })">
                    <span class="via-pill">{{ $t('sentViaTag') }}</span>
                  </el-tooltip>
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
          <el-alert v-if="email.status === 3" :closable="false" :title="toMessage(email.message)" class="status-alert" type="error" show-icon />
          <el-alert v-if="email.status === 4" :closable="false" :title="$t('complained')" class="status-alert" type="warning" show-icon />
          <el-alert v-if="email.status === 5" :closable="false" :title="$t('delayed')" class="status-alert" type="warning" show-icon />

          <!-- 正文区域 -->
          <div class="cm-content-frame" v-if="detailLoading">
            <el-skeleton :rows="6" animated />
          </div>
          <div class="cm-content-frame" v-else>
            <ShadowHtml v-if="email.content" class="shadow-html" :html="formatImage(email.content)" :force-light="forceLightEmail" />
            <pre v-else class="plain-text">{{ email.text }}</pre>
          </div>

          <!-- 附件区域 -->
          <section class="cm-att-section" v-if="email.attList?.length > 0">
            <div class="att-header">
              <Icon icon="lucide:paperclip" width="14" height="14" />
              <span>{{ $t('attachments') }}</span>
              <span class="att-count cm-tabular">{{ $t('attCount', { total: email.attList.length }) }}</span>
            </div>
            <div class="att-grid">
              <div class="att-card" v-for="att in email.attList" :key="att.attId">
                <div class="att-icon" @click="showImage(att.key)">
                  <Icon v-bind="getIconByName(att.filename)" />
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
                    <Icon icon="lucide:eye" width="15" height="15" />
                  </button>
                  <a class="att-btn" :href="cvtR2Url(att.key)" download :title="$t('download')">
                    <Icon icon="lucide:download" width="15" height="15" />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </article>
      </el-scrollbar>
    </template>

    <el-image-viewer
      v-if="showPreview"
      :url-list="srcList"
      show-progress
      @close="showPreview = false"
    />
  </div>
</template>

<script setup>
import ShadowHtml from '@/components/shadow-html/index.vue';
import { computed, reactive, ref, watch, onMounted, onUnmounted } from "vue";
import { useRouter } from 'vue-router';
import { emailDelete, emailRead } from "@/request/email.js";
import { allEmailDelete } from "@/request/all-email.js";
import { starAdd, starCancel } from "@/request/star.js";
import { Icon } from "@iconify/vue";
import { useEmailStore } from "@/store/email.js";
import { useAccountStore } from "@/store/account.js";
import { useSettingStore } from "@/store/setting.js";
import { useUiStore } from "@/store/ui.js";
import { formatDetailDate } from "@/utils/day.js";
import { getExtName, formatBytes } from "@/utils/file-utils.js";
import { cvtR2Url, toOssDomain } from "@/utils/convert.js";
import { getIconByName } from "@/utils/icon-utils.js";
import { useI18n } from "vue-i18n";
import { EmailUnreadEnum } from "@/enums/email-enum.js";

const props = defineProps({
  mode: {
    type: String,
    default: 'pane' // 'pane' | 'page'
  },
  emailData: {
    type: Object,
    default: null
  },
  delType: {
    type: String,
    default: 'logic' // 'logic' | 'physics'
  },
  showStar: {
    type: Boolean,
    default: true
  },
  showReply: {
    type: Boolean,
    default: true
  },
  showUnread: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['deleted', 'back']);

const { t } = useI18n();
const uiStore = useUiStore();
const settingStore = useSettingStore();
const accountStore = useAccountStore();
const emailStore = useEmailStore();
const router = useRouter();

const showPreview = ref(false);
const forceLightEmail = ref(false);
const srcList = reactive([]);
let readRequesting = false;

const rawEmail = computed(() => {
  if (props.mode === 'page') return emailStore.contentData.email;
  return props.emailData;
});

const email = computed(() => {
  const cur = rawEmail.value;
  if (!cur?.emailId) return null;
  return emailStore.detailMap[cur.emailId] || cur;
});

const hasEmail = computed(() => Boolean(email.value?.emailId));

const detailLoading = computed(() => {
  if (!email.value?.emailId) return false;
  return !emailStore.detailMap[email.value.emailId] && !email.value.content && !email.value.text;
});

const deletePerm = computed(() => props.delType === 'physics' ? 'all-email:delete' : 'email:delete');

const senderInitial = computed(() => {
  const label = email.value?.name || email.value?.sendEmail || '?';
  return label.trim()[0]?.toUpperCase() || '?';
});

const ccText = computed(() => formateReceive(email.value?.cc));

const sentViaEmail = computed(() => {
  const raw = String(email.value?.senderEmail || '').trim();
  if (!raw) return '';
  const matched = raw.match(/<([^>]+)>/);
  const address = (matched ? matched[1] : raw).trim();
  if (!address || address.toLowerCase() === String(email.value?.sendEmail || '').trim().toLowerCase()) return '';
  return address;
});

function tryMarkRead() {
  const shouldMark = props.mode === 'page' ? emailStore.contentData.showUnread : props.showUnread;
  if (!shouldMark || readRequesting) return;
  const current = email.value;
  if (!current?.emailId || current.unread !== EmailUnreadEnum.UNREAD) return;

  const full = emailStore.detailMap[current.emailId];
  const detailReady = !!full || !!(current.content || current.text);
  if (!detailReady) return;

  readRequesting = true;
  const emailId = current.emailId;
  current.unread = EmailUnreadEnum.READ;
  if (rawEmail.value) rawEmail.value.unread = EmailUnreadEnum.READ;
  if (emailStore.detailMap[emailId]) {
    emailStore.detailMap[emailId].unread = EmailUnreadEnum.READ;
  }
  emailStore.markListRead(emailId);
  emailRead([emailId]).finally(() => {
    readRequesting = false;
  });
}

watch(
  () => [
    email.value?.emailId,
    email.value?.content,
    email.value?.text,
    emailStore.detailMap[email.value?.emailId]
  ],
  () => tryMarkRead(),
  { flush: 'post' }
);

watch(() => accountStore.currentAccountId, () => {
  if (props.mode === 'page') {
    handleBack();
  }
});

onMounted(() => {
  tryMarkRead();
  if (props.mode === 'page') {
    window.addEventListener('keydown', handleKeyDown);
  }
});

onUnmounted(() => {
  if (props.mode === 'page') {
    emailStore.contentData.showUnread = false;
    window.removeEventListener('keydown', handleKeyDown);
  }
  readRequesting = false;
});

function handleKeyDown(event) {
  if (event.key !== 'Escape') return;
  if (showPreview.value) return;
  if (document.querySelector('.el-message-box')) return;
  const writeBox = document.querySelector('.write-box');
  if (writeBox && writeBox.offsetParent !== null) return;
  handleBack();
}

function openReply() {
  if (!email.value) return;
  uiStore.writerRef?.openReply(email.value);
}

function openForward() {
  if (!email.value) return;
  uiStore.writerRef?.openForward(email.value);
}

function toMessage(message) {
  try {
    return message ? JSON.parse(message).message : '';
  } catch {
    return message || '';
  }
}

function formatImage(content) {
  content = content || '';
  const domain = settingStore.settings.r2Domain;
  return content.replace(/{{domain}}/g, toOssDomain(domain) + '/');
}

function showImage(key) {
  if (!isImage(key)) return;
  const url = cvtR2Url(key);
  srcList.length = 0;
  srcList.push(url);
  showPreview.value = true;
}

function isImage(filename) {
  return ['png', 'jpg', 'jpeg', 'bmp', 'gif', 'jfif', 'webp'].includes(getExtName(filename));
}

function formateReceive(recipient) {
  if (!recipient) return '';
  try {
    const parsed = typeof recipient === 'string' ? JSON.parse(recipient) : recipient;
    return Array.isArray(parsed) ? parsed.map(item => item.address).join(', ') : '';
  } catch {
    return '';
  }
}

async function copyText(text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
  } catch {
    ElMessage({ message: t('copyFailMsg'), type: 'error', plain: true });
  }
}

function changeStar() {
  if (!email.value) return;
  const target = email.value;
  if (target.isStar) {
    target.isStar = 0;
    if (rawEmail.value) rawEmail.value.isStar = 0;
    starCancel(target.emailId).then(() => {
      emailStore.cancelStarEmailId = target.emailId;
      setTimeout(() => (emailStore.cancelStarEmailId = 0));
      emailStore.starScroll?.deleteEmail([target.emailId]);
    }).catch(() => {
      target.isStar = 1;
      if (rawEmail.value) rawEmail.value.isStar = 1;
    });
  } else {
    target.isStar = 1;
    if (rawEmail.value) rawEmail.value.isStar = 1;
    starAdd(target.emailId).then(() => {
      emailStore.addStarEmailId = target.emailId;
      setTimeout(() => (emailStore.addStarEmailId = 0));
      emailStore.starScroll?.addItem(target);
    }).catch(() => {
      target.isStar = 0;
      if (rawEmail.value) rawEmail.value.isStar = 0;
    });
  }
}

function handleBack() {
  if (props.mode === 'page') {
    router.back();
  } else {
    emit('back');
  }
}

function handleDelete() {
  if (!email.value) return;
  const emailId = email.value.emailId;
  ElMessageBox.confirm(t('delEmailConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    const req = props.delType === 'physics' ? allEmailDelete(emailId) : emailDelete(emailId);
    req.then(() => {
      ElMessage({ message: t('delSuccessMsg'), type: 'success', plain: true });
      emailStore.deleteIds = [emailId];
      emit('deleted', emailId);
      if (props.mode === 'page') {
        router.back();
      }
    });
  }).catch(() => {});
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
    font-size: 22px;
    flex-shrink: 0;
    cursor: pointer;
    display: flex;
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
</style>
