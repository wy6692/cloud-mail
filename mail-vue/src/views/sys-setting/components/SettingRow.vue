<template>
  <div class="cm-setting-row" :class="{ 'is-stacked': stacked }">
    <div class="row-text">
      <div class="row-title-line">
        <span class="row-title">{{ title }}</span>
        <span v-if="badge" class="row-badge" :class="`is-${badgeType}`">{{ badge }}</span>
      </div>
      <p v-if="desc" class="row-desc">{{ desc }}</p>
    </div>
    <div class="row-control">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  desc: { type: String, default: '' },
  badge: { type: String, default: '' },
  badgeType: { type: String, default: 'neutral' }, // 'ok' | 'warn' | 'neutral'
  stacked: { type: Boolean, default: false }
});
</script>

<style scoped lang="scss">
.cm-setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--cm-border-subtle);

  &:last-child {
    border-bottom: 0;
  }

  &.is-stacked {
    flex-direction: column;
    gap: 10px;

    .row-control {
      width: 100%;
    }
  }

  @media (max-width: 680px) {
    flex-direction: column;
    gap: 10px;
  }
}

.row-text {
  flex: 1;
  min-width: 0;
}

.row-title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.row-title {
  font-size: 13.5px;
  font-weight: 550;
  color: var(--cm-text-primary);
}

.row-badge {
  font-size: 11px;
  font-weight: 500;
  padding: 1px 7px;
  border-radius: 999px;

  &.is-ok {
    background: var(--cm-success-soft);
    color: var(--cm-success);
  }

  &.is-warn {
    background: var(--cm-warning-soft);
    color: var(--cm-warning);
  }

  &.is-neutral {
    background: var(--cm-bg-subtle);
    color: var(--cm-text-secondary);
  }
}

.row-desc {
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--cm-text-muted);
}

.row-control {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  flex-wrap: wrap;
}
</style>
