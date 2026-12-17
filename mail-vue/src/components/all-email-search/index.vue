<template>
  <div ref="searchRef" class="all-email-search">
    <button
      type="button"
      class="search-trigger"
      :class="{ active: visible, 'has-value': !!savedSearchSummary }"
      :aria-label="t('searchMail')"
      :aria-expanded="visible"
      @click="openSearch"
    >
      <Search :size="15" class="search-icon" />
      <span class="search-placeholder-text" :title="savedSearchSummary">
        {{ savedSearchSummary || t('searchMail') }}
      </span>
      <span v-if="savedSearchSummary" class="search-clear" @click.stop="handleReset">
        <X :size="13" />
      </span>
    </button>

    <a-button
      class="mobile-search-btn"
      type="text"
      size="small"
      :aria-label="t('searchMail')"
      :aria-expanded="visible"
      @click="openSearch"
    >
      <Search :size="17" />
    </a-button>

    <Transition name="search-panel-fade" @after-enter="focusInputOnDesktop">
      <div v-if="visible" class="search-panel" @click.stop>
        <div class="search-input-row">
          <Search :size="15" class="search-input-icon" />
          <a-input
            ref="inputRef"
            v-model:value="searchText"
            :bordered="false"
            allow-clear
            autocomplete="off"
            :placeholder="searchPlaceholder"
            @press-enter="handleSearch"
          />
        </div>

        <div class="search-body">
          <div class="search-section">
            <div class="search-label">{{ t('searchType') }}</div>
            <a-radio-group v-model:value="searchType" button-style="solid" size="small" class="search-options">
              <a-radio-button
                v-for="option in searchOptions"
                :key="option.type"
                :value="option.type"
              >
                {{ option.label }}
              </a-radio-button>
            </a-radio-group>
          </div>

          <div class="search-section">
            <div class="search-label">{{ t('mailStatus') }}</div>
            <a-radio-group v-model:value="mailStatus" button-style="solid" size="small" class="search-options">
              <a-radio-button
                v-for="option in statusOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </a-radio-button>
            </a-radio-group>
          </div>

          <div class="search-date-range">
            <div class="search-date-field">
              <div class="search-label">{{ t('searchDateFrom') }}</div>
              <a-date-picker
                v-model:value="startDate"
                value-format="YYYY-MM-DD"
                :placeholder="t('searchStartDate')"
                :input-read-only="true"
                style="width: 100%"
              />
            </div>
            <div class="search-date-field">
              <div class="search-label">{{ t('searchDateTo') }}</div>
              <a-date-picker
                v-model:value="endDate"
                value-format="YYYY-MM-DD"
                :placeholder="t('searchEndDate')"
                :input-read-only="true"
                :disabled-date="disableEndDate"
                style="width: 100%"
              />
            </div>
          </div>
        </div>

        <div class="search-actions">
          <a-button size="small" @click="handleReset">{{ t('reset') }}</a-button>
          <a-button size="small" type="primary" @click="handleSearch">{{ t('search') }}</a-button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Search, X } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useAllEmailStore } from '@/store/all-email.js'

const { t } = useI18n()
const emit = defineEmits(['search', 'reset'])
const allEmailStore = useAllEmailStore()

const searchOptions = computed(() => [
  { label: t('subject'), type: 'subject' },
  { label: t('sender'), type: 'sender' },
  { label: t('searchSenderAddress'), type: 'senderAddress' },
  { label: t('user'), type: 'user' },
  { label: t('selectEmail'), type: 'account' },
])

const statusOptions = computed(() => [
  { label: t('all'), value: 'all' },
  { label: t('received'), value: 'receive' },
  { label: t('sent'), value: 'send' },
  { label: t('selectDeleted'), value: 'delete' },
  { label: t('noRecipientTitle'), value: 'noone' },
])

const searchRef = ref(null)
const inputRef = ref(null)
const searchText = ref('')
const searchType = ref('subject')
const mailStatus = ref('all')
const startDate = ref('')
const endDate = ref('')
const visible = ref(false)

const selectedSearchOption = computed(() =>
  searchOptions.value.find((option) => option.type === searchType.value)
)

const savedSearchSummary = computed(() => {
  const params = allEmailStore.searchParams
  const parts = []
  const text = params.text?.trim()
  const fieldKeys = {
    subject: 'searchSummarySubject',
    sender: 'searchSummarySender',
    senderAddress: 'searchSummarySenderAddress',
    user: 'searchSummaryUser',
    account: 'searchSummaryAccount',
  }

  if (text) {
    parts.push(`${t(fieldKeys[params.type] || fieldKeys.subject)}:${text}`)
  }
  if (params.status && params.status !== 'all') {
    parts.push(statusOptions.value.find((option) => option.value === params.status)?.label || '')
  }
  if (params.startDate && params.endDate) {
    parts.push(`${formatSummaryDate(params.startDate)} ${t('searchSummaryRange')} ${formatSummaryDate(params.endDate)}`)
  } else if (params.startDate) {
    parts.push(`${t('searchSummaryAfter')}:${formatSummaryDate(params.startDate)}`)
  } else if (params.endDate) {
    parts.push(`${t('searchSummaryBefore')}:${formatSummaryDate(params.endDate)}`)
  }
  return parts.filter(Boolean).join('\u00a0\u00a0')
})

const searchPlaceholder = computed(() =>
  t('searchMailBy', { field: selectedSearchOption.value?.label || t('subject') })
)

watch(startDate, (value) => {
  if (value && endDate.value && endDate.value < value) {
    endDate.value = ''
  }
})

function openSearch() {
  if (visible.value) {
    closeSearch()
    return
  }
  restoreSavedSearch()
  visible.value = true
}

function focusInputOnDesktop() {
  if (!window.matchMedia('(max-width: 1024px)').matches) {
    inputRef.value?.focus?.()
  }
}

function disableEndDate(current) {
  if (!current || !startDate.value) return false
  return current.format('YYYY-MM-DD') < startDate.value
}

function closeSearch() {
  visible.value = false
  restoreSavedSearch()
}

function restoreSavedSearch() {
  const params = allEmailStore.searchParams
  searchText.value = params.text || ''
  searchType.value = searchOptions.value.some((option) => option.type === params.type)
    ? params.type
    : 'subject'
  mailStatus.value = statusOptions.value.some((option) => option.value === params.status)
    ? params.status
    : 'all'
  startDate.value = toLocalSearchDate(params.startDate)
  endDate.value = toLocalSearchDate(params.endDate)
}

function toLocalSearchDate(dateValue) {
  if (!dateValue) return ''
  const date = new Date(`${dateValue.replace(' ', 'T')}Z`)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatSummaryDate(dateValue) {
  return toLocalSearchDate(dateValue)
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape' && visible.value) {
    closeSearch()
  }
}

function handleDocumentClick(event) {
  const target = event.target
  const isDatePickerPopup = target?.closest?.('.ant-picker-dropdown')
  if (!visible.value || searchRef.value?.contains(target) || isDatePickerPopup) {
    return
  }
  closeSearch()
}

function formatSearchDate(dateValue, endOfDay = false) {
  if (!dateValue) return ''
  const [year, month, day] = dateValue.split('-').map(Number)
  const localDate = new Date(
    year,
    month - 1,
    day,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0
  )
  return localDate.toISOString().slice(0, 19).replace('T', ' ')
}

function handleSearch() {
  allEmailStore.setSearchParams({
    text: searchText.value.trim(),
    type: searchType.value,
    status: mailStatus.value,
    startDate: formatSearchDate(startDate.value),
    endDate: formatSearchDate(endDate.value, true),
  })
  emit('search')
  closeSearch()
}

function handleReset() {
  searchText.value = ''
  searchType.value = 'subject'
  mailStatus.value = 'all'
  startDate.value = ''
  endDate.value = ''
  allEmailStore.setSearchParams({
    text: '',
    type: 'subject',
    status: 'all',
    startDate: '',
    endDate: '',
  })
  emit('reset')
  closeSearch()
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick, true)
  document.addEventListener('keydown', handleDocumentKeydown, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick, true)
  document.removeEventListener('keydown', handleDocumentKeydown, true)
})
</script>

<style lang="scss" scoped>
.all-email-search {
  position: relative;
  z-index: 20;
  width: min(440px, 100%);
  height: 32px;

  @media (max-width: 1080px) {
    width: min(340px, 100%);
  }
}

.search-trigger {
  width: 100%;
  height: 32px;
  border-radius: var(--cm-radius-sm);
  border: 1px solid var(--cm-border);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  background: var(--cm-bg-list);
  color: var(--cm-text-muted);
  cursor: text;
  text-align: left;
  transition: border-color var(--cm-duration) var(--cm-ease), background-color var(--cm-duration) var(--cm-ease);

  &:hover,
  &.active {
    border-color: var(--cm-border-strong);
    color: var(--cm-text-secondary);
  }

  &.has-value {
    color: var(--cm-text-primary);
  }
}

.search-icon {
  flex-shrink: 0;
  color: var(--cm-text-muted);
}

.search-placeholder-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.search-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  color: var(--cm-text-muted);
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }
}

.mobile-search-btn {
  display: none;
}

.search-panel {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  min-width: 380px;
  background: var(--cm-bg-elevated);
  border: 1px solid var(--cm-border-strong);
  border-radius: var(--cm-radius-md);
  box-shadow: var(--cm-shadow-lg);
  overflow: hidden;
  z-index: 1001;
}

.search-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--cm-border);
}

.search-input-icon {
  flex-shrink: 0;
  color: var(--cm-text-muted);
}

.search-body {
  padding: 14px 16px 4px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.search-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.search-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--cm-text-secondary);
}

.search-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  :deep(.ant-radio-button-wrapper) {
    border-radius: var(--cm-radius-sm) !important;
    border-inline-start-width: 1px !important;

    &::before {
      display: none !important;
    }
  }
}

.search-date-range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.search-date-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.search-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px 14px;
}

.search-panel-fade-enter-active,
.search-panel-fade-leave-active {
  transition: opacity 0.16s var(--cm-ease), transform 0.16s var(--cm-ease);
}

.search-panel-fade-enter-from,
.search-panel-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 767px) {
  .all-email-search {
    position: static;
    width: 32px;
    flex-shrink: 0;
    margin-left: auto;
  }

  .search-trigger {
    display: none;
  }

  .mobile-search-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
  }

  .search-panel {
    position: fixed;
    top: calc(var(--cm-header-h) + 6px);
    left: 12px;
    right: 12px;
    width: auto;
    min-width: 0;
  }
}
</style>
