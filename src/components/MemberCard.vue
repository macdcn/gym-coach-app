<template>
  <div class="card member-card" :class="{ 'refunded': isRefunded }">
    <!-- 续费标志 -->
    <div v-if="member.renew_count && member.renew_count > 0" class="renew-badge" :title="`已续费 ${member.renew_count} 次`">
      续 {{ member.renew_count }}
    </div>
    
    <!-- 已退费标志 -->
    <div v-if="isRefunded" class="refunded-badge">
      已退费
    </div>
    
    <div class="card-header">
      <div class="avatar-section" @click="handleAvatarClick" :style="{ cursor: isRefunded ? 'not-allowed' : 'pointer' }">
        <div class="avatar">
          <img v-if="member.avatar" :src="member.avatar" alt="头像" class="avatar-img" />
          <span v-else class="avatar-text">{{ member.name?.charAt(0) || '?' }}</span>
        </div>
        <div class="status-dot" :style="{ background: statusColor }"></div>
      </div>
      
      <div class="info-section">
        <h3>{{ member.name }}</h3>
        <div class="info-row">
          <span class="label">私教类型:</span>
          <span>{{ member.coach_type === 'monthly' ? '包月' : '按次' }}</span>
        </div>
        <div class="info-row">
          <span class="label">交费金额:</span>
          <span class="highlight">¥{{ member.amount }}</span>
        </div>
        <div class="info-row">
          <span class="label">交费日期:</span>
          <span>{{ member.pay_date }}</span>
        </div>
      </div>
    </div>
    
    <div class="progress-section">
      <div class="progress-label">
        剩余课时: {{ member.remaining_sessions || 0 }} / {{ member.total_sessions || 0 }}
      </div>
      <div class="progress-bar">
        <div 
          class="progress-fill" 
          :style="{ width: progressPercent + '%' }"
        ></div>
      </div>
    </div>
    
    <div class="actions">
      <button 
        @click="$emit('refund', member)" 
        class="btn-sm btn-warning"
        :disabled="isRefunded"
        :title="isRefunded ? '已退费，不可重复操作' : ''"
      >退费</button>
      <button 
        @click="$emit('delete', member)" 
        class="btn-sm btn-danger"
        :disabled="isRefunded"
        :title="isRefunded ? '已退费，请先续费恢复' : ''"
      >删除</button>
      <button 
        @click="$emit('renew', member)" 
        class="btn-sm btn-success"
      >续费</button>
      <button 
        @click="$emit('view', member)" 
        class="btn-sm btn-primary"
        :disabled="isRefunded"
        :title="isRefunded ? '已退费，请先续费恢复' : ''"
      >查看</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  member: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['refund', 'delete', 'renew', 'view', 'add-training'])

// 计算是否已退费（兼容多种数据格式）
const isRefunded = computed(() => {
  const value = props.member.is_refunded
  // 兼容：数字1、字符串"1"、布尔值true
  return value === 1 || value === '1' || value === true
})

function handleAvatarClick() {
  // 已退费的会员不允许添加训练
  if (isRefunded.value) {
    alert('⚠️ 该会员已退费，请先续费恢复正常状态')
    return
  }
  emit('add-training', props.member)
}

const progressPercent = computed(() => {
  if (!props.member.total_sessions) return 0
  return (props.member.remaining_sessions / props.member.total_sessions) * 100
})

const statusColor = computed(() => {
  // 已退费显示灰色
  if (isRefunded.value) return '#9e9e9e'
  
  const remaining = props.member.remaining_sessions || 0
  if (remaining === 0) return '#9e9e9e' // 灰色
  if (remaining < 3) return '#f44336' // 红色
  if (remaining > 10) return '#4caf50' // 绿色
  return '#ff9800' // 橙色
})
</script>

<style scoped>
.member-card {
  position: relative;
}

/* 已退费会员卡片样式 */
.member-card.refunded {
  opacity: 0.75;
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
}

.renew-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
  color: white;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(238, 90, 111, 0.4);
  z-index: 1;
  cursor: default;
}

.refunded-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: linear-gradient(135deg, #9e9e9e 0%, #757575 100%);
  color: white;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(158, 158, 158, 0.4);
  z-index: 1;
  cursor: default;
}

.card-header {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.avatar-section {
  position: relative;
  width: 64px;
  height: 64px;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: bold;
  overflow: hidden;
  position: relative;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: absolute;
  top: 0;
  left: 0;
}

.avatar-text {
  position: relative;
  z-index: 1;
}

.status-dot {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.info-section {
  flex: 1;
}

h3 {
  font-size: 18px;
  margin-bottom: 8px;
  color: #333;
}

.info-row {
  display: flex;
  gap: 8px;
  font-size: 14px;
  margin-bottom: 4px;
  color: #666;
}

.label {
  color: #999;
}

.highlight {
  color: #f57c00;
  font-weight: bold;
}

.progress-section {
  margin-bottom: 16px;
}

.progress-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
  font-weight: 500;
}

.actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 13px;
  transition: all 0.2s;
}

.btn-sm:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: #cccccc !important;
  box-shadow: none !important;
}

.btn-sm:disabled:hover {
  transform: none !important;
  box-shadow: none !important;
}

.btn-warning {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
  box-shadow: 0 2px 6px rgba(255, 152, 0, 0.3);
}

.btn-warning:hover {
  box-shadow: 0 3px 10px rgba(255, 152, 0, 0.4);
}

.btn-danger {
  background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
  box-shadow: 0 2px 6px rgba(244, 67, 54, 0.3);
}

.btn-danger:hover {
  box-shadow: 0 3px 10px rgba(244, 67, 54, 0.4);
}

.btn-success {
  background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%);
  box-shadow: 0 2px 6px rgba(76, 175, 80, 0.3);
}

.btn-success:hover {
  box-shadow: 0 3px 10px rgba(76, 175, 80, 0.4);
}

.btn-primary {
  background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
  box-shadow: 0 2px 6px rgba(33, 150, 243, 0.3);
}

.btn-primary:hover {
  box-shadow: 0 3px 10px rgba(33, 150, 243, 0.4);
}
</style>
