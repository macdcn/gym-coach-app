<template>
  <div class="page">
    <div class="header">
      <h2>会员管理</h2>
      <button @click="showAddModal = true" class="btn-success">+ 添加会员</button>
    </div>

    <div class="members-grid">
      <MemberCard
        v-for="member in members"
        :key="member.id"
        :member="member"
        @refund="handleRefund"
        @delete="handleDelete"
        @renew="handleRenew"
        @view="handleView"
        @add-training="handleAddTraining"
      />
    </div>

    <!-- 添加会员模态框 -->
    <div v-if="showAddModal" class="modal" @click.self="showAddModal = false">
      <div class="modal-content add-member-modal">
        <div class="modal-header">
          <h3>✨ 添加新会员</h3>
          <button class="close-btn" @click="closeAddModal">✕</button>
        </div>
        
        <!-- 头像上传区域 -->
        <div class="form-section">
          <div class="section-title">👤 个人信息</div>
          
          <div class="avatar-upload-wrapper">
            <div class="avatar-preview-large" @click="triggerAvatarUpload">
              <img v-if="newMember.avatar" :src="newMember.avatar" alt="头像预览" />
              <div v-else class="avatar-placeholder-large">
                <div class="upload-icon-large">📸</div>
                <div class="upload-text-large">点击上传头像</div>
                <div class="upload-hint">支持 JPG、PNG 格式</div>
              </div>
              <div v-if="newMember.avatar" class="avatar-overlay">
                <span>更换头像</span>
              </div>
            </div>
            <input 
              ref="avatarInput" 
              type="file" 
              accept="image/*" 
              @change="handleAvatarUpload" 
              style="display: none;"
            />
            <button v-if="newMember.avatar" @click.stop="removeAvatar" class="btn-remove-avatar">
              🗑️ 移除头像
            </button>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">👤</span>
                <span>会员姓名</span>
                <span class="required">*</span>
              </label>
              <input 
                v-model="newMember.name" 
                placeholder="请输入会员姓名" 
                class="form-input"
                maxlength="20"
              />
            </div>

            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">📱</span>
                <span>联系电话</span>
                <span class="required">*</span>
              </label>
              <input 
                v-model="newMember.phone" 
                @blur="validatePhone" 
                placeholder="请输入手机号码" 
                class="form-input"
                :class="{ 'input-error': phoneError }"
                maxlength="11"
              />
              <div v-if="phoneError" class="error-message">
                <span class="error-icon">⚠️</span>
                {{ phoneError }}
              </div>
            </div>
          </div>
        </div>
        
        <!-- 课程信息 -->
        <div class="form-section">
          <div class="section-title">🏋️ 课程信息</div>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">🏋️</span>
                <span>私教类型</span>
                <span class="required">*</span>
              </label>
              <div class="radio-group">
                <label class="radio-item" :class="{ active: newMember.coach_type === 'monthly' }">
                  <input type="radio" v-model="newMember.coach_type" value="monthly" @change="onCoachTypeChange" />
                  <span class="radio-label">📦 包月</span>
                </label>
                <label class="radio-item" :class="{ active: newMember.coach_type === 'per_session' }">
                  <input type="radio" v-model="newMember.coach_type" value="per_session" @change="onCoachTypeChange" />
                  <span class="radio-label">🎯 按次</span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">📊</span>
                <span>私教课时</span>
                <span class="required">*</span>
              </label>
              <div class="input-with-unit">
                <input 
                  v-model.number="newMember.total_sessions" 
                  type="number" 
                  placeholder="课时数" 
                  class="form-input" 
                  min="1" 
                />
                <span class="input-unit">节</span>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">💰</span>
                <span>交费金额</span>
                <span class="required">*</span>
              </label>
              <div class="input-with-unit">
                <span class="input-prefix">¥</span>
                <input 
                  v-model.number="newMember.amount" 
                  type="number" 
                  placeholder="金额" 
                  class="form-input with-prefix" 
                  min="0" 
                  step="0.01" 
                />
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">📅</span>
                <span>交费日期</span>
                <span class="required">*</span>
              </label>
              <input v-model="newMember.pay_date" type="date" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">
                <span class="label-icon">🏢</span>
                <span>场地费结算</span>
                <span class="required">*</span>
              </label>
              <select v-model="newMember.venue_fee_mode" class="form-input">
                <option value="">请选择结算方式</option>
                <option value="percent30_once">💵 一次性30%</option>
                <option value="settle_every_10">📈 10节课结算</option>
              </select>
            </div>
          </div>
        </div>
        
        <!-- 备注信息 -->
        <div class="form-section">
          <div class="section-title">📝 备注信息</div>
          <div class="form-group">
            <textarea 
              v-model="newMember.notes" 
              placeholder="选填：可以添加会员的特殊需求、训练目标等备注信息..." 
              rows="3" 
              class="form-textarea"
              maxlength="200"
            ></textarea>
            <div class="textarea-counter">{{ newMember.notes?.length || 0 }} / 200</div>
          </div>
        </div>
        
        <div class="modal-footer">
          <button @click="closeAddModal" class="btn-secondary">
            <span>✕</span> 取消
          </button>
          <button @click="addMember" class="btn-primary">
            <span>✓</span> 确认添加
          </button>
        </div>
      </div>
    </div>

    <!-- 续费模态框 -->
    <div v-if="showRenewModal" class="modal" @click.self="showRenewModal = false">
      <div class="modal-content">
        <h3>💳 会员续费</h3>
        <div class="renew-info">
          <p><strong>会员姓名：</strong>{{ renewMember?.name }}</p>
          <p><strong>当前课时：</strong>0 / 0</p>
          <p class="renew-hint">💡 续费后课时将重新开始计算</p>
        </div>
        
        <div class="form-group">
          <label class="form-label">💰 续费金额 <span class="required">*</span></label>
          <input v-model.number="renewData.amount" type="number" placeholder="请输入续费金额" class="form-input" min="0" step="0.01" />
        </div>
        
        <div class="form-group">
          <label class="form-label">📊 续费课时 <span class="required">*</span></label>
          <input v-model.number="renewData.sessions" type="number" placeholder="请输入续费课时数" class="form-input" min="1" />
        </div>
        
        <div class="modal-actions">
          <button @click="confirmRenew" class="btn-submit">✓ 确认续费</button>
          <button @click="showRenewModal = false" class="btn-cancel">✕ 取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import MemberCard from '../components/MemberCard.vue'
import { memberService } from '../services/memberService'

const router = useRouter()
const members = ref([])
const showAddModal = ref(false)
const showRenewModal = ref(false)
const renewMember = ref(null)
const avatarInput = ref(null)
const phoneError = ref('')  // 电话验证错误信息

const newMember = ref({
  avatar: '',
  name: '',
  phone: '',
  coach_type: '',
  total_sessions: 0,
  pay_date: new Date().toISOString().split('T')[0],
  amount: 0,
  venue_fee_mode: '',
  notes: ''
})

const renewData = ref({
  amount: 0,
  sessions: 0
})

function triggerAvatarUpload() {
  avatarInput.value?.click()
}

function handleAvatarUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('❌ 请选择图片文件')
    return
  }
  
  // 验证文件大小（限制2MB）
  if (file.size > 2 * 1024 * 1024) {
    alert('❌ 图片大小不能超过 2MB')
    return
  }
  
  // 读取图片并转换为 base64
  const reader = new FileReader()
  reader.onload = (e) => {
    newMember.value.avatar = e.target.result
  }
  reader.readAsDataURL(file)
}

function removeAvatar() {
  newMember.value.avatar = ''
  if (avatarInput.value) {
    avatarInput.value.value = ''
  }
}

async function loadMembers() {
  members.value = await memberService.getAllMembers()
}

async function addMember() {
  // 验证必填项
  if (!newMember.value.name || !newMember.value.name.trim()) {
    alert('❌ 请输入会员姓名')
    return
  }
  
  // 再次验证电话
  if (!validatePhone()) {
    alert(`❌ ${phoneError.value}`)
    return
  }
  
  if (!newMember.value.coach_type) {
    alert('❌ 请选择私教类型')
    return
  }
  if (!newMember.value.total_sessions || newMember.value.total_sessions <= 0) {
    alert('❌ 请输入有效的课时数')
    return
  }
  if (!newMember.value.pay_date) {
    alert('❌ 请选择交费日期')
    return
  }
  if (!newMember.value.amount || newMember.value.amount <= 0) {
    alert('❌ 请输入有效的交费金额')
    return
  }
  if (!newMember.value.venue_fee_mode) {
    alert('❌ 请选择场地费结算方式')
    return
  }
  
  try {
    await memberService.addMember(newMember.value)
    alert('✅ 会员添加成功！')
    closeAddModal()
    await loadMembers()
  } catch (error) {
    alert('❌ 添加失败，请重试')
  }
}

function onCoachTypeChange() {
  // 选择包月后自动填充
  if (newMember.value.coach_type === 'monthly') {
    newMember.value.total_sessions = 30
    newMember.value.amount = 3000
    newMember.value.notes = '网络会员/场地开发'
  } else {
    // 按次模式，清空自动填充值
    if (newMember.value.total_sessions === 30) {
      newMember.value.total_sessions = 0
    }
    if (newMember.value.amount === 3000) {
      newMember.value.amount = 0
    }
    if (newMember.value.notes === '网络会员/场地开发') {
      newMember.value.notes = ''
    }
  }
}

function validatePhone() {
  phoneError.value = ''
  
  if (!newMember.value.phone || !newMember.value.phone.trim()) {
    phoneError.value = '请输入联系电话'
    return false
  }
  
  // 验证电话号码不重复
  const phone = newMember.value.phone.trim()
  const existingMember = members.value.find(m => m.phone === phone)
  if (existingMember) {
    phoneError.value = `电话号码已存在！会员：${existingMember.name}`
    return false
  }
  
  return true
}

function closeAddModal() {
  showAddModal.value = false
  phoneError.value = ''  // 清空错误信息
  // 重置表单
  newMember.value = {
    avatar: '',
    name: '',
    phone: '',
    coach_type: '',
    total_sessions: 0,
    pay_date: new Date().toISOString().split('T')[0],
    amount: 0,
    venue_fee_mode: '',
    notes: ''
  }
  // 清空文件输入
  if (avatarInput.value) {
    avatarInput.value.value = ''
  }
}

async function handleRefund(member) {
  if (!confirm(`确认退费会员 ${member.name}？`)) return
  
  try {
    const result = await memberService.refundMember(member.id)
    
    let message = `✅ 退费成功！\n\n` +
      `退费金额：¥${result.refundAmount}\n` +
      `已使用课时：${result.usedSessions}\n\n`
    
    if (result.unsettledCount > 0) {
      message += `⚠️ 检测到 ${result.unsettledCount} 条未结算记录\n`
    }
    
    message += `会员已标记为“已退费”，除续费外操作已禁用\n` +
      `续费后将恢复正常状态`
    
    alert(message)
    await loadMembers()
  } catch (error) {
    alert(`❌ 退费失败：${error.message}`)
  }
}

async function handleDelete(member) {
  if (!confirm(`确认删除会员 ${member.name}？此操作不可恢复！`)) return
  
  try {
    const result = await memberService.deleteMember(member.id)
    
    // 如果用户取消操作
    if (result.cancelled) {
      return
    }
    
    alert('✅ 会员删除成功！')
    await loadMembers()
  } catch (error) {
    alert(`❌ 删除失败：${error.message}`)
  }
}

function handleRenew(member) {
  renewMember.value = member
  renewData.value = { amount: 0, sessions: 0 }
  showRenewModal.value = true
}

async function confirmRenew() {
  if (renewData.value.amount <= 0 || renewData.value.sessions <= 0) {
    alert('请输入有效的金额和课时')
    return
  }
  
  try {
    await memberService.renewMember(renewMember.value.id, renewData.value)
    alert('✅ 续费成功！')
    showRenewModal.value = false
    await loadMembers()
  } catch (error) {
    alert('❌ 续费失败，请重试')
  }
}

function handleView(member) {
  router.push(`/members/${member.id}`)
}

function handleAddTraining(member) {
  // 跳转到训练页面，带上会员 ID 和姓名参数
  router.push({
    path: '/trainings',
    query: {
      memberId: member.id,
      memberName: member.name
    }
  })
}

onMounted(() => {
  loadMembers()
})
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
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

.members-grid {
  display: grid;
  gap: 16px;
}

/* 添加会员模态框样式 */
.add-member-modal {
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

/* 手机端单列布局 */
@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .add-member-modal {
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
  
  .avatar-preview-large {
    width: 120px;
    height: 120px;
  }
  
  .upload-icon-large {
    font-size: 40px;
  }
  
  .radio-group {
    grid-template-columns: 1fr;
  }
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

.form-input.input-error {
  border-color: #e74c3c;
  background: #fff5f5;
}

.form-input.input-error:focus {
  box-shadow: 0 0 0 4px rgba(231, 76, 60, 0.1);
}

.form-input::placeholder {
  color: #adb5bd;
}

/* 错误信息 */
.error-message {
  color: #e74c3c;
  font-size: 13px;
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #fff5f5;
  border-radius: 6px;
  border-left: 3px solid #e74c3c;
}

.error-icon {
  font-size: 16px;
}

/* 单选按钮组 */
.radio-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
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

/* 输入框带单位 */
.input-with-unit {
  position: relative;
  display: flex;
  align-items: center;
}

.input-unit {
  position: absolute;
  right: 16px;
  color: #999;
  font-weight: 600;
  font-size: 14px;
}

.input-prefix {
  position: absolute;
  left: 16px;
  color: #999;
  font-weight: 600;
  font-size: 16px;
  z-index: 1;
}

.form-input.with-prefix {
  padding-left: 36px;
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

/* 头像上传区域 */
.avatar-upload-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.avatar-preview-large {
  position: relative;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #e8ecef;
  cursor: pointer;
  transition: all 0.3s;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-preview-large:hover {
  border-color: #667eea;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
  transform: scale(1.05);
}

.avatar-preview-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder-large {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #adb5bd;
  text-align: center;
  padding: 20px;
}

.upload-icon-large {
  font-size: 48px;
  margin-bottom: 12px;
}

.upload-text-large {
  font-size: 14px;
  font-weight: 600;
  color: #667eea;
  margin-bottom: 6px;
}

.upload-hint {
  font-size: 12px;
  color: #adb5bd;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(102, 126, 234, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.3s;
  color: white;
  font-weight: 600;
  font-size: 14px;
}

.avatar-preview-large:hover .avatar-overlay {
  opacity: 1;
}

.btn-remove-avatar {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
  color: white;
  padding: 10px 24px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 20px;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(231, 76, 60, 0.3);
}

.btn-remove-avatar:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(231, 76, 60, 0.4);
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

/* 续费模态框样式 */
.renew-info {
  background: #f5f5f5;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.renew-info p {
  margin: 8px 0;
  color: #555;
  font-size: 15px;
}

.renew-hint {
  color: #667eea !important;
  font-size: 13px !important;
  margin-top: 12px !important;
  font-weight: 500;
}

h3 {
  margin-bottom: 16px;
  color: #333;
  font-size: 20px;
  font-weight: 600;
}

p {
  margin: 12px 0;
  color: #666;
  font-size: 15px;
}
</style>
