<template>
  <div class="box-404">
    <a-result status="404" title="404" :sub-title="$t('error404')">
      <template #extra>
        <a-button type="primary" @click="router.replace({ name: 'layout' })">
          {{ $t('home') }}
        </a-button>
      </template>
    </a-result>
  </div>
</template>

<script setup>
import router from '@/router/index.js'
</script>

<style scoped lang="scss">
.box-404 {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: var(--cm-bg-list);
}
</style>
