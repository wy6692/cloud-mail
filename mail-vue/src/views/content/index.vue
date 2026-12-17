<template>
  <EmailReader
    mode="page"
    :del-type="emailStore.contentData.delType || 'logic'"
    :show-star="emailStore.contentData.showStar"
    :show-reply="emailStore.contentData.showReply"
    :show-unread="emailStore.contentData.showUnread"
  />
</template>

<script setup>
import EmailReader from '@/components/email-reader/index.vue';
import { useEmailStore } from '@/store/email.js';

defineOptions({
  name: 'content'
});

const emailStore = useEmailStore();
</script>
