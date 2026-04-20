<template>
  <div class="stats-view">
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.projectCount || 0 }}</div>
            <div class="stat-label">项目总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.memberCount || 0 }}</div>
            <div class="stat-label">人员总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.planCount || 0 }}</div>
            <div class="stat-label">计划任务数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.fileCount || 0 }}</div>
            <div class="stat-label">文件总数</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ stats.dataCount || 0 }}</div>
            <div class="stat-label">数据总数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value" style="color:#f56c6c;">{{ stats.projectHealthStats?.riskProjectCount || 0 }}</div>
            <div class="stat-label">风险项目数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value" style="color:#e6a23c;">{{ stats.projectHealthStats?.stagnationProjectCount || 0 }}</div>
            <div class="stat-label">停滞项目数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value" style="color:#67c23a;">{{ stats.issueQualityStats?.overdueIssueCount || 0 }}</div>
            <div class="stat-label">到期未关闭问题</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">项目状态分布</div>
          </template>
          <div ref="statusChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">任务完成情况</div>
          </template>
          <div ref="taskChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">文件类型分布</div>
          </template>
          <div ref="fileChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">项目计划统计</div>
          </template>
          <div ref="planChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">人员项目参与</div>
          </template>
          <div ref="memberChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">进度趋势（最近14天）</div>
          </template>
          <div ref="taskDailyChartRef" style="height: 320px;"></div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">延迟分布（未完成任务）</div>
          </template>
          <div ref="delayChartRef" style="height: 320px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">负责人负载（TOP 8）</div>
          </template>
          <div ref="responsibleLoadChartRef" style="height: 320px;"></div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              工时完成情况（按阶段）
              <div class="card-subheader">
                工时完成率：{{
                  stats.effortStats?.completionRate != null ? stats.effortStats.completionRate.toFixed(1) : 0
                }}%
              </div>
            </div>
          </template>
          <div ref="effortByPhaseChartRef" style="height: 320px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              质量交付（问题状态分布）
              <div class="card-subheader">
                已解决率：{{
                  stats.issueQualityStats?.resolvedRate != null ? stats.issueQualityStats.resolvedRate.toFixed(1) : 0
                }}%
              </div>
            </div>
          </template>
          <div ref="issueStatusChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import { statsApi } from '@/api'

const stats = ref({})
const statusChartRef = ref(null)
const memberChartRef = ref(null)
const taskChartRef = ref(null)
const fileChartRef = ref(null)
const planChartRef = ref(null)
const taskDailyChartRef = ref(null)
const delayChartRef = ref(null)
const responsibleLoadChartRef = ref(null)
const effortByPhaseChartRef = ref(null)
const issueStatusChartRef = ref(null)

let statusChart = null
let memberChart = null
let taskChart = null
let fileChart = null
let planChart = null
let taskDailyChart = null
let delayChart = null
let responsibleLoadChart = null
let effortByPhaseChart = null
let issueStatusChart = null

const loadStats = async () => {
  try {
    stats.value = await statsApi.getStats()
    nextTick(() => {
      initStatusChart()
      initMemberChart()
      initTaskChart()
      initFileChart()
      initPlanChart()
      initTaskDailyChart()
      initDelayChart()
      initResponsibleLoadChart()
      initEffortByPhaseChart()
      initIssueStatusChart()
    })
  } catch (error) {
  }
}

const baseGradient = (startColor, endColor) => {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: startColor },
    { offset: 1, color: endColor }
  ])
}

const handleResize = () => {
  statusChart?.resize()
  memberChart?.resize()
  taskChart?.resize()
  fileChart?.resize()
  planChart?.resize()
  taskDailyChart?.resize()
  delayChart?.resize()
  responsibleLoadChart?.resize()
  effortByPhaseChart?.resize()
  issueStatusChart?.resize()
}

const initStatusChart = () => {
  if (!statusChartRef.value) return
  
  statusChart = echarts.init(statusChartRef.value)
  
  const data = stats.value.statusStats || []
  const option = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [
      {
        name: '项目状态',
        type: 'pie',
        radius: ['40%', '70%'],
        data: data.map(item => ({
          value: item.count,
          name: item.status
        })),
        label: {
          show: false
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }
  
  statusChart.setOption(option)
}

const initMemberChart = () => {
  if (!memberChartRef.value) return
  
  memberChart = echarts.init(memberChartRef.value)
  
  const data = stats.value.memberProjectStats || []
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.name),
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '项目数',
        type: 'bar',
        data: data.map(item => item.project_count)
      }
    ]
  }
  
  memberChart.setOption(option)
}

const initTaskChart = () => {
  if (!taskChartRef.value) return
  
  taskChart = echarts.init(taskChartRef.value)
  
  const data = stats.value.taskStats || []
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.completion_status)
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '任务数',
        type: 'bar',
        barWidth: '60%',
        data: data.map(item => ({
          value: item.count
        })),
        itemStyle: {
          color: baseGradient('rgba(64,158,255,0.95)', 'rgba(64,158,255,0.25)')
        }
      }
    ]
  }
  
  taskChart.setOption(option)
}

const initFileChart = () => {
  if (!fileChartRef.value) return
  
  fileChart = echarts.init(fileChartRef.value)
  
  const data = stats.value.fileTypeStats || []
  const option = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [
      {
        name: '文件类型',
        type: 'pie',
        radius: ['40%', '70%'],
        data: data.map(item => ({
          value: item.count,
          name: item.file_type
        })),
        label: {
          show: false
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }
  
  fileChart.setOption(option)
}

const initPlanChart = () => {
  if (!planChartRef.value) return
  
  planChart = echarts.init(planChartRef.value)
  
  const data = stats.value.projectPlanStats || []
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.project_name),
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '计划任务数',
        type: 'bar',
        data: data.map(item => item.task_count)
      }
    ]
  }
  
  planChart.setOption(option)
}

const initTaskDailyChart = () => {
  if (!taskDailyChartRef.value) return

  taskDailyChart = echarts.init(taskDailyChartRef.value)

  const rows = stats.value.taskDailySeries || []
  const orderDays = []
  const dayToRow = new Map()
  for (const r of rows) dayToRow.set(r.day, r)

  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    orderDays.push(d.toISOString().slice(0, 10))
  }

  const totals = orderDays.map((day) => dayToRow.get(day)?.total || 0)
  const completed = orderDays.map((day) => dayToRow.get(day)?.completed || 0)
  const completionRates = orderDays.map((_, idx) => {
    const total = totals[idx]
    return total > 0 ? (completed[idx] / total) * 100 : 0
  })
  const labels = orderDays.map((day) => day.slice(5))

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p0 = params.find(p => p.seriesName === '新增任务')
        const p1 = params.find(p => p.seriesName === '完成率')
        const dayLabel = labels[params[0].dataIndex]
        return `${dayLabel}<br/>新增任务：${p0?.value || 0}<br/>完成率：${(p1?.value || 0).toFixed(1)}%`
      }
    },
    grid: { left: 50, right: 30, top: 55, bottom: 45 },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { rotate: 0 }
    },
    yAxis: [
      { type: 'value', name: '任务数' },
      { type: 'value', name: '完成率%', min: 0, max: 100, axisLabel: { formatter: '{value}%' } }
    ],
    series: [
      {
        name: '新增任务',
        type: 'bar',
        yAxisIndex: 0,
        barWidth: '55%',
        data: totals.map(v => ({ value: v })),
        itemStyle: { color: baseGradient('rgba(64,158,255,0.95)', 'rgba(64,158,255,0.25)') }
      },
      {
        name: '完成率',
        type: 'line',
        yAxisIndex: 1,
        data: completionRates,
        smooth: true,
        symbolSize: 6,
        lineStyle: { width: 3 },
        itemStyle: { color: '#67c23a' }
      }
    ]
  }

  taskDailyChart.setOption(option)
}

const initDelayChart = () => {
  if (!delayChartRef.value) return

  delayChart = echarts.init(delayChartRef.value)

  const rows = stats.value.overdueDelayDistribution || []
  const order = ['<=0', '1-3', '4-7', '8-14', '>14']
  const countByBucket = new Map(rows.map(r => [r.delay_bucket, r.count]))
  const data = order.map((bucket) => countByBucket.get(bucket) || 0)

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const idx = params[0].dataIndex
        return `延迟：${order[idx]}<br/>未完成任务数：${params[0].value}`
      }
    },
    grid: { left: 60, right: 20, top: 55, bottom: 35 },
    xAxis: { type: 'value', name: '任务数' },
    yAxis: {
      type: 'category',
      data: order,
      axisLabel: { interval: 0 }
    },
    series: [
      {
        name: '未完成任务',
        type: 'bar',
        barWidth: '55%',
        data,
        itemStyle: { color: baseGradient('rgba(245,108,108,0.95)', 'rgba(245,108,108,0.25)') },
        label: { show: true, position: 'right', formatter: '{c}' }
      }
    ]
  }

  delayChart.setOption(option)
}

const initResponsibleLoadChart = () => {
  if (!responsibleLoadChartRef.value) return

  responsibleLoadChart = echarts.init(responsibleLoadChartRef.value)

  const rows = stats.value.responsibleLoadStats || []
  const names = rows.map(r => r.responsible_person)
  const notStarted = rows.map(r => r.not_started_count)
  const inProgress = rows.map(r => r.in_progress_count)
  const completed = rows.map(r => r.completed_count)
  const remainingHours = rows.map(r => Number(r.estimated_hours_remaining || 0))

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const idx = params[0].dataIndex
        const name = names[idx]
        const remain = remainingHours[idx]
        const ns = params.find(p => p.seriesName === '未开始')?.value || 0
        const ip = params.find(p => p.seriesName === '进行中')?.value || 0
        const cs = params.find(p => p.seriesName === '已完成')?.value || 0
        return `${name}<br/>未开始：${ns}，进行中：${ip}，已完成：${cs}<br/>剩余工时：${remain}`
      }
    },
    grid: { left: 80, right: 30, top: 55, bottom: 40 },
    xAxis: { type: 'value', name: '任务数' },
    yAxis: {
      type: 'category',
      data: names,
      axisLabel: { interval: 0 }
    },
    series: [
      {
        name: '未开始',
        type: 'bar',
        stack: 'total',
        data: notStarted,
        itemStyle: { color: baseGradient('rgba(230,162,61,0.95)', 'rgba(230,162,61,0.25)') }
      },
      {
        name: '进行中',
        type: 'bar',
        stack: 'total',
        data: inProgress,
        itemStyle: { color: baseGradient('rgba(64,158,255,0.95)', 'rgba(64,158,255,0.25)') }
      },
      {
        name: '已完成',
        type: 'bar',
        stack: 'total',
        data: completed,
        itemStyle: { color: baseGradient('rgba(103,194,59,0.95)', 'rgba(103,194,59,0.25)') }
      }
    ]
  }

  responsibleLoadChart.setOption(option)
}

const initEffortByPhaseChart = () => {
  if (!effortByPhaseChartRef.value) return

  effortByPhaseChart = echarts.init(effortByPhaseChartRef.value)

  const rows = stats.value.effortByPhase || []
  const phases = rows.map(r => r.phase)
  const completed = rows.map(r => Number(r.completedEstimatedHours || 0))
  const estimated = rows.map(r => Number(r.estimatedHours || 0))
  const remaining = rows.map((v, idx) => Math.max(0, estimated[idx] - completed[idx]))

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const idx = params[0].dataIndex
        const phase = phases[idx]
        const comp = params.find(p => p.seriesName === '已完成工时')?.value || 0
        const rem = params.find(p => p.seriesName === '剩余工时')?.value || 0
        return `${phase}<br/>已完成工时：${comp}<br/>剩余工时：${rem}`
      }
    },
    grid: { left: 60, right: 30, top: 55, bottom: 65 },
    xAxis: {
      type: 'category',
      data: phases,
      axisLabel: { rotate: 45, interval: 0 }
    },
    yAxis: { type: 'value', name: '工时' },
    series: [
      {
        name: '已完成工时',
        type: 'bar',
        stack: 'effort',
        barWidth: '55%',
        data: completed,
        itemStyle: { color: baseGradient('rgba(103,194,59,0.95)', 'rgba(103,194,59,0.25)') }
      },
      {
        name: '剩余工时',
        type: 'bar',
        stack: 'effort',
        barWidth: '55%',
        data: remaining,
        itemStyle: { color: baseGradient('rgba(64,158,255,0.95)', 'rgba(64,158,255,0.25)') }
      }
    ]
  }

  effortByPhaseChart.setOption(option)
}

const initIssueStatusChart = () => {
  if (!issueStatusChartRef.value) return

  issueStatusChart = echarts.init(issueStatusChartRef.value)

  const rows = stats.value.issueQualityStats?.issueStatusStats || []
  const option = {
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', left: 'left' },
    series: [
      {
        name: '问题状态',
        type: 'pie',
        radius: ['45%', '75%'],
        data: rows.map(r => ({
          value: r.count,
          name: r.status
        })),
        label: { show: false },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.35)'
          }
        }
      }
    ]
  }

  issueStatusChart.setOption(option)
}

onMounted(() => {
  loadStats()

  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  statusChart?.dispose()
  memberChart?.dispose()
  taskChart?.dispose()
  fileChart?.dispose()
  planChart?.dispose()
  taskDailyChart?.dispose()
  delayChart?.dispose()
  responsibleLoadChart?.dispose()
  effortByPhaseChart?.dispose()
  issueStatusChart?.dispose()
})
</script>

<style scoped>
.stats-view {
  padding: 20px;
}

.stat-card {
  text-align: center;
}

.stat-content {
  padding: 20px;
}

.stat-value {
  font-size: 48px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  font-size: 16px;
  color: #666;
  margin-top: 10px;
}

.card-header {
  font-weight: bold;
}

.card-subheader {
  font-size: 12px;
  font-weight: normal;
  color: #666;
  margin-top: 6px;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .stats-view {
    padding: 15px;
  }
  
  .stat-value {
    font-size: 42px;
  }
  
  .stat-label {
    font-size: 14px;
  }
}

@media (max-width: 1440px) {
  .stats-view {
    padding: 12px;
  }
  
  .stat-value {
    font-size: 36px;
  }
  
  .stat-label {
    font-size: 13px;
  }
  
  .stat-content {
    padding: 15px;
  }
}

@media (max-width: 1366px) {
  .stats-view {
    padding: 10px;
  }
  
  .stat-value {
    font-size: 32px;
  }
  
  .stat-label {
    font-size: 12px;
  }
  
  .stat-content {
    padding: 12px;
  }
}

@media (max-width: 1280px) {
  .stats-view {
    padding: 8px;
  }
  
  .stat-value {
    font-size: 28px;
  }
  
  .stat-label {
    font-size: 11px;
  }
  
  .stat-content {
    padding: 10px;
  }
}

@media (max-width: 1024px) {
  .stats-view {
    padding: 6px;
  }
  
  .stat-value {
    font-size: 24px;
  }
  
  .stat-label {
    font-size: 10px;
  }
  
  .stat-content {
    padding: 8px;
  }
}
</style>
