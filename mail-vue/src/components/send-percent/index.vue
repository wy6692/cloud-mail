<template>
  <span class="cm-send-percent">
    <Loader2 :size="14" class="spin-ic" />
    <span>{{ value }}%</span>
  </span>
</template>

<script setup>
import { Loader2 } from 'lucide-vue-next';

defineProps({
  value: {
    type: [Number, String],
    default: 0
  }
});
</script>

<style scoped>
.cm-send-percent {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.spin-ic {
  animation: cm-rot 0.8s linear infinite;
}
@keyframes cm-rot {
  to { transform: rotate(360deg); }
}
</style>
