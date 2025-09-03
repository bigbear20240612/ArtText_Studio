// ArtText Studio 3.0 - 简单分析API
export default function handler(req, res) {
  // 设置CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  
  if (req.method === 'POST') {
    try {
      const { event, engine, data } = req.body;
      
      // 简单的事件记录（生产环境中应该存储到数据库）
      const analyticsData = {
        timestamp: new Date().toISOString(),
        event: event,
        engine: engine,
        data: data,
        userAgent: req.headers['user-agent'],
        ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
        referer: req.headers.referer
      };
      
      // 在生产环境中，这里应该存储到数据库或分析服务
      console.log('Analytics Event:', analyticsData);
      
      res.status(200).json({ 
        success: true, 
        message: 'Event recorded',
        timestamp: analyticsData.timestamp 
      });
    } catch (error) {
      console.error('Analytics Error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to record event' 
      });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).json({ error: 'Method not allowed' });
  }
}