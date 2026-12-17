<template>
  <section v-if="canView" class="cm-checklist">
    <div class="checklist-head" @click="collapsed = !collapsed">
      <div class="head-left">
        <span class="head-icon">
          <Icon icon="lucide:list-checks" width="16" height="16" />
        </span>
        <div class="head-title">
          <span>{{ $t('setupChecklistTitle') }}</span>
          <span class="progress-pill cm-tabular">{{ readyCount }} / {{ items.length }}</span>
        </div>
      </div>
      <button type="button" class="collapse-btn">
        <span>{{ collapsed ? $t('expand') : $t('collapse') }}</span>
        <Icon :icon="collapsed ? 'lucide:chevron-down' : 'lucide:chevron-up'" width="14" height="14" />
      </button>
    </div>

    <div v-if="!collapsed" class="checklist-grid">
      <button
        v-for="item in items"
        :key="item.key"
        type="button"
        class="check-card"
        :class="`is-${item.state}`"
        @click="goSetting(item.tab)"
      >
        <div class="card-top">
          <span class="state-dot" :class="`is-${item.state}`">
            <Icon :icon="item.state === 'ready' ? 'lucide:check' : (item.state === 'warn' ? 'lucide:alert-circle' : 'lucide:circle-dashed')" width="13" height="13" />
          </span>
          <span class="card-title">{{ item.title }}</span>
          <Icon icon="lucide:arrow-up-right" width="13" height="13" class="card-arrow" />
        </div>
        <div class="card-status">{{ item.statusText }}</div>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { Icon } from '@iconify/vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useSettingStore } from '@/store/setting.js';
import { settingQuery } from '@/request/setting.js';
import { hasPerm } from '@/perm/perm.js';

const { t } = useI18n();
const router = useRouter();
const settingStore = useSettingStore();
const collapsed = ref(false);
const fullSetting = ref(null);

const canView = computed(() => hasPerm('setting:query'));

onMounted(() => {
  if (!canView.value) return;
  settingQuery().then(data => {
    fullSetting.value = data;
    settingStore.settings = { ...settingStore.settings, ...data };
  }).catch(() => {});
});

const s = computed(() => fullSetting.value || settingStore.settings || {});

const items = computed(() => {
  const cur = s.value;
  const domains = settingStore.domainList || cur.domainList || [];
  const hasSendChannel = Boolean(cur.hasCfEmail || Object.keys(cur.resendTokens || {}).length > 0);
  const hasStorage = Boolean(cur.r2Domain || cur.bucket || cur.hasR2);
  const hasPush = Boolean(cur.tgBotStatus === 0 || cur.webhookStatus === 0 || cur.forwardStatus === 0);
  const hasSecurity = Boolean(cur.siteKey || cur.register === 1 || cur.regKey === 0);

  return [
    {
      key: 'receive',
      tab: 'mail',
      title: t('chkReceiveTitle'),
      state: cur.receive === 0 && domains.length > 0 ? 'ready' : 'warn',
      statusText: cur.receive === 0 ? `${t('chkReady')} · ${domains.join(', ')}` : t('chkReceiveOff')
    },
    {
      key: 'send',
      tab: 'mail',
      title: t('chkSendTitle'),
      state: hasSendChannel && cur.send === 0 ? 'ready' : (hasSendChannel ? 'optional' : 'warn'),
      statusText: hasSendChannel
        ? (cur.send === 0 ? (cur.hasCfEmail ? t('chkSendCfOn') : t('chkSendResendOn')) : t('chkSendSwitchOff'))
        : t('chkSendNone')
    },
    {
      key: 'storage',
      tab: 'storage',
      title: t('chkStorageTitle'),
      state: hasStorage ? 'ready' : 'warn',
      statusText: hasStorage ? t('chkStorageOn') : t('chkStorageNone')
    },
    {
      key: 'ai',
      tab: 'automation',
      title: t('chkAiTitle'),
      state: cur.aiCode === 0 ? 'ready' : 'optional',
      statusText: cur.aiCode === 0 ? t('chkAiOn') : t('chkOptionalOff')
    },
    {
      key: 'security',
      tab: 'security',
      title: t('chkSecurityTitle'),
      state: hasSecurity ? 'ready' : 'warn',
      statusText: cur.siteKey
        ? t('chkSecTurnstile')
        : (cur.register === 1 ? t('chkSecClosedReg') : (cur.regKey === 0 ? t('chkSecRegKey') : t('chkSecOpen')))
    },
    {
      key: 'push',
      tab: 'push',
      title: t('chkPushTitle'),
      state: hasPush ? 'ready' : 'optional',
      statusText: hasPush ? t('chkPushOn') : t('chkOptionalOff')
    }
  ];
});

const readyCount = computed(() => items.value.filter(i => i.state === 'ready').length);

function goSetting(tab) {
  router.push({ name: 'sys-setting', query: { tab } });
}
</script>

<style scoped lang="scss">
.cm-checklist {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;
}

.checklist-head {
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  user-select: none;

  &:hover {
    background: var(--cm-bg-list);
  }
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.head-icon {
  width: 28px;
  height: 28px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-accent-soft);
  color: var(--cm-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.head-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--cm-text-primary);
}

.progress-pill {
  font-size: 11.5px;
  font-weight: 600;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--cm-bg-subtle);
  border: 1px solid var(--cm-border);
  color: var(--cm-accent);
}

.collapse-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  color: var(--cm-text-secondary);
  padding: 4px 8px;
  border-radius: var(--cm-radius-xs);
  flex-shrink: 0;
  cursor: pointer;

  &:hover {
    background: var(--cm-bg-hover);
    color: var(--cm-text-primary);
  }
}

.checklist-grid {
  padding: 0 14px 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
}

.check-card {
  text-align: left;
  padding: 11px 12px;
  border-radius: var(--cm-radius-md);
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-list);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: border-color var(--cm-duration) var(--cm-ease), background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    border-color: var(--cm-accent-border);
    background: var(--cm-bg-surface);

    .card-arrow {
      color: var(--cm-accent);
    }
  }

  &.is-warn {
    border-color: rgba(189, 123, 20, 0.35);
  }
}

.card-top {
  display: flex;
  align-items: center;
  gap: 7px;
}

.state-dot {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.is-ready {
    background: var(--cm-success-soft);
    color: var(--cm-success);
  }

  &.is-warn {
    background: var(--cm-warning-soft);
    color: var(--cm-warning);
  }

  &.is-optional {
    background: var(--cm-bg-hover);
    color: var(--cm-text-muted);
  }
}

.card-title {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: var(--cm-text-primary);
}

.card-arrow {
  color: var(--cm-text-muted);
  flex-shrink: 0;
}

.card-status {
  padding-left: 26px;
  font-size: 12px;
  color: var(--cm-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
