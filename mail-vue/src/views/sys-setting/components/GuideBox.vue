<template>
  <div class="cm-guide-box" :class="{ 'is-open': open }">
    <button type="button" class="guide-toggle" @click="open = !open">
      <div class="guide-toggle-left">
        <BookOpenText :size="14" class="guide-ic" />
        <span>{{ title }}</span>
      </div>
      <ChevronUp v-if="open" :size="14" class="guide-arrow" />
      <ChevronDown v-else :size="14" class="guide-arrow" />
    </button>
    <div v-if="open" class="guide-content">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { BookOpenText, ChevronUp, ChevronDown } from 'lucide-vue-next'

const props = defineProps({
  title: { type: String, required: true },
  defaultOpen: { type: Boolean, default: false },
})

const open = ref(props.defaultOpen)
</script>

<style scoped lang="scss">
.cm-guide-box {
  margin-top: 12px;
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-list);
  overflow: hidden;

  &.is-open {
    border-color: var(--cm-accent-border);
  }
}

.guide-toggle {
  width: 100%;
  padding: 9px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--cm-accent);
  cursor: pointer;
  text-align: left;

  &:hover {
    background: var(--cm-bg-hover);
  }
}

.guide-toggle-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  line-height: 1.2;
}

.guide-arrow {
  color: var(--cm-text-muted);
}

.guide-content {
  padding: 12px 14px 14px;
  border-top: 1px solid var(--cm-border-subtle);
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--cm-text-secondary);

  :deep(ol),
  :deep(ul) {
    padding-left: 18px;
    margin: 6px 0;
  }

  :deep(ol) {
    list-style: decimal;
  }

  :deep(ul) {
    list-style: disc;
  }

  :deep(li) {
    margin-bottom: 4px;
  }

  :deep(code) {
    font-family: var(--cm-font-mono);
    font-size: 11.5px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-text-primary);
  }

  :deep(pre) {
    margin: 8px 0 0;
    padding: 10px 12px;
    border-radius: var(--cm-radius-sm);
    background: var(--cm-bg-sidebar);
    border: 1px solid var(--cm-border);
    font-family: var(--cm-font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--cm-text-primary);
    overflow-x: auto;
    white-space: pre;
  }
}
</style>
