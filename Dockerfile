# OpenClaw MCP Server Docker镜像

# 使用Node.js 18 LTS作为基础镜像
FROM node:18-alpine AS builder

# 设置工作目录
WORKDIR /app

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装所有依赖（包括开发依赖，用于构建）
RUN npm ci

# 复制源代码
COPY . .

# 构建TypeScript代码
RUN npm run build

# 清理开发依赖
RUN npm prune --production

# 生产阶段
FROM node:18-alpine AS production

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000
ENV LOG_LEVEL=info

# 创建非root用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 设置工作目录
WORKDIR /app

# 从builder阶段复制必要文件
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nodejs:nodejs /app/.env.example ./.env.example

# 创建必要的目录
RUN mkdir -p logs && chown nodejs:nodejs logs

# 切换到非root用户
USER nodejs

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http = require('http'); const options = { host: 'localhost', port: 3000, path: '/health', timeout: 2000 }; const req = http.request(options, (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on('error', () => { process.exit(1); }); req.end();"

# 启动命令
CMD ["node", "dist/index.js"]

# 标签
LABEL maintainer="OpenClaw Team"
LABEL version="1.0.0"
LABEL description="OpenClaw MCP Server - Standard Model Context Protocol Server"

# 构建参数
ARG BUILD_DATE
ARG VERSION=1.0.0
ARG VCS_REF

# 元数据标签
LABEL org.label-schema.build-date=$BUILD_DATE \
      org.label-schema.name="openclaw-mcp-server" \
      org.label-schema.description="OpenClaw MCP Server" \
      org.label-schema.url="https://github.com/openclaw/mcp-server" \
      org.label-schema.vcs-url="https://github.com/openclaw/mcp-server.git" \
      org.label-schema.vcs-ref=$VCS_REF \
      org.label-schema.vendor="OpenClaw" \
      org.label-schema.version=$VERSION \
      org.label-schema.schema-version="1.0"