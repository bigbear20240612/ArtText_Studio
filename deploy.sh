#!/bin/bash

# ArtText Studio 3.0 自动部署脚本
# 支持多种部署平台的快速部署

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 函数：打印带颜色的消息
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# 函数：检查必要文件
check_files() {
    print_message $BLUE "🔍 检查项目文件..."
    
    if [ ! -f "index.html" ]; then
        print_message $RED "❌ 错误：未找到 index.html 文件"
        exit 1
    fi
    
    if [ ! -d "assets" ]; then
        print_message $RED "❌ 错误：未找到 assets 目录"
        exit 1
    fi
    
    print_message $GREEN "✅ 项目文件检查通过"
}

# 函数：显示项目信息
show_project_info() {
    print_message $BLUE "
╔══════════════════════════════════════════════════════════╗
║                 ArtText Studio 3.0                      ║
║               全能型艺术字生成平台                        ║
║                                                          ║
║  🎨 传统艺术字  💻 ASCII艺术  🖌️ 中文书法                ║
║  🖼️ 图片转ASCII  🎬 视频转ASCII                         ║
╚══════════════════════════════════════════════════════════╝
"
}

# 函数：部署到Vercel
deploy_vercel() {
    print_message $BLUE "📦 部署到 Vercel..."
    
    if ! command -v vercel &> /dev/null; then
        print_message $YELLOW "⚠️  Vercel CLI 未安装，正在安装..."
        npm install -g vercel
    fi
    
    print_message $BLUE "🚀 开始部署..."
    vercel --prod
    print_message $GREEN "✅ Vercel 部署完成！"
}

# 函数：部署到Netlify
deploy_netlify() {
    print_message $BLUE "📦 部署到 Netlify..."
    
    if ! command -v netlify &> /dev/null; then
        print_message $YELLOW "⚠️  Netlify CLI 未安装，正在安装..."
        npm install -g netlify-cli
    fi
    
    print_message $BLUE "🚀 开始部署..."
    netlify deploy --prod --dir .
    print_message $GREEN "✅ Netlify 部署完成！"
}

# 函数：Docker部署
deploy_docker() {
    print_message $BLUE "🐳 Docker 容器化部署..."
    
    if ! command -v docker &> /dev/null; then
        print_message $RED "❌ 错误：Docker 未安装"
        print_message $YELLOW "请先安装 Docker: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    print_message $BLUE "🔨 构建 Docker 镜像..."
    docker build -t arttext-studio:latest .
    
    print_message $BLUE "🚀 启动容器..."
    docker run -d -p 80:80 --name arttext-studio --rm arttext-studio:latest
    
    print_message $GREEN "✅ Docker 部署完成！"
    print_message $BLUE "🌐 访问地址: http://localhost"
}

# 函数：Docker Compose部署
deploy_docker_compose() {
    print_message $BLUE "🐳 Docker Compose 部署..."
    
    if ! command -v docker-compose &> /dev/null; then
        print_message $RED "❌ 错误：Docker Compose 未安装"
        exit 1
    fi
    
    print_message $BLUE "🚀 启动服务..."
    docker-compose up -d --build
    
    print_message $GREEN "✅ Docker Compose 部署完成！"
    print_message $BLUE "🌐 访问地址: http://localhost"
}

# 函数：本地开发服务器
start_local_server() {
    print_message $BLUE "🖥️  启动本地开发服务器..."
    
    # 尝试不同的方式启动服务器
    if command -v python3 &> /dev/null; then
        print_message $BLUE "使用 Python3 启动服务器..."
        print_message $GREEN "🌐 访问地址: http://localhost:8000"
        python3 -m http.server 8000
    elif command -v python &> /dev/null; then
        print_message $BLUE "使用 Python 启动服务器..."
        print_message $GREEN "🌐 访问地址: http://localhost:8000"
        python -m http.server 8000
    elif command -v npx &> /dev/null; then
        print_message $BLUE "使用 Node.js http-server 启动..."
        print_message $GREEN "🌐 访问地址: http://localhost:8000"
        npx http-server . -p 8000 -c-1
    else
        print_message $RED "❌ 错误：未找到可用的HTTP服务器"
        print_message $YELLOW "请安装 Python 或 Node.js"
        exit 1
    fi
}

# 函数：显示帮助信息
show_help() {
    print_message $BLUE "
使用方法: $0 [选项]

选项:
  1, vercel       部署到 Vercel
  2, netlify      部署到 Netlify  
  3, docker       Docker 容器化部署
  4, compose      Docker Compose 部署
  5, local        启动本地开发服务器
  -h, --help      显示此帮助信息

示例:
  $0 vercel       # 部署到 Vercel
  $0 local        # 启动本地服务器
"
}

# 主函数
main() {
    show_project_info
    check_files
    
    # 如果没有参数，显示交互菜单
    if [ $# -eq 0 ]; then
        print_message $YELLOW "请选择部署方式："
        echo "1. 🚀 Vercel (推荐 - 免费静态托管)"
        echo "2. 🌐 Netlify (免费静态托管)"
        echo "3. 🐳 Docker (本地容器化)"
        echo "4. 📦 Docker Compose (完整环境)"
        echo "5. 🖥️  本地开发服务器"
        echo "6. ❌ 退出"
        
        read -p "请输入选择 (1-6): " choice
        
        case $choice in
            1) deploy_vercel ;;
            2) deploy_netlify ;;
            3) deploy_docker ;;
            4) deploy_docker_compose ;;
            5) start_local_server ;;
            6) print_message $BLUE "👋 再见！"; exit 0 ;;
            *) print_message $RED "❌ 无效选择"; exit 1 ;;
        esac
    else
        # 处理命令行参数
        case $1 in
            1|vercel) deploy_vercel ;;
            2|netlify) deploy_netlify ;;
            3|docker) deploy_docker ;;
            4|compose) deploy_docker_compose ;;
            5|local) start_local_server ;;
            -h|--help) show_help; exit 0 ;;
            *) print_message $RED "❌ 无效参数: $1"; show_help; exit 1 ;;
        esac
    fi
    
    print_message $GREEN "
🎉 部署完成！

📚 更多信息:
- 项目文档: README.md
- 部署指南: DEPLOYMENT.md
- 技术支持: https://github.com/arttext-studio

感谢使用 ArtText Studio 3.0！
"
}

# 运行主函数
main "$@"