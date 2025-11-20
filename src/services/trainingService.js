import { useDbStore } from '../stores/db'

export const trainingService = {
  // 获取有剩余课时的会员列表
  async getActiveMembers() {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = `
      SELECT 
        m.id, m.name, m.avatar,
        mt.id as term_id, mt.remaining_sessions, mt.venue_fee_mode
      FROM members m
      INNER JOIN member_terms mt ON m.id = mt.member_id AND mt.is_active = 1
      WHERE mt.remaining_sessions > 0
      ORDER BY m.name
    `
    
    const result = await db.query(query)
    return result.values || []
  },

  // 添加训练记录
  async addTraining(trainingData) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 插入训练记录
    const trainingResult = await db.run(
      `INSERT INTO trainings 
       (member_id, term_id, train_date, duration, body_part_id, coach_comment, settlement_flag)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        trainingData.member_id,
        trainingData.term_id,
        trainingData.train_date,
        trainingData.duration,
        trainingData.body_part_id,
        trainingData.coach_comment || '',
        trainingData.settlement_flag || 0
      ]
    )
    
    const trainingId = trainingResult.changes.lastId
    
    // 插入动作
    if (trainingData.actions && trainingData.actions.length > 0) {
      for (const actionId of trainingData.actions) {
        await db.run(
          'INSERT INTO training_actions (training_id, action_id) VALUES (?, ?)',
          [trainingId, actionId]
        )
      }
    }
    
    // 插入照片
    if (trainingData.photos && trainingData.photos.length > 0) {
      for (const photoUri of trainingData.photos) {
        await db.run(
          'INSERT INTO training_photos (training_id, file_uri) VALUES (?, ?)',
          [trainingId, photoUri]
        )
      }
    }
    
    // 扣减课时
    await db.run(
      'UPDATE member_terms SET remaining_sessions = remaining_sessions - 1 WHERE id = ?',
      [trainingData.term_id]
    )
    
    return trainingId
  },

  // 获取所有训练记录
  async getAllTrainings() {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = `
      SELECT 
        t.id, t.train_date, t.duration, t.coach_comment, t.settlement_flag, t.term_id, t.body_part_id,
        m.id as member_id, m.name as member_name, m.avatar,
        bp.name as body_part_name,
        mt.venue_fee_mode, mt.total_sessions
      FROM trainings t
      INNER JOIN members m ON t.member_id = m.id
      INNER JOIN dict_body_parts bp ON t.body_part_id = bp.id
      INNER JOIN member_terms mt ON t.term_id = mt.id
      ORDER BY t.train_date DESC, t.id DESC
    `
    
    const result = await db.query(query)
    const trainings = result.values || []
    
    // 加载每条记录的动作和照片，并计算结算状态
    for (const training of trainings) {
      // 加载动作（每次都重新赋值，不是push）
      const actionsQuery = `
        SELECT da.name
        FROM training_actions ta
        INNER JOIN dict_actions da ON ta.action_id = da.id
        WHERE ta.training_id = ?
      `
      const actionsResult = await db.query(actionsQuery, [training.id])
      training.actions = actionsResult.values?.map(a => a.name) || []
      
      console.log(`训练ID ${training.id} 加载了 ${training.actions.length} 个动作:`, training.actions)
      
      // 加载照片
      const photosQuery = `
        SELECT file_uri FROM training_photos WHERE training_id = ?
      `
      const photosResult = await db.query(photosQuery, [training.id])
      training.photos = photosResult.values?.map(p => p.file_uri) || []
      
      // 计算结算状态（10节课结算模式）
      if (training.venue_fee_mode === 'settle_every_10') {
        // 统计该课期的总训练次数
        const totalQuery = `SELECT COUNT(*) as count FROM trainings WHERE term_id = ?`
        const totalResult = await db.query(totalQuery, [training.term_id])
        const totalCount = totalResult.values?.[0]?.count || 0
        
        // 统计已结算的训练次数
        const settledQuery = `SELECT COUNT(*) as count FROM trainings WHERE term_id = ? AND settlement_flag = 1`
        const settledResult = await db.query(settledQuery, [training.term_id])
        const settledCount = settledResult.values?.[0]?.count || 0
        
        // 判断是否全部结清：总次数 >= 课时总数 且 已结算次数 = 总次数
        training.isFullySettled = totalCount >= training.total_sessions && settledCount === totalCount
      } else {
        // 一次怢30%模式，默认全部结清
        training.isFullySettled = true
      }
    }
    
    return trainings
  },

  // 获取待结算的10节课记录
  async getPendingSettlements() {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = `
      SELECT 
        t.id, t.train_date, t.duration,
        m.name as member_name,
        bp.name as body_part_name
      FROM trainings t
      INNER JOIN members m ON t.member_id = m.id
      INNER JOIN member_terms mt ON t.term_id = mt.id
      INNER JOIN dict_body_parts bp ON t.body_part_id = bp.id
      WHERE mt.venue_fee_mode = 'settle_every_10' AND t.settlement_flag = 0
      ORDER BY t.train_date ASC, t.id ASC
      LIMIT 10
    `
    
    const result = await db.query(query)
    console.log('查询到的待结算记录:', result.values)
    console.log('待结算记录数量:', result.values?.length || 0)
    return result.values || []
  },

  // 检查是否达到10节结算条件
  async checkSettlementReady() {
    const pending = await this.getPendingSettlements()
    return pending.length >= 10
  },

  // 批量结算场地费（只结算传入的训练ID，不超过10条）
  async settleBatch(trainingIds) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 确保只结算10条
    if (trainingIds.length > 10) {
      console.warn(`警告：传入了 ${trainingIds.length} 条记录，但只会结算前10条`)
      trainingIds = trainingIds.slice(0, 10)
    }
    
    console.log(`开始结算 ${trainingIds.length} 条记录:`, trainingIds)
    
    const now = new Date().toISOString()
    
    // 创建结算记录
    const settlementResult = await db.run(
      `INSERT INTO venue_settlements 
       (mode, created_at, total_sessions, total_fee, records_count, remarks)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['settle_every_10', now, 10, 10, trainingIds.length, '10节课批量结算']
    )
    
    const settlementId = settlementResult.changes.lastId
    console.log('结算记录已创建，ID:', settlementId)
    
    // 更新训练记录的结算标志（只更新传入的ID）
    for (const trainingId of trainingIds) {
      await db.run(
        'UPDATE trainings SET settlement_flag = 1, settlement_id = ? WHERE id = ?',
        [settlementId, trainingId]
      )
      console.log(`训练记录 ${trainingId} 已标记为已结算`)
    }
    
    console.log(`✅ 结算完成，共结算 ${trainingIds.length} 条记录`)
    
    return settlementId
  },

  // 获取字典数据
  async getBodyParts() {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    const result = await db.query('SELECT * FROM dict_body_parts ORDER BY id')
    return result.values || []
  },

  async getActionsByBodyPart(bodyPartId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    const result = await db.query(
      'SELECT * FROM dict_actions WHERE body_part_id = ? ORDER BY id',
      [bodyPartId]
    )
    return result.values || []
  },

  // 删除训练记录
  async deleteTraining(trainingId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 获取训练记录信息，用于还原课时
    const trainingQuery = 'SELECT term_id FROM trainings WHERE id = ?'
    const trainingResult = await db.query(trainingQuery, [trainingId])
    
    if (trainingResult.values && trainingResult.values.length > 0) {
      const termId = trainingResult.values[0].term_id
      
      // 还原课时（+1）
      await db.run(
        'UPDATE member_terms SET remaining_sessions = remaining_sessions + 1 WHERE id = ?',
        [termId]
      )
    }
    
    // 删除训练动作
    await db.run('DELETE FROM training_actions WHERE training_id = ?', [trainingId])
    
    // 删除训练照片
    await db.run('DELETE FROM training_photos WHERE training_id = ?', [trainingId])
    
    // 删除训练记录
    await db.run('DELETE FROM trainings WHERE id = ?', [trainingId])
  },

  // 更新训练记录
  async updateTraining(trainingData) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 更新训练记录主表
    await db.run(
      `UPDATE trainings 
       SET train_date = ?,
           duration = ?,
           body_part_id = ?,
           coach_comment = ?
       WHERE id = ?`,
      [
        trainingData.train_date,
        trainingData.duration,
        trainingData.body_part_id,
        trainingData.coach_comment || '',
        trainingData.id
      ]
    )
    
    // 删除旧的动作，插入新的
    await db.run('DELETE FROM training_actions WHERE training_id = ?', [trainingData.id])
    if (trainingData.actions && trainingData.actions.length > 0) {
      for (const actionId of trainingData.actions) {
        await db.run(
          'INSERT INTO training_actions (training_id, action_id) VALUES (?, ?)',
          [trainingData.id, actionId]
        )
      }
    }
    
    // 删除旧的照片，插入新的
    await db.run('DELETE FROM training_photos WHERE training_id = ?', [trainingData.id])
    if (trainingData.photos && trainingData.photos.length > 0) {
      for (const photoUri of trainingData.photos) {
        await db.run(
          'INSERT INTO training_photos (training_id, file_uri) VALUES (?, ?)',
          [trainingData.id, photoUri]
        )
      }
    }
  },

  // 获取训练记录的动作
  async getTrainingActions(trainingId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = 'SELECT action_id FROM training_actions WHERE training_id = ?'
    const result = await db.query(query, [trainingId])
    return result.values || []
  },

  // 获取训练记录的照片
  async getTrainingPhotos(trainingId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = 'SELECT file_uri as photo_data FROM training_photos WHERE training_id = ?'
    const result = await db.query(query, [trainingId])
    return result.values || []
  }
}
