<template>
  <div class="page">
    <div class="header">
      <h2>财务分析</h2>
    </div>

    <div class="tabs">
      <button 
        @click="activeTab = 'month'" 
        :class="{ active: activeTab === 'month' }"
      >
        月度
      </button>
      <button 
        @click="activeTab = 'quarter'" 
        :class="{ active: activeTab === 'quarter' }"
      >
        季度
      </button>
      <button 
        @click="activeTab = 'year'" 
        :class="{ active: activeTab === 'year' }"
      >
        年度
      </button>
    </div>

    <!-- 月度统计 -->
    <div v-if="activeTab === 'month'" class="card">
      <div class="filter-row">
        <select v-model="selectedYear">
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
        </select>
        <select v-model="selectedMonth">
          <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
        </select>
        <button @click="loadMonthlyStats" class="btn-success">查询</button>
      </div>

      <div class="stats-cards">
        <div class="stat-card income">
          <h4>总收入</h4>
          <p>¥{{ monthlyStats.totalIncome?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card expense">
          <h4>已支出场地费</h4>
          <p>¥{{ monthlyStats.settledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card pending">
          <h4>未支出场地费</h4>
          <p>¥{{ monthlyStats.unsettledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card net">
          <h4>净收入</h4>
          <p>¥{{ monthlyStats.netIncome?.toFixed(2) || 0 }}</p>
        </div>
      </div>
    </div>

    <!-- 季度统计 -->
    <div v-if="activeTab === 'quarter'" class="card">
      <div class="filter-row">
        <select v-model="selectedYear">
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
        </select>
        <select v-model="selectedQuarter">
          <option v-for="q in 4" :key="q" :value="q">第{{ q }}季度</option>
        </select>
        <button @click="loadQuarterlyStats" class="btn-success">查询</button>
      </div>

      <div class="stats-cards">
        <div class="stat-card income">
          <h4>总收入</h4>
          <p>¥{{ quarterlyStats.totalIncome?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card expense">
          <h4>已支出场地费</h4>
          <p>¥{{ quarterlyStats.settledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card pending">
          <h4>未支出场地费</h4>
          <p>¥{{ quarterlyStats.unsettledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card net">
          <h4>净收入</h4>
          <p>¥{{ quarterlyStats.netIncome?.toFixed(2) || 0 }}</p>
        </div>
      </div>
    </div>

    <!-- 年度统计 -->
    <div v-if="activeTab === 'year'" class="card">
      <div class="filter-row">
        <select v-model="selectedYear">
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
        </select>
        <button @click="loadYearlyStats" class="btn-success">查询</button>
      </div>

      <div class="stats-cards">
        <div class="stat-card income">
          <h4>总收入</h4>
          <p>¥{{ yearlyStats.totalIncome?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card expense">
          <h4>已支出场地费</h4>
          <p>¥{{ yearlyStats.settledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card pending">
          <h4>未支出场地费</h4>
          <p>¥{{ yearlyStats.unsettledVenueFee?.toFixed(2) || 0 }}</p>
        </div>
        <div class="stat-card net">
          <h4>净收入</h4>
          <p>¥{{ yearlyStats.netIncome?.toFixed(2) || 0 }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { financeService } from '../services/financeService'

const activeTab = ref('month')
const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth() + 1

const selectedYear = ref(currentYear)
const selectedMonth = ref(currentMonth)
const selectedQuarter = ref(Math.ceil(currentMonth / 3))

const monthlyStats = ref({})
const quarterlyStats = ref({})
const yearlyStats = ref({})

const years = computed(() => {
  const arr = []
  for (let i = currentYear - 5; i <= currentYear + 1; i++) {
    arr.push(i)
  }
  return arr
})

async function loadMonthlyStats() {
  monthlyStats.value = await financeService.getMonthlyStatistics(
    selectedYear.value, 
    selectedMonth.value
  )
}

async function loadQuarterlyStats() {
  quarterlyStats.value = await financeService.getQuarterlyStatistics(
    selectedYear.value, 
    selectedQuarter.value
  )
}

async function loadYearlyStats() {
  yearlyStats.value = await financeService.getYearlyStatistics(selectedYear.value)
}

onMounted(() => {
  loadMonthlyStats()
})
</script>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 20px;
}

.tabs button {
  padding: 12px;
  background: white;
  border: 2px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

/* 月度按钮 - 蓝色 */
.tabs button:nth-child(1) {
  background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
  color: white;
  border-color: #1976d2;
}

.tabs button:nth-child(1):hover {
  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(33, 150, 243, 0.4);
}

.tabs button:nth-child(1).active {
  background: linear-gradient(135deg, #1565c0 0%, #0d47a1 100%);
  box-shadow: 0 4px 16px rgba(33, 150, 243, 0.5);
}

/* 季度按钮 - 绿色 */
.tabs button:nth-child(2) {
  background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%);
  color: white;
  border-color: #388e3c;
}

.tabs button:nth-child(2):hover {
  background: linear-gradient(135deg, #388e3c 0%, #2e7d32 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(76, 175, 80, 0.4);
}

.tabs button:nth-child(2).active {
  background: linear-gradient(135deg, #2e7d32 0%, #1b5e20 100%);
  box-shadow: 0 4px 16px rgba(76, 175, 80, 0.5);
}

/* 年度按钮 - 橙色 */
.tabs button:nth-child(3) {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
  color: white;
  border-color: #f57c00;
}

.tabs button:nth-child(3):hover {
  background: linear-gradient(135deg, #f57c00 0%, #e65100 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 152, 0, 0.4);
}

.tabs button:nth-child(3).active {
  background: linear-gradient(135deg, #e65100 0%, #bf360c 100%);
  box-shadow: 0 4px 16px rgba(255, 152, 0, 0.5);
}

.filter-row {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.filter-row select {
  flex: 1;
  margin-bottom: 0;
}

.filter-row button {
  flex-shrink: 0;
}

.stats-cards {
  display: grid;
  gap: 16px;
}

.stat-card {
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  color: white;
}

.stat-card.income {
  background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%);
}

.stat-card.expense {
  background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
}

.stat-card.pending {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
}

.stat-card.net {
  background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
}

.stat-card h4 {
  font-size: 14px;
  margin-bottom: 12px;
  opacity: 0.9;
}

.stat-card p {
  font-size: 28px;
  font-weight: bold;
  margin: 0;
}
</style>
