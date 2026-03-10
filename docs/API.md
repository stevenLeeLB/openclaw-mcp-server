# OpenClaw MCP Server - API文档

## 概述

本文档描述OpenClaw MCP Server的HTTP API接口。所有API都返回统一的JSON响应格式。

## 响应格式

### 成功响应
```json
{
  "success": true,
  "data": {
    // 具体数据
  },
  "meta": {
    "timestamp": "2026-03-10T13:30:00.000Z",
    "requestId": "abc123",
    "processingTime": 15
  }
}
```

### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述",
    "details": {} // 可选，开发环境显示
  },
  "meta": {
    "timestamp": "2026-03-10T13:30:00.000Z",
    "requestId": "abc123",
    "processingTime": 5
  }
}
```

## 健康检查

### GET /health
检查服务器健康状态。

**响应示例**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "server": "openclaw-mcp-server",
    "version": "1.0.0",
    "uptime": 1234567
  }
}
```

**状态码**:
- `200`: 服务器健康
- `503`: 服务器不健康

## 服务器信息

### GET /api/info
获取服务器详细信息。

**响应示例**:
```json
{
  "success": true,
  "data": {
    "server": {
      "name": "openclaw-mcp-server",
      "version": "1.0.0",
      "status": {
        "isRunning": true,
        "uptime": 1234567,
        "memoryUsage": {
          "rss": 102400000,
          "heapTotal": 51200000,
          "heapUsed": 25600000,
          "external": 12800000
        },
        "tools": 4,
        "resources": 2
      }
    },
    "capabilities": {
      "tools": 4,
      "resources": 2
    }
  }
}
```

## 工具管理

### GET /api/tools
获取可用工具列表。

**响应示例**:
```json
{
  "success": true,
  "data": {
    "total": 4,
    "message": "通过MCP协议获取工具列表"
  }
}
```

**注意**: 详细工具信息需要通过MCP协议获取。

## 资源管理

### GET /api/resources
获取可用资源列表。

**响应示例**:
```json
{
  "success": true,
  "data": {
    "total": 2,
    "message": "通过MCP协议获取资源列表"
  }
}
```

**注意**: 详细资源信息需要通过MCP协议获取。

## MCP协议端点

### POST /mcp/tools/list
列出所有MCP工具（MCP协议）。

**请求头**:
```
Content-Type: application/json
```

**请求体**:
```json
{
  "jsonrpc": "2.0",
  "method": "tools/list",
  "id": 1
}
```

**响应示例**:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "tools": [
      {
        "name": "system_info",
        "description": "获取系统信息",
        "inputSchema": {
          "type": "object",
          "properties": {
            "detail": {
              "type": "boolean",
              "description": "是否显示详细信息",
              "default": false
            }
          }
        }
      }
    ]
  }
}
```

### POST /mcp/tools/call
调用MCP工具（MCP协议）。

**请求头**:
```
Content-Type: application/json
```

**请求体**:
```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "system_info",
    "arguments": {
      "detail": true
    }
  },
  "id": 2
}
```

**响应示例**:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "系统信息:\n- 服务器: openclaw-mcp-server v1.0.0\n- 平台: linux\n- 架构: x64\n- Node.js: v18.0.0\n- 工作目录: /app\n- 内存使用: 256MB\n- 运行时间: 1234秒\n- 工具数量: 4\n- 资源数量: 2"
      }
    ]
  }
}
```

### POST /mcp/resources/list
列出所有MCP资源（MCP协议）。

**请求头**:
```
Content-Type: application/json
```

**请求体**:
```json
{
  "jsonrpc": "2.0",
  "method": "resources/list",
  "id": 3
}
```

**响应示例**:
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "resources": [
      {
        "uri": "mcp://server/info",
        "name": "服务器信息",
        "description": "MCP服务器配置和状态信息",
        "mimeType": "application/json"
      }
    ]
  }
}
```

### POST /mcp/resources/read
读取MCP资源（MCP协议）。

**请求头**:
```
Content-Type: application/json
```

**请求体**:
```json
{
  "jsonrpc": "2.0",
  "method": "resources/read",
  "params": {
    "uri": "mcp://server/info"
  },
  "id": 4
}
```

**响应示例**:
```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "result": {
    "contents": [
      {
        "uri": "mcp://server/info",
        "mimeType": "application/json",
        "text": "{\n  \"server\": {\n    \"name\": \"openclaw-mcp-server\",\n    \"version\": \"1.0.0\",\n    \"status\": {\n      \"isRunning\": true,\n      \"uptime\": 1234567,\n      \"tools\": 4,\n      \"resources\": 2\n    }\n  },\n  \"capabilities\": {\n    \"tools\": 4,\n    \"resources\": 2\n  },\n  \"timestamp\": \"2026-03-10T13:30:00.000Z\"\n}"
      }
    ]
  }
}
```

## 错误码

### 通用错误码
| 错误码 | 描述 | HTTP状态码 |
|--------|------|------------|
| `NOT_FOUND` | 请求的资源不存在 | 404 |
| `BAD_REQUEST` | 请求格式错误 | 400 |
| `INTERNAL_ERROR` | 服务器内部错误 | 500 |
| `SERVICE_UNAVAILABLE` | 服务不可用 | 503 |

### MCP协议错误码
| 错误码 | 描述 |
|--------|------|
| `MCP_TOOL_NOT_FOUND` | MCP工具未找到 |
| `MCP_RESOURCE_NOT_FOUND` | MCP资源未找到 |
| `MCP_INVALID_ARGUMENTS` | MCP参数无效 |
| `MCP_PROTOCOL_ERROR` | MCP协议错误 |

## 速率限制

默认启用速率限制：
- 每个IP地址每分钟最多100个请求
- 每个端点单独计数

**响应头**:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1646920800
```

## CORS支持

默认启用CORS，允许所有来源：
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization
```

## 版本控制

API版本通过URL路径或请求头控制：
```
/api/v1/info
```
或
```
Accept: application/vnd.openclaw.v1+json
```

当前版本：v1.0.0

## 数据格式

### 时间格式
所有时间字段使用ISO 8601格式：
```
2026-03-10T13:30:00.000Z
```

### 数字格式
- 时间：毫秒
- 内存：字节
- 数量：整数

### 布尔值
使用JSON布尔类型：`true` 或 `false`

## 示例代码

### cURL示例
```bash
# 健康检查
curl -X GET http://localhost:3000/health

# 服务器信息
curl -X GET http://localhost:3000/api/info

# 调用MCP工具
curl -X POST http://localhost:3000/mcp/tools/call \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "system_info",
      "arguments": {}
    },
    "id": 1
  }'
```

### JavaScript示例
```javascript
// 使用fetch API
async function getServerInfo() {
  const response = await fetch('http://localhost:3000/api/info');
  const data = await response.json();
  
  if (data.success) {
    console.log('服务器信息:', data.data);
  } else {
    console.error('错误:', data.error);
  }
}

// 调用MCP工具
async function callMcpTool(toolName, arguments) {
  const response = await fetch('http://localhost:3000/mcp/tools/call', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: arguments
      },
      id: Date.now()
    })
  });
  
  return await response.json();
}
```

### Python示例
```python
import requests
import json

# 健康检查
response = requests.get('http://localhost:3000/health')
data = response.json()

if data['success']:
    print(f"服务器状态: {data['data']['status']}")
else:
    print(f"错误: {data['error']['message']}")

# 调用MCP工具
def call_mcp_tool(tool_name, arguments):
    payload = {
        'jsonrpc': '2.0',
        'method': 'tools/call',
        'params': {
            'name': tool_name,
            'arguments': arguments
        },
        'id': 1
    }
    
    response = requests.post(
        'http://localhost:3000/mcp/tools/call',
        json=payload,
        headers={'Content-Type': 'application/json'}
    )
    
    return response.json()

# 使用示例
result = call_mcp_tool('system_info', {'detail': True})
print(result['result']['content'][0]['text'])
```

## 性能指标

### 响应时间
- 健康检查: <50ms
- 服务器信息: <100ms
- MCP工具调用: <200ms
- MCP资源读取: <150ms

### 并发能力
- 最大并发连接: 1000
- 推荐并发连接: 100
- 内存使用: <200MB

### 监控端点
```
GET /metrics     # Prometheus指标
GET /status      # 详细状态信息
GET /debug/pprof # 性能分析（开发环境）
```

## 安全建议

### 生产环境配置
1. 启用HTTPS
2. 设置API密钥认证
3. 配置防火墙规则
4. 定期更新依赖
5. 监控日志文件

### 环境变量安全
```bash
# 使用环境变量存储敏感信息
export API_KEY=your-secret-key
export DATABASE_URL=your-database-url

# 不要将敏感信息提交到版本控制
echo ".env" >> .gitignore
```

## 更新日志

### v1.0.0 (2026-03-10)
- 初始版本发布
- 基础MCP协议支持
- HTTP API接口
- 标准工具集
- 容器化部署

---

**文档版本**: 1.0.0  
**最后更新**: 2026-03-10  
**API版本**: v1.0.0