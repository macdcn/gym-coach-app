import { useDbStore } from '../stores/db'

export const shareService = {
  // 获取会员某日的训练记录
  async getTrainingByDate(memberId, date) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    const query = `
      SELECT 
        t.id, t.train_date, t.duration, t.coach_comment,
        m.name as member_name,
        bp.name as body_part_name
      FROM trainings t
      INNER JOIN members m ON t.member_id = m.id
      INNER JOIN dict_body_parts bp ON t.body_part_id = bp.id
      WHERE t.member_id = ? AND t.train_date = ?
    `
    
    const result = await db.query(query, [memberId, date])
    if (!result.values || result.values.length === 0) {
      return null
    }
    
    const training = result.values[0]
    
    // 加载动作
    const actionsQuery = `
      SELECT da.name
      FROM training_actions ta
      INNER JOIN dict_actions da ON ta.action_id = da.id
      WHERE ta.training_id = ?
    `
    const actionsResult = await db.query(actionsQuery, [training.id])
    training.actions = actionsResult.values?.map(a => a.name) || []
    
    // 加载照片
    const photosQuery = `
      SELECT file_uri FROM training_photos WHERE training_id = ?
    `
    const photosResult = await db.query(photosQuery, [training.id])
    training.photos = photosResult.values?.map(p => p.file_uri) || []
    
    return training
  },

  // 获取会员当前课期的所有训练记录
  async getMemberTermTrainings(memberId) {
    const dbStore = useDbStore()
    const db = dbStore.getDb()
    
    // 获取当前活跃课期
    const termQuery = `
      SELECT id, pay_date FROM member_terms 
      WHERE member_id = ? AND is_active = 1
    `
    const termResult = await db.query(termQuery, [memberId])
    if (!termResult.values || termResult.values.length === 0) {
      return null
    }
    
    const term = termResult.values[0]
    
    // 获取该课期的所有训练记录
    const trainingsQuery = `
      SELECT 
        t.id, t.train_date, t.duration, t.coach_comment,
        m.name as member_name,
        bp.name as body_part_name
      FROM trainings t
      INNER JOIN members m ON t.member_id = m.id
      INNER JOIN dict_body_parts bp ON t.body_part_id = bp.id
      WHERE t.term_id = ?
      ORDER BY t.train_date ASC
    `
    
    const result = await db.query(trainingsQuery, [term.id])
    const trainings = result.values || []
    
    // 加载每条记录的动作
    for (const training of trainings) {
      const actionsQuery = `
        SELECT da.name
        FROM training_actions ta
        INNER JOIN dict_actions da ON ta.action_id = da.id
        WHERE ta.training_id = ?
      `
      const actionsResult = await db.query(actionsQuery, [training.id])
      training.actions = actionsResult.values?.map(a => a.name) || []
    }
    
    return {
      memberName: trainings[0]?.member_name || '',
      startDate: term.pay_date,
      endDate: trainings[trainings.length - 1]?.train_date || term.pay_date,
      trainings
    }
  },

  // 生成训练日分享HTML
  generateDailyHtml(training) {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${training.member_name} 训练记录</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    }
    h1 {
      color: #333;
      margin-bottom: 20px;
      text-align: center;
      font-size: 24px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #eee;
    }
    .label {
      color: #666;
      font-weight: 500;
    }
    .value {
      color: #333;
      font-weight: bold;
    }
    .actions {
      margin-top: 20px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .actions h3 {
      color: #555;
      margin-bottom: 12px;
      font-size: 16px;
    }
    .action-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .action-tag {
      background: #667eea;
      color: white;
      padding: 6px 12px;
      border-radius: 16px;
      font-size: 14px;
    }
    .photos {
      margin-top: 20px;
    }
    .photos h3 {
      color: #555;
      margin-bottom: 12px;
      font-size: 16px;
    }
    .photo-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
    }
    .photo-grid img {
      width: 100%;
      height: 150px;
      object-fit: cover;
      border-radius: 8px;
    }
    .comment {
      margin-top: 20px;
      padding: 16px;
      background: #fff9e6;
      border-left: 4px solid #ffc107;
      border-radius: 4px;
    }
    .comment h3 {
      color: #f57c00;
      margin-bottom: 8px;
      font-size: 16px;
    }
    .comment p {
      color: #555;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>💪 ${training.member_name} 的训练记录</h1>
    
    <div class="info-row">
      <span class="label">训练时间</span>
      <span class="value">${training.train_date}</span>
    </div>
    
    <div class="info-row">
      <span class="label">训练部位</span>
      <span class="value">${training.body_part_name}</span>
    </div>
    
    <div class="info-row">
      <span class="label">训练时长</span>
      <span class="value">${training.duration} 分钟</span>
    </div>
    
    ${training.actions && training.actions.length > 0 ? `
    <div class="actions">
      <h3>训练动作</h3>
      <div class="action-list">
        ${training.actions.map(action => `<span class="action-tag">${action}</span>`).join('')}
      </div>
    </div>
    ` : ''}
    
    ${training.photos && training.photos.length > 0 ? `
    <div class="photos">
      <h3>训练照片</h3>
      <div class="photo-grid">
        ${training.photos.map(photo => `<img src="${photo}" alt="训练照片" />`).join('')}
      </div>
    </div>
    ` : ''}
    
    ${training.coach_comment ? `
    <div class="comment">
      <h3>教练点评</h3>
      <p>${training.coach_comment}</p>
    </div>
    ` : ''}
  </div>
</body>
</html>
    `
  },

  // 生成课期总结HTML
  generateTermSummaryHtml(data) {
    const totalDays = data.trainings.length
    const dateRange = data.endDate 
      ? new Date(data.endDate).getTime() - new Date(data.startDate).getTime()
      : 0
    const daysDiff = Math.ceil(dateRange / (1000 * 60 * 60 * 24))
    const frequency = daysDiff > 0 ? (totalDays / daysDiff * 7).toFixed(1) : 0

    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.memberName} 训练总结</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    }
    h1 {
      color: #333;
      margin-bottom: 24px;
      text-align: center;
      font-size: 28px;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .summary-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px;
      border-radius: 8px;
      text-align: center;
    }
    .summary-card h3 {
      font-size: 14px;
      margin-bottom: 8px;
      opacity: 0.9;
    }
    .summary-card p {
      font-size: 24px;
      font-weight: bold;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 16px;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #eee;
    }
    th {
      background: #f8f9fa;
      color: #555;
      font-weight: 600;
    }
    tr:hover {
      background: #f8f9fa;
    }
    .actions-cell {
      font-size: 13px;
      color: #666;
    }
    .footer {
      margin-top: 24px;
      text-align: center;
      color: #999;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🏆 ${data.memberName} 训练总结报告</h1>
    
    <div class="summary">
      <div class="summary-card">
        <h3>开始日期</h3>
        <p>${data.startDate}</p>
      </div>
      <div class="summary-card">
        <h3>结束日期</h3>
        <p>${data.endDate || '-'}</p>
      </div>
      <div class="summary-card">
        <h3>训练天数</h3>
        <p>${totalDays}</p>
      </div>
      <div class="summary-card">
        <h3>训练频率</h3>
        <p>${frequency}次/周</p>
      </div>
    </div>
    
    <table>
      <thead>
        <tr>
          <th>日期</th>
          <th>部位</th>
          <th>动作</th>
          <th>时长</th>
        </tr>
      </thead>
      <tbody>
        ${data.trainings.map(t => `
          <tr>
            <td>${t.train_date}</td>
            <td>${t.body_part_name}</td>
            <td class="actions-cell">${t.actions.join('、')}</td>
            <td>${t.duration}分钟</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    
    <div class="footer">
      <p>感谢您的信任与坚持！💪</p>
    </div>
  </div>
</body>
</html>
    `
  }
}
