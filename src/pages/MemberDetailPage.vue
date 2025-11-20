<template>
  <div class="page" v-if="member">
    <div class="header">
      <button @click="$router.back()" style="background: #666;">← 返回</button>
      <h2>会员详情</h2>
      <div></div>
    </div>

    <div class="card">
      <div class="detail-row">
        <div class="avatar-large">
          <img v-if="member.avatar" :src="member.avatar" alt="头像" class="avatar-img" />
          <span v-else class="avatar-text">{{ member.name?.charAt(0) || '?' }}</span>
        </div>
      </div>

      <div class="detail-row">
        <span class="label">姓名</span>
        <span class="value">{{ member.name }}</span>
      </div>

      <div class="detail-row">
        <span class="label">电话</span>
        <span class="value">{{ member.phone || '-' }}</span>
      </div>

      <div class="detail-row">
        <span class="label">私教类型</span>
        <span class="value">{{ member.coach_type === 'monthly' ? '包月' : '按次' }}</span>
      </div>

      <div class="detail-row">
        <span class="label">总课时</span>
        <span class="value">{{ member.total_sessions }}</span>
      </div>

      <div class="detail-row">
        <span class="label">剩余课时</span>
        <span class="value highlight">{{ member.remaining_sessions }}</span>
      </div>

      <div class="detail-row">
        <span class="label">交费日期</span>
        <span class="value">{{ member.pay_date }}</span>
      </div>

      <div class="detail-row">
        <span class="label">交费金额</span>
        <span class="value highlight">¥{{ member.amount }}</span>
      </div>

      <div class="detail-row">
        <span class="label">场地费结算方式</span>
        <span class="value">{{ member.venue_fee_mode === 'percent30_once' ? '一次性30%' : '10节课结算' }}</span>
      </div>

      <div class="detail-row" v-if="member.venue_fee_mode === 'settle_every_10'">
        <span class="label">已参与结算课时</span>
        <span class="value">{{ member.settled_sessions || 0 }}</span>
      </div>

      <div class="detail-row" v-if="member.venue_fee_mode === 'settle_every_10'">
        <span class="label">未结算课时</span>
        <span class="value">{{ member.unsettled_sessions || 0 }}</span>
      </div>

      <div class="detail-row" v-if="member.notes">
        <span class="label">备注</span>
        <span class="value">{{ member.notes }}</span>
      </div>
    </div>

    <p class="readonly-hint">* 此页面为只读模式</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { memberService } from '../services/memberService'

const route = useRoute()
const member = ref(null)

onMounted(async () => {
  const memberId = parseInt(route.params.id)
  member.value = await memberService.getMemberDetail(memberId)
})
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

h2 {
  font-size: 24px;
  color: #333;
}

.avatar-large {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: bold;
  margin: 0 auto 16px;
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

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.detail-row:last-child {
  border-bottom: none;
}

.label {
  color: #999;
  font-weight: 500;
}

.value {
  color: #333;
  font-weight: 600;
  text-align: right;
}

.highlight {
  color: #f57c00;
}

.readonly-hint {
  text-align: center;
  color: #999;
  font-size: 14px;
  margin-top: 16px;
}
</style>
