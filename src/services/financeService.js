import { useDbStore } from '../stores/db'

export const financeService = {
  // 按时间范围统计收入与支出
  async getStatistics(startDate, endDate) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    console.log(`📊 财务统计查询: ${startDate} 至 ${endDate}`)
    
    // 统计收入
    const incomeQuery = `
      SELECT amount
      FROM member_terms
      WHERE pay_date >= ? AND pay_date <= ?
    `
    const incomeResult = await db.query(incomeQuery, [startDate, endDate])
    
    // 手动计算总收入
    let totalIncome = 0
    if (incomeResult.values && incomeResult.values.length > 0) {
      totalIncome = incomeResult.values.reduce((sum, term) => {
        return sum + (term.amount || 0)
      }, 0)
    }
    
    console.log('收入查询结果:', incomeResult.values)
    console.log('总收入:', totalIncome)
    
    // 统计已支出场地费（已结算）
    const settledVenueQuery = `
      SELECT total_fee
      FROM venue_settlements
      WHERE created_at >= ? AND created_at <= ?
    `
    const settledVenueResult = await db.query(settledVenueQuery, [startDate, endDate])
    
    // 手动计算已支出场地费
    let settledVenueFee = 0
    if (settledVenueResult.values && settledVenueResult.values.length > 0) {
      settledVenueFee = settledVenueResult.values.reduce((sum, settlement) => {
        return sum + (settlement.total_fee || 0)
      }, 0)
    }
    
    console.log('已支出场地费查询结果:', settledVenueResult.values)
    console.log('已支出场地费:', settledVenueFee)
    
    // 统计未支出场地费
    // 1. 一次性30%模式：付款时已经结算，不计入未支出
    // 2. 10节课结算模式：(总金额 * 30%) - 已结算的金额 = 未支出
    // 查询所有10节课结算模式的会员课期
    const totalVenueFeeQuery = `
      SELECT amount
      FROM member_terms
      WHERE pay_date >= ? AND pay_date <= ?
        AND venue_fee_mode = 'settle_every_10'
    `
    const totalVenueFeeResult = await db.query(totalVenueFeeQuery, [startDate, endDate])
    
    // 手动计算总应付场地费（因为 localStorage 模拟不支持 SQL 数学运算）
    let totalVenueFeeExpected = 0
    if (totalVenueFeeResult.values && totalVenueFeeResult.values.length > 0) {
      totalVenueFeeExpected = totalVenueFeeResult.values.reduce((sum, term) => {
        return sum + (term.amount * 0.3)
      }, 0)
    }
    
    console.log('应付场地费查询结果:', totalVenueFeeResult.values)
    console.log('总应付场地费(10节课模式):', totalVenueFeeExpected)
    
    // 查询该时间段内10节课模式已结算的场地费
    const settledVenueFee10Query = `
      SELECT total_fee
      FROM venue_settlements
      WHERE created_at >= ? AND created_at <= ?
        AND mode = 'settle_every_10'
    `
    const settledVenueFee10Result = await db.query(settledVenueFee10Query, [startDate, endDate])
    
    // 手动计算10节课模式已结算场地费
    let settledVenueFee10 = 0
    if (settledVenueFee10Result.values && settledVenueFee10Result.values.length > 0) {
      settledVenueFee10 = settledVenueFee10Result.values.reduce((sum, settlement) => {
        return sum + (settlement.total_fee || 0)
      }, 0)
    }
    
    console.log('已结算场地费(10节课模式):', settledVenueFee10)
    
    // 未支出场地费 = 应付总额 - 已结算
    const unsettledVenueFee = Math.max(0, totalVenueFeeExpected - settledVenueFee10)
    
    console.log('未支出场地费:', unsettledVenueFee)
    
    return {
      totalIncome,
      settledVenueFee,      // 已支出场地费
      unsettledVenueFee,    // 未支出场地费
      totalVenueFee: settledVenueFee,  // 保持兼容性
      netIncome: totalIncome - settledVenueFee
    }
  },

  // 按月统计
  async getMonthlyStatistics(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const lastDay = new Date(year, month, 0).getDate()
    const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`
    
    return await this.getStatistics(startDate, endDate)
  },

  // 按季度统计
  async getQuarterlyStatistics(year, quarter) {
    const startMonth = (quarter - 1) * 3 + 1
    const endMonth = startMonth + 2
    const startDate = `${year}-${String(startMonth).padStart(2, '0')}-01`
    const lastDay = new Date(year, endMonth + 1, 0).getDate()
    const endDate = `${year}-${String(endMonth).padStart(2, '0')}-${lastDay}`
    
    return await this.getStatistics(startDate, endDate)
  },

  // 按年统计
  async getYearlyStatistics(year) {
    const startDate = `${year}-01-01`
    const endDate = `${year}-12-31`
    
    return await this.getStatistics(startDate, endDate)
  }
}
