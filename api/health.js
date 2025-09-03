// ArtText Studio 3.0 - Vercel健康检查API
export default function handler(req, res) {
  // 允许CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'GET') {
    const healthData = {
      status: 'ok',
      service: 'ArtText Studio 3.0',
      version: '3.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      engines: {
        traditional: 'active',
        ascii: 'active',
        chinese: 'active',
        imageascii: 'active',
        videoascii: 'active'
      },
      deployment: {
        platform: 'vercel',
        region: process.env.VERCEL_REGION || 'unknown',
        env: process.env.NODE_ENV || 'production'
      }
    };
    
    res.status(200).json(healthData);
  } else {
    res.setHeader('Allow', ['GET']);
    res.status(405).json({ error: 'Method not allowed' });
  }
}