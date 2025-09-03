# ArtText Studio 3.0 服务器部署指南

## 📋 项目特性

ArtText Studio 3.0 是一个**纯前端项目**，具有以下特性：
- ✅ 无需后端服务器
- ✅ 无需数据库
- ✅ 纯静态文件部署
- ✅ 支持本地文件处理
- ✅ 所有计算在浏览器端完成

## 🚀 部署方案选择

### 方案一：免费静态托管平台（推荐）

#### 1. Vercel 部署（最简单）
**适用场景**：个人项目、快速上线、自动部署

**步骤**：
1. 访问 [vercel.com](https://vercel.com)
2. 使用GitHub账号登录
3. 创建新项目，上传项目文件
4. 自动部署完成，获得 `https://your-project.vercel.app` 域名

**配置文件**：创建 `vercel.json`
```json
{
  "version": 2,
  "name": "arttext-studio",
  "builds": [
    {
      "src": "index.html",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/$1"
    }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

#### 2. Netlify 部署
**适用场景**：需要表单处理、函数功能

**步骤**：
1. 访问 [netlify.com](https://netlify.com)
2. 拖拽项目文件夹到部署区域
3. 自动部署完成

**配置文件**：创建 `netlify.toml`
```toml
[build]
  publish = "."
  
[build.environment]
  NODE_VERSION = "18"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

#### 3. GitHub Pages 部署
**适用场景**：开源项目、免费托管

**步骤**：
1. 上传代码到GitHub仓库
2. 在仓库Settings中启用GitHub Pages
3. 选择主分支作为源
4. 访问 `https://username.github.io/repository-name`

### 方案二：云服务器部署

#### 1. 轻量级Web服务器部署

**Nginx 配置**：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/arttext-studio;
    index index.html;
    
    # 启用gzip压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
    
    # 静态资源缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # SPA路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 安全头设置
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
```

**Apache 配置**（创建 `.htaccess` 文件）：
```apache
# 启用压缩
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
</IfModule>

# 缓存设置
<IfModule mod_expires.c>
    ExpiresActive On
    ExpiresByType text/css "access plus 1 year"
    ExpiresByType application/javascript "access plus 1 year"
    ExpiresByType image/png "access plus 1 year"
    ExpiresByType image/jpg "access plus 1 year"
    ExpiresByType image/jpeg "access plus 1 year"
</IfModule>

# 安全头
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options SAMEORIGIN
Header always set X-XSS-Protection "1; mode=block"
```

#### 2. Docker 容器化部署

**Dockerfile**：
```dockerfile
# 使用nginx作为基础镜像
FROM nginx:alpine

# 复制项目文件到nginx默认目录
COPY . /usr/share/nginx/html

# 复制nginx配置文件
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 暴露80端口
EXPOSE 80

# 启动nginx
CMD ["nginx", "-g", "daemon off;"]
```

**docker-compose.yml**：
```yaml
version: '3.8'
services:
  arttext-studio:
    build: .
    ports:
      - "80:80"
    restart: unless-stopped
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
```

**部署命令**：
```bash
# 构建镜像
docker build -t arttext-studio .

# 运行容器
docker run -d -p 80:80 --name arttext-studio arttext-studio

# 或使用docker-compose
docker-compose up -d
```

### 方案三：CDN加速部署

#### 1. 阿里云OSS + CDN
**适用场景**：国内访问、高并发

**步骤**：
1. 创建OSS存储桶
2. 上传项目文件
3. 开启静态网站托管
4. 配置CDN加速

#### 2. AWS S3 + CloudFront
**适用场景**：全球访问、企业级

**步骤**：
1. 创建S3存储桶
2. 上传文件并设置公开访问
3. 创建CloudFront分发
4. 配置自定义域名

## 🔧 部署配置文件

### package.json（可选）
```json
{
  "name": "arttext-studio",
  "version": "3.0.0",
  "description": "全能型艺术字生成平台",
  "main": "index.html",
  "scripts": {
    "start": "python -m http.server 8000",
    "build": "echo 'Building...' && echo 'Build complete!'",
    "deploy": "echo 'Deploying to production...'"
  },
  "keywords": ["艺术字", "ASCII", "文字设计"],
  "author": "ArtText Studio Team",
  "license": "MIT"
}
```

### robots.txt
```txt
User-agent: *
Allow: /

Sitemap: https://your-domain.com/sitemap.xml
```

### sitemap.xml
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://your-domain.com/</loc>
    <lastmod>2024-01-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
```

## 🌐 域名和HTTPS配置

### 免费SSL证书
1. **Let's Encrypt**（推荐）
```bash
# 安装certbot
sudo apt install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo crontab -e
# 添加：0 12 * * * /usr/bin/certbot renew --quiet
```

2. **Cloudflare**（免费CDN + SSL）
- 将域名DNS指向Cloudflare
- 开启SSL/TLS加密
- 享受免费CDN加速

## 📊 性能优化建议

### 1. 文件压缩
```bash
# 压缩JavaScript和CSS
npm install -g terser clean-css-cli

# 压缩JS
terser assets/js/main.js -o assets/js/main.min.js

# 压缩CSS
cleancss -o assets/css/main.min.css assets/css/main.css
```

### 2. 图片优化
```bash
# 安装图片优化工具
npm install -g imagemin-cli imagemin-pngquant imagemin-mozjpeg

# 优化图片
imagemin assets/images/* --out-dir=assets/images/optimized
```

### 3. 缓存策略
- 静态资源设置长期缓存（1年）
- HTML文件设置短期缓存（1小时）
- 使用文件名hash避免缓存问题

## 🔒 安全配置

### 安全头设置
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: blob:";
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

## 📈 监控和分析

### Google Analytics集成
在 `index.html` 中添加：
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_TRACKING_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_TRACKING_ID');
</script>
```

## 🚀 快速部署脚本

### deploy.sh
```bash
#!/bin/bash
echo "🚀 部署 ArtText Studio 3.0"

# 检查文件
if [ ! -f "index.html" ]; then
    echo "❌ 未找到 index.html 文件"
    exit 1
fi

# 选择部署方式
echo "选择部署方式："
echo "1. Vercel"
echo "2. Netlify"
echo "3. 本地服务器"
read -p "请输入选择 (1-3): " choice

case $choice in
    1)
        echo "📦 部署到 Vercel..."
        npx vercel --prod
        ;;
    2)
        echo "📦 部署到 Netlify..."
        npx netlify-cli deploy --prod --dir .
        ;;
    3)
        echo "🖥️ 启动本地服务器..."
        python3 -m http.server 8000
        ;;
    *)
        echo "❌ 无效选择"
        exit 1
        ;;
esac

echo "✅ 部署完成！"
```

## 📞 技术支持

如需技术支持或定制部署方案，请联系：
- 技术文档：项目README.md
- 部署问题：检查浏览器控制台
- 性能优化：使用浏览器开发者工具分析

## 🎯 推荐部署方案

**个人/小型项目**：Vercel 或 Netlify
**企业级项目**：云服务器 + Nginx + CDN
**高并发项目**：CDN + 多地部署

选择适合你需求的部署方案，ArtText Studio 3.0 即可为用户提供专业的艺术字生成服务！