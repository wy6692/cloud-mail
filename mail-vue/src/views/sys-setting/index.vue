<template>
  <div class="cm-sys-settings">
    <div v-if="firstLoading" class="sys-loading">
      <loading />
    </div>

    <template v-else>
      <aside class="sys-nav">
        <div class="sys-nav-head">
          <h2>{{ $t('SystemSettings') }}</h2>
          <span class="ver-badge cm-mono">{{ currentVersion }}</span>
        </div>

        <nav class="sys-nav-list">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            class="sys-nav-item"
            :class="{ 'is-active': activeTab === cat.key }"
            @click="selectTab(cat.key)"
          >
            <Icon :icon="cat.icon" width="15" height="15" class="cat-ic" />
            <span class="cat-label">{{ cat.label }}</span>
            <span v-if="cat.statusDot" class="cat-dot" :class="`is-${cat.statusDot}`" />
          </button>
        </nav>
      </aside>

      <div class="sys-content">
        <el-scrollbar height="100%">
          <div class="sys-content-inner">
            <header class="sys-section-header">
              <h1>{{ currentCategory.label }}</h1>
            </header>

            <SiteSection
              v-if="activeTab === 'site'"
              :setting="setting"
              :saving="settingLoading"
              :before-change="beforeChange"
              :change="change"
              :edit-setting="editSetting"
            />
            <MailSection
              v-else-if="activeTab === 'mail'"
              :setting="setting"
              :saving="settingLoading"
              :before-change="beforeChange"
              :change="change"
              :edit-setting="editSetting"
              :reload-settings="getSettings"
            />
            <StorageSection
              v-else-if="activeTab === 'storage'"
              :setting="setting"
              :saving="settingLoading"
              :edit-setting="editSetting"
            />
            <PushSection
              v-else-if="activeTab === 'push'"
              :setting="setting"
              :saving="settingLoading"
              :edit-setting="editSetting"
            />
            <SecuritySection
              v-else-if="activeTab === 'security'"
              :setting="setting"
              :saving="settingLoading"
              :change="change"
              :edit-setting="editSetting"
            />
            <OAuthSection
              v-else-if="activeTab === 'oauth'"
              :setting="setting"
              :saving="settingLoading"
              :edit-setting="editSetting"
            />
            <AutomationSection
              v-else-if="activeTab === 'automation'"
              :setting="setting"
              :saving="settingLoading"
              :before-change="beforeChange"
              :change="change"
              :edit-setting="editSetting"
            />
            <BrandSection
              v-else-if="activeTab === 'brand'"
              :setting="setting"
              :saving="settingLoading"
              :edit-setting="editSetting"
              :reload-settings="getSettings"
            />
            <OpenApiSection v-else-if="activeTab === 'openapi'" />
          </div>
        </el-scrollbar>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, defineOptions, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { settingQuery, settingSet } from '@/request/setting.js';
import { useSettingStore } from '@/store/setting.js';
import { useAccountStore } from '@/store/account.js';
import { useUserStore } from '@/store/user.js';
import loading from '@/components/loading/index.vue';

import SiteSection from './sections/SiteSection.vue';
import MailSection from './sections/MailSection.vue';
import StorageSection from './sections/StorageSection.vue';
import PushSection from './sections/PushSection.vue';
import SecuritySection from './sections/SecuritySection.vue';
import OAuthSection from './sections/OAuthSection.vue';
import AutomationSection from './sections/AutomationSection.vue';
import BrandSection from './sections/BrandSection.vue';
import OpenApiSection from './sections/OpenApiSection.vue';

defineOptions({ name: 'sys-setting' });

const currentVersion = 'v3.6.1';
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const settingStore = useSettingStore();
const accountStore = useAccountStore();
const userStore = useUserStore();
const { settings: setting } = storeToRefs(settingStore);

const firstLoading = ref(true);
const settingReady = ref(false);
const settingLoading = ref(false);
let backup = '{}';

const validTabs = ['site', 'mail', 'storage', 'push', 'security', 'oauth', 'automation', 'brand', 'openapi'];
const activeTab = ref(validTabs.includes(route.query.tab) ? String(route.query.tab) : 'site');

watch(
  () => route.query.tab,
  (tab) => {
    if (tab && validTabs.includes(String(tab))) {
      activeTab.value = String(tab);
    }
  }
);

function selectTab(key) {
  activeTab.value = key;
  router.replace({ query: { ...route.query, tab: key } });
}

const hasSendChannel = computed(() =>
  Boolean(setting.value.hasCfEmail || Object.keys(setting.value.resendTokens || {}).length > 0)
);

const hasStorage = computed(() =>
  Boolean(setting.value.r2Domain || setting.value.bucket || setting.value.hasR2)
);

const categories = computed(() => [
  { key: 'site', label: t('catSite'), icon: 'lucide:globe' },
  { key: 'mail', label: t('catMail'), icon: 'lucide:mail-check', statusDot: hasSendChannel.value ? 'ok' : 'warn' },
  { key: 'storage', label: t('catStorage'), icon: 'lucide:hard-drive', statusDot: hasStorage.value ? 'ok' : 'warn' },
  { key: 'push', label: t('catPush'), icon: 'lucide:bell-ring' },
  { key: 'security', label: t('catSecurity'), icon: 'lucide:shield-alert', statusDot: setting.value.siteKey ? 'ok' : '' },
  { key: 'oauth', label: t('catOauth'), icon: 'lucide:key-square' },
  { key: 'automation', label: t('catAutomation'), icon: 'lucide:sparkles', statusDot: setting.value.aiCode === 0 ? 'ok' : '' },
  { key: 'brand', label: t('catBrand'), icon: 'lucide:palette' },
  { key: 'openapi', label: t('catOpenApi'), icon: 'lucide:terminal' }
]);

const currentCategory = computed(() =>
  categories.value.find(c => c.key === activeTab.value) || categories.value[0]
);

getSettings();

function getSettings() {
  settingReady.value = false;
  settingQuery().then(settingData => {
    setting.value = settingData;
    settingStore.domainList = settingData.domainList;
    firstLoading.value = false;
    nextTick(() => {
      settingReady.value = true;
    });
  });
}

function backupSetting() {
  backup = JSON.stringify(setting.value);
}

function beforeChange() {
  if (!settingReady.value || settingLoading.value) return false;
  backupSetting();
  return true;
}

function change() {
  if (!settingReady.value) return;
  const settingForm = { ...setting.value };
  delete settingForm.siteKey;
  delete settingForm.secretKey;
  delete settingForm.s3AccessKey;
  delete settingForm.s3SecretKey;
  delete settingForm.tgBotToken;
  delete settingForm.resendTokens;
  editSetting(settingForm, false);
}

function editSetting(settingForm, refreshStatus = true) {
  if (settingLoading.value) return;
  settingLoading.value = true;

  settingSet(settingForm).then(() => {
    ElMessage({ message: t('saveSuccessMsg'), type: 'success', plain: true });
    if (setting.value.manyEmail === 1) {
      accountStore.currentAccountId = userStore.user.account.accountId;
    }
    if (refreshStatus) {
      getSettings();
    }
  }).catch(() => {
    try {
      setting.value = { ...setting.value, ...JSON.parse(backup) };
    } catch {}
  }).finally(() => {
    settingLoading.value = false;
  });
}
</script>

<style scoped lang="scss">
.cm-sys-settings {
  height: 100%;
  width: 100%;
  display: flex;
  background: var(--cm-bg-list);
  overflow: hidden;

  @media (max-width: 900px) {
    flex-direction: column;
  }
}

.sys-loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sys-nav {
  width: 212px;
  flex-shrink: 0;
  border-right: 1px solid var(--cm-border);
  background: var(--cm-bg-surface);
  display: flex;
  flex-direction: column;
  padding: 14px 10px;
  overflow-y: auto;

  @media (max-width: 900px) {
    width: 100%;
    border-right: 0;
    border-bottom: 1px solid var(--cm-border);
    padding: 10px 12px;
  }
}

.sys-nav-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 8px 12px;

  h2 {
    font-size: 14px;
    font-weight: 650;
    color: var(--cm-text-primary);
  }

  .ver-badge {
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--cm-bg-subtle);
    color: var(--cm-text-muted);
    border: 1px solid var(--cm-border);
  }

  @media (max-width: 900px) {
    padding-bottom: 8px;
  }
}

.sys-nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;

  @media (max-width: 900px) {
    flex-direction: row;
    overflow-x: auto;
    gap: 6px;
    padding-bottom: 2px;
  }
}

.sys-nav-item {
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--cm-radius-sm);
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  color: var(--cm-text-secondary);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--cm-duration) var(--cm-ease), color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }

  &.is-active {
    background: var(--cm-accent-soft);
    color: var(--cm-accent);
    font-weight: 600;

    .cat-ic {
      color: var(--cm-accent);
    }
  }

  .cat-ic {
    color: var(--cm-text-muted);
    flex-shrink: 0;
  }

  .cat-label {
    flex: 1;
    white-space: nowrap;
  }

  .cat-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;

    &.is-ok {
      background: var(--cm-success);
    }

    &.is-warn {
      background: var(--cm-warning);
    }
  }

  @media (max-width: 900px) {
    width: auto;
    flex-shrink: 0;
    border: 1px solid var(--cm-border);
  }
}

.sys-content {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.sys-content-inner {
  max-width: 800px;
  margin: 0 auto;
  padding: 22px 26px 48px;

  @media (max-width: 767px) {
    padding: 16px 14px 36px;
  }
}

.sys-section-header {
  margin-bottom: 14px;

  h1 {
    font-size: 18px;
    font-weight: 650;
    color: var(--cm-text-primary);
    letter-spacing: -0.015em;
  }
}
</style>
