#!/bin/bash

# ArtText Studio 3.0 - Vercel快速部署脚本
# 一键部署到Vercel平台

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# 显示欢迎信息
show_banner() {
    echo -e "${PURPLE}"
    echo "╔══════════════════════════════════════════════════════════╗"
    echo "║               ArtText Studio 3.0                        ║"
    echo "║            Vercel 快速部署工具                           ║"
    echo "║                                                          ║"
    echo "║  🚀 一键部署到 Vercel 平台                              ║"
    echo "║  ⚡ 自动优化配置和性能                                   ║"
    echo "║  🌐 获得免费的 .vercel.app 域名                         ║"
    echo "╚══════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# 打印消息函数
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# 检查必要文件
check_files() {
    print_message $BLUE "🔍 检查项目文件..."
    
    local required_files=("index.html" "vercel.json" "assets")
    local missing_files=()
    
    for file in "${required_files[@]}"; do
        if [ ! -e "$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -ne 0 ]; then
        print_message $RED "❌ 缺少必要文件："
        for file in "${missing_files[@]}"; do
            print_message $RED "   - $file"
        done
        exit 1
    fi
    
    print_message $GREEN "✅ 项目文件检查完成"
}

# 检查和安装Vercel CLI
install_vercel_cli() {
    print_message $BLUE "🔧 检查 Vercel CLI..."
    
    if ! command -v vercel &> /dev/null; then
        print_message $YELLOW "⚠️  Vercel CLI 未安装"
        print_message $BLUE "📦 正在安装 Vercel CLI..."
        
        if command -v npm &> /dev/null; then
            npm install -g vercel
        elif command -v yarn &> /dev/null; then
            yarn global add vercel
        else
            print_message $RED "❌ 需要安装 Node.js 和 npm"
            print_message $YELLOW "请访问 https://nodejs.org 下载安装"
            exit 1
        fi
        
        print_message $GREEN "✅ Vercel CLI 安装完成"
    else
        print_message $GREEN "✅ Vercel CLI 已安装"
    fi
}

# 优化项目配置
optimize_project() {
    print_message $BLUE "⚡ 优化项目配置..."
    
    # 检查vercel.json配置
    if [ -f "vercel.json" ]; then
        print_message $GREEN "✅ vercel.json 配置文件存在"
    else
        print_message $YELLOW "⚠️  创建默认 vercel.json"
        cat > vercel.json << 'EOF'
{
  "version": 2,
  "name": "arttext-studio-v3",
  "public": true,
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
  ],
  "rewrites": [
    {
      "source": "/((?!api/.*).*)",
      "destination": "/index.html"
    }
  ]
}
EOF
    fi
    
    # 创建.vercelignore（如果不存在）
    if [ ! -f ".vercelignore" ]; then
        print_message $BLUE "📝 创建 .vercelignore 文件"
        cat > .vercelignore << 'EOF'
node_modules/
*.log
.env*
Dockerfile
docker-compose.yml
nginx.conf
.htaccess
netlify.toml
deploy.sh
EOF
    fi
    
    print_message $GREEN "✅ 项目配置优化完成"
}

# 显示部署选项
show_deployment_options() {
    print_message $CYAN "
🚀 选择部署方式：

1. 🔥 快速部署 (推荐新手)
   - 使用当前目录直接部署
   - 自动配置项目设置
   
2. 🔗 GitHub连接部署
   - 连接GitHub仓库
   - 支持自动更新部署
   
3. 📋 仅生成配置
   - 优化项目配置文件
   - 手动到Vercel网站部署
   
4. ❌ 退出
"
}

# 快速部署
quick_deploy() {
    print_message $BLUE "🚀 开始快速部署..."
    
    # 登录检查
    print_message $BLUE "🔐 检查登录状态..."
    if ! vercel whoami &> /dev/null; then
        print_message $YELLOW "⚠️  需要登录到Vercel"
        print_message $BLUE "🔑 正在打开登录页面..."
        vercel login
    else
        local user=$(vercel whoami 2>/dev/null)
        print_message $GREEN "✅ 已登录用户: $user"
    fi
    
    # 部署项目
    print_message $BLUE "📤 正在部署项目..."
    print_message $YELLOW "请根据提示完成配置："
    
    # 第一次部署
    vercel
    
    print_message $GREEN "🎉 初始部署完成！"
    
    # 部署到生产环境
    print_message $BLUE "📋 部署到生产环境..."
    vercel --prod
    
    print_message $GREEN "✅ 生产部署完成！"
    
    # 获取部署URL
    local deployment_url=$(vercel ls | head -1 | awk '{print $2}')
    if [ ! -z "$deployment_url" ]; then
        print_message $CYAN "🌐 您的网站地址: https://$deployment_url"
    fi
}

# GitHub连接部署
github_deploy() {
    print_message $BLUE "🔗 GitHub连接部署"
    
    # 检查是否是git仓库
    if [ ! -d ".git" ]; then
        print_message $YELLOW "⚠️  当前目录不是Git仓库"
        print_message $BLUE "🔧 初始化Git仓库..."
        git init
        git add .
        git commit -m "🎨 Initial commit: ArtText Studio 3.0"
    fi
    
    # 检查remote
    if ! git remote get-url origin &> /dev/null; then
        print_message $YELLOW "⚠️  请先添加GitHub远程仓库："
        print_message $BLUE "   1. 在GitHub创建新仓库 'arttext-studio'"
        print_message $BLUE "   2. 运行: git remote add origin https://github.com/USERNAME/arttext-studio.git"
        print_message $BLUE "   3. 运行: git push -u origin main"
        print_message $CYAN "   4. 然后访问 vercel.com 连接GitHub仓库部署"
        return 1
    fi
    
    # 推送代码
    print_message $BLUE "📤 推送代码到GitHub..."
    git add .
    git commit -m "🚀 Prepare for Vercel deployment" || true
    git push origin main
    
    print_message $GREEN "✅ 代码已推送到GitHub"
    print_message $CYAN "🌐 请访问 https://vercel.com 连接您的GitHub仓库完成部署"
}

# 生成配置文件
generate_config_only() {
    print_message $BLUE "📋 生成Vercel配置文件..."
    
    # 创建优化的package.json
    if [ ! -f "package.json" ]; then
        print_message $BLUE "📝 创建 package.json"
        cat > package.json << 'EOF'
{
  "name": "arttext-studio",
  "version": "3.0.0",
  "description": "ArtText Studio 3.0 - 全能型艺术字生成平台",
  "main": "index.html",
  "scripts": {
    "dev": "vercel dev",
    "deploy": "vercel --prod"
  },
  "keywords": ["艺术字", "ASCII", "文字设计"],
  "author": "ArtText Studio Team",
  "license": "MIT"
}
EOF
    fi
    
    # 创建README for deployment
    cat > VERCEL_QUICK_DEPLOY.md << 'EOF'
# 🚀 快速部署到Vercel

## 方式1：拖拽部署
1. 访问 https://vercel.com
2. 拖拽整个项目文件夹到Vercel
3. 等待自动部署完成

## 方式2：命令行部署
1. 安装Vercel CLI: `npm install -g vercel`
2. 运行: `vercel login`
3. 运行: `vercel`
4. 运行: `vercel --prod`

## 配置文件说明
- `vercel.json` - 主配置文件
- `.vercelignore` - 忽略文件
- `package.json` - 项目信息
EOF
    
    print_message $GREEN "✅ 配置文件生成完成"
    print_message $CYAN "📖 查看 VERCEL_QUICK_DEPLOY.md 了解部署步骤"
}

# 显示部署结果
show_deployment_result() {
    print_message $GREEN "
🎉 部署成功！

📊 项目信息:
- 项目名称: ArtText Studio 3.0
- 平台: Vercel
- 类型: 静态网站

🔗 有用链接:
- Vercel控制台: https://vercel.com/dashboard
- 项目设置: 在控制台中查看
- 自定义域名: 在项目设置中配置

💡 提示:
- 修改代码后使用 'vercel --prod' 重新部署
- 可以在Vercel控制台查看部署日志和分析
- 支持自定义域名和SSL证书
"
}

# 主函数
main() {
    show_banner
    check_files
    install_vercel_cli
    optimize_project
    
    while true; do
        show_deployment_options
        read -p "请选择 (1-4): " choice
        
        case $choice in
            1)
                quick_deploy
                show_deployment_result
                break
                ;;
            2)
                github_deploy
                break
                ;;
            3)
                generate_config_only
                break
                ;;
            4)
                print_message $BLUE "👋 再见！"
                exit 0
                ;;
            *)
                print_message $RED "❌ 无效选择，请重新输入"
                ;;
        esac
    done
}

# 运行主函数
main "$@"