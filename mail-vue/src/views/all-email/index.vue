<template>
  <div class="email-list-box">
    <emailScroll
      ref="sysEmailScroll"
      :get-emailList="getEmailList"
      :email-delete="allEmailDelete"
      :star-add="starAdd"
      :star-cancel="starCancel"
      :show-star="false"
      show-user-info
      show-status
      actionLeft="4px"
      :show-account-icon="false"
      :time-sort="params.timeSort"
      :item-height="65"
      @jump="jumpContent"
      @refresh-success="onRefreshSuccess"
      @right-search="rightSearch"
      :highlight-text="allEmailStore.searchParams.text"
      :type="'all-email'"
    >
      <template #first>
        <a-tooltip :title="$t('clearEmail')" placement="bottom">
          <button type="button" class="clear-trigger-btn" @click="openBathDelete">
            <Eraser :size="15" />
          </button>
        </a-tooltip>
      </template>
    </emailScroll>

    <a-modal
      v-model:open="showBathDelete"
      :title="$t('clearEmail')"
      :width="380"
      :footer="null"
      centered
      @cancel="closedClear"
    >
      <div class="clear-email">
        <a-input v-model:value="clearParams.sendName" :placeholder="$t('sender')" @press-enter="batchDelete" />
        <a-input v-model:value="clearParams.subject" :placeholder="$t('subject')" @press-enter="batchDelete" />
        <a-input v-model:value="clearParams.sendEmail" :placeholder="$t('sendEmailAddress')" @press-enter="batchDelete" />
        <a-input v-model:value="clearParams.toEmail" :placeholder="$t('toEmail')" @press-enter="batchDelete" />
        <a-range-picker
          v-model:value="clearTime"
          :placeholder="[$t('searchStartDate'), $t('searchEndDate')]"
          style="width: 100%"
        />
        <div class="clear-button">
          <a-select
            v-model:value="clearParams.type"
            style="width: 150px"
            :options="[
              { label: t('equal'), value: 'eq' },
              { label: t('leading'), value: 'left' },
              { label: t('include'), value: 'include' },
            ]"
          />
          <a-button :loading="clearLoading" type="primary" danger style="flex: 1" @click="batchDelete">
            {{ t('clear') }}
          </a-button>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { starAdd, starCancel } from '@/request/star.js'
import emailScroll from '@/components/email-scroll/index.vue'
import { defineOptions, reactive, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { Eraser } from 'lucide-vue-next'
import { useAllEmailStore } from '@/store/all-email.js'
import { useEmailStore } from '@/store/email.js'
import { allEmailList, allEmailDelete, allEmailBatchDelete, allEmailLatest } from '@/request/all-email.js'
import router from '@/router/index.js'
import { useI18n } from 'vue-i18n'
import { toUtc } from '@/utils/day.js'
import { sleep } from '@/utils/time-utils.js'
import { useSettingStore } from '@/store/setting.js'
import { allEmailWs, isAutoRefreshEnabled } from '@/websocket/client.js'

defineOptions({ name: 'all-email' })

const { t } = useI18n()
const emailStore = useEmailStore()
const allEmailStore = useAllEmailStore()
const settingStore = useSettingStore()
const clearTime = ref(null)
const sysEmailScroll = ref({})
const showBathDelete = ref(false)
const clearLoading = ref(false)
let pullTimer = null

onMounted(() => {
  allEmailWs.start({
    isEnabled: () => isAutoRefreshEnabled(settingStore.settings.autoRefresh),
    onMessage: () => schedulePullLatest(),
    onReconnect: () => schedulePullLatest(),
  })
})

onBeforeUnmount(() => {
  if (pullTimer) {
    window.clearTimeout(pullTimer)
    pullTimer = null
  }
  allEmailWs.stop()
})

watch(() => settingStore.settings.autoRefresh, () => {
  allEmailWs.sync()
})

function onRefreshSuccess() {
  allEmailWs.retryNow()
}

const params = reactive({ timeSort: 0 })

const clearParams = reactive({
  subject: '',
  sendEmail: '',
  sendName: '',
  startTime: '',
  toEmail: '',
  endTime: '',
  type: 'eq',
})

function resetClearParams() {
  clearParams.subject = ''
  clearParams.sendEmail = ''
  clearParams.sendName = ''
  clearParams.startTime = ''
  clearParams.toEmail = ''
  clearParams.endTime = ''
}

function closedClear() {
  resetClearParams()
  clearParams.type = 'eq'
  clearTime.value = null
}

watch(
  () => allEmailStore.searchParams,
  () => {
    sysEmailScroll.value.refreshList?.()
  },
  { deep: true }
)

function openBathDelete() {
  showBathDelete.value = true
}

function batchDelete() {
  if (clearLoading.value) return

  if (clearTime.value && clearTime.value.length === 2) {
    clearParams.startTime = toUtc(clearTime.value[0].startOf('day').toDate()).format('YYYY-MM-DD HH:mm:ss')
    clearParams.endTime = toUtc(clearTime.value[1].startOf('day').toDate()).add(1, 'day').format('YYYY-MM-DD HH:mm:ss')
  }

  if (!clearParams.sendEmail && !clearParams.sendName && !clearParams.subject && !clearParams.toEmail && !clearTime.value) {
    showBathDelete.value = false
    return
  }

  Modal.confirm({
    title: t('delAllConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      clearLoading.value = true
      return allEmailBatchDelete(clearParams)
        .then(() => {
          message.success(t('clearSuccess'))
          resetClearParams()
          clearTime.value = null
          showBathDelete.value = false
          sysEmailScroll.value.refreshList?.()
        })
        .finally(() => {
          clearLoading.value = false
        })
    },
  })
}

function rightSearch(type, value) {
  const typeMap = { name: 'sender', user: 'user', account: 'account' }
  allEmailStore.setSearchParams({
    text: value || '',
    type: typeMap[type] || 'subject',
    startDate: '',
    endDate: '',
  })
}

function jumpContent(email) {
  emailStore.contentData.email = emailStore.toContentEmail(email)
  emailStore.contentData.delType = 'physics'
  emailStore.contentData.showStar = false
  emailStore.contentData.showReply = false
  router.push({ name: 'content', params: { mailbox: 'all-mail' } })
}

function getEmailList(emailId, size) {
  const search = allEmailStore.searchParams
  return emailStore.fetchList((full) =>
    allEmailList({
      emailId,
      size,
      full,
      timeSort: params.timeSort,
      type: search.status || 'all',
      text: search.text,
      searchType: search.type,
      startDate: search.startDate,
      endDate: search.endDate,
    })
  )
}

function schedulePullLatest() {
  if (pullTimer) window.clearTimeout(pullTimer)
  pullTimer = window.setTimeout(() => {
    pullTimer = null
    void pullLatest()
  }, 150)
}

async function pullLatest() {
  const latestId = sysEmailScroll.value.latestEmail?.emailId
  if (!latestId && latestId !== 0) return
  if (sysEmailScroll.value.firstLoad) return

  const search = allEmailStore.searchParams
  if (search.text || search.startDate || search.endDate || (search.status && search.status !== 'all' && search.status !== 'receive')) {
    return
  }

  try {
    const curTimeSort = params.timeSort
    const curStatus = search.status
    const list = await allEmailLatest(latestId)
    if (list.length === 0) return
    if (params.timeSort !== curTimeSort || allEmailStore.searchParams.status !== curStatus) return

    emailStore.applyFullList(list)
    for (const email of list) {
      sysEmailScroll.value.addItem(email)
      await sleep(50)
    }
  } catch (e) {
    if (e.code === 401 || e.code === 403) {
      settingStore.settings.autoRefresh = 1
      allEmailWs.sync()
    }
    console.error(e)
  }
}
</script>

<style scoped lang="scss">
.email-list-box {
  height: 100%;
  width: 100%;
  overflow: hidden;
}

.clear-trigger-btn {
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

.clear-email {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 6px;
}

.clear-button {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
