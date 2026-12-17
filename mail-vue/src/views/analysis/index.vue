<template>
  <div v-if="analysisLoading" class="analysis-loading">
    <loading />
  </div>
  <div v-else class="analysis-scroll">
    <div class="analysis" :key="boxKey">
      <SetupChecklist />

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">{{ $t('totalReceived') }}</div>
              <div class="kpi-val cm-tabular">{{ Math.round(receiveData) }}</div>
            </div>
            <div class="kpi-icon"><Inbox :size="18" /></div>
          </div>
          <div class="kpi-meta cm-tabular">
            <span>{{ $t('active') }} <strong>{{ numberCount.normalReceiveTotal }}</strong></span>
            <span>{{ $t('deleted') }} <strong class="is-danger">{{ numberCount.delReceiveTotal }}</strong></span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">{{ $t('totalSent') }}</div>
              <div class="kpi-val cm-tabular">{{ Math.round(sendData) }}</div>
            </div>
            <div class="kpi-icon"><Send :size="18" /></div>
          </div>
          <div class="kpi-meta cm-tabular">
            <span>{{ $t('active') }} <strong>{{ numberCount.normalSendTotal }}</strong></span>
            <span>{{ $t('deleted') }} <strong class="is-danger">{{ numberCount.delSendTotal }}</strong></span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">{{ $t('totalMailboxes') }}</div>
              <div class="kpi-val cm-tabular">{{ Math.round(accountData) }}</div>
            </div>
            <div class="kpi-icon"><Mail :size="18" /></div>
          </div>
          <div class="kpi-meta cm-tabular">
            <span>{{ $t('active') }} <strong>{{ numberCount.normalAccountTotal }}</strong></span>
            <span>{{ $t('deleted') }} <strong class="is-danger">{{ numberCount.delAccountTotal }}</strong></span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">{{ $t('totalUsers') }}</div>
              <div class="kpi-val cm-tabular">{{ Math.round(userData) }}</div>
            </div>
            <div class="kpi-icon"><Users :size="18" /></div>
          </div>
          <div class="kpi-meta cm-tabular">
            <span>{{ $t('active') }} <strong>{{ numberCount.normalUserTotal }}</strong></span>
            <span>{{ $t('deleted') }} <strong class="is-danger">{{ numberCount.delUserTotal }}</strong></span>
          </div>
        </div>
      </div>

      <div class="chart-row">
        <div class="chart-card">
          <div class="chart-title">{{ $t('emailSource') }}</div>
          <div class="chart-canvas sender-pie" />
        </div>
        <div class="chart-card">
          <div class="chart-title">{{ $t('userGrowth') }}</div>
          <div class="chart-canvas increase-line" />
        </div>
      </div>

      <div class="chart-row chart-row--wide">
        <div class="chart-card">
          <div class="chart-title">{{ $t('emailGrowth') }}</div>
          <div class="chart-canvas email-column" />
        </div>
        <div class="chart-card">
          <div class="chart-title">{{ $t('sentToday') }}</div>
          <div class="chart-canvas send-count" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Inbox, Send, Mail, Users } from 'lucide-vue-next'
import { useTransition } from '@vueuse/core'
import { defineOptions, onActivated, onDeactivated, onMounted, onUnmounted, reactive, ref, watch, computed } from 'vue'
import echarts from '@/echarts/index.js'
import dayjs from 'dayjs'
import { analysisEcharts } from '@/request/analysis.js'
import { useUiStore } from '@/store/ui.js'
import { debounce } from 'lodash-es'
import loading from '@/components/loading/index.vue'
import SetupChecklist from '@/components/setup-checklist/index.vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'analysis' })

const { t } = useI18n()
const route = useRoute()
const uiStore = useUiStore()
const receiveTotal = ref(0)
const sendTotal = ref(0)
const accountTotal = ref(0)
const userTotal = ref(0)
const analysisLoading = ref(true)

const numberCount = reactive({
  normalReceiveTotal: 0,
  normalSendTotal: 0,
  normalAccountTotal: 0,
  normalUserTotal: 0,
  delReceiveTotal: 0,
  delSendTotal: 0,
  delAccountTotal: 0,
  delUserTotal: 0,
})

const receiveData = useTransition(receiveTotal, { duration: 1000 })
const sendData = useTransition(sendTotal, { duration: 1000 })
const accountData = useTransition(accountTotal, { duration: 1000 })
const userData = useTransition(userTotal, { duration: 1000 })

const senderData = ref([])
const userLineData = reactive({ xdata: [], sdata: [] })
const emailColumnData = { receiveData: [], sendData: [], daysData: [] }

const topic = computed(() => ({
  color: uiStore.dark ? '#EFEDE7' : '#1C1B18',
  muted: uiStore.dark ? '#8B877E' : '#8A877F',
  background: uiStore.dark ? '#282824' : '#FFFFFF',
  borderColor: uiStore.dark ? '#21211E' : '#FFFFFF',
  scaleLineColor: uiStore.dark ? '#32312C' : '#E3E1DA',
  crossColor: uiStore.dark ? '#5C5A54' : '#A8A59C',
  axisColor: uiStore.dark ? '#6E6B64' : '#9C988F',
  splitLineColor: uiStore.dark ? '#32312C' : '#ECEAE3',
  gaugeSplitLine: uiStore.dark ? '#B2AEA4' : '#5C5A54',
  containerBackground: uiStore.dark ? '#32312C' : '#EAE7DF',
  accent: uiStore.dark ? '#D46D3E' : '#C2592B',
  success: uiStore.dark ? '#4BAA7F' : '#2A7B58',
}))

let daySendTotal = 0
let leaveWidth = 0
let senderPie = null
let increaseLine = null
let emailColumn = null
let sendGauge = null
let first = true
const boxKey = ref(0)
let senderPieLeft = window.innerWidth < 500 ? `${window.innerWidth - 110}` : '72%'
let analysisDark = uiStore.dark

const widthChange = debounce(initPicture, 350, { leading: false, trailing: true })

function handleWindowResize() {
  senderPieLeft = window.innerWidth < 500 ? `${window.innerWidth - 110}` : '72%'
  widthChange()
}

onMounted(() => {
  window.addEventListener('resize', handleWindowResize)
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

  analysisEcharts(timeZone).then((data) => {
    receiveTotal.value = data.numberCount.receiveTotal
    sendTotal.value = data.numberCount.sendTotal
    accountTotal.value = data.numberCount.accountTotal
    userTotal.value = data.numberCount.userTotal
    Object.assign(numberCount, {
      normalReceiveTotal: data.numberCount.normalReceiveTotal,
      normalSendTotal: data.numberCount.normalSendTotal,
      normalAccountTotal: data.numberCount.normalAccountTotal,
      normalUserTotal: data.numberCount.normalUserTotal,
      delReceiveTotal: data.numberCount.delReceiveTotal,
      delSendTotal: data.numberCount.delSendTotal,
      delAccountTotal: data.numberCount.delAccountTotal,
      delUserTotal: data.numberCount.delUserTotal,
    })
    senderData.value = data.receiveRatio.nameRatio.map((item) => ({
      name: item.name || ' ',
      value: item.total,
    }))
    userLineData.xdata = data.userDayCount.map((item) => dayjs(item.date).format('M.D'))
    userLineData.sdata = data.userDayCount.map((item) => item.total)
    emailColumnData.daysData = data.emailDayCount.receiveDayCount.map((item) => dayjs(item.date).format('M.D'))
    emailColumnData.receiveData = data.emailDayCount.receiveDayCount.map((item) => item.total)
    emailColumnData.sendData = data.emailDayCount.sendDayCount.map((item) => item.total)
    daySendTotal = data.daySendTotal
    analysisLoading.value = false
    initPicture()
    first = false
  })
})

onUnmounted(() => {
  window.removeEventListener('resize', handleWindowResize)
  senderPie?.dispose()
  increaseLine?.dispose()
  emailColumn?.dispose()
  sendGauge?.dispose()
})

watch(() => uiStore.asideShow, () => {
  if (window.innerWidth > 1024) widthChange()
})

onActivated(() => {
  if (first) return
  if (window.innerWidth !== leaveWidth && leaveWidth !== 0) {
    widthChange()
  } else if (!senderPie) {
    widthChange()
  } else if (analysisDark !== uiStore.dark) {
    initPicture()
    analysisDark = uiStore.dark
  }
})

onDeactivated(() => {
  leaveWidth = window.innerWidth
})

watch(() => uiStore.dark, () => {
  if (route.name !== 'analysis') return
  analysisDark = uiStore.dark
  initPicture()
})

function initPicture() {
  if (route.name !== 'analysis') return
  boxKey.value++
  setTimeout(() => {
    createSenderPie()
    createIncreaseLine()
    createEmailColumnChart()
    createSendGauge()
  })
}

const measureCtx = document.createElement('canvas').getContext('2d')
measureCtx.font = '12px sans-serif'

function truncateTextByWidth(text, maxWidth = 140) {
  if (measureCtx.measureText(text).width <= maxWidth) return text
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += text[i]
    if (measureCtx.measureText(result + '…').width > maxWidth) {
      return result.slice(0, -1) + '…'
    }
  }
  return text
}

function createSenderPie() {
  const el = document.querySelector('.sender-pie')
  if (!el) return
  senderPie?.dispose()
  senderPie = echarts.init(el)
  senderPie.setOption({
    tooltip: {
      trigger: 'item',
      textStyle: { color: topic.value.color },
      backgroundColor: topic.value.background,
      borderColor: topic.value.scaleLineColor,
      formatter: (params) => `${params.marker} ${params.name}：${params.value} (${params.percent}%)`,
    },
    legend: {
      type: 'scroll',
      orient: 'vertical',
      left: '10',
      top: '16',
      textStyle: { color: topic.value.color },
      formatter: (name) => truncateTextByWidth(name),
    },
    series: [
      {
        data: senderData.value,
        type: 'pie',
        radius: ['42%', '68%'],
        center: [senderPieLeft, '48%'],
        itemStyle: {
          borderRadius: 4,
          borderColor: topic.value.borderColor,
          borderWidth: 2,
        },
        label: { show: false },
        color: ['#C2592B', '#2A7B58', '#BD7B14', '#6E6B64', '#D98A5C', '#4E7B6A'],
      },
    ],
  })
}

function createIncreaseLine() {
  const el = document.querySelector('.increase-line')
  if (!el) return
  increaseLine?.dispose()
  increaseLine = echarts.init(el)
  increaseLine.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        crossStyle: { color: topic.value.crossColor },
        lineStyle: { color: topic.value.crossColor },
      },
      formatter: (params) => {
        let result = ''
        params.forEach((item) => {
          result = `${item.marker} ${t('growthTotalUsers')} ${item.value}`
        })
        return result
      },
      backgroundColor: topic.value.background,
      borderColor: topic.value.scaleLineColor,
      borderWidth: 1,
      textStyle: { color: topic.value.color },
    },
    grid: { top: '12%', right: '20', left: '40', bottom: '32' },
    xAxis: {
      type: 'category',
      data: userLineData.xdata,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: topic.value.axisColor } },
      axisLabel: { color: topic.value.muted },
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
      boundaryGap: [0, 0.1],
      max: (p) => (p.max < 8 ? 10 : undefined),
      axisLabel: { color: topic.value.muted },
      axisLine: { show: false },
      splitLine: { lineStyle: { type: 'dashed', color: topic.value.scaleLineColor } },
    },
    series: [
      {
        data: userLineData.sdata,
        type: 'line',
        smooth: 0.2,
        symbol: 'none',
        lineStyle: { color: topic.value.accent, width: 2.2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(194, 89, 43, 0.24)' },
            { offset: 1, color: 'rgba(194, 89, 43, 0.02)' },
          ]),
        },
        color: [topic.value.accent],
      },
    ],
  })
}

function createEmailColumnChart() {
  const el = document.querySelector('.email-column')
  if (!el) return
  emailColumn?.dispose()
  emailColumn = echarts.init(el)
  emailColumn.setOption({
    tooltip: {
      textStyle: { color: topic.value.color },
      backgroundColor: topic.value.background,
      borderColor: topic.value.scaleLineColor,
      formatter: (params) => `${params.marker} ${params.seriesName}: ${params.value}`,
    },
    legend: {
      data: [t('emailReceived'), t('emailSent')],
      top: '0',
      textStyle: { color: topic.value.color },
    },
    grid: { left: '16', right: '16', bottom: '12', top: '42', containLabel: true },
    xAxis: {
      type: 'category',
      data: emailColumnData.daysData,
      axisTick: { show: false },
      axisLabel: { color: topic.value.muted },
      axisLine: { lineStyle: { color: topic.value.axisColor } },
    },
    yAxis: {
      type: 'value',
      max: (p) => (p.max < 8 ? 10 : undefined),
      axisLabel: { color: topic.value.muted },
      splitLine: { lineStyle: { color: topic.value.splitLineColor } },
      boundaryGap: [0, 0.1],
    },
    series: [
      {
        name: t('emailReceived'),
        type: 'bar',
        stack: 'total',
        barWidth: '54%',
        barMaxWidth: 26,
        data: emailColumnData.receiveData,
        itemStyle: { color: topic.value.accent, borderRadius: [0, 0, 0, 0] },
      },
      {
        name: t('emailSent'),
        type: 'bar',
        stack: 'total',
        data: emailColumnData.sendData,
        itemStyle: { color: topic.value.success, borderRadius: [3, 3, 0, 0] },
      },
    ],
  })
}

function createSendGauge() {
  const el = document.querySelector('.send-count')
  if (!el) return
  sendGauge?.dispose()
  sendGauge = echarts.init(el)
  sendGauge.setOption({
    tooltip: {
      textStyle: { color: topic.value.color },
      backgroundColor: topic.value.background,
      borderColor: topic.value.scaleLineColor,
    },
    series: [
      {
        name: t('sentToday'),
        type: 'gauge',
        max: daySendTotal >= 1000 ? 10000 : daySendTotal >= 100 ? 1000 : 100,
        progress: { show: true, roundCap: true, itemStyle: { color: topic.value.accent } },
        pointer: { itemStyle: { color: topic.value.accent } },
        axisLabel: { color: topic.value.gaugeSplitLine },
        axisLine: { roundCap: true, lineStyle: { color: [[1, topic.value.containerBackground]] } },
        splitLine: { lineStyle: { color: topic.value.gaugeSplitLine } },
        axisTick: { lineStyle: { color: topic.value.axisColor } },
        detail: { valueAnimation: true, formatter: '{value}', color: topic.value.color },
        data: [{ value: daySendTotal, name: t('total'), title: { color: topic.value.muted } }],
      },
    ],
    color: [topic.value.accent],
  })
}
</script>

<style scoped lang="scss">
.analysis-loading,
.analysis-scroll {
  height: 100%;
  background: var(--cm-bg-list);
}

.analysis-scroll {
  overflow-y: auto;
}

.analysis-loading {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.analysis {
  padding: 20px 24px 36px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 767px) {
    padding: 14px 14px 28px;
  }
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
}

.kpi-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kpi-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.kpi-label {
  font-size: 13px;
  color: var(--cm-text-secondary);
}

.kpi-val {
  margin-top: 4px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--cm-text-primary);
}

.kpi-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-accent-soft);
  color: var(--cm-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.kpi-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12.5px;
  color: var(--cm-text-muted);
  padding-top: 10px;
  border-top: 1px solid var(--cm-border-subtle);

  strong {
    color: var(--cm-text-primary);
    font-weight: 600;
    margin-left: 3px;

    &.is-danger {
      color: var(--cm-danger);
    }
  }
}

.chart-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  &--wide {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  }

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;

    &--wide {
      grid-template-columns: 1fr;
    }
  }
}

.chart-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--cm-text-primary);
  margin-bottom: 10px;
}

.chart-canvas {
  width: 100%;
  height: 290px;
}
</style>
