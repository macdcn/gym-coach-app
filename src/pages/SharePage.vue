<template>
  <div class="page">
    <div class="header">
      <h2>数据分享</h2>
    </div>

    <!-- 测试工具区域 -->
    <div class="card test-tools">
      <h3>🛠️ 测试工具</h3>
      <div class="tool-container">
        <div class="tool-row-inputs">
          <select v-model="selectedMemberId" class="mock-select">
            <option value="">选择会员</option>
            <option v-for="member in members" :key="member.id" :value="member.id">
              {{ member.name }} (剩余{{ member.remaining_sessions }}节)
            </option>
          </select>
          <input 
            v-model.number="mockCount" 
            type="number" 
            min="1" 
            max="50" 
            placeholder="训练记录数量"
            class="mock-input"
          />
        </div>
        <div class="tool-row-buttons">
          <button @click="generateMockData" class="btn-warning">
            添加训练记录
          </button>
          <button @click="clearAllData" class="btn-danger">
            清除所有数据
          </button>
        </div>
      </div>
    </div>

    <div class="tabs">
      <button 
        @click="activeTab = 'daily'" 
        :class="{ active: activeTab === 'daily' }"
      >
        训练日分享
      </button>
      <button 
        @click="activeTab = 'summary'" 
        :class="{ active: activeTab === 'summary' }"
      >
        课期总结
      </button>
    </div>

    <!-- 训练日分享 -->
    <div v-if="activeTab === 'daily'" class="card">
      <h3>分享当日训练记录</h3>
      
      <select v-model="dailyForm.memberId">
        <option value="">选择会员</option>
        <option v-for="member in members" :key="member.id" :value="member.id">
          {{ member.name }}
        </option>
      </select>

      <input v-model="dailyForm.date" type="date" placeholder="选择日期" />

      <button @click="generateDailyShare" class="btn-success" style="width: 100%;">
        生成分享
      </button>

      <div v-if="dailyHtml" class="preview-section">
        <h4>预览</h4>
        <iframe :srcdoc="dailyHtml" class="preview-frame"></iframe>
        <button @click="shareDailyHtml" class="btn-success" style="width: 100%; margin-top: 12px;">
          分享到微信
        </button>
      </div>
    </div>

    <!-- 课期总结 -->
    <div v-if="activeTab === 'summary'" class="card">
      <h3>生成课期总结报告</h3>
      
      <select v-model="summaryForm.memberId">
        <option value="">选择会员</option>
        <option v-for="member in members" :key="member.id" :value="member.id">
          {{ member.name }}
        </option>
      </select>

      <button @click="generateSummaryShare" class="btn-success" style="width: 100%;">
        生成总结
      </button>

      <div v-if="summaryHtml" class="preview-section">
        <h4>预览</h4>
        <iframe :srcdoc="summaryHtml" class="preview-frame"></iframe>
        <button @click="shareSummaryHtml" class="btn-success" style="width: 100%; margin-top: 12px;">
          分享到微信
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Share } from '@capacitor/share'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { memberService } from '../services/memberService'
import { shareService } from '../services/shareService'

const activeTab = ref('daily')
const members = ref([])
const mockCount = ref(5)
const selectedMemberId = ref('')  // 选择的会员ID

const dailyForm = ref({
  memberId: '',
  date: new Date().toISOString().split('T')[0]
})

const summaryForm = ref({
  memberId: ''
})

const dailyHtml = ref('')
const summaryHtml = ref('')

async function loadMembers() {
  members.value = await memberService.getAllMembers()
}

async function generateDailyShare() {
  if (!dailyForm.value.memberId || !dailyForm.value.date) {
    alert('请选择会员和日期')
    return
  }

  const training = await shareService.getTrainingByDate(
    dailyForm.value.memberId,
    dailyForm.value.date
  )

  if (!training) {
    alert('该日期无训练记录')
    return
  }

  dailyHtml.value = shareService.generateDailyHtml(training)
}

async function generateSummaryShare() {
  if (!summaryForm.value.memberId) {
    alert('请选择会员')
    return
  }

  const data = await shareService.getMemberTermTrainings(summaryForm.value.memberId)

  if (!data || !data.trainings || data.trainings.length === 0) {
    alert('该会员当前课期无训练记录')
    return
  }

  summaryHtml.value = shareService.generateTermSummaryHtml(data)
}

async function shareDailyHtml() {
  try {
    // Web 端直接下载 HTML 文件
    const blob = new Blob([dailyHtml.value], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `training_${dailyForm.value.memberId}_${dailyForm.value.date}.html`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    alert('✅ HTML 文件已下载，请发送给微信好友')
  } catch (error) {
    console.error('分享失败:', error)
    alert('❌ 分享失败，请重试')
  }
}

async function shareSummaryHtml() {
  try {
    // Web 端直接下载 HTML 文件
    const blob = new Blob([summaryHtml.value], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `summary_${summaryForm.value.memberId}_${Date.now()}.html`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    alert('✅ HTML 文件已下载，请发送给微信好友')
  } catch (error) {
    console.error('分享失败:', error)
    alert('❌ 分享失败，请重试')
  }
}

// 生成模拟数据
async function generateMockData() {
  if (!selectedMemberId.value) {
    alert('请选择会员')
    return
  }
  
  if (!mockCount.value || mockCount.value < 1) {
    alert('请输入有效的数量（1-50）')
    return
  }
  
  try {
    const { useDbStore } = await import('../stores/db.js')
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 获取会员信息
    const memberQuery = `
      SELECT m.id, m.name, mt.id as term_id, mt.remaining_sessions, mt.venue_fee_mode
      FROM members m
      INNER JOIN member_terms mt ON m.id = mt.member_id AND mt.is_active = 1
      WHERE m.id = ?
    `
    const memberResult = await db.query(memberQuery, [selectedMemberId.value])
    
    if (!memberResult.values || memberResult.values.length === 0) {
      alert('未找到该会员的活跃课期')
      return
    }
    
    const member = memberResult.values[0]
    
    // 检查剩余课时
    if (member.remaining_sessions < mockCount.value) {
      if (!confirm(`剩余课时仅${member.remaining_sessions}节，小于要添加的${mockCount.value}节。确认继续？`)) {
        return
      }
    }
    
    if (!confirm(`确认为 ${member.name} 添加 ${mockCount.value} 条训练记录？`)) {
      return
    }
    
    const bodyParts = [1, 2, 3, 4, 5] // 胸、背、肩、手臂、臀腿
    const actionsByPart = {
      1: [1, 2, 3, 4, 5],        // 胸部动作
      2: [6, 7, 8, 9, 10, 11],   // 背部动作
      3: [12, 13, 14, 15, 16, 17, 18, 19], // 肩部动作
      4: [20, 21, 22, 23, 24, 25, 26],     // 手臂动作
      5: [27, 28, 29, 30, 31, 32]          // 臀腿动作
    }
    
    // 获取该会员已有的所有训练日期
    const existingDatesQuery = 'SELECT train_date FROM trainings WHERE term_id = ?'
    const existingDatesResult = await db.query(existingDatesQuery, [member.term_id])
    const existingDates = new Set(existingDatesResult.values?.map(d => d.train_date) || [])
    
    // 从今天开始往前生成日期，跳过已存在的日期
    let currentDate = new Date()
    const trainingDates = []
    
    while (trainingDates.length < mockCount.value) {
      const dateStr = currentDate.toISOString().split('T')[0]
      if (!existingDates.has(dateStr)) {
        trainingDates.push(dateStr)
      }
      // 往前推一天
      currentDate.setDate(currentDate.getDate() - 1)
    }
    
    // 按日期倒序（最近的在前）
    trainingDates.sort((a, b) => b.localeCompare(a))
    
    // 添加训练记录（只生成未结算的记录）
    for (let i = 0; i < mockCount.value; i++) {
      const bodyPartId = bodyParts[Math.floor(Math.random() * bodyParts.length)]
      const trainingDate = trainingDates[i]
      const durations = [60, 75, 90]
      const duration = durations[Math.floor(Math.random() * durations.length)]
      // 所有生成的训练记录都设置为未结算
      const settlementFlag = 0
      
      const trainingResult = await db.run(
        `INSERT INTO trainings 
         (member_id, term_id, body_part_id, train_date, duration, coach_comment, settlement_flag)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [member.id, member.term_id, bodyPartId, trainingDate, duration, '模拟训练记录', settlementFlag]
      )
      const trainingId = trainingResult.changes.lastId
      
      // 为每条训练记录添加 3-5 个动作（每次都重新创建数组）
      const actionCount = Math.floor(Math.random() * 3) + 3
      const availableActions = actionsByPart[bodyPartId]
      const selectedActions = [] // 每条记录都重新创建，避免累加
      
      for (let k = 0; k < actionCount && selectedActions.length < actionCount; k++) {
        const actionId = availableActions[Math.floor(Math.random() * availableActions.length)]
        if (!selectedActions.includes(actionId)) {
          selectedActions.push(actionId)
          const sets = Math.floor(Math.random() * 3) + 3  // 3-5组
          const reps = Math.floor(Math.random() * 8) + 8  // 8-15次
          const weight = Math.floor(Math.random() * 40) + 10 // 10-50kg
          
          await db.run(
            `INSERT INTO training_actions 
             (training_id, action_id, sets, reps, weight)
             VALUES (?, ?, ?, ?, ?)`,
            [trainingId, actionId, sets, reps, weight]
          )
        }
      }
      
      console.log(`训练记录 ${i+1}: 日期=${trainingDate}, 部位=${bodyPartId}, 动作数=${selectedActions.length}`)
      
      // 扣减课时
      await db.run(
        'UPDATE member_terms SET remaining_sessions = remaining_sessions - 1 WHERE id = ?',
        [member.term_id]
      )
    }
    
    alert(`✅ 成功为 ${member.name} 添加 ${mockCount.value} 条训练记录！`)
    await loadMembers()
    selectedMemberId.value = '' // 清空选择
  } catch (error) {
    console.error('添加训练记录失败:', error)
    alert('❌ 添加失败，请重试')
  }
}

// 清除所有数据
async function clearAllData() {
  if (!confirm('⚠️ 确认清除所有数据？此操作不可恢复！')) {
    return
  }
  
  if (!confirm('⚠️⚠️ 再次确认：将删除所有会员、课期、训练记录！')) {
    return
  }
  
  try {
    localStorage.removeItem('gym_coach_db')
    alert('✅ 所有数据已清除！页面将刷新...')
    setTimeout(() => {
      location.reload()
    }, 1000)
  } catch (error) {
    console.error('清除数据失败:', error)
    alert('❌ 清除失败，请重试')
  }
}

onMounted(() => {
  loadMembers()
})
</script>

<style scoped>
.test-tools {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border: 2px solid #ff9800;
  margin-bottom: 20px;
}

.test-tools h3 {
  margin-bottom: 16px;
  color: #e65100;
  font-size: 18px;
}

.tool-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tool-row-inputs {
  display: flex;
  gap: 8px;
  align-items: center;
}

.tool-row-buttons {
  display: flex;
  gap: 8px;
}

.mock-select {
  flex: 1;
  min-width: 140px;
  padding: 14px 12px;
  border: 2px solid #ff9800;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  background: white;
  cursor: pointer;
}

.mock-select:focus {
  outline: none;
  border-color: #f57c00;
  box-shadow: 0 0 0 3px rgba(255, 152, 0, 0.2);
}

.mock-input {
  width: 80px;
  padding: 14px 8px;
  border: 2px solid #ff9800;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 700;
  text-align: center;
  background: white;
}

.mock-input:focus {
  outline: none;
  border-color: #f57c00;
  box-shadow: 0 0 0 3px rgba(255, 152, 0, 0.2);
}

.btn-warning {
  flex: 1;
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
  color: white;
  border: none;
  padding: 14px 16px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
}

.btn-warning:hover {
  background: linear-gradient(135deg, #f57c00 0%, #e65100 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 152, 0, 0.4);
}

.btn-danger {
  flex: 1;
  background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
  color: white;
  border: none;
  padding: 14px 16px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
}

.btn-danger:hover {
  background: linear-gradient(135deg, #d32f2f 0%, #c62828 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(244, 67, 54, 0.4);
}

.tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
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

/* 训练日分享按钮 - 紫色 */
.tabs button:nth-child(1) {
  background: linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%);
  color: white;
  border-color: #7b1fa2;
}

.tabs button:nth-child(1):hover {
  background: linear-gradient(135deg, #7b1fa2 0%, #6a1b9a 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(156, 39, 176, 0.4);
}

.tabs button:nth-child(1).active {
  background: linear-gradient(135deg, #6a1b9a 0%, #4a148c 100%);
  box-shadow: 0 4px 16px rgba(156, 39, 176, 0.5);
}

/* 课期总结按钮 - 青色 */
.tabs button:nth-child(2) {
  background: linear-gradient(135deg, #00bcd4 0%, #0097a7 100%);
  color: white;
  border-color: #0097a7;
}

.tabs button:nth-child(2):hover {
  background: linear-gradient(135deg, #0097a7 0%, #00838f 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 188, 212, 0.4);
}

.tabs button:nth-child(2).active {
  background: linear-gradient(135deg, #00838f 0%, #006064 100%);
  box-shadow: 0 4px 16px rgba(0, 188, 212, 0.5);
}

h3 {
  margin-bottom: 16px;
  color: #333;
}

h4 {
  margin-bottom: 12px;
  color: #666;
}

.preview-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 2px solid #eee;
}

.preview-frame {
  width: 100%;
  height: 500px;
  border: 1px solid #ddd;
  border-radius: 4px;
}
</style>
