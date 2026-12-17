<template>
  <div class="cm-admin-page">
    <div class="admin-toolbar">
      <div class="toolbar-left">
        <a-button type="primary" size="middle" @click="openAdd">
          <span class="btn-ic">
            <Plus :size="15" />
            {{ $t('addUser') }}
          </span>
        </a-button>

        <a-input-search
          v-model:value="params.email"
          :placeholder="$t('searchByEmail')"
          allow-clear
          style="width: 220px"
          @search="search"
        />

        <a-select
          v-model:value="params.status"
          style="width: 110px"
          :options="[
            { label: $t('all'), value: -1 },
            { label: $t('active'), value: 0 },
            { label: $t('banned'), value: 1 },
            { label: $t('deleted'), value: -2 },
          ]"
          @change="search"
        />
      </div>

      <div class="toolbar-right">
        <a-tooltip :title="$t('order')" placement="bottom">
          <a-button @click="changeTimeSort">
            <ArrowDownWideNarrow v-if="params.timeSort === 1" :size="15" />
            <ArrowUpNarrowWide v-else :size="15" />
          </a-button>
        </a-tooltip>
        <a-tooltip :title="$t('refresh')" placement="bottom">
          <a-button @click="refresh">
            <RefreshCw :size="15" />
          </a-button>
        </a-tooltip>
        <a-button
          v-if="selectedRowKeys.length > 0"
          danger
          @click="delUser"
        >
          <span class="btn-ic">
            <Trash2 :size="14" />
            {{ $t('delete') }} ({{ selectedRowKeys.length }})
          </span>
        </a-button>
      </div>
    </div>

    <div class="admin-table-wrap">
      <a-table
        row-key="userId"
        size="middle"
        :columns="columns"
        :data-source="users"
        :loading="tableLoading"
        :scroll="{ x: 860 }"
        :row-selection="{
          selectedRowKeys,
          onChange: (keys) => (selectedRowKeys = keys),
          getCheckboxProps: (record) => ({ disabled: record.type === 0 }),
        }"
        :pagination="{
          current: params.num,
          pageSize: params.size,
          total,
          showSizeChanger: true,
          pageSizeOptions: ['10', '15', '20', '30', '50'],
          showTotal: (tCount) => `${tCount}`,
          onChange: onPageChange,
          onShowSizeChange: onPageChange,
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'email'">
            <div class="email-cell">
              <span class="cm-mono email-text">{{ record.email }}</span>
              <template v-if="oauthPlatform(record)">
                <img v-if="oauthPlatform(record) === 'linuxdo'" src="/image/linuxdo.webp" class="oauth-badge-img" alt="LinuxDo" />
                <svg v-else-if="oauthPlatform(record) === 'google'" class="oauth-badge-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"/>
                  <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"/>
                  <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"/>
                </svg>
                <svg v-else-if="oauthPlatform(record) === 'github'" class="oauth-badge-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.1c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.79 1.07.79 2.15v3.19c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
                </svg>
              </template>
            </div>
          </template>

          <template v-else-if="column.key === 'receive'">
            <span class="cm-tabular">{{ record.receiveEmailCount + record.delReceiveEmailCount }}</span>
          </template>

          <template v-else-if="column.key === 'send'">
            <span class="cm-tabular">{{ record.sendEmailCount + record.delSendEmailCount }}</span>
          </template>

          <template v-else-if="column.key === 'account'">
            <span class="cm-tabular">{{ record.accountCount + record.delAccountCount }}</span>
          </template>

          <template v-else-if="column.key === 'createTime'">
            <span class="cm-tabular">{{ tzDayjs(record.createTime).format('YYYY-MM-DD HH:mm') }}</span>
          </template>

          <template v-else-if="column.key === 'status'">
            <a-tag v-if="record.isDel === 1">{{ $t('deleted') }}</a-tag>
            <a-tag v-else-if="record.status === 0" color="processing">{{ $t('active') }}</a-tag>
            <a-tag v-else-if="record.status === 1" color="error">{{ $t('banned') }}</a-tag>
          </template>

          <template v-else-if="column.key === 'role'">
            <span>{{ toRoleName(record.type) }}</span>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-button v-if="record.type === 0 && userStore.user.type !== 0" size="small" disabled>
              {{ $t('action') }}
            </a-button>
            <a-dropdown v-else :trigger="['click']">
              <a-button size="small">
                <span class="btn-ic">
                  {{ $t('action') }}
                  <ChevronDown :size="13" />
                </span>
              </a-button>
              <template #overlay>
                <a-menu>
                  <a-menu-item @click="openSetPwd(record)">
                    <span class="menu-ic"><KeyRound :size="14" />{{ $t('chgPwd') }}</span>
                  </a-menu-item>
                  <a-menu-item @click="openSetType(record)">
                    <span class="menu-ic"><Shield :size="14" />{{ $t('perm') }}</span>
                  </a-menu-item>
                  <template v-if="record.type !== 0">
                    <a-menu-item v-if="record.isDel !== 1" @click="setStatus(record)">
                      <span class="menu-ic">
                        <Ban v-if="record.status === 0" :size="14" />
                        <RefreshCw v-else :size="14" />
                        {{ setStatusName(record) }}
                      </span>
                    </a-menu-item>
                    <a-menu-item v-else @click="restore(record)">
                      <span class="menu-ic"><RefreshCw :size="14" />{{ $t('restore') }}</span>
                    </a-menu-item>
                  </template>
                  <a-menu-item @click="openAccountList(record.userId)">
                    <span class="menu-ic"><Mail :size="14" />{{ $t('account') }}</span>
                  </a-menu-item>
                  <a-menu-item @click="openDetails(record)">
                    <span class="menu-ic"><UserIcon :size="14" />{{ $t('details') }}</span>
                  </a-menu-item>
                  <template v-if="record.type !== 0">
                    <a-menu-divider />
                    <a-menu-item danger @click="delOneUser(record)">
                      <span class="menu-ic"><Trash2 :size="14" />{{ $t('delete') }}</span>
                    </a-menu-item>
                  </template>
                </a-menu>
              </template>
            </a-dropdown>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 修改密码 -->
    <a-modal
      v-model:open="setPwdShow"
      :title="$t('changePassword')"
      :width="380"
      :confirm-loading="settingLoading"
      :ok-text="$t('save')"
      :cancel-text="$t('cancel')"
      centered
      @ok="updatePwd"
      @cancel="resetUserForm"
    >
      <div class="modal-stack">
        <a-input-password
          v-model:value="userForm.password"
          :placeholder="$t('newPassword')"
          autocomplete="new-password"
          @press-enter="updatePwd"
        />
      </div>
    </a-modal>

    <!-- 修改角色权限 -->
    <a-modal
      v-model:open="setTypeShow"
      :title="$t('changePerm')"
      :width="380"
      :confirm-loading="settingLoading"
      :ok-text="$t('save')"
      :cancel-text="$t('cancel')"
      :ok-button-props="{ disabled: userForm.type === 0 }"
      centered
      @ok="setType"
      @cancel="resetUserForm"
    >
      <div class="modal-stack">
        <a-input v-if="userForm.type === 0" :value="$t('admin')" disabled />
        <a-select
          v-else
          v-model:value="userForm.type"
          style="width: 100%"
          :options="roleList.map((r) => ({ label: r.name, value: r.roleId }))"
        />
      </div>
    </a-modal>

    <!-- 新增用户 -->
    <a-modal
      v-model:open="showAdd"
      :title="$t('addUser')"
      :width="420"
      :confirm-loading="addLoading"
      :ok-text="$t('add')"
      :cancel-text="$t('cancel')"
      centered
      @ok="submit"
      @cancel="resetAddForm"
    >
      <div class="modal-stack">
        <a-input
          v-model:value="addForm.email"
          :placeholder="$t('emailAccount')"
          autocomplete="off"
          @press-enter="submit"
        >
          <template #addonAfter>
            <a-select
              v-model:value="addForm.suffix"
              :options="domainList.map((d) => ({ label: d, value: d }))"
              :dropdown-match-select-width="false"
              style="min-width: 112px"
            />
          </template>
        </a-input>
        <a-input-password v-model:value="addForm.password" :placeholder="$t('password')" @press-enter="submit" />
        <a-select
          v-model:value="addForm.type"
          :placeholder="$t('perm')"
          style="width: 100%"
          :options="roleList.map((r) => ({ label: r.name, value: r.roleId }))"
        />
      </div>
    </a-modal>

    <!-- 用户邮箱列表弹窗 -->
    <a-modal
      v-model:open="accountShow"
      :title="t('userAccount')"
      :width="520"
      :footer="null"
      centered
      @cancel="resetAccountList"
    >
      <a-table
        row-key="accountId"
        size="small"
        :data-source="accountList"
        :loading="accountLoading"
        :columns="accountColumns"
        :scroll="{ y: 340 }"
        :pagination="{
          current: accountParams.num,
          pageSize: accountParams.size,
          total: accountParams.total,
          size: 'small',
          onChange: accountCurChange,
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'email'">
            <span class="cm-mono">{{ record.email }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag v-if="record.isDel === 0" color="processing">{{ $t('active') }}</a-tag>
            <a-tag v-else>{{ $t('deleted') }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button size="small" danger type="link" @click="deleteAccount(record)">
              {{ $t('delete') }}
            </a-button>
          </template>
        </template>
      </a-table>
    </a-modal>

    <!-- 用户详情抽屉 -->
    <a-drawer
      v-model:open="detailsShow"
      :title="t('userDetails')"
      :width="400"
    >
      <div class="details-list" v-if="userDetails.userId">
        <div v-if="userDetails.platform || userDetails.username" class="oauth-profile">
          <a-avatar :src="userDetails.avatar" :size="36" />
          <div class="oauth-meta">
            <div class="oauth-name">{{ userDetails.username }}</div>
            <a-tag v-if="userDetails.trustLevel != null" color="success">
              {{ $t('trustLevel') }}: {{ userDetails.trustLevel }}
            </a-tag>
          </div>
        </div>

        <div class="detail-row">
          <span class="detail-key">{{ $t('emailAccount') }}</span>
          <span class="detail-val cm-mono">{{ userDetails.email }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('tabRole') }}</span>
          <span class="detail-val">{{ toRoleName(userDetails.type) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('tabStatus') }}</span>
          <span class="detail-val">
            <a-tag v-if="userDetails.isDel === 1">{{ $t('deleted') }}</a-tag>
            <a-tag v-else-if="userDetails.status === 0" color="processing">{{ $t('active') }}</a-tag>
            <a-tag v-else-if="userDetails.status === 1" color="error">{{ $t('banned') }}</a-tag>
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('tabRegisteredAt') }}</span>
          <span class="detail-val cm-tabular">{{ tzDayjs(userDetails.createTime).format('YYYY-MM-DD HH:mm') }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('registrationIp') }}</span>
          <span class="detail-val cm-mono">{{ userDetails.createIp || $t('unknown') }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('recentIP') }}</span>
          <span class="detail-val cm-mono">{{ userDetails.activeIp || $t('unknown') }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('recentActivity') }}</span>
          <span class="detail-val cm-tabular">
            {{ userDetails.activeTime ? tzDayjs(userDetails.activeTime).format('YYYY-MM-DD') : $t('unknown') }}
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('loginDevice') }}</span>
          <span class="detail-val">{{ userDetails.device || $t('unknown') }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('loginSystem') }}</span>
          <span class="detail-val">{{ userDetails.os || $t('unknown') }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">{{ $t('browserLogin') }}</span>
          <span class="detail-val">{{ userDetails.browser || $t('unknown') }}</span>
        </div>
        <div class="detail-row" v-if="userDetails.sendAction">
          <span class="detail-key">{{ $t('sendEmail') }}</span>
          <span class="detail-val send-quota-val">
            <span class="cm-tabular">{{ formatSendCount(userDetails) }}</span>
            <a-tag v-if="userDetails.sendAction.hasPerm">{{ formatSendType(userDetails) }}</a-tag>
            <a-button
              v-if="userDetails.sendAction.hasPerm && userDetails.sendAction.sendCount"
              size="small"
              type="link"
              @click="resetSendCount(userDetails)"
            >
              {{ $t('reset') }}
            </a-button>
          </span>
        </div>
      </div>
    </a-drawer>
  </div>
</template>

<script setup>
import { computed, defineOptions, reactive, ref, watch } from 'vue'
import { message, Modal } from 'ant-design-vue'
import {
  Plus,
  RefreshCw,
  Trash2,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
  KeyRound,
  Shield,
  Ban,
  Mail,
  User as UserIcon,
} from 'lucide-vue-next'
import {
  userList,
  userDelete,
  userSetPwd,
  userSetStatus,
  userSetType,
  userAdd,
  userRestSendCount,
  userRestore,
  userDeleteAccount,
  userAllAccount,
} from '@/request/user.js'
import { roleSelectUse } from '@/request/role.js'
import { tzDayjs } from '@/utils/day.js'
import { useSettingStore } from '@/store/setting.js'
import { isEmail } from '@/utils/verify-utils.js'
import { useRoleStore } from '@/store/role.js'
import { useUserStore } from '@/store/user.js'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'user' })

const { t } = useI18n()
const roleStore = useRoleStore()
const userStore = useUserStore()
const settingStore = useSettingStore()

const users = ref([])
const total = ref(0)
const selectedRowKeys = ref([])
const tableLoading = ref(true)
const roleList = reactive([])
const domainList = computed(() => settingStore.domainList || [])

const showAdd = ref(false)
const addLoading = ref(false)
const setTypeShow = ref(false)
const setPwdShow = ref(false)
const settingLoading = ref(false)
const accountShow = ref(false)
const accountLoading = ref(false)
const detailsShow = ref(false)
const userDetails = ref({})
const accountList = ref([])
let chooseUser = {}

const params = reactive({
  email: '',
  num: 1,
  size: 15,
  timeSort: 0,
  status: -1,
})

const addForm = reactive({
  email: '',
  suffix: settingStore.domainList[0] || '',
  password: '',
  type: null,
})

const userForm = reactive({
  password: '',
  type: -1,
  userId: 0,
})

const accountParams = reactive({
  size: 10,
  num: 1,
  total: 0,
  userId: 0,
})

const columns = computed(() => [
  { title: t('tabEmailAddress'), key: 'email', minWidth: 220, ellipsis: true },
  { title: t('tabReceived'), key: 'receive', width: 90 },
  { title: t('tabSent'), key: 'send', width: 90 },
  { title: t('tabMailboxes'), key: 'account', width: 90 },
  { title: t('tabRegisteredAt'), key: 'createTime', width: 155 },
  { title: t('tabStatus'), key: 'status', width: 92 },
  { title: t('tabRole'), key: 'role', width: 130, ellipsis: true },
  { title: t('tabSetting'), key: 'action', width: 100, fixed: 'right' },
])

const accountColumns = computed(() => [
  { title: t('emailAccount'), key: 'email', ellipsis: true },
  { title: t('tabStatus'), key: 'status', width: 88 },
  { title: t('action'), key: 'action', width: 80 },
])

const paramsStored = localStorage.getItem('user-params')
if (paramsStored) {
  try {
    const localParams = JSON.parse(paramsStored)
    params.num = localParams.num || 1
    params.size = localParams.size || 15
    params.timeSort = localParams.timeSort || 0
    params.status = localParams.status ?? -1
  } catch {}
}

watch(
  () => params,
  () => localStorage.setItem('user-params', JSON.stringify(params)),
  { deep: true }
)

watch(
  () => roleStore.refresh,
  () => loadRoles()
)

watch(
  () => userStore.refreshList,
  () => getUserList(false)
)

loadRoles()
getUserList()

function loadRoles() {
  roleSelectUse().then((list) => {
    roleList.length = 0
    roleList.push(...list)
  })
}

function oauthPlatform(row) {
  if (row?.platform && ['google', 'github', 'linuxdo'].includes(row.platform)) {
    return row.platform
  }
  if (row?.username) return 'linuxdo'
  return null
}

function toRoleName(type) {
  if (type === 0) return t('admin')
  return roleList.find((role) => role.roleId === type)?.name || ''
}

function setStatusName(user) {
  if (user.isDel === 1) return t('restore')
  return user.status === 0 ? t('btnBan') : t('enable')
}

function formatSendType(user) {
  const map = {
    day: t('daily'),
    count: t('total'),
    ban: t('sendBanned'),
    internal: t('sendInternal'),
  }
  return map[user.sendAction?.sendType] || ''
}

function formatSendCount(user) {
  if (!user.sendAction?.hasPerm) return t('unauthorized')
  if (!user.sendAction?.sendCount) return t('unlimited')
  return `${user.sendCount}/${user.sendAction.sendCount}`
}

function getUserList(showLoading = true) {
  tableLoading.value = showLoading
  const newParams = { ...params }
  if (newParams.status === -2) {
    delete newParams.status
    newParams.isDel = 1
  }
  userList(newParams)
    .then((data) => {
      users.value = data.list || []
      total.value = data.total || 0
      selectedRowKeys.value = []
    })
    .finally(() => {
      tableLoading.value = false
    })
}

function onPageChange(page, pageSize) {
  params.num = page
  params.size = pageSize
  getUserList(true)
}

function search() {
  params.num = 1
  getUserList(true)
}

function changeTimeSort() {
  params.num = 1
  params.timeSort = params.timeSort ? 0 : 1
  getUserList(true)
}

function refresh() {
  params.email = ''
  params.num = 1
  params.status = -1
  params.timeSort = 0
  getUserList(true)
  loadRoles()
}

function openAdd() {
  if (!addForm.suffix && domainList.value.length) addForm.suffix = domainList.value[0]
  showAdd.value = true
}

function resetAddForm() {
  addForm.email = ''
  addForm.password = ''
  addForm.type = null
}

function submit() {
  if (addLoading.value) return
  if (!addForm.email) {
    message.error(t('emptyEmailMsg'))
    return
  }
  if (!isEmail(addForm.email + addForm.suffix)) {
    message.error(t('notEmailMsg'))
    return
  }
  if (!addForm.password) {
    message.error(t('emptyPwdMsg'))
    return
  }
  if (addForm.password.length < 6) {
    message.error(t('pwdLengthMsg'))
    return
  }
  if (!addForm.type) {
    message.error(t('emptyRole'))
    return
  }

  addLoading.value = true
  userAdd({ ...addForm, email: addForm.email + addForm.suffix })
    .then(() => {
      showAdd.value = false
      resetAddForm()
      message.success(t('addSuccessMsg'))
      getUserList(false)
    })
    .finally(() => {
      addLoading.value = false
    })
}

function openSetPwd(user) {
  userForm.userId = user.userId
  userForm.password = ''
  setPwdShow.value = true
}

function updatePwd() {
  if (settingLoading.value) return
  if (!userForm.password) {
    message.error(t('emptyPwdMsg'))
    return
  }
  if (userForm.password.length < 6) {
    message.error(t('pwdLengthMsg'))
    return
  }
  settingLoading.value = true
  userSetPwd({ password: userForm.password, userId: userForm.userId })
    .then(() => {
      setPwdShow.value = false
      resetUserForm()
      message.success(t('saveSuccessMsg'))
    })
    .finally(() => {
      settingLoading.value = false
    })
}

function openSetType(user) {
  chooseUser = user
  userForm.userId = user.userId
  userForm.type = user.type
  setTypeShow.value = true
}

function setType() {
  if (settingLoading.value || userForm.type === 0) return
  settingLoading.value = true
  userSetType({ type: userForm.type, userId: userForm.userId })
    .then(() => {
      chooseUser.type = userForm.type
      setTypeShow.value = false
      resetUserForm()
      message.success(t('saveSuccessMsg'))
    })
    .finally(() => {
      settingLoading.value = false
    })
}

function resetUserForm() {
  userForm.password = ''
  userForm.userId = 0
}

function setStatus(user) {
  const status = user.status ? 0 : 1
  userSetStatus({ status, userId: user.userId }).then(() => {
    user.status = status
    message.success(t('saveSuccessMsg'))
  })
}

function restore(user) {
  Modal.confirm({
    title: t('restoreConfirm', { msg: user.email }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    onOk() {
      return userRestore(user.userId, 0).then(() => {
        user.isDel = 0
        message.success(t('restoreSuccessMsg'))
      })
    },
  })
}

function delUser() {
  if (!selectedRowKeys.value.length) return
  Modal.confirm({
    title: t('delUsersConfirm'),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return userDelete(selectedRowKeys.value).then(() => {
        message.success(t('delSuccessMsg'))
        getUserList(false)
      })
    },
  })
}

function delOneUser(user) {
  Modal.confirm({
    title: t('delConfirm', { msg: user.email }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return userDelete([user.userId]).then(() => {
        message.success(t('delSuccessMsg'))
        getUserList(false)
      })
    },
  })
}

function openAccountList(userId) {
  accountParams.userId = userId
  accountParams.num = 1
  accountShow.value = true
  getAccountList(true)
}

function getAccountList(showLoading = false) {
  accountLoading.value = showLoading
  userAllAccount(accountParams.userId, accountParams.num, accountParams.size)
    .then(({ list, total: tCount }) => {
      accountList.value = list || []
      accountParams.total = tCount || 0
    })
    .finally(() => {
      accountLoading.value = false
    })
}

function accountCurChange(page) {
  accountParams.num = page
  getAccountList(true)
}

function resetAccountList() {
  accountList.value = []
  accountParams.num = 1
  accountParams.total = 0
}

function deleteAccount(account) {
  Modal.confirm({
    title: t('delConfirm', { msg: account.email }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return userDeleteAccount(account.accountId).then(() => {
        getAccountList(true)
        message.success(t('delSuccessMsg'))
      })
    },
  })
}

function openDetails(user) {
  userDetails.value = user
  detailsShow.value = true
}

function resetSendCount(user) {
  Modal.confirm({
    title: t('reSendConfirm', { msg: user.email }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    onOk() {
      return userRestSendCount(user.userId).then(() => {
        message.success(t('reSuccessMsg'))
        user.sendCount = 0
      })
    },
  })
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
  flex-wrap: wrap;
}

.btn-ic {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  line-height: 1;
}

.menu-ic {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  line-height: 1.2;
}

.admin-table-wrap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 28px;

  @media (max-width: 767px) {
    padding: 12px;
  }
}

.email-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.email-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.oauth-badge-img,
.oauth-badge-svg {
  display: block;
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  border-radius: 50%;
}

.modal-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 6px;
}

.details-list {
  display: flex;
  flex-direction: column;
}

.oauth-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 14px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--cm-border-subtle);
}

.oauth-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.oauth-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--cm-text-primary);
}

.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--cm-border-subtle);
  font-size: 13px;

  &:last-child {
    border-bottom: 0;
  }
}

.detail-key {
  color: var(--cm-text-muted);
  flex-shrink: 0;
}

.detail-val {
  color: var(--cm-text-primary);
  text-align: right;
  word-break: break-all;
}

.send-quota-val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
