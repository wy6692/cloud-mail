<template>
  <div class="cm-main-stage">
    <router-view class="main-view" v-slot="{ Component, route }">
      <Transition :css="false" mode="out-in" @enter="onRouteEnter" @leave="onRouteLeave">
        <keep-alive :include="['email','all-email','send','sys-setting','star','user','role','analysis','reg-key','draft']">
          <component :is="Component" :key="route.name" />
        </keep-alive>
      </Transition>
    </router-view>
  </div>
</template>

<script setup>
import { h, watch } from "vue";
import { notification } from "ant-design-vue";
import { gsap } from "gsap";
import { useUiStore } from "@/store/ui.js";
import { useSettingStore } from "@/store/setting.js";
import { prefersReducedMotion } from "@/utils/motion.js";

const settingStore = useSettingStore();
const uiStore = useUiStore();

function onRouteEnter(el, done) {
  if (prefersReducedMotion()) {
    done();
    return;
  }
  gsap.fromTo(
    el,
    { opacity: 0, y: 6 },
    {
      opacity: 1,
      y: 0,
      duration: 0.2,
      ease: "power2.out",
      clearProps: "transform,opacity",
      onComplete: done,
    }
  );
}

function onRouteLeave(el, done) {
  if (prefersReducedMotion()) {
    done();
    return;
  }
  gsap.to(el, {
    opacity: 0,
    duration: 0.1,
    ease: "power1.in",
    onComplete: done,
  });
}

watch(() => uiStore.changeNotice, () => {
  const s = settingStore.settings;
  showNotice({
    notice: s.notice,
    noticeWidth: s.noticeWidth,
    noticeTitle: s.noticeTitle,
    noticeContent: s.noticeContent,
    noticeType: s.noticeType,
    noticeDuration: s.noticeDuration,
    noticePosition: s.noticePosition,
  });
});

watch(() => uiStore.changePreview, () => {
  showNotice(uiStore.previewData);
});

function mapPlacement(pos) {
  const map = {
    'top-right': 'topRight',
    'top-left': 'topLeft',
    'bottom-right': 'bottomRight',
    'bottom-left': 'bottomLeft',
  };
  return map[pos] || 'topRight';
}

function showNotice(data) {
  if (data.notice === 1) return;
  const type = ['info', 'success', 'warning', 'error'].includes(data.noticeType) ? data.noticeType : 'open';
  notification.destroy();
  notification[type]({
    message: data.noticeTitle || 'FousMail',
    description: h('div', { innerHTML: data.noticeContent || '' }),
    duration: data.noticeDuration ? Number(data.noticeDuration) / 1000 : 0,
    placement: mapPlacement(data.noticePosition),
    style: data.noticeWidth ? { width: `min(${data.noticeWidth}px, calc(100vw - 32px))` } : undefined,
  });
}
</script>

<style lang="scss" scoped>
.cm-main-stage {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--cm-bg-list);
  overflow: hidden;
}

.main-view {
  flex: 1;
  min-height: 0;
  width: 100%;
  background: var(--cm-bg-list);
}
</style>
