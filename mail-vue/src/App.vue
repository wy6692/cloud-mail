<template>
  <a-config-provider :locale="antdLocale" :theme="antdTheme">
    <router-view />
  </a-config-provider>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { theme } from 'ant-design-vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import enUS from 'ant-design-vue/es/locale/en_US'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import 'dayjs/locale/en'
import { useSettingStore } from '@/store/setting.js'
import { useUiStore } from '@/store/ui.js'

const settingStore = useSettingStore()
const uiStore = useUiStore()
const { locale } = useI18n()

locale.value = settingStore.lang
dayjs.locale(settingStore.lang === 'en' ? 'en' : 'zh-cn')

watch(
  () => settingStore.lang,
  (lang) => {
    locale.value = lang
    dayjs.locale(lang === 'en' ? 'en' : 'zh-cn')
  }
)

const antdLocale = computed(() => (settingStore.lang === 'zh' ? zhCN : enUS))

const antdTheme = computed(() => {
  const isDark = uiStore.dark
  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: isDark
      ? {
          colorPrimary: '#D46D3E',
          colorInfo: '#D46D3E',
          colorLink: '#E08458',
          colorLinkHover: '#EB9A72',
          colorSuccess: '#4BAA7F',
          colorWarning: '#E0A03E',
          colorError: '#E26060',
          colorBgBase: '#191917',
          colorBgContainer: '#21211E',
          colorBgElevated: '#282824',
          colorBgLayout: '#161614',
          colorBorder: '#363530',
          colorBorderSecondary: '#2B2A26',
          colorText: '#EFEDE7',
          colorTextSecondary: '#B2AEA4',
          colorTextTertiary: '#8B877E',
          borderRadius: 6,
          fontSize: 13.5,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif',
        }
      : {
          colorPrimary: '#C2592B',
          colorInfo: '#C2592B',
          colorLink: '#B54F24',
          colorLinkHover: '#963F1B',
          colorSuccess: '#2A7B58',
          colorWarning: '#BD7B14',
          colorError: '#C73A3A',
          colorBgBase: '#FFFFFF',
          colorBgContainer: '#FFFFFF',
          colorBgElevated: '#FFFFFF',
          colorBgLayout: '#FAFAF8',
          colorBorder: '#E3E1DA',
          colorBorderSecondary: '#EFEDE8',
          colorText: '#1C1B18',
          colorTextSecondary: '#5C5A54',
          colorTextTertiary: '#8A877F',
          borderRadius: 6,
          fontSize: 13.5,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif',
        },
  }
})
</script>
