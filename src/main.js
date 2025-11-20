import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/main.css'

// 导入 jeep-sqlite Web 组件
import { defineCustomElements as jeepSqlite } from 'jeep-sqlite/loader'

// 注册 Web Components
jeepSqlite(window)

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
