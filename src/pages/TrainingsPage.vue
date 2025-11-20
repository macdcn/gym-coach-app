<template>
  <div class="page">
    <div class="header">
      <h2>训练管理</h2>
      <button @click="showAddForm = true" class="btn-success">+ 添加训练</button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-card">
      <div class="stat-item">
        <div class="stat-icon unsettled">💰</div>
        <div class="stat-info">
          <div class="stat-label">待结算训练</div>
          <div class="stat-value">{{ unsettledCount }}</div>
        </div>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <div class="stat-icon total">📊</div>
        <div class="stat-info">
          <div class="stat-label">总训练记录</div>
          <div class="stat-value">{{ trainings.length }}</div>
        </div>
      </div>
    </div>

    <!-- 添加训练记录表单（模态框） -->
    <div v-if="showAddForm" class="modal" @click.self="closeAddForm">
      <div class="modal-content add-training-modal">
        <div class="modal-header">
          <h3>{{ isEditMode ? '✏️ 编辑训练记录' : '✨ 添加训练记录' }}</h3>
          <button class="close-btn" @click="closeAddForm">✕</button>
        </div>
        
        <!-- 基础信息 -->
        <div class="form-section">
          <div class="section-title">👤 基础信息</div>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">👤</span>
                <span>选择会员</span>
                <span class="required">*</span>
              </label>
              <select v-model.number="form.member_id" @change="onMemberChange" class="form-input">
                <option :value="null">请选择会员</option>
                <option v-for="member in activeMembers" :key="member.id" :value="member.id">
                  {{ member.name }} (剩余{{ member.remaining_sessions }}节)
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">📅</span>
                <span>训练日期</span>
                <span class="required">*</span>
              </label>
              <input v-model="form.train_date" type="date" class="form-input" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">
              <span class="label-icon">⏱️</span>
              <span>训练时长</span>
              <span class="required">*</span>
            </label>
            <div class="radio-group-inline">
              <label class="radio-item" :class="{ active: form.duration === 60 }">
                <input type="radio" :value="60" v-model.number="form.duration" />
                <span class="radio-label">⏱️ 60分钟</span>
              </label>
              <label class="radio-item" :class="{ active: form.duration === 75 }">
                <input type="radio" :value="75" v-model.number="form.duration" />
                <span class="radio-label">⏱️ 75分钟</span>
              </label>
              <label class="radio-item" :class="{ active: form.duration === 90 }">
                <input type="radio" :value="90" v-model.number="form.duration" />
                <span class="radio-label">⏱️ 90分钟</span>
              </label>
            </div>
          </div>
        </div>

        <!-- 训练内容 -->
        <div class="form-section">
          <div class="section-title">🏋️ 训练内容</div>
          
          <div class="form-group">
            <label class="form-label">
              <span class="label-icon">🏋️</span>
              <span>训练部位</span>
              <span class="required">*</span>
            </label>
            <select v-model.number="form.body_part_id" @change="onBodyPartChange" class="form-input">
              <option :value="null">请选择训练部位</option>
              <option v-for="part in bodyParts" :key="part.id" :value="part.id">
                {{ part.name }}
              </option>
            </select>
          </div>

          <div v-if="form.body_part_id" class="form-group">
            <label class="form-label">
              <span class="label-icon">🎯</span>
              <span>选择动作（可多选）</span>
            </label>
            <div class="checkbox-group">
              <label v-for="action in actions" :key="action.id" class="checkbox-item" :class="{ checked: form.actions.includes(action.id) }">
                <input type="checkbox" :value="action.id" v-model="form.actions" />
                <span class="checkbox-label">{{ action.name }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- 附加信息 -->
        <div class="form-section">
          <div class="section-title">📝 附加信息</div>
          
          <div class="form-group">
            <label class="form-label">
              <span class="label-icon">📝</span>
              <span>教练点评</span>
            </label>
            <textarea 
              v-model="form.coach_comment" 
              placeholder="选填：请输入教练点评，例如：训练状态良好，动作标准..." 
              rows="3" 
              class="form-textarea"
              maxlength="200"
            ></textarea>
            <div class="textarea-counter">{{ form.coach_comment?.length || 0 }} / 200</div>
          </div>

          <div class="form-group">
            <label class="form-label">
              <span class="label-icon">📷</span>
              <span>训练照片</span>
            </label>
            <div class="photo-upload-area">
              <input 
                ref="photoInput" 
                type="file" 
                multiple 
                accept="image/*" 
                @change="handlePhotoSelect" 
                style="display: none;"
              />
              <button type="button" @click="$refs.photoInput.click()" class="btn-upload">
                📸 选择照片
              </button>
              <div class="upload-hint">最多3张，自动压缩以节省空间</div>
            </div>
            <div class="photo-preview-grid" v-if="form.photoPreview.length">
              <div v-for="(photo, idx) in form.photoPreview" :key="idx" class="photo-preview-item">
                <img :src="photo" alt="预览" />
                <button type="button" @click="removePhoto(idx)" class="photo-remove">✕</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="closeAddForm" class="btn-secondary">
            <span>✕</span> 取消
          </button>
          <button @click="isEditMode ? updateTraining() : addTraining()" class="btn-primary">
            <span>{{ isEditMode ? '✔' : '✓' }}</span> {{ isEditMode ? '保存修改' : '确认添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 训练记录列表 -->
    <div class="trainings-list">
      <div v-if="trainings.length === 0" class="empty-state">
        <div class="empty-icon">💪</div>
        <p>暂无训练记录</p>
        <button @click="showAddForm = true" class="btn-success">添加首条训练</button>
      </div>
      <div v-else>
        <h3 style="margin: 20px 0 12px;">训练记录</h3>
        <div v-for="training in trainings" :key="training.id" class="card training-card">
        <div class="training-header">
          <div class="training-info">
            <div class="avatar-sm">
              <img v-if="training.avatar" :src="training.avatar" alt="头像" class="avatar-img-sm" />
              <span v-else class="avatar-text-sm">{{ training.member_name?.charAt(0) || '?' }}</span>
            </div>
            <div>
              <div class="member-name">{{ training.member_name }}</div>
              <div class="training-date">{{ training.train_date }}</div>
            </div>
          </div>
          <div class="training-actions">
            <button @click="handleEditTraining(training)" class="icon-btn" title="修改训练记录">✏️</button>
            <button @click="handleDeleteTraining(training)" class="icon-btn" title="删除训练记录">🗑️</button>
            <!-- 场地费结算状态 -->
            <div 
              v-if="training.isFullySettled" 
              class="settlement-icon settled" 
              :title="training.venue_fee_mode === 'percent30_once' ? '一次性30%已结清' : '场地费已全部结清'"
            >清</div>
            <div 
              v-else-if="training.venue_fee_mode === 'settle_every_10' && training.settlement_flag" 
              class="settlement-icon partial" 
              title="场地费部分结算"
            >部</div>
            <div 
              v-else 
              class="settlement-icon unsettled" 
              title="场地费未结算"
            >未</div>
          </div>
        </div>

        <div class="training-details">
          <div><strong>部位:</strong> {{ training.body_part_name }}</div>
          <div><strong>时长:</strong> {{ training.duration }}分钟</div>
          <div v-if="training.actions.length"><strong>动作:</strong> {{ training.actions.join('、') }}</div>
          <div v-if="training.coach_comment"><strong>点评:</strong> {{ training.coach_comment }}</div>
        </div>

        <div v-if="training.photos.length" class="training-photos">
          <img v-for="(photo, idx) in training.photos" :key="idx" :src="photo" alt="训练照片" />
        </div>
      </div>
      </div>
    </div>

    <!-- 场地费结算提示 -->
    <div v-if="settlementReady" class="settlement-banner" @click="showSettlementModal = true">
      <span>🔔 已达10节课，点击结算场地费</span>
    </div>

    <!-- 场地费结算模态框 -->
    <div v-if="showSettlementModal" class="modal" @click.self="showSettlementModal = false">
      <div class="modal-content">
        <h3>场地费结算</h3>
        <p>以下 <strong>{{ pendingSettlements.length }}</strong> 条记录将参与结算：</p>
        <div class="settlement-list">
          <div v-for="(record, index) in pendingSettlements" :key="record.id" class="settlement-item">
            {{ index + 1 }}. {{ record.train_date }} - {{ record.member_name }} - {{ record.body_part_name }}
          </div>
        </div>
        <div style="display: flex; gap: 12px; margin-top: 16px;">
          <button @click="confirmSettlement" class="btn-success" style="flex: 1;">确认结算</button>
          <button @click="showSettlementModal = false" style="flex: 1;">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { trainingService } from '../services/trainingService'

const route = useRoute()
const activeMembers = ref([])
const bodyParts = ref([])
const actions = ref([])
const trainings = ref([])
const pendingSettlements = ref([])
const settlementReady = ref(false)
const showSettlementModal = ref(false)
const showAddForm = ref(false)
const photoInput = ref(null)  // 文件输入框引用
const unsettledCount = ref(0)  // 未结算训练数
const isEditMode = ref(false)  // 是否为编辑模式
const editingId = ref(null)    // 正在编辑的训练ID

const form = ref({
  member_id: null,
  term_id: null,
  venue_fee_mode: '',
  train_date: new Date().toISOString().split('T')[0],
  duration: 0,
  body_part_id: null,
  actions: [],
  coach_comment: '',
  photos: [],
  photoPreview: []
})

async function loadActiveMembers() {
  activeMembers.value = await trainingService.getActiveMembers()
}

async function loadBodyParts() {
  bodyParts.value = await trainingService.getBodyParts()
}

async function loadTrainings() {
  // 先清空旧数据，防止累加
  trainings.value = []
  
  trainings.value = await trainingService.getAllTrainings()
  
  // 计算未结算训练数（10节课结算模式，场地费结算标志=0）
  // 只统计最早的10条，与结算逻辑保持一致
  const unsettledTrainings = trainings.value
    .filter(t => t.venue_fee_mode === 'settle_every_10' && t.settlement_flag === 0)
    .sort((a, b) => a.train_date.localeCompare(b.train_date)) // 按日期排序，最早的在前
    .slice(0, 10) // 只取10条
  
  unsettledCount.value = unsettledTrainings.length
  
  console.log(`待结算训练: ${unsettledCount.value} 条`)
  console.log(`总训练记录数: ${trainings.value.length}`)
}

async function checkSettlement() {
  settlementReady.value = await trainingService.checkSettlementReady()
  
  if (settlementReady.value) {
    const pending = await trainingService.getPendingSettlements()
    // 确保只显示前10条
    pendingSettlements.value = pending.slice(0, 10)
    console.log('检测到待结算记录:', pendingSettlements.value.length)
    console.log('待结算记录详情:', pendingSettlements.value)
  } else {
    pendingSettlements.value = []
    console.log('没有待结算记录')
  }
}

function onMemberChange() {
  const member = activeMembers.value.find(m => m.id === form.value.member_id)
  if (member) {
    form.value.term_id = member.term_id
    form.value.venue_fee_mode = member.venue_fee_mode
  }
}

async function onBodyPartChange() {
  if (form.value.body_part_id) {
    actions.value = await trainingService.getActionsByBodyPart(form.value.body_part_id)
  } else {
    actions.value = []
  }
  form.value.actions = []
}

async function handlePhotoSelect(event) {
  const files = event.target.files
  const maxPhotos = 3 // 限制最多3张照片
  const maxSize = 800 // 压缩后最大宽度/高度
  const quality = 0.7 // 压缩质量
  
  if (files.length > maxPhotos) {
    alert(`⚠️ 最多只能上传${maxPhotos}张照片`)
    return
  }
  
  form.value.photoPreview = []
  form.value.photos = []
  
  for (let i = 0; i < Math.min(files.length, maxPhotos); i++) {
    const file = files[i]
    
    try {
      const compressedBase64 = await compressImage(file, maxSize, quality)
      form.value.photoPreview.push(compressedBase64)
      form.value.photos.push(compressedBase64)
    } catch (error) {
      console.error('照片压缩失败:', error)
      alert('照片处理失败，请重试')
    }
  }
}

// 压缩图片
function compressImage(file, maxSize, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      const img = new Image()
      
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height
        
        // 计算缩放比例
        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width
            width = maxSize
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height
            height = maxSize
          }
        }
        
        canvas.width = width
        canvas.height = height
        
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        
        // 转换为 Base64，使用指定质量
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality)
        resolve(compressedBase64)
      }
      
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = e.target.result
    }
    
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}

function removePhoto(index) {
  form.value.photoPreview.splice(index, 1)
  form.value.photos.splice(index, 1)
}

async function addTraining() {
  console.log('开始添加训练记录')
  console.log('form.value:', form.value)
  
  if (!form.value.member_id || !form.value.body_part_id || !form.value.duration) {
    alert('❗ 请填写必填项（会员、部位、时长）')
    console.log('验证失败:', {
      member_id: form.value.member_id,
      body_part_id: form.value.body_part_id,
      duration: form.value.duration
    })
    return
  }
  
  if (!form.value.term_id) {
    alert('❗ 无法获取会员课期信息，请重新选择会员')
    console.log('缺少 term_id')
    return
  }

  const trainingData = {
    member_id: form.value.member_id,
    term_id: form.value.term_id,
    train_date: form.value.train_date,
    duration: form.value.duration,
    body_part_id: form.value.body_part_id,
    coach_comment: form.value.coach_comment,
    actions: form.value.actions,
    photos: form.value.photos,
    settlement_flag: form.value.venue_fee_mode === 'percent30_once' ? 1 : 0
  }
  
  console.log('提交的训练数据:', trainingData)

  try {
    await trainingService.addTraining(trainingData)
    alert('✅ 训练记录添加成功！')
    
    closeAddForm()
    await loadActiveMembers()
    await loadTrainings()
    await checkSettlement()
  } catch (error) {
    console.error('❗ 添加训练记录失败:', error)
    alert('❗ 添加失败：' + error.message)
  }
}

function closeAddForm() {
  showAddForm.value = false
  isEditMode.value = false
  editingId.value = null
  
  // 重置表单
  form.value = {
    member_id: null,
    term_id: null,
    venue_fee_mode: '',
    train_date: new Date().toISOString().split('T')[0],
    duration: 0,
    body_part_id: null,
    actions: [],
    coach_comment: '',
    photos: [],
    photoPreview: []
  }
  
  // 清空动作列表
  actions.value = []
  
  // 清空文件输入框
  if (photoInput.value) {
    photoInput.value.value = ''
  }
}

async function confirmSettlement() {
  const trainingIds = pendingSettlements.value.map(r => r.id)
  
  console.log('💰 开始结算，训练ID:', trainingIds)
  
  try {
    await trainingService.settleBatch(trainingIds)
    
    console.log('✅ 结算操作完成')
    
    // 先清空状态，防止重复结算
    settlementReady.value = false
    pendingSettlements.value = []
    showSettlementModal.value = false
    
    // 重新加载数据
    console.log('🔄 重新加载训练记录...')
    await loadTrainings()
    
    console.log('🔍 检查结算状态...')
    await checkSettlement()
    
    console.log('✅ 结算完成，当前 settlementReady:', settlementReady.value)
    console.log('📊 当前 pendingSettlements 数量:', pendingSettlements.value.length)
    
    alert('场地费结算完成')
  } catch (error) {
    console.error('❌ 结算失败:', error)
    alert('❌ 结算失败，请重试')
  }
}

function handleEditTraining(training) {
  // 设置为编辑模式
  isEditMode.value = true
  editingId.value = training.id
  
  // 填充表单数据
  form.value.member_id = training.member_id
  form.value.term_id = training.term_id
  form.value.venue_fee_mode = training.venue_fee_mode
  form.value.train_date = training.train_date
  form.value.duration = training.duration
  form.value.body_part_id = training.body_part_id
  form.value.coach_comment = training.coach_comment || ''
  
  // 加载该部位的动作
  onBodyPartChange()
  
  // 加载已选择的动作 ID
  trainingService.getTrainingActions(training.id).then(result => {
    form.value.actions = result.map(a => a.action_id)
  })
  
  // 加载照片
  trainingService.getTrainingPhotos(training.id).then(result => {
    form.value.photos = result.map(p => p.photo_data)
    form.value.photoPreview = result.map(p => p.photo_data)
  })
  
  // 打开表单
  showAddForm.value = true
  
  console.log('编辑训练记录:', training)
}

async function updateTraining() {
  // 验证表单
  if (!form.value.member_id) {
    alert('请选择会员')
    return
  }
  if (!form.value.train_date) {
    alert('请选择训练日期')
    return
  }
  if (!form.value.body_part_id) {
    alert('请选择训练部位')
    return
  }
  
  const trainingData = {
    id: editingId.value,
    member_id: form.value.member_id,
    term_id: form.value.term_id,
    body_part_id: form.value.body_part_id,
    train_date: form.value.train_date,
    duration: form.value.duration,
    coach_comment: form.value.coach_comment,
    actions: form.value.actions,
    photos: form.value.photos
  }
  
  console.log('更新的训练数据:', trainingData)
  
  try {
    await trainingService.updateTraining(trainingData)
    alert('✅ 训练记录更新成功！')
    closeAddForm()
    await loadActiveMembers()
    await loadTrainings()
    await checkSettlement()
  } catch (error) {
    console.error('更新失败:', error)
    alert('❌ 更新失败，请重试')
  }
}

async function handleDeleteTraining(training) {
  if (!confirm(`确认删除 ${training.member_name} 的训练记录（${training.train_date}）？`)) {
    return
  }
  
  try {
    await trainingService.deleteTraining(training.id)
    alert('✅ 训练记录已删除')
    await loadTrainings()
    await loadActiveMembers()
  } catch (error) {
    console.error('删除失败:', error)
    alert('❌ 删除失败，请重试')
  }
}

onMounted(async () => {
  await loadActiveMembers()
  await loadBodyParts()
  await loadTrainings()
  await checkSettlement()
  
  // 检查是否从会员卡片跳转过来，带有会员 ID 参数
  if (route.query.memberId) {
    const memberId = parseInt(route.query.memberId)
    const memberName = route.query.memberName
    
    console.log(`从会员 ${memberName} 的卡片跳转，会员 ID: ${memberId}`)
    console.log('activeMembers:', activeMembers.value)
    
    // 自动打开表单并预填会员
    showAddForm.value = true
    form.value.member_id = memberId
    
    // 确保会员数据已加载后再调用 onMemberChange
    await new Promise(resolve => setTimeout(resolve, 100)) // 等待100ms确保数据已渲染
    onMemberChange()
    
    console.log('表单数据:', form.value)
  }
})
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 2px solid #eee;
}

h2 {
  font-size: 28px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 统计卡片样式 */
.stats-card {
  display: flex;
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  gap: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}

.stat-icon.unsettled {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
}

.stat-icon.total {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
}

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 13px;
  color: #999;
  font-weight: 500;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stat-divider {
  width: 2px;
  background: linear-gradient(to bottom, transparent, #e0e0e0, transparent);
  flex-shrink: 0;
}

/* 模态框表单样式 */
.add-training-modal {
  max-width: 680px;
  max-height: 90vh;
  overflow-y: auto;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
}

/* 模态框头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 20px;
  margin-bottom: 24px;
  border-bottom: 3px solid transparent;
  background: linear-gradient(white, white) padding-box,
              linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;
  border-radius: 0;
}

.modal-header h3 {
  font-size: 24px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #f5f5f5;
  border: none;
  color: #666;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: #e74c3c;
  color: white;
  transform: rotate(90deg);
}

/* 表单分组 */
.form-section {
  background: white;
  padding: 24px;
  border-radius: 16px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  border: 1px solid #f0f0f0;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 2px solid #f0f0f0;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 表单行 */
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.form-row:last-child {
  margin-bottom: 0;
}

.form-group {
  margin-bottom: 0;
}

/* 表单标签 */
.form-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #555;
  margin-bottom: 10px;
}

.label-icon {
  font-size: 16px;
}

.form-label .required {
  color: #e74c3c;
  font-size: 16px;
}

/* 表单输入框 */
.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e8ecef;
  border-radius: 10px;
  font-size: 14px;
  transition: all 0.3s;
  background: #fafbfc;
}

.form-input:hover {
  border-color: #d1d8dd;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

/* 单选按钮组（横向排列） */
.radio-group-inline {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
}

.radio-item {
  position: relative;
  padding: 14px 20px;
  border: 2px solid #e8ecef;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  background: #fafbfc;
  text-align: center;
}

.radio-item input[type="radio"] {
  position: absolute;
  opacity: 0;
}

.radio-item:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.radio-item.active {
  border-color: #667eea;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.radio-label {
  font-size: 14px;
  font-weight: 600;
  color: #555;
}

.radio-item.active .radio-label {
  color: white;
}

/* 复选框组 */
.checkbox-group {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}

.checkbox-item {
  position: relative;
  padding: 12px 16px;
  border: 2px solid #e8ecef;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  background: #fafbfc;
  text-align: center;
}

.checkbox-item input[type="checkbox"] {
  position: absolute;
  opacity: 0;
}

.checkbox-item:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.checkbox-item.checked {
  border-color: #667eea;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.checkbox-label {
  font-size: 13px;
  font-weight: 600;
  color: #555;
}

.checkbox-item.checked .checkbox-label {
  color: white;
}

/* 文本域 */
.form-textarea {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #e8ecef;
  border-radius: 10px;
  font-size: 14px;
  transition: all 0.3s;
  background: #fafbfc;
  resize: vertical;
  font-family: inherit;
  line-height: 1.6;
}

.form-textarea:hover {
  border-color: #d1d8dd;
}

.form-textarea:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.form-textarea::placeholder {
  color: #adb5bd;
}

.textarea-counter {
  text-align: right;
  color: #999;
  font-size: 12px;
  margin-top: 6px;
}

/* 照片上传 */
.photo-upload-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  border: 2px dashed #e8ecef;
  border-radius: 12px;
  background: #fafbfc;
  transition: all 0.3s;
}

.photo-upload-area:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.btn-upload {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 12px 32px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-upload:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.upload-hint {
  font-size: 12px;
  color: #adb5bd;
  text-align: center;
}

/* 照片预览网格 */
.photo-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.photo-preview-item {
  position: relative;
  width: 100%;
  padding-bottom: 100%;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.photo-preview-item img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(231, 76, 60, 0.95);
  color: white;
  border: none;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  z-index: 1;
}

.photo-remove:hover {
  background: #e74c3c;
  transform: scale(1.1);
}

/* 模态框底部按钮 */
.modal-footer {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 2px solid #f0f0f0;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: 700;
  padding: 16px;
  border-radius: 12px;
  font-size: 16px;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(102, 126, 234, 0.5);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-secondary {
  background: #e8ecef;
  color: #495057;
  font-weight: 600;
  padding: 16px;
  border-radius: 12px;
  font-size: 16px;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-secondary:hover {
  background: #dee2e6;
  transform: translateY(-2px);
}

/* 手机端响应式 */
@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .add-training-modal {
    max-width: 95vw;
    margin: 20px auto;
  }
  
  .modal-content {
    padding: 20px;
  }
  
  .form-section {
    padding: 16px;
  }
  
  .modal-header h3 {
    font-size: 20px;
  }
  
  .section-title {
    font-size: 14px;
  }
  
  .radio-group-inline {
    grid-template-columns: 1fr;
  }
  
  .checkbox-group {
    grid-template-columns: 1fr 1fr;
  }
  
  .photo-preview-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* 空状态样式 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-state p {
  font-size: 16px;
  margin-bottom: 20px;
  color: #666;
}

.training-card {
  position: relative;
  margin-bottom: 12px;
}

.training-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.training-info {
  display: flex;
  gap: 12px;
  align-items: center;
  flex: 1;
}

.training-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.icon-btn {
  background: none;
  border: none;
  padding: 6px 8px;
  font-size: 18px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  line-height: 1;
}

.icon-btn:hover {
  background: #f0f0f0;
  transform: scale(1.1);
}

.settlement-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: bold;
  color: white;
  cursor: default;
  flex-shrink: 0;
}

.settlement-icon.settled {
  background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%);
  box-shadow: 0 2px 6px rgba(76, 175, 80, 0.3);
}

.settlement-icon.partial {
  background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
  box-shadow: 0 2px 6px rgba(33, 150, 243, 0.3);
}

.settlement-icon.unsettled {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
  box-shadow: 0 2px 6px rgba(255, 152, 0, 0.3);
}

.avatar-sm {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  overflow: hidden;
  position: relative;
}

.avatar-img-sm {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: absolute;
  top: 0;
  left: 0;
}

.avatar-text-sm {
  position: relative;
  z-index: 1;
}

.member-name {
  font-weight: 600;
  color: #333;
}

.training-date {
  font-size: 13px;
  color: #999;
}

.training-details {
  font-size: 14px;
  color: #666;
  line-height: 1.8;
}

.training-photos {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.training-photos img {
  width: 100%;
  height: 100px;
  object-fit: cover;
  border-radius: 4px;
}

.settlement-banner {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  background: #ff9800;
  color: white;
  padding: 12px 24px;
  border-radius: 24px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  animation: bounce 2s infinite;
  z-index: 100;
}

@keyframes bounce {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(-10px); }
}

.settlement-list {
  max-height: 300px;
  overflow-y: auto;
  margin: 16px 0;
}

.settlement-item {
  padding: 8px;
  background: #f5f5f5;
  border-radius: 4px;
  margin-bottom: 8px;
  font-size: 14px;
}
</style>
