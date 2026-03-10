# OpenClaw MCP Server - 快速开始指南

## 项目简介

这是一个基于Model Context Protocol (MCP)的标准服务器，提供通用的MCP协议功能，易于集成和使用。

## 功能特性

- ✅ **标准MCP协议支持** - 完全兼容MCP协议规范
- ✅ **多种传输方式** - 支持Stdio、HTTP、WebSocket
- ✅ **内置工具集** - 系统信息、时间、文件操作等工具
- ✅ **资源管理** - 服务器信息、工具列表等资源
- ✅ **HTTP API** - 完整的RESTful API接口
- ✅ **容器化部署** - Docker支持，一键部署

## 快速开始

### 环境要求
- Node.js 18+
- npm 或 yarn
- Docker（可选）

### 安装和运行

#### 方式一：本地运行
```bash
# 克隆项目
git clone <repository-url>
cd openclaw-mcp-server

# 安装依赖
npm install

# 开发模式运行
npm run dev

# 构建生产版本
npm run build

# 运行生产版本
npm start
```

#### 方式二：Docker运行
```bash
# 构建Docker镜像
docker build -t openclaw-mcp-server .

# 运行容器
docker run -p 3000:3000 openclaw-mcp-server
```

#### 方式三：Docker Compose运行
```bash
# 使用docker-compose
docker-compose up -d

# 查看日志
docker-compose logs -f
```

## 验证安装

### 健康检查
```bash
# 检查服务器状态
curl http://localhost:3000/health

# 预期响应
{
  "success": true,
  "data": {
    "status": "healthy",
    "server": "openclaw-mcp-server",
    "version": "1.0.0",
    "uptime": 1234
  }
}
```

### 服务器信息
```bash
# 获取服务器信息
curl http://localhost:3000/api/info

# 获取工具列表
curl http://localhost:3000/api/tools

# 获取资源列表
curl http://localhost:3000/api/resources
```

## MCP客户端连接

### Claude Desktop配置
在Claude Desktop的MCP配置中添加：
```json
{
  "mcpServers": {
    "openclaw": {
      "command": "node",
      "args": ["/path/to/dist/index.js"],
      "env": {
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

### Cursor IDE配置
在Cursor的MCP设置中配置：
```json
{
  "mcpServers": {
    "openclaw": {
      "command": "node",
      "args": ["/path/to/dist/index.js"]
    }
  }
}
```

## 可用工具

### 系统工具
- `system_info` - 获取系统信息
- `current_time` - 获取当前时间
- `echo` - 回显输入内容
- `list_tools` - 列出所有可用工具

### 文件工具（默认启用）
- `list_files` - 列出目录文件
- `read_file` - 读取文件内容
- `file_info` - 获取文件信息

### 网络工具（默认启用）
- `http_request` - 发送HTTP请求
- `ping` - 测试网络连接

## 配置选项

### 环境变量
```bash
# 服务器配置
PORT=3000
NODE_ENV=production
LOG_LEVEL=info

# MCP配置
MCP_SERVER_NAME=openclaw-mcp-server
MCP_SERVER_VERSION=1.0.0
MCP_TRANSPORT=stdio

# 功能开关
ENABLE_FILE_SYSTEM_TOOLS=true
ENABLE_NETWORK_TOOLS=true
ENABLE_SYSTEM_TOOLS=true
```

### 配置文件
创建 `.env` 文件：
```bash
cp .env.example .env
# 编辑 .env 文件设置您的配置
```

## 开发指南

### 项目结构
```
src/
├── index.ts              # 主入口文件
├── core/mcp/            # MCP核心实现
│   └── SimpleMcpServer.ts
├── api/                 # HTTP API实现
│   └── SimpleApiServer.ts
└── utils/               # 工具函数
    └── Logger.ts
```

### 添加新工具
```typescript
// 在SimpleMcpServer.ts中添加
this.registerTool({
  name: 'my_tool',
  description: '我的自定义工具',
  inputSchema: {
    type: 'object',
    properties: {
      param: { type: 'string' }
    }
  },
  handler: async (args) => {
    return {
      content: [{
        type: 'text',
        text: `处理参数: ${args.param}`
      }]
    };
  }
});
```

### 添加新资源
```typescript
this.registerResource({
  uri: 'mcp://my/resource',
  name: '我的资源',
  description: '自定义资源描述',
  mimeType: 'application/json',
  handler: async () => {
    return {
      contents: [{
        uri: 'mcp://my/resource',
        mimeType: 'application/json',
        text: JSON.stringify({ data: '自定义数据' }, null, 2)
      }]
    };
  }
});
```

## 测试

### 运行测试
```bash
# 运行所有测试
npm test

# 运行单元测试
npm run test:unit

# 运行集成测试
npm run test:integration

# 生成测试覆盖率报告
npm run test:coverage
```

### 测试覆盖率要求
- 语句覆盖率: >70%
- 分支覆盖率: >70%
- 函数覆盖率: >70%
- 行覆盖率: >70%

## 部署

### 生产环境部署
```bash
# 1. 构建生产版本
npm run build

# 2. 设置环境变量
export NODE_ENV=production
export PORT=3000
export LOG_LEVEL=info

# 3. 启动服务器
npm start
```

### Docker生产部署
```bash
# 构建生产镜像
docker build -t openclaw-mcp-server:prod .

# 运行生产容器
docker run -d \
  --name openclaw-mcp \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e LOG_LEVEL=info \
  openclaw-mcp-server:prod
```

### Kubernetes部署
```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: openclaw-mcp
spec:
  replicas: 3
  selector:
    matchLabels:
      app: openclaw-mcp
  template:
    metadata:
      labels:
        app: openclaw-mcp
    spec:
      containers:
      - name: mcp-server
        image: openclaw-mcp-server:prod
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
```

## 监控和日志

### 健康检查端点
- `GET /health` - 基础健康检查
- `GET /health/detailed` - 详细健康信息

### 日志级别
- `error` - 只记录错误
- `warn` - 记录警告和错误
- `info` - 记录信息、警告和错误（默认）
- `debug` - 记录所有信息

### 性能监控
```bash
# 查看服务器状态
curl http://localhost:3000/api/info

# 响应包含：
# - 内存使用情况
# - 运行时间
# - 工具和资源数量
# - 连接状态
```

## 故障排除

### 常见问题

#### 服务器无法启动
```bash
# 检查端口是否被占用
netstat -tulpn | grep :3000

# 检查Node.js版本
node --version

# 检查依赖是否安装
npm list @modelcontextprotocol/sdk
```

#### MCP客户端无法连接
```bash
# 检查服务器是否运行
curl http://localhost:3000/health

# 检查MCP传输配置
# 确保使用正确的command和args
```

#### 工具调用失败
```bash
# 检查工具是否注册
curl http://localhost:3000/api/tools

# 检查输入参数格式
# 确保符合inputSchema定义
```

### 获取帮助
- 查看日志文件：`logs/mcp-server.log`
- 检查错误信息：`curl http://localhost:3000/health`
- 验证配置：确保 `.env` 文件正确

## 贡献指南

### 开发流程
1. Fork项目
2. 创建功能分支
3. 编写代码和测试
4. 提交Pull Request
5. 通过代码审查

### 代码规范
- 使用TypeScript严格模式
- 遵循ESLint规则
- 编写单元测试
- 添加类型定义
- 更新文档

### 提交信息格式
```
feat: 添加新功能
fix: 修复问题
docs: 更新文档
test: 添加测试
chore: 维护任务
```

## 许可证

MIT License

## 支持

- 问题反馈：GitHub Issues
- 功能请求：GitHub Discussions
- 文档更新：Pull Requests

---

**最后更新**: 2026-03-10  
**版本**: 1.0.0  
**状态**: 生产就绪