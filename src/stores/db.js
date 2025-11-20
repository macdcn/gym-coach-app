import { defineStore } from 'pinia'
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'
import { Capacitor } from '@capacitor/core'

// Web 端使用 localStorage，移动端使用 SQLite
export const useDbStore = defineStore('db', {
  state: () => ({
    sqlite: null,
    db: null,
    isReady: false,
    platform: null,
    indexedDB: null, // Web 端用于存储照片
    // Web 端使用的内存存储
    stores: {
      members: [],
      member_terms: [],
      trainings: [],
      training_photos: [], // 这里只存 ID 引用，实际数据在 IndexedDB
      training_actions: [],
      dict_body_parts: [],
      dict_actions: [],
      venue_settlements: []
    },
    nextIds: {
      members: 1,
      member_terms: 1,
      trainings: 1,
      training_photos: 1,
      training_actions: 1,
      dict_body_parts: 1,
      dict_actions: 1,
      venue_settlements: 1
    }
  }),

  actions: {
    async initDatabase() {
      if (this.isReady) return

      try {
        this.platform = Capacitor.getPlatform()
        console.log(`📡 当前平台: ${this.platform}`)
        
        // Web 端使用 localStorage + IndexedDB
        if (this.platform === 'web') {
          console.log('🌐 使用 localStorage + IndexedDB 存储（Web浏览器模式）')
          
          // 初始化 IndexedDB 用于存储照片
          await this.initIndexedDB()
          
          const savedData = localStorage.getItem('gym_coach_db')
          if (savedData) {
            const parsed = JSON.parse(savedData)
            this.stores = parsed.stores || this.stores
            this.nextIds = parsed.nextIds || this.nextIds
          }
          
          // 初始化字典数据（如果没有）
          if (this.stores.dict_body_parts.length === 0) {
            this.initDictionaries()
            this.saveToLocalStorage()
          }
          
          this.isReady = true
        } else {
          // 移动端使用 SQLite
          console.log(`📱 使用 SQLite 存储（${this.platform} 原生 App）`)
          this.sqlite = new SQLiteConnection(CapacitorSQLite)
          
          const dbName = 'gymcoach'
          const isConn = (await this.sqlite.isConnection(dbName, false)).result
          
          if (isConn) {
            this.db = await this.sqlite.retrieveConnection(dbName, false)
          } else {
            this.db = await this.sqlite.createConnection(dbName, false, 'no-encryption', 1, false)
          }
          
          await this.db.open()
          await this.createTables()
          await this.seedDictionaries()
          this.isReady = true
        }
      } catch (error) {
        console.error('数据库初始化失败:', error)
        this.isReady = false
        throw error
      }
    },

    // Web 端：初始化 IndexedDB
    async initIndexedDB() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open('GymCoachDB', 1)
        
        request.onerror = () => {
          console.error('IndexedDB 打开失败')
          reject(request.error)
        }
        
        request.onsuccess = () => {
          this.indexedDB = request.result
          console.log('✅ IndexedDB 初始化成功')
          resolve()
        }
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          
          // 创建照片存储
          if (!db.objectStoreNames.contains('photos')) {
            const photoStore = db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
            photoStore.createIndex('training_id', 'training_id', { unique: false })
            console.log('✅ 创建 photos 对象存储')
          }
          
          // 创建头像存储
          if (!db.objectStoreNames.contains('avatars')) {
            db.createObjectStore('avatars', { keyPath: 'member_id' })
            console.log('✅ 创建 avatars 对象存储')
          }
        }
      })
    },

    // IndexedDB：保存照片
    async savePhotoToIndexedDB(training_id, photo_data) {
      if (!this.indexedDB) return null
      
      return new Promise((resolve, reject) => {
        const transaction = this.indexedDB.transaction(['photos'], 'readwrite')
        const store = transaction.objectStore('photos')
        const request = store.add({ training_id, photo_data })
        
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    },

    // IndexedDB：获取训练的所有照片
    async getPhotosFromIndexedDB(training_id) {
      if (!this.indexedDB) return []
      
      return new Promise((resolve, reject) => {
        const transaction = this.indexedDB.transaction(['photos'], 'readonly')
        const store = transaction.objectStore('photos')
        const index = store.index('training_id')
        const request = index.getAll(training_id)
        
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    },

    // IndexedDB：删除训练的所有照片
    async deletePhotosFromIndexedDB(training_id) {
      if (!this.indexedDB) return
      
      return new Promise(async (resolve, reject) => {
        try {
          const photos = await this.getPhotosFromIndexedDB(training_id)
          const transaction = this.indexedDB.transaction(['photos'], 'readwrite')
          const store = transaction.objectStore('photos')
          
          photos.forEach(photo => {
            store.delete(photo.id)
          })
          
          transaction.oncomplete = () => resolve()
          transaction.onerror = () => reject(transaction.error)
        } catch (error) {
          reject(error)
        }
      })
    },

    // IndexedDB：保存头像
    async saveAvatarToIndexedDB(member_id, avatar_data) {
      if (!this.indexedDB) return
      
      return new Promise((resolve, reject) => {
        const transaction = this.indexedDB.transaction(['avatars'], 'readwrite')
        const store = transaction.objectStore('avatars')
        const request = store.put({ member_id, avatar_data })
        
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    },

    // IndexedDB：获取头像
    async getAvatarFromIndexedDB(member_id) {
      if (!this.indexedDB) return null
      
      return new Promise((resolve, reject) => {
        const transaction = this.indexedDB.transaction(['avatars'], 'readonly')
        const store = transaction.objectStore('avatars')
        const request = store.get(member_id)
        
        request.onsuccess = () => resolve(request.result?.avatar_data || null)
        request.onerror = () => reject(request.error)
      })
    },

    // Web 端：初始化字典数据
    initDictionaries() {
      this.stores.dict_body_parts = [
        { id: 1, name: '胸部' },
        { id: 2, name: '背部' },
        { id: 3, name: '肩部' },
        { id: 4, name: '手臂' },
        { id: 5, name: '臀腿' }
      ]

      this.stores.dict_actions = [
        { id: 1, body_part_id: 1, name: '卧推' },
        { id: 2, body_part_id: 1, name: '上斜' },
        { id: 3, body_part_id: 1, name: '下斜' },
        { id: 4, body_part_id: 1, name: '双杠臂屈伸' },
        { id: 5, body_part_id: 1, name: '夹胸' },
        { id: 6, body_part_id: 2, name: '引体向上' },
        { id: 7, body_part_id: 2, name: '农夫走' },
        { id: 8, body_part_id: 2, name: '半程硬拉' },
        { id: 9, body_part_id: 2, name: '高位下拉' },
        { id: 10, body_part_id: 2, name: '背部划船' },
        { id: 11, body_part_id: 2, name: '大圆肌' },
        { id: 12, body_part_id: 3, name: '坐姿推肩' },
        { id: 13, body_part_id: 3, name: '前平举' },
        { id: 14, body_part_id: 3, name: '哈克推肩' },
        { id: 15, body_part_id: 3, name: '绳索前平举' },
        { id: 16, body_part_id: 3, name: '哑铃飞鸟' },
        { id: 17, body_part_id: 3, name: '杠铃提拉' },
        { id: 18, body_part_id: 3, name: '绳索面拉' },
        { id: 19, body_part_id: 3, name: '反向飞鸟' },
        { id: 20, body_part_id: 4, name: '二头弯举' },
        { id: 21, body_part_id: 4, name: '锤式弯举' },
        { id: 22, body_part_id: 4, name: '牧师椅弯举' },
        { id: 23, body_part_id: 4, name: '三头窄推' },
        { id: 24, body_part_id: 4, name: '颈后臂屈伸' },
        { id: 25, body_part_id: 4, name: '绳索下压' },
        { id: 26, body_part_id: 4, name: '器械三头' },
        { id: 27, body_part_id: 5, name: '哈克深蹲' },
        { id: 28, body_part_id: 5, name: '倒蹬' },
        { id: 29, body_part_id: 5, name: '坐姿挑腿' },
        { id: 30, body_part_id: 5, name: '箭步蹲' },
        { id: 31, body_part_id: 5, name: '高脚杯深蹲' },
        { id: 32, body_part_id: 5, name: '哈克仰卧深蹲' }
      ]
      
      this.nextIds.dict_body_parts = 6
      this.nextIds.dict_actions = 33
    },

    // Web 端：保存到 localStorage（不包含照片数据）
    saveToLocalStorage() {
      if (this.platform === 'web') {
        try {
          // 不保存 training_photos 的 photo_data，只保存引用
          const storesToSave = {
            ...this.stores,
            training_photos: this.stores.training_photos.map(p => ({
              id: p.id,
              training_id: p.training_id
              // photo_data 不保存，存在 IndexedDB 中
            }))
          }
          
          const dataString = JSON.stringify({
            stores: storesToSave,
            nextIds: this.nextIds
          })
          
          // 检查数据大小
          const dataSize = new Blob([dataString]).size
          const sizeInMB = (dataSize / (1024 * 1024)).toFixed(2)
          
          localStorage.setItem('gym_coach_db', dataString)
          console.log(`✅ 数据已保存，大小: ${sizeInMB}MB（照片存储在 IndexedDB）`)
        } catch (error) {
          if (error.name === 'QuotaExceededError' || error.message.includes('quota')) {
            console.error('❌ localStorage 空间不足:', error)
            throw new Error('存储空间已满！\n\n请删除一些旧的训练记录。')
          }
          throw error
        }
      }
    },

    // 移动端：创建 SQLite 表结构
    async createTables() {
      const schema = `
        CREATE TABLE IF NOT EXISTS members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          avatar TEXT,
          name TEXT NOT NULL,
          phone TEXT
        );
        
        CREATE TABLE IF NOT EXISTS member_terms (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          member_id INTEGER NOT NULL,
          coach_type TEXT NOT NULL,
          total_sessions INTEGER NOT NULL,
          remaining_sessions INTEGER NOT NULL,
          pay_date TEXT NOT NULL,
          amount REAL NOT NULL,
          venue_fee_mode TEXT NOT NULL,
          notes TEXT,
          venue_fee_settled INTEGER DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          renew_count INTEGER DEFAULT 0,
          is_refunded INTEGER DEFAULT 0,
          FOREIGN KEY (member_id) REFERENCES members(id)
        );
        
        CREATE TABLE IF NOT EXISTS trainings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          term_id INTEGER NOT NULL,
          member_name TEXT NOT NULL,
          training_date TEXT NOT NULL,
          duration INTEGER NOT NULL,
          settlement_flag INTEGER DEFAULT 0,
          FOREIGN KEY (term_id) REFERENCES member_terms(id)
        );
        
        CREATE TABLE IF NOT EXISTS training_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          training_id INTEGER NOT NULL,
          photo_data TEXT NOT NULL,
          FOREIGN KEY (training_id) REFERENCES trainings(id)
        );
        
        CREATE TABLE IF NOT EXISTS training_actions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          training_id INTEGER NOT NULL,
          body_part_id INTEGER NOT NULL,
          action_id INTEGER NOT NULL,
          sets INTEGER NOT NULL,
          reps INTEGER NOT NULL,
          weight REAL NOT NULL,
          FOREIGN KEY (training_id) REFERENCES trainings(id)
        );
        
        CREATE TABLE IF NOT EXISTS dict_body_parts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL
        );
        
        CREATE TABLE IF NOT EXISTS dict_actions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          body_part_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          FOREIGN KEY (body_part_id) REFERENCES dict_body_parts(id)
        );
        
        CREATE TABLE IF NOT EXISTS venue_settlements (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          mode TEXT NOT NULL,
          total_sessions INTEGER NOT NULL,
          total_fee REAL NOT NULL,
          records_count INTEGER NOT NULL,
          remarks TEXT,
          settlement_date TEXT DEFAULT (datetime('now', 'localtime'))
        );
      `
      
      await this.db.execute(schema)
    },
    
    // 移动端：初始化字典数据
    async seedDictionaries() {
      const checkBodyParts = await this.db.query('SELECT COUNT(*) as count FROM dict_body_parts')
      if (checkBodyParts.values[0].count > 0) return
      
      const bodyParts = ["('胸部')", "('背部')", "('肩部')", "('手臂')", "('臀腿')"]
      await this.db.execute(`INSERT INTO dict_body_parts (name) VALUES ${bodyParts.join(',')}`)
      
      const actions = [
        "(1, '卧推')", "(1, '上斜')", "(1, '下斜')", "(1, '双杠臂屈伸')", "(1, '夹胸')",
        "(2, '引体向上')", "(2, '农夫走')", "(2, '半程硬拉')", "(2, '高位下拉')", "(2, '背部划船')", "(2, '大圆肌')",
        "(3, '坐姿推肩')", "(3, '前平举')", "(3, '哈克推肩')", "(3, '绳索前平举')", "(3, '哑铃飞鸟')", "(3, '杠铃提拉')", "(3, '绳索面拉')", "(3, '反向飞鸟')",
        "(4, '二头弯举')", "(4, '锤式弯举')", "(4, '牧师椅弯举')", "(4, '三头窄推')", "(4, '颈后臂屈伸')", "(4, '绳索下压')", "(4, '器械三头')",
        "(5, '哈克深蹲')", "(5, '倒蹲')", "(5, '坐姿挑腿')", "(5, '箭步蹲')", "(5, '高脚杯深蹲')", "(5, '哈克仰卧深蹲')"
      ]
      await this.db.execute(`INSERT INTO dict_actions (body_part_id, name) VALUES ${actions.join(',')}`)
    },

    // 获取数据库实例（Web 和移动端统一接口）
    getDb() {
      if (!this.isReady) {
        throw new Error('数据库未初始化')
      }
      
      if (this.platform === 'web') {
        // Web 端返回 localStorage 模拟的数据库接口
        return {
          run: async (sql, params = []) => {
            // 简化的 SQL 解析 - 只处理 INSERT 和 UPDATE
            if (sql.includes('INSERT')) {
              const match = sql.match(/INSERT INTO (\w+)/)
              if (match) {
                const table = match[1]
                const id = this.nextIds[table]++
                const item = { id }
                
                // 简单参数映射
                const colMatch = sql.match(/\(([^)]+)\)/)
                if (colMatch) {
                  const cols = colMatch[1].split(',').map(c => c.trim())
                  cols.forEach((col, idx) => {
                    item[col] = params[idx]
                  })
                }
                
                // 如果是 training_photos，将照片保存到 IndexedDB
                if (table === 'training_photos' && item.photo_data) {
                  await this.savePhotoToIndexedDB(item.training_id, item.photo_data)
                  // localStorage 只保存引用，不保存 photo_data
                  delete item.photo_data
                }
                
                // 如果是 members 且有 avatar，将头像保存到 IndexedDB
                if (table === 'members' && item.avatar) {
                  await this.saveAvatarToIndexedDB(id, item.avatar)
                  // localStorage 不保存 avatar
                  delete item.avatar
                }
                
                this.stores[table].push(item)
                this.saveToLocalStorage()
                return { changes: { lastId: id } }
              }
            } else if (sql.includes('UPDATE')) {
              const match = sql.match(/UPDATE (\w+)/)
              if (match) {
                const table = match[1]
                const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/)
                if (whereMatch) {
                  const whereCol = whereMatch[1]
                  const whereVal = params[params.length - 1]
                  const index = this.stores[table].findIndex(item => item[whereCol] == whereVal)
                  
                  if (index !== -1) {
                    // 简单的 SET 解析
                    const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/)
                    if (setMatch) {
                      const sets = setMatch[1].split(',')
                      let paramIdx = 0
                      sets.forEach(set => {
                        const [col, val] = set.split('=').map(s => s.trim())
                        if (val === '?') {
                          this.stores[table][index][col] = params[paramIdx++]
                        } else if (val.includes('+')) {
                          const parts = val.split('+')
                          if (parts[1].trim() === '?') {
                            this.stores[table][index][col] += params[paramIdx++]
                          } else {
                            this.stores[table][index][col] += parseInt(parts[1])
                          }
                        } else if (val.includes('-')) {
                          const parts = val.split('-')
                          if (parts[1].trim() === '?') {
                            this.stores[table][index][col] -= params[paramIdx++]
                          } else {
                            this.stores[table][index][col] -= parseInt(parts[1])
                          }
                        }
                      })
                    }
                  }
                }
                this.saveToLocalStorage()
                return { changes: { changes: 1 } }
              }
            } else if (sql.includes('DELETE')) {
              const match = sql.match(/DELETE FROM (\w+)/)
              if (match) {
                const table = match[1]
                const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/)
                if (whereMatch) {
                  const whereCol = whereMatch[1]
                  const whereVal = params[0]
                  
                  // 如果删除 training_photos，也要删除 IndexedDB 中的照片
                  if (table === 'training_photos' && whereCol === 'training_id') {
                    await this.deletePhotosFromIndexedDB(whereVal)
                  }
                  
                  this.stores[table] = this.stores[table].filter(item => item[whereCol] != whereVal)
                  this.saveToLocalStorage()
                }
                return { changes: { changes: 1 } }
              }
            }
            return { changes: { lastId: 0 } }
          },
          
          query: async (sql, params = []) => {
            const match = sql.match(/FROM (\w+)/)
            if (!match) return { values: [] }
            
            const table = match[1]
            let results = [...(this.stores[table] || [])]
            
            // 如果是 training_photos，从 IndexedDB 获取照片数据
            if (table === 'training_photos') {
              const enhancedResults = []
              for (const photo of results) {
                if (photo.training_id) {
                  const photos = await this.getPhotosFromIndexedDB(photo.training_id)
                  enhancedResults.push(...photos.map(p => ({
                    id: p.id,
                    training_id: p.training_id,
                    photo_data: p.photo_data
                  })))
                }
              }
              results = enhancedResults
            }
            
            // 如果是 members，从 IndexedDB 获取头像
            if (table === 'members') {
              for (const member of results) {
                const avatar = await this.getAvatarFromIndexedDB(member.id)
                if (avatar) {
                  member.avatar = avatar
                }
              }
            }
            
            // 处理 JOIN
            if (sql.includes('JOIN') && table === 'members') {
              results = results.map(member => {
                const term = this.stores.member_terms.find(t => 
                  t.member_id === member.id && t.is_active === 1
                )
                return term ? { ...member, ...term, term_id: term.id } : member
              })
            }
            
            // 处理 WHERE
            if (sql.includes('WHERE')) {
              const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/)
              if (whereMatch && params.length > 0) {
                const col = whereMatch[1]
                const val = params[0]
                results = results.filter(item => item[col] == val)
              }
            }
            
            // 处理 ORDER BY
            if (sql.includes('ORDER BY')) {
              const orderMatch = sql.match(/ORDER BY\s+(\w+)\s+(ASC|DESC)?/)
              if (orderMatch) {
                const col = orderMatch[1]
                const dir = orderMatch[2] || 'ASC'
                results.sort((a, b) => {
                  if (dir === 'DESC') return b[col] - a[col]
                  return a[col] - b[col]
                })
              }
            }
            
            return { values: results }
          },
          
          execute: async (sql) => {
            return { changes: { changes: 0 } }
          }
        }
      } else {
        // 移动端返回真正的 SQLite 接口
        return {
          run: async (sql, params = []) => await this.db.run(sql, params),
          query: async (sql, params = []) => await this.db.query(sql, params),
          execute: async (sql) => await this.db.execute(sql)
        }
      }
    }
  }
})
