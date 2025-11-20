<template>
  <div id="app">
    <div v-if="!isDbReady" class="loading-screen">
      <div class="loading-content">
        <div class="spinner"></div>
        <p>💾 数据库初始化中...</p>
      </div>
    </div>
    <template v-else>
      <div class="main-content">
        <router-view />
      </div>
      <nav class="navbar">
        <router-link to="/members">会员</router-link>
        <router-link to="/trainings">训练</router-link>
        <router-link to="/finance">财务</router-link>
        <router-link to="/share">分享</router-link>
      </nav>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useDbStore } from './stores/db'

const dbStore = useDbStore()
const isDbReady = ref(false)

onMounted(async () => {
  try {
    console.log('开始初始化数据库...')
    await dbStore.initDatabase()
    console.log('数据库初始化完成')
    isDbReady.value = true
  } catch (error) {
    console.error('数据库初始化失败:', error)
    alert('数据库初始化失败，请刷新页面')
  }
})
</script>

<style scoped>
.loading-screen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-content {
  text-align: center;
  color: white;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-content p {
  font-size: 16px;
  font-weight: 500;
}

.main-content {
  padding-bottom: 70px; /* 为底部导航留出空间 */
}

.navbar {
  display: flex;
  justify-content: space-around;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 12px 0;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  box-shadow: 0 -4px 12px rgba(102, 126, 234, 0.3);
}

.navbar a {
  color: white;
  text-decoration: none;
  font-size: 15px;
  font-weight: 600;
  padding: 10px 20px;
  border-radius: 8px;
  transition: all 0.3s;
  position: relative;
}

.navbar a::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 2px;
  background: white;
  transition: width 0.3s;
}

.navbar a:hover::before,
.navbar a.router-link-active::before {
  width: 80%;
}

.navbar a.router-link-active {
  background: rgba(255,255,255,0.25);
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}
</style>
