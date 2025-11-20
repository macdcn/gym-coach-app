import { useDbStore } from '../stores/db'

export const memberService = {
  // 获取所有会员及其当前活跃期
  async getAllMembers() {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = `
      SELECT 
        m.id, m.avatar, m.name, m.phone,
        mt.id as term_id, mt.coach_type, mt.total_sessions, 
        mt.remaining_sessions, mt.pay_date, mt.amount, 
        mt.venue_fee_mode, mt.notes, mt.venue_fee_settled, mt.renew_count, mt.is_refunded
      FROM members m
      LEFT JOIN member_terms mt ON m.id = mt.member_id AND mt.is_active = 1
      ORDER BY m.id DESC
    `
    
    const result = await db.query(query)
    return result.values || []
  },

  // 添加会员
  async addMember(memberData) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const memberResult = await db.run(
      'INSERT INTO members (avatar, name, phone) VALUES (?, ?, ?)',
      [memberData.avatar || '', memberData.name, memberData.phone || '']
    )
    
    const memberId = memberResult.changes.lastId
    
    // 创建首个课期
    await db.run(
      `INSERT INTO member_terms 
       (member_id, coach_type, total_sessions, remaining_sessions, pay_date, amount, venue_fee_mode, notes, is_active, renew_count, is_refunded)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        memberId,
        memberData.coach_type,
        memberData.total_sessions,
        memberData.total_sessions,
        memberData.pay_date,
        memberData.amount,
        memberData.venue_fee_mode,
        memberData.notes || '',
        1,  // is_active
        0,  // renew_count 初始为0
        0   // is_refunded 初始为0（未退费）
      ]
    )

    // 如果是一次性30%场地费，立即结算
    if (memberData.venue_fee_mode === 'percent30_once') {
      const venueFee = memberData.amount * 0.3
      await db.run(
        `INSERT INTO venue_settlements (mode, total_sessions, total_fee, records_count, remarks)
         VALUES (?, ?, ?, ?, ?)`,
        ['percent30_once', memberData.total_sessions, venueFee, 0, `会员: ${memberData.name}`]
      )
    }
    
    return memberId
  },

  // 获取会员详情
  async getMemberDetail(memberId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const memberQuery = `
      SELECT 
        m.*, 
        mt.id as term_id, mt.coach_type, mt.total_sessions,
        mt.remaining_sessions, mt.pay_date, mt.amount,
        mt.venue_fee_mode, mt.notes, mt.venue_fee_settled, mt.is_refunded
      FROM members m
      LEFT JOIN member_terms mt ON m.id = mt.member_id AND mt.is_active = 1
      WHERE m.id = ?
    `
    
    const memberResult = await db.query(memberQuery, [memberId])
    if (!memberResult.values || memberResult.values.length === 0) {
      return null
    }
    
    const member = memberResult.values[0]
    
    // 计算场地费结算信息
    if (member.term_id) {
      const settledQuery = `
        SELECT COUNT(*) as count 
        FROM trainings 
        WHERE term_id = ? AND settlement_flag = 1
      `
      const settledResult = await db.query(settledQuery, [member.term_id])
      member.settled_sessions = settledResult.values[0].count || settledResult.values[0].cnt || 0
      
      const unsettledQuery = `
        SELECT COUNT(*) as count 
        FROM trainings 
        WHERE term_id = ? AND settlement_flag = 0
      `
      const unsettledResult = await db.query(unsettledQuery, [member.term_id])
      member.unsettled_sessions = unsettledResult.values[0].count || unsettledResult.values[0].cnt || 0
    }
    
    return member
  },

  // 删除会员
  async deleteMember(memberId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const member = await this.getMemberDetail(memberId)
    if (!member) {
      throw new Error('会员不存在')
    }
    
    // 检查是否是10节课结算模式
    if (member.venue_fee_mode === 'settle_every_10') {
      const trainingsQuery = `
        SELECT id, settlement_flag 
        FROM trainings 
        WHERE term_id = ?
      `
      const trainingsResult = await db.query(trainingsQuery, [member.term_id])
      const trainings = trainingsResult.values || []
      
      const unsettledCount = trainings.filter(t => t.settlement_flag === 0).length
      const settledCount = trainings.filter(t => t.settlement_flag === 1).length
      
      if (unsettledCount > 0) {
        const confirmed = confirm(
          `检测到该会员有 ${unsettledCount} 条未结算的训练记录。\n\n` +
          `删除后：\n` +
          `✅ 保留 ${unsettledCount} 条未结算记录\n` +
          `❌ 删除 ${settledCount} 条已结算记录\n` +
          `❌ 删除会员信息\n\n` +
          `是否继续？`
        )
        
        if (!confirmed) {
          return { cancelled: true }
        }
        
        const settledTrainings = trainings.filter(t => t.settlement_flag === 1)
        for (const training of settledTrainings) {
          await db.run('DELETE FROM training_actions WHERE training_id = ?', [training.id])
          await db.run('DELETE FROM training_photos WHERE training_id = ?', [training.id])
          await db.run('DELETE FROM trainings WHERE id = ?', [training.id])
        }
      } else {
        for (const training of trainings) {
          await db.run('DELETE FROM training_actions WHERE training_id = ?', [training.id])
          await db.run('DELETE FROM training_photos WHERE training_id = ?', [training.id])
          await db.run('DELETE FROM trainings WHERE id = ?', [training.id])
        }
      }
    } else {
      const trainingsQuery = `SELECT id FROM trainings WHERE term_id = ?`
      const trainingsResult = await db.query(trainingsQuery, [member.term_id])
      const trainings = trainingsResult.values || []
      
      for (const training of trainings) {
        await db.run('DELETE FROM training_actions WHERE training_id = ?', [training.id])
        await db.run('DELETE FROM training_photos WHERE training_id = ?', [training.id])
        await db.run('DELETE FROM trainings WHERE id = ?', [training.id])
      }
    }
    
    await db.run('DELETE FROM member_terms WHERE member_id = ?', [memberId])
    await db.run('DELETE FROM members WHERE id = ?', [memberId])
    
    return { success: true }
  },

  // 退费
  async refundMember(memberId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const member = await this.getMemberDetail(memberId)
    if (!member || !member.term_id) {
      throw new Error('会员信息不存在')
    }
    
    const unsettledQuery = `
      SELECT COUNT(*) as count
      FROM trainings
      WHERE term_id = ? AND settlement_flag = 0
    `
    const unsettledResult = await db.query(unsettledQuery, [member.term_id])
    const unsettledCount = unsettledResult.values[0]?.count || unsettledResult.values[0]?.cnt || 0
    
    const usedSessions = member.total_sessions - member.remaining_sessions
    const refundAmount = (member.remaining_sessions * (member.amount / member.total_sessions)).toFixed(2)
    
    await db.run(
      'UPDATE member_terms SET is_refunded = 1 WHERE id = ?',
      [member.term_id]
    )
    
    return {
      refundAmount,
      usedSessions,
      unsettledCount
    }
  },

  // 续费
  async renewMember(memberId, renewData) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const member = await this.getMemberDetail(memberId)
    if (!member) {
      throw new Error('会员不存在')
    }
    
    // 更新当前活跃期（清零课时重新开始，增加续费次数，恢复正常状态）
    await db.run(
      `UPDATE member_terms 
       SET total_sessions = ?,
           remaining_sessions = ?,
           amount = ?,
           pay_date = ?,
           renew_count = renew_count + 1,
           is_refunded = 0
       WHERE id = ?`,
      [
        renewData.sessions, 
        renewData.sessions, 
        renewData.amount, 
        new Date().toISOString().split('T')[0],
        member.term_id
      ]
    )
  }
}
