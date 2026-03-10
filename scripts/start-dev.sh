#!/bin/bash

# Java+AI电子书 MCP Server 开发启动脚本

set -e

echo "========================================="
echo "Java+AI电子书 MCP Server 开发环境启动"
echo "========================================="

# 检查Node.js版本
echo "检查Node.js版本..."
node_version=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$node_version" -lt 18 ]; then
    echo "错误: Node.js版本需要18或更高，当前版本: $(node --version)"
    exit 1
fi
echo "✓ Node.js版本: $(node --version)"

# 检查npm版本
echo "检查npm版本..."
npm_version=$(npm --version | cut -d'.' -f1)
if [ "$npm_version" -lt 8 ]; then
    echo "警告: npm版本建议8或更高，当前版本: $(npm --version)"
fi
echo "✓ npm版本: $(npm --version)"

# 安装依赖
echo "安装依赖..."
if [ -f "package-lock.json" ]; then
    npm ci
else
    npm install
fi
echo "✓ 依赖安装完成"

# 创建环境文件（如果不存在）
if [ ! -f ".env" ]; then
    echo "创建.env文件..."
    cp .env.example .env
    echo "✓ .env文件已创建（请根据需要修改配置）"
fi

# 创建数据目录
echo "创建数据目录..."
mkdir -p data/ebook/chapters
mkdir -p data/ebook/pain-points
mkdir -p data/prompts/templates
mkdir -p logs
echo "✓ 数据目录创建完成"

# 初始化示例数据（如果目录为空）
if [ ! -f "data/ebook/metadata.json" ]; then
    echo "初始化示例数据..."
    cat > data/ebook/metadata.json << EOF
{
  "name": "Java+AI电子书",
  "version": "1.0.0",
  "description": "Java开发经验与AI提示词结合的电子书",
  "totalChapters": 50,
  "lastUpdated": "$(date -Iseconds)"
}
EOF
    
    # 创建示例章节
    cat > data/ebook/chapters/chapter-01.json << EOF
{
  "id": 1,
  "title": "Java开发者的AI时代",
  "content": "本章介绍Java开发者如何适应AI时代...",
  "keywords": ["Java", "AI", "开发", "转型"],
  "difficulty": "beginner"
}
EOF
    
    # 创建示例提示词模板
    cat > data/prompts/templates/basic.json << EOF
{
  "id": "basic",
  "name": "基础提示词",
  "template": "帮我解决以下Java问题：{problem}",
  "variables": ["problem"],
  "description": "基础Java问题解决提示词"
}
EOF
    
    echo "✓ 示例数据初始化完成"
fi

# 构建项目
echo "构建项目..."
npm run build
echo "✓ 项目构建完成"

# 启动开发服务器
echo "启动开发服务器..."
echo "========================================="
echo "服务器将在 http://localhost:3000 启动"
echo "API文档: http://localhost:3000/api/docs"
echo "健康检查: http://localhost:3000/health"
echo "========================================="
echo "按 Ctrl+C 停止服务器"
echo ""

npm run dev