#!/bin/bash

# MCP Server 健康检查脚本

set -e

echo "MCP Server 健康检查"
echo "=================="

# 检查服务器是否运行
check_server() {
    echo "检查服务器状态..."
    if curl -s -f http://localhost:3000/health > /dev/null 2>&1; then
        echo "✓ 服务器运行正常"
        return 0
    else
        echo "✗ 服务器未运行或健康检查失败"
        return 1
    fi
}

# 检查API端点
check_api() {
    echo "检查API端点..."
    
    # 检查基础API
    if curl -s http://localhost:3000/api/chapters | grep -q "chapters"; then
        echo "✓ 章节API可用"
    else
        echo "✗ 章节API不可用"
    fi
    
    # 检查MCP协议端点
    if curl -s -X POST http://localhost:3000/mcp/tools/list | grep -q "tools"; then
        echo "✓ MCP工具列表API可用"
    else
        echo "✗ MCP工具列表API不可用"
    fi
}

# 检查数据库连接
check_database() {
    echo "检查数据库连接..."
    
    if [ -f "data/database.sqlite" ]; then
        if sqlite3 data/database.sqlite "SELECT 1;" > /dev/null 2>&1; then
            echo "✓ SQLite数据库连接正常"
        else
            echo "✗ SQLite数据库连接失败"
        fi
    else
        echo "ℹ SQLite数据库文件不存在（可能是首次运行）"
    fi
}

# 检查磁盘空间
check_disk_space() {
    echo "检查磁盘空间..."
    
    available=$(df -h . | awk 'NR==2 {print $4}')
    used=$(df -h . | awk 'NR==2 {print $5}' | sed 's/%//')
    
    echo "可用空间: $available"
    
    if [ "$used" -lt 90 ]; then
        echo "✓ 磁盘空间充足"
    else
        echo "⚠ 磁盘空间不足（使用率: ${used}%）"
    fi
}

# 检查内存使用
check_memory() {
    echo "检查内存使用..."
    
    # 查找Node.js进程
    node_pid=$(pgrep -f "node.*mcp-server" || echo "")
    
    if [ -n "$node_pid" ]; then
        mem_usage=$(ps -p "$node_pid" -o rss= | awk '{printf "%.1f", $1/1024}')
        echo "Node.js进程内存使用: ${mem_usage}MB"
        
        if [ "$(echo "$mem_usage < 500" | bc)" -eq 1 ]; then
            echo "✓ 内存使用正常"
        else
            echo "⚠ 内存使用较高"
        fi
    else
        echo "ℹ 未找到运行的Node.js进程"
    fi
}

# 检查日志文件
check_logs() {
    echo "检查日志文件..."
    
    if [ -d "logs" ]; then
        latest_log=$(ls -t logs/*.log 2>/dev/null | head -1)
        
        if [ -n "$latest_log" ]; then
            log_size=$(du -h "$latest_log" | cut -f1)
            error_count=$(grep -c "ERROR\|FATAL" "$latest_log" 2>/dev/null || echo "0")
            
            echo "最新日志: $(basename "$latest_log") (大小: $log_size)"
            echo "错误数量: $error_count"
            
            if [ "$error_count" -eq 0 ]; then
                echo "✓ 日志无错误"
            else
                echo "⚠ 日志中发现错误，请检查"
                grep -n "ERROR\|FATAL" "$latest_log" | tail -5
            fi
        else
            echo "ℹ 未找到日志文件"
        fi
    else
        echo "ℹ 日志目录不存在"
    fi
}

# 运行所有检查
main() {
    echo "开始健康检查 - $(date)"
    echo ""
    
    check_server
    echo ""
    
    if [ $? -eq 0 ]; then
        check_api
        echo ""
    fi
    
    check_database
    echo ""
    
    check_disk_space
    echo ""
    
    check_memory
    echo ""
    
    check_logs
    echo ""
    
    echo "健康检查完成 - $(date)"
    echo "========================"
}

# 执行主函数
main