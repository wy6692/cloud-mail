<template>
  <div class="cm-admin-page">
    <div class="admin-toolbar">
      <div class="toolbar-left">
        <a-button type="primary" @click="openAdd">
          <span class="btn-ic">
            <Plus :size="15" />
            {{ $t('addRegKey') }}
          </span>
        </a-button>

        <a-input-search
          v-model:value="params.code"
          :placeholder="$t('searchRegKeyDesc')"
          allow-clear
          style="width: 220px"
          @search="search"
        />
      </div>

      <div class="toolbar-right">
        <a-tooltip :title="$t('refresh')" placement="bottom">
          <a-button @click="refresh">
            <RefreshCw :size="15" />
          </a-button>
        </a-tooltip>
        <a-tooltip :title="$t('clear')" placement="bottom">
          <a-button danger @click="clearNotUse">
            <Eraser :size="15" />
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <div class="regkey-scroll">
      <div v-if="regKeyLoading && regKeyFirst" class="center-state">
        <loading />
      </div>

      <div v-else-if="regKeyData.length === 0" class="center-state">
        <a-empty :description="$t('noCodeFound')" />
      </div>

      <div v-else class="code-grid">
        <div class="code-card" v-for="item in regKeyData" :key="item.regKeyId">
          <div class="code-head">
            <button type="button" class="code-val cm-mono" @click="copyCode(item.code)">
              <span>{{ item.code }}</span>
              <Copy :size="13" class="copy-ic" />
            </button>

            <a-dropdown :trigger="['click']">
              <button type="button" class="more-btn">
                <MoreHorizontal :size="16" />
              </button>
              <template #overlay>
                <a-menu>
                  <a-menu-item @click="copyCode(item.code)">
                    <span class="menu-ic"><Copy :size="14" />{{ $t('copy') }}</span>
                  </a-menu-item>
                  <a-menu-item @click="openHistory(item)">
                    <span class="menu-ic"><History :size="14" />{{ $t('history') }}</span>
                  </a-menu-item>
                  <a-menu-divider />
                  <a-menu-item danger @click="deleteRegKey(item)">
                    <span class="menu-ic"><Trash2 :size="14" />{{ $t('delete') }}</span>
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </div>

          <div class="code-meta">
            <div class="meta-row">
              <span class="meta-label">{{ $t('remainingUses') }}</span>
              <span v-if="item.count" class="meta-num cm-tabular">{{ item.count }}</span>
              <a-tag v-else color="error">{{ $t('exhausted') }}</a-tag>
            </div>
            <div class="meta-row">
              <span class="meta-label">{{ $t('roleDesc') }}</span>
              <a-tag color="processing">{{ item.roleName }}</a-tag>
            </div>
            <div class="meta-row">
              <span class="meta-label">{{ $t('validUntil') }}</span>
              <span v-if="item.expireTime" class="meta-val cm-tabular">{{ formatExpireTime(item.expireTime) }}</span>
              <a-tag v-else color="error">{{ $t('expired') }}</a-tag>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 新建邀请码 -->
    <a-modal
      v-model:open="showAdd"
      :title="$t('addRegKey')"
      :width="400"
      :confirm-loading="addLoading"
      :ok-text="$t('add')"
      :cancel-text="$t('cancel')"
      centered
      @ok="submit"
    >
      <div class="modal-stack">
        <a-input v-model:value="addForm.code" :placeholder="$t('regKey')" @press-enter="submit">
          <template #suffix>
            <button type="button" class="dice-btn" @click.stop="genCode">
              <Dices :size="15" />
            </button>
          </template>
        </a-input>

        <a-select
          v-model:value="addForm.roleId"
          :placeholder="$t('roleDesc')"
          style="width: 100%"
          :options="roleList.map((r) => ({ label: r.name, value: r.roleId }))"
        />

        <a-date-picker
          v-model:value="addForm.expireTime"
          value-format="YYYY-MM-DD"
          :placeholder="$t('validUntil')"
          style="width: 100%"
        />

        <a-input-number
          v-model:value="addForm.count"
          :min="1"
          :max="99999"
          style="width: 100%"
          @press-enter="submit"
        />
      </div>
    </a-modal>

    <!-- 使用记录 -->
    <a-modal
      v-model:open="showRegKeyHistory"
      :title="$t('useHistory')"
      :width="500"
      :footer="null"
      centered
    >
      <a-table
        row-key="userId"
        size="small"
        :loading="historyLoading"
        :data-source="historyList"
        :columns="historyColumns"
        :pagination="false"
        :scroll="{ y: 340 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'email'">
            <span class="cm-mono">{{ record.email }}</span>
          </template>
          <template v-else-if="column.key === 'createTime'">
            <span class="cm-tabular">{{ formatUserCreateTime(record) }}</span>
          </template>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, defineOptions, reactive, ref, watch } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { Plus, RefreshCw, Eraser, Copy, MoreHorizontal, History, Trash2, Dices } from 'lucide-vue-next'
import loading from '@/components/loading/index.vue'
import { useSettingStore } from '@/store/setting.js'
import { roleSelectUse } from '@/request/role.js'
import { useRoleStore } from '@/store/role.js'
import { regKeyAdd, regKeyList, regKeyClearNotUse, regKeyDelete, regKeyHistory } from '@/request/reg-key.js'
import dayjs from 'dayjs'
import { tzDayjs } from '@/utils/day.js'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'reg-key' })

const { t } = useI18n()
const roleStore = useRoleStore()
const settingStore = useSettingStore()

const params = reactive({ code: '' })
const roleList = reactive([])
const addLoading = ref(false)
const showAdd = ref(false)
const regKeyLoading = ref(true)
const regKeyFirst = ref(true)
const showRegKeyHistory = ref(false)
const historyList = ref([])
const historyLoading = ref(false)
const regKeyData = ref([])

const addForm = reactive({
  code: '',
  count: 1,
  roleId: null,
  expireTime: null,
})

const historyColumns = computed(() => [
  { title: t('user'), key: 'email', ellipsis: true },
  { title: t('date'), key: 'createTime', width: 165 },
])

getList(true)
loadRoles()

watch(() => roleStore.refresh, () => loadRoles())

function loadRoles() {
  roleSelectUse().then((list) => {
    roleList.length = 0
    roleList.push(...list)
  })
}

function openHistory(regKey) {
  historyList.value = []
  historyLoading.value = true
  showRegKeyHistory.value = true
  regKeyHistory(regKey.regKeyId)
    .then((list) => {
      historyList.value = list || []
    })
    .finally(() => {
      historyLoading.value = false
    })
}

function formatUserCreateTime(regKey) {
  const createTime = tzDayjs(regKey.createTime)
  const sameYear = createTime.year() === dayjs().year()
  if (settingStore.lang === 'en') {
    return sameYear ? createTime.format('MMM D, HH:mm') : createTime.format('MMM D, YYYY HH:mm')
  }
  return sameYear ? createTime.format('M月D日 HH:mm') : createTime.format('YYYY年M月D日 HH:mm')
}

function toExpireUtc(expireTime) {
  return dayjs(expireTime).add(1, 'day').startOf('day').utc().format('YYYY-MM-DD HH:mm:ss')
}

function formatExpireTime(expireTime) {
  const expireDate = tzDayjs(expireTime).subtract(1, 'second')
  const sameYear = expireDate.year() === dayjs().year()
  if (settingStore.lang === 'en') {
    return sameYear ? expireDate.format('MMM D') : expireDate.format('MMM D, YYYY')
  }
  return sameYear ? expireDate.format('M月D日') : expireDate.format('YYYY年M月D日')
}

function refresh() {
  params.code = ''
  getList(true)
}

function search() {
  getList(true)
}

function getList(showLoading = false) {
  if (showLoading) regKeyLoading.value = true
  regKeyList(params)
    .then((list) => {
      regKeyData.value = list || []
    })
    .finally(() => {
      regKeyLoading.value = false
      regKeyFirst.value = false
    })
}

async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(code)
    message.success(t('copySuccessMsg'))
  } catch {
    message.error(t('copyFailMsg'))
  }
}

function genCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  addForm.code = result
}

function clearNotUse() {
  Modal.confirm({
    title: t('clearRegKey'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return regKeyClearNotUse().then(() => {
        message.success(t('clearSuccess'))
        getList()
      })
    },
  })
}

function submit() {
  if (addLoading.value) return
  if (!addForm.code) {
    message.error(t('emptyRegKeyMsg'))
    return
  }
  if (!addForm.roleId) {
    message.error(t('emptyRole'))
    return
  }
  if (!addForm.expireTime) {
    message.error(t('emptyTimeMsg'))
    return
  }
  if (!addForm.count) {
    message.error(t('emptyCountMsg'))
    return
  }

  addLoading.value = true
  regKeyAdd({ ...addForm, expireTime: toExpireUtc(addForm.expireTime) })
    .then(() => {
      showAdd.value = false
      addForm.code = ''
      message.success(t('addSuccessMsg'))
      getList()
    })
    .finally(() => {
      addLoading.value = false
    })
}

function deleteRegKey(regKey) {
  Modal.confirm({
    title: t('delConfirm', { msg: regKey.code }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return regKeyDelete([regKey.regKeyId]).then(() => {
        getList()
        message.success(t('delSuccessMsg'))
      })
    },
  })
}

function openAdd() {
  genCode()
  showAdd.value = true
}
</script>

<style scoped lang="scss">
.cm-admin-page {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--cm-bg-list);
  overflow: hidden;
}

.admin-toolbar {
  padding: 12px 20px;
  border-bottom: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-ic,
.menu-ic {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  line-height: 1;
}

.regkey-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 20px 32px;
}

.center-state {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.code-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 14px;
}

.code-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: border-color var(--cm-duration) var(--cm-ease);

  &:hover {
    border-color: var(--cm-border-strong);
  }
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.code-val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--cm-text-primary);
  cursor: pointer;

  .copy-ic {
    color: var(--cm-text-muted);
  }

  &:hover {
    color: var(--cm-accent);

    .copy-ic {
      color: var(--cm-accent);
    }
  }
}

.more-btn {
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

.code-meta {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 10px;
  border-top: 1px solid var(--cm-border-subtle);
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
}

.meta-label {
  color: var(--cm-text-muted);
}

.meta-num,
.meta-val {
  color: var(--cm-text-primary);
  font-weight: 500;
}

.modal-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 6px;
}

.dice-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cm-text-muted);
  cursor: pointer;

  &:hover {
    color: var(--cm-accent);
  }
}
</style>
