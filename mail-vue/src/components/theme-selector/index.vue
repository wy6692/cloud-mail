<template>
  <div class="theme-options" role="radiogroup" :aria-label="t('themeStyle')">
    <label
      v-for="option in themeOptions"
      :key="option.label"
      class="theme-card"
      :class="{ 'is-selected': uiStore.dark === option.dark }"
    >
      <span class="theme-preview" :class="{ 'preview-dark': option.dark }" aria-hidden="true">
        <span class="preview-sidebar"><i /><i /><i /></span>
        <span class="preview-list"><i /><i /><i /></span>
        <span class="preview-main"><i /><i /></span>
      </span>
      <span class="theme-caption">
        <span>{{ t(option.label) }}</span>
        <input
          type="radio"
          :name="groupName"
          :value="option.dark"
          :checked="uiStore.dark === option.dark"
          @change="uiStore.setDark(option.dark)"
        >
      </span>
    </label>
  </div>
</template>

<script setup>
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useUiStore } from '@/store/ui.js';

const { t } = useI18n();
const uiStore = useUiStore();
const groupName = useId();
const themeOptions = [
  { label: 'lightTheme', dark: false },
  { label: 'darkTheme', dark: true },
];
</script>

<style scoped lang="scss">
.theme-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 190px));
  gap: 14px;
  width: 100%;
  max-width: 400px;
}

.theme-card {
  min-width: 0;
  padding: 8px;
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-list);
  cursor: pointer;
  transition: border-color var(--cm-duration) var(--cm-ease);

  &:hover,
  &.is-selected {
    border-color: var(--cm-accent);
  }

  &.is-selected {
    box-shadow: 0 0 0 1px var(--cm-accent);
  }
}

.theme-preview {
  display: flex;
  aspect-ratio: 1.7;
  overflow: hidden;
  border: 1px solid #e6e4de;
  border-radius: 5px;
  background: #ffffff;

  i {
    display: block;
    height: 5px;
    border-radius: 2px;
    background: #e2dfd7;
  }

  .preview-sidebar {
    display: grid;
    align-content: start;
    gap: 6px;
    width: 24%;
    padding: 8px 5px;
    background: #f4f3ef;
    border-right: 1px solid #e6e4de;

    i:first-child {
      background: #1f567d;
    }
  }

  .preview-list {
    display: grid;
    align-content: start;
    gap: 6px;
    width: 30%;
    padding: 8px 6px;
    background: #fafaf8;
    border-right: 1px solid #e6e4de;

    i:first-child {
      background: #d4622a;
      width: 65%;
    }
  }

  .preview-main {
    display: grid;
    flex: 1;
    align-content: start;
    gap: 8px;
    padding: 8px 8px;

    i:first-child {
      width: 60%;
    }
  }

  &.preview-dark {
    background: #21211e;
    border-color: #2e2e29;

    i {
      background: #3d3c36;
    }

    .preview-sidebar {
      background: #161614;
      border-right-color: #2e2e29;

      i:first-child {
        background: #5c9cc8;
      }
    }

    .preview-list {
      background: #1c1c19;
      border-right-color: #2e2e29;

      i:first-child {
        background: #e57d47;
      }
    }
  }
}

.theme-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 7px;
  font-size: 13px;
  font-weight: 500;
  color: var(--cm-text-primary);

  input {
    accent-color: var(--cm-accent);
    cursor: pointer;
  }
}
</style>
