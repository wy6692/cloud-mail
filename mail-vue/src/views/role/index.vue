<template>
  <div class="cm-admin-page">
    <div class="admin-toolbar">
      <div class="toolbar-left">
        <a-button type="primary" @click="openAddRole">
          <span class="btn-ic">
            <Plus :size="15" />
            {{ $t('addRoleTitle') }}
          </span>
        </a-button>
      </div>
      <div class="toolbar-right">
        <a-tooltip :title="$t('refresh')" placement="bottom">
          <a-button @click="refresh">
            <RefreshCw :size="15" />
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <div class="admin-table-wrap">
      <a-table
        row-key="roleId"
        size="middle"
        :columns="columns"
        :data-source="roles"
        :loading="tableLoading"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="role-name-cell">
              <span class="role-title">{{ record.name }}</span>
              <a-tag v-if="record.isDefault" color="processing">{{ $t('default') }}</a-tag>
            </div>
          </template>

          <template v-else-if="column.key === 'sort'">
            <span class="cm-tabular">{{ record.sort }}</span>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-dropdown :trigger="['click']">
              <a-button size="small">
                <span class="btn-ic">
                  {{ $t('action') }}
                  <ChevronDown :size="13" />
                </span>
              </a-button>
              <template #overlay>
                <a-menu>
                  <a-menu-item @click="openRoleSet(record)">
                    <span class="menu-ic"><Pencil :size="14" />{{ $t('change') }}</span>
                  </a-menu-item>
                  <a-menu-item @click="setDef(record)">
                    <span class="menu-ic"><CheckCircle2 :size="14" />{{ $t('default') }}</span>
                  </a-menu-item>
                  <a-menu-divider />
                  <a-menu-item danger @click="delRole(record)">
                    <span class="menu-ic"><Trash2 :size="14" />{{ $t('delete') }}</span>
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal
      v-model:open="roleFormShow"
      :width="520"
      :confirm-loading="permLoading"
      :ok-text="$t('save')"
      :cancel-text="$t('cancel')"
      centered
      @ok="roleFormClick"
      @cancel="resetForm"
    >
      <template #title>
        <div class="role-modal-title">
          <span>{{ dialogType.title }}</span>
          <a-popover placement="bottom" :overlay-style="{ maxWidth: '340px' }">
            <template #title>{{ t('featDesc') }}</template>
            <template #content>
              <div class="popover-section">
                <strong>{{ t('emailInterception') }}</strong>
                <p>{{ t('emailInterceptionDesc') }}</p>
              </div>
              <div class="popover-section">
                <strong>{{ t('availableDomains') }}</strong>
                <p>{{ t('availableDomainsDesc') }}</p>
              </div>
            </template>
            <Info :size="15" class="info-icon" />
          </a-popover>
        </div>
      </template>

      <div class="modal-stack">
        <a-input v-model:value="form.name" :maxlength="12" :placeholder="$t('roleName')" @press-enter="roleFormClick" />
        <a-input v-model:value="form.description" :maxlength="30" :placeholder="$t('description')" @press-enter="roleFormClick" />
        <a-select
          v-model:value="form.banEmail"
          mode="tags"
          :open="false"
          :token-separators="[',', '，']"
          :placeholder="$t('emailInterception')"
          style="width: 100%"
          @change="sanitizeBanEmail"
        />
        <a-select
          v-model:value="form.availDomain"
          mode="multiple"
          :options="domainOptions"
          :placeholder="$t('availableDomains')"
          style="width: 100%"
        />
        <div class="inline-row">
          <span class="inline-label">{{ $t('order') }}</span>
          <a-input-number v-model:value="form.sort" :min="0" :max="9999" style="width: 120px" />
          <a-radio-group v-model:value="expand" size="small" button-style="solid" style="margin-left: auto" @change="onExpandToggle">
            <a-radio-button :value="true">{{ $t('expand') }}</a-radio-button>
            <a-radio-button :value="false">{{ $t('collapse') }}</a-radio-button>
          </a-radio-group>
        </div>

        <div class="perm-tree-box">
          <a-tree
            checkable
            :selectable="false"
            :tree-data="treeList"
            :field-names="{ key: 'permId', title: 'name', children: 'children' }"
            v-model:checkedKeys="checkedKeys"
            v-model:expandedKeys="expandedKeys"
            @check="onTreeCheck"
          >
            <template #title="nodeData">
              <div class="perm-node-row">
                <span>{{ nodeData.name }}</span>
                <span v-if="nodeData.permKey === 'email:send'" class="perm-inline-ctrl" @click.stop>
                  <a-input-number
                    v-if="form.sendType === 'day' || form.sendType === 'count'"
                    v-model:value="form.sendCount"
                    :min="0"
                    :max="99999"
                    size="small"
                    style="width: 82px"
                  />
                  <a-select
                    v-model:value="form.sendType"
                    size="small"
                    style="width: 88px"
                    :options="[
                      { label: $t('total'), value: 'count' },
                      { label: $t('daily'), value: 'day' },
                      { label: $t('internal'), value: 'internal' },
                      { label: $t('btnBan'), value: 'ban' },
                    ]"
                  />
                </span>
                <span v-if="nodeData.permKey === 'account:add'" class="perm-inline-ctrl" @click.stop>
                  <a-input-number
                    v-model:value="form.accountCount"
                    :min="0"
                    :max="99999"
                    size="small"
                    style="width: 82px"
                  />
                </span>
              </div>
            </template>
          </a-tree>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, defineOptions, reactive, ref } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { Plus, RefreshCw, ChevronDown, Pencil, CheckCircle2, Trash2, Info } from 'lucide-vue-next'
import { roleAdd, roleDelete, rolePermTree, roleRoleList, roleSet, roleSetDef } from '@/request/role.js'
import { useRoleStore } from '@/store/role.js'
import { useUserStore } from '@/store/user.js'
import { useSettingStore } from '@/store/setting.js'
import { isEmail, isDomain } from '@/utils/verify-utils.js'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'role' })

const { domainList } = useSettingStore()
const { t } = useI18n()
const userStore = useUserStore()
const roleStore = useRoleStore()

const roleFormShow = ref(false)
const treeList = ref([])
const roles = ref([])
const permLoading = ref(false)
const tableLoading = ref(false)
const expand = ref(false)
const checkedKeys = ref([])
const expandedKeys = ref([])
let chooseRole = {}

const dialogType = reactive({ title: '', type: '' })

const form = reactive({
  name: '',
  description: '',
  banEmail: [],
  sendType: 'count',
  sendCount: 0,
  accountCount: 0,
  sort: 0,
  isDefault: 0,
  availDomain: [],
})

const domainOptions = computed(() =>
  (domainList || []).map((domain) => {
    const clean = domain.replace(/^@/, '')
    return { label: clean, value: clean }
  })
)

const columns = computed(() => [
  { title: t('role'), key: 'name', minWidth: 200 },
  { title: t('order'), key: 'sort', width: 100 },
  { title: t('description'), dataIndex: 'description', key: 'description', ellipsis: true },
  { title: t('tabSetting'), key: 'action', width: 110, fixed: 'right' },
])

refresh()
rolePermTree().then((tree) => {
  treeList.value = tree || []
})

function collectAllKeys(nodes, acc = []) {
  for (const n of nodes || []) {
    acc.push(n.permId)
    if (n.children?.length) collectAllKeys(n.children, acc)
  }
  return acc
}

function collectLeafSet(nodes, set = new Set()) {
  for (const n of nodes || []) {
    if (n.children?.length) collectLeafSet(n.children, set)
    else set.add(n.permId)
  }
  return set
}

function buildParentMap(nodes, parentId = null, map = new Map()) {
  for (const n of nodes || []) {
    if (parentId !== null) map.set(n.permId, parentId)
    if (n.children?.length) buildParentMap(n.children, n.permId, map)
  }
  return map
}

function expandPermIdsWithAncestors(keys) {
  const parentMap = buildParentMap(treeList.value)
  const result = new Set(keys)
  for (const k of keys) {
    let cur = parentMap.get(k)
    while (cur !== undefined) {
      result.add(cur)
      cur = parentMap.get(cur)
    }
  }
  return Array.from(result)
}

function onTreeCheck(keys) {
  checkedKeys.value = Array.isArray(keys) ? keys : keys.checked || []
}

function onExpandToggle() {
  expandedKeys.value = expand.value ? collectAllKeys(treeList.value) : []
}

function sanitizeBanEmail(list) {
  const valid = []
  for (const raw of list || []) {
    const item = String(raw).trim()
    if ((isEmail(item) || isDomain(item) || item === '*') && !valid.includes(item)) {
      valid.push(item)
    }
  }
  form.banEmail = valid
}

function roleFormClick() {
  if (permLoading.value) return
  if (dialogType.type === 'add') addRole()
  else setRole()
}

function setDef(role) {
  roleSetDef(role.roleId).then(() => {
    message.success(t('saveSuccessMsg'))
    getRoleList()
  })
}

function delRole(role) {
  Modal.confirm({
    title: t('delConfirm', { msg: role.name }),
    okText: t('confirm'),
    cancelText: t('cancel'),
    okType: 'danger',
    onOk() {
      return roleDelete(role.roleId).then(() => {
        message.success(t('delSuccessMsg'))
        getRoleList()
        userStore.refreshUserList()
        roleStore.refreshSelect()
      })
    },
  })
}

function setRole() {
  if (!form.name) {
    message.error(t('emptyRoleNameMsg'))
    return
  }
  const params = {
    ...form,
    roleId: chooseRole.roleId,
    permIds: expandPermIdsWithAncestors(checkedKeys.value),
  }
  permLoading.value = true
  roleSet(params)
    .then(() => {
      message.success(t('saveSuccessMsg'))
      const names = roles.value.map((r) => r.name)
      if (!names.includes(params.name)) roleStore.refreshSelect()
      roleFormShow.value = false
      resetForm()
      getRoleList()
    })
    .finally(() => {
      permLoading.value = false
    })
}

function addRole() {
  if (!form.name) {
    message.error(t('emptyRoleNameMsg'))
    return
  }
  const params = {
    ...form,
    permIds: expandPermIdsWithAncestors(checkedKeys.value),
  }
  permLoading.value = true
  roleAdd(params)
    .then(() => {
      message.success(t('addSuccessMsg'))
      roleFormShow.value = false
      resetForm()
      getRoleList()
      roleStore.refreshSelect()
    })
    .finally(() => {
      permLoading.value = false
    })
}

function resetForm() {
  form.name = ''
  form.description = ''
  form.sort = 0
  form.sendType = 'count'
  form.sendCount = 0
  form.accountCount = 0
  form.banEmail = []
  form.availDomain = []
  checkedKeys.value = []
}

function openRoleSet(role) {
  chooseRole = role
  dialogType.title = t('changeRoleTitle')
  dialogType.type = 'set'
  form.sort = role.sort
  form.name = role.name
  form.description = role.description
  form.sendType = role.sendType
  form.sendCount = role.sendCount
  form.accountCount = role.accountCount
  form.banEmail = [...(role.banEmail || [])]
  form.availDomain = [...(role.availDomain || [])]
  const leafSet = collectLeafSet(treeList.value)
  checkedKeys.value = (role.permIds || []).filter((id) => leafSet.has(id))
  roleFormShow.value = true
}

function openAddRole() {
  resetForm()
  dialogType.title = t('addRoleTitle')
  dialogType.type = 'add'
  roleFormShow.value = true
}

function refresh() {
  tableLoading.value = true
  getRoleList()
}

function getRoleList() {
  roleRoleList()
    .then((list) => {
      roles.value = list || []
    })
    .finally(() => {
      tableLoading.value = false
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

.admin-table-wrap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 28px;
}

.role-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.role-title {
  font-weight: 500;
  color: var(--cm-text-primary);
}

.role-modal-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.info-icon {
  color: var(--cm-text-muted);
  cursor: pointer;

  &:hover {
    color: var(--cm-accent);
  }
}

.popover-section {
  font-size: 12.5px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }

  p {
    margin-top: 2px;
    color: var(--cm-text-secondary);
  }
}

.modal-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 6px;
}

.inline-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.inline-label {
  font-size: 13px;
  color: var(--cm-text-secondary);
}

.perm-tree-box {
  max-height: 300px;
  overflow-y: auto;
  padding: 8px 10px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-list);
}

.perm-node-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.perm-inline-ctrl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
