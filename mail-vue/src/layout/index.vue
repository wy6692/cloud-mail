<template>
  <div class="cm-app-shell">
    <div
      class="cm-aside-slot"
      :class="{
        'is-open': uiStore.asideShow,
        'is-mobile': isMobile
      }"
    >
      <Aside />
    </div>

    <div
      v-if="uiStore.asideShow && isMobile"
      class="cm-backdrop"
      @click="uiStore.asideShow = false"
    />

    <div class="cm-workspace-column">
      <Header />
      <Main />
    </div>

    <writer ref="writerRef" />
  </div>
</template>

<script setup>
import Aside from '@/layout/aside/index.vue';
import Header from '@/layout/header/index.vue';
import Main from '@/layout/main/index.vue';
import writer from '@/layout/write/index.vue';
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useUiStore } from "@/store/ui.js";

const uiStore = useUiStore();
const writerRef = ref(null);
const isMobile = ref(window.innerWidth < 1025);

const handleResize = () => {
  const nextMobile = window.innerWidth < 1025;
  if (nextMobile !== isMobile.value) {
    isMobile.value = nextMobile;
    uiStore.asideShow = !nextMobile;
  }
};

onMounted(() => {
  uiStore.writerRef = writerRef;
  isMobile.value = window.innerWidth < 1025;
  uiStore.asideShow = !isMobile.value;
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style lang="scss" scoped>
.cm-app-shell {
  position: fixed;
  inset: 0;
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--cm-bg-list);
}

.cm-aside-slot {
  width: var(--cm-sidebar-w);
  flex-shrink: 0;
  height: 100%;
  transition: width var(--cm-duration) var(--cm-ease), transform var(--cm-duration) var(--cm-ease);
  overflow: hidden;
  z-index: 110;

  &:not(.is-open):not(.is-mobile) {
    width: 0;
  }

  &.is-mobile {
    position: fixed;
    top: 0;
    left: 0;
    width: var(--cm-sidebar-w);
    transform: translateX(-100%);
    box-shadow: var(--cm-shadow-lg);

    &.is-open {
      transform: translateX(0);
    }
  }
}

.cm-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(20, 19, 17, 0.42);
  z-index: 100;
}

.cm-workspace-column {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
